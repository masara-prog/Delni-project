<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// «يوم الإغلاق الأسبوعي» is no longer asked for a mall (it works every day of the week): the column is removed (SQL Server only, as the other changes)
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv' || DB::selectOne("SELECT COL_LENGTH('malls', 'closed_day') AS l")->l === null) {
            return;
        }
        // Drop a default or check constraint on the column first, if one exists
        foreach (DB::select("SELECT name FROM sys.default_constraints WHERE parent_object_id = OBJECT_ID('malls') AND COL_NAME(parent_object_id, parent_column_id) = 'closed_day'
                             UNION SELECT name FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('malls') AND definition LIKE '%closed_day%'") as $c) {
            DB::unprepared("ALTER TABLE malls DROP CONSTRAINT [{$c->name}]");
        }
        DB::unprepared('ALTER TABLE malls DROP COLUMN closed_day');
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'sqlsrv') {
            DB::unprepared('ALTER TABLE malls ADD closed_day NVARCHAR(20) NULL');
        }
    }
};
