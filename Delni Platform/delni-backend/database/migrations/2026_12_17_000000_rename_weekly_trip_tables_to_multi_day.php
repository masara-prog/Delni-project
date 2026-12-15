<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * "Weekly trips" are now called "multi-day trips" everywhere, so the tables are renamed to match.
 * Columns (weekly_trip_id, booking_weekly_id, ...) keep their names so the API stays the same for the
 * platform and the app. sp_rename keeps the data, keys, indexes and foreign keys as they are.
 */
return new class extends Migration
{
    private const TABLES = [
        'weekly_trips' => 'multi_day_trips',
        'bookings_weekly' => 'bookings_multi_day',
        'favorite_weekly_trips' => 'favorite_multi_day_trips',
        'hotels_trip_weekly' => 'hotels_trip_multi_day',
        'offers_weekly_trips' => 'offers_multi_day_trips',
        'places_trip_weekly' => 'places_trip_multi_day',
        'restaurants_trip_weekly' => 'restaurants_trip_multi_day',
        'reviews_weekly_trips' => 'reviews_multi_day_trips',
        'weekly_trip_photos' => 'multi_day_trip_photos',
        'weekly_trip_stations' => 'multi_day_trip_stations',
    ];

    public function up(): void
    {
        $this->rename(self::TABLES);
    }

    public function down(): void
    {
        $this->rename(array_flip(self::TABLES));
    }

    private function rename(array $pairs): void
    {
        if (DB::getDriverName() !== 'sqlsrv') {
            return;
        }
        foreach ($pairs as $from => $to) {
            $exists = fn (string $t) => (bool) DB::selectOne('SELECT OBJECT_ID(?, \'U\') AS id', ["dbo.$t"])->id;
            if ($exists($from) && !$exists($to)) {
                DB::statement('EXEC sp_rename ?, ?', ["dbo.$from", $to]);
            }
        }
    }
};
