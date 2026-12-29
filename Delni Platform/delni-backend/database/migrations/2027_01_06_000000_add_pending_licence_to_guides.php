<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * A verified guide's licence renewal (new expiry date and/or document) waits for the admin's approval in these
 * columns. Same as delniDatabase/upgrade_2027-01-06.sql.
 */
return new class extends Migration
{
    private const COLUMNS = [
        'pending_license_expiry_date' => 'DATE NULL',
        'pending_certificate_file' => 'NVARCHAR(MAX) NULL',
        'pending_licence_at' => 'DATETIME2 NULL',
    ];

    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        foreach (self::COLUMNS as $c => $type) {
            DB::statement("IF COL_LENGTH('tour_guides', '$c') IS NULL ALTER TABLE tour_guides ADD $c $type");
        }
        \Illuminate\Support\Facades\Cache::forget('tour_guides_columns');
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        foreach (array_keys(self::COLUMNS) as $c) {
            DB::statement("IF COL_LENGTH('tour_guides', '$c') IS NOT NULL ALTER TABLE tour_guides DROP COLUMN $c");
        }
        \Illuminate\Support\Facades\Cache::forget('tour_guides_columns');
    }
};
