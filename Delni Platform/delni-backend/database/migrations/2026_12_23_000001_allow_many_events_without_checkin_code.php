<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * events.checkin_code is unique but empty until the ad is approved. On SQL Server a plain unique index lets only one
 * row be NULL, so a second ad waiting for review could not be saved. The index now covers filled codes only.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return; // SQLite and MySQL already allow many NULLs in a unique index
        }
        DB::unprepared("
IF EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'events_checkin_code_unique' AND object_id = OBJECT_ID('dbo.events'))
    DROP INDEX events_checkin_code_unique ON dbo.events;
CREATE UNIQUE INDEX events_checkin_code_unique ON dbo.events (checkin_code) WHERE checkin_code IS NOT NULL;
");
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        DB::unprepared("
DROP INDEX events_checkin_code_unique ON dbo.events;
CREATE UNIQUE INDEX events_checkin_code_unique ON dbo.events (checkin_code);
");
    }
};
