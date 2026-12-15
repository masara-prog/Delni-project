<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Models\Driver;
use App\Support\Actor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Live bus tracking along the trip's route.
 *
 *  - While the driver reports the trip on the road (Driver::ON_TRIP_STAGES), the driver's phone or browser sends its
 *    position every few seconds; only the latest one is kept (vehicle_live_positions, one row per vehicle).
 *  - When the trip is completed the position is removed, so a vehicle is never followed outside a trip.
 *  - A trip's bus is visible to the tourists booked on it for today, its guide, the transport company that owns the
 *    vehicle, the driver and the admin. The page draws it on the trip's route (the trip's landmarks in order).
 */
class TrackingController extends Controller
{
    use JsonApiResponses;

    // A position older than this is shown as "last known" rather than live
    private const LIVE_SECONDS = 180;

    // kind => [trips table, trip id, bookings table]
    private const KINDS = [
        'daily' => ['daily_trips', 'daily_trip_id', 'bookings_daily'],
        'weekly' => ['multi_day_trips', 'weekly_trip_id', 'bookings_multi_day'],
        'private' => ['private_trips', 'private_trip_id', null],
    ];

    /** The driver sends where the bus is (only while the trip is on the road). */
    public function report(Request $request, string $licenseNumber): JsonResponse
    {
        $driver = Driver::find($licenseNumber);
        if (!$driver) {
            return $this->error('حساب السائق غير موجود', 404);
        }
        $data = $this->validateArabic($request, [
            // Inside Libya and its borders (a position far outside is a device error)
            'latitude' => 'required|numeric|between:18,35',
            'longitude' => 'required|numeric|between:8,27',
            'speed_kmh' => 'nullable|numeric|between:0,250',
            'heading' => 'nullable|numeric|between:0,360',
            'accuracy_m' => 'nullable|numeric|between:0,100000',
        ], ['latitude' => 'خط العرض', 'longitude' => 'خط الطول'], [
            'latitude.between' => 'الموقع خارج ليبيا؛ تأكد من تشغيل تحديد الموقع في الجهاز',
            'longitude.between' => 'الموقع خارج ليبيا؛ تأكد من تشغيل تحديد الموقع في الجهاز',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if (!$driver->assigned_vehicle_plate) {
            return $this->error('لا توجد مركبة مسندة إليك', 409);
        }
        if (!in_array($driver->current_trip_stage, Driver::ON_TRIP_STAGES, true)) {
            return $this->error('يبدأ إرسال الموقع بعد تسجيل مرحلة «تم الانطلاق»', 409);
        }
        $values = [
            'driver_license_number' => $driver->driver_license_number,
            'latitude' => round((float) $data['latitude'], 6),
            'longitude' => round((float) $data['longitude'], 6),
            'speed_kmh' => isset($data['speed_kmh']) ? round((float) $data['speed_kmh'], 1) : null,
            'heading' => isset($data['heading']) ? ((int) round((float) $data['heading'])) % 360 : null,
            'accuracy_m' => isset($data['accuracy_m']) ? (int) round((float) $data['accuracy_m']) : null,
            'recorded_at' => now('Africa/Tripoli'),
        ];
        DB::table('vehicle_live_positions')->updateOrInsert(['plate_number' => $driver->assigned_vehicle_plate], $values);
        return response()->json(['success' => true, 'data' => ['recorded_at' => $values['recorded_at']->format('Y-m-d H:i:s')]]);
    }

    /** Where a trip's bus is now, with the trip's stops, for the people allowed to follow it. */
    public function show(string $kind, string $tripId): JsonResponse
    {
        if (!isset(self::KINDS[$kind])) {
            return $this->error('نوع الرحلة غير صحيح', 404);
        }
        [$table, $key] = self::KINDS[$kind];
        $trip = DB::table($table)->where($key, $tripId)->first();
        if (!$trip) {
            return $this->error('الرحلة غير موجودة', 404);
        }
        if (!$this->mayFollow($kind, $trip)) {
            return $this->error('تتبّع الحافلة متاح للمسافرين في هذه الرحلة يوم الرحلة فقط', 403);
        }

        $plate = $trip->vehicle_plate ?? null;
        $driver = $plate ? DB::table('drivers')->where('assigned_vehicle_plate', $plate)->first(['full_name', 'phone_number', 'current_trip_stage']) : null;
        $pos = $plate ? DB::table('vehicle_live_positions')->where('plate_number', $plate)->first() : null;
        $onTrip = $driver && in_array($driver->current_trip_stage, Driver::ON_TRIP_STAGES, true);
        $age = $pos ? max(0, now('Africa/Tripoli')->diffInSeconds(\Illuminate\Support\Carbon::parse($pos->recorded_at, 'Africa/Tripoli'), true)) : null;

        return response()->json(['success' => true, 'data' => [
            'kind' => $kind,
            'trip_id' => $tripId,
            'title' => $trip->trip_title ?? 'رحلة خاصة',
            'departure_city' => $trip->departure_city ?? null,
            'vehicle_plate' => $plate,
            'driver_name' => $driver->full_name ?? null,
            'driver_phone' => $driver->phone_number ?? null,
            'stage' => $driver->current_trip_stage ?? null,
            'status' => !$plate ? 'no_vehicle' : (!$onTrip ? ($driver?->current_trip_stage === 'مكتملة' ? 'finished' : 'not_started')
                : (!$pos ? 'waiting_signal' : ($age <= self::LIVE_SECONDS ? 'live' : 'stale'))),
            'position' => $onTrip && $pos ? [
                'latitude' => (float) $pos->latitude,
                'longitude' => (float) $pos->longitude,
                'speed_kmh' => $pos->speed_kmh !== null ? (float) $pos->speed_kmh : null,
                'heading' => $pos->heading !== null ? (int) $pos->heading : null,
                'recorded_at' => substr((string) $pos->recorded_at, 0, 19),
                'age_seconds' => (int) $age,
            ] : null,
            'stops' => $this->stops($kind, $tripId),
        ]]);
    }

    /** Removes a vehicle's position (the trip is over); called when the driver completes the trip. */
    public static function forget(?string $plate): void
    {
        if ($plate) {
            DB::table('vehicle_live_positions')->where('plate_number', $plate)->delete();
        }
    }

    private function mayFollow(string $kind, object $trip): bool
    {
        $role = Actor::role();
        $id = Actor::id();
        if ($role === 'admin') {
            return true;
        }
        $plate = $trip->vehicle_plate ?? null;
        return match ($role) {
            'guide' => ($trip->guide_license_number ?? null) === $id,
            'driver' => $plate && DB::table('drivers')->where('driver_license_number', $id)->value('assigned_vehicle_plate') === $plate,
            'transport' => $plate && DB::table('vehicles')->where('plate_number', $plate)->value('contract_number') === $id,
            'tourist' => $this->touristOnTripToday($kind, $trip, (string) $id),
            default => false,
        };
    }

    private function touristOnTripToday(string $kind, object $trip, string $touristId): bool
    {
        $today = now('Africa/Tripoli')->toDateString();
        [, $key, $bookings] = self::KINDS[$kind];
        if ($kind === 'private') {
            $end = now('Africa/Tripoli')->parse(substr((string) $trip->preferred_start_date, 0, 10))->addDays(max(1, (int) $trip->duration_days) - 1)->toDateString();
            return $trip->tourist_id === $touristId && substr((string) $trip->preferred_start_date, 0, 10) <= $today && $today <= $end;
        }
        $q = DB::table($bookings)->where($key, $trip->{$key})->where('tourist_id', $touristId)->where('booking_status', 'مؤكدة');
        if ($kind === 'daily') {
            return $q->where('trip_date', $today)->exists();
        }
        return $q->exists() && substr((string) $trip->start_date, 0, 10) <= $today && $today <= substr((string) $trip->end_date, 0, 10);
    }

    // The trip's landmarks with their coordinates (the page orders them from the departure city)
    private function stops(string $kind, string $tripId): array
    {
        $link = ['daily' => ['places_trip_daily', 'daily_trip_id'], 'weekly' => ['places_trip_multi_day', 'weekly_trip_id'], 'private' => ['places_trip_private', 'private_trip_id']][$kind];
        return DB::table($link[0] . ' as j')->join('places_tourist as p', 'j.place_id', '=', 'p.place_id')
            ->where("j.{$link[1]}", $tripId)
            ->get(['p.place_id', 'p.city', 'p.region', 'p.latitude', 'p.longitude'])
            ->map(fn ($p) => ['name' => $p->city, 'region' => $p->region, 'latitude' => (float) $p->latitude, 'longitude' => (float) $p->longitude])
            ->values()->all();
    }
}
