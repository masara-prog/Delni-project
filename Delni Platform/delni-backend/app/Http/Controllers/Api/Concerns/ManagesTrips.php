<?php

namespace App\Http\Controllers\Api\Concerns;

use App\Models\Notification;
use App\Support\Base64Image;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Input parsing and side effects shared by daily and multi-day trips (same rules the Node bridge applied).
 * Uses JsonApiResponses::notify, so the controller must also use that trait.
 */
trait ManagesTrips
{
    // A readable unique id such as DT-261029143015-42 (the bridge used 4 timestamp digits, which could collide)
    private function newTripId(string $prefix): string
    {
        return $prefix . '-' . now('Africa/Tripoli')->format('ymdHis') . '-' . random_int(1000, 9999);
    }

    /**
     * The five photo columns from images[] / photos[] / gallery "a,b" / photo. Base64 images become files.
     * Returns null when the request sent no images (an edit keeps the stored photos).
     */
    private function photoColumns(Request $request, string $tripId, array $defaults): ?array
    {
        $images = $request->input('images') ?: $request->input('photos');
        if (!is_array($images) || !$images) {
            $gallery = $request->input('gallery');
            $images = is_string($gallery) && trim($gallery) !== '' ? explode(',', $gallery) : [];
        }
        if (!$images && $request->filled('photo')) {
            $images = [$request->input('photo')];
        }
        $images = array_values(array_filter(array_map(fn ($i) => is_string($i) ? trim($i) : '', $images)));
        if (!$images) {
            return null;
        }

        $columns = [];
        foreach (range(0, 4) as $i) {
            $value = $images[$i] ?? $defaults[$i];
            $columns['photo_' . ($i + 1)] = Base64Image::store($value, "{$tripId}-img-" . ($i + 1));
        }
        return $columns;
    }

    // Itinerary stations from stations[] or itinerary_steps (array or JSON text), in the order sent
    private function stationRows(Request $request): ?array
    {
        $raw = $request->input('stations');
        if (!is_array($raw) || !$raw) {
            $raw = $request->input('itinerary_steps');
            if (is_string($raw)) {
                $raw = json_decode($raw, true);
            }
        }
        if (!is_array($raw)) {
            return $request->has('stations') || $request->has('itinerary_steps') ? [] : null;
        }
        return array_values(array_filter($raw, 'is_array'));
    }

    /**
     * The trip's route as city names, in travel order, from route_cities[] (or a text with the cities separated by
     * commas, arrows or new lines). Empty names and a city repeated right after itself are dropped.
     * Returns null when the request says nothing about the route, so an edit keeps the saved cities.
     */
    private function routeCities(Request $request): ?array
    {
        if (!$request->has('route_cities')) {
            return null;
        }
        $raw = $request->input('route_cities');
        if (is_string($raw)) {
            $decoded = json_decode($raw, true);
            $raw = is_array($decoded) ? $decoded : preg_split('/\s*(?:,|،|←|→|->|<-|\n)\s*/u', $raw);
        }
        $cities = [];
        foreach ((array) $raw as $city) {
            $city = mb_substr(trim(preg_replace('/\s+/u', ' ', (string) $city)), 0, 100);
            if ($city !== '' && end($cities) !== $city) {
                $cities[] = $city;
            }
        }
        return array_slice($cities, 0, 30);
    }

    /** Saves a trip's route cities (rows of daily_trip_cities / multi_day_trip_cities), replacing the old ones */
    private function saveRouteCities(string $table, string $key, string $tripId, ?array $cities): void
    {
        if ($cities === null || !$this->hasRouteCityTable($table)) {
            return;
        }
        DB::table($table)->where($key, $tripId)->delete();
        foreach ($cities as $i => $city) {
            DB::table($table)->insert([$key => $tripId, 'city_order' => $i + 1, 'city_name' => $city]);
        }
    }

    /** The route city tables arrive with upgrade_2026-12-19.sql: until it is run, trips work without them */
    private function hasRouteCityTable(string $table): bool
    {
        static $known = [];
        return $known[$table] ??= \Illuminate\Support\Facades\Schema::hasTable($table);
    }

