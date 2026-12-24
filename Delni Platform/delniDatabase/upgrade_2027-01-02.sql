-- 2027-01-02 (written 2026-12-24): a restaurant branch keeps only its name, city, phone and Google Maps link.
--   «العنوان» and «أوقات العمل» were removed from the admin form, the site and the app, so these columns are dropped:
--   restaurant_branches.address and restaurant_branches.working_hours.
-- Safe to run more than once: nothing happens when the columns are already gone. Run on DelniDB after "git pull".
USE DelniDB;
GO

DECLARE @col SYSNAME, @c SYSNAME, @sql NVARCHAR(400);
DECLARE cols CURSOR LOCAL FAST_FORWARD FOR SELECT v FROM (VALUES (N'address'), (N'working_hours')) x(v);
OPEN cols;
FETCH NEXT FROM cols INTO @col;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF COL_LENGTH('restaurant_branches', @col) IS NOT NULL
    BEGIN
        -- a default or check constraint on the column has to go first
        DECLARE cons CURSOR LOCAL FAST_FORWARD FOR
            SELECT name FROM sys.default_constraints
             WHERE parent_object_id = OBJECT_ID('restaurant_branches') AND COL_NAME(parent_object_id, parent_column_id) = @col
            UNION
            SELECT name FROM sys.check_constraints
             WHERE parent_object_id = OBJECT_ID('restaurant_branches') AND definition LIKE N'%' + @col + N'%';
        OPEN cons;
        FETCH NEXT FROM cons INTO @c;
        WHILE @@FETCH_STATUS = 0
        BEGIN
            SET @sql = N'ALTER TABLE restaurant_branches DROP CONSTRAINT [' + @c + N']';
            EXEC (@sql);
            FETCH NEXT FROM cons INTO @c;
        END
        CLOSE cons; DEALLOCATE cons;
        SET @sql = N'ALTER TABLE restaurant_branches DROP COLUMN [' + @col + N']';
        EXEC (@sql);
    END
    FETCH NEXT FROM cols INTO @col;
END
CLOSE cols; DEALLOCATE cols;
GO
