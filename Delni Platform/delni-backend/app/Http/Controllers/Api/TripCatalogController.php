<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Api\Concerns\ManagesTrips;
use App\Http\Controllers\Controller;
use App\Models\DailyTrip;
use App\Models\WeeklyTrip;
use App\Support\Actor;
use App\Support\ListInput;
use App\Models\TourGuide;
use App\Support\PhotoSlots;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Daily and weekly trips (replaces the bridge's /daily_trips and /weekly_trips).
 * Trips are never deleted: «إلغاء الرحلة» sets is_active = 0, stops new bookings and notifies everyone involved.
 * The response keeps the bridge's shape (title, images, gallery, days, stations, itinerary_steps, places, ...).
 */
class TripCatalogController extends Controller
{
    use JsonApiResponses, ManagesTrips;

    public const DAILY_CAPACITIES = [15, 25, 50];
    private const WEEK_DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
    private const DAILY_PHOTOS = ['/assets/dest-leptis-theater.jpg', '/assets/dest-leptis-arch.jpg', '/assets/dest-leptis-forum.jpg', '/assets/dest-leptis-coast.jpg', '/assets/hero-leptis.jpg'];
    private const WEEKLY_PHOTOS = ['/assets/dest-ubari-gaberoun.jpg', '/assets/dest-ubari-ummalmaa.jpg', '/assets/dest-acacus-arch.jpg', '/assets/dest-sahara-dunes.jpg', '/assets/dest-ubari.jpg'];

    /* ===================== Daily trips ===================== */

    // Public list shows active trips only; the admin dashboard asks for ?all=1
    public function dailyIndex(Request $request): JsonResponse
    {
        $query = DB::table('daily_trips as dt')
            ->leftJoin('tour_guides as g', 'dt.guide_license_number', '=', 'g.license_number')
            ->leftJoin('vehicles as v', 'dt.vehicle_plate', '=', 'v.plate_number')
            ->leftJoin('transportation_companies as tc', 'v.contract_number', '=', 'tc.contract_number')
            ->leftJoin('drivers as d', 'd.assigned_vehicle_plate', '=', 'v.plate_number')
            ->leftJoin('restaurants_cafes as r', 'dt.restaurant_id', '=', 'r.facility_id')
            ->select('dt.*', 'g.full_name as guide_name', 'g.phone_number as guide_phone', 'g.avatar as guide_avatar',
                'g.years_of_experience as guide_years', 'g.created_at as guide_since', 'g.verification_status as guide_status', 'g.price_per_day as guide_price_per_day', 'g.bio as guide_bio',
                'v.vehicle_type as vehicle_model', 'v.seating_capacity as vehicle_capacity', 'v.vehicle_image',
                'v.category as vehicle_category', 'v.daily_rate as vehicle_daily_rate', 'v.vehicle_status',
                'tc.company_name as transport_company_name', 'tc.phone_number as transport_company_phone', 'd.full_name as driver_name', 'd.phone_number as driver_phone',
                'd.driver_license_number', 'r.facility_name as restaurant_name', 'r.facility_type as restaurant_type',
                'r.city as restaurant_city', 'r.phone_number as restaurant_phone',
                PhotoSlots::column('restaurant', 'r.facility_id', 1, 'restaurant_image'), ...PhotoSlots::columns('daily', 'dt.daily_trip_id'))
            ->addSelect(TourGuide::languageFlags('g.license_number', 'guide_'))
            ->orderBy('dt.created_at')->orderBy('dt.daily_trip_id');
        // Visitors see active trips their guide has accepted
        if (!($request->boolean('all') && Actor::isAdmin())) {
            $query->where('dt.is_active', true)
                ->where(fn ($q) => $q->whereNull('dt.guide_approval_status')->orWhere('dt.guide_approval_status', DailyTrip::GUIDE_APPROVED));
            // ... and whose guide, driver and transport company are not restricted
            \App\Support\TripStaffing::onlyStaffed($query);
        }
        $trips = $query->get();
        $ids = $trips->pluck('daily_trip_id')->all();
        // Seats are counted per run date: each trip lists its next bookable dates with the seats left on each
        $models = DailyTrip::whereIn('daily_trip_id', $ids)->get()->keyBy('daily_trip_id');

        $stations = DB::table('daily_trip_stations')->whereIn('daily_trip_id', $ids)->orderBy('station_order')->get()->groupBy('daily_trip_id');
        $days = DB::table('daily_trip_days')->whereIn('daily_trip_id', $ids)->get()->groupBy('daily_trip_id');
        $places = $this->linkedPlaces('places_trip_daily', 'daily_trip_id', $ids);
        $stats = $this->tripStats('reviews_daily_trips', 'bookings_daily', 'daily_trip_id', $ids);

        $offers = $this->runningOffers('offers_daily_trips', 'daily_trip_id', 'percent_discount', $ids);
        $cities = $this->routeCitiesOf('daily_trip_cities', 'daily_trip_id', $ids);
        // Single days the admin called off (today onwards), so the dashboard can list them
        $cancelledDays = DB::table('daily_trip_cancelled_dates')->whereIn('daily_trip_id', $ids)
            ->where('cancelled_date', '>=', now('Africa/Tripoli')->toDateString())->orderBy('cancelled_date')->get()
            ->groupBy('daily_trip_id');
        $data = $trips->map(function ($dt) use ($stations, $days, $places, $stats, $models, $offers, $cities, $cancelledDays) {
            // Seats are per run date: the trip stays bookable while any open date (next 30 days) has a free seat
            // (a full date is closed on its own in the booking window)
            $openDates = $models[$dt->daily_trip_id]->openDates();
            $dt->available_seats = $openDates ? max(array_column($openDates, 'seats_left')) : 0;
            $dt->open_dates_count = count($openDates);
            $this->growGuideYears($dt);
            $tripStations = ($stations[$dt->daily_trip_id] ?? collect())->values();
            // Saturday-first week order (the database returns the rows in no fixed order)
            $tripDays = ($days[$dt->daily_trip_id] ?? collect())->pluck('day_of_week')
                ->sortBy(fn ($d) => array_search($d, self::WEEK_DAYS, true) === false ? 99 : array_search($d, self::WEEK_DAYS, true))
                ->values()->all();
            $itinerary = $tripStations->map(fn ($s) => [
                'time' => $s->station_time, 'title' => $s->station_title, 'desc' => $s->station_desc ?? '',
                'station_id' => $s->station_id, 'station_order' => $s->station_order,
                'station_title' => $s->station_title, 'station_time' => $s->station_time, 'station_desc' => $s->station_desc,
            ])->all();
            $tripPlaces = $places[$dt->daily_trip_id] ?? [];
            return (array) $dt + $this->photoView($dt, self::DAILY_PHOTOS) + $stats($dt->daily_trip_id) + [
                'title' => $dt->trip_title,
                'bus_capacity' => $dt->max_capacity,
                'days' => $tripDays,
                'recurring_days' => implode(',', $tripDays),
                'stations' => $tripStations->all(),
                'itinerary_steps' => $itinerary,
                'place_ids' => array_column($tripPlaces, 'place_id'),
                'places' => $tripPlaces,
                'active_offer' => $offers[$dt->daily_trip_id] ?? null,
                'route_cities' => $cities[$dt->daily_trip_id] ?? [],
                'destinations' => array_column($tripPlaces, 'place_name'),
                'open_dates' => $openDates,
                'blocked_dates' => $models[$dt->daily_trip_id]->guideBusyDates(),
                'cancelled_dates' => ($cancelledDays[$dt->daily_trip_id] ?? collect())
                    ->map(fn ($c) => ['date' => substr((string) $c->cancelled_date, 0, 10), 'reason' => $c->reason])->values()->all(),
                'next_trip_date' => $openDates[0]['date'] ?? null,
            ];
        })->values()->all();

        return $this->listResponse($this->typed($data));
    }

    // The next bookable run dates of one daily trip and the seats left on each (used by the booking form)
    public function dailyAvailability(string $tripId): JsonResponse
    {
        $trip = DailyTrip::find($tripId);
        if (!$trip || !$trip->is_active) {
            return $this->error('الرحلة اليومية غير متاحة للحجز', 404);
        }
        // Each date carries the discount of the offer running on it and the seat price after that discount
        $offers = DB::table('offers_daily_trips')->where('daily_trip_id', $tripId)->get(['start_date', 'end_date', 'percent_discount']);
        $dates = array_map(function ($d) use ($offers, $trip) {
            $discount = (float) $offers->filter(fn ($o) => substr((string) $o->start_date, 0, 10) <= $d['date'] && substr((string) $o->end_date, 0, 10) >= $d['date'])
                ->max('percent_discount');
            return $d + ['discount' => $discount, 'price' => round((float) $trip->price_per_seat * (1 - $discount / 100), 2)];
        }, $trip->openDates(DailyTrip::BOOKING_HORIZON_DAYS));
        // Dates the guide is away on a private trip are listed closed (shown crossed out), never bookable
        $dates = array_merge($dates, $trip->guideBusyDates());
        usort($dates, fn ($a, $b) => strcmp($a['date'], $b['date']));
        return response()->json(['success' => true, 'data' => $dates]);
    }

    public function saveDaily(Request $request): JsonResponse
    {
        $id = trim((string) ($request->input('daily_trip_id') ?: $request->input('id')));
        $existing = $id !== '' ? DB::table('daily_trips')->where('daily_trip_id', $id)->first() : null;
        if ($id !== '' && !$existing && !$request->boolean('isNew', true)) {
            return $this->error('الرحلة اليومية المحددة غير موجودة', 404);
        }
        if ($existing && $request->input('isNew') !== null && $request->boolean('isNew')) {
            return $this->error('رقم الرحلة اليومية مسجل مسبقاً لرحلة أخرى', 409);
        }
        $this->mergeAliases($request, [
            'trip_title' => ['trip_title', 'title'],
            'price_per_seat' => ['price_per_seat', 'price'],
            'max_capacity' => ['max_capacity', 'bus_capacity'],
        ]);

        $required = $existing ? 'sometimes|required' : 'required';
        $data = $this->validateArabic($request, [
            'trip_title' => "{$required}|string|max:200",
            'price_per_seat' => "{$required}|numeric|min:1",
            'max_capacity' => "{$required}|integer|in:" . implode(',', self::DAILY_CAPACITIES),
            'guide_license_number' => "{$required}|string|max:50",
            'departure_city' => 'nullable|string|max:100',
            'vehicle_plate' => 'nullable|string|max:30',
            'restaurant_id' => 'nullable|string|max:50',
            'is_active' => 'nullable|boolean',
            'recurring_days' => $existing ? 'nullable' : 'required',
        ], [
            'trip_title' => 'عنوان الرحلة', 'price_per_seat' => 'سعر المقعد',
            'max_capacity' => 'سعة الحافلة (15 أو 25 أو 50)', 'guide_license_number' => 'المرشد السياحي',
            'departure_city' => 'مدينة الانطلاق', 'recurring_days' => 'أيام الرحلة',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }

        $guide = $data['guide_license_number'] ?? $existing?->guide_license_number;
        $plate = $this->firstPlate($request) ?? null;
        $restaurant = $data['restaurant_id'] ?? null;
        if ($error = $this->referenceError(isset($data['guide_license_number']) ? $guide : null, $plate, $restaurant)) {
            return $this->error($error, 422);
        }

        $days = $request->has('recurring_days') ? ListInput::dayNames($request->input('recurring_days')) : null;
        if ($days !== null && (count($days) < 1 || count($days) > 2)) {
            return $this->error('يجب تحديد يوم أو يومين في الأسبوع لانطلاق الرحلة اليومية', 422);
        }

        // The vehicle must seat the whole bus capacity, and the guide / vehicle can't run another trip on the same weekdays
        $tripPlate = $plate ?? $existing?->vehicle_plate;
        $capacity = (int) ($data['max_capacity'] ?? $existing?->max_capacity);
        $runDays = $days ?? ($existing ? DB::table('daily_trip_days')->where('daily_trip_id', $existing->daily_trip_id)->pluck('day_of_week')->all() : []);
        if ($error = $this->capacityError($tripPlate, $capacity)
            ?? $this->scheduleConflict($guide, $tripPlate, null, null, $runDays ?: self::WEEK_DAYS, ['daily', $existing?->daily_trip_id])) {
            return $this->error($error, 422);
        }
        if ($existing && ($error = $this->strandedDailyBookings($existing->daily_trip_id, $days, $capacity,
            $existing->is_active && ($data['is_active'] ?? null) !== null && !$data['is_active']))) {
            return $this->error($error, 409);
        }
        // A new guide, or new days for the same guide, must suit the guide (leave, licence, working days)
        $stations = $this->stationRows($request);
        $routeCities = $this->routeCities($request);
        $placeIds = $this->placeIds($request);
        // A changed route must say why: the note goes to the guide, the driver and the booked tourists
        $routeChange = $this->routeChange('daily_trip_cities', 'daily_trip_id', $existing, $routeCities);
        $routeNote = trim((string) $request->input('route_change_note', ''));
        if ($routeChange && mb_strlen($routeNote) < 5) {
            return $this->error('تغيّر مسار الرحلة: اكتب سبب التغيير في حقل الملاحظة تحت مسار الرحلة (5 أحرف على الأقل)، ليصل للمرشد والسائق والسياح.', 422);
        }
        $routeNote = mb_substr($routeNote, 0, 500);
        $guideChanged = !$existing || $guide !== $existing->guide_license_number;
        $warning = null;
        // ... and a changed list of landmarks must stay within the guide's expertise
        if ($guide && ($guideChanged || $days !== null || $placeIds !== null)) {
            $tripPlaces = $placeIds ?? DB::table('places_trip_daily')->where('daily_trip_id', $existing?->daily_trip_id)->pluck('place_id')->all();
            [$error, $warning] = $this->guideFitness($guide, null, null, $runDays ?: self::WEEK_DAYS, $tripPlaces, false, true);
            if ($error) {
                return $this->error($error, 422);
            }
        }
        // A newly given vehicle must be in service, its company active and under contract (driver issues are warnings)
        if ($tripPlate && (!$existing || $tripPlate !== $existing->vehicle_plate)) {
            [$error, $vehicleWarning] = $this->vehicleFitness($tripPlate, null, null);
            if ($error) {
                return $this->error($error, 422);
            }
            $warning = $this->joinWarnings($warning, $vehicleWarning);
        }
        // Like weekly trips: a new trip, or a trip given to another guide, waits for that guide's acceptance before it is published
        $sentToGuide = $guide && $guideChanged;
        if (!$sentToGuide && $existing && $existing->guide_approval_status === DailyTrip::GUIDE_DECLINED) {
            return $this->error('اعتذر المرشد عن هذه الرحلة، يرجى اختيار مرشد آخر لها', 422);
        }

        $id = $id !== '' ? $id : $this->newTripId('DT');
        $values = $this->changed($data, ['trip_title', 'price_per_seat', 'departure_city']);
        if ($guide) {
            $values['guide_license_number'] = $guide;
        }
        if ($sentToGuide) {
            // The guide has 24 hours to answer (GuideReplyTimeout)
            $values['guide_approval_status'] = DailyTrip::GUIDE_PENDING;
            $values += \App\Support\GuideReplyTimeout::stamp();
        }
        if (isset($data['max_capacity'])) {
            $values['max_capacity'] = (int) $data['max_capacity'];
        }
        if (array_key_exists('is_active', $data) && $data['is_active'] !== null) {
            $values['is_active'] = (bool) $data['is_active'];
        }
        if ($plate) {
            $values['vehicle_plate'] = $plate;
        }
        if ($restaurant) {
            $values['restaurant_id'] = $restaurant;
        }
        $photos = $this->photoColumns($request, $id, self::DAILY_PHOTOS);
        if ($photos) {
            $values += $photos;
        } elseif (!$existing) {
            $values += array_combine(['photo_1', 'photo_2', 'photo_3', 'photo_4', 'photo_5'], self::DAILY_PHOTOS);
        }
        if (!$existing) {
            $values += ['departure_city' => 'طرابلس', 'is_active' => true];
        }

        // Pictures are rows of daily_trip_photos, not columns of the trip
        [$values, $photoRows] = PhotoSlots::split('daily', $values);
        DB::transaction(function () use ($id, $values, $photoRows, $existing, $days, $stations, $routeCities, $placeIds, $plate, $guide, $sentToGuide) {
            if (!$existing || $values) {
                $existing
                    ? DB::table('daily_trips')->where('daily_trip_id', $id)->update($values)
                    : DB::table('daily_trips')->insert($values + ['daily_trip_id' => $id]);
            }
            PhotoSlots::replace('daily', $id, $photoRows);
            $this->saveRouteCities('daily_trip_cities', 'daily_trip_id', $id, $routeCities);

            if ($days !== null) {
                DB::table('daily_trip_days')->where('daily_trip_id', $id)->delete();
                DB::table('daily_trip_days')->insert(array_map(fn ($d) => ['daily_trip_id' => $id, 'day_of_week' => $d], $days));
            }
            if ($stations !== null) {
                DB::table('daily_trip_stations')->where('daily_trip_id', $id)->delete();
                foreach ($stations as $i => $s) {
                    DB::table('daily_trip_stations')->insert([
                        'station_id' => "{$id}-ST-" . ($i + 1),
                        'daily_trip_id' => $id,
                        'station_order' => $i + 1,
                        'station_title' => mb_substr(trim((string) ($s['title'] ?? $s['station_title'] ?? $s['station_name'] ?? '')) ?: 'محطة ' . ($i + 1), 0, 150),
                        'station_time' => mb_substr(trim((string) ($s['time'] ?? $s['station_time'] ?? $s['arrival_time'] ?? '')) ?: '09:00 ص', 0, 30),
                        'station_desc' => trim((string) ($s['desc'] ?? $s['station_desc'] ?? $s['description'] ?? '')) ?: null,
                    ]);
                }
            }
            if ($placeIds !== null) {
                DB::table('places_trip_daily')->where('daily_trip_id', $id)->delete();
                DB::table('places_trip_daily')->insert(array_map(fn ($p) => ['daily_trip_id' => $id, 'place_id' => $p], $placeIds));
            }
            $title = $values['trip_title'] ?? $existing->trip_title;
            if ($sentToGuide) {
                $round = preg_replace('/\D+/', '', (string) ($values['guide_requested_at'] ?? '')) ?: now('Africa/Tripoli')->format('YmdHis');
                // The driver and the company are told once the guide accepts (dailyGuideResponse)
                $this->notify("guide-daily-request-{$id}-{$guide}-{$round}", 'guide', $guide, 'trip',
                    "رحلة يومية بانتظار موافقتك",
                    "{$title}. لن تُنشر للسياح قبل موافقتك.",
                    '/dashboard/guide?tab=assigned_trips');
            } elseif (($existing->guide_approval_status ?? DailyTrip::GUIDE_APPROVED) === DailyTrip::GUIDE_APPROVED) {
                $this->notifyAssignment($id, $title, 'رحلة يومية', null, $plate, $existing);
            }
        });

        $message = $sentToGuide ? 'تم حفظ الرحلة اليومية وإرسالها للمرشد؛ تُنشر للسياح بعد موافقته' : 'تم حفظ الرحلة اليومية ومحطاتها بنجاح';
        if ($routeChange) {
            $told = $this->notifyRouteChange('daily', $id, $routeChange[0], $routeChange[1], $routeNote);
            $message .= $told > 0 ? "، وأُرسل إشعار تغيير المسار إلى {$told} من المرشد والسائق وشركة النقل والسياح" : '، ولا يوجد مرشد أو سائق أو شركة نقل أو حجوزات قادمة لإشعارهم بتغيير المسار';
        }
        return response()->json(['success' => true, 'message' => $warning ? "{$message}. {$warning}" : $message, 'warning' => $warning,
            'trip_id' => $id, 'data' => $this->findTrip('daily', $id)], 201);
    }

    public function cancelDaily(string $tripId): JsonResponse
    {
        return $this->cancel('daily_trips', 'daily_trip_id', 'bookings_daily', $tripId, 'الرحلة اليومية');
    }

    // Cancel a single run date of a daily trip without stopping the rest of its schedule
    public function cancelDailyDate(Request $request, string $tripId): JsonResponse
    {
        $data = $this->validateArabic($request, [
            'date' => 'required|date',
            'reason' => 'nullable|string|max:500',
        ], ['date' => 'تاريخ اليوم', 'reason' => 'سبب الإلغاء']);
        if ($data instanceof JsonResponse) {
            return $data;
        }

        $trip = DB::table('daily_trips')->where('daily_trip_id', $tripId)->first();
        if (!$trip) {
            return $this->error('الرحلة اليومية غير موجودة', 404);
        }
        if (!$trip->is_active) {
            return $this->error('الرحلة اليومية ملغاة مسبقاً', 409);
        }

        $date = substr((string) $data['date'], 0, 10);
        $today = now('Africa/Tripoli')->toDateString();
        if ($date < $today) {
            return $this->error('لا يمكن إلغاء تاريخ مضى', 422);
        }
        // Only a day the trip actually runs on can be called off
        $norm = fn ($d) => str_replace(['إ', 'أ', 'آ'], 'ا', trim((string) $d));
        $runDays = DB::table('daily_trip_days')->where('daily_trip_id', $tripId)->pluck('day_of_week')->map($norm)->all();
        $dayName = \App\Models\DailyTrip::DAY_NAMES[\Carbon\Carbon::parse($date)->dayOfWeek] ?? '';
        if ($runDays && !in_array($norm($dayName), $runDays, true)) {
            return $this->error("الرحلة لا تنطلق يوم {$dayName}، فلا يوجد موعد لإلغائه في هذا التاريخ", 422);
        }
        if (DB::table('daily_trip_cancelled_dates')->where('daily_trip_id', $tripId)->where('cancelled_date', $date)->exists()) {
            return $this->error("تم إلغاء يوم ({$date}) لهذه الرحلة مسبقاً", 409);
        }

        if ($date === $today && $this->vehicleOnTheRoad($trip->vehicle_plate)) {
            return $this->error('الحافلة انطلقت في رحلة اليوم، فلا يمكن إلغاء هذا الموعد. تواصل مع السائق أو انتظر انتهاء الرحلة.', 409);
        }

        // Travellers already checked in for today's run have travelled: their day is not called off afterwards
        if (DB::table('bookings_daily')->where('daily_trip_id', $tripId)->where('trip_date', $date)->where('attended', true)->exists()) {
            return $this->error('سُجّل حضور ركاب في هذا الموعد، فلا يمكن إلغاؤه.', 409);
        }

        $reason = trim((string) ($data['reason'] ?? ''));
        $affectedCount = 0;

        DB::transaction(function () use ($tripId, $trip, $date, $reason, &$affectedCount) {
            DB::table('daily_trip_cancelled_dates')->insert([
                'daily_trip_id' => $tripId,
                'cancelled_date' => $date,
                'reason' => $reason !== '' ? $reason : null,
                'created_at' => now('Africa/Tripoli')->format('Y-m-d H:i:s'),
            ]);

            $affectedQuery = DB::table('bookings_daily')
                ->where('daily_trip_id', $tripId)
                ->where('trip_date', $date)
                ->where('booking_status', 'not like', 'ملغ%');
            $touristIds = (clone $affectedQuery)->distinct()->pluck('tourist_id')->all();
            $affectedCount = (clone $affectedQuery)->count();
            $affectedQuery->update(['booking_status' => BookingController::CANCELLED_BY_ADMIN]);

            $stamp = now('Africa/Tripoli')->format('YmdHis');
            $reasonSuffix = $reason !== '' ? " — السبب: {$reason}" : '';
            $title = $trip->trip_title;

            if ($trip->guide_license_number) {
                $this->notify("trip-cancel-date-guide-{$tripId}-{$date}-{$stamp}", 'guide', $trip->guide_license_number, 'trip',
                    "أُلغي موعد رحلة",
                    "{$title} يوم {$date}{$reasonSuffix}.",
                    '/dashboard/guide?tab=assigned_trips');
            }
            $vehicle = $trip->vehicle_plate
                ? DB::table('vehicles as v')->leftJoin('drivers as d', 'd.assigned_vehicle_plate', '=', 'v.plate_number')
                    ->where('v.plate_number', $trip->vehicle_plate)->first(['d.driver_license_number', 'v.contract_number'])
                : null;
            if ($vehicle?->driver_license_number) {
                $this->notify("trip-cancel-date-driver-{$tripId}-{$date}-{$stamp}", 'driver', $vehicle->driver_license_number, 'trip',
                    "أُلغي موعد رحلة",
                    "{$title} يوم {$date}{$reasonSuffix}.",
                    '/dashboard/driver?tab=live_trip');
            }
            // The transport company is told too, as when the whole trip is cancelled
            if ($vehicle?->contract_number) {
                $this->notify("trip-cancel-date-company-{$tripId}-{$date}-{$stamp}", 'company', $vehicle->contract_number, 'trip',
                    "أُلغي موعد رحلة لأسطولكم",
                    "{$title} يوم {$date} (المركبة {$trip->vehicle_plate}){$reasonSuffix}.",
                    '/dashboard/transport?tab=trips');
            }
            foreach ($touristIds as $touristId) {
                $this->notify("trip-cancel-date-{$tripId}-{$date}-{$touristId}-{$stamp}", 'tourist', $touristId, 'trip',
                    "أُلغيت رحلتك يوم {$date}",
                    "{$title}{$reasonSuffix}. تواصل مع الإدارة لاسترجاع المبلغ أو تغيير الموعد.",
                    '/dashboard/tourist?tab=bookings');
            }
        });

        return response()->json([
            'success' => true,
            'message' => "تم إلغاء يوم ({$date}) للرحلة اليومية وإشعار المحجوزين ({$affectedCount} حجوزات).",
        ]);
    }

    /* ===================== Multi-day trips ===================== */

    public function weeklyIndex(Request $request): JsonResponse
    {
        $query = DB::table('multi_day_trips as wt')
            ->leftJoin('tour_guides as g', 'wt.guide_license_number', '=', 'g.license_number')
            ->leftJoin('vehicles as v', 'wt.vehicle_plate', '=', 'v.plate_number')
            ->leftJoin('transportation_companies as tc', 'v.contract_number', '=', 'tc.contract_number')
            ->leftJoin('drivers as d', 'd.assigned_vehicle_plate', '=', 'v.plate_number')
            ->select('wt.*', 'g.full_name as guide_name', 'g.phone_number as guide_phone', 'g.avatar as guide_avatar',
                'g.years_of_experience as guide_years', 'g.created_at as guide_since', 'g.verification_status as guide_status', 'g.price_per_day as guide_price_per_day', 'g.bio as guide_bio',
                'v.vehicle_type as vehicle_model', 'v.seating_capacity as vehicle_capacity', 'v.vehicle_image',
                'v.category as vehicle_category', 'v.daily_rate as vehicle_daily_rate', 'v.vehicle_status',
                'tc.company_name as transport_company_name', 'tc.phone_number as transport_company_phone', 'd.full_name as driver_name', 'd.phone_number as driver_phone',
                'd.driver_license_number', ...PhotoSlots::columns('weekly', 'wt.weekly_trip_id'))
            ->addSelect(TourGuide::languageFlags('g.license_number', 'guide_'))
            ->orderBy('wt.created_at')->orderBy('wt.weekly_trip_id');
        // Visitors see published trips that have not ended yet
        if (!($request->boolean('all') && Actor::isAdmin())) {
            $query->where('wt.is_active', true)
                ->where('wt.end_date', '>=', now('Africa/Tripoli')->toDateString())
                ->where(fn ($q) => $q->whereNull('wt.guide_approval_status')->orWhere('wt.guide_approval_status', WeeklyTrip::GUIDE_APPROVED));
            \App\Support\TripStaffing::onlyStaffed($query);
        }
        $trips = $query->get();
        $ids = $trips->pluck('weekly_trip_id')->all();

        $stations = DB::table('multi_day_trip_stations')->whereIn('weekly_trip_id', $ids)
            ->orderBy('day_number')->orderBy('station_order')->get()->groupBy('weekly_trip_id');
        $places = $this->linkedPlaces('places_trip_multi_day', 'weekly_trip_id', $ids);
        $hotels = DB::table('hotels_trip_multi_day as j')->join('hotels as h', 'j.hotel_id', '=', 'h.hotel_id')
            ->whereIn('j.weekly_trip_id', $ids)
            ->get(['j.weekly_trip_id', 'h.hotel_id', 'h.hotel_name', 'h.city', 'h.star_rating', PhotoSlots::column('hotel', 'h.hotel_id')])->groupBy('weekly_trip_id');
        $restaurants = DB::table('restaurants_trip_multi_day as j')->join('restaurants_cafes as r', 'j.facility_id', '=', 'r.facility_id')
            ->whereIn('j.weekly_trip_id', $ids)
            ->get(['j.weekly_trip_id', 'r.facility_id', 'r.facility_name', 'r.city', 'r.facility_type', PhotoSlots::column('restaurant', 'r.facility_id')])->groupBy('weekly_trip_id');
        $stats = $this->tripStats('reviews_multi_day_trips', 'bookings_multi_day', 'weekly_trip_id', $ids);

        $offers = $this->runningOffers('offers_multi_day_trips', 'weekly_trip_id', 'discount_percentage', $ids);
        $cities = $this->routeCitiesOf('multi_day_trip_cities', 'weekly_trip_id', $ids);
        $data = $trips->map(function ($wt) use ($stations, $places, $hotels, $restaurants, $stats, $offers, $cities) {
            $this->growGuideYears($wt);
            $tripStations = ($stations[$wt->weekly_trip_id] ?? collect())->values();
            $itinerary = $tripStations->map(fn ($s) => [
                'time' => 'اليوم ' . $s->day_number, 'title' => $s->station_title, 'desc' => $s->station_desc ?? '',
                'station_id' => $s->station_id, 'station_order' => $s->station_order, 'day_number' => $s->day_number,
                'station_title' => $s->station_title, 'station_desc' => $s->station_desc,
            ])->all();
            $tripPlaces = $places[$wt->weekly_trip_id] ?? [];
            $tripHotels = ($hotels[$wt->weekly_trip_id] ?? collect())->map(fn ($h) => (array) $h)->values()->all();
            $tripRestaurants = ($restaurants[$wt->weekly_trip_id] ?? collect())->map(fn ($r) => (array) $r)->values()->all();
            return (array) $wt + $this->photoView($wt, self::WEEKLY_PHOTOS) + $stats($wt->weekly_trip_id) + [
                'title' => $wt->trip_title,
                'stations' => $tripStations->all(),
                'itinerary_steps' => $itinerary,
                'place_ids' => array_column($tripPlaces, 'place_id'),
                'places' => $tripPlaces,
                'active_offer' => $offers[$wt->weekly_trip_id] ?? null,
                'route_cities' => $cities[$wt->weekly_trip_id] ?? [],
                'destinations' => array_column($tripPlaces, 'place_name'),
                'hotel_ids' => array_column($tripHotels, 'hotel_id'),
                'hotels' => $tripHotels,
                'restaurant_ids' => array_column($tripRestaurants, 'facility_id'),
                'restaurants' => $tripRestaurants,
                'restaurant_id' => $tripRestaurants[0]['facility_id'] ?? null,
                'restaurant_name' => $tripRestaurants[0]['facility_name'] ?? null,
            ];
        })->values()->all();

        return $this->listResponse($this->typed($data));
    }

    public function saveWeekly(Request $request): JsonResponse
    {
        $id = trim((string) ($request->input('weekly_trip_id') ?: $request->input('id')));
        $existing = $id !== '' ? DB::table('multi_day_trips')->where('weekly_trip_id', $id)->first() : null;
        if ($id !== '' && !$existing && !$request->boolean('isNew', true)) {
            return $this->error('الرحلة متعددة الأيام المحددة غير موجودة', 404);
        }
        if ($existing && $request->input('isNew') !== null && $request->boolean('isNew')) {
            return $this->error('رقم الرحلة متعددة الأيام مسجل مسبقاً لرحلة أخرى', 409);
        }
        $this->mergeAliases($request, [
            'trip_title' => ['trip_title', 'title'],
            'seat_per_price' => ['seat_per_price', 'price'],
        ]);

        $required = $existing ? 'sometimes|required' : 'required';
        $data = $this->validateArabic($request, [
            'trip_title' => "{$required}|string|max:200",
            'seat_per_price' => "{$required}|numeric|min:1",
            'max_capacity' => "{$required}|integer|min:1|max:100",
            'guide_license_number' => "{$required}|string|max:50",
            'start_date' => "{$required}|date|after_or_equal:2020-01-01|before:2100-01-01" . ($existing ? '' : '|after_or_equal:today'),
            'end_date' => "{$required}|date|before:2100-01-01",
            'departure_city' => 'nullable|string|max:100',
            'vehicle_plate' => 'nullable|string|max:30',
            'is_active' => 'nullable|boolean',
            'hotel_ids' => 'nullable|array',
            'restaurant_ids' => 'nullable|array',
            'restaurant_id' => 'nullable|string|max:50',
        ], [
            'trip_title' => 'عنوان الرحلة', 'seat_per_price' => 'سعر المقعد', 'max_capacity' => 'سعة الرحلة',
            'guide_license_number' => 'المرشد السياحي', 'start_date' => 'تاريخ البداية', 'end_date' => 'تاريخ النهاية',
            'departure_city' => 'مدينة الانطلاق',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $start = $data['start_date'] ?? (string) $existing?->start_date;
        $end = $data['end_date'] ?? (string) $existing?->end_date;
        // A weekly trip lasts more than one day (the table requires end_date > start_date)
        if (substr($end, 0, 10) <= substr($start, 0, 10)) {
            return $this->error('تاريخ نهاية الرحلة متعددة الأيام يجب أن يكون بعد تاريخ بدايتها (الرحلة تمتد يومين على الأقل)', 422);
        }

        $guide = $data['guide_license_number'] ?? $existing?->guide_license_number;
        $plate = $this->firstPlate($request);
        if ($error = $this->referenceError(isset($data['guide_license_number']) ? $guide : null, $plate)) {
            return $this->error($error, 422);
        }
        $tripPlate = $plate ?? $existing?->vehicle_plate;
        $capacity = (int) ($data['max_capacity'] ?? $existing?->max_capacity);
        if ($error = $this->capacityError($tripPlate, $capacity)
            ?? $this->scheduleConflict($guide, $tripPlate, substr($start, 0, 10), substr($end, 0, 10), null, ['weekly', $existing?->weekly_trip_id])) {
            return $this->error($error, 422);
        }
        // Tourists booked these dates and these seats: they are not changed under them
        if ($existing) {
            $sold = (int) DB::table('bookings_multi_day')->where('weekly_trip_id', $existing->weekly_trip_id)
                ->where('booking_status', 'not like', 'ملغ%')->sum('number_of_seats');
            if ($sold > 0 && substr((string) $existing->end_date, 0, 10) >= now('Africa/Tripoli')->toDateString()) {
                if (substr($start, 0, 10) !== substr((string) $existing->start_date, 0, 10) || substr($end, 0, 10) !== substr((string) $existing->end_date, 0, 10)) {
                    return $this->error("لا يمكن تغيير موعد الرحلة لأن فيها {$sold} مقعداً محجوزاً على الموعد الحالي. ألغِ الرحلة ليصل إشعار للسياح، ثم أنشئ رحلة بالموعد الجديد.", 409);
                }
                if ($capacity < $sold) {
                    return $this->error("لا يمكن جعل سعة الرحلة {$capacity}: بيع منها {$sold} مقعداً.", 409);
                }
                if ($existing->is_active && ($data['is_active'] ?? null) !== null && !$data['is_active']) {
                    return $this->error('على هذه الرحلة حجوزات قائمة. أوقفها من زر «إلغاء الرحلة» ليصل إشعار للسياح.', 409);
                }
            }
        }
        // A new guide, or new dates for the same guide, must suit the guide (leave, licence, working days)
        $warning = null;
        $datesChanged = isset($data['start_date']) || isset($data['end_date']);
        $newPlaces = $this->placeIds($request);
        if ($guide && (!$existing || $guide !== $existing->guide_license_number || $datesChanged || $newPlaces !== null)) {
            $tripPlaces = $newPlaces ?? DB::table('places_trip_multi_day')->where('weekly_trip_id', $existing?->weekly_trip_id)->pluck('place_id')->all();
            [$error, $warning] = $this->guideFitness($guide, substr($start, 0, 10), substr($end, 0, 10), null, $tripPlaces, false, true);
            if ($error) {
                return $this->error($error, 422);
            }
        }

        if ($tripPlate && (!$existing || $tripPlate !== $existing->vehicle_plate || $datesChanged)) {
            [$error, $vehicleWarning] = $this->vehicleFitness($tripPlate, substr($start, 0, 10), substr($end, 0, 10));
            if ($error) {
                return $this->error($error, 422);
            }
            $warning = $this->joinWarnings($warning, $vehicleWarning);
        }

        $id = $id !== '' ? $id : $this->newTripId('WT');
        $values = $this->changed($data, ['trip_title', 'seat_per_price', 'start_date', 'end_date', 'departure_city']);
        if ($guide) {
            $values['guide_license_number'] = $guide;
        }
        if (isset($data['max_capacity'])) {
            $values['max_capacity'] = (int) $data['max_capacity'];
        }
        if (array_key_exists('is_active', $data) && $data['is_active'] !== null) {
            $values['is_active'] = (bool) $data['is_active'];
        }
        if ($plate) {
            $values['vehicle_plate'] = $plate;
        }
        // A new trip, or a trip given to another guide, waits for that guide's acceptance before it is published
        $sentToGuide = !$existing || ($guide && $guide !== $existing->guide_license_number);
        if ($sentToGuide) {
            // The guide has 24 hours to answer (GuideReplyTimeout)
            $values['guide_approval_status'] = WeeklyTrip::GUIDE_PENDING;
            $values += \App\Support\GuideReplyTimeout::stamp();
        } elseif ($existing->guide_approval_status === WeeklyTrip::GUIDE_DECLINED) {
            return $this->error('اعتذر المرشد عن هذه الرحلة، يرجى اختيار مرشد آخر لها', 422);
        }
        $photos = $this->photoColumns($request, $id, self::WEEKLY_PHOTOS);
        if ($photos) {
            $values += $photos;
        } elseif (!$existing) {
            $values += array_combine(['photo_1', 'photo_2', 'photo_3', 'photo_4', 'photo_5'], self::WEEKLY_PHOTOS);
        }
        if (!$existing) {
            $values += ['departure_city' => 'طرابلس', 'is_active' => true];
        }

        $stations = $this->stationRows($request);
        // One station per trip day: a trip from the 12th to the 16th has exactly 5 stations
        $days = (int) round((strtotime(substr($end, 0, 10)) - strtotime(substr($start, 0, 10))) / 86400) + 1;
        if ($stations !== null && count($stations) > 0 && count($stations) !== $days) {
            return $this->error("عدد محطات الرحلة متعددة الأيام يجب أن يساوي عدد أيامها ({$days} أيام = {$days} محطات)، والمرسل " . count($stations) . ' محطات.', 422);
        }
        $placeIds = $this->placeIds($request);
        $routeCities = $this->routeCities($request);
        // A changed route must say why: the note goes to the guide, the driver and the booked tourists
        $routeChange = $this->routeChange('multi_day_trip_cities', 'weekly_trip_id', $existing, $routeCities);
        $routeNote = trim((string) $request->input('route_change_note', ''));
        if ($routeChange && mb_strlen($routeNote) < 5) {
            return $this->error('تغيّر مسار الرحلة: اكتب سبب التغيير في حقل الملاحظة تحت مسار الرحلة (5 أحرف على الأقل)، ليصل للمرشد والسائق والسياح.', 422);
        }
        $routeNote = mb_substr($routeNote, 0, 500);
        $hotelIds = $request->has('hotel_ids') || $request->has('hotel_id')
            ? DB::table('hotels')->whereIn('hotel_id', (array) ($request->input('hotel_ids') ?? [$request->input('hotel_id')]))->pluck('hotel_id')->all()
            : null;
        $restaurantIds = $request->has('restaurant_ids') || $request->has('restaurant_id')
            ? DB::table('restaurants_cafes')->whereIn('facility_id', array_filter((array) ($request->input('restaurant_ids') ?? [$request->input('restaurant_id')])))->pluck('facility_id')->all()
            : null;

        [$values, $photoRows] = PhotoSlots::split('weekly', $values);
        DB::transaction(function () use ($id, $values, $photoRows, $existing, $stations, $routeCities, $placeIds, $hotelIds, $restaurantIds, $plate, $guide, $sentToGuide) {
            if (!$existing || $values) {
                $existing
                    ? DB::table('multi_day_trips')->where('weekly_trip_id', $id)->update($values)
                    : DB::table('multi_day_trips')->insert($values + ['weekly_trip_id' => $id]);
            }
            $this->saveRouteCities('multi_day_trip_cities', 'weekly_trip_id', $id, $routeCities);
            PhotoSlots::replace('weekly', $id, $photoRows);

            if ($stations !== null) {
                DB::table('multi_day_trip_stations')->where('weekly_trip_id', $id)->delete();
                foreach ($stations as $i => $s) {
                    $time = (string) ($s['time'] ?? $s['arrival_time'] ?? '');
                    $day = (int) ($s['day_number'] ?? (preg_match('/\d+/', $time, $m) ? $m[0] : 1)) ?: 1;
                    DB::table('multi_day_trip_stations')->insert([
                        'station_id' => "{$id}-WST-" . ($i + 1),
                        'weekly_trip_id' => $id,
                        'station_order' => $i + 1,
                        'day_number' => $day,
                        'station_title' => mb_substr(trim((string) ($s['title'] ?? $s['station_title'] ?? $s['station_name'] ?? '')) ?: 'محطة ' . ($i + 1), 0, 200),
                        'station_desc' => trim((string) ($s['desc'] ?? $s['station_desc'] ?? $s['description'] ?? '')) ?: null,
                    ]);
                }
            }
            foreach ([['places_trip_multi_day', 'place_id', $placeIds], ['hotels_trip_multi_day', 'hotel_id', $hotelIds], ['restaurants_trip_multi_day', 'facility_id', $restaurantIds]] as [$table, $column, $list]) {
                if ($list !== null) {
                    DB::table($table)->where('weekly_trip_id', $id)->delete();
                    DB::table($table)->insert(array_map(fn ($v) => ['weekly_trip_id' => $id, $column => $v], array_values(array_unique($list))));
                }
            }
            $title = $values['trip_title'] ?? $existing->trip_title;
            if ($sentToGuide) {
                $round = preg_replace('/\D+/', '', (string) ($values['guide_requested_at'] ?? '')) ?: now('Africa/Tripoli')->format('YmdHis');
                // The driver and the company are told once the guide accepts (weeklyGuideResponse)
                $this->notify("guide-weekly-request-{$id}-{$guide}-{$round}", 'guide', $guide, 'trip',
                    "رحلة متعددة الأيام بانتظار موافقتك",
                    "{$title}. لن تُنشر للسياح قبل موافقتك.",
                    '/dashboard/guide?tab=assigned_trips');
            } elseif (($existing->guide_approval_status ?? WeeklyTrip::GUIDE_APPROVED) === WeeklyTrip::GUIDE_APPROVED) {
                $this->notifyAssignment($id, $title, 'رحلة متعددة الأيام', null, $plate, $existing);
            }
        });

        $message = $sentToGuide
            ? 'تم حفظ الرحلة متعددة الأيام وإرسالها للمرشد؛ تُنشر للسياح بعد موافقته'
            : 'تم حفظ تعديلات الرحلة متعددة الأيام بنجاح';
        if ($routeChange) {
            $told = $this->notifyRouteChange('weekly', $id, $routeChange[0], $routeChange[1], $routeNote);
            $message .= $told > 0 ? "، وأُرسل إشعار تغيير المسار إلى {$told} من المرشد والسائق وشركة النقل والسياح" : '، ولا يوجد مرشد أو سائق أو شركة نقل أو حجوزات قادمة لإشعارهم بتغيير المسار';
        }
        return response()->json(['success' => true, 'message' => $warning ? "{$message}. {$warning}" : $message, 'warning' => $warning,
            'trip_id' => $id, 'data' => $this->findTrip('weekly', $id)], 201);
    }

    // The trip's guide accepts (the trip is published, driver and company notified) or declines (the admin chooses another guide)
    public function dailyGuideResponse(Request $request, string $tripId): JsonResponse
    {
        return $this->guideResponse($request, 'daily', $tripId);
    }

    public function weeklyGuideResponse(Request $request, string $tripId): JsonResponse
    {
        return $this->guideResponse($request, 'weekly', $tripId);
    }

    private function guideResponse(Request $request, string $kind, string $tripId): JsonResponse
    {
        [$table, $key, $label] = $kind === 'daily' ? ['daily_trips', 'daily_trip_id', 'اليومية'] : ['multi_day_trips', 'weekly_trip_id', 'متعددة الأيام'];
        $data = $this->validateArabic($request, [
            'license_number' => 'required|string|max:50',
            'decision' => 'required|string|in:accept,decline',
            'reason' => 'nullable|string|max:500',
        ], ['license_number' => 'رقم ترخيص المرشد', 'decision' => 'القرار', 'reason' => 'سبب الاعتذار']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        // A request left unanswered for 24 hours is taken back before the answer is read
        \App\Support\GuideReplyTimeout::run();
        $trip = DB::table("{$table} as t")->leftJoin('tour_guides as g', 't.guide_license_number', '=', 'g.license_number')
            ->where("t.{$key}", $tripId)->first(['t.*', 'g.full_name as guide_name']);
        if (!$trip) {
            return $this->error("الرحلة {$label} غير موجودة", 404);
        }
        if ($trip->guide_license_number !== $data['license_number']) {
            return $this->error('هذه الرحلة ليست مسندة إليك', 403);
        }
        if (!empty($trip->guide_reply_expired)) {
            return $this->error('انتهت مهلة الرد على هذه الرحلة (24 ساعة)، وأُعيدت إلى الإدارة لتسندها إلى مرشد آخر', 409);
        }
        if ($trip->guide_approval_status !== WeeklyTrip::GUIDE_PENDING) {
            return $this->error('تم الرد على هذه الرحلة مسبقاً', 409);
        }

        $accepted = $data['decision'] === 'accept';
        $round = preg_replace('/\D+/', '', (string) ($trip->guide_requested_at ?? '')) ?: now('Africa/Tripoli')->format('YmdHis');
        $answered = DB::transaction(function () use ($table, $key, $label, $kind, $tripId, $trip, $accepted, $data, $round) {
            // Only a request still waiting for this guide is answered: of two answers sent together, the first one counts
            if (!DB::table($table)->where($key, $tripId)->where('guide_approval_status', WeeklyTrip::GUIDE_PENDING)
                ->where('guide_license_number', $trip->guide_license_number)
                ->update(['guide_approval_status' => $accepted ? WeeklyTrip::GUIDE_APPROVED : WeeklyTrip::GUIDE_DECLINED])) {
                return false;
            }
            $guideName = $trip->guide_name ?: $trip->guide_license_number;
            if ($accepted) {
                $this->notify("admin-{$kind}-guide-ok-{$tripId}-{$trip->guide_license_number}-{$round}", 'admin', null, 'trip',
                    "وافق المرشد على رحلة",
                    "{$guideName} وافق على {$trip->trip_title}، وأصبحت متاحة للحجز.",
                    '/dashboard/admin?tab=trips');
                // Same wording as when the admin assigns the trip ("رحلة يومية" / "رحلة متعددة الأيام")
                $this->notifyAssignment($tripId, $trip->trip_title, $kind === 'daily' ? 'رحلة يومية' : 'رحلة متعددة الأيام', null, $trip->vehicle_plate, null);
            } else {
                $reason = trim((string) ($data['reason'] ?? ''));
                // Opens this trip's edit window; repeated daily (same key) until it has another guide
                $this->notify(\App\Support\TripStaffing::guideKey($kind, $tripId, $trip->guide_license_number, $trip->guide_requested_at ?? null), 'admin', null, 'trip',
                    "اعتذر مرشد عن رحلة",
                    "{$guideName} اعتذر عن {$trip->trip_title}" . ($reason !== '' ? ": {$reason}" : '') . ". اضغط هنا لتعيين مرشد آخر.",
                    \App\Support\TripStaffing::link($kind, $tripId));
            }
            return true;
        });
        if (!$answered) {
            return $this->error('تم الرد على هذه الرحلة مسبقاً', 409);
        }

        return response()->json(['success' => true,
            'message' => $accepted ? 'تم قبول الرحلة، وأصبحت منشورة للسياح' : 'تم تسجيل اعتذارك وإبلاغ الإدارة',
            'data' => $this->findTrip($kind, $tripId)]);
    }

    public function cancelWeekly(string $tripId): JsonResponse
    {
        return $this->cancel('multi_day_trips', 'weekly_trip_id', 'bookings_multi_day', $tripId, 'الرحلة متعددة الأيام');
    }

    /* ===================== Helpers ===================== */

    private function cancel(string $table, string $key, string $bookingsTable, string $tripId, string $label): JsonResponse
    {
        $trip = DB::table($table)->where($key, $tripId)->first();
        if (!$trip) {
            return $this->error("{$label} غير موجودة", 404);
        }
        if (!$trip->is_active) {
            return $this->error("{$label} ملغاة مسبقاً", 409);
        }
        $today = now('Africa/Tripoli')->toDateString();
        $runsToday = $table === 'daily_trips'
            ? ($daily = \App\Models\DailyTrip::find($tripId)) && $daily->runsOn(now('Africa/Tripoli')) && !$daily->dateCancelledOn($today)
            : substr((string) $trip->start_date, 0, 10) <= $today && substr((string) $trip->end_date, 0, 10) >= $today;
        if ($runsToday && $this->vehicleOnTheRoad($trip->vehicle_plate)) {
            return $this->error('الحافلة في الطريق الآن في هذه الرحلة، فلا يمكن إلغاؤها قبل أن يُنهيها السائق.', 409);
        }
        DB::transaction(function () use ($table, $key, $tripId, $trip, $bookingsTable) {
            DB::table($table)->where($key, $tripId)->update(['is_active' => false]);
            // The bookings still ahead are cancelled too (a paid one is refunded at the office: the admin sees it as paid + cancelled)
            // Travellers already checked in have travelled: their bookings stay as they are
            $ahead = DB::table($bookingsTable)->where($key, $tripId)->where('booking_status', 'not like', 'ملغ%')
                ->where(fn ($q) => $q->whereNull('attended')->orWhere('attended', false));
            if ($bookingsTable === 'bookings_daily') {
                $today = now('Africa/Tripoli')->toDateString();
                $ahead->where(fn ($q) => $q->whereNull('trip_date')->orWhere('trip_date', '>=', $today));
            }
            $affected = (clone $ahead)->get([
                'tourist_id',
                $bookingsTable === 'bookings_daily' ? 'trip_date' : DB::raw('NULL as trip_date'),
            ]);
            $this->notifyCancellation($tripId, $trip, $bookingsTable, $key, $affected);
            $ahead->update(['booking_status' => BookingController::CANCELLED_BY_ADMIN]);
        });
        return response()->json(['success' => true, 'message' => "تم إلغاء {$label} وحجوزاتها القادمة، وإشعار المرشد والسائق والشركة والسياح المحجوزين."]);
    }

    private function findTrip(string $kind, string $id): ?array
    {
        $request = Request::create('/', 'GET', ['all' => 1]);
        $list = $kind === 'daily' ? $this->dailyIndex($request) : $this->weeklyIndex($request);
        $key = $kind === 'daily' ? 'daily_trip_id' : 'weekly_trip_id';
        return collect($list->getData(true)['data'])->firstWhere($key, $id);
    }

    private function firstPlate(Request $request): ?string
    {
        $plate = $request->input('vehicle_plate');
        if (!$plate && is_array($request->input('vehicle_plates'))) {
            $plate = $request->input('vehicle_plates')[0] ?? null;
        }
        $plate = trim((string) $plate);
        return $plate !== '' ? $plate : null;
    }

    private function changed(array $data, array $columns): array
    {
        $values = [];
        foreach ($columns as $column) {
            if (isset($data[$column])) {
                $values[$column] = is_string($data[$column]) ? trim($data[$column]) : $data[$column];
            }
        }
        return $values;
    }

    // photo_1..5 plus the bridge's derived fields: photo, cover_photo, images[], gallery "a,b"
    private function photoView(object $trip, array $defaults): array
    {
        $images = [];
        foreach (range(1, 5) as $i) {
            $images[] = $trip->{"photo_{$i}"} ?: $defaults[$i - 1];
        }
        return ['photo' => $images[0], 'cover_photo' => $images[0], 'images' => $images, 'gallery' => implode(',', $images)];
    }

    // The offer each trip has now or next (not ended yet): its title, discount and dates
    private function runningOffers(string $table, string $key, string $discountColumn, array $ids): array
    {
        $today = now('Africa/Tripoli')->toDateString();
        return DB::table($table)->whereIn($key, $ids)->where('end_date', '>=', $today)
            ->orderBy('start_date')->get([$key, 'offer_title', $discountColumn . ' as discount', 'start_date', 'end_date'])
            ->groupBy($key)
            ->map(fn ($list) => [
                'title' => $list->first()->offer_title,
                'discount' => (float) $list->first()->discount,
                'start_date' => substr((string) $list->first()->start_date, 0, 10),
                'end_date' => substr((string) $list->first()->end_date, 0, 10),
            ])->all();
    }

    private function linkedPlaces(string $junction, string $key, array $ids): array
    {
        return DB::table("{$junction} as j")->join('places_tourist as p', 'j.place_id', '=', 'p.place_id')
            ->whereIn("j.{$key}", $ids)
            // the coordinates draw the trip's route on the map in the trip page
            ->get(["j.{$key}", 'p.place_id', 'p.city as place_name', 'p.city', 'p.category', 'p.place_image', 'p.region', 'p.latitude', 'p.longitude'])
            ->groupBy($key)->map(fn ($rows) => $rows->map(fn ($r) => (array) $r)->values()->all())->all();
    }

    // rating_avg, reviews_count and bookings_count per trip
    // The guide's years of experience as shown on their profile; the two helper columns stay out of the answer
    private function growGuideYears(object $trip): void
    {
        if ($trip->guide_years !== null) {
            $trip->guide_years = TourGuide::experienceNow($trip->guide_years, $trip->guide_since, $trip->guide_status);
        }
        unset($trip->guide_since, $trip->guide_status);
    }

    private function tripStats(string $reviews, string $bookings, string $key, array $ids): \Closure
    {
        $ratings = DB::table($reviews)->whereIn($key, $ids)->groupBy($key)
            ->selectRaw("{$key}, AVG(CAST(stars_rating AS FLOAT)) as avg_rating, COUNT(*) as total")->get()->keyBy($key);
        $booked = DB::table($bookings)->whereIn($key, $ids)->groupBy($key)
            ->selectRaw("{$key}, COUNT(*) as total")->get()->keyBy($key);
        // The trip card quotes one tourist's comment: the best-rated one, the newest among equals
        $featured = DB::query()->fromSub(fn ($q) => $q->from("{$reviews} as r")
            ->leftJoin('tourists as t', 't.tourist_id', '=', 'r.tourist_id')
            ->whereNotNull('r.comment_text')->whereRaw("TRIM(r.comment_text) <> ''")
            ->select("r.{$key}", 'r.stars_rating', 'r.comment_text', 'r.created_at', 't.full_name')
            ->selectRaw("ROW_NUMBER() OVER (PARTITION BY r.{$key} ORDER BY r.stars_rating DESC, r.created_at DESC) AS rn"), 'x')
            ->where('rn', 1)->whereIn($key, $ids)->get()->keyBy($key);
        return fn (string $id) => [
            'rating_avg' => isset($ratings[$id]) ? round((float) $ratings[$id]->avg_rating, 1) : 0,
            'reviews_count' => isset($ratings[$id]) ? (int) $ratings[$id]->total : 0,
            'bookings_count' => isset($booked[$id]) ? (int) $booked[$id]->total : 0,
            'featured_review' => isset($featured[$id]) ? [
                // first name only: the card is public
                'tourist_name' => self::firstName($featured[$id]->full_name),
                'stars_rating' => (int) $featured[$id]->stars_rating,
                'comment_text' => trim((string) $featured[$id]->comment_text),
                'created_at' => $featured[$id]->created_at,
            ] : null,
        ];
    }

    private static function firstName(?string $fullName): string
    {
        $name = trim((string) $fullName);
        return $name === '' ? 'سائح' : (preg_split('/\s+/u', $name)[0] ?? $name);
    }
}
