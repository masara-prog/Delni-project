<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Normalisation (first and third normal form) and missing relations:
 *
 *  1. Pictures: the repeated columns photo_1..photo_5 (trips), hotel_photo_1..5, facility_image_1..5, mall_image_1..5 and
 *     cover_image/image_2..4 (events) become one row per picture in <kind>_photos (owner, photo_order, photo_url).
 *  2. Guide languages: speaks_english / speaks_french / speaks_italian become rows of guide_languages.
 *  3. Event organisers: the organiser's details were repeated in every event; they move to event_organizers and the
 *     event keeps organizer_id.
 *  4. Ticket orders: tickets_count and total_before_discount are computed from the order lines, so they are dropped.
 *  5. Relations: event_ticket_orders.tourist_id -> tourists and daily_trip_cancelled_dates.daily_trip_id -> daily_trips
 *     (each column takes the type of the key it points to), and a duplicated foreign key on drivers is removed.
 *
 * Every existing picture, language and organiser is copied before its old column is dropped. SQL Server only
 * (the tests build the same structure in tests/Support/InMemorySchema.php).
 */
return new class extends Migration
{
    public $withinTransaction = true;

    // photos table => [owner column, owner type, parent table, old columns by order]
    private const PHOTOS = [
        'daily_trip_photos' => ['daily_trip_id', 'varchar(50)', 'daily_trips', ['photo_1', 'photo_2', 'photo_3', 'photo_4', 'photo_5']],
        'weekly_trip_photos' => ['weekly_trip_id', 'varchar(50)', 'weekly_trips', ['photo_1', 'photo_2', 'photo_3', 'photo_4', 'photo_5']],
        'hotel_photos' => ['hotel_id', 'varchar(50)', 'hotels', ['hotel_photo_1', 'hotel_photo_2', 'hotel_photo_3', 'hotel_photo_4', 'hotel_photo_5']],
        'restaurant_photos' => ['facility_id', 'varchar(50)', 'restaurants_cafes', ['facility_image_1', 'facility_image_2', 'facility_image_3', 'facility_image_4', 'facility_image_5']],
        'mall_photos' => ['mall_id', 'nvarchar(50)', 'malls', ['mall_image_1', 'mall_image_2', 'mall_image_3', 'mall_image_4', 'mall_image_5']],
        'event_photos' => ['event_id', 'nvarchar(50)', 'events', ['cover_image', 'image_2', 'image_3', 'image_4']],
    ];

    public function up(): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }

        // 1. Pictures
        foreach (self::PHOTOS as $table => [$owner, $type, $parent, $columns]) {
            if (!$this->tableExists($table)) {
                $max = count($columns);
                DB::statement("CREATE TABLE {$table} (
                    {$owner} {$type} NOT NULL,
                    photo_order tinyint NOT NULL,
                    photo_url nvarchar(max) NOT NULL,
                    CONSTRAINT PK_{$table} PRIMARY KEY ({$owner}, photo_order),
                    CONSTRAINT FK_{$table}_{$parent} FOREIGN KEY ({$owner}) REFERENCES {$parent}({$owner}),
                    CONSTRAINT CK_{$table}_order CHECK (photo_order BETWEEN 1 AND {$max})
                )");
            }
            foreach ($columns as $i => $column) {
                if ($this->columnExists($parent, $column)) {
                    $n = $i + 1;
                    DB::statement("INSERT INTO {$table} ({$owner}, photo_order, photo_url)
                        SELECT p.{$owner}, {$n}, p.{$column} FROM {$parent} p
                        WHERE p.{$column} IS NOT NULL AND LTRIM(RTRIM(CAST(p.{$column} AS nvarchar(max)))) <> ''
                          AND NOT EXISTS (SELECT 1 FROM {$table} x WHERE x.{$owner} = p.{$owner} AND x.photo_order = {$n})");
                    $this->dropColumn($parent, $column);
                }
            }
        }

        // 2. Guide languages
        if (!$this->tableExists('guide_languages')) {
            DB::statement("CREATE TABLE guide_languages (
                license_number varchar(50) NOT NULL,
                language_code varchar(2) NOT NULL,
                CONSTRAINT PK_guide_languages PRIMARY KEY (license_number, language_code),
                CONSTRAINT FK_guide_languages_tour_guides FOREIGN KEY (license_number) REFERENCES tour_guides(license_number),
                CONSTRAINT CK_guide_languages_code CHECK (language_code IN ('en', 'fr', 'it'))
            )");
        }
        foreach (['speaks_english' => 'en', 'speaks_french' => 'fr', 'speaks_italian' => 'it'] as $column => $code) {
            if ($this->columnExists('tour_guides', $column)) {
                DB::statement("INSERT INTO guide_languages (license_number, language_code)
                    SELECT g.license_number, '{$code}' FROM tour_guides g WHERE g.{$column} = 1
                      AND NOT EXISTS (SELECT 1 FROM guide_languages x WHERE x.license_number = g.license_number AND x.language_code = '{$code}')");
                $this->dropColumn('tour_guides', $column);
            }
        }

        // 3. Event organisers
        if (!$this->tableExists('event_organizers')) {
            DB::statement("CREATE TABLE event_organizers (
                organizer_id bigint IDENTITY(1,1) NOT NULL CONSTRAINT PK_event_organizers PRIMARY KEY,
                organizer_name nvarchar(200) NOT NULL,
                organizer_type nvarchar(50) NOT NULL,
                contact_person nvarchar(150) NOT NULL,
                contact_phone nvarchar(20) NOT NULL,
                contact_email nvarchar(150) NULL,
                license_number nvarchar(100) NULL,
                created_at datetime NULL,
                CONSTRAINT UQ_event_organizers_name_phone UNIQUE (organizer_name, contact_phone),
                CONSTRAINT CK_event_organizers_type CHECK (organizer_type IN (N'جهة حكومية', N'شركة خاصة', N'جمعية أهلية', N'فرد'))
            )");
        }
        if ($this->columnExists('events', 'organizer_name')) {
            if (!$this->columnExists('events', 'organizer_id')) {
                DB::statement('ALTER TABLE events ADD organizer_id bigint NULL');
            }
            DB::statement("INSERT INTO event_organizers (organizer_name, organizer_type, contact_person, contact_phone, contact_email, license_number, created_at)
                SELECT e.organizer_name, MAX(e.organizer_type), MAX(e.contact_person), e.contact_phone, MAX(e.contact_email), MAX(e.license_number), MIN(e.created_at)
                FROM events e
                WHERE NOT EXISTS (SELECT 1 FROM event_organizers o WHERE o.organizer_name = e.organizer_name AND o.contact_phone = e.contact_phone)
                GROUP BY e.organizer_name, e.contact_phone");
            DB::statement('UPDATE e SET organizer_id = o.organizer_id FROM events e
                JOIN event_organizers o ON o.organizer_name = e.organizer_name AND o.contact_phone = e.contact_phone');
            DB::statement('ALTER TABLE events ALTER COLUMN organizer_id bigint NOT NULL');
            DB::statement('ALTER TABLE events ADD CONSTRAINT FK_events_event_organizers FOREIGN KEY (organizer_id) REFERENCES event_organizers(organizer_id)');
            foreach (['organizer_name', 'organizer_type', 'contact_person', 'contact_phone', 'contact_email', 'license_number'] as $column) {
                $this->dropColumn('events', $column);
            }
        }

        // 4. Values computed from the order lines
        foreach (['tickets_count', 'total_before_discount'] as $column) {
            if ($this->columnExists('event_ticket_orders', $column)) {
                $this->dropColumn('event_ticket_orders', $column);
            }
        }

        // 5a. event_ticket_orders.tourist_id -> tourists (same type as tourists.tourist_id)
        if (!$this->foreignKeyExists('event_ticket_orders', 'tourist_id')) {
            $this->dropIndexesOn('event_ticket_orders', 'tourist_id');
            DB::statement('ALTER TABLE event_ticket_orders ALTER COLUMN tourist_id varchar(50) NOT NULL');
            DB::statement('CREATE INDEX IX_event_ticket_orders_tourist_id ON event_ticket_orders (tourist_id)');
            DB::statement('ALTER TABLE event_ticket_orders ADD CONSTRAINT FK_event_ticket_orders_tourists FOREIGN KEY (tourist_id) REFERENCES tourists(tourist_id)');
        }

        // 5b. daily_trip_cancelled_dates.daily_trip_id -> daily_trips
        if (!$this->foreignKeyExists('daily_trip_cancelled_dates', 'daily_trip_id')) {
            $pk = DB::selectOne("SELECT name FROM sys.key_constraints WHERE type = 'PK' AND parent_object_id = OBJECT_ID('daily_trip_cancelled_dates')")?->name;
            if ($pk) {
                DB::statement("ALTER TABLE daily_trip_cancelled_dates DROP CONSTRAINT [{$pk}]");
            }
            DB::statement('ALTER TABLE daily_trip_cancelled_dates ALTER COLUMN daily_trip_id varchar(50) NOT NULL');
            DB::statement('ALTER TABLE daily_trip_cancelled_dates ADD CONSTRAINT PK_daily_trip_cancelled_dates PRIMARY KEY (daily_trip_id, cancelled_date)');
            DB::statement('ALTER TABLE daily_trip_cancelled_dates ADD CONSTRAINT FK_daily_trip_cancelled_dates_daily_trips FOREIGN KEY (daily_trip_id) REFERENCES daily_trips(daily_trip_id)');
        }

        // 5c. The same single-column foreign key drivers.assigned_vehicle_plate -> vehicles was declared twice
        $dupes = collect(DB::select("SELECT fk.name FROM sys.foreign_keys fk
            WHERE fk.parent_object_id = OBJECT_ID('drivers') AND fk.referenced_object_id = OBJECT_ID('vehicles')
              AND (SELECT COUNT(*) FROM sys.foreign_key_columns c WHERE c.constraint_object_id = fk.object_id) = 1
              AND EXISTS (SELECT 1 FROM sys.foreign_key_columns c JOIN sys.columns col ON col.object_id = c.parent_object_id AND col.column_id = c.parent_column_id
                          WHERE c.constraint_object_id = fk.object_id AND col.name = 'assigned_vehicle_plate')
            ORDER BY fk.name"))->pluck('name');
        foreach ($dupes->slice(1) as $name) {
            DB::statement("ALTER TABLE drivers DROP CONSTRAINT [{$name}]");
        }
    }

    public function down(): void
    {
        // One-way: the old repeated columns are not brought back (the data lives in the new tables).
    }

    private function tableExists(string $table): bool
    {
        return DB::selectOne('SELECT OBJECT_ID(?) AS id', [$table])->id !== null;
    }

    private function columnExists(string $table, string $column): bool
    {
        return DB::selectOne('SELECT COL_LENGTH(?, ?) AS len', [$table, $column])->len !== null;
    }

    private function foreignKeyExists(string $table, string $column): bool
    {
        return (bool) DB::selectOne("SELECT COUNT(*) AS n FROM sys.foreign_key_columns c
            JOIN sys.columns col ON col.object_id = c.parent_object_id AND col.column_id = c.parent_column_id
            WHERE c.parent_object_id = OBJECT_ID(?) AND col.name = ?", [$table, $column])->n;
    }

    // Indexes that use a column (they block ALTER COLUMN)
    private function dropIndexesOn(string $table, string $column): void
    {
        $indexes = DB::select("SELECT DISTINCT i.name FROM sys.indexes i
            JOIN sys.index_columns ic ON ic.object_id = i.object_id AND ic.index_id = i.index_id
            JOIN sys.columns c ON c.object_id = ic.object_id AND c.column_id = ic.column_id
            WHERE i.object_id = OBJECT_ID(?) AND c.name = ? AND i.is_primary_key = 0 AND i.is_unique_constraint = 0", [$table, $column]);
        foreach ($indexes as $index) {
            DB::statement("DROP INDEX [{$index->name}] ON {$table}");
        }
    }

    // Drops a column together with its default and check constraints and the indexes that use it
    private function dropColumn(string $table, string $column): void
    {
        $constraints = DB::select("SELECT dc.name FROM sys.default_constraints dc
                JOIN sys.columns c ON c.object_id = dc.parent_object_id AND c.column_id = dc.parent_column_id
                WHERE dc.parent_object_id = OBJECT_ID(?) AND c.name = ?
            UNION SELECT cc.name FROM sys.check_constraints cc
                JOIN sys.columns c ON c.object_id = cc.parent_object_id AND c.column_id = cc.parent_column_id
                WHERE cc.parent_object_id = OBJECT_ID(?) AND c.name = ?", [$table, $column, $table, $column]);
        foreach ($constraints as $c) {
            DB::statement("ALTER TABLE {$table} DROP CONSTRAINT [{$c->name}]");
        }
        $this->dropIndexesOn($table, $column);
        DB::statement("ALTER TABLE {$table} DROP COLUMN [{$column}]");
    }
};