    /** The route cities of the listed trips, in order: [trip id => [city, ...]] */
    private function routeCitiesOf(string $table, string $key, array $ids): array
    {
        if (!$ids || !$this->hasRouteCityTable($table)) {
            return [];
        }
        return DB::table($table)->whereIn($key, $ids)->orderBy('city_order')->get()
            ->groupBy($key)->map(fn ($rows) => $rows->pluck('city_name')->values()->all())->all();
    }

    /**
     * Registered landmark ids from place_ids[] / places[] / destinations[] (ids or exact landmark names).
     * Unknown values are ignored, as the bridge did; returns null when nothing about places was sent.
     */
    private function placeIds(Request $request): ?array
    {
        $raw = null;
        foreach (['place_ids', 'places', 'destinations'] as $key) {
            if (is_array($request->input($key)) && $request->input($key)) {
                $raw = $request->input($key);
                break;
            }
        }
        if ($raw === null) {
            return $request->has('place_ids') ? [] : null;
        }
        $values = array_filter(array_map(fn ($p) => trim((string) (is_array($p) ? ($p['place_id'] ?? $p['id'] ?? '') : $p)), $raw));
        if (!$values) {
            return [];
        }
        // A landmark can be given by its id or by its name (its tourist city)
        $rows = DB::table('places_tourist')->whereIn('place_id', $values)->orWhereIn('city', $values)->get(['place_id', 'city']);
        $ids = [];
        foreach ($values as $value) {
            $match = $rows->first(fn ($r) => $r->place_id === $value) ?? $rows->first(fn ($r) => $r->city === $value);
            if ($match && !in_array($match->place_id, $ids, true)) {
                $ids[] = $match->place_id;
            }
        }
        return $ids;
    }

    // Arabic error when the guide is not an approved guide, or the vehicle / restaurant does not exist
    private function referenceError(?string $guide, ?string $plate, ?string $restaurant = null): ?string
    {
        if ($guide !== null) {
            $status = DB::table('tour_guides')->where('license_number', $guide)->value('verification_status');
            if ($status === null) {
                return 'المرشد السياحي المحدد غير موجود';
            }
            if ($status !== 'موثق') {
                return 'لا يمكن إسناد الرحلة لمرشد غير معتمد من الإدارة';
            }
        }
        if ($plate !== null && !DB::table('vehicles')->where('plate_number', $plate)->exists()) {
            return 'المركبة المحددة غير موجودة';
        }
        if ($restaurant !== null && !DB::table('restaurants_cafes')->where('facility_id', $restaurant)->exists()) {
            return 'المطعم/المقهى المحدد غير موجود';
        }
        return null;
    }

    // Arabic error when the trip carries more people than the vehicle has seats
    private function capacityError(?string $plate, int $people): ?string
    {
        if ($plate === null) {
            return null;
        }
        $seats = (int) DB::table('vehicles')->where('plate_number', $plate)->value('seating_capacity');
        return $seats > 0 && $people > $seats
            ? "عدد ركاب الرحلة ({$people}) أكبر من عدد مقاعد المركبة ({$plate}) وهو ({$seats}) مقعداً. يرجى اختيار مركبة أكبر أو تقليل السعة."
            : null;
    }

