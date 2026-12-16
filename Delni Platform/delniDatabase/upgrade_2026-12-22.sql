-- 2026-12-22 (written 2026-12-16): tourist experiences, souvenirs of landmarks, licence restriction stamps.
--   1. tourist_experiences (+ tourist_experience_photos): a signed-in tourist shares an experience (an optional
--      comment and one or more photos) of a trip, hotel, restaurant/cafe, mall or promotional ad. Published at once;
--      the admin may hide one (status N'مخفي'); never deleted.
--   2. place_souvenirs: what a visitor can buy or take home from a landmark (a name and a photo), added by the admin
--      and shown on the trips that visit that landmark. status N'موقوف' hides one.
--   3. licence_suspended_at on tour_guides, drivers and transportation_companies: set when the account is restricted
--      two weeks before its licence (company: contract) ends; cleared, and the account restored, once it is renewed.
--      An account the admin stopped by hand (no stamp) is never restored automatically.
-- Safe to run more than once. Run on DelniDB after "git pull".
USE DelniDB;
GO

/* ---------- 1. Tourist experiences ---------- */
IF OBJECT_ID('dbo.tourist_experiences', 'U') IS NULL
    CREATE TABLE dbo.tourist_experiences (
        experience_id NVARCHAR(50) NOT NULL CONSTRAINT PK_tourist_experiences PRIMARY KEY,
        tourist_id VARCHAR(50) NOT NULL CONSTRAINT FK_tourist_experiences_tourist REFERENCES dbo.tourists(tourist_id),
        item_type NVARCHAR(20) NOT NULL,       -- daily / weekly / hotel / restaurant / mall / event
        item_id NVARCHAR(50) NOT NULL,
        comment_text NVARCHAR(2000) NULL,
        status NVARCHAR(20) NOT NULL CONSTRAINT DF_tourist_experiences_status DEFAULT (N'منشور'),
        created_at DATETIME NOT NULL CONSTRAINT DF_tourist_experiences_created DEFAULT (GETDATE()),
        CONSTRAINT CK_tourist_experiences_type CHECK (item_type IN (N'daily', N'weekly', N'hotel', N'restaurant', N'mall', N'event')),
        CONSTRAINT CK_tourist_experiences_status CHECK (status IN (N'منشور', N'مخفي'))
    );
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_tourist_experiences_item' AND object_id = OBJECT_ID('dbo.tourist_experiences'))
    CREATE INDEX IX_tourist_experiences_item ON dbo.tourist_experiences(item_type, item_id);
GO
IF OBJECT_ID('dbo.tourist_experience_photos', 'U') IS NULL
    CREATE TABLE dbo.tourist_experience_photos (
        experience_id NVARCHAR(50) NOT NULL CONSTRAINT FK_experience_photos_experience REFERENCES dbo.tourist_experiences(experience_id),
        photo_order TINYINT NOT NULL,
        photo_url NVARCHAR(500) NOT NULL,
        CONSTRAINT PK_tourist_experience_photos PRIMARY KEY (experience_id, photo_order)
    );
GO

/* ---------- 2. Souvenirs of landmarks ---------- */
IF OBJECT_ID('dbo.place_souvenirs', 'U') IS NULL
    CREATE TABLE dbo.place_souvenirs (
        souvenir_id NVARCHAR(50) NOT NULL CONSTRAINT PK_place_souvenirs PRIMARY KEY,
        place_id VARCHAR(50) NOT NULL CONSTRAINT FK_place_souvenirs_place REFERENCES dbo.places_tourist(place_id),
        souvenir_name NVARCHAR(150) NOT NULL,
        photo_url NVARCHAR(500) NOT NULL,
        status NVARCHAR(20) NOT NULL CONSTRAINT DF_place_souvenirs_status DEFAULT (N'نشط'),
        created_at DATETIME NOT NULL CONSTRAINT DF_place_souvenirs_created DEFAULT (GETDATE())
    );
GO

/* ---------- 3. Licence restriction stamps ---------- */
IF COL_LENGTH('dbo.tour_guides', 'licence_suspended_at') IS NULL
    ALTER TABLE dbo.tour_guides ADD licence_suspended_at DATETIME NULL;
GO
IF COL_LENGTH('dbo.drivers', 'licence_suspended_at') IS NULL
    ALTER TABLE dbo.drivers ADD licence_suspended_at DATETIME NULL;
GO
IF COL_LENGTH('dbo.transportation_companies', 'licence_suspended_at') IS NULL
    ALTER TABLE dbo.transportation_companies ADD licence_suspended_at DATETIME NULL;
GO
