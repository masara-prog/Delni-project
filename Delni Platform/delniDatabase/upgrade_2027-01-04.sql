-- 2027-01-04 (written 2026-12-26): handicrafts are simpler. Delni has no contract with a craft, so it keeps only:
--   name, type (one of six), city, Google Maps link, description, whether training courses are offered, and photos.
--   * new columns: craft_type (فخار وخزف / نسيج وسجاد / الفضة والحلي / الجلود والأحذية / السعف والخوص / النحاس والنقش),
--     city (the craft's own city, in place of the link to a landmark) and has_courses (yes / no)
--   * dropped: place_id (and its foreign key), market_name, contract_start_date, contract_end_date and the
--     handicraft_materials table. A saved market name is first added to the end of the description, so nothing is lost.
-- Safe to run more than once. Run on DelniDB after "git pull".
USE DelniDB;
GO

IF COL_LENGTH('handicrafts', 'craft_type') IS NULL ALTER TABLE handicrafts ADD craft_type NVARCHAR(30) NULL;
IF COL_LENGTH('handicrafts', 'city') IS NULL ALTER TABLE handicrafts ADD city NVARCHAR(100) NULL;
IF COL_LENGTH('handicrafts', 'has_courses') IS NULL ALTER TABLE handicrafts ADD has_courses BIT NOT NULL CONSTRAINT DF_handicrafts_courses DEFAULT 0;
GO

-- The city comes from the landmark the craft was linked to
IF COL_LENGTH('handicrafts', 'place_id') IS NOT NULL
    EXEC (N'UPDATE h SET city = p.city FROM handicrafts h JOIN places_tourist p ON p.place_id = h.place_id WHERE h.city IS NULL');
UPDATE handicrafts SET city = N'طرابلس' WHERE city IS NULL OR LTRIM(RTRIM(city)) = N'';
GO

-- The type is read from the craft's name first, then from its materials while that table is still there
UPDATE handicrafts SET craft_type = CASE
        WHEN craft_name LIKE N'%فخار%' OR craft_name LIKE N'%خزف%' THEN N'فخار وخزف'
        WHEN craft_name LIKE N'%نسيج%' OR craft_name LIKE N'%سجاد%' OR craft_name LIKE N'%حياكة%' OR craft_name LIKE N'%مرقوم%' THEN N'نسيج وسجاد'
        WHEN craft_name LIKE N'%فض%' OR craft_name LIKE N'%حلي%' OR craft_name LIKE N'%مجوهرات%' OR craft_name LIKE N'%ذهب%' THEN N'الفضة والحلي'
        WHEN craft_name LIKE N'%جلد%' OR craft_name LIKE N'%جلود%' OR craft_name LIKE N'%أحذية%' OR craft_name LIKE N'%بلغة%' THEN N'الجلود والأحذية'
        WHEN craft_name LIKE N'%سعف%' OR craft_name LIKE N'%خوص%' THEN N'السعف والخوص'
        WHEN craft_name LIKE N'%نحاس%' OR craft_name LIKE N'%نقش%' THEN N'النحاس والنقش' END
 WHERE craft_type IS NULL OR craft_type NOT IN (N'فخار وخزف', N'نسيج وسجاد', N'الفضة والحلي', N'الجلود والأحذية', N'السعف والخوص', N'النحاس والنقش');
IF OBJECT_ID('handicraft_materials') IS NOT NULL
    EXEC (N'UPDATE h SET craft_type = CASE
            WHEN m.txt LIKE N''%نحاس%'' OR m.txt LIKE N''%نقش%'' THEN N''النحاس والنقش''
            WHEN m.txt LIKE N''%فضة%'' OR m.txt LIKE N''%حلي%'' OR m.txt LIKE N''%ذهب%'' THEN N''الفضة والحلي''
            WHEN m.txt LIKE N''%جلد%'' THEN N''الجلود والأحذية''
            WHEN m.txt LIKE N''%سعف%'' OR m.txt LIKE N''%خوص%'' THEN N''السعف والخوص''
            WHEN m.txt LIKE N''%صوف%'' OR m.txt LIKE N''%حرير%'' OR m.txt LIKE N''%قماش%'' OR m.txt LIKE N''%أقمشة%'' THEN N''نسيج وسجاد''
            WHEN m.txt LIKE N''%طين%'' THEN N''فخار وخزف'' END
          FROM handicrafts h
          CROSS APPLY (SELECT STRING_AGG(material_name, N'' '') AS txt FROM handicraft_materials x WHERE x.craft_id = h.craft_id) m
          WHERE h.craft_type IS NULL AND m.txt IS NOT NULL');
UPDATE handicrafts SET craft_type = N'فخار وخزف' WHERE craft_type IS NULL;
GO

-- Where to find it goes into the description before the column is dropped
IF COL_LENGTH('handicrafts', 'market_name') IS NOT NULL
    EXEC (N'UPDATE handicrafts SET description = CASE WHEN description IS NULL OR LTRIM(RTRIM(description)) = N''''
                 THEN N''تجدها في '' + market_name + N''.''
                 ELSE description + N'' تجدها في '' + market_name + N''.'' END
           WHERE market_name IS NOT NULL AND LTRIM(RTRIM(market_name)) <> N''''
             AND (description IS NULL OR CHARINDEX(market_name, description) = 0)');
GO

ALTER TABLE handicrafts ALTER COLUMN craft_type NVARCHAR(30) NOT NULL;
ALTER TABLE handicrafts ALTER COLUMN city NVARCHAR(100) NOT NULL;
IF OBJECT_ID('CK_handicrafts_type') IS NULL
    ALTER TABLE handicrafts ADD CONSTRAINT CK_handicrafts_type
        CHECK (craft_type IN (N'فخار وخزف', N'نسيج وسجاد', N'الفضة والحلي', N'الجلود والأحذية', N'السعف والخوص', N'النحاس والنقش'));
GO

IF OBJECT_ID('FK_handicrafts_place') IS NOT NULL ALTER TABLE handicrafts DROP CONSTRAINT FK_handicrafts_place;
IF OBJECT_ID('CK_handicrafts_contract_dates') IS NOT NULL ALTER TABLE handicrafts DROP CONSTRAINT CK_handicrafts_contract_dates;
GO

DECLARE @col SYSNAME, @c SYSNAME, @sql NVARCHAR(400);
DECLARE cols CURSOR LOCAL FAST_FORWARD FOR
    SELECT v FROM (VALUES (N'place_id'), (N'market_name'), (N'contract_start_date'), (N'contract_end_date')) x(v);
OPEN cols;
FETCH NEXT FROM cols INTO @col;
WHILE @@FETCH_STATUS = 0
BEGIN
    IF COL_LENGTH('handicrafts', @col) IS NOT NULL
    BEGIN
        -- an index, default or check on the column has to go first
        DECLARE cons CURSOR LOCAL FAST_FORWARD FOR
            SELECT N'CONSTRAINT [' + name + N']' FROM sys.default_constraints
             WHERE parent_object_id = OBJECT_ID('handicrafts') AND COL_NAME(parent_object_id, parent_column_id) = @col
            UNION
            SELECT N'CONSTRAINT [' + name + N']' FROM sys.check_constraints
             WHERE parent_object_id = OBJECT_ID('handicrafts') AND definition LIKE N'%' + @col + N'%'
            UNION
            SELECT N'INDEX [' + i.name + N']' FROM sys.indexes i JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
             WHERE i.object_id = OBJECT_ID('handicrafts') AND i.is_primary_key = 0 AND COL_NAME(ic.object_id, ic.column_id) = @col;
        OPEN cons;
        FETCH NEXT FROM cons INTO @c;
        WHILE @@FETCH_STATUS = 0
        BEGIN
            SET @sql = CASE WHEN @c LIKE N'INDEX%' THEN N'DROP ' + @c + N' ON handicrafts' ELSE N'ALTER TABLE handicrafts DROP ' + @c END;
            EXEC (@sql);
            FETCH NEXT FROM cons INTO @c;
        END
        CLOSE cons; DEALLOCATE cons;
        SET @sql = N'ALTER TABLE handicrafts DROP COLUMN [' + @col + N']';
        EXEC (@sql);
    END
    FETCH NEXT FROM cols INTO @col;
END
CLOSE cols; DEALLOCATE cols;
GO

IF OBJECT_ID('handicraft_materials') IS NOT NULL DROP TABLE handicraft_materials;
GO
