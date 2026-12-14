<?php

namespace Tests\Feature;

use App\Http\Controllers\Api\BookingController;
use App\Models\DailyTrip;
use App\Models\User;
use App\Models\WeeklyTrip;
use App\Support\GuideReplyTimeout;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Tests\Support\InMemorySchema;
use Tests\TestCase;

class RequirementsAndApiTest extends TestCase
{
    private string $adminToken;
    private string $guide1Token;
    private string $guide2Token;
    private string $tourist1Token;
    private string $tourist2Token;
    private string $tourist3Token;
    private string $driverToken;
    private string $companyToken;

    protected function setUp(): void
    {
        parent::setUp();
        InMemorySchema::migrate();
        $this->seedFixtures();
    }

    private function seedFixtures(): void
    {
        $now = now('Africa/Tripoli')->format('Y-m-d H:i:s');
        $nextMonth = now('Africa/Tripoli')->addYear()->format('Y-m-d');

        User::create([
            'name' => 'Delni Admin',
            'email' => 'admin@delni.ly',
            'password' => Hash::make('AdminPass123!'),
        ]);

        DB::table('tourists')->insert([
            [
                'tourist_id' => 'T-1',
                'full_name' => 'سارة أحمد',
                'email' => 'sara@delni.ly',
                'phone_number' => '0911111111',
                'password' => Hash::make('Pass1234!'),
                'account_status' => 'نشط',
                'created_at' => $now,
            ],
            [
                'tourist_id' => 'T-2',
                'full_name' => 'عمر علي',
                'email' => 'omar@delni.ly',
                'phone_number' => '0922222222',
                'password' => Hash::make('Pass1234!'),
                'account_status' => 'نشط',
                'created_at' => $now,
            ],
            [
                'tourist_id' => 'T-3',
                'full_name' => 'ليلى سالم',
                'email' => 'layla@delni.ly',
                'phone_number' => '0933333333',
                'password' => Hash::make('Pass1234!'),
                'account_status' => 'نشط',
                'created_at' => $now,
            ],
            [
                'tourist_id' => 'T-RESTRICTED',
                'full_name' => 'حساب مقيد',
                'email' => 'blocked@delni.ly',
                'phone_number' => '0944444444',
                'password' => Hash::make('Pass1234!'),
                'account_status' => 'مقيّد',
                'created_at' => $now,
            ],
        ]);

        DB::table('tour_guides')->insert([
            [
                'license_number' => 'G-1',
                'full_name' => 'خالد المرشد',
                'phone_number' => '0915555551',
                'years_of_experience' => 5,
                'verification_status' => 'موثق',
                'password' => Hash::make('Guide1234!'),
                'email' => 'guide1@delni.ly',
                'price_per_day' => 250,
                'license_expiry_date' => $nextMonth,
                'availability_status' => 'متاح',
                'created_at' => $now,
            ],
            [
                'license_number' => 'G-2',
                'full_name' => 'محمود المرشد',
                'phone_number' => '0915555552',
                'years_of_experience' => 4,
                'verification_status' => 'موثق',
                'password' => Hash::make('Guide1234!'),
                'email' => 'guide2@delni.ly',
                'price_per_day' => 220,
                'license_expiry_date' => $nextMonth,
                'availability_status' => 'متاح',
                'created_at' => $now,
            ],
            [
                'license_number' => 'G-PENDING',
                'full_name' => 'مرشد قيد المراجعة',
                'phone_number' => '0915555553',
                'years_of_experience' => 2,
                'verification_status' => 'بانتظار المراجعة',
                'password' => Hash::make('Guide1234!'),
                'email' => 'guidepending@delni.ly',
                'price_per_day' => 200,
                'license_expiry_date' => $nextMonth,
                'availability_status' => 'متاح',
                'created_at' => $now,
            ],
        ]);

        foreach (['G-1', 'G-2'] as $lic) {
            foreach (['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] as $day) {
                DB::table('guide_working_days')->insert(['license_number' => $lic, 'day_of_week' => $day]);
            }
        }

        DB::table('transportation_companies')->insert([
            'contract_number' => 'COMP-1',
            'company_name' => 'شركة السفر الليبية',
            'phone_number' => '0916666661',
            'total_vehicles' => 1,
            'verification_status' => 'موثقة',
            'email' => 'company1@delni.ly',
            'password' => Hash::make('Comp1234!'),
            'city' => 'طرابلس',
            'contract_start_date' => now('Africa/Tripoli')->subMonth()->toDateString(),
            'contract_end_date' => $nextMonth,
        ]);

        DB::table('vehicles')->insert([
            'plate_number' => 'PLT-100',
            'vehicle_type' => 'حافلة سياحية',
            'seating_capacity' => 20,
            'vehicle_status' => 'متاحة',
            'contract_number' => 'COMP-1',
            'daily_rate' => 300,
            'category' => 'حافلة',
        ]);

        DB::table('drivers')->insert([
            'driver_license_number' => 'DRV-1',
            'full_name' => 'طارق السائق',
            'phone_number' => '0917777771',
            'national_id_or_passport' => 'AB123456',
            'license_date_valid' => $nextMonth,
            'contract_number' => 'COMP-1',
            'assigned_vehicle_plate' => 'PLT-100',
            'email' => 'driver1@delni.ly',
            'account_status' => 'نشط',
            'password' => Hash::make('Drv1234!'),
            'operational_status' => 'في الخدمة',
            'current_trip_stage' => 'في الانتظار',
        ]);

        DB::table('places_tourist')->insert([
            'place_id' => 'PL-1',
            'description' => 'المدينة القديمة طرابلس',
            'city' => 'طرابلس',
            'longitude' => 13.18,
            'latitude' => 32.89,
            'category' => 'تاريخي',
            'region' => 'الشمال',
        ]);
        // Both guides know this landmark (a daily or weekly trip takes only a guide expert in all its landmarks)
        foreach (['G-1', 'G-2'] as $lic) {
            DB::table('guide_places')->insert(['license_number' => $lic, 'place_id' => 'PL-1']);
        }

        DB::table('hotels')->insert([
            'hotel_id' => 'HT-1',
            'hotel_name' => 'فندق السرايا',
            'city' => 'طرابلس',
            'phone_number' => '0213334444',
            'star_rating' => 5,
            'partnership_status' => 'نشط',
        ]);

        DB::table('restaurants_cafes')->insert([
            'facility_id' => 'RS-1',
            'facility_name' => 'مطعم المرسى',
            'facility_type' => 'مطعم',
            'city' => 'طرابلس',
            'phone_number' => '0215556666',
            'partnership_status' => 'نشط',
        ]);

        $this->adminToken = $this->loginAs('admin', 'admin@delni.ly', 'AdminPass123!');
        $this->guide1Token = $this->loginAs('guide', 'guide1@delni.ly', 'Guide1234!');
        $this->guide2Token = $this->loginAs('guide', 'guide2@delni.ly', 'Guide1234!');
        $this->tourist1Token = $this->loginAs('tourist', 'sara@delni.ly', 'Pass1234!');
        $this->tourist2Token = $this->loginAs('tourist', 'omar@delni.ly', 'Pass1234!');
        $this->tourist3Token = $this->loginAs('tourist', 'layla@delni.ly', 'Pass1234!');
        $this->driverToken = $this->loginAs('driver', 'driver1@delni.ly', 'Drv1234!');
        $this->companyToken = $this->loginAs('transport', 'company1@delni.ly', 'Comp1234!');
    }

    private function asToken(string $token): self
    {
        $this->app['auth']->forgetGuards();
        return $this->withToken($token);
    }

    private function loginAs(string $role, string $email, string $password): string
    {
        $res = $this->postJson('/api/auth/login', [
            'role' => $role,
            'login' => $email,
            'password' => $password,
        ]);
        $res->assertStatus(200)->assertJsonStructure(['token']);
        return (string) $res->json('token');
    }

    /** Pick two open run dates within the current month that are >= tomorrow */
    private function futureOpenDatesInMonth(): array
    {
        $today = now('Africa/Tripoli')->startOfDay();
        $end = $today->copy()->endOfMonth();
        $dates = [];
        for ($d = $today->copy()->addDay(); $d->lte($end); $d->addDay()) {
            $dates[] = $d->toDateString();
            if (count($dates) >= 2) {
                break;
            }
        }
        if (count($dates) < 2) {
            // If running on the last day of the month, force TravelTime via Carbon::setTestNow
            Carbon::setTestNow(now('Africa/Tripoli')->startOfMonth()->addDays(2)->setTime(10, 0));
            $today = now('Africa/Tripoli')->startOfDay();
            $dates = [$today->copy()->addDay()->toDateString(), $today->copy()->addDays(2)->toDateString()];
        }
        return $dates;
    }

    public function test_auth_registration_restrictions_and_logout(): void
    {
        // Health endpoint
        $this->getJson('/api/health')->assertStatus(200)->assertJsonPath('status', 'online');

        // Restricted tourist can log in, but is blocked (403) when trying to book a trip
        $restrictedToken = $this->loginAs('tourist', 'blocked@delni.ly', 'Pass1234!');
        $this->asToken($restrictedToken)->postJson('/api/bookings/weekly', [
            'tourist_id' => 'T-RESTRICTED',
            'weekly_trip_id' => 'WT-NONE',
            'number_of_seats' => 1,
        ])->assertStatus(403);

        // Pending guide blocked on login
        $this->postJson('/api/auth/login', [
            'role' => 'guide',
            'login' => 'guidepending@delni.ly',
            'password' => 'Guide1234!',
        ])->assertStatus(403);

        // New tourist registration + /auth/me + /auth/logout revokes token
        $reg = $this->postJson('/api/auth/register/tourist', [
            'tourist_id' => 'AB123456',
            'full_name' => 'أحمد التومي',
            'email' => 'ahmed.new@delni.ly',
            'phone_number' => '0919998877',
            'password' => 'Secret99!',
        ]);
        $this->assertContains($reg->getStatusCode(), [200, 201]);
        $token = $reg->json('token');
        $this->assertNotEmpty($token);

        $this->asToken($token)->getJson('/api/auth/me')
            ->assertStatus(200)
            ->assertJsonPath('role', 'tourist');

        $this->asToken($token)->postJson('/api/auth/logout')
            ->assertStatus(200);

        $this->asToken($token)->getJson('/api/auth/me')->assertStatus(401);
    }

    public function test_rbac_blocks_unauthenticated_and_cross_role_calls(): void
    {
        // Unauthenticated
        $this->getJson('/api/bookings/tourist/T-1')->assertStatus(401);
        $this->postJson('/api/trips/daily', [])->assertStatus(401);

        // Tourist trying admin route -> 403
        $this->withToken($this->tourist1Token)->postJson('/api/trips/daily', [])->assertStatus(403);
        $this->withToken($this->tourist1Token)->getJson('/api/tourists')->assertStatus(403);

        // Tourist accessing another tourist's bookings -> 403
        $this->withToken($this->tourist1Token)->getJson('/api/bookings/tourist/T-2')->assertStatus(403);

        // Guide trying to answer another guide's trip -> 403
        DB::table('daily_trips')->insert([
            'daily_trip_id' => 'DT-RBAC',
            'trip_title' => 'جولة اختبار',
            'price_per_seat' => 50,
            'is_active' => true,
            'max_capacity' => 10,
            'available_seats' => 10,
            'guide_license_number' => 'G-1',
            'guide_approval_status' => DailyTrip::GUIDE_PENDING,
        ]);
        $this->withToken($this->guide2Token)->postJson('/api/trips/daily/DT-RBAC/guide-response', [
            'license_number' => 'G-1',
            'decision' => 'accept',
        ])->assertStatus(403);
    }

    public function test_tc01_tc02_tc03_guide_decline_with_reason_and_repeat_assignment_notification(): void
    {
        // Admin creates a daily trip assigned to G-1
        $create = $this->withToken($this->adminToken)->postJson('/api/trips/daily', [
            'trip_title' => 'جولة المدينة العتيقة',
            'price_per_seat' => 80,
            'max_capacity' => 15,
            'guide_license_number' => 'G-1',
            'vehicle_plate' => 'PLT-100',
            'recurring_days' => ['الأحد', 'الأربعاء'],
            'place_ids' => ['PL-1'],
            'stations' => [['title' => 'نقطة التجمع', 'time' => '09:00 ص']],
        ]);
        $create->assertStatus(201)->assertJsonPath('success', true);
        $tripId = $create->json('data.daily_trip_id');

        // Not visible in public catalog until guide accepts
        $publicIds = collect($this->getJson('/api/trips/daily')->json('data'))->pluck('daily_trip_id')->all();
        $this->assertNotContains($tripId, $publicIds);

        // Guide 1 received assignment request notification
        $g1Notifs = DB::table('notifications')
            ->where('recipient_role', 'guide')
            ->where('guide_license_number', 'G-1')
            ->get();
        $this->assertCount(1, $g1Notifs);

        // TC-03: Guide 1 declines WITH a reason -> admin receives notification including the reason
        $decline = $this->asToken($this->guide1Token)->postJson("/api/trips/daily/{$tripId}/guide-response", [
            'license_number' => 'G-1',
            'decision' => 'decline',
            'reason' => 'ارتباط عائلي طارئ',
        ]);
        $decline->assertStatus(200)->assertJsonPath('success', true);

        $adminDeclineNotifs = DB::table('notifications')
            ->where('recipient_role', 'admin')
            ->where('title', 'like', '%اعتذر مرشد%')
            ->get();
        $this->assertCount(1, $adminDeclineNotifs);
        $this->assertStringContainsString('ارتباط عائلي طارئ', $adminDeclineNotifs[0]->body);

        // Advance test clock by 5 seconds (simulating real-world reassignment) and re-assign SAME guide G-1
        Carbon::setTestNow(now('Africa/Tripoli')->addSeconds(5));
        DB::table('daily_trips')->where('daily_trip_id', $tripId)->update([
            'guide_license_number' => 'G-2',
        ]);
        $reassign1 = $this->asToken($this->adminToken)->postJson('/api/trips/daily', [
            'daily_trip_id' => $tripId,
            'trip_title' => 'جولة المدينة العتيقة',
            'price_per_seat' => 80,
            'max_capacity' => 15,
            'guide_license_number' => 'G-1',
            'vehicle_plate' => 'PLT-100',
        ]);
        $this->assertContains($reassign1->getStatusCode(), [200, 201]);

        // Guide 1 must receive a SECOND request notification (dedupe key includes assignment round!)
        $g1NotifsRound2 = DB::table('notifications')
            ->where('recipient_role', 'guide')
            ->where('guide_license_number', 'G-1')
            ->count();
        $this->assertEquals(2, $g1NotifsRound2);

        $this->asToken($this->guide1Token)->postJson("/api/trips/daily/{$tripId}/guide-response", [
            'license_number' => 'G-1',
            'decision' => 'decline',
            'reason' => 'وعكة صحية مفاجئة',
        ])->assertStatus(200);
        Carbon::setTestNow();

        $adminDeclineNotifs2 = DB::table('notifications')
            ->where('recipient_role', 'admin')
            ->where('title', 'like', '%اعتذر مرشد%')
            ->get();
        $this->assertCount(2, $adminDeclineNotifs2);
        $this->assertStringContainsString('وعكة صحية مفاجئة', $adminDeclineNotifs2[1]->body);

        // Reassign to G-2 and accept -> trip becomes public + driver/company notified
        $reassign2 = $this->asToken($this->adminToken)->postJson('/api/trips/daily', [
            'daily_trip_id' => $tripId,
            'trip_title' => 'جولة المدينة العتيقة',
            'price_per_seat' => 80,
            'max_capacity' => 15,
            'guide_license_number' => 'G-2',
            'vehicle_plate' => 'PLT-100',
        ]);
        $this->assertContains($reassign2->getStatusCode(), [200, 201]);

        $this->asToken($this->guide2Token)->postJson("/api/trips/daily/{$tripId}/guide-response", [
            'license_number' => 'G-2',
            'decision' => 'accept',
        ])->assertStatus(200);

        $publicIdsAfter = collect($this->getJson('/api/trips/daily')->json('data'))->pluck('daily_trip_id')->all();
        $this->assertContains($tripId, $publicIdsAfter);

        $this->assertGreaterThanOrEqual(1, DB::table('notifications')->where('recipient_role', 'driver')->where('driver_license_number', 'DRV-1')->count());
        $this->assertGreaterThanOrEqual(1, DB::table('notifications')->where('recipient_role', 'company')->where('company_contract_number', 'COMP-1')->count());
    }

    public function test_tc05_tc06_tc07_trip_cancellation_notifies_only_active_future_tourists_with_exact_date(): void
    {
        [$future1, $future2] = $this->futureOpenDatesInMonth();
        $yesterday = now('Africa/Tripoli')->subDay()->toDateString();

        DB::table('daily_trips')->insert([
            'daily_trip_id' => 'DT-CANCEL',
            'trip_title' => 'رحلة شاطئ صبراتة',
            'price_per_seat' => 100,
            'is_active' => true,
            'max_capacity' => 20,
            'available_seats' => 20,
            'guide_license_number' => 'G-1',
            'vehicle_plate' => 'PLT-100',
            'guide_approval_status' => DailyTrip::GUIDE_APPROVED,
        ]);

        // T-1: active future booking on future1 (unpaid)
        // T-2: already cancelled booking on future1 (must NOT be notified - TC-07)
        // T-3: historical past booking on yesterday (must NOT be notified - TC-07)
        DB::table('bookings_daily')->insert([
            [
                'booking_daily_id' => 'BD-ACTIVE',
                'tourist_id' => 'T-1',
                'daily_trip_id' => 'DT-CANCEL',
                'booking_date' => now('Africa/Tripoli')->format('Y-m-d H:i:s'),
                'number_of_seats' => 2,
                'booking_status' => 'مؤكدة',
                'total_price' => 200,
                'payment_status' => 'unpaid',
                'attended' => false,
                'trip_date' => $future1,
            ],
            [
                'booking_daily_id' => 'BD-OLDCANCEL',
                'tourist_id' => 'T-2',
                'daily_trip_id' => 'DT-CANCEL',
                'booking_date' => now('Africa/Tripoli')->format('Y-m-d H:i:s'),
                'number_of_seats' => 1,
                'booking_status' => BookingController::CANCELLED_BY_TOURIST,
                'total_price' => 100,
                'payment_status' => 'unpaid',
                'attended' => false,
                'trip_date' => $future1,
            ],
            [
                'booking_daily_id' => 'BD-PAST',
                'tourist_id' => 'T-3',
                'daily_trip_id' => 'DT-CANCEL',
                'booking_date' => now('Africa/Tripoli')->subDays(2)->format('Y-m-d H:i:s'),
                'number_of_seats' => 1,
                'booking_status' => 'مؤكدة',
                'total_price' => 100,
                'payment_status' => 'paid',
                'attended' => true,
                'trip_date' => $yesterday,
            ],
        ]);

        $res = $this->withToken($this->adminToken)->postJson('/api/trips/daily/DT-CANCEL/cancel');
        $res->assertStatus(200)->assertJsonPath('success', true);

        // TC-06: T-1 receives cancellation notification mentioning exact date $future1
        $t1Notifs = DB::table('notifications')
            ->where('recipient_role', 'tourist')
            ->where('tourist_id', 'T-1')
            ->where('title', 'like', '%أُلغيت رحلتك%')
            ->get();
        $this->assertCount(1, $t1Notifs);
        $this->assertStringContainsString($future1, $t1Notifs[0]->body);

        // TC-07: T-2 (already cancelled) and T-3 (past booking) receive ZERO cancellation notifications
        $this->assertEquals(0, DB::table('notifications')->where('tourist_id', 'T-2')->where('title', 'like', '%أُلغيت رحلتك%')->count());
        $this->assertEquals(0, DB::table('notifications')->where('tourist_id', 'T-3')->where('title', 'like', '%أُلغيت رحلتك%')->count());

        // Past booking stays untouched; active future booking becomes ملغاة من الإدارة
        $this->assertEquals(BookingController::CANCELLED_BY_ADMIN, DB::table('bookings_daily')->where('booking_daily_id', 'BD-ACTIVE')->value('booking_status'));
        $this->assertEquals('مؤكدة', DB::table('bookings_daily')->where('booking_daily_id', 'BD-PAST')->value('booking_status'));

        // Single-date cancellation keeps the daily trip active for other dates
        DB::table('daily_trips')->insert([
            'daily_trip_id' => 'DT-SINGLE',
            'trip_title' => 'جولة لبدة الكبرى',
            'price_per_seat' => 120,
            'is_active' => true,
            'max_capacity' => 10,
            'available_seats' => 10,
            'guide_license_number' => 'G-2',
            'vehicle_plate' => 'PLT-100',
            'guide_approval_status' => DailyTrip::GUIDE_APPROVED,
        ]);
        DB::table('bookings_daily')->insert([
            [
                'booking_daily_id' => 'BD-S1',
                'tourist_id' => 'T-1',
                'daily_trip_id' => 'DT-SINGLE',
                'booking_date' => now('Africa/Tripoli')->format('Y-m-d H:i:s'),
                'number_of_seats' => 2,
                'booking_status' => 'مؤكدة',
                'total_price' => 240,
                'payment_status' => 'paid',
                'attended' => false,
                'trip_date' => $future1,
            ],
            [
                'booking_daily_id' => 'BD-S2',
                'tourist_id' => 'T-2',
                'daily_trip_id' => 'DT-SINGLE',
                'booking_date' => now('Africa/Tripoli')->format('Y-m-d H:i:s'),
                'number_of_seats' => 2,
                'booking_status' => 'مؤكدة',
                'total_price' => 240,
                'payment_status' => 'unpaid',
                'attended' => false,
                'trip_date' => $future2,
            ],
        ]);

        $cancelDay = $this->withToken($this->adminToken)->postJson('/api/trips/daily/DT-SINGLE/cancel-date', [
            'date' => $future1,
            'reason' => 'سوء الأحوال الجوية',
        ]);
        $cancelDay->assertStatus(200)->assertJsonPath('success', true);

        // Booking on future1 cancelled (keeping paid status!), booking on future2 still active
        $this->assertEquals(BookingController::CANCELLED_BY_ADMIN, DB::table('bookings_daily')->where('booking_daily_id', 'BD-S1')->value('booking_status'));
        $this->assertEquals('paid', DB::table('bookings_daily')->where('booking_daily_id', 'BD-S1')->value('payment_status'));
        $this->assertEquals('مؤكدة', DB::table('bookings_daily')->where('booking_daily_id', 'BD-S2')->value('booking_status'));

        // Tourist T-1 notified with $future1 and reason; T-2 NOT notified
        $t1SingleNotif = DB::table('notifications')
            ->where('tourist_id', 'T-1')
            ->where('title', 'like', "%{$future1}%")
            ->first();
        $this->assertNotNull($t1SingleNotif);
        $this->assertStringContainsString('سوء الأحوال الجوية', $t1SingleNotif->body);
        $this->assertEquals(0, DB::table('notifications')->where('tourist_id', 'T-2')->where('title', 'like', "%{$future1}%")->count());

        // Attempting to book on cancelled date future1 fails (422), while future2 succeeds (201)
        $this->asToken($this->tourist3Token)->postJson('/api/bookings/daily', [
            'tourist_id' => 'T-3',
            'daily_trip_id' => 'DT-SINGLE',
            'trip_date' => $future1,
            'number_of_seats' => 1,
        ])->assertStatus(422);

        $this->asToken($this->tourist3Token)->postJson('/api/bookings/daily', [
            'tourist_id' => 'T-3',
            'daily_trip_id' => 'DT-SINGLE',
            'trip_date' => $future2,
            'number_of_seats' => 1,
        ])->assertStatus(201);

        Carbon::setTestNow();
    }

    public function test_weekly_trip_cancellation_and_booking_capacity_rules(): void
    {
        $start = now('Africa/Tripoli')->addDays(5)->toDateString();
        $end = now('Africa/Tripoli')->addDays(7)->toDateString();

        DB::table('weekly_trips')->insert([
            'weekly_trip_id' => 'WT-1',
            'trip_title' => 'رحلة غدامس الأسبوعية',
            'start_date' => $start,
            'end_date' => $end,
            'max_capacity' => 4,
            'available_seats' => 4,
            'seat_per_price' => 500,
            'guide_license_number' => 'G-1',
            'is_active' => true,
            'vehicle_plate' => 'PLT-100',
            'guide_approval_status' => WeeklyTrip::GUIDE_APPROVED,
        ]);

        // Tourist 1 books 3 seats -> succeeds (201), 1 seat left
        $b1 = $this->asToken($this->tourist1Token)->postJson('/api/bookings/weekly', [
            'tourist_id' => 'T-1',
            'weekly_trip_id' => 'WT-1',
            'number_of_seats' => 3,
        ]);
        $b1->assertStatus(201)->assertJsonPath('success', true);
        $b1Id = $b1->json('data.booking_weekly_id');

        // Over-capacity booking by T-2 (2 seats when 1 left) rejected (422)
        $this->asToken($this->tourist2Token)->postJson('/api/bookings/weekly', [
            'tourist_id' => 'T-2',
            'weekly_trip_id' => 'WT-1',
            'number_of_seats' => 2,
        ])->assertStatus(422);

        // T-2 books 1 seat -> succeeds (201), then cancels unpaid booking -> seats restored
        $b2 = $this->asToken($this->tourist2Token)->postJson('/api/bookings/weekly', [
            'tourist_id' => 'T-2',
            'weekly_trip_id' => 'WT-1',
            'number_of_seats' => 1,
        ]);
        $b2->assertStatus(201);
        $b2Id = $b2->json('data.booking_weekly_id');

        $this->asToken($this->tourist2Token)->postJson("/api/bookings/weekly/{$b2Id}/cancel")->assertStatus(200);
        $this->assertEquals(1, DB::table('weekly_trips')->where('weekly_trip_id', 'WT-1')->value('available_seats'));

        // Admin marks T-1 paid -> T-1 cannot self-cancel paid booking (409)
        $this->asToken($this->adminToken)->postJson("/api/bookings/weekly/{$b1Id}/payment", [
            'payment_status' => 'paid',
        ])->assertStatus(200);
        $this->asToken($this->tourist1Token)->postJson("/api/bookings/weekly/{$b1Id}/cancel")->assertStatus(409);

        // Admin cancels weekly trip -> T-1 notified with weekly date range; T-2 (already cancelled) NOT notified
        $this->asToken($this->adminToken)->postJson('/api/trips/weekly/WT-1/cancel')->assertStatus(200);

        $t1WeeklyNotif = DB::table('notifications')
            ->where('tourist_id', 'T-1')
            ->where('title', 'like', '%أُلغيت رحلتك%')
            ->first();
        $this->assertNotNull($t1WeeklyNotif);
        $this->assertStringContainsString($start, $t1WeeklyNotif->body);
        $this->assertStringContainsString($end, $t1WeeklyNotif->body);
        $this->assertEquals(0, DB::table('notifications')->where('tourist_id', 'T-2')->where('title', 'like', '%أُلغيت رحلتك%')->count());
    }

    public function test_private_trip_lifecycle_favorites_support_and_public_catalog(): void
    {
        // Public catalog endpoints
        $this->getJson('/api/places')->assertStatus(200);
        $this->getJson('/api/guides')->assertStatus(200);
        $this->getJson('/api/hotels')->assertStatus(200);
        $this->getJson('/api/restaurants')->assertStatus(200);
        $this->getJson('/api/reviews')->assertStatus(200);
        $this->getJson('/api/transport/companies')->assertStatus(200);

        // Private trip: tourist requests -> admin reviews -> guide accepts -> tourist confirms
        $start = now('Africa/Tripoli')->addDays(10)->toDateString();
        $ptCreate = $this->asToken($this->tourist1Token)->postJson('/api/private-trips', [
            'tourist_id' => 'T-1',
            'preferred_start_date' => $start,
            'duration_days' => 2,
            'number_of_companions' => 3,
            'departure_city' => 'طرابلس',
            'place_ids' => ['PL-1'],
            'customer_requirements' => 'رحلة هادئة',
        ]);
        $ptCreate->assertStatus(201)->assertJsonPath('success', true);
        $ptId = $ptCreate->json('data.private_trip_id');

        $this->asToken($this->adminToken)->postJson("/api/private-trips/{$ptId}/review", [
            'status_order' => 'بانتظار تأكيد السائح',
            'guide_license_number' => 'G-1',
            'vehicle_plate' => 'PLT-100',
            'quoted_price' => 1200,
            'stations' => [
                ['day_number' => 1, 'station_title' => 'اليوم الأول'],
                ['day_number' => 2, 'station_title' => 'اليوم الثاني'],
            ],
        ])->assertStatus(200);

        $this->asToken($this->guide1Token)->postJson("/api/private-trips/{$ptId}/guide-response", [
            'license_number' => 'G-1',
            'decision' => 'accept',
        ])->assertStatus(200);

        $this->asToken($this->tourist1Token)->postJson("/api/private-trips/{$ptId}/decision", [
            'tourist_id' => 'T-1',
            'decision' => 'مؤكدة',
        ])->assertStatus(200);
        $this->assertEquals('مؤكدة', DB::table('private_trips')->where('private_trip_id', $ptId)->value('status_order'));

        // Favorites toggle & read
        $this->asToken($this->tourist1Token)->postJson('/api/favorites', [
            'tourist_id' => 'T-1',
            'item_type' => 'landmark',
            'item_id' => 'PL-1',
        ])->assertStatus(200);
        $this->asToken($this->tourist1Token)->getJson('/api/favorites?tourist_id=T-1')
            ->assertStatus(200)
            ->assertJsonFragment(['PL-1']);

        // Support chat: tourist sends -> admin lists sessions & replies
        $sup = $this->asToken($this->tourist1Token)->postJson('/api/support/messages', [
            'session_id' => 'sess-t1',
            'body' => 'مرحباً، أحتاج مساعدة في الحجز',
        ]);
        $sup->assertStatus(201);
        $this->asToken($this->adminToken)->getJson('/api/support/sessions')->assertStatus(200);
        $this->asToken($this->adminToken)->postJson('/api/support/sessions/tourist-T-1/reply', [
            'body' => 'أهلاً بك، تم استلام استفسارك',
        ])->assertStatus(201);
    }

    public function test_a_visitor_cannot_mark_notifications_as_read(): void
    {
        DB::table('notifications')->insert(['id' => 'notif-public-1', 'type' => 'system', 'title' => 'إعلان عام', 'body' => 'للجميع',
            'recipient_role' => 'all', 'is_read' => false, 'created_at' => now('Africa/Tripoli')]);
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/notifications/read', ['all' => true])->assertStatus(401);
        $this->assertFalse((bool) DB::table('notifications')->where('id', 'notif-public-1')->value('is_read'));
    }

    public function test_a_visitor_cannot_write_to_support(): void
    {
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/support/messages', ['session_id' => 'visitor-1', 'body' => 'مرحباً'])->assertStatus(401);
        $this->getJson('/api/support/messages?session_id=visitor-1')->assertStatus(401);
        $this->assertSame(0, DB::table('support_messages')->count());
    }

    public function test_suspending_a_company_lists_the_trips_of_its_vehicles(): void
    {
        DB::table('weekly_trips')->insert([
            'weekly_trip_id' => 'WT-FLEET', 'trip_title' => 'رحلة غدامس الأسبوعية',
            'start_date' => now('Africa/Tripoli')->addDays(5)->toDateString(), 'end_date' => now('Africa/Tripoli')->addDays(7)->toDateString(),
            'max_capacity' => 15, 'available_seats' => 15, 'seat_per_price' => 500, 'guide_license_number' => 'G-1',
            'is_active' => true, 'vehicle_plate' => 'PLT-100', 'guide_approval_status' => WeeklyTrip::GUIDE_APPROVED,
        ]);
        $company = (array) DB::table('transportation_companies')->where('contract_number', 'COMP-1')->first();
        unset($company['password']);

        $this->asToken($this->adminToken)
            ->postJson('/api/transport/companies', ['verification_status' => 'موقوفة', 'isNew' => false] + $company)
            ->assertStatus(409)
            ->assertJsonPath('blocking_trips.0.id', 'WT-FLEET')
            ->assertJsonPath('blocking_trips.0.kind', 'weekly')
            ->assertJsonPath('blocking_trips.0.vehicle_plate', 'PLT-100');
        // Nothing changed: the company stays active
        $this->assertSame('موثقة', DB::table('transportation_companies')->where('contract_number', 'COMP-1')->value('verification_status'));
    }

    public function test_support_chat_is_stored_reaches_both_sides_and_does_not_flood_notifications(): void
    {
        $adminChat = fn () => DB::table('notifications')->where('recipient_role', 'admin')->where('type', 'chat');

        // Three messages from the tourist: all stored, but the admin gets ONE unread notification for the conversation
        foreach (['رسالة أولى', 'رسالة ثانية', 'رسالة ثالثة'] as $text) {
            $this->asToken($this->tourist1Token)->postJson('/api/support/messages', ['body' => $text])->assertStatus(201);
        }
        $this->assertSame(3, DB::table('support_messages')->where('session_id', 'tourist-T-1')->where('from_admin', false)->count());
        $this->assertSame(1, $adminChat()->count());
        $open = $adminChat()->first();
        $this->assertFalse((bool) $open->is_read);
        $this->assertStringContainsString('3', $open->title);
        $this->assertStringContainsString('رسالة ثالثة', $open->body);

        // The admin answers: the reply is stored, the admin's notification is closed, the tourist is notified
        $this->asToken($this->adminToken)->postJson('/api/support/sessions/tourist-T-1/reply', ['body' => 'رد الإدارة'])
            ->assertStatus(201);
        $this->assertSame(1, DB::table('support_messages')->where('session_id', 'tourist-T-1')->where('from_admin', true)->count());
        $this->assertTrue((bool) $adminChat()->first()->is_read);
        // (read from the table: GET /notifications also runs the SQL Server expiry checks, which SQLite cannot)
        $reply = DB::table('notifications')->where('tourist_id', 'T-1')->where('type', 'chat')->first();
        $this->assertNotNull($reply);
        $this->assertSame('tourist', $reply->recipient_role);
        $this->assertSame('رد الإدارة', $reply->body);
        $this->assertFalse((bool) $reply->is_read);

        // Reading the conversation marks the reply notification read; a later message opens a new admin notification
        $this->asToken($this->tourist1Token)->getJson('/api/support/messages')->assertStatus(200)
            ->assertJsonFragment(['body' => 'رد الإدارة', 'sender_role' => 'admin']);
        $this->assertSame(0, DB::table('notifications')->where('tourist_id', 'T-1')->where('type', 'chat')->where('is_read', false)->count());
        $this->asToken($this->tourist1Token)->postJson('/api/support/messages', ['body' => 'شكراً'])->assertStatus(201);
        $this->assertSame(1, $adminChat()->count());
        $this->assertSame(1, $adminChat()->where('is_read', false)->count());
    }

    public function test_driver_trip_stages_notifications_and_timeout_recovery(): void
    {
        // Seed an active weekly trip running today assigned to PLT-100 so driver can update stages
        $today = now('Africa/Tripoli')->toDateString();
        DB::table('weekly_trips')->insert([
            'weekly_trip_id' => 'WT-TODAY',
            'trip_title' => 'رحلة اليوم',
            'start_date' => $today,
            'end_date' => now('Africa/Tripoli')->addDays(2)->toDateString(),
            'max_capacity' => 10,
            'available_seats' => 8,
            'seat_per_price' => 200,
            'guide_license_number' => 'G-1',
            'is_active' => true,
            'vehicle_plate' => 'PLT-100',
            'guide_approval_status' => WeeklyTrip::GUIDE_APPROVED,
        ]);

        // Driver updates trip stage through valid transitions and rejects invalid jump
        $this->asToken($this->driverToken)->postJson('/api/transport/drivers/DRV-1/trip-stage', [
            'stage' => 'تم الانطلاق',
        ])->assertStatus(200);
        $this->assertEquals('تم الانطلاق', DB::table('drivers')->where('driver_license_number', 'DRV-1')->value('current_trip_stage'));

        // Jumping directly from تم الانطلاق to مكتملة is rejected (422)
        $this->asToken($this->driverToken)->postJson('/api/transport/drivers/DRV-1/trip-stage', [
            'stage' => 'مكتملة',
        ])->assertStatus(422);

        // Valid next stage
        $this->asToken($this->driverToken)->postJson('/api/transport/drivers/DRV-1/trip-stage', [
            'stage' => 'وصلنا الوجهة',
        ])->assertStatus(200);

        // 24h GuideReplyTimeout automatically marks expired pending trips as اعتذر المرشد
        DB::table('daily_trips')->insert([
            'daily_trip_id' => 'DT-EXPIRED',
            'trip_title' => 'رحلة متأخرة',
            'price_per_seat' => 50,
            'is_active' => true,
            'max_capacity' => 10,
            'available_seats' => 10,
            'guide_license_number' => 'G-1',
            'guide_approval_status' => DailyTrip::GUIDE_PENDING,
            'guide_requested_at' => now('Africa/Tripoli')->subHours(25)->format('Y-m-d H:i:s'),
            'guide_reply_expired' => false,
        ]);
        $recovered = GuideReplyTimeout::run();
        $this->assertEquals(1, $recovered);
        $this->assertEquals(DailyTrip::GUIDE_DECLINED, DB::table('daily_trips')->where('daily_trip_id', 'DT-EXPIRED')->value('guide_approval_status'));
        $this->assertEquals(1, (int) DB::table('daily_trips')->where('daily_trip_id', 'DT-EXPIRED')->value('guide_reply_expired'));
    }

    public function test_private_trip_strict_guide_options_and_guide_suspension_blocking_trips(): void
    {
        // Assign G-1 to an active daily trip, and remove one weekday from G-2's working days
        DB::table('daily_trips')->insert([
            'daily_trip_id' => 'DT-BLOCK',
            'trip_title' => 'جولة طرابلس الصباحية',
            'price_per_seat' => 90,
            'is_active' => true,
            'max_capacity' => 15,
            'available_seats' => 15,
            'guide_license_number' => 'G-1',
            'guide_approval_status' => DailyTrip::GUIDE_APPROVED,
        ]);

        $start = now('Africa/Tripoli')->addDays(11)->toDateString();
        $dayNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
        $startDayName = $dayNames[(int) date('w', strtotime($start))];

        // Remove $startDayName from G-2's working days
        DB::table('guide_working_days')
            ->where('license_number', 'G-2')
            ->where('day_of_week', $startDayName)
            ->delete();

        $ptCreate = $this->asToken($this->tourist1Token)->postJson('/api/private-trips', [
            'tourist_id' => 'T-1',
            'preferred_start_date' => $start,
            'duration_days' => 1,
            'number_of_companions' => 2,
            'departure_city' => 'طرابلس',
            'place_ids' => ['PL-1'],
        ]);
        $ptCreate->assertStatus(201);
        $ptId = $ptCreate->json('data.private_trip_id');

        // guide-options excludes both G-1 (on daily trip) and G-2 (missing working day)
        $opts = $this->asToken($this->adminToken)->getJson("/api/private-trips/{$ptId}/guide-options");
        $opts->assertStatus(200);
        $byLic = collect($opts->json('data'))->keyBy('license_number');
        $this->assertFalse($byLic['G-1']['available']);
        $this->assertFalse($byLic['G-2']['available']);

        // Strict review rejects G-2 when trip day is outside working days (422)
        $this->asToken($this->adminToken)->postJson("/api/private-trips/{$ptId}/review", [
            'status_order' => 'بانتظار تأكيد السائح',
            'guide_license_number' => 'G-2',
            'vehicle_plate' => 'PLT-100',
            'quoted_price' => 500,
        ])->assertStatus(422);

        // Restore G-2's working day -> guide-options now marks G-2 available
        DB::table('guide_working_days')->insert(['license_number' => 'G-2', 'day_of_week' => $startDayName]);
        $opts2 = $this->asToken($this->adminToken)->getJson("/api/private-trips/{$ptId}/guide-options");
        $opts2->assertStatus(200);
        $byLic2 = collect($opts2->json('data'))->keyBy('license_number');
        $this->assertTrue($byLic2['G-2']['available']);

        // Suspending G-1 returns 409 with structured blocking_trips linking to DT-BLOCK
        $suspend = $this->asToken($this->adminToken)->postJson('/api/guides/G-1/verify', [
            'verification_status' => 'موقوف',
        ]);
        $suspend->assertStatus(409)
            ->assertJsonPath('blocking_trips.0.id', 'DT-BLOCK')
            ->assertJsonPath('blocking_trips.0.kind', 'daily');

        // Reassign DT-BLOCK to G-2 -> suspending G-1 now succeeds (200)
        DB::table('daily_trips')->where('daily_trip_id', 'DT-BLOCK')->update(['guide_license_number' => 'G-2']);
        $this->asToken($this->adminToken)->postJson('/api/guides/G-1/verify', [
            'verification_status' => 'موقوف',
        ])->assertStatus(200);
    }

    public function test_notifications_storage_admin_to_user_delivery_and_conversation_dedupe(): void
    {
        // Admin sends a notification directly to Tourist T-1 -> stored in DB and delivered to T-1
        $send = $this->asToken($this->adminToken)->postJson('/api/notifications', [
            'type' => 'system',
            'title' => 'إشعار إداري مهم',
            'body' => 'يرجى مراجعة تفاصيل رحلتك القادمة',
            'recipient_role' => 'tourist',
            'recipient_id' => 'T-1',
            'link' => '/dashboard/tourist',
        ]);
        $send->assertStatus(201);

        // Sending identical notification immediately is deduplicated (200, still 1 row)
        $dup = $this->asToken($this->adminToken)->postJson('/api/notifications', [
            'type' => 'system',
            'title' => 'إشعار إداري مهم',
            'body' => 'يرجى مراجعة تفاصيل رحلتك القادمة',
            'recipient_role' => 'tourist',
            'recipient_id' => 'T-1',
            'link' => '/dashboard/tourist',
        ]);
        $dup->assertStatus(200);

        $t1List = $this->asToken($this->tourist1Token)->getJson('/api/notifications');
        $t1List->assertStatus(200);
        $this->assertEquals(1, collect($t1List->json('data'))->where('title', 'إشعار إداري مهم')->count());

        // Non-admin cannot forge notifications to another tourist (403)
        $this->asToken($this->tourist2Token)->postJson('/api/notifications', [
            'type' => 'system',
            'title' => 'مزور',
            'body' => 'محاولة',
            'recipient_role' => 'tourist',
            'recipient_id' => 'T-1',
        ])->assertStatus(403);

        // Support chat conversation reuses single notification row per direction even after being read
        $this->asToken($this->tourist1Token)->postJson('/api/support/messages', [
            'body' => 'الرسالة الأولى',
        ])->assertStatus(201);
        $this->asToken($this->adminToken)->postJson('/api/notifications/read', ['all' => true])->assertStatus(200);

        $this->asToken($this->tourist1Token)->postJson('/api/support/messages', [
            'body' => 'الرسالة الثانية بعد القراءة',
        ])->assertStatus(201);

        $adminChatNotifs = DB::table('notifications')
            ->where('recipient_role', 'admin')
            ->where('type', 'chat')
            ->get();
        $this->assertCount(1, $adminChatNotifs);
        $this->assertStringContainsString('الرسالة الثانية بعد القراءة', $adminChatNotifs[0]->body);
        $this->assertEquals(0, (int) $adminChatNotifs[0]->is_read);

        // Admin reply creates 1 notification for T-1, and a second reply after reading reuses that same row
        $this->asToken($this->adminToken)->postJson('/api/support/sessions/tourist-T-1/reply', [
            'body' => 'الرد الأول من الإدارة',
        ])->assertStatus(201);
        $this->asToken($this->tourist1Token)->postJson('/api/notifications/read', ['all' => true])->assertStatus(200);
        $this->asToken($this->adminToken)->postJson('/api/support/sessions/tourist-T-1/reply', [
            'body' => 'الرد الثاني من الإدارة',
        ])->assertStatus(201);

        $t1ChatNotifs = DB::table('notifications')
            ->where('recipient_role', 'tourist')
            ->where('tourist_id', 'T-1')
            ->where('type', 'chat')
            ->get();
        $this->assertCount(1, $t1ChatNotifs);
        $this->assertStringContainsString('الرد الثاني من الإدارة', $t1ChatNotifs[0]->body);
        $this->assertEquals(0, (int) $t1ChatNotifs[0]->is_read);
    }

    public function test_daily_and_weekly_trips_take_only_a_guide_expert_in_all_their_landmarks(): void
    {
        DB::table('places_tourist')->insert([
            'place_id' => 'PL-2', 'description' => 'مدينة لبدة الأثرية', 'city' => 'لبدة', 'longitude' => 14.29, 'latitude' => 32.63,
            'category' => 'تاريخي', 'region' => 'الشمال',
        ]);

        // Daily trip with a landmark outside G-1's expertise: refused, and the reason names the landmark
        $daily = $this->withToken($this->adminToken)->postJson('/api/trips/daily', [
            'trip_title' => 'جولة لبدة',
            'price_per_seat' => 80,
            'max_capacity' => 15,
            'guide_license_number' => 'G-1',
            'vehicle_plate' => 'PLT-100',
            'recurring_days' => ['الأحد'],
            'place_ids' => ['PL-1', 'PL-2'],
            'stations' => [['title' => 'نقطة التجمع', 'time' => '09:00 ص']],
        ]);
        $daily->assertStatus(422);
        $this->assertStringContainsString('لبدة', $daily->json('error'));
        $this->assertSame(0, DB::table('daily_trips')->where('trip_title', 'جولة لبدة')->count());

        // Weekly trip: the same rule
        $start = now('Africa/Tripoli')->addDays(20)->toDateString();
        $weekly = $this->withToken($this->adminToken)->postJson('/api/trips/weekly', [
            'trip_title' => 'أسبوع لبدة',
            'seat_per_price' => 500,
            'max_capacity' => 15,
            'guide_license_number' => 'G-1',
            'start_date' => $start,
            'end_date' => now('Africa/Tripoli')->addDays(23)->toDateString(),
            'place_ids' => ['PL-2'],
        ]);
        $weekly->assertStatus(422);
        $this->assertStringContainsString('لبدة', $weekly->json('error'));

        // Once the landmark is added to the guide's expertise, the daily trip is accepted
        DB::table('guide_places')->insert(['license_number' => 'G-1', 'place_id' => 'PL-2']);
        $this->withToken($this->adminToken)->postJson('/api/trips/daily', [
            'trip_title' => 'جولة لبدة',
            'price_per_seat' => 80,
            'max_capacity' => 15,
            'guide_license_number' => 'G-1',
            'vehicle_plate' => 'PLT-100',
            'recurring_days' => ['الأحد'],
            'place_ids' => ['PL-1', 'PL-2'],
            'stations' => [['title' => 'نقطة التجمع', 'time' => '09:00 ص']],
        ])->assertStatus(201);

        // A weekly trip dated in year 2 (a year still being typed) is refused
        $this->withToken($this->adminToken)->postJson('/api/trips/weekly', [
            'trip_title' => 'تاريخ خاطئ',
            'seat_per_price' => 500,
            'max_capacity' => 15,
            'guide_license_number' => 'G-1',
            'start_date' => '0002-01-01',
            'end_date' => '2027-01-11',
            'place_ids' => ['PL-1'],
        ])->assertStatus(422);
    }

    public function test_data_retention_policy_warns_deactivates_restores_and_anonymises_without_touching_bookings(): void
    {
        $at = fn (string $shift) => now('Africa/Tripoli')->modify($shift)->format('Y-m-d H:i:s');
        // T-2 has not signed in for 19 months and has a past booking that must survive
        DB::table('tourists')->where('tourist_id', 'T-2')->update(['last_login_at' => $at('-19 months')]);
        DB::table('tourists')->where('tourist_id', 'T-1')->update(['last_login_at' => $at('-1 day')]);
        DB::table('weekly_trips')->insert([
            'weekly_trip_id' => 'WT-OLD', 'trip_title' => 'رحلة قديمة', 'seat_per_price' => 100, 'is_active' => false,
            'max_capacity' => 10, 'available_seats' => 9, 'guide_license_number' => 'G-1',
            'start_date' => now()->subYears(2)->toDateString(), 'end_date' => now()->subYears(2)->addDays(3)->toDateString(),
        ]);
        DB::table('bookings_weekly')->insert([
            'booking_weekly_id' => 'BW-OLD', 'tourist_id' => 'T-2', 'weekly_trip_id' => 'WT-OLD', 'booking_date' => $at('-2 years'),
            'number_of_seats' => 1, 'booking_status' => 'مؤكدة', 'total_price' => 100, 'payment_status' => 'paid', 'attended' => true,
        ]);
        // Technical data: an old read notification, a fresh one, an expired reset code, a rejected guide 100 days ago
        DB::table('notifications')->insert([
            ['id' => 'n-old', 'type' => 'system', 'title' => 'قديم', 'body' => 'x', 'recipient_role' => 'admin', 'is_read' => true, 'created_at' => $at('-7 months')],
            ['id' => 'n-new', 'type' => 'system', 'title' => 'جديد', 'body' => 'x', 'recipient_role' => 'admin', 'is_read' => true, 'created_at' => $at('-1 day')],
        ]);
        DB::table('password_reset_codes')->insert(['role' => 'tourist', 'email' => 'x@y.z', 'code_hash' => 'h', 'attempts' => 0,
            'expires_at' => $at('-3 hours'), 'created_at' => $at('-3 hours')]);
        DB::table('tour_guides')->where('license_number', 'G-2')->update([
            'verification_status' => 'مرفوض', 'rejected_at' => $at('-100 days'), 'digital_certificate_file' => 'data:application/pdf;base64,AAAA']);

        $retention = new \App\Support\DataRetention();

        // Dry run: counts only
        $dry = $retention->run(true);
        $this->assertSame(1, $dry['tourists_warned']);
        $this->assertSame(1, $dry['old_read_notifications']);
        $this->assertNull(DB::table('tourists')->where('tourist_id', 'T-2')->value('inactivity_warned_at'));
        $this->assertTrue(DB::table('notifications')->where('id', 'n-old')->exists());

        // Real run: T-2 warned (notification), technical data purged, the active tourist untouched
        $report = $retention->run();
        $this->assertSame(1, $report['tourists_warned']);
        $this->assertNotNull(DB::table('tourists')->where('tourist_id', 'T-2')->value('inactivity_warned_at'));
        $this->assertTrue(DB::table('notifications')->where('tourist_id', 'T-2')->where('title', 'like', '%سيُعطَّل%')->exists());
        $this->assertFalse(DB::table('notifications')->where('id', 'n-old')->exists());
        $this->assertTrue(DB::table('notifications')->where('id', 'n-new')->exists());
        $this->assertSame(0, DB::table('password_reset_codes')->count());
        $this->assertNull(DB::table('tour_guides')->where('license_number', 'G-2')->value('digital_certificate_file'));
        $this->assertNull(DB::table('tourists')->where('tourist_id', 'T-1')->value('inactivity_warned_at'));

        // 31 days after the warning: deactivated; signing in brings the account back
        DB::table('tourists')->where('tourist_id', 'T-2')->update(['inactivity_warned_at' => $at('-31 days')]);
        $this->assertSame(1, $retention->run()['tourists_deactivated']);
        $this->assertSame('معطّل', DB::table('tourists')->where('tourist_id', 'T-2')->value('account_status'));
        $this->postJson('/api/auth/login', ['role' => 'tourist', 'login' => 'omar@delni.ly', 'password' => 'Pass1234!'])->assertStatus(200);
        $this->assertSame('نشط', DB::table('tourists')->where('tourist_id', 'T-2')->value('account_status'));

        // Deactivated for 7 months: anonymised, the booking kept
        DB::table('tourists')->where('tourist_id', 'T-2')->update(['account_status' => 'معطّل', 'deactivated_at' => $at('-7 months')]);
        $this->assertSame(1, $retention->run()['tourists_anonymised']);
        $row = DB::table('tourists')->where('tourist_id', 'T-2')->first();
        $this->assertSame('مستخدم محذوف', $row->full_name);
        $this->assertSame('محذوف', $row->account_status);
        $this->assertStringEndsWith('@deleted.invalid', $row->email);
        $this->assertLessThanOrEqual(20, strlen($row->phone_number));
        $this->assertTrue(DB::table('bookings_weekly')->where('booking_weekly_id', 'BW-OLD')->where('tourist_id', 'T-2')->exists());
        $this->postJson('/api/auth/login', ['role' => 'tourist', 'login' => 'omar@delni.ly', 'password' => 'Pass1234!'])->assertStatus(401);
    }

    public function test_tourist_deletes_own_account_unless_a_booking_is_still_to_come(): void
    {
        // Wrong password
        $this->asToken($this->tourist1Token)->postJson('/api/auth/delete-account', ['password' => 'wrong'])->assertStatus(422);

        // A weekly trip still to come blocks the deletion
        DB::table('weekly_trips')->insert([
            'weekly_trip_id' => 'WT-NEXT', 'trip_title' => 'رحلة قادمة', 'seat_per_price' => 100, 'is_active' => true,
            'max_capacity' => 10, 'available_seats' => 9, 'guide_license_number' => 'G-1',
            'start_date' => now()->addDays(20)->toDateString(), 'end_date' => now()->addDays(23)->toDateString(),
        ]);
        DB::table('bookings_weekly')->insert([
            'booking_weekly_id' => 'BW-NEXT', 'tourist_id' => 'T-1', 'weekly_trip_id' => 'WT-NEXT', 'booking_date' => now(),
            'number_of_seats' => 1, 'booking_status' => 'مؤكدة', 'total_price' => 100, 'payment_status' => 'unpaid', 'attended' => false,
        ]);
        $this->asToken($this->tourist1Token)->postJson('/api/auth/delete-account', ['password' => 'Pass1234!'])->assertStatus(409);

        // Once that booking is cancelled the account is deleted: personal data gone, booking kept, token no longer works
        DB::table('bookings_weekly')->where('booking_weekly_id', 'BW-NEXT')->update(['booking_status' => 'ملغاة من السائح']);
        $this->asToken($this->tourist1Token)->postJson('/api/auth/delete-account', ['password' => 'Pass1234!'])->assertStatus(200);
        $this->assertSame('مستخدم محذوف', DB::table('tourists')->where('tourist_id', 'T-1')->value('full_name'));
        $this->assertTrue(DB::table('bookings_weekly')->where('booking_weekly_id', 'BW-NEXT')->exists());
        $this->asToken($this->tourist1Token)->getJson('/api/auth/me')->assertStatus(401);
    }
}
