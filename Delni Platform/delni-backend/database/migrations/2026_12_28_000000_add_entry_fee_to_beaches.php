<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Beaches: whether entry is free or paid. One column, the fee in Libyan dinars; 0 means free entry.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        DB::statement("IF COL_LENGTH('beaches', 'entry_fee') IS NULL
            ALTER TABLE beaches ADD entry_fee DECIMAL(10,2) NOT NULL CONSTRAINT DF_beaches_entry_fee DEFAULT 0
                CONSTRAINT CK_beaches_entry_fee CHECK (entry_fee >= 0 AND entry_fee <= 1000)");
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        DB::statement("IF COL_LENGTH('beaches', 'entry_fee') IS NOT NULL
            BEGIN
                ALTER TABLE beaches DROP CONSTRAINT CK_beaches_entry_fee;
                ALTER TABLE beaches DROP CONSTRAINT DF_beaches_entry_fee;
                ALTER TABLE beaches DROP COLUMN entry_fee;
            END");
    }
};
