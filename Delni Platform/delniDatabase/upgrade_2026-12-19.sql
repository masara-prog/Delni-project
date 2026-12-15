-- 2026-12-19: the trip route («خط سير الرحلة»): the cities the trip passes through, in order,
-- typed by the admin when creating a daily or multi-day trip and shown on the trip page as «طرابلس ← غريان ← غدامس».
-- One row per city. Safe to run more than once. Run on DelniDB after "git pull".
USE DelniDB;
GO
IF OBJECT_ID('dbo.daily_trip_cities', 'U') IS NULL
CREATE TABLE dbo.daily_trip_cities (
    daily_trip_id VARCHAR(50) NOT NULL,
    city_order SMALLINT NOT NULL,
    city_name NVARCHAR(100) NOT NULL,
    CONSTRAINT pk_daily_trip_cities PRIMARY KEY (daily_trip_id, city_order),
    CONSTRAINT fk_daily_trip_cities_trip FOREIGN KEY (daily_trip_id) REFERENCES dbo.daily_trips (daily_trip_id) ON DELETE CASCADE
);
GO
IF OBJECT_ID('dbo.multi_day_trip_cities', 'U') IS NULL
CREATE TABLE dbo.multi_day_trip_cities (
    weekly_trip_id VARCHAR(50) NOT NULL,
    city_order SMALLINT NOT NULL,
    city_name NVARCHAR(100) NOT NULL,
    CONSTRAINT pk_multi_day_trip_cities PRIMARY KEY (weekly_trip_id, city_order),
    CONSTRAINT fk_multi_day_trip_cities_trip FOREIGN KEY (weekly_trip_id) REFERENCES dbo.multi_day_trips (weekly_trip_id) ON DELETE CASCADE
);
GO
