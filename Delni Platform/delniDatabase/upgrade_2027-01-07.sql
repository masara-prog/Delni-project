-- 2027-01-07 (written 2026-12-29): the safety caution shown to a tourist aged 70 or more before booking.
--   * new column senior_ack_at in bookings_daily, bookings_multi_day and private_trips: the time the tourist accepted
--     the caution. NULL for tourists under 70 and for bookings made before this change.
-- Adds columns only; no data is changed. Safe to run more than once. Run on DelniDB after upgrade_2027-01-06.sql.
USE DelniDB;
GO

IF COL_LENGTH('dbo.bookings_daily', 'senior_ack_at') IS NULL
    ALTER TABLE dbo.bookings_daily ADD senior_ack_at DATETIME NULL;
IF COL_LENGTH('dbo.bookings_multi_day', 'senior_ack_at') IS NULL
    ALTER TABLE dbo.bookings_multi_day ADD senior_ack_at DATETIME NULL;
IF COL_LENGTH('dbo.private_trips', 'senior_ack_at') IS NULL
    ALTER TABLE dbo.private_trips ADD senior_ack_at DATETIME NULL;
GO
