<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// A restaurant branch keeps only its name, city, phone and Google Maps link. «العنوان» and «أوقات العمل» were removed from
// the admin form, the site and the app, so both columns are dropped. Same as delniDatabase/upgrade_2027-01-01.sql.
return new class extends Migration
{
    private const COLUMNS = ['address', 'working_hours'];

    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        foreach (self::COLUMNS as $col) {
            if (DB::selectOne("SELECT COL_LENGTH('restaurant_branches', ?) AS l", [$col])->l === null) {
                continue;
            }
            foreach (DB::select("SELECT name FROM sys.default_constraints WHERE parent_object_id = OBJECT_ID('restaurant_branches') AND COL_NAME(parent_object_id, parent_column_id) = ?
                                 UNION SELECT name FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('restaurant_branches') AND definition LIKE ?", [$col, "%{$col}%"]) as $c) {
                DB::unprepared("ALTER TABLE restaurant_branches DROP CONSTRAINT [{$c->name}]");
            }
            DB::unprepared("ALTER TABLE restaurant_branches DROP COLUMN {$col}");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'sqlsrv') {
            DB::unprepared('ALTER TABLE restaurant_branches ADD address NVARCHAR(255) NULL, working_hours NVARCHAR(100) NULL');
        }
    }
};
