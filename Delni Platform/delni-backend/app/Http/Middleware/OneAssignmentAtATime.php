<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

/**
 * Requests that give a guide or a vehicle to a trip run one after another: each one checks that the guide and the
 * vehicle are free and then saves, so two admins saving at the same moment could both pass the check. The second one
 * waits its turn, then its own check sees the trip the first one just saved and refuses it.
 */
class OneAssignmentAtATime
{
    private const HELD_SECONDS = 60;
    private const WAIT_SECONDS = 15;

    public function handle(Request $request, Closure $next): Response
    {
        $lock = Cache::lock('trip-assignment', self::HELD_SECONDS);
        try {
            $lock->block(self::WAIT_SECONDS);
        } catch (LockTimeoutException) {
            $message = 'يجري الآن حفظ رحلة أخرى. انتظر لحظات ثم أعد المحاولة.';
            return response()->json(['success' => false, 'status' => 'error', 'error' => $message, 'message' => $message], 409);
        }
        try {
            return $next($request);
        } finally {
            $lock->release();
        }
    }
}