    /**
     * Arabic error when the guide or the vehicle is already busy on another trip at the same time, else null.
     * A trip occupies either a date range (weekly / private: $start..$end) or, for a daily trip, its weekdays every week ($weekdays).
     * $exclude = ['daily'|'weekly'|'private', id] leaves out the trip being edited.
     */
    private function scheduleConflict(?string $guide, ?string $plate, ?string $start, ?string $end, ?array $weekdays, array $exclude): ?string
    {
        if ($guide === null && $plate === null) {
            return null;
        }
        $today = now('Africa/Tripoli')->toDateString();
        $who = function (object $row) use ($guide, $plate): string {
            return $guide !== null && $row->guide_license_number === $guide ? 'المرشد المختار مسند' : "المركبة ({$plate}) مسندة";
        };
        $sameResources = function ($q, string $guideColumn = 'guide_license_number', string $plateColumn = 'vehicle_plate') use ($guide, $plate) {
            $q->where(function ($w) use ($guide, $plate, $guideColumn, $plateColumn) {
                if ($guide !== null) {
                    $w->orWhere($guideColumn, $guide);
                }
                if ($plate !== null) {
                    $w->orWhere($plateColumn, $plate);
                }
            });
        };
        // A range trip occupies the weekdays it covers; a daily trip occupies its own weekdays
        $days = $weekdays !== null ? array_map([$this, 'normalizeDayName'], $weekdays) : $this->weekdaysBetween($start, $end);

        // Multi-day trips (not ended, not declined by their guide)
        $weekly = DB::table('multi_day_trips')->where('is_active', true)->where('end_date', '>=', $today)
            ->where(fn ($q) => $q->whereNull('guide_approval_status')->orWhere('guide_approval_status', '<>', 'اعتذر المرشد'))
            ->where(fn ($q) => $sameResources($q));
        if ($exclude[0] === 'weekly') {
            $weekly->where('weekly_trip_id', '<>', $exclude[1]);
        }
        if ($weekdays === null) {
            $weekly->where('start_date', '<=', $end)->where('end_date', '>=', $start);
        }
        foreach ($weekly->get(['weekly_trip_id', 'trip_title', 'guide_license_number', 'vehicle_plate', 'start_date', 'end_date']) as $t) {
            if ($weekdays === null || array_intersect($days, $this->weekdaysBetween((string) $t->start_date, (string) $t->end_date))) {
                return "{$who($t)} لرحلة متعددة الأيام أخرى ({$t->trip_title}) من " . substr($t->start_date, 0, 10) . ' إلى ' . substr($t->end_date, 0, 10) . ' في نفس الفترة.';
            }
        }

        // Private trips the guide was asked for, quoted or confirmed (still running or ahead)
        $privateEndExpr = DB::getDriverName() === 'sqlite'
            ? "date(preferred_start_date, '+' || (duration_days - 1) || ' days') >= ?"
            : 'DATEADD(day, duration_days - 1, preferred_start_date) >= ?';
        $private = DB::table('private_trips')
            ->whereIn('status_order', ['بانتظار رد المرشد', 'بانتظار تأكيد السائح', 'مؤكدة'])
            ->whereRaw($privateEndExpr, [$today])
            ->where(fn ($q) => $sameResources($q));
        if ($exclude[0] === 'private') {
            $private->where('private_trip_id', '<>', $exclude[1]);
        }
        if ($weekdays === null) {
            $private->where('preferred_start_date', '<=', $end)->whereRaw($privateEndExpr, [$start]);
        }
        foreach ($private->get(['private_trip_id', 'guide_license_number', 'vehicle_plate', 'preferred_start_date', 'duration_days']) as $t) {
            $tStart = substr((string) $t->preferred_start_date, 0, 10);
            $tEnd = date('Y-m-d', strtotime($tStart . ' +' . max(0, (int) $t->duration_days - 1) . ' days'));
            if ($weekdays === null || array_intersect($days, $this->weekdaysBetween($tStart, $tEnd))) {
                return "{$who($t)} لرحلة خاصة أخرى (#{$t->private_trip_id}) من {$tStart} إلى {$tEnd} في نفس الفترة.";
            }
        }

        // Active daily trips that run on one of the same weekdays
        $daily = DB::table('daily_trips')->where('is_active', true)->where(fn ($q) => $sameResources($q))
            ->where(fn ($q) => $q->whereNull('guide_approval_status')->orWhere('guide_approval_status', '<>', 'اعتذر المرشد'));
        if ($exclude[0] === 'daily') {
            $daily->where('daily_trip_id', '<>', $exclude[1]);
        }
        $daily = $daily->get(['daily_trip_id', 'trip_title', 'guide_license_number', 'vehicle_plate']);
        $runDays = DB::table('daily_trip_days')->whereIn('daily_trip_id', $daily->pluck('daily_trip_id'))->get()->groupBy('daily_trip_id');
        foreach ($daily as $t) {
            $tDays = ($runDays[$t->daily_trip_id] ?? collect())->pluck('day_of_week')->map([$this, 'normalizeDayName'])->all();
            $shared = $tDays ? array_intersect($days, $tDays) : $days; // no stored days = every day
            if (!$shared) {
                continue;
            }
            // A private trip only takes the guide off the daily trip's run dates inside its range (they close when the
            // guide accepts, see DailyTrip::guideBusyOn). It is refused only when tourists already booked one of those dates.
            $guideOnly = $exclude[0] === 'private' && $start && $end && $guide !== null && $t->guide_license_number === $guide
                && !($plate !== null && $t->vehicle_plate === $plate);
            if ($guideOnly) {
                $booked = $this->bookedDailyDates($t->daily_trip_id, substr($start, 0, 10), substr($end, 0, 10));
                if ($booked) {
                    return "المرشد المختار لديه حجوزات سياح في رحلته اليومية ({$t->trip_title}) بتاريخ " . implode('، ', $booked)
                        . '، ضمن أيام هذه الرحلة الخاصة. يرجى إسناد تلك الرحلة اليومية لمرشد آخر أولاً أو اختيار مرشد آخر.';
                }
                continue;
            }
            return "{$who($t)} لرحلة يومية أخرى ({$t->trip_title}) تنطلق يوم " . implode(' و', array_values($shared)) . '.';
        }
        return null;
    }

