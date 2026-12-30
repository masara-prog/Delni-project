-- 2027-01-08: «حقيبتي», the tourist's bag. What the tourist puts aside from «ماذا تأخذ معك» on a trip, and whether it
-- was checked before leaving. Taking a thing out keeps the row (in_bag = 0). Safe to run more than once.
USE DelniDB;
GO
SET QUOTED_IDENTIFIER ON;
SET ANSI_NULLS ON;
GO
IF OBJECT_ID('dbo.tourist_bag_items', 'U') IS NULL
CREATE TABLE dbo.tourist_bag_items (
    bag_item_id    INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_tourist_bag_items PRIMARY KEY,
    tourist_id     VARCHAR(50)  NOT NULL CONSTRAINT FK_bag_tourist REFERENCES dbo.tourists(tourist_id),
    daily_trip_id  VARCHAR(50)  NULL CONSTRAINT FK_bag_daily REFERENCES dbo.daily_trips(daily_trip_id),
    weekly_trip_id VARCHAR(50)  NULL CONSTRAINT FK_bag_multi_day REFERENCES dbo.multi_day_trips(weekly_trip_id),
    highlight_id   INT          NULL CONSTRAINT FK_bag_highlight REFERENCES dbo.trip_highlights(highlight_id) ON DELETE CASCADE,
    souvenir_id    NVARCHAR(50) NULL CONSTRAINT FK_bag_souvenir REFERENCES dbo.place_souvenirs(souvenir_id),
    in_bag         BIT          NOT NULL CONSTRAINT DF_bag_in_bag DEFAULT 1,
    is_packed      BIT          NOT NULL CONSTRAINT DF_bag_packed DEFAULT 0,
    created_at     DATETIME2    NOT NULL CONSTRAINT DF_bag_created DEFAULT SYSDATETIME(),
    updated_at     DATETIME2    NULL,
    CONSTRAINT CK_bag_one_trip CHECK ((daily_trip_id IS NULL AND weekly_trip_id IS NOT NULL) OR (daily_trip_id IS NOT NULL AND weekly_trip_id IS NULL)),
    CONSTRAINT CK_bag_one_item CHECK ((highlight_id IS NULL AND souvenir_id IS NOT NULL) OR (highlight_id IS NOT NULL AND souvenir_id IS NULL))
);
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_bag_highlight')
    CREATE UNIQUE INDEX UX_bag_highlight ON dbo.tourist_bag_items (tourist_id, highlight_id) WHERE highlight_id IS NOT NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UX_bag_souvenir')
    CREATE UNIQUE INDEX UX_bag_souvenir ON dbo.tourist_bag_items (tourist_id, daily_trip_id, weekly_trip_id, souvenir_id) WHERE souvenir_id IS NOT NULL;
GO
