-- 2027-01-05 (written 2026-12-27): hotels, restaurants/cafes, malls and beaches get an optional e-mail address,
-- so the partner itself receives the contract reminders by e-mail (two months and one month before the end, the stop
-- two weeks before, and the end), as the admin does inside the platform. The partners have no accounts on Delni.
-- Safe to run more than once: a column that is already there is left as it is. Run on DelniDB after "git pull".
USE DelniDB;
GO

IF COL_LENGTH('hotels', 'email') IS NULL ALTER TABLE hotels ADD email NVARCHAR(100) NULL;
IF COL_LENGTH('restaurants_cafes', 'email') IS NULL ALTER TABLE restaurants_cafes ADD email NVARCHAR(100) NULL;
IF COL_LENGTH('malls', 'email') IS NULL ALTER TABLE malls ADD email NVARCHAR(100) NULL;
IF COL_LENGTH('beaches', 'email') IS NULL ALTER TABLE beaches ADD email NVARCHAR(100) NULL;
GO
