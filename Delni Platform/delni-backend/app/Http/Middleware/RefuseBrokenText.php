<?php

namespace App\Http\Middleware;

use App\Support\OddInput;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** A text with a null byte or broken UTF-8 never comes from the site or the app, and neither PHP dates nor SQL Server accept it. */
class RefuseBrokenText
{
    public function handle(Request $request, Closure $next): Response
    {
        if (OddInput::brokenText($request->all())) {
            return response()->json(['success' => false, 'status' => 'error',
                'message' => 'البيانات المدخلة غير صحيحة', 'error' => 'البيانات المدخلة غير صحيحة'], 422);
        }
        return $next($request);
    }
}
