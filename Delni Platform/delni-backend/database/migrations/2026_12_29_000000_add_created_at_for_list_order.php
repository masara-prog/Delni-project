<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * created_at on hotels, restaurants_cafes, places_tourist, drivers, vehicles, transportation_companies, daily_trips,
 * multi_day_trips and both offer tables, so every list shows records in the order they were added (the newest last).
 * The statements are those of delniDatabase/upgrade_2026-12-29.sql, which is safe to run more than once.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        $sql = file_get_contents(base_path('../delniDatabase/upgrade_2026-12-29.sql'));
        foreach (preg_split('/^\s*GO\s*$/mi', $sql) as $batch) {
            $batch = trim(preg_replace('/^\s*USE\s+\w+;\s*$/mi', '', $batch));
            if ($batch !== '' && !preg_match('/^(--[^\n]*\n?)*$/', $batch)) {
                DB::unprepared($batch);
            }
        }
    }

    public function down(): void
    {
        // Records are never deleted on Delni; the column stays.
    }
};
