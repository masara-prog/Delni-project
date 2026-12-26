-- 2027-01-03 (written 2026-12-25): two columns from Laravel's starter users table that Delni never used are dropped:
--   users.email_verified_at (admin e-mails are not verified by link) and users.remember_token
--   (sign-in uses API tokens, not a "remember me" session cookie). Both were empty in every row.
-- Safe to run more than once: nothing happens when the columns are already gone. Run on DelniDB after "git pull".
USE DelniDB;
GO

DECLARE @col SYSNAME, @c SYSNAME, @sql NVARCHAR(400);
DECLARE cols CURSOR LOCAL FAST_FORWARD FOR SELECT v FROM (VALUES (N'email_verified_at'), (N'remember_token')) x(v);
OPEN cols;
FETCH NEXT FROM cols INTO @col;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF COL_LENGTH('users', @col) IS NOT NULL
    BEGIN
        -- a default or check constraint on the column has to go first
        DECLARE cons CURSOR LOCAL FAST_FORWARD FOR
            SELECT name FROM sys.default_constraints
             WHERE parent_object_id = OBJECT_ID('users') AND COL_NAME(parent_object_id, parent_column_id) = @col
            UNION
            SELECT name FROM sys.check_constraints
             WHERE parent_object_id = OBJECT_ID('users') AND definition LIKE N'%' + @col + N'%';
        OPEN cons;
        FETCH NEXT FROM cons INTO @c;
        WHILE @@FETCH_STATUS = 0
        BEGIN
            SET @sql = N'ALTER TABLE users DROP CONSTRAINT [' + @c + N']';
            EXEC (@sql);
            FETCH NEXT FROM cons INTO @c;
        END
        CLOSE cons; DEALLOCATE cons;
        SET @sql = N'ALTER TABLE users DROP COLUMN [' + @col + N']';
        EXEC (@sql);
    END
    FETCH NEXT FROM cols INTO @col;
END
CLOSE cols; DEALLOCATE cols;
GO
