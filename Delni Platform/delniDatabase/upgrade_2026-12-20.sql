-- 2026-12-20: three mall fields are removed: "العنوان" (address), "ملاحظة على المواعيد" (hours_note)
-- and "خصم رواد دلّني" (discount_percentage).
-- Safe to run more than once. Run on DelniDB after "git pull".
USE DelniDB;
GO
IF COL_LENGTH('dbo.malls', 'address') IS NOT NULL
    ALTER TABLE dbo.malls DROP COLUMN address;
GO
IF COL_LENGTH('dbo.malls', 'hours_note') IS NOT NULL
    ALTER TABLE dbo.malls DROP COLUMN hours_note;
GO
DECLARE @df sysname = (SELECT d.name FROM sys.default_constraints d
    JOIN sys.columns c ON c.object_id = d.parent_object_id AND c.column_id = d.parent_column_id
    WHERE d.parent_object_id = OBJECT_ID('dbo.malls') AND c.name = 'discount_percentage');
IF @df IS NOT NULL EXEC('ALTER TABLE dbo.malls DROP CONSTRAINT [' + @df + ']');
GO
IF COL_LENGTH('dbo.malls', 'discount_percentage') IS NOT NULL
    ALTER TABLE dbo.malls DROP COLUMN discount_percentage;
GO