    // Run dates (Y-m-d) of a daily trip between $start and $end that have bookings not cancelled
    private function bookedDailyDates(string $dailyTripId, string $start, string $end): array
    {
        return DB::table('bookings_daily')->where('daily_trip_id', $dailyTripId)
            ->where('trip_date', '>=', $start)->where('trip_date', '<=', $end)
            ->where('booking_status', 'not like', 'ملغ%')
            ->pluck('trip_date')->map(fn ($d) => substr((string) $d, 0, 10))->unique()->sort()->values()->all();
    }

    /**
     * Whether the guide can take a trip: [error, warning]. The error blocks the assignment (on leave, licence expired before the
     * trip ends, a trip day outside the guide's working days, and with $strictPlaces a landmark outside their expertise, as for
     * daily and multi-day trips); otherwise the landmarks outside their expertise are only a warning (a private trip, which the guide
     * accepts or declines).
     * A range trip gives $start..$end; a daily trip gives its weekdays (it runs every week, so its end is open).
     */
    private function guideFitness(string $guide, ?string $start, ?string $end, ?array $weekdays, ?array $placeIds, bool $requireOnePlace = false, bool $strictPlaces = false): array
    {
        $isSqlite = DB::getDriverName() === 'sqlite';
        $g = DB::table('tour_guides')->where('license_number', $guide)
            ->first(['full_name', 'availability_status', $isSqlite
                ? 'license_expiry_date'
                : DB::raw('CONVERT(VARCHAR(10), license_expiry_date, 23) as license_expiry_date')]);
        if (!$g) {
            return [null, null];
        }
        if ($g->availability_status === 'إجازة') {
            return ["المرشد ({$g->full_name}) في إجازة حالياً ولا يستقبل رحلات جديدة. يرجى اختيار مرشد آخر.", null];
        }
        $today = now('Africa/Tripoli')->toDateString();
        $lastDay = $end ? substr($end, 0, 10) : $today;
        if ($g->license_expiry_date && $g->license_expiry_date < max($lastDay, $today)) {
            return ["ترخيص المرشد ({$g->full_name}) ينتهي بتاريخ {$g->license_expiry_date} قبل انتهاء الرحلة. لا يمكن إسناد الرحلة إليه قبل تجديد الترخيص.", null];
        }

        // Nor a guide who passes the age limit before the trip is over
        if ($problem = \App\Support\AgeRules::guideTripProblem($guide, max($lastDay, $today))) {
            return [$problem, null];
        }

        $workDays = DB::table('guide_working_days')->where('license_number', $guide)->pluck('day_of_week')->map([$this, 'normalizeDayName'])->all();
        $tripDays = $weekdays !== null ? array_map([$this, 'normalizeDayName'], $weekdays) : $this->weekdaysBetween($start, $end);
        // No working days recorded means the guide works no day yet, so every trip day is outside them
        $outside = array_values(array_diff($tripDays, $workDays));
        $warning = null;
        if ($outside && !$workDays && !$requireOnePlace) {
            return ["المرشد ({$g->full_name}) لم يحدد أيام عمله بعد، فلا يمكن إسناد رحلة يومية أو متعددة الأيام إليه. يرجى اختيار مرشد آخر.", null];
        }
        if ($outside) {
            // A private trip goes to the guide to accept or decline, so their working days only inform the admin
            if (!$requireOnePlace) {
                return ["المرشد ({$g->full_name}) لا يعمل يوم " . implode(' و', $outside) . '، وهو من أيام الرحلة. يرجى اختيار مرشد آخر أو تعديل أيام الرحلة.', null];
            }
            $warning = "تنبيه: يوم " . implode(' و', $outside) . " خارج أيام عمل المرشد ({$g->full_name})، والقرار له بالموافقة أو الاعتذار.";
        }

        if ($placeIds) {
            // Compared by landmark name, as the admin picks them (two landmark rows may share a name)
            $known = DB::table('guide_places as gp')->join('places_tourist as pt', 'gp.place_id', '=', 'pt.place_id')
                ->where('gp.license_number', $guide)->pluck('pt.city')->map(fn ($n) => trim((string) $n))->all();
            $wanted = DB::table('places_tourist')->whereIn('place_id', $placeIds)->pluck('city')->map(fn ($n) => trim((string) $n))->unique()->all();
            $unknown = array_values(array_diff($wanted, $known));
            if ($unknown && $strictPlaces) {
                return ["المرشد ({$g->full_name}) ليس من خبرته " . (count($unknown) > 1 ? 'المعالم' : 'المعلم') . ' (' . implode('، ', $unknown) . '). يرجى اختيار مرشد تشمل خبرته جميع معالم الرحلة.', null];
            }
            if ($unknown && $known) {
                $warning = $this->joinWarnings($warning, "تنبيه: المعالم (" . implode('، ', $unknown) . ") ليست ضمن معالم خبرة المرشد ({$g->full_name}).");
            }
        }
        return [null, $warning];
    }

