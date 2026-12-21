-- 2026-12-29 (written 2026-12-19): every list shows records in the order they were added (the newest last).
--   created_at (DATETIME2, filled by SQL Server on insert) is added to the tables that did not have it:
--   hotels, restaurants_cafes, places_tourist, drivers, vehicles, transportation_companies, daily_trips,
--   multi_day_trips, offers_daily_trips, offers_multi_day_trips.
--   Rows already there get the best date we can find, once, when the column is added:
--     - the upload time written in their first photo's file name (hotel-<id>-1-1797676809151.jpg -> milliseconds since 1970, UTC);
--     - trips and offers: the date in their id (DT-261103100914-9000 = 2026-11-03 10:09:14, DO-/WT-/WO- alike);
--     - otherwise 2026-10-01, so they stay before everything added later (ties are ordered by id).
-- Safe to run more than once: a table that already has created_at is left as it is. Run on DelniDB after "git pull".
USE DelniDB;
GO

DECLARE @tz INT = DATEDIFF(MINUTE, SYSUTCDATETIME(), SYSDATETIME());
DECLARE @t SYSNAME, @sql NVARCHAR(MAX);

-- photo file name -> local time (NULL when the name carries no upload time)
DECLARE @fromPhoto NVARCHAR(MAX) = N'
    CASE WHEN TRY_CAST(SUBSTRING(u, LEN(u) - CHARINDEX(''-'', REVERSE(u)) + 2, 13) AS BIGINT) BETWEEN 1700000000000 AND 1999999999999
         THEN DATEADD(MINUTE, @tz, DATEADD(MILLISECOND, TRY_CAST(SUBSTRING(u, LEN(u) - CHARINDEX(''-'', REVERSE(u)) + 2, 13) AS BIGINT) % 1000,
              DATEADD(SECOND, TRY_CAST(SUBSTRING(u, LEN(u) - CHARINDEX(''-'', REVERSE(u)) + 2, 13) AS BIGINT) / 1000, CAST(''19700101'' AS DATETIME2(3)))))
    END';
-- trip id DT-YYMMDDhhmmss-xxxx / WT-YYMMDDhhmmss-xxxx -> local time
DECLARE @fromTripId NVARCHAR(MAX) = N'
    TRY_CONVERT(DATETIME2(3), ''20'' + SUBSTRING(i, 4, 2) + ''-'' + SUBSTRING(i, 6, 2) + ''-'' + SUBSTRING(i, 8, 2) + '' ''
        + SUBSTRING(i, 10, 2) + '':'' + SUBSTRING(i, 12, 2) + '':'' + SUBSTRING(i, 14, 2), 120)';

DECLARE @plan TABLE (t SYSNAME, backfill NVARCHAR(MAX));
INSERT INTO @plan VALUES
 (N'hotels', N'UPDATE h SET created_at = d.v FROM hotels h CROSS APPLY (SELECT MIN(' + @fromPhoto + N') v FROM (SELECT photo_url u FROM hotel_photos p WHERE p.hotel_id = h.hotel_id) x) d WHERE d.v IS NOT NULL;'),
 (N'restaurants_cafes', N'UPDATE r SET created_at = d.v FROM restaurants_cafes r CROSS APPLY (SELECT MIN(' + @fromPhoto + N') v FROM (SELECT photo_url u FROM restaurant_photos p WHERE p.facility_id = r.facility_id) x) d WHERE d.v IS NOT NULL;'),
 (N'places_tourist', N'UPDATE p SET created_at = d.v FROM places_tourist p CROSS APPLY (SELECT ' + @fromPhoto + N' v FROM (SELECT p.place_image u) x) d WHERE d.v IS NOT NULL;'),
 (N'vehicles', N'UPDATE v SET created_at = d.v FROM vehicles v CROSS APPLY (SELECT ' + @fromPhoto + N' v FROM (SELECT v.vehicle_image u) x) d WHERE d.v IS NOT NULL;'),
 (N'drivers', N''),
 (N'transportation_companies', N''),
 (N'daily_trips', N'UPDATE t SET created_at = d.v FROM daily_trips t CROSS APPLY (SELECT ' + @fromTripId + N' v FROM (SELECT t.daily_trip_id i) x) d WHERE d.v IS NOT NULL;'),
 (N'multi_day_trips', N'UPDATE t SET created_at = d.v FROM multi_day_trips t CROSS APPLY (SELECT ' + @fromTripId + N' v FROM (SELECT t.weekly_trip_id i) x) d WHERE d.v IS NOT NULL;'),
 (N'offers_daily_trips', N'UPDATE o SET created_at = d.v FROM offers_daily_trips o CROSS APPLY (SELECT ' + @fromTripId + N' v FROM (SELECT o.offer_daily_id i) x) d WHERE d.v IS NOT NULL;'),
 (N'offers_multi_day_trips', N'UPDATE o SET created_at = d.v FROM offers_multi_day_trips o CROSS APPLY (SELECT ' + @fromTripId + N' v FROM (SELECT o.offer_weekly_id i) x) d WHERE d.v IS NOT NULL;');

DECLARE c CURSOR LOCAL FAST_FORWARD FOR SELECT t, backfill FROM @plan;
OPEN c;
FETCH NEXT FROM c INTO @t, @sql;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF COL_LENGTH(@t, 'created_at') IS NULL
    BEGIN
        EXEC (N'ALTER TABLE dbo.' + @t + N' ADD created_at DATETIME2(3) NOT NULL CONSTRAINT DF_' + @t + N'_created_at DEFAULT SYSDATETIME();');
        EXEC (N'UPDATE dbo.' + @t + N' SET created_at = ''2026-10-01T00:00:00'';');
        IF @sql <> N'' EXEC sp_executesql @sql, N'@tz INT', @tz = @tz;
        PRINT N'created_at added to ' + @t;
    END
    FETCH NEXT FROM c INTO @t, @sql;
END
CLOSE c;
DEALLOCATE c;
GO
