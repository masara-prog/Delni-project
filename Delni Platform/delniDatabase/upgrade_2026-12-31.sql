-- 2026-12-31 (written 2026-12-23): beaches and handicrafts get a partnership contract, like hotels, restaurants and malls.
--   New columns: beaches.contract_start_date, beaches.contract_end_date, handicrafts.contract_start_date, handicrafts.contract_end_date
--   (DATE, may be empty), and a check that the end is not before the start.
--   The admin is reminded 30 days before the end; on the end date the place is stopped («موقوف») until the contract is renewed.
--   Their key (beach_id, craft_id) is now typed by the admin as «رقم التعاقد» (contract number); no change is needed for that.
-- Safe to run more than once. Run on DelniDB after "git pull".
USE DelniDB;
GO

IF COL_LENGTH('beaches', 'contract_start_date') IS NULL ALTER TABLE beaches ADD contract_start_date DATE NULL;
IF COL_LENGTH('beaches', 'contract_end_date') IS NULL ALTER TABLE beaches ADD contract_end_date DATE NULL;
IF COL_LENGTH('handicrafts', 'contract_start_date') IS NULL ALTER TABLE handicrafts ADD contract_start_date DATE NULL;
IF COL_LENGTH('handicrafts', 'contract_end_date') IS NULL ALTER TABLE handicrafts ADD contract_end_date DATE NULL;
GO
IF OBJECT_ID('CK_beaches_contract_dates') IS NULL
    ALTER TABLE beaches ADD CONSTRAINT CK_beaches_contract_dates CHECK (contract_end_date IS NULL OR contract_start_date IS NULL OR contract_end_date >= contract_start_date);
IF OBJECT_ID('CK_handicrafts_contract_dates') IS NULL
    ALTER TABLE handicrafts ADD CONSTRAINT CK_handicrafts_contract_dates CHECK (contract_end_date IS NULL OR contract_start_date IS NULL OR contract_end_date >= contract_start_date);
GO
