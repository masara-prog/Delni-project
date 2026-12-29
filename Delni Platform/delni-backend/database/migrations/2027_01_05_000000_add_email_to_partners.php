<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Hotels, restaurants/cafes, malls and beaches get an optional e-mail address: the partner receives the contract
 * reminders by e-mail. Same as delniDatabase/upgrade_2027-01-05.sql.
 */
return new class extends Migration
{
    private const TABLES = ['hotels', 'restaurants_cafes', 'malls', 'beaches'];

    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        foreach (self::TABLES as $t) {
            DB::statement("IF OBJECT_ID('$t') IS NOT NULL AND COL_LENGTH('$t', 'email') IS NULL ALTER TABLE $t ADD email NVARCHAR(100) NULL");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        foreach (self::TABLES as $t) {
            DB::statement("IF COL_LENGTH('$t', 'email') IS NOT NULL ALTER TABLE $t DROP COLUMN email");
        }
    }
};
