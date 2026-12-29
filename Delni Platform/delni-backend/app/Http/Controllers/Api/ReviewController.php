<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Support\Actor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Reviews of daily/weekly trips, hotels and restaurants/cafes (replaces the bridge's /reviews).
 * One review per tourist per item: submitting again updates it. Trips can be reviewed only by tourists who
 * booked them (not cancelled), once the trip is over.
 */
class ReviewController extends Controller
{
    use JsonApiResponses;

    // type => [reviews table, review id, item column, item table, item name column, id prefix, item label]
    private const TYPES = [
        'daily' => ['reviews_daily_trips', 'review_daily_id', 'daily_trip_id', 'daily_trips', 'trip_title', 'REV-D', 'الرحلة'],
        'weekly' => ['reviews_multi_day_trips', 'review_weekly_id', 'weekly_trip_id', 'multi_day_trips', 'trip_title', 'REV-W', 'الرحلة'],
    ];

    // ?type=daily|weekly|hotel|facility and the item id (trip_id / hotel_id / facility_id); no type = all reviews
    public function index(Request $request): JsonResponse
    {
        $type = $this->normalizeType($request->input('type'), $request);
        if (!$type && $request->filled('type')) {
            return response()->json(['success' => true, 'data' => []]); // a type that has no reviews (hotel / restaurant)
        }
        $types = $type ? [$type] : array_keys(self::TYPES);
        $itemId = $request->input('trip_id') ?? $request->input('id');
        // The tourist id is a passport or national number: only the admin gets it, with the full name.
        // Everyone else gets the first name, and "mine" on the reviews of the signed-in tourist.
        $admin = Actor::adminOf('reviews');
        $me = Actor::role() === 'tourist' ? Actor::id() : null;
        $of = $request->input('tourist_id');
        if ($of !== null && $of !== '' && !$admin && (!is_string($of) || $of !== $me)) {
            return $this->error('لا يمكن عرض تقييمات حساب آخر', 403);
        }

        $isSqlite = DB::getDriverName() === 'sqlite';
        $rows = collect();
        foreach ($types as $t) {
            [$table, $reviewId, $itemColumn, $itemTable, $nameColumn] = self::TYPES[$t];
            $query = DB::table("{$table} as r")
                ->leftJoin("{$itemTable} as i", "r.{$itemColumn}", '=', "i.{$itemColumn}")
                ->leftJoin('tourists as t', 'r.tourist_id', '=', 't.tourist_id')
                ->select("r.{$reviewId} as review_id", 'r.tourist_id', "r.{$itemColumn} as target_id", 'r.stars_rating', 'r.comment_text',
                    $isSqlite ? 'r.created_at' : DB::raw('CONVERT(VARCHAR(19), r.created_at, 120) as created_at'),
                    "i.{$nameColumn} as target_name", 't.full_name as tourist_name')
                ->selectRaw('? as target_type', [$t]);
            if (in_array($t, ['daily', 'weekly'], true)) {
                $query->addSelect("r.{$itemColumn} as trip_id", 'i.guide_license_number')->selectRaw('? as trip_type', [$t]);
            }
            if ($type && $itemId) {
                $query->where("r.{$itemColumn}", $itemId);
            }
            // ?tourist_id: the tourist's own reviews (their trip history shows what they already rated)
            if ($request->filled('tourist_id')) {
                $query->where('r.tourist_id', (string) $request->input('tourist_id'));
            }
            $rows = $rows->concat($query->get());
        }
        $data = $rows->sortByDesc('created_at')->values()->map(function ($r) use ($admin, $me) {
            $r->mine = $me !== null && (string) $r->tourist_id === $me;
            if (!$admin) {
                $r->tourist_name = ExperienceController::firstName($r->tourist_name);
                unset($r->tourist_id);
            }
            return $r;
        })->all();
        return response()->json(['success' => true, 'data' => $this->typed($data)]);
    }

    public function store(Request $request): JsonResponse
    {
        $type = $this->normalizeType($request->input('type', 'daily'), $request);
        if (!$type) {
            return $this->error('نوع التقييم غير معروف', 422);
        }
        [$table, $reviewId, $itemColumn, $itemTable, , $prefix, $label] = self::TYPES[$type];
        $itemId = $request->input($itemColumn) ?? $request->input('trip_id');
        $request->merge(['item_id' => $itemId]);

        $data = $this->validateArabic($request, [
            'tourist_id' => 'required|string|max:50',
            'item_id' => 'required|string|max:50',
            'stars_rating' => 'required|integer|between:1,5',
            'comment_text' => 'nullable|string|max:2000',
        ], ['tourist_id' => 'حساب السائح', 'item_id' => "معرف {$label}", 'stars_rating' => 'عدد النجوم', 'comment_text' => 'التعليق']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if (!DB::table('tourists')->where('tourist_id', $data['tourist_id'])->exists()) {
            return $this->error('التقييم متاح فقط للسياح المسجلين', 401);
        }
        if (!DB::table($itemTable)->where($itemColumn, $data['item_id'])->exists()) {
            return $this->error("{$label} غير موجود", 404);
        }
        if ($error = self::tripReviewError($type, $data['tourist_id'], $data['item_id'])) {
            return $this->error($error, 403);
        }

        $values = ['stars_rating' => (int) $data['stars_rating'], 'comment_text' => trim((string) ($data['comment_text'] ?? '')) ?: null, 'created_at' => now('Africa/Tripoli')];
        $match = ['tourist_id' => $data['tourist_id'], $itemColumn => $data['item_id']];
        DB::table($table)->where($match)->exists()
            ? DB::table($table)->where($match)->update($values)
            : DB::table($table)->insert($match + $values + [$reviewId => $prefix . '-' . now('Africa/Tripoli')->format('ymdHis') . '-' . random_int(1000, 9999)]);

        return response()->json(['success' => true, 'message' => "شكراً لك! تم تسجيل تقييمك لـ{$label} بنجاح في منصة دلني."], 201);
    }

    // Only tourists who booked the trip (booking not cancelled), once it is over; weekly trips only after their end date
    public static function tripReviewError(string $type, string $touristId, string $tripId): ?string
    {
        if (!in_array($type, ['daily', 'weekly'], true)) {
            return null;
        }
        $bookings = $type === 'daily' ? 'bookings_daily' : 'bookings_multi_day';
        $tripKey = $type === 'daily' ? 'daily_trip_id' : 'weekly_trip_id';
        $booked = DB::table($bookings)->where('tourist_id', $touristId)->where($tripKey, $tripId)
            ->where('booking_status', 'not like', 'ملغ%')->exists();
        if (!$booked) {
            return 'عذراً، يمكن تقييم الرحلة فقط لمن لديه حجز مؤكد فيها.';
        }
        if ($type === 'daily') {
            // A daily trip runs 09:00–21:00 on its date, so the review waits until it is over
            $now = now('Africa/Tripoli');
            $op = $now->hour >= 21 ? '<=' : '<';   // today's trip counts as finished only after 21:00
            $finished = DB::table('bookings_daily')->where('tourist_id', $touristId)->where('daily_trip_id', $tripId)
                ->where('booking_status', 'not like', 'ملغ%')
                ->where(fn ($q) => $q->whereNull('trip_date')->orWhereDate('trip_date', $op, $now->toDateString()))
                ->exists();
            if (!$finished) {
                return 'عذراً، لا يمكنك تقييم الرحلة اليومية إلا بعد انتهائها (بعد عودة الرحلة الساعة 9:00 مساءً).';
            }
        }
        if ($type === 'weekly') {
            $end = (string) DB::table('multi_day_trips')->where('weekly_trip_id', $tripId)->value('end_date');
            if (substr($end, 0, 10) >= now('Africa/Tripoli')->toDateString()) {
                return 'عذراً، لا يمكنك تقييم الرحلة إلا بعد موعد انتهائها الفعلي.';
            }
        }
        return null;
    }

    private function normalizeType($type, Request $request): ?string
    {
        $type = is_string($type) ? strtolower(trim($type)) : '';
        return array_key_exists($type, self::TYPES) ? $type : null;
    }
}
