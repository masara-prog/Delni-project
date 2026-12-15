-- 2026-12-18: the event "العنوان" (address) field is removed.
-- The request form no longer asks for it: the venue name, the city and the map link say where the event is.
-- Safe to run more than once. Run on DelniDB after "git pull".
USE DelniDB;
GO
IF COL_LENGTH('dbo.events', 'address') IS NOT NULL
    ALTER TABLE dbo.events DROP COLUMN address;
GO
