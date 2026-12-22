-- 2026-12-30 (written 2026-12-22): a restaurant or café no longer has «ساعات العمل» (working hours).
--   The field was removed from the admin form, the restaurant pages and the app, so the column is dropped:
--   restaurants_cafes.working_hours. (A branch keeps its own hours in restaurant_branches.working_hours.)
-- Safe to run more than once: nothing happens when the column is already gone. Run on DelniDB after "git pull".
USE DelniDB;
GO

IF COL_LENGTH('restaurants_cafes', 'working_hours') IS NOT NULL
BEGIN
    DECLARE @c SYSNAME, @sql NVARCHAR(400);
    -- a default or check constraint on the column has to go first
    DECLARE cons CURSOR LOCAL FAST_FORWARD FOR
        SELECT name FROM sys.default_constraints
         WHERE parent_object_id = OBJECT_ID('restaurants_cafes') AND COL_NAME(parent_object_id, parent_column_id) = 'working_hours'
        UNION
        SELECT name FROM sys.check_constraints
         WHERE parent_object_id = OBJECT_ID('restaurants_cafes') AND definition LIKE '%working_hours%';
    OPEN cons;
    FETCH NEXT FROM cons INTO @c;
    WHILE @@FETCH_STATUS = 0
    BEGIN
        SET @sql = N'ALTER TABLE restaurants_cafes DROP CONSTRAINT [' + @c + N']';
        EXEC (@sql);
        FETCH NEXT FROM cons INTO @c;
    END
    CLOSE cons; DEALLOCATE cons;
    ALTER TABLE restaurants_cafes DROP COLUMN working_hours;
END
GO
