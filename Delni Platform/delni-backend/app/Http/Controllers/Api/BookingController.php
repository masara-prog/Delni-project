<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Models\DailyTrip;
use App\Models\WeeklyTrip;
use App\Support\AgeRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Daily and weekly bookings (replaces the bridge's /bookings_daily and /bookings_weekly).
 * The price is computed here from the trip (minus its best running offer), never taken from the browser.
 * Bookings are never deleted; payment is collected in cash at the office, so a new booking starts «unpaid».
 */
class BookingController extends Controller
{
    use JsonApiResponses;

    public const PAID = 'paid';
    public const UNPAID = 'unpaid';
    public const CONFIRMED = 'مؤكدة';
    public const CANCELLED_BY_TOURIST = 'ملغاة من السائح';
    public const CANCELLED_BY_ADMIN = 'ملغاة من الإدارة';

    // kind => [bookings table, booking id, trip table, trip id, trip model, price column, offers table, offer discount column, id prefix, label]
    private const KINDS = [
        'daily' => ['bookings_daily', 'booking_daily_id', 'daily_trips', 'daily_trip_id', DailyTrip::class, 'price_per_seat', 'offers_daily_trips', 'percent_discount', 'BKD', 'اليومية'],
        'weekly' => ['bookings_multi_day', 'booking_weekly_id', 'multi_day_trips', 'weekly_trip_id', WeeklyTrip::class, 'seat_per_price', 'offers_multi_day_trips', 'discount_percentage', 'BKW', 'الأسبوعية'],
    ];

    public function bookDaily(Request $request): JsonResponse
    {
        return $this->book($request, 'daily');
    }

    public function bookWeekly(Request $request): JsonResponse
    {
        return $this->book($request, 'weekly');
    }

    private function book(Request $request, string $kind): JsonResponse
    {
        [$table, $key, $tripTable, $tripKey, $model, $priceColumn, $offers, $discountColumn, $prefix, $label] = self::KINDS[$kind];
        $data = $this->validateArabic($request, [
            'tourist_id' => 'required|string|max:50',
            $tripKey => 'required|string|max:50',
            'number_of_seats' => 'required|integer|between:1,50',
            // A daily trip runs every week, so the tourist picks which run date the seats are for
            'trip_date' => $kind === 'daily' ? 'required|date_format:Y-m-d' : 'prohibited',
            // A tourist of 70 or more accepted the caution about the trip (AgeRules)
            'senior_ack' => 'nullable|boolean',
            // The tourist already has a booking on this trip and date, and really wants more seats
            'add_seats' => 'nullable|boolean',
            // The tourist has another trip on the same days and wants this one too
            'same_day_ok' => 'nullable|boolean',
        ], ['tourist_id' => 'حساب السائح', $tripKey => "الرحلة {$label}", 'number_of_seats' => 'عدد المقاعد', 'trip_date' => 'تاريخ الرحلة', 'senior_ack' => 'تأكيد تنبيه السلامة']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $tripDate = $data['trip_date'] ?? null;

        $tourist = DB::table('tourists')->where('tourist_id', $data['tourist_id'])->first();
        if (!$tourist) {
            return $this->error('الحجز متاح فقط للسياح المسجلين. يرجى تسجيل الدخول بحساب سائح.', 401);
        }
        if ($tourist->account_status === 'مقيّد') {
            return $this->error('حسابك مقيّد من قبل إدارة المنصة ولا يمكنه إجراء حجوزات جديدة. يرجى التواصل مع الإدارة.', 403);
        }
        if ($problem = AgeRules::seniorAckProblem($tourist->birth_date ?? null, (bool) ($data['senior_ack'] ?? false))) {
            return $this->error($problem, 422);
        }
        // Exact trip id only (the old code fell back to any active trip when the id was not found)
        $trip = $model::find($data[$tripKey]);
        if (!$trip || !$trip->is_active) {
            return $this->error("الرحلة {$label} المطلوبة غير متاحة للحجز", 404);
        }
        if ($reason = $tripDate ? $trip->bookingClosedReason($tripDate) : $trip->bookingClosedReason()) {
            return $this->error($reason, 422);
        }

        $seats = (int) $data['number_of_seats'];
        // An offer applies when the trip itself runs inside the offer period: the run date of a daily trip,
        // the start date of a weekly trip (so the price matches what the booking window showed for that date)
        $offerDay = $tripDate ?: substr((string) ($trip->start_date ?? now('Africa/Tripoli')->toDateString()), 0, 10);
        $discount = (float) DB::table($offers)->where($tripKey, $trip->{$tripKey})
            ->where('start_date', '<=', $offerDay)->where('end_date', '>=', $offerDay)->max($discountColumn);
        $total = round((float) $trip->{$priceColumn} * $seats * (1 - $discount / 100), 2);
        $id = $prefix . '-' . now('Africa/Tripoli')->format('ymdHis') . '-' . random_int(1000, 9999);

        $addSeats = (bool) ($data['add_seats'] ?? false);
        $sameDayOk = (bool) ($data['same_day_ok'] ?? false);
        // Another trip on the same days. Read before the transaction: it is only a question to the tourist, and reading other
        // bookings while holding the trip's lock could deadlock with someone booking another trip at that moment
        $first = $tripDate ?: substr((string) $trip->start_date, 0, 10);
        $last = $tripDate ?: (substr((string) $trip->end_date, 0, 10) ?: $first);
        $other = !$sameDayOk && $first ? $this->otherTripOn($tourist->tourist_id, $first, $last) : null;
        $result = DB::transaction(function () use ($table, $key, $tripTable, $tripKey, $trip, $seats, $total, $id, $tourist, $label, $tripDate, $addSeats, $other) {
            // Lock the trip row so two bookings can't take the same seats, then count what is left
            $locked = DB::table($tripTable)->where($tripKey, $trip->{$tripKey})->lockForUpdate()->first();
            // A second click, or the same request sent again: the first booking is the only one. More seats on the same
            // trip and date are booked only when the tourist says so (add_seats), and never within the same minute.
            $mine = DB::table($table)->where('tourist_id', $tourist->tourist_id)->where($tripKey, $trip->{$tripKey})
                ->when($tripDate, fn ($q) => $q->where('trip_date', $tripDate))
                ->where('booking_status', 'not like', 'ملغ%')->get(['number_of_seats', 'booking_date']);
            if ($mine->isNotEmpty()) {
                $booked = (int) $mine->sum('number_of_seats');
                $justNow = substr((string) $mine->max('booking_date'), 0, 19) > now('Africa/Tripoli')->subMinute()->format('Y-m-d H:i:s');
                if ($justNow || !$addSeats) {
                    $has = "لديك حجز مسبق في هذه الرحلة" . ($tripDate ? " يوم {$tripDate}" : '') . ' (' . ($booked === 1 ? 'مقعد واحد' : "{$booked} مقاعد") . ')';
                    return response()->json(['success' => false, 'code' => $justNow ? 'just_booked' : 'already_booked', 'booked_seats' => $booked,
                        'error' => $justNow ? "{$has} سُجّل قبل لحظات، ولم يُكرَّر. راجع «حجوزاتي»." : "{$has}. أكّد أنك تريد حجز مقاعد إضافية."], 409);
                }
            }
            // Another trip on the same days: booked only when the tourist confirms they want both
            if ($mine->isEmpty() && $other) {
                return response()->json(['success' => false, 'code' => 'same_day_trip',
                    'error' => "لديك رحلة أخرى في الموعد نفسه: {$other}. أكّد أنك تريد حجز الرحلتين معاً."], 409);
            }
            // available_seats of a multi-day trip is computed from its bookings (capacity - seats not cancelled)
            $free = $tripDate ? $trip->seatsLeft($tripDate) : (int) $locked->available_seats;
            if ($free < $seats) {
                return $this->error("عذراً، عدد المقاعد المطلوبة ({$seats}) يتجاوز المقاعد المتبقية في هذه الرحلة ({$free}).", 422);
            }
            DB::table($table)->insert([
                $key => $id,
                'tourist_id' => $tourist->tourist_id,
                $tripKey => $trip->{$tripKey},
                'booking_date' => now('Africa/Tripoli'),
                'number_of_seats' => $seats,
                'booking_status' => self::CONFIRMED,
                'total_price' => $total,
                'payment_status' => self::UNPAID,
                'attended' => false,
            ] + ($tripDate ? ['trip_date' => $tripDate] : []) + AgeRules::seniorAckColumn($table, $tourist->birth_date ?? null));

            $when = $tripDate ? " يوم {$tripDate}" : '';
            $this->notify("booking-created-{$id}", 'tourist', $tourist->tourist_id, 'booking',
                "تم تسجيل حجزك",
                "{$trip->trip_title}{$when} · {$seats} " . ($seats == 1 ? 'مقعد' : 'مقاعد') . ". الدفع {$total} د.ل عند الانطلاق.",
                '/dashboard/tourist?tab=bookings');
            $this->notify("admin-booking-{$id}", 'admin', null, 'booking',
                "حجز جديد",
                "{$tourist->full_name} حجز {$seats} " . ($seats == 1 ? 'مقعد' : 'مقاعد') . " في {$trip->trip_title}{$when}.",
                '/dashboard/admin?tab=bookings');
            // The trip's guide sees each new passenger as it comes in
            if ($trip->guide_license_number) {
                $this->notify("guide-booking-{$id}", 'guide', $trip->guide_license_number, 'booking',
                    "مسافر جديد في رحلتك",
                    "{$tourist->full_name} · {$seats} " . ($seats == 1 ? 'مقعد' : 'مقاعد') . " في {$trip->trip_title}{$when}." . AgeRules::guideNote($tourist->birth_date ?? null),
                    '/dashboard/guide?tab=active_tourists');
            }
            return null;
        });
        if ($result instanceof JsonResponse) {
            return $result;
        }

        return response()->json([
            'success' => true,
            'status' => 'success',
            'message' => 'تم الحجز بنجاح، يُرجى التوجه لمقر الشركة لسداد التكلفة نقداً قبل موعد الرحلة',
            'booking_id' => $id,
            'data' => $this->typed((array) DB::table($table)->where($key, $id)->first()),
        ], 201);
    }

    // The tourist's first other trip that touches these days («title» and its date), or null
    private function otherTripOn(string $touristId, string $first, string $last): ?string
    {
        $daily = DB::table('bookings_daily as b')->join('daily_trips as t', 'b.daily_trip_id', '=', 't.daily_trip_id')
            ->where('b.tourist_id', $touristId)->where('b.booking_status', 'not like', 'ملغ%')
            ->whereBetween('b.trip_date', [$first, $last])->first(['t.trip_title', 'b.trip_date']);
        if ($daily) {
            return "«{$daily->trip_title}» يوم " . substr((string) $daily->trip_date, 0, 10);
        }
        $weekly = DB::table('bookings_multi_day as b')->join('multi_day_trips as t', 'b.weekly_trip_id', '=', 't.weekly_trip_id')
            ->where('b.tourist_id', $touristId)->where('b.booking_status', 'not like', 'ملغ%')->where('t.is_active', true)
            ->where('t.start_date', '<=', $last)->where('t.end_date', '>=', $first)->first(['t.trip_title', 't.start_date', 't.end_date']);
        if ($weekly) {
            return "«{$weekly->trip_title}» من " . substr((string) $weekly->start_date, 0, 10) . ' إلى ' . substr((string) $weekly->end_date, 0, 10);
        }
        foreach (DB::table('private_trips')->where('tourist_id', $touristId)->where('status_order', 'مؤكدة')
            ->where('preferred_start_date', '<=', $last)->get(['private_trip_id', 'preferred_start_date', 'duration_days']) as $t) {
            $start = substr((string) $t->preferred_start_date, 0, 10);
            $end = date('Y-m-d', strtotime($start . ' +' . max(0, (int) $t->duration_days - 1) . ' days'));
            if ($end >= $first) {
                return "رحلتك الخاصة #{$t->private_trip_id} من {$start} إلى {$end}";
            }
        }
        return null;
    }

    // Admin list (?tourist_id=... for one tourist), flat rows with the tourist and trip names
    public function index(Request $request, string $kind): JsonResponse
    {
        [$table, $key, $tripTable, $tripKey] = self::KINDS[$kind];
        $query = DB::table("{$table} as b")
            ->leftJoin('tourists as t', 'b.tourist_id', '=', 't.tourist_id')
            ->leftJoin("{$tripTable} as tr", "b.{$tripKey}", '=', "tr.{$tripKey}")
            ->select('b.*', 't.full_name as tourist_name', 't.phone_number as tourist_phone', 't.email as tourist_email',
                'tr.trip_title', 'tr.departure_city', 'tr.guide_license_number')
            ->orderByDesc('b.booking_date');
        if ($request->filled('tourist_id')) {
            $query->where('b.tourist_id', $request->input('tourist_id'));
        }
        return $this->listResponse($this->typed($query->get()->all()));
    }

    // The tourist's own bookings, each with its trip and guide (shape used by the tourist dashboard)
    public function touristBookings(string $touristId): JsonResponse
    {
        $daily = DB::table('bookings_daily')->where('tourist_id', $touristId)->orderByDesc('booking_date')->get();
        $weekly = DB::table('bookings_multi_day')->where('tourist_id', $touristId)->orderByDesc('booking_date')->get();

        $with = ['guide', 'vehicle.company', 'vehicle.driver'];
        $dailyTrips = DailyTrip::with([...$with, 'stations'])->whereIn('daily_trip_id', $daily->pluck('daily_trip_id'))->get()->keyBy('daily_trip_id');
        $weeklyTrips = WeeklyTrip::with($with)->whereIn('weekly_trip_id', $weekly->pluck('weekly_trip_id'))->get()->keyBy('weekly_trip_id');
        $withTrip = function ($rows, $trips, string $tripKey, string $relation) {
            return $rows->map(function ($b) use ($trips, $tripKey, $relation) {
                $trip = $trips[$b->{$tripKey}] ?? null;
                $vehicle = $trip?->vehicle;
                // The ticket shows who drives and in what (no vehicle documents or images)
                $tripArray = $trip ? collect($trip->toArray())->except(['vehicle'])->all() + [
                    'photo' => $trip->photo_1,
                    'first_station_time' => $trip->relationLoaded('stations') ? $trip->stations->first()?->station_time : null,
                    'transport' => $vehicle ? [
                        'vehicle_plate' => $vehicle->plate_number,
                        'vehicle_type' => $vehicle->vehicle_type,
                        'company_name' => $vehicle->company?->company_name,
                        'contract_number' => $vehicle->contract_number,
                        'driver_name' => $vehicle->driver?->full_name,
                        'driver_phone' => $vehicle->driver?->phone_number,
                    ] : null,
                ] : null;
                return $this->typed((array) $b) + [$relation => $tripArray, 'trip_title' => $trip?->trip_title];
            })->values()->all();
        };

        $dailyRows = $withTrip($daily, $dailyTrips, 'daily_trip_id', 'daily_trip');
        $weeklyRows = $withTrip($weekly, $weeklyTrips, 'weekly_trip_id', 'weekly_trip');
        // ?page applies to each list (daily and weekly) separately
        $meta = [];
        if ($page = $this->pageRequest()) {
            [$number, $perPage] = $page;
            $meta = ['meta' => ['daily' => $this->pageMeta(count($dailyRows), $number, $perPage),
                'weekly' => $this->pageMeta(count($weeklyRows), $number, $perPage)]];
            $dailyRows = array_slice($dailyRows, ($number - 1) * $perPage, $perPage);
            $weeklyRows = array_slice($weeklyRows, ($number - 1) * $perPage, $perPage);
        }
        return response()->json([
            'success' => true,
            'daily' => $dailyRows,
            'weekly' => $weeklyRows,
            'daily_bookings' => $dailyRows,
            'weekly_bookings' => $weeklyRows,
        ] + $meta);
    }

    // Admin: mark a booking paid / unpaid
    public function setPayment(Request $request, string $kind, string $bookingId): JsonResponse
    {
        $data = $this->validateArabic($request, ['payment_status' => 'required|in:' . self::PAID . ',' . self::UNPAID], ['payment_status' => 'حالة الدفع']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        // Money is not received for a cancelled booking (a paid one that was cancelled can still be marked refunded)
        $booking = $this->bookingRow($kind, $bookingId);
        if ($booking && $data['payment_status'] === self::PAID && ($problem = $this->cancelledProblem($booking, 'تسجيل الدفع له'))) {
            return $this->error($problem, 409);
        }
        return $this->updateBooking($kind, $bookingId, ['payment_status' => $data['payment_status']], 'تم تحديث حالة الدفع');
    }

    // Admin: mark attendance
    public function setAttendance(Request $request, string $kind, string $bookingId): JsonResponse
    {
        $data = $this->validateArabic($request, ['attended' => 'required|boolean'], ['attended' => 'الحضور']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $booking = $this->bookingRow($kind, $bookingId);
        if ($booking && $data['attended'] && ($problem = $this->cancelledProblem($booking, 'تسجيل الحضور له') ?? $this->notStartedProblem($booking))) {
            return $this->error($problem, 409);
        }
        return $this->updateBooking($kind, $bookingId, ['attended' => (bool) $data['attended']], 'تم تحديث حالة الحضور');
    }

    /**
     * The tourist cancels their own booking while the trip is still open for booking. The seats go back on sale.
     * A booking already paid in cash is refunded at the office, so the tourist asks the admin instead.
     */
    public function cancel(Request $request, string $kind, string $bookingId): JsonResponse
    {
        [$table, $key, $tripTable, $tripKey, $model, , , , , $label] = self::KINDS[$kind];
        $booking = DB::table($table)->where($key, $bookingId)->first();
        if (!$booking || $booking->tourist_id !== $request->input('tourist_id')) {
            return $this->error('الحجز غير موجود', 404);
        }
        if (str_starts_with((string) $booking->booking_status, 'ملغ')) {
            return $this->error('هذا الحجز ملغى مسبقاً', 409);
        }
        if ($booking->payment_status === self::PAID) {
            return $this->error('تم سداد قيمة هذا الحجز، لذا يتم إلغاؤه واسترداد المبلغ عن طريق إدارة المنصة. يرجى التواصل مع الإدارة.', 409);
        }
        $trip = $model::find($booking->{$tripKey});
        $closed = $trip && ($kind === 'daily'
            ? ($booking->trip_date && $trip->bookingClosedReason(substr((string) $booking->trip_date, 0, 10)))
            : $trip->bookingClosedReason());
        if ($closed) {
            return $this->error('لا يمكن إلغاء الحجز بعد إغلاق باب الحجز على الرحلة. يرجى التواصل مع الإدارة.', 409);
        }

        DB::transaction(function () use ($table, $key, $tripTable, $tripKey, $booking, $bookingId, $kind, $trip, $label) {
            DB::table($table)->where($key, $bookingId)->update(['booking_status' => self::CANCELLED_BY_TOURIST]);
            $this->notify("admin-booking-cancel-{$bookingId}", 'admin', null, 'booking',
                "إلغاء حجز",
                "ألغى سائح حجزه ({$booking->number_of_seats} " . ($booking->number_of_seats == 1 ? 'مقعد' : 'مقاعد') . ") في " . ($trip?->trip_title ?? 'رحلة') . '.',
                '/dashboard/admin?tab=bookings');
            if ($trip?->guide_license_number) {
                $when = !empty($booking->trip_date) ? ' يوم ' . substr((string) $booking->trip_date, 0, 10) : '';
                $this->notify("guide-booking-cancel-{$bookingId}", 'guide', $trip->guide_license_number, 'booking',
                    "إلغاء حجز في رحلتك",
                    "ألغى سائح {$booking->number_of_seats} " . ($booking->number_of_seats == 1 ? 'مقعد' : 'مقاعد') . " في {$trip->trip_title}{$when}.",
                    '/dashboard/guide?tab=active_tourists');
            }
        });

        return response()->json(['success' => true, 'message' => 'تم إلغاء الحجز وإتاحة المقاعد للحجز من جديد',
            'data' => $this->bookingRow($kind, $bookingId)]);
    }

    // Admin ticket desk: cash received and tourist checked in, in one step
    public function checkIn(string $kind, string $bookingId): JsonResponse
    {
        $booking = $this->bookingRow($kind, $bookingId);
        if ($booking && ($problem = $this->cancelledProblem($booking, 'تأكيد حضوره'))) {
            return $this->error($problem, 409);
        }
        $today = now('Africa/Tripoli')->toDateString();
        if ($booking && !empty($booking['trip_date']) && substr($booking['trip_date'], 0, 10) !== $today) {
            return $this->error('هذه التذكرة لرحلة بتاريخ (' . substr($booking['trip_date'], 0, 10) . ') وليست لرحلة اليوم', 409);
        }
        if ($booking && ($problem = $this->notStartedProblem($booking))) {
            return $this->error($problem, 409);
        }
        if ($booking && !empty($booking['trip_end_date']) && substr($booking['trip_end_date'], 0, 10) < $today) {
            return $this->error('انتهت هذه الرحلة في (' . substr($booking['trip_end_date'], 0, 10) . ')، ولا يمكن تأكيد الحضور بهذه التذكرة', 409);
        }
        // One ticket enters once: only the scan that changes the row counts, even when two arrive together
        if ($booking) {
            [$table, $key] = self::KINDS[$kind];
            $first = DB::table($table)->where($key, $bookingId)->where('booking_status', 'not like', 'ملغ%')
                ->where(fn ($q) => $q->whereNull('attended')->orWhere('attended', false))->update(['attended' => true]);
            if (!$first) {
                return $this->error('سُجّل حضور هذه التذكرة من قبل، ولا تُستعمل مرتين', 409);
            }
        }
        $response = $this->updateBooking($kind, $bookingId,
            ['payment_status' => self::PAID, 'attended' => true, 'booking_status' => self::CONFIRMED], 'تم تأكيد الحضور واستلام المبلغ');
        if ($response->getStatusCode() === 200) {
            $booking = $response->getData(true)['data'];
            [, $key, , , , , , , , $label] = self::KINDS[$kind];
            $this->notify("booking-checkin-{$bookingId}", 'tourist', $booking['tourist_id'], 'booking',
                "تم تأكيد حضورك",
                "استلمنا المبلغ وسجّلنا حضورك في {$booking['trip_title']}. رحلة سعيدة.",
                '/dashboard/tourist?tab=bookings');
        }
        return $response;
    }

    // Exact ticket lookup for the admin ticket desk (the old scanner matched partial codes and invented a ticket when none matched)
    public function findTicket(string $code): JsonResponse
    {
        foreach (array_keys(self::KINDS) as $kind) {
            $row = $this->bookingRow($kind, trim($code));
            if ($row) {
                return response()->json(['success' => true, 'kind' => $kind, 'data' => $row]);
            }
        }
        return $this->error('رمز التذكرة غير موجود', 404);
    }

    private function cancelledProblem(array $booking, string $action): ?string
    {
        return str_starts_with((string) $booking['booking_status'], 'ملغ')
            ? "هذا الحجز ملغى ({$booking['booking_status']}) ولا يمكن {$action}" : null;
    }

    // Attendance is recorded from the day the trip runs, never before it
    private function notStartedProblem(array $booking): ?string
    {
        $start = substr((string) ($booking['trip_date'] ?? $booking['trip_start_date'] ?? ''), 0, 10);
        return $start !== '' && $start > now('Africa/Tripoli')->toDateString()
            ? "موعد هذه الرحلة ({$start}) لم يحن بعد، ولا يُسجَّل الحضور قبله" : null;
    }

    private function updateBooking(string $kind, string $bookingId, array $values, string $message): JsonResponse
    {
        [$table, $key] = self::KINDS[$kind];
        if (!DB::table($table)->where($key, $bookingId)->exists()) {
            return $this->error('الحجز غير موجود', 404);
        }
        DB::table($table)->where($key, $bookingId)->update($values);
        return response()->json(['success' => true, 'message' => $message, 'data' => $this->bookingRow($kind, $bookingId)]);
    }

    private function bookingRow(string $kind, string $bookingId): ?array
    {
        [$table, $key, $tripTable, $tripKey] = self::KINDS[$kind];
        $dates = $kind === 'weekly' ? ['tr.start_date as trip_start_date', 'tr.end_date as trip_end_date'] : [];
        $row = DB::table("{$table} as b")
            ->leftJoin('tourists as t', 'b.tourist_id', '=', 't.tourist_id')
            ->leftJoin("{$tripTable} as tr", "b.{$tripKey}", '=', "tr.{$tripKey}")
            ->leftJoin('tour_guides as g', 'tr.guide_license_number', '=', 'g.license_number')
            ->where("b.{$key}", $bookingId)
            ->first(['b.*', 't.full_name as tourist_name', 't.phone_number as tourist_phone', 'tr.trip_title', 'g.full_name as guide_name', ...$dates]);
        return $row ? $this->typed((array) $row) : null;
    }
}
