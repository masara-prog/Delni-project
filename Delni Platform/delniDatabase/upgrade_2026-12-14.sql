/* Delni upgrade 2026-12-14: regular cars (category N'سيارة عادية')
   Vehicles may now have 4 or 7 seats as well as 15, 25 or 50.
   Run once on DelniDB (SSMS or sqlcmd). Safe to run again. */
USE [DelniDB];
GO
IF OBJECT_ID('dbo.chk_vehicle_seats', 'C') IS NOT NULL
    ALTER TABLE dbo.vehicles DROP CONSTRAINT chk_vehicle_seats;
GO
ALTER TABLE dbo.vehicles ADD CONSTRAINT chk_vehicle_seats CHECK (seating_capacity IN (4, 7, 15, 25, 50));
GO
