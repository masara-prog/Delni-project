<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Support\Actor;
use App\Support\PhotoSlots;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * «حقيبتي»: what the tourist put aside from «ماذا تأخذ معك» (the admin's suggestions of a trip and the souvenirs of its
 * landmarks) and what they already checked before leaving. Rows of tourist_bag_items; always the signed-in tourist's own.
 * An item is written «h<highlight_id>» or «s<souvenir_id>», as the website and the app name it.
 */
class BagController extends Controller
{
    use JsonApiResponses;

    // trip_type => [bag column, trips table, key, bookings table, landmarks table]
    private const TRIPS = [
        'daily' => ['daily_trip_id', 'daily_trips', 'daily_trip_id', 'bookings_daily', 'places_trip_daily'],
        'weekly' => ['weekly_trip_id', 'multi_day_trips', 'weekly_trip_id', 'bookings_multi_day', 'places_trip_multi_day'],
    ];

    /** The bag, trip by trip: the nearest departure first, finished trips last. */
    public function index(): JsonResponse
    {
        $tourist = Actor::id();
        $today = now('Africa/Tripoli')->toDateString();
        $rows = DB::table('tourist_bag_items as b')
            ->leftJoin('trip_highlights as h', 'h.highlight_id', '=', 'b.highlight_id')
            ->leftJoin('place_souvenirs as s', 's.souvenir_id', '=', 'b.souvenir_id')
            ->leftJoin('places_tourist as p', 'p.place_id', '=', 's.place_id')
            ->where('b.tourist_id', $tourist)->where('b.in_bag', 1)
            ->orderBy('b.created_at')->orderBy('b.bag_item_id')
            ->get(['b.daily_trip_id', 'b.weekly_trip_id', 'b.highlight_id', 'b.souvenir_id', 'b.is_packed', 'h.category', 'h.title',
                'h.description', 'h.location_name', 'h.photo_url', 's.souvenir_name', 's.photo_url as souvenir_photo', 'p.city as souvenir_place']);

        $trips = [];
        foreach (self::TRIPS as $type => [$column, $table, $key, $bookings]) {
            $mine = $rows->whereNotNull($column)->groupBy($column);
            if ($mine->isEmpty()) {
                continue;
            }
            $ids = $mine->keys()->map('strval')->all();
            $info = DB::table("{$table} as t")->whereIn("t.{$key}", $ids)
                ->get(array_merge(["t.{$key} as id", 't.trip_title', 't.departure_city', PhotoSlots::column($type, "t.{$key}", 1, 'photo')],
                    $type === 'weekly' ? ['t.start_date', 't.end_date'] : []))->keyBy('id');
            $booked = DB::table($bookings)->where('tourist_id', $tourist)->where('booking_status', 'مؤكدة')->whereIn($key, $ids)
                ->get($type === 'daily' ? [$key, 'trip_date'] : [$key])->groupBy($key);
            foreach ($mine as $id => $items) {
                $trip = $info[$id] ?? null;
                if (!$trip) {
                    continue;
                }
                $mineBooked = $booked[$id] ?? collect();
                if ($type === 'weekly') {
                    $date = substr((string) $trip->start_date, 0, 10) ?: null;
                    $past = substr((string) $trip->end_date, 0, 10) < $today;
                } else {
                    // The booked day of a daily trip: the next one, or the last one when all have passed
                    $dates = $mineBooked->pluck('trip_date')->filter()->map(fn ($d) => substr((string) $d, 0, 10))->sort()->values();
                    $date = $dates->first(fn ($d) => $d >= $today) ?? $dates->last();
                    $past = $date !== null && $date < $today;
                }
                $trips[] = [
                    'trip_type' => $type,
                    'trip_id' => (string) $id,
                    'trip_title' => $trip->trip_title,
                    'departure_city' => $trip->departure_city,
                    'photo' => $trip->photo,
                    'departure_date' => $date,
                    'is_booked' => $mineBooked->isNotEmpty(),
                    'is_past' => $past,
                    'items' => $items->map(fn ($r) => [
                        'item_id' => $r->highlight_id ? "h{$r->highlight_id}" : "s{$r->souvenir_id}",
                        'category' => $r->category ?? 'هدية',
                        'title' => $r->title ?? $r->souvenir_name,
                        'description' => $r->description,
                        'place_name' => $r->location_name ?? $r->souvenir_place,
                        'photo_url' => $r->photo_url ?? $r->souvenir_photo,
                        'is_packed' => (bool) $r->is_packed,
                    ])->values(),
                ];
            }
        }
        usort($trips, fn ($a, $b) => [$a['is_past'], $a['departure_date'] ?? '9999'] <=> [$b['is_past'], $b['departure_date'] ?? '9999']);
        return $this->listResponse($trips);
    }

    /** Puts a thing in the bag, takes it out, or checks it. The wanted state is sent, so repeating a request changes nothing. */
    public function save(Request $request): JsonResponse
    {
        $data = $this->validateArabic($request, [
            'trip_type' => 'required|string|in:daily,weekly',
            'trip_id' => 'required|string|max:50',
            'item_id' => ['required', 'string', 'max:51', 'regex:/^(h\d{1,9}|s.+)$/u'],
            'in_bag' => 'sometimes|boolean',
            'is_packed' => 'sometimes|boolean',
        ], ['trip_type' => 'نوع الرحلة', 'trip_id' => 'الرحلة', 'item_id' => 'الغرض', 'in_bag' => 'الحقيبة', 'is_packed' => 'علامة التأكيد']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        [$column, , , , $places] = self::TRIPS[$data['trip_type']];
        $id = substr($data['item_id'], 1);
        if ($data['item_id'][0] === 'h') {
            $item = ['highlight_id' => (int) $id];
            $known = DB::table('trip_highlights')->where('highlight_id', (int) $id)->where($column, $data['trip_id'])->exists();
        } else {
            $item = ['souvenir_id' => $id];
            $known = DB::table('place_souvenirs as s')->join("{$places} as l", 'l.place_id', '=', 's.place_id')
                ->where('s.souvenir_id', $id)->where("l.{$column}", $data['trip_id'])->exists();
        }
        if (!$known) {
            return $this->error('هذا الغرض غير موجود في اقتراحات الرحلة', 404);
        }

        $match = ['tourist_id' => Actor::id(), $column => $data['trip_id']] + $item;
        $row = DB::transaction(function () use ($match, $data) {
            $now = now('Africa/Tripoli');
            $old = DB::table('tourist_bag_items')->where($match)->lockForUpdate()->first();
            $in = (bool) ($data['in_bag'] ?? $old->in_bag ?? true);
            // Taken out of the bag: its check goes with it
            $state = ['in_bag' => $in, 'is_packed' => $in && (bool) ($data['is_packed'] ?? $old->is_packed ?? false)];
            $old
                ? DB::table('tourist_bag_items')->where('bag_item_id', $old->bag_item_id)->update($state + ['updated_at' => $now])
                : DB::table('tourist_bag_items')->insert($match + $state + ['created_at' => $now]);
            return $state;
        });

        return response()->json(['success' => true, 'data' => $row,
            'message' => !$row['in_bag'] ? 'أُخرج من حقيبتك' : ($row['is_packed'] ? 'تم التأكيد' : 'في حقيبتك')]);
    }
}
