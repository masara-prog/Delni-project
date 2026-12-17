<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// «أفضل موسم للزيارة» is no longer asked for a beach: the column is removed (SQL Server only, as the other changes)
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv' || DB::selectOne("SELECT COL_LENGTH('beaches', 'best_season') AS l")->l === null) {
            return;
        }
        // Drop a default or check constraint on the column first, if one exists
        foreach (DB::select("SELECT name FROM sys.default_constraints WHERE parent_object_id = OBJECT_ID('beaches') AND COL_NAME(parent_object_id, parent_column_id) = 'best_season'
                             UNION SELECT name FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('beaches') AND definition LIKE '%best_season%'") as $c) {
            DB::unprepared("ALTER TABLE beaches DROP CONSTRAINT [{$c->name}]");
        }
        DB::unprepared('ALTER TABLE beaches DROP COLUMN best_season');
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'sqlsrv') {
            DB::unprepared('ALTER TABLE beaches ADD best_season NVARCHAR(100) NULL');
        }
    }
};