    /**
     * Whether a vehicle can serve a trip: [error, warning]. The error blocks the assignment (vehicle in maintenance or out of
     * service, company suspended, company contract ending before the trip ends, no driver for the vehicle, driver's account
     * suspended, driving licence ending before the trip ends); the warning tells the admin the driver is on leave.
     */
    private function vehicleFitness(string $plate, ?string $start, ?string $end): array
    {
        $isSqlite = DB::getDriverName() === 'sqlite';
        $v = DB::table('vehicles as v')->join('transportation_companies as c', 'v.contract_number', '=', 'c.contract_number')
            ->where('v.plate_number', $plate)
            ->first(['v.vehicle_status', 'c.company_name', 'c.verification_status',
                $isSqlite ? 'c.contract_end_date' : DB::raw('CONVERT(VARCHAR(10), c.contract_end_date, 23) as contract_end_date')]);
        if (!$v) {
            return [null, null];
        }
        $today = now('Africa/Tripoli')->toDateString();
        $lastDay = max($end ? substr($end, 0, 10) : $today, $today);
        if (in_array($v->vehicle_status, ['صيانة', 'خارج الخدمة'], true)) {
            return ["المركبة ({$plate}) حالتها «{$v->vehicle_status}» ولا يمكن إسنادها لرحلة.", null];
        }
        if ($v->verification_status === 'موقوفة') {
            return ["شركة النقل ({$v->company_name}) موقوفة من قبل الإدارة، ولا يمكن إسناد مركباتها لرحلات.", null];
        }
        if ($v->contract_end_date && $v->contract_end_date < $lastDay) {
            return ["عقد شركة النقل ({$v->company_name}) ينتهي بتاريخ {$v->contract_end_date} قبل انتهاء الرحلة. يرجى تجديد العقد أو اختيار مركبة أخرى.", null];
        }

        $d = DB::table('drivers')->where('assigned_vehicle_plate', $plate)
            ->first(['full_name', 'operational_status', 'account_status',
                $isSqlite ? 'license_date_valid' : DB::raw('CONVERT(VARCHAR(10), license_date_valid, 23) as license_date_valid')]);
        // A trip cannot leave without a driver: a vehicle with no driver, or whose driver's account is suspended, is refused
        if (!$d) {
            return ["لا يوجد سائق مخصص للمركبة ({$plate})، ولا يمكن إسنادها لرحلة قبل أن تربط شركة النقل سائقاً بها.", null];
        }
        if ($d->account_status === 'موقوف') {
            return ["حساب سائق المركبة ({$d->full_name}) موقوف من قبل شركته، ولا يمكن إسناد المركبة لرحلة. يرجى اختيار مركبة أخرى.", null];
        }
        // Like a guide's licence: a driving licence that ends before the trip ends blocks the assignment, otherwise the
        // trip is stuck on its day (the driver cannot start it with an expired licence)
        if ($d->license_date_valid && $d->license_date_valid < $lastDay) {
            return ["رخصة قيادة سائق المركبة ({$d->full_name}) تنتهي بتاريخ {$d->license_date_valid} قبل انتهاء الرحلة. لا يمكن إسناد المركبة إلى الرحلة قبل أن تجدد الشركة الرخصة أو تربط بالمركبة سائقاً آخر.", null];
        }
        // On leave is temporary: the admin is told, and the company is asked to give the vehicle another driver
        $warning = $d->operational_status === 'إجازة' ? "تنبيه: سائق المركبة ({$d->full_name}) في إجازة حالياً." : null;
        return [null, $warning];
    }

