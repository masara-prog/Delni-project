<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Advertiser accounts (event_organizers sign-in), tourist / guide birth dates and the guide age-limit stamps,
 * beaches (+ features, photos) and Libyan handicrafts (+ photos, each tied to a landmark).
 * The statements are those of delniDatabase/upgrade_2026-12-21.sql, which is safe to run more than once.
 */
return new class extends Migration
{
    public function up(): void
    {
        $sql = file_get_contents(base_path('../delniDatabase/upgrade_2026-12-21.sql'));
        foreach (preg_split('/^\s*GO\s*$/mi', $sql) as $batch) {
            $batch = trim(preg_replace('/^\s*USE\s+\w+;\s*$/mi', '', $batch));
            if ($batch !== '' && !preg_match('/^(--[^\n]*\n?)*$/', $batch)) {
                DB::unprepared($batch);
            }
        }
    }

    public function down(): void
    {
        // Records are never deleted on Delni; the new tables and columns stay.
    }
};
