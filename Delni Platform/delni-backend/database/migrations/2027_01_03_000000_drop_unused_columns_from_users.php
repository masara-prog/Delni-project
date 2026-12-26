<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

// Two columns from Laravel's starter users table that Delni never used: admin e-mails are not verified by link, and
// sign-in uses API tokens, not a "remember me" cookie. Both were empty in every row. Same as delniDatabase/upgrade_2027-01-03.sql.
return new class extends Migration
{
    private const COLUMNS = ['email_verified_at', 'remember_token'];

    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        foreach (self::COLUMNS as $col) {
            if (DB::selectOne("SELECT COL_LENGTH('users', ?) AS l", [$col])->l === null) {
                continue;
            }
            foreach (DB::select("SELECT name FROM sys.default_constraints WHERE parent_object_id = OBJECT_ID('users') AND COL_NAME(parent_object_id, parent_column_id) = ?
                                 UNION SELECT name FROM sys.check_constraints WHERE parent_object_id = OBJECT_ID('users') AND definition LIKE ?", [$col, "%{$col}%"]) as $c) {
                DB::unprepared("ALTER TABLE users DROP CONSTRAINT [{$c->name}]");
            }
            DB::unprepared("ALTER TABLE users DROP COLUMN {$col}");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'sqlsrv') {
            DB::unprepared('ALTER TABLE users ADD email_verified_at DATETIME NULL, remember_token NVARCHAR(100) NULL');
        }
    }
};
