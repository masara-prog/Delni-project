<?php

namespace App\Http\Middleware;

use App\Support\ContractExpiryAlerts;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * On routes that save a licence or contract end date (drivers, companies, hotels, restaurants, guides):
 * after a successful save the expiry alerts are checked at once, so a date set to tomorrow or today
 * notifies the people concerned straight away instead of at the next hourly check.
 */
class RecheckExpiryAlerts
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        if ($response->isSuccessful()) {
            try {
                ContractExpiryAlerts::run();
            } catch (\Throwable $e) {
                // The save itself succeeded: an alert problem is logged, never shown as a failed save
                report($e);
            }
        }
        return $response;
    }
}
