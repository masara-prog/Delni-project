<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * The trip's route as a list of cities, typed by the admin when creating the trip, shown on the trip page under the
 * route map as «طرابلس ← غريان ← غدامس». One row per city, in travel order (like the trip photos tables).
 * Raw SQL so the key has the trips' exact type (VARCHAR(50)), which a foreign key needs on SQL Server.
 * The same statements are in delniDatabase/upgrade_2026-12-19.sql.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::statement(<<<'SQL'
IF OBJECT_ID('dbo.daily_trip_cities', 'U') IS NULL
CREATE TABLE dbo.daily_trip_cities (
    daily_trip_id VARCHAR(50) NOT NULL,
    city_order SMALLINT NOT NULL,
    city_name NVARCHAR(100) NOT NULL,
    CONSTRAINT pk_daily_trip_cities PRIMARY KEY (daily_trip_id, city_order),
    CONSTRAINT fk_daily_trip_cities_trip FOREIGN KEY (daily_trip_id) REFERENCES dbo.daily_trips (daily_trip_id) ON DELETE CASCADE
);
SQL);
        DB::statement(<<<'SQL'
IF OBJECT_ID('dbo.multi_day_trip_cities', 'U') IS NULL
CREATE TABLE dbo.multi_day_trip_cities (
    weekly_trip_id VARCHAR(50) NOT NULL,
    city_order SMALLINT NOT NULL,
    city_name NVARCHAR(100) NOT NULL,
    CONSTRAINT pk_multi_day_trip_cities PRIMARY KEY (weekly_trip_id, city_order),
    CONSTRAINT fk_multi_day_trip_cities_trip FOREIGN KEY (weekly_trip_id) REFERENCES dbo.multi_day_trips (weekly_trip_id) ON DELETE CASCADE
);
SQL);
    }

    public function down(): void
    {
        DB::statement("IF OBJECT_ID('dbo.multi_day_trip_cities', 'U') IS NOT NULL DROP TABLE dbo.multi_day_trip_cities");
        DB::statement("IF OBJECT_ID('dbo.daily_trip_cities', 'U') IS NOT NULL DROP TABLE dbo.daily_trip_cities");
    }
};
