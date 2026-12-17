<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * «ماذا تأخذ معك؟»: the trip suggestions get one more category, «غرض» (something to carry: a hat, water, good shoes).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        DB::unprepared(<<<'SQL'
IF OBJECT_ID('ck_trip_highlights_category') IS NOT NULL
    ALTER TABLE trip_highlights DROP CONSTRAINT ck_trip_highlights_category;
ALTER TABLE trip_highlights ADD CONSTRAINT ck_trip_highlights_category
    CHECK (category IN (N'غرض', N'أثر', N'أكلة', N'لباس', N'تجربة', N'منظر', N'هدية'));
SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        DB::unprepared(<<<'SQL'
DELETE FROM trip_highlights WHERE category = N'غرض';
ALTER TABLE trip_highlights DROP CONSTRAINT ck_trip_highlights_category;
ALTER TABLE trip_highlights ADD CONSTRAINT ck_trip_highlights_category
    CHECK (category IN (N'أثر', N'أكلة', N'لباس', N'تجربة', N'منظر', N'هدية'));
SQL);
    }
};
