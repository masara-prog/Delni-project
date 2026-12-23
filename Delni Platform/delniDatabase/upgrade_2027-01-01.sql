-- 2027-01-01 (written 2026-12-23): support is for signed-in accounts only; a visitor never writes to the administration.
--   CK_support_conversations_owner no longer accepts owner_role = 'visitor'.
--   Stops without changing anything if a visitor conversation is still stored.
-- Safe to run more than once. Run on DelniDB after "git pull" (and after upgrade_2026-12-31.sql).
USE DelniDB;
GO

IF EXISTS (SELECT 1 FROM support_conversations WHERE owner_role = 'visitor')
BEGIN
    RAISERROR('support_conversations still holds visitor conversations; nothing was changed.', 16, 1);
    RETURN;
END
IF EXISTS (SELECT 1 FROM sys.check_constraints WHERE name = 'CK_support_conversations_owner')
    ALTER TABLE support_conversations DROP CONSTRAINT CK_support_conversations_owner;
ALTER TABLE support_conversations ADD CONSTRAINT CK_support_conversations_owner CHECK (
    (owner_role = 'tourist' AND tourist_id IS NOT NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL AND organizer_id IS NULL)
 OR (owner_role = 'guide' AND guide_license_number IS NOT NULL AND tourist_id IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL AND organizer_id IS NULL)
 OR (owner_role = 'driver' AND driver_license_number IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND company_contract_number IS NULL AND organizer_id IS NULL)
 OR (owner_role = 'transport' AND company_contract_number IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND organizer_id IS NULL)
 OR (owner_role = 'advertiser' AND organizer_id IS NOT NULL AND tourist_id IS NULL AND guide_license_number IS NULL AND driver_license_number IS NULL AND company_contract_number IS NULL)
);
GO