    // Joins the guide and vehicle warnings shown to the admin after saving
    // Seats sold for each date still ahead of a daily trip: ['2027-01-03' => 12, ...]
    private function seatsSoldAhead(string $dailyTripId): array
    {
        return DB::table('bookings_daily')->where('daily_trip_id', $dailyTripId)->where('booking_status', 'not like', 'ملغ%')
            ->where('trip_date', '>=', now('Africa/Tripoli')->toDateString())->groupBy('trip_date')->orderBy('trip_date')
            ->selectRaw('trip_date, SUM(number_of_seats) as seats')->get()
            ->mapWithKeys(fn ($r) => [substr((string) $r->trip_date, 0, 10) => (int) $r->seats])->all();
    }

    /**
     * Why a saved change would strand tourists who already booked, or null: a weekday they booked is removed, the
     * capacity falls below the seats sold, or the trip is stopped without the cancellation that tells them.
     */
    private function strandedDailyBookings(string $dailyTripId, ?array $days, int $capacity, bool $stopping): ?string
    {
        $sold = $this->seatsSoldAhead($dailyTripId);
        if (!$sold) {
            return null;
        }
        if ($stopping) {
            return 'على هذه الرحلة حجوزات قادمة (' . implode('، ', array_keys($sold)) . '). أوقفها من زر «إلغاء الرحلة» ليصل إشعار للسياح.';
        }
        if ($days !== null) {
            $norm = fn ($d) => str_replace(['إ', 'أ', 'آ'], 'ا', trim((string) $d));
            $kept = array_map($norm, $days);
            $lost = array_filter(array_keys($sold),
                fn ($date) => !in_array($norm(\App\Models\DailyTrip::DAY_NAMES[\Carbon\Carbon::parse($date)->dayOfWeek]), $kept, true));
            if ($lost) {
                return 'لا يمكن تغيير أيام الرحلة: يوجد سياح حجزوا في ' . implode('، ', $lost) . '. ألغِ هذه المواعيد أولاً من «إلغاء يوم» ليصلهم إشعار، ثم غيّر الأيام.';
            }
        }
        $max = max($sold);
        return $capacity < $max
            ? "لا يمكن جعل سعة الرحلة {$capacity}: بيع {$max} مقعداً في موعد " . array_search($max, $sold, true) . '.'
            : null;
    }

    /** Whether the driver of this vehicle is on the road now (started a trip and has not completed it). */
    private function vehicleOnTheRoad(?string $plate): bool
    {
        return $plate !== null && $plate !== '' && DB::table('drivers')->where('assigned_vehicle_plate', $plate)
            ->whereIn('current_trip_stage', \App\Models\Driver::ON_TRIP_STAGES)->exists();
    }

    private function joinWarnings(?string ...$warnings): ?string
    {
        return trim(implode(' ', array_filter($warnings))) ?: null;
    }

    private const WEEKDAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

    public function normalizeDayName(?string $day): string
    {
        return str_replace('إ', 'ا', trim((string) $day));
    }

    // The weekday names a date range covers (all seven once it lasts a week)
    private function weekdaysBetween(?string $start, ?string $end): array
    {
        $from = strtotime(substr((string) $start, 0, 10));
        $to = strtotime(substr((string) $end, 0, 10));
        if (!$from || !$to || $to < $from) {
            return [];
        }
        $days = [];
        for ($d = $from, $i = 0; $d <= $to && $i < 7; $d = strtotime('+1 day', $d), $i++) {
            $days[] = $this->normalizeDayName(self::WEEKDAY_NAMES[(int) date('w', $d)]);
        }
        return $days;
    }

