<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * 1) restaurant_branches: a restaurant can have several branches (one row each), so a tourist sees the branch nearest
 *    to them. The restaurant's own city and map link stay its main branch.
 * 2) trip_highlights («لا تفوّتها»): what the admin suggests on a trip (an artefact to see, a local dish, a traditional
 *    dress, an experience…). Each row belongs to exactly one trip: a daily one or a multi-day one (CHECK below).
 * Raw SQL so the keys have the exact types of the tables they point to (VARCHAR(50)), as SQL Server needs.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return; // the tests build these tables in tests/Support/InMemorySchema.php
        }
        DB::statement(<<<'SQL'
IF OBJECT_ID('dbo.restaurant_branches', 'U') IS NULL
CREATE TABLE dbo.restaurant_branches (
    branch_id INT IDENTITY(1,1) NOT NULL,
    facility_id VARCHAR(50) NOT NULL,
    branch_name NVARCHAR(150) NOT NULL,
    city NVARCHAR(100) NOT NULL,
    address NVARCHAR(255) NULL,
    google_maps_url NVARCHAR(500) NULL,
    phone_number VARCHAR(20) NULL,
    working_hours NVARCHAR(100) NULL,
    branch_order SMALLINT NOT NULL CONSTRAINT df_restaurant_branches_order DEFAULT 1,
    CONSTRAINT pk_restaurant_branches PRIMARY KEY (branch_id),
    CONSTRAINT fk_restaurant_branches_facility FOREIGN KEY (facility_id) REFERENCES dbo.restaurants_cafes (facility_id) ON DELETE CASCADE,
    CONSTRAINT uq_restaurant_branches_name UNIQUE (facility_id, branch_name),
    CONSTRAINT ck_restaurant_branches_order CHECK (branch_order > 0)
);
SQL);
        DB::statement(<<<'SQL'
IF OBJECT_ID('dbo.trip_highlights', 'U') IS NULL
CREATE TABLE dbo.trip_highlights (
    highlight_id INT IDENTITY(1,1) NOT NULL,
    daily_trip_id VARCHAR(50) NULL,
    weekly_trip_id VARCHAR(50) NULL,
    category NVARCHAR(30) NOT NULL,
    title NVARCHAR(150) NOT NULL,
    description NVARCHAR(600) NULL,
    location_name NVARCHAR(150) NULL,
    photo_url NVARCHAR(500) NULL,
    highlight_order SMALLINT NOT NULL CONSTRAINT df_trip_highlights_order DEFAULT 1,
    created_at DATETIME2 NOT NULL CONSTRAINT df_trip_highlights_created DEFAULT SYSDATETIME(),
    CONSTRAINT pk_trip_highlights PRIMARY KEY (highlight_id),
    CONSTRAINT fk_trip_highlights_daily FOREIGN KEY (daily_trip_id) REFERENCES dbo.daily_trips (daily_trip_id) ON DELETE CASCADE,
    CONSTRAINT fk_trip_highlights_multi_day FOREIGN KEY (weekly_trip_id) REFERENCES dbo.multi_day_trips (weekly_trip_id) ON DELETE CASCADE,
    CONSTRAINT ck_trip_highlights_one_trip CHECK ((daily_trip_id IS NULL AND weekly_trip_id IS NOT NULL) OR (daily_trip_id IS NOT NULL AND weekly_trip_id IS NULL)),
    CONSTRAINT ck_trip_highlights_category CHECK (category IN (N'أثر', N'أكلة', N'لباس', N'تجربة', N'منظر', N'هدية')),
    CONSTRAINT ck_trip_highlights_order CHECK (highlight_order > 0)
);
SQL);
        DB::statement("IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_trip_highlights_daily') CREATE INDEX ix_trip_highlights_daily ON dbo.trip_highlights (daily_trip_id, highlight_order)");
        DB::statement("IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_trip_highlights_multi_day') CREATE INDEX ix_trip_highlights_multi_day ON dbo.trip_highlights (weekly_trip_id, highlight_order)");
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        DB::statement("IF OBJECT_ID('dbo.trip_highlights', 'U') IS NOT NULL DROP TABLE dbo.trip_highlights");
        DB::statement("IF OBJECT_ID('dbo.restaurant_branches', 'U') IS NOT NULL DROP TABLE dbo.restaurant_branches");
    }
};
