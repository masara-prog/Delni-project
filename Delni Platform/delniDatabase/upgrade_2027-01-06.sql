-- 2027-01-06: a verified guide's licence renewal (new expiry date and/or new licence document) waits for the admin.
-- Until the admin approves it, the current date and document stay in force; on approval they replace them,
-- on rejection the request is cleared. Safe to run more than once.
USE DelniDB;
GO
IF COL_LENGTH('tour_guides', 'pending_license_expiry_date') IS NULL
    ALTER TABLE tour_guides ADD pending_license_expiry_date DATE NULL;
GO
IF COL_LENGTH('tour_guides', 'pending_certificate_file') IS NULL
    ALTER TABLE tour_guides ADD pending_certificate_file NVARCHAR(MAX) NULL;
GO
IF COL_LENGTH('tour_guides', 'pending_licence_at') IS NULL
    ALTER TABLE tour_guides ADD pending_licence_at DATETIME2 NULL;
GO
