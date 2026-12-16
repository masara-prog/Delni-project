-- 2026-12-21 (written 2026-12-16): advertiser accounts, ages, beaches and Libyan handicrafts.
--   1. event_organizers: an organiser can now have its own sign-in (email + password) to send promotional ads;
--      account_status: N'نشط' / N'موقوف' (NULL = an organiser that only sent a request form, no account).
--   2. tourists.birth_date and tour_guides.birth_date (the age is worked out from it). A tourist must be 16 to 80,
--      a guide 25 to 55; a guide past 55 is warned first (age_warned_at), then restricted (age_suspended_at).
--   3. beaches (+ beach_features, beach_photos) and handicrafts (+ handicraft_photos), added by the admin;
--      a handicraft belongs to a landmark (places_tourist). Never deleted: status N'موقوف' hides one.
-- Safe to run more than once. Run on DelniDB after "git pull".
USE DelniDB;
GO

/* ---------- 1. Advertiser accounts ---------- */
IF COL_LENGTH('dbo.event_organizers', 'email') IS NULL
    ALTER TABLE dbo.event_organizers ADD email NVARCHAR(150) NULL;
GO
IF COL_LENGTH('dbo.event_organizers', 'password') IS NULL
    ALTER TABLE dbo.event_organizers ADD password VARCHAR(255) NULL;
GO
IF COL_LENGTH('dbo.event_organizers', 'account_status') IS NULL
    ALTER TABLE dbo.event_organizers ADD account_status NVARCHAR(30) NULL;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'UQ_event_organizers_email' AND object_id = OBJECT_ID('dbo.event_organizers'))
    CREATE UNIQUE INDEX UQ_event_organizers_email ON dbo.event_organizers(email) WHERE email IS NOT NULL;
GO

-- Advertisers sign in with a token like the other accounts: the allowed account types now include them
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_tokens_type' AND parent_object_id = OBJECT_ID('dbo.personal_access_tokens'))
   AND NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_tokens_type' AND definition LIKE '%EventOrganizer%')
    ALTER TABLE dbo.personal_access_tokens DROP CONSTRAINT CK_tokens_type;
GO
IF NOT EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_tokens_type' AND parent_object_id = OBJECT_ID('dbo.personal_access_tokens'))
    ALTER TABLE dbo.personal_access_tokens ADD CONSTRAINT CK_tokens_type CHECK (tokenable_type IN (N'App\Models\Tourist',
        N'App\Models\TourGuide', N'App\Models\Driver', N'App\Models\TransportationCompany', N'App\Models\User', N'App\Models\EventOrganizer'));
GO

/* ---------- 2. Ages ---------- */
IF COL_LENGTH('dbo.tourists', 'birth_date') IS NULL
    ALTER TABLE dbo.tourists ADD birth_date DATE NULL;
GO
IF COL_LENGTH('dbo.tour_guides', 'birth_date') IS NULL
    ALTER TABLE dbo.tour_guides ADD birth_date DATE NULL;
GO
IF COL_LENGTH('dbo.tour_guides', 'age_warned_at') IS NULL
    ALTER TABLE dbo.tour_guides ADD age_warned_at DATETIME NULL;
GO
IF COL_LENGTH('dbo.tour_guides', 'age_suspended_at') IS NULL
    ALTER TABLE dbo.tour_guides ADD age_suspended_at DATETIME NULL;
GO

/* ---------- 3. Beaches ---------- */
IF OBJECT_ID('dbo.beaches', 'U') IS NULL
    CREATE TABLE dbo.beaches (
        beach_id NVARCHAR(50) NOT NULL CONSTRAINT PK_beaches PRIMARY KEY,
        beach_name NVARCHAR(200) NOT NULL,
        city NVARCHAR(100) NOT NULL,
        beach_type NVARCHAR(50) NULL,          -- رملي / صخري / خليج / جزيرة
        description NVARCHAR(MAX) NULL,
        best_season NVARCHAR(100) NULL,
        google_maps_url NVARCHAR(500) NULL,
        status NVARCHAR(30) NOT NULL CONSTRAINT DF_beaches_status DEFAULT (N'نشط'),
        created_at DATETIME NULL CONSTRAINT DF_beaches_created DEFAULT (GETDATE())
    );
GO
IF OBJECT_ID('dbo.beach_features', 'U') IS NULL
    CREATE TABLE dbo.beach_features (
        beach_id NVARCHAR(50) NOT NULL CONSTRAINT FK_beach_features_beach REFERENCES dbo.beaches(beach_id),
        feature NVARCHAR(100) NOT NULL,
        CONSTRAINT PK_beach_features PRIMARY KEY (beach_id, feature)
    );
GO
IF OBJECT_ID('dbo.beach_photos', 'U') IS NULL
    CREATE TABLE dbo.beach_photos (
        beach_id NVARCHAR(50) NOT NULL CONSTRAINT FK_beach_photos_beach REFERENCES dbo.beaches(beach_id),
        photo_order TINYINT NOT NULL,
        photo_url NVARCHAR(MAX) NOT NULL,
        CONSTRAINT PK_beach_photos PRIMARY KEY (beach_id, photo_order)
    );
GO

/* ---------- 3. Libyan handicrafts (each belongs to a landmark) ---------- */
IF OBJECT_ID('dbo.handicrafts', 'U') IS NULL
    CREATE TABLE dbo.handicrafts (
        craft_id NVARCHAR(50) NOT NULL CONSTRAINT PK_handicrafts PRIMARY KEY,
        craft_name NVARCHAR(200) NOT NULL,
        place_id VARCHAR(50) NOT NULL CONSTRAINT FK_handicrafts_place REFERENCES dbo.places_tourist(place_id),
        description NVARCHAR(MAX) NULL,
        materials NVARCHAR(300) NULL,
        market_name NVARCHAR(200) NULL,        -- where tourists can see or buy it
        google_maps_url NVARCHAR(500) NULL,
        status NVARCHAR(30) NOT NULL CONSTRAINT DF_handicrafts_status DEFAULT (N'نشط'),
        created_at DATETIME NULL CONSTRAINT DF_handicrafts_created DEFAULT (GETDATE())
    );
GO
IF OBJECT_ID('dbo.handicraft_photos', 'U') IS NULL
    CREATE TABLE dbo.handicraft_photos (
        craft_id NVARCHAR(50) NOT NULL CONSTRAINT FK_handicraft_photos_craft REFERENCES dbo.handicrafts(craft_id),
        photo_order TINYINT NOT NULL,
        photo_url NVARCHAR(MAX) NOT NULL,
        CONSTRAINT PK_handicraft_photos PRIMARY KEY (craft_id, photo_order)
    );
GO
