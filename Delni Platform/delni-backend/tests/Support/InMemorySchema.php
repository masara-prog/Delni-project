<?php

namespace Tests\Support;

use Carbon\Carbon;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class InMemorySchema
{
    public static function migrate(): void
    {
        $pdo = DB::connection()->getPdo();
        if (method_exists($pdo, 'sqliteCreateFunction')) {
            $pdo->sqliteCreateFunction('DATEADD', function (string $part, int $num, ?string $date) {
                if ($date === null) {
                    return null;
                }
                $c = Carbon::parse($date);
                return match (strtolower($part)) {
                    'day', 'dd', 'd' => $c->addDays($num)->format('Y-m-d H:i:s'),
                    'hour', 'hh' => $c->addHours($num)->format('Y-m-d H:i:s'),
                    'minute', 'mi', 'n' => $c->addMinutes($num)->format('Y-m-d H:i:s'),
                    default => $c->addSeconds($num)->format('Y-m-d H:i:s'),
                };
            }, 3);
        }

        Schema::dropAllTables();

        Schema::create('users', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('email')->unique();
            $t->timestamp('email_verified_at')->nullable();
            $t->string('password');
            $t->rememberToken();
            $t->timestamps();
            $t->boolean('is_super_admin')->default(false);
        });

        Schema::create('admin_permissions', function (Blueprint $t) {
            $t->unsignedBigInteger('user_id');
            $t->string('permission', 60);
            $t->primary(['user_id', 'permission']);
        });

        Schema::create('personal_access_tokens', function (Blueprint $t) {
            $t->id();
            $t->string('tokenable_type');
            $t->string('tokenable_id');
            $t->string('name');
            $t->string('token', 64)->unique();
            $t->text('abilities')->nullable();
            $t->timestamp('last_used_at')->nullable();
            $t->timestamp('expires_at')->nullable();
            $t->timestamps();
            $t->string('tourist_id', 50)->nullable();
            $t->string('guide_license_number', 50)->nullable();
            $t->string('driver_license_number', 50)->nullable();
            $t->string('company_contract_number', 50)->nullable();
            $t->unsignedBigInteger('admin_user_id')->nullable();
        });

        Schema::create('tourists', function (Blueprint $t) {
            $t->string('tourist_id', 50)->primary();
            $t->string('full_name', 150);
            $t->string('email', 150);
            $t->string('phone_number', 30);
            $t->string('password', 255);
            $t->string('account_status', 50)->nullable();
            $t->timestamp('created_at')->nullable();
            $t->dateTime('last_login_at')->nullable();
            $t->dateTime('inactivity_warned_at')->nullable();
            $t->dateTime('deactivated_at')->nullable();
            $t->date('birth_date')->nullable();
        });

        Schema::create('tour_guides', function (Blueprint $t) {
            $t->string('license_number', 50)->primary();
            $t->string('full_name', 150);
            $t->string('phone_number', 30);
            $t->integer('years_of_experience')->default(1);
            $t->text('bio')->nullable();
            $t->string('verification_status', 50)->nullable();
            $t->string('password', 255);
            $t->string('email', 150);
            $t->string('gender', 20)->nullable();
            $t->decimal('price_per_day', 10, 2)->nullable();
            $t->string('avatar', 500)->nullable();
            $t->string('digital_certificate_file', 500)->nullable();
            $t->date('license_expiry_date')->nullable();
            $t->string('availability_status', 50)->nullable();
            $t->timestamp('created_at')->nullable();
            $t->dateTime('rejected_at')->nullable();
            $t->dateTime('licence_suspended_at')->nullable();
            $t->date('birth_date')->nullable();
            $t->timestamp('age_warned_at')->nullable();
            $t->timestamp('age_suspended_at')->nullable();
            $t->date('pending_license_expiry_date')->nullable();
            $t->text('pending_certificate_file')->nullable();
            $t->dateTime('pending_licence_at')->nullable();
        });

        Schema::create('guide_working_days', function (Blueprint $t) {
            $t->string('license_number', 50);
            $t->string('day_of_week', 30);
        });

        Schema::create('guide_places', function (Blueprint $t) {
            $t->string('license_number', 50);
            $t->string('place_id', 50);
        });

        Schema::create('transportation_companies', function (Blueprint $t) {
            $t->string('contract_number', 50)->primary();
            $t->dateTime('created_at')->useCurrent(); // list order: the newest last (upgrade_2026-12-29.sql)
            $t->string('company_name', 150);
            $t->string('phone_number', 30);
            $t->integer('total_vehicles')->default(0);
            $t->string('verification_status', 50)->nullable();
            $t->string('email', 150)->nullable();
            $t->string('password', 255)->nullable();
            $t->string('city', 100)->nullable();
            $t->date('contract_start_date')->nullable();
            $t->date('contract_end_date');
            $t->string('google_maps_url', 500)->nullable();
            $t->dateTime('licence_suspended_at')->nullable();
        });

        Schema::create('vehicles', function (Blueprint $t) {
            $t->string('plate_number', 50)->primary();
            $t->dateTime('created_at')->useCurrent(); // list order: the newest last (upgrade_2026-12-29.sql)
            $t->string('vehicle_type', 100)->nullable();
            $t->integer('seating_capacity');
            $t->string('vehicle_status', 50)->nullable();
            $t->string('contract_number', 50);
            $t->decimal('daily_rate', 10, 2)->nullable();
            $t->string('category', 50)->nullable();
            $t->string('insurance_image', 500)->nullable();
            $t->string('vehicle_image', 500)->nullable();
        });

        Schema::create('drivers', function (Blueprint $t) {
            $t->string('driver_license_number', 50)->primary();
            $t->dateTime('created_at')->useCurrent(); // list order: the newest last (upgrade_2026-12-29.sql)
            $t->string('full_name', 150);
            $t->string('phone_number', 30);
            $t->string('national_id_or_passport', 50);
            $t->date('license_date_valid');
            $t->string('contract_number', 50);
            $t->string('assigned_vehicle_plate', 50)->nullable();
            $t->string('email', 150);
            $t->string('account_status', 50)->nullable();
            $t->string('password', 255);
            $t->string('operational_status', 50)->nullable();
            $t->string('current_trip_stage', 100)->nullable();
            $t->dateTime('licence_suspended_at')->nullable();
        });

        Schema::create('places_tourist', function (Blueprint $t) {
            $t->string('place_id', 50)->primary();
            $t->dateTime('created_at')->useCurrent(); // list order: the newest last (upgrade_2026-12-29.sql)
            $t->text('description');
            $t->string('city', 100);
            $t->decimal('longitude', 10, 6)->default(13.1913);
            $t->decimal('latitude', 10, 6)->default(32.8872);
            $t->string('category', 100);
            $t->string('place_image', 500)->nullable();
            $t->string('region', 100)->nullable();
        });

        Schema::create('places_tourist_highlights', function (Blueprint $t) {
            $t->string('highlight_id', 50)->primary();
            $t->string('place_id', 50);
            $t->string('highlight_name', 200);
            $t->integer('display_order')->default(1);
        });

        Schema::create('hotels', function (Blueprint $t) {
            $t->string('hotel_id', 50)->primary();
            $t->dateTime('created_at')->useCurrent(); // list order: the newest last (upgrade_2026-12-29.sql)
            $t->string('hotel_name', 150);
            $t->string('city', 100);
            $t->string('phone_number', 30);
            $t->integer('star_rating')->default(4);
            $t->string('partnership_status', 50)->default('نشط');
            $t->string('property_type', 100)->nullable();
            $t->string('google_maps_url', 500)->nullable();
            $t->text('description')->nullable();
            $t->string('working_hours', 100)->nullable();
            $t->integer('discount_percentage')->nullable();
            $t->date('contract_start_date')->nullable();
            $t->date('contract_end_date')->nullable();
            $t->string('email', 100)->nullable(); // the partner's e-mail for contract reminders (upgrade_2027-01-05.sql)
        });

        Schema::create('hotel_amenities', function (Blueprint $t) {
            $t->string('hotel_id', 50);
            $t->string('amenity', 100);
        });

        Schema::create('restaurants_cafes', function (Blueprint $t) {
            $t->string('facility_id', 50)->primary();
            $t->dateTime('created_at')->useCurrent(); // list order: the newest last (upgrade_2026-12-29.sql)
            $t->string('facility_name', 150);
            $t->string('facility_type', 50);
            $t->string('city', 100);
            $t->string('phone_number', 30)->nullable();
            $t->text('description')->nullable();
            $t->string('working_hours', 100)->nullable();
            $t->string('google_maps_url', 500)->nullable();
            $t->integer('discount_percentage')->nullable();
            $t->date('contract_start_date')->nullable();
            $t->date('contract_end_date')->nullable();
            $t->string('email', 100)->nullable(); // the partner's e-mail for contract reminders (upgrade_2027-01-05.sql)
            $t->string('partnership_status', 50)->nullable();
        });

        Schema::create('restaurant_branches', function (Blueprint $t) {
            $t->increments('branch_id');
            $t->string('facility_id', 50);
            $t->string('branch_name', 150);
            $t->string('city', 100);
            $t->string('google_maps_url', 500)->nullable();
            $t->string('phone_number', 20)->nullable();
            $t->smallInteger('branch_order')->default(1);
            $t->unique(['facility_id', 'branch_name']);
        });

        Schema::create('trip_highlights', function (Blueprint $t) {
            $t->increments('highlight_id');
            $t->string('daily_trip_id', 50)->nullable();
            $t->string('weekly_trip_id', 50)->nullable();
            $t->string('category', 30);
            $t->string('title', 150);
            $t->string('description', 600)->nullable();
            $t->string('location_name', 150)->nullable();
            $t->string('photo_url', 500)->nullable();
            $t->smallInteger('highlight_order')->default(1);
            $t->dateTime('created_at')->nullable();
        });

        Schema::create('place_souvenirs', function (Blueprint $t) {
            $t->string('souvenir_id', 50)->primary();
            $t->string('place_id', 50);
            $t->string('souvenir_name', 150);
            $t->string('photo_url', 500);
            $t->string('status', 20)->default('نشط');
            $t->dateTime('created_at')->nullable();
        });

        Schema::create('tourist_bag_items', function (Blueprint $t) {
            $t->increments('bag_item_id');
            $t->string('tourist_id', 50);
            $t->string('daily_trip_id', 50)->nullable();
            $t->string('weekly_trip_id', 50)->nullable();
            $t->unsignedInteger('highlight_id')->nullable();
            $t->string('souvenir_id', 50)->nullable();
            $t->boolean('in_bag')->default(true);
            $t->boolean('is_packed')->default(false);
            $t->dateTime('created_at')->nullable();
            $t->dateTime('updated_at')->nullable();
        });

        Schema::create('restaurant_features', function (Blueprint $t) {
            $t->string('facility_id', 50);
            $t->string('feature', 100);
        });

        Schema::create('malls', function (Blueprint $t) {
            $t->string('mall_id', 50)->primary();
            $t->string('mall_name', 200);
            $t->string('city', 100);
            $t->string('phone_number', 20)->nullable();
            $t->text('description')->nullable();
            $t->string('opening_time', 5);
            $t->string('closing_time', 5);
            $t->integer('stores_count')->nullable();
            $t->integer('floors_count')->nullable();
            $t->string('google_maps_url', 500)->nullable();
            $t->string('partnership_status', 50)->default('نشط');
            $t->date('contract_start_date')->nullable();
            $t->date('contract_end_date')->nullable();
            $t->string('email', 100)->nullable(); // the partner's e-mail for contract reminders (upgrade_2027-01-05.sql)
            $t->timestamp('created_at')->nullable();
        });

        // Handicrafts: no contract with Delni; one of six types, its own city and whether courses are offered
        Schema::create('handicrafts', function (Blueprint $t) {
            $t->string('craft_id', 50)->primary();
            $t->string('craft_name', 200);
            $t->string('craft_type', 30);
            $t->string('city', 100);
            $t->text('description')->nullable();
            $t->string('google_maps_url', 500)->nullable();
            $t->boolean('has_courses')->default(false);
            $t->string('status', 20)->default('نشط');
            $t->timestamp('created_at')->nullable();
        });

        Schema::create('mall_services', function (Blueprint $t) {
            $t->string('mall_id', 50);
            $t->string('service', 100);
            $t->primary(['mall_id', 'service']);
        });

        Schema::create('events', function (Blueprint $t) {
            $t->string('event_id', 50)->primary();
            $t->string('title', 200);
            $t->string('event_type', 50);
            $t->text('description');
            $t->string('city', 100);
            $t->string('venue_name', 200);
            $t->string('address', 300)->nullable();
            $t->string('google_maps_url', 500)->nullable();
            $t->date('start_date');
            $t->date('end_date');
            $t->string('opening_time', 5)->nullable();
            $t->string('closing_time', 5)->nullable();
            $t->string('closed_day', 20)->nullable();
            $t->unsignedBigInteger('organizer_id');
            $t->integer('proposed_discount');
            $t->integer('discount_percentage')->nullable();
            $t->boolean('sells_tickets')->default(false);
            $t->string('status', 30)->default('بانتظار المراجعة');
            $t->string('rejection_reason', 500)->nullable();
            $t->string('admin_notes', 500)->nullable();
            $t->boolean('show_on_home')->default(true);
            $t->string('checkin_code', 20)->nullable()->unique();
            $t->timestamp('created_at')->nullable();
            $t->timestamp('reviewed_at')->nullable();
        });

        Schema::create('event_ticket_types', function (Blueprint $t) {
            $t->id('ticket_type_id');
            $t->string('event_id', 50);
            $t->string('name', 100);
            $t->decimal('price', 10, 2);
            $t->integer('capacity_per_day');
        });

        Schema::create('event_ticket_orders', function (Blueprint $t) {
            $t->string('order_id', 50)->primary();
            $t->string('event_id', 50);
            $t->string('tourist_id', 50);
            $t->date('visit_date');
            $t->integer('discount_percentage');
            $t->decimal('total_price', 10, 2);
            $t->string('payment_status', 20)->default('unpaid');
            $t->string('order_status', 30)->default('مؤكدة');
            $t->timestamp('checked_in_at')->nullable();
            $t->timestamp('created_at')->nullable();
        });

        Schema::create('event_ticket_order_items', function (Blueprint $t) {
            $t->string('order_id', 50);
            $t->unsignedBigInteger('ticket_type_id');
            $t->integer('quantity');
            $t->decimal('unit_price', 10, 2);
            $t->primary(['order_id', 'ticket_type_id']);
        });

        // Normalised: pictures, guide languages and event organisers are rows of their own tables
        foreach ([['daily_trip_photos', 'daily_trip_id'], ['multi_day_trip_photos', 'weekly_trip_id'], ['hotel_photos', 'hotel_id'],
            ['restaurant_photos', 'facility_id'], ['mall_photos', 'mall_id'], ['event_photos', 'event_id'], ['handicraft_photos', 'craft_id']] as [$table, $owner]) {
            Schema::create($table, function (Blueprint $t) use ($owner) {
                $t->string($owner, 50);
                $t->unsignedTinyInteger('photo_order');
                $t->text('photo_url');
                $t->primary([$owner, 'photo_order']);
            });
        }

        Schema::create('vehicle_live_positions', function (Blueprint $t) {
            $t->string('plate_number', 30)->primary();
            $t->string('driver_license_number', 50);
            $t->decimal('latitude', 9, 6);
            $t->decimal('longitude', 9, 6);
            $t->decimal('speed_kmh', 5, 1)->nullable();
            $t->smallInteger('heading')->nullable();
            $t->integer('accuracy_m')->nullable();
            $t->dateTime('recorded_at');
        });

        Schema::create('guide_languages', function (Blueprint $t) {
            $t->string('license_number', 50);
            $t->string('language_code', 2);
            $t->primary(['license_number', 'language_code']);
        });

        Schema::create('event_organizers', function (Blueprint $t) {
            $t->id('organizer_id');
            $t->string('organizer_name', 200);
            $t->string('organizer_type', 50);
            $t->string('contact_person', 150);
            $t->string('contact_phone', 20);
            $t->string('contact_email', 150)->nullable();
            $t->string('license_number', 100)->nullable();
            $t->timestamp('created_at')->nullable();
            // Advertiser sign-in (شريك إعلاني)
            $t->string('email', 150)->nullable()->unique();
            $t->string('password', 255)->nullable();
            $t->string('account_status', 20)->default('نشط');
            $t->unique(['organizer_name', 'contact_phone']);
        });

        Schema::create('daily_trips', function (Blueprint $t) {
            $t->string('daily_trip_id', 50)->primary();
            $t->dateTime('created_at')->useCurrent(); // list order: the newest last (upgrade_2026-12-29.sql)
            $t->string('trip_title', 200);
            $t->decimal('price_per_seat', 10, 2);
            $t->boolean('is_active')->default(true);
            $t->integer('max_capacity');
            $t->string('guide_license_number', 50);
            $t->string('departure_city', 100)->nullable();
            $t->string('vehicle_plate', 50)->nullable();
            $t->string('restaurant_id', 50)->nullable();
            $t->string('guide_approval_status', 50)->nullable();
            $t->timestamp('guide_requested_at')->nullable();
            $t->boolean('guide_reply_expired')->default(false);
        });

        Schema::create('daily_trip_days', function (Blueprint $t) {
            $t->string('daily_trip_id', 50);
            $t->string('day_of_week', 30);
        });

        Schema::create('daily_trip_stations', function (Blueprint $t) {
            $t->string('station_id', 80)->primary();
            $t->string('daily_trip_id', 50);
            $t->integer('station_order');
            $t->string('station_title', 200);
            $t->string('station_time', 30);
            $t->text('station_desc')->nullable();
        });

        Schema::create('places_trip_daily', function (Blueprint $t) {
            $t->string('place_id', 50);
            $t->string('daily_trip_id', 50);
        });

        Schema::create('daily_trip_cancelled_dates', function (Blueprint $t) {
            $t->string('daily_trip_id', 50);
            $t->date('cancelled_date');
            $t->string('reason', 500)->nullable();
            $t->timestamp('created_at')->nullable();
            $t->primary(['daily_trip_id', 'cancelled_date']);
        });

        Schema::create('multi_day_trips', function (Blueprint $t) {
            $t->string('weekly_trip_id', 50)->primary();
            $t->dateTime('created_at')->useCurrent(); // list order: the newest last (upgrade_2026-12-29.sql)
            $t->string('trip_title', 200);
            $t->date('start_date');
            $t->date('end_date');
            $t->integer('max_capacity');
            // On SQL Server a computed column (dbo.fn_multi_day_seats_left); here the triggers below keep it the same
            $t->integer('available_seats')->default(0);
            $t->decimal('seat_per_price', 10, 2);
            $t->string('guide_license_number', 50);
            $t->boolean('is_active')->default(true);
            $t->string('departure_city', 100)->nullable();
            $t->string('vehicle_plate', 50)->nullable();
            $t->string('guide_approval_status', 50)->nullable();
            $t->timestamp('guide_requested_at')->nullable();
            $t->boolean('guide_reply_expired')->default(false);
        });

        Schema::create('multi_day_trip_stations', function (Blueprint $t) {
            $t->string('station_id', 80)->primary();
            $t->string('weekly_trip_id', 50);
            $t->integer('station_order');
            $t->integer('day_number')->default(1);
            $t->string('station_title', 200);
            $t->text('station_desc')->nullable();
        });

        Schema::create('places_trip_multi_day', function (Blueprint $t) {
            $t->string('place_id', 50);
            $t->string('weekly_trip_id', 50);
        });

        Schema::create('hotels_trip_multi_day', function (Blueprint $t) {
            $t->string('hotel_id', 50);
            $t->string('weekly_trip_id', 50);
        });

        Schema::create('restaurants_trip_multi_day', function (Blueprint $t) {
            $t->string('weekly_trip_id', 50);
            $t->string('facility_id', 50);
        });

        Schema::create('bookings_daily', function (Blueprint $t) {
            $t->string('booking_daily_id', 50)->primary();
            $t->string('tourist_id', 50);
            $t->string('daily_trip_id', 50);
            $t->timestamp('booking_date')->nullable();
            $t->integer('number_of_seats');
            $t->string('booking_status', 50);
            $t->decimal('total_price', 10, 2);
            $t->string('payment_status', 30);
            $t->boolean('attended')->default(false);
            $t->date('trip_date')->nullable();
            $t->timestamp('senior_ack_at')->nullable();
        });

        Schema::create('bookings_multi_day', function (Blueprint $t) {
            $t->string('booking_weekly_id', 50)->primary();
            $t->string('tourist_id', 50);
            $t->string('weekly_trip_id', 50);
            $t->timestamp('booking_date')->nullable();
            $t->integer('number_of_seats');
            $t->string('booking_status', 50);
            $t->decimal('total_price', 10, 2);
            $t->string('payment_status', 30);
            $t->boolean('attended')->default(false);
            $t->timestamp('senior_ack_at')->nullable();
        });

        // Free seats of a multi-day trip = capacity - seats of its bookings that were not cancelled, as on SQL Server
        $seats = "UPDATE multi_day_trips SET available_seats = MAX(0, max_capacity - COALESCE((SELECT SUM(b.number_of_seats)
            FROM bookings_multi_day b WHERE b.weekly_trip_id = multi_day_trips.weekly_trip_id AND b.booking_status NOT LIKE 'ملغ%'), 0))";
        DB::unprepared("CREATE TRIGGER seats_trip_ins AFTER INSERT ON multi_day_trips BEGIN {$seats} WHERE weekly_trip_id = NEW.weekly_trip_id; END");
        DB::unprepared("CREATE TRIGGER seats_trip_upd AFTER UPDATE OF max_capacity ON multi_day_trips BEGIN {$seats} WHERE weekly_trip_id = NEW.weekly_trip_id; END");
        DB::unprepared("CREATE TRIGGER seats_book_ins AFTER INSERT ON bookings_multi_day BEGIN {$seats} WHERE weekly_trip_id = NEW.weekly_trip_id; END");
        DB::unprepared("CREATE TRIGGER seats_book_upd AFTER UPDATE ON bookings_multi_day BEGIN {$seats} WHERE weekly_trip_id IN (NEW.weekly_trip_id, OLD.weekly_trip_id); END");
        DB::unprepared("CREATE TRIGGER seats_book_del AFTER DELETE ON bookings_multi_day BEGIN {$seats} WHERE weekly_trip_id = OLD.weekly_trip_id; END");

        Schema::create('private_trips', function (Blueprint $t) {
            $t->string('private_trip_id', 50)->primary();
            $t->string('status_order', 50)->nullable();
            $t->date('preferred_start_date');
            $t->integer('duration_days');
            $t->integer('number_of_companions');
            $t->decimal('quoted_price', 10, 2)->nullable();
            $t->string('guide_license_number', 50)->nullable();
            $t->string('tourist_id', 50);
            $t->text('customer_requirements')->nullable();
            $t->string('vehicle_plate', 50)->nullable();
            $t->timestamp('created_at')->nullable();
            $t->decimal('additional_expenses', 10, 2)->nullable();
            $t->timestamp('guide_requested_at')->nullable();
            $t->boolean('guide_reply_expired')->default(false);
            $t->string('departure_city', 100)->nullable();
            $t->timestamp('senior_ack_at')->nullable();
        });

        Schema::create('private_trip_stations', function (Blueprint $t) {
            $t->string('station_id', 80)->primary();
            $t->string('private_trip_id', 50);
            $t->integer('day_number');
            $t->integer('station_order');
            $t->string('station_title', 200);
            $t->string('station_time', 30)->nullable();
            $t->text('station_desc')->nullable();
        });

        Schema::create('places_trip_private', function (Blueprint $t) {
            $t->string('private_trip_id', 50);
            $t->string('place_id', 50);
            $t->integer('visit_order')->nullable();
        });

        Schema::create('hotels_trip_private', function (Blueprint $t) {
            $t->string('private_trip_id', 50);
            $t->string('hotel_id', 50);
        });

        Schema::create('offers_daily_trips', function (Blueprint $t) {
            $t->string('offer_daily_id', 50)->primary();
            $t->dateTime('created_at')->useCurrent(); // list order: the newest last (upgrade_2026-12-29.sql)
            $t->string('daily_trip_id', 50);
            $t->string('offer_title', 200)->nullable();
            $t->text('description')->nullable();
            $t->decimal('percent_discount', 5, 2);
            $t->string('offer_image_url', 500)->nullable();
            $t->date('start_date');
            $t->date('end_date');
            $t->string('badge', 50)->nullable();
        });

        Schema::create('offers_multi_day_trips', function (Blueprint $t) {
            $t->string('offer_weekly_id', 50)->primary();
            $t->dateTime('created_at')->useCurrent(); // list order: the newest last (upgrade_2026-12-29.sql)
            $t->string('weekly_trip_id', 50);
            $t->string('offer_title', 200)->nullable();
            $t->text('description')->nullable();
            $t->decimal('discount_percentage', 5, 2);
            $t->string('offer_image_url', 500)->default('');
            $t->date('start_date');
            $t->date('end_date');
            $t->string('badge', 50)->nullable();
        });

        Schema::create('reviews_daily_trips', function (Blueprint $t) {
            $t->string('review_daily_id', 50)->primary();
            $t->string('tourist_id', 50);
            $t->string('daily_trip_id', 50);
            $t->integer('stars_rating');
            $t->text('comment_text')->nullable();
            $t->timestamp('created_at')->nullable();
        });

        Schema::create('reviews_multi_day_trips', function (Blueprint $t) {
            $t->string('review_weekly_id', 50)->primary();
            $t->string('tourist_id', 50);
            $t->string('weekly_trip_id', 50);
            $t->integer('stars_rating');
            $t->text('comment_text')->nullable();
            $t->timestamp('created_at')->nullable();
        });

        foreach ([
            ['favorite_daily_trips', 'daily_trip_id'],
            ['favorite_multi_day_trips', 'weekly_trip_id'],
            ['favorite_places', 'place_id'],
            ['favorite_hotels', 'hotel_id'],
            ['favorite_restaurants', 'facility_id'],
            ['favorite_vehicles', 'plate_number'],
        ] as [$table, $col]) {
            Schema::create($table, function (Blueprint $t) use ($col) {
                $t->string('tourist_id', 50);
                $t->string($col, 50);
                $t->timestamp('created_at')->nullable();
            });
        }

        Schema::create('notifications', function (Blueprint $t) {
            $t->string('id', 80)->primary();
            $t->string('type', 50)->nullable();
            $t->string('title', 255);
            $t->text('body');
            $t->string('recipient_role', 30);
            $t->string('link', 255)->nullable();
            $t->boolean('is_read')->default(false);
            $t->timestamp('created_at')->nullable();
            $t->string('dedupe_key', 255)->nullable();
            $t->string('tourist_id', 50)->nullable();
            $t->string('guide_license_number', 50)->nullable();
            $t->string('driver_license_number', 50)->nullable();
            $t->string('company_contract_number', 50)->nullable();
            $t->unsignedBigInteger('organizer_id')->nullable();
            $t->string('recipient_id', 50)->nullable();
        });

        Schema::create('support_conversations', function (Blueprint $t) {
            $t->string('session_id', 100)->primary();
            $t->string('owner_role', 30);
            $t->string('tourist_id', 50)->nullable();
            $t->string('guide_license_number', 50)->nullable();
            $t->string('driver_license_number', 50)->nullable();
            $t->string('company_contract_number', 50)->nullable();
            $t->unsignedBigInteger('organizer_id')->nullable();
            $t->timestamp('created_at')->nullable();
        });

        Schema::create('support_messages', function (Blueprint $t) {
            $t->id();
            $t->string('session_id', 100);
            $t->boolean('from_admin')->default(false);
            $t->unsignedBigInteger('admin_id')->nullable();
            $t->text('body');
            $t->boolean('is_read')->default(false);
            $t->timestamp('created_at')->nullable();
        });

        Schema::create('password_reset_codes', function (Blueprint $t) {
            $t->id();
            $t->string('role', 30);
            $t->string('email', 150);
            $t->string('code_hash', 255);
            $t->tinyInteger('attempts')->default(0);
            $t->timestamp('expires_at');
            $t->timestamp('created_at')->nullable();
        });
    }
}