    // Notifies the guide, and the vehicle's driver and company, when they are newly assigned to a trip
    private function notifyAssignment(string $tripId, string $title, string $kind, ?string $guide, ?string $plate, ?object $existing): void
    {
        if ($guide && (!$existing || $existing->guide_license_number !== $guide)) {
            $this->notify("guide-assign-{$tripId}-{$guide}", 'guide', $guide, 'assignment',
                "تكليف إرشاد جديد",
                "أُسندت إليك {$kind}: {$title}.",
                '/dashboard/guide?tab=assigned_trips');
        }
        if (!$plate || ($existing && $existing->vehicle_plate === $plate)) {
            return;
        }
        $vehicle = DB::table('vehicles as v')
            ->leftJoin('drivers as d', 'd.assigned_vehicle_plate', '=', 'v.plate_number')
            ->where('v.plate_number', $plate)
            ->first(['d.driver_license_number', 'v.contract_number']);
        if ($vehicle?->driver_license_number) {
            $this->notify("driver-assign-{$tripId}-{$vehicle->driver_license_number}", 'driver', $vehicle->driver_license_number, 'assignment',
                "رحلة جديدة لمركبتك",
                "{$title} · المركبة {$plate}.",
                '/dashboard/driver?tab=live_trip');
        }
        if ($vehicle?->contract_number) {
            $this->notify("company-assign-{$tripId}-{$vehicle->contract_number}", 'company', $vehicle->contract_number, 'assignment',
                "رحلة جديدة لأسطولكم",
                "{$title} · المركبة {$plate}.",
                '/dashboard/transport?tab=trips');
        }
    }

    /**
     * The trip's route (its cities, in order) before and after this save, or null when it does not change
     * (a new trip, a save that does not send the route, or the same cities in the same order).
     */
    private function routeChange(string $table, string $key, ?object $existing, ?array $newCities): ?array
    {
        if (!$existing || $newCities === null || !$this->hasRouteCityTable($table)) {
            return null;
        }
        $old = DB::table($table)->where($key, $existing->{$key})->orderBy('city_order')->pluck('city_name')->all();
        // A trip getting its first route is not a change anyone booked against
        return ($old === [] || $old === $newCities) ? null : [$old, $newCities];
    }

    /**
     * Tells the trip's guide, the driver of its vehicle and every tourist with a booking still to come that the route
     * changed, with the admin's note on why. Returns how many accounts were told.
     */
    private function notifyRouteChange(string $kind, string $tripId, array $old, array $new, string $note): int
    {
        [$table, $key, $bookings, $label] = $kind === 'daily'
            ? ['daily_trips', 'daily_trip_id', 'bookings_daily', 'الرحلة اليومية']
            : ['multi_day_trips', 'weekly_trip_id', 'bookings_multi_day', 'الرحلة متعددة الأيام'];
        $trip = DB::table($table)->where($key, $tripId)->first();
        if (!$trip) {
            return 0;
        }
        $path = fn (array $cities) => $cities ? implode(' ← ', $cities) : 'غير محدد';
        $body = "تغيّر مسار {$label} «{$trip->trip_title}». المسار الجديد: {$path($new)} (كان: {$path($old)}). سبب التغيير: {$note}";
        $stamp = now('Africa/Tripoli')->format('YmdHis');
        $title = 'تم تغيير مسار الرحلة';
        $before = Notification::count();

        if ($trip->guide_license_number) {
            $this->notify("route-change-guide-{$tripId}-{$stamp}", 'guide', $trip->guide_license_number, 'trip', $title, $body,
                '/dashboard/guide?tab=assigned_trips');
        }
        if ($trip->vehicle_plate) {
            $driver = DB::table('drivers')->where('assigned_vehicle_plate', $trip->vehicle_plate)->value('driver_license_number');
            if ($driver) {
                $this->notify("route-change-driver-{$tripId}-{$stamp}", 'driver', $driver, 'trip', $title, $body,
                    '/dashboard/driver?tab=live_trip');
            }
            // The vehicle's transport company is told too
            $company = DB::table('vehicles')->where('plate_number', $trip->vehicle_plate)->value('contract_number');
            if ($company) {
                $this->notify("route-change-company-{$tripId}-{$stamp}", 'company', (string) $company, 'trip', $title,
                    "{$body} (المركبة {$trip->vehicle_plate})", '/dashboard/transport?tab=trips');
            }
        }
        $today = now('Africa/Tripoli')->toDateString();
        $tourists = DB::table($bookings)->where($key, $tripId)->where('booking_status', 'not like', 'ملغ%')
            ->when($kind === 'daily', fn ($q) => $q->where(fn ($d) => $d->whereNull('trip_date')->orWhere('trip_date', '>=', $today)))
            ->when($kind !== 'daily' && !empty($trip->end_date), fn ($q) => $q->whereRaw('? <= ?', [$today, substr((string) $trip->end_date, 0, 10)]))
            ->distinct()->pluck('tourist_id');
        foreach ($tourists as $touristId) {
            $this->notify("route-change-{$tripId}-{$touristId}-{$stamp}", 'tourist', (string) $touristId, 'trip', $title, $body,
                '/dashboard/tourist?tab=bookings');
        }
        return Notification::count() - $before;
    }

