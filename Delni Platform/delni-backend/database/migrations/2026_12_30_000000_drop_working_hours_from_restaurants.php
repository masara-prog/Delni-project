<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// «ساعات العمل» is no longer kept for a restaurant or café (removed from the form, the pages and the app): the column is
// dropped. A branch keeps its own hours (restaurant_branches.working_hours). Same as delniDatabase/upgrade_2026-12-30.sql.
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv' || DB::selectOne("SELECT COL_LENGTH('restaurants_cafes', 'working_hours') AS l")->l === null) {
            return;
        }
        foreach (DB::select("SELECT name FROM sys.default_constraints WHERE parent_object_id = OBJECT_ID('restaurants_cafes') AND COL_NAME(parent_object_id, parent_column_id) = 'working_hours'
                             UNION SELECT name FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('restaurants_cafes') AND definition LIKE '%working_hours%'") as $c) {
            DB::unprepared("ALTER TABLE restaurants_cafes DROP CONSTRAINT [{$c->name}]");
        }
        DB::unprepared('ALTER TABLE restaurants_cafes DROP COLUMN working_hours');
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'sqlsrv') {
            DB::unprepared('ALTER TABLE restaurants_cafes ADD working_hours NVARCHAR(100) NULL');
        }
    }
};
