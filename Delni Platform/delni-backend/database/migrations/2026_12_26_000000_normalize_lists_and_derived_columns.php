<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/*
 * Database audit, December 2026. Four places broke the normal forms:
 *
 * 1. users.permissions kept a JSON list of an admin's sections in one field (1NF).
 *    -> admin_permissions: one row per (admin, section).
 * 2. handicrafts.materials kept a list of materials in one text field (1NF).
 *    -> handicraft_materials: one row per (craft, material), in order.
 * 3. tourist_experiences.item_type + item_id pointed at six different tables, so no foreign key protected it
 *    (an experience could name a hotel that does not exist, or outlive the hotel).
 *    -> one nullable foreign key column per kind of item, with a check that exactly one is filled.
 * 4. available_seats was stored on both trip tables although it is the capacity minus the booked seats
 *    (a transitive dependency): a lost increment left trip WT-7832 with 24 free seats out of 25 and no bookings.
 *    -> daily trips: the column is dropped (their seats are counted per run date, the column was never used).
 *    -> multi-day trips: a computed column that SQL Server works out from the bookings each time it is read.
 *
 * Every step runs only on SQL Server; the tests build their own schema (tests/Support/InMemorySchema.php).
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }

        // 1. Admin permissions: one row per section
        DB::unprepared(<<<'SQL'
IF OBJECT_ID('admin_permissions') IS NULL
BEGIN
    CREATE TABLE admin_permissions (
        user_id BIGINT NOT NULL,
        permission NVARCHAR(60) NOT NULL,
        CONSTRAINT PK_admin_permissions PRIMARY KEY (user_id, permission),
        CONSTRAINT FK_admin_permissions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
END
SQL);
        if (DB::selectOne("SELECT COL_LENGTH('users', 'permissions') AS l")->l !== null) {
            DB::unprepared(<<<'SQL'
INSERT INTO admin_permissions (user_id, permission)
SELECT DISTINCT u.id, LEFT(LTRIM(RTRIM(j.value)), 60)
FROM users u CROSS APPLY OPENJSON(u.permissions) j
WHERE u.permissions IS NOT NULL AND ISJSON(u.permissions) = 1 AND LTRIM(RTRIM(j.value)) <> ''
  AND NOT EXISTS (SELECT 1 FROM admin_permissions p WHERE p.user_id = u.id AND p.permission = LEFT(LTRIM(RTRIM(j.value)), 60));
ALTER TABLE users DROP COLUMN permissions;
SQL);
        }

        // 2. Handicraft materials: one row per material
        DB::unprepared(<<<'SQL'
IF OBJECT_ID('handicraft_materials') IS NULL
BEGIN
    CREATE TABLE handicraft_materials (
        craft_id NVARCHAR(50) NOT NULL,
        material_order TINYINT NOT NULL,
        material_name NVARCHAR(80) NOT NULL,
        CONSTRAINT PK_handicraft_materials PRIMARY KEY (craft_id, material_order),
        CONSTRAINT UQ_handicraft_materials_name UNIQUE (craft_id, material_name),
        CONSTRAINT FK_handicraft_materials_craft FOREIGN KEY (craft_id) REFERENCES handicrafts(craft_id) ON DELETE CASCADE,
        CONSTRAINT CK_handicraft_materials_order CHECK (material_order BETWEEN 1 AND 20),
        CONSTRAINT CK_handicraft_materials_name CHECK (LEN(LTRIM(RTRIM(material_name))) > 0)
    );
END
SQL);
        if (DB::selectOne("SELECT COL_LENGTH('handicrafts', 'materials') AS l")->l !== null) {
            foreach (DB::select("SELECT craft_id, materials FROM handicrafts WHERE materials IS NOT NULL AND LTRIM(RTRIM(materials)) <> ''") as $row) {
                $order = 0;
                foreach (self::splitList((string) $row->materials) as $name) {
                    DB::table('handicraft_materials')->insert(['craft_id' => $row->craft_id, 'material_order' => ++$order, 'material_name' => $name]);
                }
            }
            DB::unprepared('ALTER TABLE handicrafts DROP COLUMN materials;');
        }

        // 3. Tourist experiences: a real foreign key for each kind of item
        if (DB::selectOne("SELECT COL_LENGTH('tourist_experiences', 'item_id') AS l")->l !== null) {
            DB::unprepared(<<<'SQL'
ALTER TABLE tourist_experiences ADD
    daily_trip_id VARCHAR(50) NULL, weekly_trip_id VARCHAR(50) NULL, hotel_id VARCHAR(50) NULL,
    facility_id VARCHAR(50) NULL, mall_id NVARCHAR(50) NULL, event_id NVARCHAR(50) NULL;
SQL);
            DB::unprepared(<<<'SQL'
UPDATE tourist_experiences SET
    daily_trip_id  = CASE WHEN item_type = N'daily'      THEN item_id END,
    weekly_trip_id = CASE WHEN item_type = N'weekly'     THEN item_id END,
    hotel_id       = CASE WHEN item_type = N'hotel'      THEN item_id END,
    facility_id    = CASE WHEN item_type = N'restaurant' THEN item_id END,
    mall_id        = CASE WHEN item_type = N'mall'       THEN item_id END,
    event_id       = CASE WHEN item_type = N'event'      THEN item_id END;
-- Experiences whose item no longer exists cannot be kept under a foreign key
DELETE p FROM tourist_experience_photos p JOIN tourist_experiences e ON e.experience_id = p.experience_id
WHERE (e.daily_trip_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM daily_trips x WHERE x.daily_trip_id = e.daily_trip_id))
   OR (e.weekly_trip_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM multi_day_trips x WHERE x.weekly_trip_id = e.weekly_trip_id))
   OR (e.hotel_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM hotels x WHERE x.hotel_id = e.hotel_id))
   OR (e.facility_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM restaurants_cafes x WHERE x.facility_id = e.facility_id))
   OR (e.mall_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM malls x WHERE x.mall_id = e.mall_id))
   OR (e.event_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM events x WHERE x.event_id = e.event_id));
DELETE e FROM tourist_experiences e
WHERE (e.daily_trip_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM daily_trips x WHERE x.daily_trip_id = e.daily_trip_id))
   OR (e.weekly_trip_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM multi_day_trips x WHERE x.weekly_trip_id = e.weekly_trip_id))
   OR (e.hotel_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM hotels x WHERE x.hotel_id = e.hotel_id))
   OR (e.facility_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM restaurants_cafes x WHERE x.facility_id = e.facility_id))
   OR (e.mall_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM malls x WHERE x.mall_id = e.mall_id))
   OR (e.event_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM events x WHERE x.event_id = e.event_id));
DROP INDEX IX_tourist_experiences_item ON tourist_experiences;
ALTER TABLE tourist_experiences DROP CONSTRAINT CK_tourist_experiences_type;
ALTER TABLE tourist_experiences DROP COLUMN item_type, item_id;
ALTER TABLE tourist_experiences ADD
    CONSTRAINT FK_experiences_daily_trip  FOREIGN KEY (daily_trip_id)  REFERENCES daily_trips(daily_trip_id) ON DELETE CASCADE,
    CONSTRAINT FK_experiences_weekly_trip FOREIGN KEY (weekly_trip_id) REFERENCES multi_day_trips(weekly_trip_id) ON DELETE CASCADE,
    CONSTRAINT FK_experiences_hotel       FOREIGN KEY (hotel_id)       REFERENCES hotels(hotel_id) ON DELETE CASCADE,
    CONSTRAINT FK_experiences_restaurant  FOREIGN KEY (facility_id)    REFERENCES restaurants_cafes(facility_id) ON DELETE CASCADE,
    CONSTRAINT FK_experiences_mall        FOREIGN KEY (mall_id)        REFERENCES malls(mall_id) ON DELETE CASCADE,
    CONSTRAINT FK_experiences_event       FOREIGN KEY (event_id)       REFERENCES events(event_id) ON DELETE CASCADE,
    CONSTRAINT CK_tourist_experiences_one_item CHECK (
        (CASE WHEN daily_trip_id IS NULL THEN 0 ELSE 1 END) + (CASE WHEN weekly_trip_id IS NULL THEN 0 ELSE 1 END)
      + (CASE WHEN hotel_id IS NULL THEN 0 ELSE 1 END) + (CASE WHEN facility_id IS NULL THEN 0 ELSE 1 END)
      + (CASE WHEN mall_id IS NULL THEN 0 ELSE 1 END) + (CASE WHEN event_id IS NULL THEN 0 ELSE 1 END) = 1);
-- Deleting an experience (or, through the cascade above, its item) takes its photos with it
ALTER TABLE tourist_experience_photos DROP CONSTRAINT FK_experience_photos_experience;
ALTER TABLE tourist_experience_photos ADD CONSTRAINT FK_experience_photos_experience
    FOREIGN KEY (experience_id) REFERENCES tourist_experiences(experience_id) ON DELETE CASCADE;
SQL);
        }

        // 4a. Daily trips: seats are counted per run date, the stored number was never read
        if (DB::selectOne("SELECT COL_LENGTH('daily_trips', 'available_seats') AS l")->l !== null) {
            // Some copies of DelniDB never had chk_daily_seats, so drop it only when it is there
            DB::unprepared("IF OBJECT_ID('dbo.chk_daily_seats', 'C') IS NOT NULL ALTER TABLE daily_trips DROP CONSTRAINT chk_daily_seats; ALTER TABLE daily_trips DROP COLUMN available_seats;");
        }

        // 4b. Multi-day trips: free seats = capacity - seats of the bookings that were not cancelled, computed on read
        DB::unprepared(<<<'SQL'
CREATE OR ALTER FUNCTION dbo.fn_multi_day_seats_left (@trip VARCHAR(50), @capacity INT)
RETURNS INT
AS
BEGIN
    DECLARE @taken INT = (SELECT ISNULL(SUM(number_of_seats), 0) FROM dbo.bookings_multi_day
                          WHERE weekly_trip_id = @trip AND booking_status NOT LIKE N'ملغ%');
    RETURN CASE WHEN @capacity - @taken < 0 THEN 0 ELSE @capacity - @taken END;
END
SQL);
        $computed = DB::selectOne("SELECT is_computed FROM sys.columns WHERE object_id = OBJECT_ID('multi_day_trips') AND name = 'available_seats'");
        if ($computed && !(int) $computed->is_computed) {
            DB::unprepared(<<<'SQL'
IF OBJECT_ID('dbo.chk_weekly_seats', 'C') IS NOT NULL ALTER TABLE multi_day_trips DROP CONSTRAINT chk_weekly_seats;
ALTER TABLE multi_day_trips DROP COLUMN available_seats;
ALTER TABLE multi_day_trips ADD available_seats AS dbo.fn_multi_day_seats_left(weekly_trip_id, max_capacity);
SQL);
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        DB::unprepared(<<<'SQL'
ALTER TABLE multi_day_trips DROP COLUMN available_seats;
ALTER TABLE multi_day_trips ADD available_seats INT NOT NULL CONSTRAINT DF_tmp_weekly_seats DEFAULT 0;
UPDATE t SET available_seats = dbo.fn_multi_day_seats_left(t.weekly_trip_id, t.max_capacity) FROM multi_day_trips t;
ALTER TABLE multi_day_trips DROP CONSTRAINT DF_tmp_weekly_seats;
ALTER TABLE multi_day_trips ADD CONSTRAINT chk_weekly_seats CHECK (available_seats >= 0 AND available_seats <= max_capacity);
DROP FUNCTION dbo.fn_multi_day_seats_left;
ALTER TABLE daily_trips ADD available_seats INT NOT NULL CONSTRAINT DF_tmp_daily_seats DEFAULT 0;
UPDATE daily_trips SET available_seats = max_capacity;
ALTER TABLE daily_trips DROP CONSTRAINT DF_tmp_daily_seats;
ALTER TABLE daily_trips ADD CONSTRAINT chk_daily_seats CHECK (available_seats >= 0 AND available_seats <= max_capacity);
ALTER TABLE handicrafts ADD materials NVARCHAR(300) NULL;
UPDATE h SET materials = (SELECT STRING_AGG(m.material_name, N'، ') WITHIN GROUP (ORDER BY m.material_order)
                          FROM handicraft_materials m WHERE m.craft_id = h.craft_id) FROM handicrafts h;
DROP TABLE handicraft_materials;
ALTER TABLE users ADD permissions NVARCHAR(MAX) NULL;
UPDATE u SET permissions = (SELECT '[' + STRING_AGG('"' + STRING_ESCAPE(p.permission, 'json') + '"', ',') + ']'
                            FROM admin_permissions p WHERE p.user_id = u.id) FROM users u;
DROP TABLE admin_permissions;
SQL);
        // tourist_experiences is not put back to item_type + item_id: restore the backup taken before this migration
    }

    /** "طين، ماء ، ألوان طبيعية" -> ['طين', 'ماء', 'ألوان طبيعية'] (Arabic or Latin commas, no repeats, 20 at most) */
    public static function splitList(string $text): array
    {
        $parts = preg_split('/\s*[،,؛;\n]\s*/u', $text) ?: [];
        $out = [];
        foreach ($parts as $p) {
            $p = mb_substr(trim($p), 0, 80);
            if ($p !== '' && !in_array($p, $out, true)) {
                $out[] = $p;
            }
        }
        return array_slice($out, 0, 20);
    }
};