    // Cancelling a trip stops bookings and tells everyone involved; nothing is deleted
    private function notifyCancellation(string $tripId, object $trip, string $bookingsTable, string $tripKey, iterable $affectedBookings = []): void
    {
        $vehicle = $trip->vehicle_plate
            ? DB::table('vehicles as v')->leftJoin('drivers as d', 'd.assigned_vehicle_plate', '=', 'v.plate_number')
                ->where('v.plate_number', $trip->vehicle_plate)->first(['d.driver_license_number', 'v.contract_number'])
            : null;
        $title = $trip->trip_title;
        $stamp = now('Africa/Tripoli')->format('YmdHis');
        if ($trip->guide_license_number) {
            $this->notify("trip-cancel-guide-{$tripId}-{$stamp}", 'guide', $trip->guide_license_number, 'trip',
                "أُلغيت رحلة مسندة إليك",
                "أُلغيت رحلة {$title}، ولم تعد مكلّفاً بها.",
                '/dashboard/guide?tab=assigned_trips');
        }
        if ($vehicle?->driver_license_number) {
            $this->notify("trip-cancel-driver-{$tripId}-{$stamp}", 'driver', $vehicle->driver_license_number, 'trip',
                "أُلغيت رحلة لمركبتك",
                "أُلغيت رحلة {$title} (المركبة {$trip->vehicle_plate}).",
                '/dashboard/driver?tab=live_trip');
        }
        if ($vehicle?->contract_number) {
            $this->notify("trip-cancel-company-{$tripId}-{$stamp}", 'company', $vehicle->contract_number, 'trip',
                "أُلغيت رحلة لأسطولكم",
                "أُلغيت رحلة {$title} (المركبة {$trip->vehicle_plate}).",
                '/dashboard/transport?tab=trips');
        }
        $byTourist = [];
        foreach ($affectedBookings as $row) {
            $tid = (string) ($row->tourist_id ?? '');
            if ($tid === '') {
                continue;
            }
            $date = !empty($row->trip_date) ? substr((string) $row->trip_date, 0, 10) : null;
            $byTourist[$tid] ??= [];
            if ($date !== null && !in_array($date, $byTourist[$tid], true)) {
                $byTourist[$tid][] = $date;
            }
        }
        $weeklyRange = null;
        if ($bookingsTable === 'bookings_multi_day' && !empty($trip->start_date)) {
            $start = substr((string) $trip->start_date, 0, 10);
            $end = !empty($trip->end_date) ? substr((string) $trip->end_date, 0, 10) : $start;
            $weeklyRange = $start === $end ? "بتاريخ ({$start})" : "من ({$start}) إلى ({$end})";
        }
        foreach ($byTourist as $touristId => $dates) {
            sort($dates);
            $datePhrase = '';
            if ($bookingsTable === 'bookings_daily' && count($dates) > 0) {
                $datePhrase = ' ليوم (' . implode('، ', $dates) . ')';
            } elseif ($weeklyRange !== null) {
                $datePhrase = " المقررة {$weeklyRange}";
            }
            $this->notify("trip-cancel-{$tripId}-{$touristId}-{$stamp}", 'tourist', $touristId, 'trip',
                "أُلغيت رحلتك",
                "أُلغيت رحلة {$title}{$datePhrase}. تواصل مع الإدارة لاسترجاع المبلغ أو تغيير الموعد.",
                '/dashboard/tourist?tab=bookings');
        }
    }
}
