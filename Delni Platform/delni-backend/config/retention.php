<?php

/*
 * Data retention: how long each kind of data is kept before the daily cleanup (php artisan data:cleanup) acts on it.
 *
 * - Bookings, private trips, payments, reviews and contracts are never deleted (financial and operational records).
 * - A tourist account is never deleted either: an inactive account is warned, then deactivated (it can still come back
 *   by signing in), then anonymised: its personal data is wiped while its bookings and reviews stay for the reports.
 * - Files with personal data (a rejected guide's licence, an old company's insurance papers) and technical data
 *   (expired sign-in tokens and reset codes, old notifications and support chats) are deleted for good.
 *
 * Every value can be changed here (or in .env) without touching the code.
 */
return [
    // Run the cleanup at all (the schedule and the once-a-day run from busy endpoints)
    'enabled' => env('RETENTION_ENABLED', true),

    'tourists' => [
        // No sign-in for this many months, and no booking still to come -> a warning by email and notification
        'inactive_months' => (int) env('RETENTION_TOURIST_INACTIVE_MONTHS', 18),
        // Days between the warning and the deactivation
        'warning_days' => (int) env('RETENTION_TOURIST_WARNING_DAYS', 30),
        // Months a deactivated account can still be restored by signing in, before it is anonymised
        'restore_months' => (int) env('RETENTION_TOURIST_RESTORE_MONTHS', 6),
    ],

    // A rejected guide who has not resubmitted within this many days: licence file and photo are deleted
    'rejected_guide_files_days' => (int) env('RETENTION_REJECTED_GUIDE_DAYS', 90),

    // A suspended company whose contract ended this many months ago: its vehicles' insurance images are deleted
    'ended_company_files_months' => (int) env('RETENTION_ENDED_COMPANY_MONTHS', 12),

    'notifications' => [
        'read_months' => (int) env('RETENTION_READ_NOTIFICATIONS_MONTHS', 6),
        'unread_months' => (int) env('RETENTION_UNREAD_NOTIFICATIONS_MONTHS', 12),
    ],

    // A support conversation with no message for this many months is deleted with its messages
    'support_idle_months' => (int) env('RETENTION_SUPPORT_IDLE_MONTHS', 12),

    // Password reset codes are deleted this many minutes after they expire
    'reset_codes_grace_minutes' => 60,

    // Server-side translations of texts are kept this many days in the cache
    'translation_cache_days' => (int) env('RETENTION_TRANSLATION_DAYS', 90),

    // Rows handled per batch, so a large cleanup never locks a table for long
    'batch' => 1000,
];
