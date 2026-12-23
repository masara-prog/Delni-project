<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Beaches and handicrafts get a partnership contract like hotels, restaurants and malls: a start and an end date.
 * The admin is reminded 30 days before the end, and the place is stopped («موقوف») when it ends.
 * Same as delniDatabase/upgrade_2026-12-31.sql.
 */
return new class extends Migration
{
    private const TABLES = ['beaches', 'handicrafts'];

    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        foreach (self::TABLES as $t) {
            DB::statement("IF COL_LENGTH('$t', 'contract_start_date') IS NULL ALTER TABLE $t ADD contract_start_date DATE NULL");
            DB::statement("IF COL_LENGTH('$t', 'contract_end_date') IS NULL ALTER TABLE $t ADD contract_end_date DATE NULL");
            DB::statement("IF OBJECT_ID('CK_{$t}_contract_dates') IS NULL
                ALTER TABLE $t ADD CONSTRAINT CK_{$t}_contract_dates CHECK (contract_end_date IS NULL OR contract_start_date IS NULL OR contract_end_date >= contract_start_date)");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        foreach (self::TABLES as $t) {
            DB::statement("IF OBJECT_ID('CK_{$t}_contract_dates') IS NOT NULL ALTER TABLE $t DROP CONSTRAINT CK_{$t}_contract_dates");
            DB::statement("IF COL_LENGTH('$t', 'contract_end_date') IS NOT NULL ALTER TABLE $t DROP COLUMN contract_end_date");
            DB::statement("IF COL_LENGTH('$t', 'contract_start_date') IS NOT NULL ALTER TABLE $t DROP COLUMN contract_start_date");
        }
    }
};
