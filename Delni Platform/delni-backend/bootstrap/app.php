<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->api(prepend: [\App\Http\Middleware\RefuseBrokenText::class]);
        $middleware->alias(['role' => \App\Http\Middleware\RequireRole::class, 'expiry.recheck' => \App\Http\Middleware\RecheckExpiryAlerts::class,
            'one.assignment' => \App\Http\Middleware\OneAssignmentAtATime::class]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // A database error is written to the log only: the user gets an Arabic message, never the SQL text,
        // table or column names (even when APP_DEBUG is on)
        $exceptions->render(function (\Illuminate\Database\QueryException $e, \Illuminate\Http\Request $request) {
            if ($request->is('api/*')) {
                \Illuminate\Support\Facades\Log::error($e->getMessage());
                // The same record was saved a moment ago (the form sent twice): the unique key kept only the first one
                if ($e instanceof \Illuminate\Database\UniqueConstraintViolationException || in_array((int) ($e->errorInfo[1] ?? 0), [2601, 2627], true)) {
                    $message = $request->is('api/auth/register/*')
                        ? 'هذه البيانات مسجلة مسبقاً. إذا أرسلت الطلب للتو فقد وصل، ولا حاجة لإعادة التسجيل.'
                        : 'هذا السجل محفوظ مسبقاً، ولم يُكرَّر.';
                    return response()->json(['success' => false, 'status' => 'error', 'message' => $message, 'error' => $message], 409);
                }
                // The database refused a value the request sent (too long, out of range, not a date or number)
                if (in_array((string) ($e->errorInfo[0] ?? $e->getCode()), ['22001', '22003', '22007', '22008', '22018', '22021'], true)) {
                    return response()->json(['success' => false, 'status' => 'error',
                        'message' => 'إحدى القيم المدخلة غير صحيحة أو أطول من المسموح', 'error' => 'إحدى القيم المدخلة غير صحيحة أو أطول من المسموح'], 422);
                }
                return response()->json([
                    'success' => false,
                    'status' => 'error',
                    'message' => 'تعذر حفظ البيانات بسبب خطأ في قاعدة البيانات. يرجى المحاولة مرة أخرى أو التواصل مع الدعم الفني.',
                ], 500);
            }
        });
        // A malformed request (a list where a text is expected, a broken date or number) is the sender's mistake, not a
        // server fault: it is logged and answered with 422
        $exceptions->render(function (\Throwable $e, \Illuminate\Http\Request $request) {
            $badInput = ($e instanceof \ErrorException && str_contains($e->getMessage(), 'to string conversion'))
                || $e instanceof \Carbon\Exceptions\InvalidFormatException || $e instanceof \DateMalformedStringException
                || (($e instanceof \TypeError || $e instanceof \ValueError) && \App\Support\OddInput::in($request));
            if ($badInput && $request->is('api/*')) {
                return response()->json(['success' => false, 'status' => 'error',
                    'message' => 'البيانات المدخلة غير صحيحة', 'error' => 'البيانات المدخلة غير صحيحة'], 422);
            }
        });
        // Too many requests in a minute (sign-in, sign-up, messages): an Arabic message instead of "Too Many Attempts."
        $exceptions->render(function (\Illuminate\Http\Exceptions\ThrottleRequestsException $e, \Illuminate\Http\Request $request) {
            if ($request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'status' => 'error',
                    'message' => 'محاولات كثيرة متتالية، يرجى الانتظار دقيقة ثم إعادة المحاولة.',
                ], 429, $e->getHeaders());
            }
        });
    })->create();
