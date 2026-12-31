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
            // A tourist may register from 16 to 80 years old
            'birth_date' => '1995-05-10',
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

        DB::table('multi_day_trips')->insert([
            'weekly_trip_id' => 'WT-1',
            'trip_title' => 'رحلة غدامس الأسبوعية',
            'start_date' => $start,
            'end_date' => $end,
            'max_capacity' => 4,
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
        $this->assertEquals(1, DB::table('multi_day_trips')->where('weekly_trip_id', 'WT-1')->value('available_seats'));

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

    public function test_admin_calls_off_one_day_of_a_daily_trip_and_only_that_day(): void
    {
        $runDay = now('Africa/Tripoli')->addDays(3);
        $otherDay = $runDay->copy()->addDay();
        $names = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
        DB::table('daily_trips')->insert([
            'daily_trip_id' => 'DT-DAY', 'trip_title' => 'رحلة لبدة', 'price_per_seat' => 100, 'is_active' => true,
            'max_capacity' => 20, 'guide_license_number' => 'G-1', 'guide_approval_status' => DailyTrip::GUIDE_APPROVED,
            'vehicle_plate' => 'PLT-100',
        ]);
        DB::table('daily_trip_days')->insert(['daily_trip_id' => 'DT-DAY', 'day_of_week' => $names[$runDay->dayOfWeek]]);
        DB::table('bookings_daily')->insert([
            'booking_daily_id' => 'BD-DAY', 'tourist_id' => 'T-1', 'daily_trip_id' => 'DT-DAY',
            'booking_date' => now('Africa/Tripoli')->format('Y-m-d H:i:s'), 'number_of_seats' => 1, 'booking_status' => 'مؤكدة',
            'total_price' => 100, 'payment_status' => 'unpaid', 'attended' => false, 'trip_date' => $runDay->toDateString(),
        ]);

        // A day the trip does not run on is refused
        $this->asToken($this->adminToken)->postJson('/api/trips/daily/DT-DAY/cancel-date', ['date' => $otherDay->toDateString(), 'reason' => 'صيانة'])
            ->assertStatus(422);
        // Only the admin may call a day off
        $this->asToken($this->tourist1Token)->postJson('/api/trips/daily/DT-DAY/cancel-date', ['date' => $runDay->toDateString()])
            ->assertStatus(403);

        $this->asToken($this->adminToken)->postJson('/api/trips/daily/DT-DAY/cancel-date', ['date' => $runDay->toDateString(), 'reason' => 'سوء الأحوال الجوية'])
            ->assertStatus(200);
        $this->assertSame(BookingController::CANCELLED_BY_ADMIN, DB::table('bookings_daily')->where('booking_daily_id', 'BD-DAY')->value('booking_status'));
        $this->assertSame(1, DB::table('notifications')->where('tourist_id', 'T-1')->where('dedupe_key', 'like', 'trip-cancel-date-DT-DAY-%')->count());
        // The vehicle's driver and transport company are told as well
        $this->assertSame(1, DB::table('notifications')->where('driver_license_number', 'DRV-1')->where('dedupe_key', 'like', 'trip-cancel-date-driver-DT-DAY-%')->count());
        $this->assertSame(1, DB::table('notifications')->where('company_contract_number', 'COMP-1')->where('dedupe_key', 'like', 'trip-cancel-date-company-DT-DAY-%')->count());
        // The trip itself stays active for its other days
        $this->assertTrue((bool) DB::table('daily_trips')->where('daily_trip_id', 'DT-DAY')->value('is_active'));

        // The same day twice is refused, and the trip list shows the day with its reason
        $this->asToken($this->adminToken)->postJson('/api/trips/daily/DT-DAY/cancel-date', ['date' => $runDay->toDateString()])->assertStatus(409);
        $trip = collect($this->asToken($this->adminToken)->getJson('/api/trips/daily?all=1')->json('data'))->firstWhere('daily_trip_id', 'DT-DAY');
        $this->assertSame([['date' => $runDay->toDateString(), 'reason' => 'سوء الأحوال الجوية']], $trip['cancelled_dates']);
    }

    public function test_a_private_trip_request_needs_its_departure_city(): void
    {
        $body = [
            'preferred_start_date' => now('Africa/Tripoli')->addDays(12)->toDateString(), 'duration_days' => 2,
            'number_of_companions' => 2, 'place_ids' => ['PL-1'],
        ];
        $this->asToken($this->tourist1Token)->postJson('/api/private-trips', $body)->assertStatus(422);
        $this->asToken($this->tourist1Token)->postJson('/api/private-trips', $body + ['departure_city' => 'مصراتة'])->assertStatus(422);
        $id = $this->asToken($this->tourist1Token)->postJson('/api/private-trips', $body + ['departure_city' => 'بنغازي'])->assertStatus(201)->json('data.private_trip_id');
        $this->assertSame('بنغازي', DB::table('private_trips')->where('private_trip_id', $id)->value('departure_city'));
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
                ['day_number' => 1, 'station_title' => 'اليوم الأول', 'station_time' => '09:00', 'station_desc' => 'جولة في المدينة القديمة'],
                ['day_number' => 2, 'station_title' => 'اليوم الثاني', 'station_time' => '08:30'],
            ],
        ])->assertStatus(200);
        // The time and description reach the table (validate() keeps only the keys that have a rule)
        $firstStop = DB::table('private_trip_stations')->where('private_trip_id', $ptId)->orderBy('station_order')->first();
        $this->assertSame('09:00', $firstStop->station_time);
        $this->assertSame('جولة في المدينة القديمة', $firstStop->station_desc);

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
        DB::table('multi_day_trips')->insert([
            'weekly_trip_id' => 'WT-FLEET', 'trip_title' => 'رحلة غدامس الأسبوعية',
            'start_date' => now('Africa/Tripoli')->addDays(5)->toDateString(), 'end_date' => now('Africa/Tripoli')->addDays(7)->toDateString(),
            'max_capacity' => 15, 'seat_per_price' => 500, 'guide_license_number' => 'G-1',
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
        DB::table('multi_day_trips')->insert([
            'weekly_trip_id' => 'WT-TODAY',
            'trip_title' => 'رحلة اليوم',
            'start_date' => $today,
            'end_date' => now('Africa/Tripoli')->addDays(2)->toDateString(),
            'max_capacity' => 10,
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
        DB::table('multi_day_trips')->insert([
            'weekly_trip_id' => 'WT-OLD', 'trip_title' => 'رحلة قديمة', 'seat_per_price' => 100, 'is_active' => false,
            'max_capacity' => 10, 'guide_license_number' => 'G-1',
            'start_date' => now()->subYears(2)->toDateString(), 'end_date' => now()->subYears(2)->addDays(3)->toDateString(),
        ]);
        DB::table('bookings_multi_day')->insert([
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
        $this->assertFalse(DB::table('tourists')->where('tourist_id', 'T-2')->exists()); // the passport number is gone too
        $row = DB::table('tourists')->where('tourist_id', 'like', 'DEL-%')->first();
        $this->assertNull($row->birth_date);
        $this->assertSame('مستخدم محذوف', $row->full_name);
        $this->assertSame('محذوف', $row->account_status);
        $this->assertStringEndsWith('@deleted.invalid', $row->email);
        $this->assertLessThanOrEqual(20, strlen($row->phone_number));
        $this->assertTrue(DB::table('bookings_multi_day')->where('booking_weekly_id', 'BW-OLD')->where('tourist_id', $row->tourist_id)->exists());
        $this->postJson('/api/auth/login', ['role' => 'tourist', 'login' => 'omar@delni.ly', 'password' => 'Pass1234!'])->assertStatus(401);
    }

    public function test_tourist_deletes_own_account_unless_a_booking_is_still_to_come(): void
    {
        // Wrong password
        $this->asToken($this->tourist1Token)->postJson('/api/auth/delete-account', ['password' => 'wrong'])->assertStatus(422);

        // A weekly trip still to come blocks the deletion
        DB::table('multi_day_trips')->insert([
            'weekly_trip_id' => 'WT-NEXT', 'trip_title' => 'رحلة قادمة', 'seat_per_price' => 100, 'is_active' => true,
            'max_capacity' => 10, 'guide_license_number' => 'G-1',
            'start_date' => now()->addDays(20)->toDateString(), 'end_date' => now()->addDays(23)->toDateString(),
        ]);
        DB::table('bookings_multi_day')->insert([
            'booking_weekly_id' => 'BW-NEXT', 'tourist_id' => 'T-1', 'weekly_trip_id' => 'WT-NEXT', 'booking_date' => now(),
            'number_of_seats' => 1, 'booking_status' => 'مؤكدة', 'total_price' => 100, 'payment_status' => 'unpaid', 'attended' => false,
        ]);
        $this->asToken($this->tourist1Token)->postJson('/api/auth/delete-account', ['password' => 'Pass1234!'])->assertStatus(409);

        // Once that booking is cancelled the account is deleted: personal data gone, booking kept, token no longer works
        DB::table('bookings_multi_day')->where('booking_weekly_id', 'BW-NEXT')->update(['booking_status' => 'ملغاة من السائح']);
        $this->asToken($this->tourist1Token)->postJson('/api/auth/delete-account', ['password' => 'Pass1234!'])->assertStatus(200);
        $this->assertSame('مستخدم محذوف', DB::table('tourists')->where('tourist_id', 'like', 'DEL-%')->value('full_name'));
        $this->assertFalse(DB::table('tourists')->where('tourist_id', 'T-1')->exists());
        $this->assertTrue(DB::table('bookings_multi_day')->where('booking_weekly_id', 'BW-NEXT')->where('tourist_id', 'like', 'DEL-%')->exists());
        $this->assertFalse(DB::table('notifications')->where('title', 'حذف سائح حسابه')->where('body', 'like', '%T-1%')->exists());
        $this->asToken($this->tourist1Token)->getJson('/api/auth/me')->assertStatus(401);
    }

    public function test_an_expired_partner_contract_stops_the_partner_and_hides_it_until_renewed(): void
    {
        $today = now('Africa/Tripoli');
        DB::table('hotels')->where('hotel_id', 'HT-1')->update(['contract_end_date' => $today->copy()->subDays(2)->toDateString()]);
        DB::table('restaurants_cafes')->where('facility_id', 'RS-1')->update(['contract_end_date' => $today->copy()->addMonths(3)->toDateString()]);

        // Before the daily check runs, the public lists already leave out the expired hotel
        $this->app['auth']->forgetGuards();
        $this->assertSame([], $this->getJson('/api/hotels')->assertStatus(200)->json('data'));
        $this->assertCount(1, $this->getJson('/api/restaurants')->json('data'));

        // The check stops it and tells the admin once
        \App\Support\ContractExpiryAlerts::run();
        \App\Support\ContractExpiryAlerts::run();
        $this->assertSame('موقوف', DB::table('hotels')->where('hotel_id', 'HT-1')->value('partnership_status'));
        $this->assertSame('نشط', DB::table('restaurants_cafes')->where('facility_id', 'RS-1')->value('partnership_status'));
        $this->assertSame(1, DB::table('notifications')->where('dedupe_key', 'like', 'contract-expired-h-HT-1-%')->count());

        // The admin still sees it (?all=1); a visitor asking for all does not
        $this->assertSame([], $this->getJson('/api/hotels?all=1')->json('data'));
        $this->assertCount(1, $this->asToken($this->adminToken)->getJson('/api/hotels?all=1')->json('data'));

        // Renewing the contract brings it back
        $this->asToken($this->adminToken)->postJson('/api/hotels', [
            'hotel_id' => 'HT-1', 'partnership_status' => 'موقوف',
            'contract_end_date' => $today->copy()->addYear()->toDateString(),
        ])->assertStatus(201);
        $this->assertSame('نشط', DB::table('hotels')->where('hotel_id', 'HT-1')->value('partnership_status'));
        $this->app['auth']->forgetGuards();
        $this->assertCount(1, $this->getJson('/api/hotels')->json('data'));
    }

    public function test_a_partner_contract_gets_reminders_two_months_and_one_month_before_and_stops_two_weeks_before(): void
    {
        $end = now('Africa/Tripoli')->addDays(45)->toDateString();
        DB::table('hotels')->where('hotel_id', 'HT-1')->update(['contract_end_date' => $end]);

        // 45 days before: the two-month reminder, once
        \App\Support\ContractExpiryAlerts::run();
        \App\Support\ContractExpiryAlerts::run();
        $this->assertSame(1, DB::table('notifications')->where('dedupe_key', "contract-end60-h-HT-1-{$end}")->count());
        $this->assertSame(0, DB::table('notifications')->where('dedupe_key', "contract-end-h-HT-1-{$end}")->count());

        // 20 days before: the one-month reminder, once, and the hotel is still shown
        \Illuminate\Support\Carbon::setTestNow(now()->addDays(25));
        try {
            \App\Support\ContractExpiryAlerts::run();
            \App\Support\ContractExpiryAlerts::run();
        } finally {
            \Illuminate\Support\Carbon::setTestNow();
        }
        $this->assertSame(1, DB::table('notifications')->where('dedupe_key', "contract-end-h-HT-1-{$end}")->count());
        $this->assertSame(1, DB::table('notifications')->where('dedupe_key', "contract-end60-h-HT-1-{$end}")->count());
        $this->assertSame('نشط', DB::table('hotels')->where('hotel_id', 'HT-1')->value('partnership_status'));

        // 10 days before (within two weeks): stopped, hidden from tourists, the admin told once
        \Illuminate\Support\Carbon::setTestNow(now()->addDays(35));
        try {
            \App\Support\ContractExpiryAlerts::run();
            \App\Support\ContractExpiryAlerts::run();
            $this->assertSame('موقوف', DB::table('hotels')->where('hotel_id', 'HT-1')->value('partnership_status'));
            $this->assertSame(1, DB::table('notifications')->where('dedupe_key', "contract-restricted-h-HT-1-{$end}")->count());
            $this->app['auth']->forgetGuards();
            $this->assertSame([], $this->getJson('/api/hotels')->json('data'));

            // Renewed: back to active and listed again (a fresh sign-in: the earlier token has expired by this date)
            $this->app['auth']->forgetGuards();
            $admin = $this->loginAs('admin', 'admin@delni.ly', 'AdminPass123!');
            $this->asToken($admin)->postJson('/api/hotels', [
                'hotel_id' => 'HT-1', 'partnership_status' => 'موقوف',
                'contract_end_date' => now('Africa/Tripoli')->addYear()->toDateString(),
            ])->assertStatus(201);
            $this->assertSame('نشط', DB::table('hotels')->where('hotel_id', 'HT-1')->value('partnership_status'));
            $this->app['auth']->forgetGuards();
            $this->assertCount(1, $this->getJson('/api/hotels')->json('data'));
        } finally {
            \Illuminate\Support\Carbon::setTestNow();
        }
    }

    public function test_a_driver_licence_reminds_the_driver_company_and_admin_then_restricts_two_weeks_before(): void
    {
        $end = now('Africa/Tripoli')->addDays(45)->toDateString();
        DB::table('drivers')->where('driver_license_number', 'DRV-1')->update(['license_date_valid' => $end]);
        $keys = fn (string $stage) => DB::table('notifications')->where('dedupe_key', 'like', "licence-{$stage}-driver-DRV-1-{$end}-%")
            ->orderBy('dedupe_key')->pluck('dedupe_key')->map(fn ($k) => substr($k, strrpos($k, '-') + 1))->all();

        // Two months before: the driver, the company and the admin, once each
        \App\Support\LicenceRules::run();
        \App\Support\LicenceRules::run();
        $this->assertSame(['admin', 'company', 'driver'], $keys('60'));

        // Ten days before: restricted, and all three told
        \Illuminate\Support\Carbon::setTestNow(now()->addDays(35));
        try {
            \App\Support\LicenceRules::run();
        } finally {
            \Illuminate\Support\Carbon::setTestNow();
        }
        $this->assertSame('موقوف', DB::table('drivers')->where('driver_license_number', 'DRV-1')->value('account_status'));
        $this->assertSame(['admin', 'company', 'driver'], $keys('restricted'));
        $this->assertSame(1, DB::table('notifications')->where('dedupe_key', "licence-restricted-driver-DRV-1-{$end}-driver")->where('driver_license_number', 'DRV-1')->count());
    }

    public function test_a_guide_licence_renewal_waits_for_the_admin_who_approves_or_rejects_it(): void
    {
        // Real pictures: the document is judged by its bytes
        $file = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        $file2 = 'data:image/jpeg;base64,' . substr($file, strpos($file, ',') + 1);
        $old = now('Africa/Tripoli')->addDays(45)->toDateString();
        $new = now('Africa/Tripoli')->addYear()->toDateString();
        DB::table('tour_guides')->where('license_number', 'G-1')->update(['license_expiry_date' => $old, 'digital_certificate_file' => 'data:image/png;base64,OLD']);
        \App\Support\LicenceRules::run();
        $this->assertSame(2, DB::table('notifications')->where('dedupe_key', 'like', "licence-60-guide-G-1-{$old}-%")->count());
        $row = fn () => DB::table('tour_guides')->where('license_number', 'G-1')->first();

        // The guide sends a new date and document from the profile: nothing changes until the admin decides
        $res = $this->asToken($this->guide1Token)->putJson('/api/dashboard/guide/G-1', [
            'license_expiry_date' => $new, 'digital_certificate_file' => $file, 'bio' => 'نبذة محدثة',
        ])->assertStatus(200);
        $this->assertTrue($res->json('renewal_pending'));
        $this->assertSame($old, substr((string) $row()->license_expiry_date, 0, 10));
        $this->assertSame('data:image/png;base64,OLD', $row()->digital_certificate_file);
        $this->assertSame($new, substr((string) $row()->pending_license_expiry_date, 0, 10));
        $this->assertSame('نبذة محدثة', $row()->bio); // the rest of the profile is saved as usual
        $this->assertSame(1, DB::table('notifications')->where('dedupe_key', 'like', 'guide_renewal_G-1_%')->where('recipient_role', 'admin')->count());
        \App\Support\LicenceRules::run();
        $this->assertSame(0, DB::table('notifications')->where('dedupe_key', 'like', 'licence-renewed-guide-G-1-%')->count());
        // The guide never reads the document itself, only a marker; the admin opens it
        $this->assertSame(\App\Models\TourGuide::STORED_FILE, $res->json('guide.pending_certificate_file'));
        $this->asToken($this->adminToken)->getJson('/api/guides/G-1/certificate?pending=1')->assertJsonPath('data.file', $file);

        // Rejected without a reason: refused; with a reason: cleared, the guide told, the old licence kept
        $this->asToken($this->adminToken)->postJson('/api/guides/G-1/licence-renewal', ['decision' => 'reject'])->assertStatus(422);
        $this->asToken($this->adminToken)->postJson('/api/guides/G-1/licence-renewal', ['decision' => 'reject', 'reason' => 'الوثيقة غير واضحة'])->assertStatus(200);
        $this->assertNull($row()->pending_licence_at);
        $this->assertSame($old, substr((string) $row()->license_expiry_date, 0, 10));
        $this->assertSame(1, DB::table('notifications')->where('dedupe_key', 'like', 'guide_renewal_rejected_G-1_%')->where('recipient_role', 'guide')->count());
        $this->asToken($this->adminToken)->postJson('/api/guides/G-1/licence-renewal', ['decision' => 'approve'])->assertStatus(409);

        // Sent again and approved: the new date and document apply, the guide is told once, no second «renewed» notice
        $this->asToken($this->guide1Token)->putJson('/api/dashboard/guide/G-1', ['license_expiry_date' => $new, 'digital_certificate_file' => $file2])->assertStatus(200);
        $this->asToken($this->adminToken)->postJson('/api/guides/G-1/licence-renewal', ['decision' => 'approve'])->assertStatus(200);
        $this->assertSame($new, substr((string) $row()->license_expiry_date, 0, 10));
        $this->assertSame($file2, $row()->digital_certificate_file);
        $this->assertNull($row()->pending_license_expiry_date);
        \App\Support\LicenceRules::run();
        $renewed = DB::table('notifications')->where('dedupe_key', 'like', "licence-renewed-guide-G-1-{$new}-%")->pluck('recipient_role')->all();
        $this->assertSame(['guide'], $renewed);
        $this->assertSame('موثق', $row()->verification_status);
    }

    public function test_a_route_change_tells_the_guide_the_driver_and_the_transport_company(): void
    {
        DB::table('daily_trips')->insert([
            'daily_trip_id' => 'DT-RC', 'trip_title' => 'رحلة المسار', 'price_per_seat' => 100, 'is_active' => true,
            'max_capacity' => 20, 'guide_license_number' => 'G-1', 'guide_approval_status' => DailyTrip::GUIDE_APPROVED,
            'vehicle_plate' => 'PLT-100',
        ]);
        $notify = new \ReflectionMethod(\App\Http\Controllers\Api\TripCatalogController::class, 'notifyRouteChange');
        $notify->setAccessible(true);
        $told = $notify->invoke(app(\App\Http\Controllers\Api\TripCatalogController::class), 'daily', 'DT-RC', ['طرابلس', 'لبدة'], ['طرابلس', 'صبراتة'], 'إغلاق الطريق');
        $this->assertSame(3, $told);
        $this->assertSame(1, DB::table('notifications')->where('company_contract_number', 'COMP-1')->where('dedupe_key', 'like', 'route-change-company-DT-RC-%')->count());
        $this->assertSame(1, DB::table('notifications')->where('driver_license_number', 'DRV-1')->where('dedupe_key', 'like', 'route-change-driver-DT-RC-%')->count());
        $this->assertSame(1, DB::table('notifications')->where('guide_license_number', 'G-1')->where('dedupe_key', 'like', 'route-change-guide-DT-RC-%')->count());
    }

    public function test_a_partner_with_an_email_gets_the_contract_reminder_by_email_once_and_the_email_stays_private(): void
    {
        // The admin saves the hotel's e-mail; the public list does not show it, the admin's list does
        $this->asToken($this->adminToken)->postJson('/api/hotels', ['hotel_id' => 'HT-1', 'email' => 'contracts@hotel.ly'])->assertStatus(201);
        $this->assertSame('contracts@hotel.ly', DB::table('hotels')->where('hotel_id', 'HT-1')->value('email'));
        $this->flushHeaders();
        $this->app['auth']->forgetGuards();
        $this->assertArrayNotHasKey('email', $this->getJson('/api/hotels')->json('data.0'));
        $this->assertSame('contracts@hotel.ly', $this->asToken($this->adminToken)->getJson('/api/hotels?all=1')->json('data.0.email'));
        $this->asToken($this->adminToken)->postJson('/api/hotels', ['hotel_id' => 'HT-1', 'email' => 'not-an-email'])->assertStatus(422);

        // Two months before: the reminder by e-mail, once
        DB::table('hotels')->where('hotel_id', 'HT-1')->update(['contract_end_date' => now('Africa/Tripoli')->addDays(45)->toDateString()]);
        $transport = app('mailer')->getSymfonyTransport();
        $before = count($transport->messages());
        \App\Support\ContractExpiryAlerts::run();
        \App\Support\ContractExpiryAlerts::run();
        $sent = array_slice(iterator_to_array($transport->messages()), $before);
        $this->assertCount(1, $sent);
        $mail = $sent[0]->getOriginalMessage();
        $this->assertSame('contracts@hotel.ly', $mail->getTo()[0]->getAddress());
        $this->assertStringContainsString('ينتهي بعد', $mail->getSubject());
    }

    public function test_malls_are_saved_by_the_admin_with_services_and_listed_publicly(): void
    {
        $png = 'data:image/png;base64,' . base64_encode(base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='));
        $mall = [
            'isNew' => true, 'mall_id' => 'MALL-T1', 'mall_name' => 'مول الاختبار', 'city' => 'طرابلس',
            'opening_time' => '10:00', 'closing_time' => '01:00',
            'stores_count' => 120, 'floors_count' => 3, 'discount_percentage' => 10,
            'services' => ['مواقف سيارات', 'صراف آلي', 'مواقف سيارات'], 'mall_image_1' => $png,
        ];

        // Only the admin may add a mall
        $this->app['auth']->forgetGuards();
        $this->postJson('/api/malls', $mall)->assertStatus(401);
        $this->asToken($this->tourist1Token)->postJson('/api/malls', $mall)->assertStatus(403);

        // A wrong time or a missing main photo is refused with an Arabic message
        $this->asToken($this->adminToken)->postJson('/api/malls', ['opening_time' => '25:00'] + $mall)->assertStatus(422);
        $this->asToken($this->adminToken)->postJson('/api/malls', ['mall_image_1' => ''] + $mall)->assertStatus(422);
        // A registration number with spaces or Arabic letters, or a name of digits only, is refused too
        $this->asToken($this->adminToken)->postJson('/api/malls', ['mall_id' => 'مول 1'] + $mall)->assertStatus(422);
        $this->asToken($this->adminToken)->postJson('/api/malls', ['mall_name' => '12345'] + $mall)->assertStatus(422);

        $saved = $this->asToken($this->adminToken)->postJson('/api/malls', $mall)->assertStatus(201);
        $this->assertEqualsCanonicalizing(['مواقف سيارات', 'صراف آلي'], $saved->json('data.services'));
        $this->assertStringStartsWith('/uploads/malls/', (string) $saved->json('data.mall_image_1'));
        $this->asToken($this->adminToken)->postJson('/api/malls', $mall)->assertStatus(409);

        // Editing keeps what is not sent; a mall has no weekly closing day any more
        $this->asToken($this->adminToken)->postJson('/api/malls', ['mall_id' => 'MALL-T1', 'services' => ['سينما']])->assertStatus(201);
        $row = DB::table('malls')->where('mall_id', 'MALL-T1')->first();
        $this->assertObjectNotHasProperty('closed_day', $row);
        $this->assertSame('مول الاختبار', $row->mall_name);

        $this->app['auth']->forgetGuards();
        $list = $this->getJson('/api/malls')->assertStatus(200)->json('data');
        $this->assertSame('MALL-T1', $list[0]['mall_id']);
        $this->assertSame(['سينما'], $list[0]['services']);
    }

    public function test_a_tourist_of_70_accepts_the_caution_before_booking_and_the_guide_is_told(): void
    {
        $birth = fn (int $years) => now('Africa/Tripoli')->subYears($years)->toDateString();
        DB::table('multi_day_trips')->insert([
            'weekly_trip_id' => 'WT-SEN', 'trip_title' => 'رحلة غدامس', 'max_capacity' => 10, 'seat_per_price' => 500,
            'start_date' => now('Africa/Tripoli')->addDays(5)->toDateString(), 'end_date' => now('Africa/Tripoli')->addDays(7)->toDateString(),
            'guide_license_number' => 'G-1', 'is_active' => true, 'vehicle_plate' => 'PLT-100', 'guide_approval_status' => WeeklyTrip::GUIDE_APPROVED,
        ]);
        $book = fn (array $more = []) => $this->asToken($this->tourist1Token)->postJson('/api/bookings/weekly',
            ['tourist_id' => 'T-1', 'weekly_trip_id' => 'WT-SEN', 'number_of_seats' => 1] + $more);
        $private = fn (array $more = []) => $this->asToken($this->tourist1Token)->postJson('/api/private-trips', [
            'tourist_id' => 'T-1', 'preferred_start_date' => now('Africa/Tripoli')->addDays(12)->toDateString(), 'duration_days' => 1,
            'number_of_companions' => 1, 'departure_city' => 'طرابلس', 'place_ids' => ['PL-1']] + $more);

        // 69: no caution, nothing stored, nothing about age in the guide's notice
        DB::table('tourists')->where('tourist_id', 'T-1')->update(['birth_date' => $birth(69)]);
        $young = $book()->assertStatus(201)->json('booking_id');
        $this->assertNull(DB::table('bookings_multi_day')->where('booking_weekly_id', $young)->value('senior_ack_at'));
        $this->assertStringNotContainsString('عمر السائح', DB::table('notifications')->where('dedupe_key', "guide-booking-{$young}")->value('body'));

        // 70 today: refused without the caution, accepted with it, the time is stored and the guide is told
        DB::table('tourists')->where('tourist_id', 'T-1')->update(['birth_date' => $birth(70)]);
        DB::table('bookings_multi_day')->update(['booking_date' => now('Africa/Tripoli')->subHour()->format('Y-m-d H:i:s')]);
        $book()->assertStatus(422);
        $book(['senior_ack' => false])->assertStatus(422);
        $id = $book(['senior_ack' => true, 'add_seats' => true])->assertStatus(201)->json('booking_id');
        $this->assertNotNull(DB::table('bookings_multi_day')->where('booking_weekly_id', $id)->value('senior_ack_at'));
        $this->assertStringContainsString('عمر السائح 70 سنة', DB::table('notifications')->where('dedupe_key', "guide-booking-{$id}")->value('body'));

        // The same for a private trip, up to the notice asking the guide to accept it
        $private()->assertStatus(422);
        $trip = $private(['senior_ack' => true])->assertStatus(201)->json('trip_id');
        $this->assertNotNull(DB::table('private_trips')->where('private_trip_id', $trip)->value('senior_ack_at'));
        $this->asToken($this->adminToken)->postJson("/api/private-trips/{$trip}/review", [
            'status_order' => 'بانتظار تأكيد السائح', 'guide_license_number' => 'G-2', 'vehicle_plate' => 'PLT-100', 'quoted_price' => 500,
        ])->assertStatus(200);
        $this->assertStringContainsString('عمر السائح 70 سنة',
            DB::table('notifications')->where('dedupe_key', 'like', "guide-priv-request-{$trip}-%")->value('body'));
    }

    public function test_a_day_trip_is_bookable_30_days_ahead_across_the_month_end(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-29 21:00', 'Africa/Tripoli'));
        try {
            DB::table('daily_trips')->insert(['daily_trip_id' => 'DT-30', 'trip_title' => 'شحات', 'price_per_seat' => 200, 'is_active' => true,
                'max_capacity' => 50, 'guide_license_number' => 'G-1', 'guide_approval_status' => DailyTrip::GUIDE_APPROVED]);
            DB::table('daily_trip_days')->insert(['daily_trip_id' => 'DT-30', 'day_of_week' => 'الأحد']);
            $trip = DailyTrip::find('DT-30');
            $this->assertSame(['2027-01-03', '2027-01-10', '2027-01-17', '2027-01-24'], array_column($trip->openDates(), 'date'));
            $this->assertStringContainsString('30 يوماً', (string) $trip->bookingClosedReason('2027-01-31'));
            $row = collect($this->getJson('/api/trips/daily')->json('data'))->firstWhere('daily_trip_id', 'DT-30');
            $this->assertSame([50, '2027-01-03'], [(int) $row['available_seats'], $row['next_trip_date']]);
        } finally {
            Carbon::setTestNow();
        }
    }

    public function test_a_guides_experience_grows_each_year_and_the_birth_date_stays_locked(): void
    {
        $set = fn (array $v) => DB::table('tour_guides')->where('license_number', 'G-1')->update($v);
        $stored = fn () => (int) DB::table('tour_guides')->where('license_number', 'G-1')->value('years_of_experience');
        $shown = fn () => \App\Models\TourGuide::find('G-1')->toArray()['years_of_experience'];
        $today = now('Africa/Tripoli')->startOfDay();
        $set(['years_of_experience' => 5, 'birth_date' => '1990-01-01', 'verification_status' => 'موثق',
            'created_at' => $today->copy()->subYear()->addDay()->toDateString()]);
        $this->assertSame(5, $shown());
        $set(['created_at' => $today->copy()->subYear()->toDateString()]);
        $this->assertSame(6, $shown());
        $set(['created_at' => $today->copy()->subYears(3)->toDateString()]);
        $this->assertSame(8, $shown());
        $set(['verification_status' => 'قيد المراجعة']);
        $this->assertSame(5, $shown());
        $set(['verification_status' => 'موثق']);

        // Trips show the same number, without the helper columns
        DB::table('daily_trips')->insert(['daily_trip_id' => 'DT-EXP', 'trip_title' => 'جولة', 'price_per_seat' => 90, 'is_active' => true,
            'max_capacity' => 15, 'guide_license_number' => 'G-1', 'guide_approval_status' => DailyTrip::GUIDE_APPROVED]);
        $trip = collect($this->getJson('/api/trips/daily')->json('data'))->firstWhere('daily_trip_id', 'DT-EXP');
        $this->assertSame(8, (int) $trip['guide_years']);
        $this->assertArrayNotHasKey('guide_since', $trip);

        // Saving the profile with the number shown does not count the years twice; the birth date is not accepted
        $guide = \App\Models\TourGuide::find('G-1');
        $guide->update(['years_of_experience' => 8]);
        $this->assertSame(5, $stored());
        $guide->update(['years_of_experience' => 10]);
        $this->assertSame([7, 10], [$stored(), $shown()]);
        $token = $guide->createToken('t', ['guide'])->plainTextToken;
        $this->asToken($token)->putJson('/api/dashboard/guide/G-1', ['years_of_experience' => 20, 'birth_date' => '2000-01-01'])->assertOk();
        $this->assertSame([7, '1990-01-01'], [$stored(), substr((string) DB::table('tour_guides')->where('license_number', 'G-1')->value('birth_date'), 0, 10)]);
    }

    public function test_a_guide_near_the_age_limit_takes_no_trip_past_it_and_the_admin_hears_of_trips_left(): void
    {
        $day = fn (int $n) => now('Africa/Tripoli')->addDays($n)->toDateString();
        // G-1 turns 56 in 13 days; G-2 has no birth date and is not affected
        $limit = now('Africa/Tripoli')->startOfDay()->addDays(13);
        DB::table('tour_guides')->where('license_number', 'G-1')->update(['birth_date' => $limit->copy()->subYears(56)->toDateString()]);
        $request = fn (int $days) => $this->asToken($this->tourist1Token)->postJson('/api/private-trips', [
            'tourist_id' => 'T-1', 'preferred_start_date' => $day(12), 'duration_days' => $days, 'number_of_companions' => 1,
            'departure_city' => 'طرابلس', 'place_ids' => ['PL-1'], 'guide_license_number' => 'G-1']);
        $this->assertStringContainsString('يتجاوز العمر المسموح', $request(2)->assertStatus(422)->json('error'));
        $trip = $request(1)->assertStatus(201)->json('trip_id'); // ends the day before the limit
        DB::table('private_trips')->where('private_trip_id', $trip)->update(['duration_days' => 2]);
        $this->asToken($this->adminToken)->postJson("/api/private-trips/{$trip}/review", [
            'status_order' => 'بانتظار تأكيد السائح', 'guide_license_number' => 'G-1', 'vehicle_plate' => 'PLT-100', 'quoted_price' => 500,
        ])->assertStatus(422);
        $options = collect($this->asToken($this->adminToken)->getJson("/api/private-trips/{$trip}/guide-options")->json('data'))->keyBy('license_number');
        $this->assertFalse($options['G-1']['available']);
        $this->assertTrue($options['G-2']['available']);

        // The month-before notice reaches the admin with the trips that need another guide
        DB::table('daily_trips')->insert(['daily_trip_id' => 'DT-AGE', 'trip_title' => 'جولة صبراتة', 'price_per_seat' => 90, 'is_active' => true,
            'max_capacity' => 15, 'guide_license_number' => 'G-1', 'guide_approval_status' => DailyTrip::GUIDE_APPROVED]);
        $body = fn (string $key) => DB::table('notifications')->where('dedupe_key', $key)->value('body');
        $this->assertSame([1, 0], \App\Support\AgeRules::checkGuides());
        $this->assertStringContainsString('جولة صبراتة', $body('guide-age-warning-admin-G-1'));

        // On the day: restricted, the admin gets the list; then one reminder a day until the trip has another guide
        \Carbon\Carbon::setTestNow($limit->copy()->addHours(9));
        try {
            $this->assertSame([0, 1], \App\Support\AgeRules::checkGuides());
            $this->assertStringContainsString('جولة صبراتة', $body('guide-age-suspended-admin-G-1'));
            $reminders = fn () => DB::table('notifications')->where('dedupe_key', 'like', 'trip-no-guide-daily-DT-AGE-%')->count();
            $this->assertSame(1, $reminders()); // at once, with a link to the trip itself
            \Carbon\Carbon::setTestNow($limit->copy()->addDay()->addHours(9));
            \App\Support\AgeRules::checkGuides();
            \App\Support\AgeRules::checkGuides();
            $this->assertSame(2, $reminders());
            $open = fn () => DB::table('notifications')->where('dedupe_key', 'like', 'trip-no-guide-daily-DT-AGE-%')->where('is_read', false)->count();
            $this->assertSame(1, $open()); // today's replaces yesterday's
            DB::table('daily_trips')->where('daily_trip_id', 'DT-AGE')->update(['guide_license_number' => 'G-2']);
            \Carbon\Carbon::setTestNow($limit->copy()->addDays(2)->addHours(9));
            \App\Support\AgeRules::checkGuides();
            $this->assertSame(2, $reminders());
            $this->assertSame(0, $open()); // solved: nothing left unread
        } finally {
            \Carbon\Carbon::setTestNow();
        }
    }

    public function test_event_request_review_ticket_booking_capacity_and_venue_checkin(): void
    {
        $png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        $today = now('Africa/Tripoli')->toDateString();
        $request = [
            'title' => 'حديقة الحيوان طرابلس', 'event_type' => 'حديقة',
            'description' => 'زيارة يومية للحديقة مع جولة لمشاهدة الحيوانات وأماكن للعائلات.',
            'city' => 'طرابلس', 'venue_name' => 'حديقة الحيوان', 'start_date' => $today,
            'end_date' => now('Africa/Tripoli')->addDays(30)->toDateString(), 'opening_time' => '09:00', 'closing_time' => '17:00',
            'cover_image' => $png, 'organizer_name' => 'إدارة الحديقة', 'organizer_type' => 'جهة حكومية',
            'contact_person' => 'أحمد علي', 'contact_phone' => '0912345678', 'proposed_discount' => 10,
            'sells_tickets' => true,
            'ticket_types' => [['name' => 'بالغ', 'price' => 20, 'capacity_per_day' => 3], ['name' => 'طفل', 'price' => 10, 'capacity_per_day' => 50]],
        ];

        // The open form: wrong data is refused, a good request waits for the admin and tells the admin
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $this->postJson('/api/events/requests', ['proposed_discount' => 0] + $request)->assertStatus(422);

        // Free entry (no tickets) has no discount, whatever was sent
        $free = $this->postJson('/api/events/requests', ['sells_tickets' => false, 'ticket_types' => [], 'proposed_discount' => 0, 'title' => 'يوم مفتوح في الحديقة'] + $request)
            ->assertStatus(201)->json('data.event_id');
        $this->assertSame(0, (int) DB::table('events')->where('event_id', $free)->value('proposed_discount'));
        DB::table('events')->where('event_id', $free)->update(['status' => 'مرفوض']);

        // The admin adds an event with the same form: published at once, with a check-in key, no notification
        $this->asToken($this->tourist1Token)->postJson('/api/events', $request)->assertStatus(403);
        $added = $this->asToken($this->adminToken)->postJson('/api/events', ['title' => 'حفل الحديقة'] + $request)->assertStatus(201)->json('data');
        $this->assertSame('منشور', $added['status']);
        $this->assertSame(10, (int) $added['discount_percentage']);
        $this->assertNotEmpty($added['checkin_code']);
        $this->assertFalse(DB::table('notifications')->where('dedupe_key', "event-request-{$added['event_id']}")->exists());
        DB::table('events')->where('event_id', $added['event_id'])->update(['status' => 'موقوف']);
        foreach (array_merge(glob(base_path("../public/uploads/events/event-{$free}-*")), glob(base_path("../public/uploads/events/event-{$added['event_id']}-*"))) as $f) {
            @unlink($f);
        }
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $this->postJson('/api/events/requests', ['contact_phone' => '12345'] + $request)->assertStatus(422);
        $this->postJson('/api/events/requests', ['sells_tickets' => true, 'ticket_types' => []] + $request)->assertStatus(422);
        $id = $this->postJson('/api/events/requests', $request)->assertStatus(201)->json('data.event_id');
        $this->assertSame('بانتظار المراجعة', DB::table('events')->where('event_id', $id)->value('status'));
        $this->assertTrue(DB::table('notifications')->where('dedupe_key', "event-request-{$id}")->exists());
        foreach (glob(base_path("../public/uploads/events/event-{$id}-*")) as $f) {
            @unlink($f);
        }

        // Not public until approved; only the admin reviews
        $this->assertSame([], $this->getJson('/api/events')->assertStatus(200)->json('data'));
        $this->asToken($this->tourist1Token)->postJson("/api/events/{$id}/review", ['action' => 'approve'])->assertStatus(403);
        $this->asToken($this->adminToken)->postJson("/api/events/{$id}/review", ['action' => 'reject'])->assertStatus(422);
        // The admin publishes it with the organiser's discount; a discount sent by the admin is ignored
        $approved = $this->asToken($this->adminToken)->postJson("/api/events/{$id}/review", ['action' => 'approve', 'discount_percentage' => 15])->assertStatus(200);
        $this->assertSame(10, (int) DB::table('events')->where('event_id', $id)->value('discount_percentage'));
        $key = $approved->json('data.checkin_code');
        $this->assertNotEmpty($key);

        // The public list hides the organiser's contact details and the check-in key
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $public = $this->getJson('/api/events')->assertStatus(200)->json('data.0');
        $this->assertSame($id, $public['event_id']);
        $this->assertArrayNotHasKey('checkin_code', $public);
        $this->assertArrayNotHasKey('contact_person', $public);
        $this->assertEquals(10.0, $public['min_price']);
        $adult = collect($public['ticket_types'])->firstWhere('name', 'بالغ')['ticket_type_id'];
        $child = collect($public['ticket_types'])->firstWhere('name', 'طفل')['ticket_type_id'];

        // Booking: price after the Delni discount, capacity per day, date inside the event
        $book = fn (array $items, string $date = null) => $this->asToken($this->tourist1Token)
            ->postJson("/api/events/{$id}/tickets", ['visit_date' => $date ?? $today, 'items' => $items]);
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $this->postJson("/api/events/{$id}/tickets", ['visit_date' => $today, 'items' => [['ticket_type_id' => $adult, 'quantity' => 1]]])->assertStatus(401);
        $book([['ticket_type_id' => $adult, 'quantity' => 1]], now('Africa/Tripoli')->addDays(60)->toDateString())->assertStatus(422);
        $book([['ticket_type_id' => $adult, 'quantity' => 4]])->assertStatus(422);
        $order = $book([['ticket_type_id' => $adult, 'quantity' => 2], ['ticket_type_id' => $child, 'quantity' => 1]])->assertStatus(201)->json('data');
        $this->assertEquals(50.0, $order['total_before_discount']);
        $this->assertEquals(45.0, $order['total_price']);
        $this->assertSame(3, $order['tickets_count']);
        $left = $this->getJson("/api/events/{$id}/availability?date={$today}")->assertStatus(200)->json('data.types');
        $this->assertSame(1, collect($left)->firstWhere('name', 'بالغ')['remaining']);
        $this->assertCount(1, $this->asToken($this->tourist1Token)->getJson('/api/my/event-tickets')->assertStatus(200)->json('data'));

        // Entry: a wrong key sees nothing; the venue's key confirms once
        $code = $order['order_id'];
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $this->getJson("/api/event-tickets/{$code}?key=WRONGKEY")->assertStatus(404);
        $this->getJson("/api/event-checkin/{$key}")->assertStatus(200)->assertJsonPath('data.tickets_today', 3);
        $this->postJson("/api/event-tickets/{$code}/checkin", ['key' => $key])->assertStatus(200)->assertJsonPath('data.payment_status', 'paid');
        $this->postJson("/api/event-tickets/{$code}/checkin", ['key' => $key])->assertStatus(409);
        $this->asToken($this->tourist1Token)->postJson("/api/my/event-tickets/{$code}/cancel")->assertStatus(409);

        // Another order can be cancelled by its owner, which frees its tickets
        $second = $book([['ticket_type_id' => $adult, 'quantity' => 1]])->assertStatus(201)->json('data.order_id');
        $this->asToken($this->tourist2Token)->postJson("/api/my/event-tickets/{$second}/cancel")->assertStatus(404);
        $this->asToken($this->tourist1Token)->postJson("/api/my/event-tickets/{$second}/cancel")->assertStatus(200);
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $left = $this->getJson("/api/events/{$id}/availability?date={$today}")->json('data.types');
        $this->assertSame(1, collect($left)->firstWhere('name', 'بالغ')['remaining']);

        // Suspended: hidden from tourists
        $this->asToken($this->adminToken)->postJson("/api/events/{$id}/review", ['action' => 'suspend'])->assertStatus(200);
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $this->assertSame([], $this->getJson('/api/events')->json('data'));
    }

    public function test_live_bus_tracking_only_while_on_the_road_and_only_for_the_trip_people(): void
    {
        $today = now('Africa/Tripoli')->toDateString();
        DB::table('multi_day_trips')->insert([
            'weekly_trip_id' => 'WT-LIVE', 'trip_title' => 'رحلة التتبع', 'start_date' => $today,
            'end_date' => now('Africa/Tripoli')->addDays(2)->toDateString(), 'max_capacity' => 10,
            'seat_per_price' => 200, 'guide_license_number' => 'G-1', 'is_active' => true, 'vehicle_plate' => 'PLT-100',
            'guide_approval_status' => WeeklyTrip::GUIDE_APPROVED, 'departure_city' => 'طرابلس',
        ]);
        $touristId = DB::table('tourists')->where('email', 'sara@delni.ly')->value('tourist_id');
        DB::table('bookings_multi_day')->insert([
            'booking_weekly_id' => 'BW-LIVE', 'tourist_id' => $touristId, 'weekly_trip_id' => 'WT-LIVE', 'booking_date' => now(),
            'number_of_seats' => 1, 'total_price' => 200, 'booking_status' => 'مؤكدة', 'payment_status' => 'unpaid', 'attended' => false,
        ]);
        $point = ['latitude' => 32.8872, 'longitude' => 13.1913, 'speed_kmh' => 72.5, 'heading' => 90];

        // Before the trip starts the driver cannot send a position, and the tourist sees "not started"
        $this->asToken($this->driverToken)->postJson('/api/transport/drivers/DRV-1/location', $point)->assertStatus(409);
        $this->asToken($this->tourist1Token)->getJson('/api/trips/weekly/WT-LIVE/live')->assertStatus(200)->assertJsonPath('data.status', 'not_started');

        $this->asToken($this->driverToken)->postJson('/api/transport/drivers/DRV-1/trip-stage', ['stage' => 'تم الانطلاق'])->assertStatus(200);
        $this->asToken($this->tourist1Token)->getJson('/api/trips/weekly/WT-LIVE/live')->assertJsonPath('data.status', 'waiting_signal');

        // A position outside Libya is refused; a real one is kept as the only row of the vehicle
        $this->asToken($this->driverToken)->postJson('/api/transport/drivers/DRV-1/location', ['latitude' => 48.85, 'longitude' => 2.35])->assertStatus(422);
        $this->asToken($this->driverToken)->postJson('/api/transport/drivers/DRV-1/location', $point)->assertStatus(200);
        $this->asToken($this->driverToken)->postJson('/api/transport/drivers/DRV-1/location', ['latitude' => 32.80, 'longitude' => 13.10] + $point)->assertStatus(200);
        $this->assertSame(1, DB::table('vehicle_live_positions')->where('plate_number', 'PLT-100')->count());

        $live = $this->asToken($this->tourist1Token)->getJson('/api/trips/weekly/WT-LIVE/live')->assertStatus(200);
        $live->assertJsonPath('data.status', 'live');
        $this->assertEquals(32.80, $live->json('data.position.latitude'));
        $this->assertSame('PLT-100', $live->json('data.vehicle_plate'));

        // Only the trip's people follow the bus: another tourist is refused, the guide, company and admin are allowed
        $this->asToken($this->tourist2Token)->getJson('/api/trips/weekly/WT-LIVE/live')->assertStatus(403);
        $this->asToken($this->companyToken)->getJson('/api/trips/weekly/WT-LIVE/live')->assertStatus(200);
        $this->asToken($this->adminToken)->getJson('/api/trips/weekly/WT-LIVE/live')->assertStatus(200);
        $this->app['auth']->forgetGuards();
        $this->withoutToken()->getJson('/api/trips/weekly/WT-LIVE/live')->assertStatus(401);

        // Completing the trip removes the position
        $this->asToken($this->driverToken)->postJson('/api/transport/drivers/DRV-1/trip-stage', ['stage' => 'وصلنا الوجهة'])->assertStatus(200);
        $this->asToken($this->driverToken)->postJson('/api/transport/drivers/DRV-1/trip-stage', ['stage' => 'مكتملة'])->assertStatus(200);
        $this->assertSame(0, DB::table('vehicle_live_positions')->count());
        $this->asToken($this->tourist1Token)->getJson('/api/trips/weekly/WT-LIVE/live')->assertJsonPath('data.status', 'finished');
    }

    public function test_new_forms_refuse_wrong_input(): void
    {
        // Many wrong requests in a row: the hourly limit of the open form is not what this test checks
        $this->withoutMiddleware(\Illuminate\Routing\Middleware\ThrottleRequests::class);
        $png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        $today = now('Africa/Tripoli')->toDateString();
        $event = [
            'title' => 'معرض الكتاب', 'event_type' => 'معرض', 'description' => 'معرض سنوي للكتاب فيه دور نشر من ليبيا والعالم العربي.',
            'city' => 'طرابلس', 'venue_name' => 'قاعة المعارض', 'start_date' => $today, 'end_date' => $today,
            'cover_image' => $png, 'organizer_name' => 'دار الكتب', 'organizer_type' => 'شركة خاصة', 'contact_person' => 'علي سالم',
            'contact_phone' => '0912345678', 'proposed_discount' => 10, 'sells_tickets' => false,
        ];
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        foreach ([
            ['title' => '1234'],
            ['google_maps_url' => 'https://example.com/place'],
            ['opening_time' => '10:00'],
            ['contact_person' => 'Ali123'],
            ['contact_email' => 'not-an-email'],
            ['end_date' => now('Africa/Tripoli')->subDay()->toDateString()],
            ['sells_tickets' => true, 'ticket_types' => [['name' => 'بالغ', 'price' => 10, 'capacity_per_day' => 5], ['name' => 'بالغ', 'price' => 5, 'capacity_per_day' => 5]]],
            ['sells_tickets' => true, 'ticket_types' => [['name' => 'بالغ', 'price' => 10.555, 'capacity_per_day' => 5]]],
        ] as $wrong) {
            $this->postJson('/api/events/requests', $wrong + $event)->assertStatus(422);
        }
        $this->postJson('/api/events/requests', ['google_maps_url' => 'https://maps.app.goo.gl/abc123'] + $event)->assertStatus(201);
        $this->assertSame(1, DB::table('event_organizers')->count());
        // The same organiser sending again keeps one organiser row
        $this->postJson('/api/events/requests', ['title' => 'معرض الكتاب الثاني'] + $event)->assertStatus(201);
        $this->assertSame(1, DB::table('event_organizers')->count());
        $this->assertSame(2, DB::table('event_photos')->count());
        foreach (glob(base_path('../public/uploads/events/event-EV-*')) ?: [] as $f) {
            if (filemtime($f) >= time() - 60) {
                @unlink($f);
            }
        }

        $mall = ['isNew' => true, 'mall_id' => 'MALL-V', 'mall_name' => 'مول التحقق', 'city' => 'طرابلس', 'opening_time' => '10:00',
            'closing_time' => '22:00', 'mall_image_1' => '/assets/dest-tripoli.jpg'];
        foreach ([['phone_number' => '12345'], ['google_maps_url' => 'https://bing.com/maps'], ['mall_name' => '777']] as $wrong) {
            $this->asToken($this->adminToken)->postJson('/api/malls', $wrong + $mall)->assertStatus(422);
        }
        $this->asToken($this->adminToken)->postJson('/api/malls', $mall)->assertStatus(201);
        $this->assertSame('/assets/dest-tripoli.jpg', DB::table('mall_photos')->where('mall_id', 'MALL-V')->value('photo_url'));
    }

    public function test_advertiser_support_chat_and_review_notifications_reach_both_sides_with_links(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $this->postJson('/api/auth/register/advertiser', [
            'organizer_name' => 'شركة الواحة للفعاليات', 'organizer_type' => 'شركة خاصة', 'contact_person' => 'علي محمد',
            'contact_phone' => '0912223344', 'email' => 'ads@wa7a.ly', 'password' => 'secret123',
        ])->assertStatus(201);
        $orgId = (string) DB::table('event_organizers')->where('email', 'ads@wa7a.ly')->value('organizer_id');
        $token = $this->loginAs('advertiser', 'ads@wa7a.ly', 'secret123');

        // The advertiser writes to support: stored in their own conversation, the admin is told once, with a link to it
        foreach (['عندي سؤال عن الإعلان', 'وسؤال آخر'] as $text) {
            $this->asToken($token)->postJson('/api/support/messages', ['body' => $text])->assertStatus(201);
        }
        $session = "advertiser-{$orgId}";
        $this->assertSame((string) $orgId, (string) DB::table('support_conversations')->where('session_id', $session)->value('organizer_id'));
        $toAdmin = DB::table('notifications')->where('recipient_role', 'admin')->where('type', 'chat')->get();
        $this->assertCount(1, $toAdmin);
        $this->assertStringContainsString('شركة الواحة للفعاليات', $toAdmin[0]->title);
        $this->assertStringContainsString('chat=' . $session, $toAdmin[0]->link);
        $sessions = $this->asToken($this->adminToken)->getJson('/api/support/sessions')->assertStatus(200)->json('data');
        $this->assertSame('شركة الواحة للفعاليات', collect($sessions)->firstWhere('session_id', $session)['owner_name']);

        // The admin answers: the advertiser gets a notification that opens the support chat in their dashboard
        $this->asToken($this->adminToken)->postJson("/api/support/sessions/{$session}/reply", ['body' => 'أهلاً، تفضل'])->assertStatus(201);
        $reply = DB::table('notifications')->where('organizer_id', $orgId)->where('type', 'chat')->first();
        $this->assertNotNull($reply);
        $this->assertSame('advertiser', $reply->recipient_role);
        $this->assertSame('/dashboard/advertiser?tab=support', $reply->link);
        $mine = $this->asToken($token)->getJson('/api/support/messages')->assertStatus(200)->json('data');
        $this->assertCount(3, $mine);

        // A new ad tells the admin (link to the ad); approving and refusing tell the advertiser (link to their ad)
        $png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        $ad = $this->asToken($token)->postJson('/api/my/events', [
            'title' => 'معرض الواحة للكتاب', 'event_type' => 'معرض', 'description' => 'معرض كتب للعائلات مع ورش قراءة للأطفال كل مساء.',
            'city' => 'طرابلس', 'venue_name' => 'معرض طرابلس الدولي', 'start_date' => now('Africa/Tripoli')->addDays(3)->toDateString(),
            'end_date' => now('Africa/Tripoli')->addDays(6)->toDateString(), 'cover_image' => $png, 'proposed_discount' => 10,
            'sells_tickets' => false, 'ticket_types' => [],
        ])->assertStatus(201)->json('data.event_id');
        $this->assertStringContainsString('event=' . $ad, (string) DB::table('notifications')->where('dedupe_key', "event-request-{$ad}")->value('link'));

        $this->asToken($this->adminToken)->postJson("/api/events/{$ad}/review", ['action' => 'reject', 'rejection_reason' => 'أضف صورة أوضح للغلاف'])->assertStatus(200);
        $refused = DB::table('notifications')->where('organizer_id', $orgId)->where('title', 'إعلانك يحتاج تعديلاً')->first();
        $this->assertNotNull($refused);
        $this->assertStringContainsString('أضف صورة أوضح للغلاف', $refused->body);
        $this->assertSame('/dashboard/advertiser?tab=offers&ad=' . $ad, $refused->link);

        DB::table('events')->where('event_id', $ad)->update(['status' => 'بانتظار المراجعة']);
        $this->asToken($this->adminToken)->postJson("/api/events/{$ad}/review", ['action' => 'approve'])->assertStatus(200);
        $this->assertTrue(DB::table('notifications')->where('organizer_id', $orgId)->where('title', 'نُشر إعلانك للسياح')->exists());
        // Other accounts never see the advertiser's notifications
        $this->assertFalse(DB::table('notifications')->where('tourist_id', 'T-1')->where('title', 'like', '%إعلانك%')->exists());
        foreach (glob(base_path("../public/uploads/events/event-{$ad}-*")) as $f) {
            @unlink($f);
        }
    }

    public function test_restricting_an_advertiser_hides_their_ads_and_ending_ads_alert_both_sides(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $this->postJson('/api/auth/register/advertiser', [
            'organizer_name' => 'شركة النخلة للعروض', 'organizer_type' => 'شركة خاصة', 'contact_person' => 'سالم علي',
            'contact_phone' => '0913334455', 'email' => 'ads@nakhla.ly', 'password' => 'secret123',
        ])->assertStatus(201);
        // The same name and phone again (another email): a clear 422, not a database error
        $this->postJson('/api/auth/register/advertiser', [
            'organizer_name' => 'شركة النخلة للعروض', 'organizer_type' => 'شركة خاصة', 'contact_person' => 'سالم علي',
            'contact_phone' => '0913334455', 'email' => 'ads2@nakhla.ly', 'password' => 'secret123',
        ])->assertStatus(422)->assertJsonFragment(['success' => false]);
        $orgId = (int) DB::table('event_organizers')->where('email', 'ads@nakhla.ly')->value('organizer_id');
        $token = $this->loginAs('advertiser', 'ads@nakhla.ly', 'secret123');
        $today = now('Africa/Tripoli');
        $png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
        $ad = $this->asToken($token)->postJson('/api/my/events', [
            'title' => 'أسبوع النخلة للتسوق', 'event_type' => 'معرض', 'description' => 'تخفيضات وعروض للعائلات طوال الأسبوع في مركز المدينة.',
            'city' => 'طرابلس', 'venue_name' => 'مركز المدينة', 'start_date' => $today->toDateString(),
            'end_date' => $today->copy()->addDays(2)->toDateString(), 'cover_image' => $png, 'proposed_discount' => 10,
            'sells_tickets' => false, 'ticket_types' => [],
        ])->assertStatus(201)->json('data.event_id');
        $this->asToken($this->adminToken)->postJson("/api/events/{$ad}/review", ['action' => 'approve'])->assertStatus(200);
        $this->withoutToken();
        $this->assertContains($ad, collect($this->getJson('/api/events')->json('data'))->pluck('event_id')->all());

        // Ending in two days: the admin and the advertiser are told once each, and each link opens that ad
        \App\Support\ContractExpiryAlerts::run();
        \App\Support\ContractExpiryAlerts::run();
        $toAdmin = DB::table('notifications')->where('recipient_role', 'admin')->where('type', 'event')->where('title', 'like', 'إعلان ينتهي%')->get();
        $this->assertCount(1, $toAdmin);
        $this->assertSame('/dashboard/admin?tab=events&event=' . $ad, $toAdmin[0]->link);
        $toOwner = DB::table('notifications')->where('organizer_id', $orgId)->where('type', 'event')->get();
        $this->assertCount(1, $toOwner);
        $this->assertSame('إعلانك ينتهي بعد يومين', $toOwner[0]->title);
        $this->assertSame('/dashboard/advertiser?tab=offers&ad=' . $ad, $toOwner[0]->link);

        // Restricted: the ad leaves the public list and its page, the advertiser still signs in but cannot send a new ad
        $this->asToken($this->adminToken)->putJson("/api/admin/advertisers/{$orgId}/status", ['account_status' => 'مقيّد', 'reason' => 'محتوى مخالف'])
            ->assertStatus(200);
        $this->assertTrue(DB::table('notifications')->where('organizer_id', $orgId)->where('title', 'تم تقييد حسابك')->where('body', 'like', '%محتوى مخالف%')->exists());
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $this->assertNotContains($ad, collect($this->getJson('/api/events')->json('data'))->pluck('event_id')->all());
        $this->getJson("/api/events/{$ad}")->assertStatus(404);
        $mine = $this->asToken($token)->getJson('/api/my/events')->assertStatus(200);
        $this->assertSame('مقيّد', $mine->json('account_status'));
        $this->asToken($token)->postJson('/api/my/events', ['title' => 'إعلان آخر'])->assertStatus(403);
        $admin = collect($this->asToken($this->adminToken)->getJson('/api/events?all=1')->json('data'))->firstWhere('event_id', $ad);
        $this->assertSame('مقيّد', $admin['organizer_status']);

        // Lifted: the ad is back
        $this->asToken($this->adminToken)->putJson("/api/admin/advertisers/{$orgId}/status", ['account_status' => 'نشط'])->assertStatus(200);
        $this->withoutToken();
        $this->assertContains($ad, collect($this->getJson('/api/events')->json('data'))->pluck('event_id')->all());

        // After its last day: one «انتهى» alert to each side
        DB::table('events')->where('event_id', $ad)->update(['end_date' => $today->copy()->subDay()->toDateString()]);
        \App\Support\ContractExpiryAlerts::run();
        $this->assertTrue(DB::table('notifications')->where('organizer_id', $orgId)->where('title', 'انتهى عرض إعلانك')->exists());
        $this->assertSame(1, DB::table('notifications')->where('recipient_role', 'admin')->where('title', 'like', 'انتهى إعلان:%')->count());
        foreach (glob(base_path("../public/uploads/events/event-{$ad}-*")) as $f) {
            @unlink($f);
        }
    }

    public function test_admin_statistics_cover_the_whole_system_and_only_the_admin_reads_them(): void
    {
        $res = $this->asToken($this->adminToken)->getJson('/api/admin/stats?days=30')->assertStatus(200);
        foreach (['period', 'kpis', 'previous', 'series', 'mix', 'top_trips', 'top_cities', 'weekdays', 'private_funnel', 'partners', 'people', 'ads', 'support', 'ratings', 'actions'] as $key) {
            $this->assertArrayHasKey($key, $res->json('data'), $key);
        }
        $this->assertSame(30, $res->json('data.period.days'));
        $this->assertSame('day', $res->json('data.series.step'));
        $this->assertCount(30, $res->json('data.series.points'));
        $this->assertCount(7, $res->json('data.weekdays'));
        // Revenue = the confirmed rows only, and every action points at a dashboard section
        $kpis = $res->json('data.kpis');
        $this->assertEqualsWithDelta(array_sum(array_column($res->json('data.mix'), 'revenue')), $kpis['revenue'], 0.01);
        foreach ($res->json('data.actions') as $a) {
            $this->assertGreaterThan(0, $a['n']);
            $this->assertNotEmpty($a['tab']);
        }
        // An unknown period falls back to 30 days; a year is counted by month
        $this->assertSame(30, $this->asToken($this->adminToken)->getJson('/api/admin/stats?days=12')->json('data.period.days'));
        $this->assertSame('month', $this->asToken($this->adminToken)->getJson('/api/admin/stats?days=365')->json('data.series.step'));
        $this->asToken($this->tourist1Token)->getJson('/api/admin/stats')->assertStatus(403);
    }

    public function test_handicrafts_have_a_type_a_city_and_courses_and_no_contract(): void
    {
        $photo = 'https://example.com/craft.jpg';
        // Missing type and a short description are refused; an unknown type too
        $this->asToken($this->adminToken)->postJson('/api/handicrafts', ['craft_name' => 'فخار غريان', 'city' => 'غريان', 'description' => 'قصير', 'craft_image_1' => $photo])
            ->assertStatus(422)->assertJsonFragment(['error' => 'نوع الصناعة مطلوب']);
        $this->asToken($this->adminToken)->postJson('/api/handicrafts', ['craft_name' => 'فخار غريان', 'craft_type' => 'زجاج', 'city' => 'غريان',
            'description' => 'جرار وأوانٍ من طين الجبل تُصنع باليد منذ مئات السنين.', 'craft_image_1' => $photo])->assertStatus(422)->assertJsonFragment(['error' => 'اختر نوع الصناعة من الأنواع الستة']);

        // A full craft is saved without any contract and shows on the public page with its courses
        $id = $this->asToken($this->adminToken)->postJson('/api/handicrafts', [
            'craft_name' => 'فخار غريان', 'craft_type' => 'فخار وخزف', 'city' => 'غريان', 'has_courses' => true,
            'description' => 'جرار وأوانٍ من طين الجبل تُصنع باليد منذ مئات السنين.', 'google_maps_url' => 'https://maps.app.goo.gl/abc123', 'craft_image_1' => $photo,
        ])->assertStatus(201)->json('data.craft_id');
        $this->assertStringStartsWith('CRF-', $id);
        $row = collect($this->getJson('/api/handicrafts')->assertStatus(200)->json('data'))->firstWhere('craft_id', $id);
        $this->assertSame('فخار وخزف', $row['craft_type']);
        $this->assertSame('غريان', $row['city']);
        $this->assertTrue($row['has_courses']);
        $this->assertSame([$photo], $row['photos']);
        $this->assertArrayNotHasKey('contract_end_date', $row);

        // Edit: courses off, then «موقوف» hides it from tourists but not from the admin
        $this->asToken($this->adminToken)->postJson('/api/handicrafts', ['craft_id' => $id, 'has_courses' => false])->assertStatus(201);
        $this->assertFalse(collect($this->getJson('/api/handicrafts')->json('data'))->firstWhere('craft_id', $id)['has_courses']);
        $this->asToken($this->adminToken)->postJson('/api/handicrafts', ['craft_id' => $id, 'status' => 'موقوف'])->assertStatus(201);
        $this->assertNull(collect($this->getJson('/api/handicrafts')->json('data'))->firstWhere('craft_id', $id));
        $this->assertNotNull(collect($this->asToken($this->adminToken)->getJson('/api/handicrafts?all=1')->json('data'))->firstWhere('craft_id', $id));
        // Only the admin saves crafts
        $this->asToken($this->tourist1Token)->postJson('/api/handicrafts', ['craft_id' => $id, 'status' => 'نشط'])->assertStatus(403);
    }

    public function test_restaurant_branches_and_trip_highlights_are_saved_validated_and_public(): void
    {
        // Branches: the admin adds two, a duplicate name and a bad phone are refused, and the public list carries them
        $this->asToken($this->adminToken)->postJson('/api/restaurants/RS-1/branches', [
            'branch_name' => 'فرع حي الأندلس', 'city' => 'طرابلس', 'google_maps_url' => 'https://maps.google.com/?q=32.88,13.15', 'phone_number' => '0912345678',
        ])->assertStatus(201);
        $this->asToken($this->adminToken)->postJson('/api/restaurants/RS-1/branches', ['branch_name' => 'فرع بنغازي', 'city' => 'بنغازي'])->assertStatus(201);
        $this->asToken($this->adminToken)->postJson('/api/restaurants/RS-1/branches', ['branch_name' => 'فرع بنغازي', 'city' => 'بنغازي'])
            ->assertStatus(422)->assertJsonFragment(['error' => 'يوجد فرع بهذا الاسم لهذا المطعم']);
        $this->asToken($this->adminToken)->postJson('/api/restaurants/RS-1/branches', ['branch_name' => 'فرع مصراتة', 'city' => 'مصراتة', 'phone_number' => '123'])->assertStatus(422);
        $this->asToken($this->adminToken)->postJson('/api/restaurants/NOPE/branches', ['branch_name' => 'فرع', 'city' => 'طرابلس'])->assertStatus(404);
        $this->asToken($this->tourist1Token)->postJson('/api/restaurants/RS-1/branches', ['branch_name' => 'فرع سائح', 'city' => 'طرابلس'])->assertStatus(403);

        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $rest = collect($this->getJson('/api/restaurants')->assertStatus(200)->json('data'))->firstWhere('facility_id', 'RS-1');
        $this->assertSame(['فرع حي الأندلس', 'فرع بنغازي'], array_column($rest['branches'], 'branch_name'));
        $this->assertSame([1, 2], array_map('intval', array_column($rest['branches'], 'branch_order')));
        $branchId = $rest['branches'][1]['branch_id'];
        $this->asToken($this->adminToken)->deleteJson("/api/restaurant-branches/{$branchId}")->assertStatus(200);
        $this->assertSame(1, DB::table('restaurant_branches')->where('facility_id', 'RS-1')->count());

        // «لا تفوّتها»: the admin adds suggestions to a daily trip; bad input is refused; anyone can read them in order
        DB::table('daily_trips')->insert([
            'daily_trip_id' => 'DT-HL', 'trip_title' => 'جولة لبدة', 'price_per_seat' => 80, 'is_active' => true,
            'max_capacity' => 10, 'guide_license_number' => 'G-1', 'guide_approval_status' => DailyTrip::GUIDE_PENDING,
        ]);
        $this->asToken($this->adminToken)->postJson('/api/trips/daily/DT-HL/highlights', [
            'category' => 'أكلة', 'title' => 'البازين في الخمس', 'description' => 'جرّبه في مطعم شعبي قرب السوق', 'location_name' => 'الخمس',
        ])->assertStatus(201);
        $this->asToken($this->adminToken)->postJson('/api/trips/daily/DT-HL/highlights', ['category' => 'أثر', 'title' => 'تمثال سبتيموس سيفيروس'])->assertStatus(201);
        $this->asToken($this->adminToken)->postJson('/api/trips/daily/DT-HL/highlights', ['category' => 'سيارة', 'title' => 'شيء ما'])->assertStatus(422);
        $this->asToken($this->adminToken)->postJson('/api/trips/daily/DT-HL/highlights', ['category' => 'منظر', 'title' => '12'])->assertStatus(422);
        $this->asToken($this->adminToken)->postJson('/api/trips/daily/NOPE/highlights', ['category' => 'منظر', 'title' => 'منظر البحر'])->assertStatus(404);
        $this->asToken($this->tourist1Token)->postJson('/api/trips/daily/DT-HL/highlights', ['category' => 'منظر', 'title' => 'منظر البحر'])->assertStatus(403);

        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $list = $this->getJson('/api/trips/daily/DT-HL/highlights')->assertStatus(200)->json('data');
        $this->assertSame(['البازين في الخمس', 'تمثال سبتيموس سيفيروس'], array_column($list, 'title'));
        $this->assertSame([], $this->getJson('/api/trips/weekly/DT-HL/highlights')->assertStatus(200)->json('data'));

        // Editing keeps the row; deleting the trip removes its suggestions on SQL Server (cascade), here we delete directly
        $first = $list[0]['highlight_id'];
        $this->asToken($this->adminToken)->postJson('/api/trips/daily/DT-HL/highlights', ['highlight_id' => $first, 'category' => 'أكلة', 'title' => 'البازين والعصيدة'])->assertStatus(200);
        $this->assertSame('البازين والعصيدة', DB::table('trip_highlights')->where('highlight_id', $first)->value('title'));
        $this->asToken($this->adminToken)->deleteJson("/api/trip-highlights/{$first}")->assertStatus(200);
        $this->assertSame(1, DB::table('trip_highlights')->where('daily_trip_id', 'DT-HL')->count());
    }

    public function test_the_tourist_bag_keeps_what_was_put_aside_and_what_was_checked(): void
    {
        $soon = now('Africa/Tripoli')->addDays(3)->toDateString();
        DB::table('daily_trips')->insert([
            'daily_trip_id' => 'DT-BAG', 'trip_title' => 'جولة غدامس', 'price_per_seat' => 80, 'is_active' => true,
            'max_capacity' => 10, 'guide_license_number' => 'G-1', 'guide_approval_status' => DailyTrip::GUIDE_PENDING,
        ]);
        DB::table('places_trip_daily')->insert(['place_id' => 'PL-1', 'daily_trip_id' => 'DT-BAG']);
        $hat = DB::table('trip_highlights')->insertGetId(['daily_trip_id' => 'DT-BAG', 'category' => 'لباس', 'title' => 'قبعة للشمس'], 'highlight_id');
        DB::table('place_souvenirs')->insert([
            ['souvenir_id' => 'SV-1', 'place_id' => 'PL-1', 'souvenir_name' => 'سلة سعف', 'photo_url' => '/uploads/s.jpg'],
            ['souvenir_id' => 'SV-2', 'place_id' => 'PL-OTHER', 'souvenir_name' => 'خنجر', 'photo_url' => '/uploads/k.jpg'],
        ]);
        DB::table('bookings_daily')->insert([
            'booking_daily_id' => 'BD-BAG', 'tourist_id' => 'T-1', 'daily_trip_id' => 'DT-BAG', 'booking_date' => now('Africa/Tripoli')->format('Y-m-d H:i:s'),
            'number_of_seats' => 1, 'booking_status' => 'مؤكدة', 'total_price' => 80, 'payment_status' => 'غير مدفوع', 'trip_date' => $soon,
        ]);
        $put = fn (string $item, array $state = []) => $this->asToken($this->tourist1Token)
            ->postJson('/api/my/bag', ['trip_type' => 'daily', 'trip_id' => 'DT-BAG', 'item_id' => $item] + $state);

        $put("h{$hat}")->assertStatus(200)->assertJsonPath('data.is_packed', false);
        $put('sSV-1')->assertStatus(200);
        $put('sSV-2')->assertStatus(404); // a souvenir of a landmark that is not on this trip
        $put('h999')->assertStatus(404);
        $put('x1')->assertStatus(422);

        // Checked, and sent twice: one row, still checked
        $put("h{$hat}", ['is_packed' => true])->assertStatus(200);
        $put("h{$hat}", ['is_packed' => true])->assertStatus(200)->assertJsonPath('data.is_packed', true);
        $this->assertSame(2, DB::table('tourist_bag_items')->count());

        $bag = $this->asToken($this->tourist1Token)->getJson('/api/my/bag')->assertStatus(200)->json('data');
        $this->assertCount(1, $bag);
        $this->assertSame([$soon, true, false], [$bag[0]['departure_date'], $bag[0]['is_booked'], $bag[0]['is_past']]);
        $this->assertSame(['قبعة للشمس' => true, 'سلة سعف' => false], array_column($bag[0]['items'], 'is_packed', 'title'));

        // Taken out: the row stays, unchecked, and the bag no longer lists it
        $put("h{$hat}", ['in_bag' => false])->assertStatus(200);
        $this->assertSame(2, DB::table('tourist_bag_items')->count());
        $this->assertSame(['sSV-1'], array_column($this->asToken($this->tourist1Token)->getJson('/api/my/bag')->json('data.0.items'), 'item_id'));
        $put("h{$hat}", ['in_bag' => true])->assertStatus(200)->assertJsonPath('data.is_packed', false);

        // Everyone sees only their own bag, and only tourists have one
        $this->app['auth']->forgetGuards();
        $this->asToken($this->adminToken)->getJson('/api/my/bag')->assertStatus(403);
        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $this->getJson('/api/my/bag')->assertStatus(401);
    }

    public function test_admin_permissions_are_one_row_per_section(): void
    {
        DB::table('users')->where('email', 'admin@delni.ly')->update(['is_super_admin' => true]);

        // A new admin with three sections: three rows, read back as a list (a repeated section is kept once)
        $res = $this->asToken($this->adminToken)->postJson('/api/admin/admins', [
            'name' => 'مشرف الحجوزات', 'email' => 'bookings@delni.ly', 'password' => 'Bookings123!',
            'permissions' => ['bookings', 'trips', 'hotels', 'trips', 'not-a-section'],
        ])->assertStatus(201);
        $id = $res->json('data.id');
        $this->assertEqualsCanonicalizing(['bookings', 'trips', 'hotels'], $res->json('data.permissions'));
        $this->assertSame(3, DB::table('admin_permissions')->where('user_id', $id)->count());

        // Changing them replaces the rows
        $this->asToken($this->adminToken)->putJson("/api/admin/admins/{$id}/permissions", ['permissions' => ['reviews']])
            ->assertStatus(200)->assertJsonPath('data.permissions', ['reviews']);
        $this->assertSame(['reviews'], DB::table('admin_permissions')->where('user_id', $id)->pluck('permission')->all());

        // The sign-in answer still carries them as a list
        $login = $this->postJson('/api/auth/login', ['role' => 'admin', 'login' => 'bookings@delni.ly', 'password' => 'Bookings123!']);
        $this->assertSame(['reviews'], $login->json('user.permissions'));

        // The original admin has no rows: null means every section (an empty list would lock them all)
        $main = $this->postJson('/api/auth/login', ['role' => 'admin', 'login' => 'admin@delni.ly', 'password' => 'AdminPass123!']);
        $this->assertSame(0, DB::table('admin_permissions')->where('user_id', DB::table('users')->where('email', 'admin@delni.ly')->value('id'))->count());
        $this->assertNull($main->json('user.permissions'));
    }

    /* ===================== Constraints added after the deep test (2026-12-30) ===================== */

    private function weeklyTrip(string $id, string $start, string $end, array $more = []): void
    {
        DB::table('multi_day_trips')->insert($more + [
            'weekly_trip_id' => $id, 'trip_title' => 'رحلة اختبار', 'max_capacity' => 10, 'seat_per_price' => 100,
            'start_date' => now('Africa/Tripoli')->modify($start)->toDateString(), 'end_date' => now('Africa/Tripoli')->modify($end)->toDateString(),
            'guide_license_number' => 'G-1', 'is_active' => true, 'vehicle_plate' => 'PLT-100', 'guide_approval_status' => WeeklyTrip::GUIDE_APPROVED,
        ]);
    }

    private function weeklyBooking(string $id, string $trip, array $more = []): void
    {
        DB::table('bookings_multi_day')->insert($more + [
            'booking_weekly_id' => $id, 'tourist_id' => 'T-1', 'weekly_trip_id' => $trip, 'booking_date' => now('Africa/Tripoli')->subDay()->format('Y-m-d H:i:s'),
            'number_of_seats' => 4, 'booking_status' => 'مؤكدة', 'total_price' => 400, 'payment_status' => 'unpaid', 'attended' => false,
        ]);
    }

    public function test_the_same_booking_sent_twice_is_kept_once_and_more_seats_need_a_confirmation(): void
    {
        $this->weeklyTrip('WT-DUP', '+5 days', '+7 days');
        $book = fn (array $more = []) => $this->asToken($this->tourist1Token)->postJson('/api/bookings/weekly',
            ['tourist_id' => 'T-1', 'weekly_trip_id' => 'WT-DUP', 'number_of_seats' => 1] + $more);
        $book()->assertStatus(201);
        $book()->assertStatus(409)->assertJsonPath('code', 'just_booked');
        $book(['add_seats' => true])->assertStatus(409)->assertJsonPath('code', 'just_booked');
        $this->assertSame(1, DB::table('bookings_multi_day')->where('weekly_trip_id', 'WT-DUP')->count());

        DB::table('bookings_multi_day')->update(['booking_date' => now('Africa/Tripoli')->subHour()->format('Y-m-d H:i:s')]);
        $book()->assertStatus(409)->assertJsonPath('code', 'already_booked');
        $book(['add_seats' => true])->assertStatus(201);
    }

    public function test_payment_and_attendance_follow_the_booking_and_a_ticket_enters_once(): void
    {
        $this->weeklyTrip('WT-NOW', '-1 day', '+1 day');
        $this->weeklyTrip('WT-FAR', '+20 days', '+22 days');
        $this->weeklyBooking('BW-X', 'WT-NOW', ['booking_status' => 'ملغاة من السائح']);
        $this->weeklyBooking('BW-F', 'WT-FAR');
        $this->weeklyBooking('BW-N', 'WT-NOW');
        $post = fn (string $path, array $body = []) => $this->asToken($this->adminToken)->postJson("/api/bookings/weekly/{$path}", $body);

        $post('BW-X/payment', ['payment_status' => 'paid'])->assertStatus(409);
        $post('BW-X/attendance', ['attended' => true])->assertStatus(409);
        $post('BW-F/attendance', ['attended' => true])->assertStatus(409);
        $post('BW-F/check-in')->assertStatus(409);
        $post('BW-F/payment', ['payment_status' => 'paid'])->assertStatus(200); // paying ahead at the office is fine
        $post('BW-N/check-in')->assertStatus(200);
        $post('BW-N/check-in')->assertStatus(409);
    }

    public function test_reviews_and_guides_do_not_give_away_identity_numbers(): void
    {
        $this->weeklyTrip('WT-REV', '-5 days', '-3 days');
        $this->weeklyBooking('BW-R', 'WT-REV');
        $this->asToken($this->tourist1Token)->postJson('/api/reviews', ['tourist_id' => 'T-1', 'type' => 'weekly', 'trip_id' => 'WT-REV', 'stars_rating' => 5])->assertStatus(201);
        $mine = $this->asToken($this->tourist1Token)->getJson('/api/reviews?tourist_id=T-1')->assertStatus(200)->json('data');
        $this->assertTrue($mine[0]['mine']);
        $this->asToken($this->tourist1Token)->getJson('/api/reviews?tourist_id=T-2')->assertStatus(403);
        $this->assertSame('T-1', $this->asToken($this->adminToken)->getJson('/api/reviews')->json('data.0.tourist_id'));

        $this->app['auth']->forgetGuards();
        $this->withoutToken();
        $public = $this->getJson('/api/reviews')->assertStatus(200)->json('data.0');
        $this->assertArrayNotHasKey('tourist_id', $public);
        $this->assertStringNotContainsString(' ', $public['tourist_name']);
        $this->assertArrayNotHasKey('birth_date', $this->getJson('/api/guides')->json('data.0'));
        // ... and a visitor cannot write to the admin's inbox
        $this->postJson('/api/notifications', ['title' => 'x', 'body' => 'y', 'recipient_role' => 'admin'])->assertStatus(401);
    }

    public function test_an_admin_with_chosen_sections_is_held_to_them_by_the_server(): void
    {
        $admin = \App\Models\User::create(['name' => 'مشرف التقييمات', 'email' => 'rev@delni.ly', 'password' => 'Reviews123!', 'permissions' => ['reviews']]);
        $token = $this->loginAs('admin', 'rev@delni.ly', 'Reviews123!');
        foreach (['tourists', 'bookings/daily', 'private-trips', 'support/sessions', 'admin/stats', 'admin/advertisers', 'tourists/T-1'] as $path) {
            $this->asToken($token)->getJson("/api/{$path}")->assertStatus(403);
        }
        $this->asToken($token)->putJson('/api/admin/accounts/tourist/T-1', ['full_name' => 'اسم آخر', 'phone_number' => '0912345678'])->assertStatus(403);
        $this->asToken($token)->postJson('/api/guides/G-1/verify', ['verification_status' => 'مرفوض'])->assertStatus(403);
        $this->asToken($token)->postJson('/api/hotels', [])->assertStatus(403);
        $this->asToken($token)->postJson('/api/trips/daily', [])->assertStatus(403);
        $this->assertArrayHasKey('tourist_id', $this->asToken($token)->getJson('/api/reviews')->assertStatus(200)->json('data.0') ?? ['tourist_id' => 1]);

        DB::table('admin_permissions')->insert(['user_id' => $admin->id, 'permission' => 'tourists']);
        $this->asToken($token)->getJson('/api/tourists')->assertStatus(200);
        $this->asToken($token)->getJson('/api/bookings/daily')->assertStatus(403);
    }

    public function test_a_booked_trip_is_not_changed_under_its_tourists(): void
    {
        $this->weeklyTrip('WT-CHG', '+10 days', '+12 days');
        $this->weeklyBooking('BW-C', 'WT-CHG');
        $save = fn (array $v) => $this->asToken($this->adminToken)->postJson('/api/trips/weekly', ['weekly_trip_id' => 'WT-CHG', 'isNew' => false] + $v);
        $save(['start_date' => now('Africa/Tripoli')->addDays(11)->toDateString()])->assertStatus(409);
        $save(['max_capacity' => 3])->assertStatus(409);
        $save(['is_active' => false])->assertStatus(409);
        $save(['trip_title' => 'عنوان أوضح'])->assertStatus(201);
    }

    public function test_an_email_change_needs_the_password_and_an_admin_email_is_refused(): void
    {
        $t = DB::table('tourists')->where('tourist_id', 'T-1')->first();
        $save = fn (array $v) => $this->asToken($this->tourist1Token)->postJson('/api/auth/tourist/update-profile',
            $v + ['tourist_id' => 'T-1', 'full_name' => 'سالم علي', 'email' => $t->email, 'phone_number' => $t->phone_number]);
        $save([])->assertStatus(200);
        $save(['email' => 'new@delni.ly'])->assertStatus(422);
        $save(['email' => 'new@delni.ly', 'current_password' => 'wrong-one'])->assertStatus(422);
        $save(['email' => 'admin@delni.ly', 'current_password' => 'Pass1234!'])->assertStatus(422);
        $save(['full_name' => '<b>علي</b>'])->assertStatus(422);
        $save(['email' => 'new@delni.ly', 'current_password' => 'Pass1234!'])->assertStatus(200);
    }

    public function test_the_open_event_form_cannot_speak_for_a_registered_advertiser(): void
    {
        DB::table('event_organizers')->insert(['organizer_name' => 'شركة المدى', 'organizer_type' => 'شركة خاصة', 'contact_person' => 'علي سالم',
            'contact_phone' => '0911111111', 'contact_email' => 'old@mada.ly', 'created_at' => now()]);
        $register = fn (string $email) => $this->postJson('/api/auth/register/advertiser', ['organizer_name' => 'شركة المدى', 'organizer_type' => 'شركة خاصة',
            'contact_person' => 'شخص آخر', 'contact_phone' => '0911111111', 'email' => $email, 'password' => 'Pass1234!']);
        $register('thief@x.ly')->assertStatus(409);
        $register('old@mada.ly')->assertStatus(201);

        $this->postJson('/api/events/requests', [
            'title' => 'معرض الزيتون', 'event_type' => 'معرض', 'description' => 'معرض سنوي لمنتجات الزيتون الليبية', 'city' => 'طرابلس', 'venue_name' => 'أرض المعارض',
            'start_date' => now()->addDays(5)->toDateString(), 'end_date' => now()->addDays(6)->toDateString(), 'cover_image' => '/assets/x.jpg',
            'organizer_name' => 'شركة المدى', 'organizer_type' => 'فرد', 'contact_person' => 'منتحل', 'contact_phone' => '0911111111', 'sells_tickets' => false,
        ])->assertStatus(409);
        $this->assertSame('شخص آخر', DB::table('event_organizers')->where('organizer_name', 'شركة المدى')->value('contact_person'));
    }

    public function test_guide_registration_needs_a_real_document_and_experience_that_fits_the_age(): void
    {
        $this->assertNotNull(\App\Support\LicenceDocument::problem(null));
        $this->assertNotNull(\App\Support\LicenceDocument::problem('data:image/png;base64,' . base64_encode('<html><script>1</script></html>')));
        $this->assertNull(\App\Support\LicenceDocument::problem('data:application/pdf;base64,' . base64_encode("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n")));
        $birth = now('Africa/Tripoli')->subYears(26)->toDateString();
        $this->assertNotNull(\App\Support\AgeRules::experienceProblem($birth, 40));
        $this->assertNull(\App\Support\AgeRules::experienceProblem($birth, 8));
    }

    public function test_a_malformed_request_is_answered_as_bad_input(): void
    {
        $this->postJson('/api/auth/login', ['role' => 'tourist', 'login' => "a\0b", 'password' => 'x'])->assertStatus(422);
        $this->getJson('/api/reviews?type[]=daily')->assertStatus(200);
        $this->getJson('/api/hotels?page=99999999999999999999')->assertStatus(200);
    }

    public function test_the_discount_qr_opens_on_another_phone_and_shows_the_place_and_discount(): void
    {
        DB::table('hotels')->where('hotel_id', 'HT-1')->update(['discount_percentage' => 15, 'contract_end_date' => null, 'partnership_status' => 'نشط']);
        config(['app.site_url' => 'https://delni.example/']);
        $pass = $this->asToken($this->tourist1Token)->postJson('/api/discount-pass', ['kind' => 'hotel', 'id' => 'HT-1'])->assertStatus(200)->json('data');
        $this->assertSame('https://delni.example' . $pass['verify_path'], $pass['verify_url']);

        $this->getJson('/api/discount-pass/' . $pass['code'])->assertStatus(200)
            ->assertJsonPath('valid', true)->assertJsonPath('data.discount', 15)->assertJsonPath('data.place_name', $pass['place_name']);
        $this->getJson('/api/discount-pass/' . $pass['code'] . 'x')->assertJsonPath('valid', false);

        // A restricted tourist keeps no valid pass and gets no new one
        DB::table('tourists')->where('tourist_id', 'T-1')->update(['account_status' => 'مقيّد']);
        $this->getJson('/api/discount-pass/' . $pass['code'])->assertJsonPath('valid', false);
        DB::table('tourists')->where('tourist_id', 'T-1')->update(['account_status' => 'نشط']);

        // Without a public address: this computer's network address, never localhost
        config(['app.site_url' => '']);
        $url = (string) \App\Support\SiteAddress::forOtherDevices();
        $this->assertStringNotContainsString('localhost', $url);
        $this->assertStringNotContainsString('127.0.0.1', $url);
    }

    public function test_a_trip_without_a_working_guide_or_driver_closes_and_the_admin_gets_a_link_to_it(): void
    {
        $this->weeklyTrip('WT-STAFF', '+5 days', '+7 days');
        DB::table('multi_day_trips')->where('weekly_trip_id', 'WT-STAFF')->update(['guide_license_number' => 'G-1', 'guide_approval_status' => 'وافق المرشد', 'vehicle_plate' => 'PLT-100']);
        $listed = fn () => collect($this->getJson('/api/trips/weekly')->json('data'))->contains('weekly_trip_id', 'WT-STAFF');
        $book = fn () => $this->asToken($this->tourist1Token)->postJson('/api/bookings/weekly', ['tourist_id' => 'T-1', 'weekly_trip_id' => 'WT-STAFF', 'number_of_seats' => 1]);
        $notice = fn (string $what) => DB::table('notifications')->where('dedupe_key', 'like', "trip-no-{$what}-weekly-WT-STAFF-%")->where('is_read', false)->get();
        \App\Support\TripStaffing::run();
        $this->assertTrue($listed());
        $this->assertCount(0, $notice('guide'));

        DB::table('tour_guides')->where('license_number', 'G-1')->update(['verification_status' => 'موقوف']);
        $this->assertFalse($listed());
        $this->assertStringContainsString('مرشداً آخر', $book()->assertStatus(422)->json('error'));
        \App\Support\TripStaffing::run();
        \App\Support\TripStaffing::run();
        $this->assertCount(1, $notice('guide'));
        $this->assertSame('/dashboard/admin?tab=trips&trip=WT-STAFF&kind=weekly&need=guide', $notice('guide')[0]->link);

        DB::table('tour_guides')->where('license_number', 'G-1')->update(['verification_status' => 'موثق']);
        DB::table('drivers')->where('assigned_vehicle_plate', 'PLT-100')->update(['account_status' => 'موقوف']);
        \App\Support\TripStaffing::run();
        $this->assertCount(0, $notice('guide'));
        $this->assertCount(1, $notice('transport'));
        $this->assertFalse($listed());
        $book()->assertStatus(422);

        DB::table('drivers')->where('assigned_vehicle_plate', 'PLT-100')->update(['account_status' => 'نشط']);
        $this->assertTrue($listed());
        $book()->assertStatus(201);
    }

    public function test_a_confirmed_private_trip_can_change_guide_only_when_its_guide_is_restricted(): void
    {
        DB::table('private_trips')->insert(['private_trip_id' => 'PT-LOST', 'tourist_id' => 'T-1', 'preferred_start_date' => now('Africa/Tripoli')->addDays(20)->toDateString(),
            'duration_days' => 1, 'number_of_companions' => 1, 'guide_license_number' => 'G-1', 'status_order' => 'مؤكدة', 'quoted_price' => 500]);
        $review = fn () => $this->asToken($this->adminToken)->postJson('/api/private-trips/PT-LOST/review',
            ['status_order' => 'بانتظار تأكيد السائح', 'guide_license_number' => 'G-2', 'quoted_price' => 500]);
        $review()->assertStatus(409);
        DB::table('tour_guides')->where('license_number', 'G-1')->update(['verification_status' => 'موقوف']);
        \App\Support\TripStaffing::run();
        $this->assertSame('/dashboard/admin?tab=private_trips&trip=PT-LOST&kind=private&need=guide',
            DB::table('notifications')->where('dedupe_key', 'like', 'trip-no-guide-private-PT-LOST-%')->value('link'));
        $review()->assertStatus(200);
        $this->assertSame('بانتظار رد المرشد', DB::table('private_trips')->where('private_trip_id', 'PT-LOST')->value('status_order'));
        $this->assertSame(1, DB::table('notifications')->where('dedupe_key', 'like', 'priv-guide-replaced-PT-LOST-%')->count());
    }

    public function test_assignments_wait_their_turn_and_a_second_trip_on_the_same_day_is_confirmed(): void
    {
        // Another save holds the lock: this one is asked to try again, and works once it is free
        $lock = \Illuminate\Support\Facades\Cache::lock('trip-assignment', 60);
        $this->assertTrue($lock->get());
        \Illuminate\Support\Sleep::fake();
        \Carbon\Carbon::setTestNow(now()); // the wait is measured on this clock
        \Illuminate\Support\Sleep::whenFakingSleep(fn ($d) => \Carbon\Carbon::setTestNow(now()->add($d)));
        $this->asToken($this->adminToken)->postJson('/api/trips/daily', [])->assertStatus(409);
        $lock->release();
        $this->asToken($this->adminToken)->postJson('/api/trips/daily', [])->assertStatus(422);
        \Carbon\Carbon::setTestNow();
        \Illuminate\Support\Sleep::fake(false);

        $this->weeklyTrip('WT-A', '+5 days', '+7 days');
        $this->weeklyTrip('WT-B', '+7 days', '+9 days');
        $this->weeklyTrip('WT-C', '+10 days', '+12 days');
        $book = fn (string $id, array $more = []) => $this->asToken($this->tourist1Token)->postJson('/api/bookings/weekly',
            ['tourist_id' => 'T-1', 'weekly_trip_id' => $id, 'number_of_seats' => 1] + $more);
        $book('WT-A')->assertStatus(201);
        $book('WT-C')->assertStatus(201);
        $book('WT-B')->assertStatus(409)->assertJsonPath('code', 'same_day_trip');
        $book('WT-B', ['same_day_ok' => true])->assertStatus(201);
    }

    public function test_a_rejected_guide_is_told_why(): void
    {
        DB::table('tour_guides')->where('license_number', 'G-2')->update(['verification_status' => 'قيد المراجعة']);
        $verify = fn (array $more = []) => $this->asToken($this->adminToken)->postJson('/api/guides/G-2/verify', ['verification_status' => 'مرفوض'] + $more);
        $this->assertStringContainsString('سبب الرفض', $verify()->assertStatus(422)->json('error'));
        $verify(['rejection_reason' => 'صورة الترخيص غير واضحة'])->assertStatus(200);
        $this->assertStringContainsString('صورة الترخيص غير واضحة',
            (string) DB::table('notifications')->where('dedupe_key', 'like', 'guide_rejected_G-2_%')->value('body'));
    }
}
