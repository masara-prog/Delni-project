<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Support\Actor;
use App\Support\Base64Image;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * «تجارب السياح»: a signed-in tourist shares an experience of a trip, hotel, restaurant/cafe, mall or promotional ad,
 * with photos (up to 6) and an optional comment. Published at once, like visitors' photos on Google; the admin may
 * hide one (status مخفي) and show it again. Nothing is deleted. A trip is shared only by a tourist who was on it, an
 * event with tickets by one who holds a ticket, once per item a day; a restricted account shares nothing.
 * Also «ماذا تأخذ معك»: souvenirs of the landmarks (place_souvenirs) shown on the trips that visit them.
 */
class ExperienceController extends Controller
{
    use JsonApiResponses;

    public const PUBLISHED = 'منشور';
    public const HIDDEN = 'مخفي';
    private const MAX_PHOTOS = 6;

    // item type => [table, id column, name column, label]. tourist_experiences keeps the item in a foreign key
    // column of the same name as the item's key (daily_trip_id, hotel_id, ...): exactly one of them is filled.
    private const ITEMS = [
        'daily' => ['daily_trips', 'daily_trip_id', 'trip_title', 'الرحلة'],
        'weekly' => ['multi_day_trips', 'weekly_trip_id', 'trip_title', 'الرحلة'],
        'hotel' => ['hotels', 'hotel_id', 'hotel_name', 'الفندق'],
        'restaurant' => ['restaurants_cafes', 'facility_id', 'facility_name', 'المطعم'],
        'mall' => ['malls', 'mall_id', 'mall_name', 'المول'],
        'event' => ['events', 'event_id', 'title', 'الإعلان'],
    ];

    /** ?type=&id= : the published experiences of one item. The admin with ?all=1 gets every experience, hidden ones too. */
    public function index(Request $request): JsonResponse
    {
        $all = $request->boolean('all') && Actor::adminOf('experiences');
        $type = (string) $request->input('type');
        $id = (string) $request->input('id');
        if (!$all && (!isset(self::ITEMS[$type]) || $id === '')) {
            return $this->error('حدد العنصر المطلوب', 422);
        }
        $isSqlite = DB::getDriverName() === 'sqlite';
        $itemCols = array_map(fn ($i) => 'e.' . $i[1], self::ITEMS);
        $rows = DB::table('tourist_experiences as e')->leftJoin('tourists as t', 't.tourist_id', '=', 'e.tourist_id')
            ->when(!$all, fn ($q) => $q->where('e.status', self::PUBLISHED)->where('e.' . self::ITEMS[$type][1], $id))
            ->when($all && isset(self::ITEMS[$type]), fn ($q) => $q->whereNotNull('e.' . self::ITEMS[$type][1]))
            ->orderByDesc('e.created_at')
            ->get(array_merge(['e.experience_id', 'e.tourist_id', 'e.comment_text', 'e.status', 't.full_name',
                $isSqlite ? 'e.created_at' : DB::raw('CONVERT(VARCHAR(19), e.created_at, 120) as created_at')], array_values($itemCols)))
            ->map(function ($e) {
                // Which item column is filled gives the type
                foreach (self::ITEMS as $t => [, $key]) {
                    if ($e->{$key} !== null) {
                        $e->item_type = $t;
                        $e->item_id = (string) $e->{$key};
                        break;
                    }
                }
                return $e;
            });
        $photos = DB::table('tourist_experience_photos')->whereIn('experience_id', $rows->pluck('experience_id'))
            ->orderBy('photo_order')->get()->groupBy('experience_id');
        // The admin's list names each item
        $names = [];
        if ($all) {
            foreach ($rows->groupBy('item_type') as $t => $group) {
                [$table, $key, $nameCol] = self::ITEMS[$t];
                $names[$t] = DB::table($table)->whereIn($key, $group->pluck('item_id'))->pluck($nameCol, $key)->all();
            }
        }
        $me = Actor::role() === 'tourist' ? Actor::id() : null;
        return $this->listResponse($rows->map(fn ($e) => [
            'experience_id' => $e->experience_id,
            'item_type' => $e->item_type,
            'item_id' => $e->item_id,
            'item_name' => $names[$e->item_type][$e->item_id] ?? null,
            // Only the first name is shown publicly
            'tourist_name' => $all ? $e->full_name : self::firstName($e->full_name),
            'comment_text' => $e->comment_text,
            'status' => $e->status,
            'created_at' => $e->created_at,
            'photos' => ($photos[$e->experience_id] ?? collect())->pluck('photo_url')->values()->all(),
            'mine' => $me !== null && (string) $e->tourist_id === $me,
        ])->values());
    }

    /** Tourist: type, item_id, photos[] (data URLs, up to 6) and an optional comment; at least a photo or a comment. */
    public function store(Request $request): JsonResponse
    {
        $data = $this->validateArabic($request, [
            'type' => 'required|string|in:' . implode(',', array_keys(self::ITEMS)),
            'item_id' => 'required|string|max:50',
            'comment_text' => 'nullable|string|max:2000',
            'photos' => 'nullable|array|max:' . self::MAX_PHOTOS,
            'photos.*' => 'string|max:11000000|starts_with:data:image/',
        ], ['type' => 'نوع العنصر', 'item_id' => 'العنصر', 'comment_text' => 'التعليق', 'photos' => 'الصور', 'photos.*' => 'الصورة'],
            ['photos.max' => 'يمكن إرفاق ' . self::MAX_PHOTOS . ' صور كحد أقصى', 'photos.*.starts_with' => 'الملف المرفق ليس صورة']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $comment = trim((string) ($data['comment_text'] ?? ''));
        $photos = array_values(array_filter($data['photos'] ?? []));
        if (!$photos && $comment === '') {
            return $this->error('أضف صورة واحدة على الأقل أو اكتب تعليقاً عن تجربتك', 422);
        }
        [$table, $key, , $label] = self::ITEMS[$data['type']];
        if (!DB::table($table)->where($key, $data['item_id'])->exists()) {
            return $this->error("{$label} غير موجود", 404);
        }
        if (Actor::user()->account_status === 'مقيّد') {
            return $this->error('حسابك مقيّد من قبل إدارة المنصة ولا يمكنه نشر تجارب جديدة. يرجى التواصل مع الإدارة.', 403);
        }
        if ($problem = $this->notThereProblem($data['type'], $data['item_id'])) {
            return $this->error($problem, 403);
        }
        if (DB::table('tourist_experiences')->where('tourist_id', Actor::id())->where($key, $data['item_id'])
            ->where('created_at', '>=', now('Africa/Tripoli')->startOfDay()->format('Y-m-d H:i:s'))->exists()) {
            return $this->error("شاركت تجربتك عن {$label} اليوم؛ يمكنك إضافة تجربة أخرى غداً", 409);
        }
        $id = 'EXP-' . now('Africa/Tripoli')->format('ymdHis') . '-' . random_int(1000, 9999);
        $stored = [];
        foreach ($photos as $i => $photo) {
            $path = Base64Image::store($photo, "exp-{$id}-" . ($i + 1), 'experiences');
            if ($path) {
                $stored[] = $path;
            }
        }
        DB::transaction(function () use ($id, $data, $comment, $stored) {
            DB::table('tourist_experiences')->insert([
                'experience_id' => $id,
                'tourist_id' => Actor::id(),
                self::ITEMS[$data['type']][1] => $data['item_id'],
                'comment_text' => $comment !== '' ? $comment : null,
                'status' => self::PUBLISHED,
                'created_at' => now('Africa/Tripoli'),
            ]);
            foreach ($stored as $i => $path) {
                DB::table('tourist_experience_photos')->insert(['experience_id' => $id, 'photo_order' => $i + 1, 'photo_url' => $path]);
            }
        });
        return response()->json(['success' => true, 'message' => 'شكراً لمشاركتك! نُشرت تجربتك ويراها الزوار الآن.', 'data' => ['experience_id' => $id]], 201);
    }

    // Why the signed-in tourist cannot have lived this experience yet, or null. Hotels, restaurants, malls and events
    // with free entry keep no booking on Delni, so there is nothing to check them against.
    private function notThereProblem(string $type, string $id): ?string
    {
        if (in_array($type, ['daily', 'weekly'], true)) {
            return ReviewController::tripReviewError($type, Actor::id(), $id) === null ? null
                : 'مشاركة تجربة عن رحلة متاحة لمن حجزها، وبعد انتهائها.';
        }
        if ($type === 'event' && DB::table('events')->where('event_id', $id)->value('sells_tickets')) {
            $held = DB::table('event_ticket_orders')->where('tourist_id', Actor::id())->where('event_id', $id)
                ->where('order_status', 'not like', 'ملغ%')->where('visit_date', '<=', now('Africa/Tripoli')->toDateString())->exists();
            return $held ? null : 'مشاركة تجربة عن هذه الفعالية متاحة لمن لديه تذكرة، ومن يوم زيارته.';
        }
        return null;
    }

    /** Admin: hide an experience or show it again. */
    public function setStatus(Request $request, string $experienceId): JsonResponse
    {
        $status = (string) $request->input('status');
        if (!in_array($status, [self::PUBLISHED, self::HIDDEN], true)) {
            return $this->error('الحالة غير صحيحة', 422);
        }
        $updated = DB::table('tourist_experiences')->where('experience_id', $experienceId)->update(['status' => $status]);
        if (!$updated) {
            return $this->error('التجربة غير موجودة', 404);
        }
        return response()->json(['success' => true, 'message' => $status === self::HIDDEN ? 'تم إخفاء التجربة عن الزوار' : 'عادت التجربة للظهور للزوار']);
    }

    /**
     * Souvenirs: ?trip_type=daily|weekly&trip_id= (the landmarks the trip visits) or ?place_id=. Grouped by landmark.
     * The admin with ?all=1 gets every souvenir, stopped ones too.
     */
    public function souvenirs(Request $request): JsonResponse
    {
        $all = $request->boolean('all') && Actor::isAdmin();
        $placeIds = null;
        if ($request->filled('trip_id')) {
            [$linkTable, $linkKey] = $request->input('trip_type') === 'weekly' ? ['places_trip_multi_day', 'weekly_trip_id'] : ['places_trip_daily', 'daily_trip_id'];
            $placeIds = DB::table($linkTable)->where($linkKey, (string) $request->input('trip_id'))->pluck('place_id')->all();
        } elseif ($request->filled('place_id')) {
            $placeIds = [(string) $request->input('place_id')];
        }
        $rows = DB::table('place_souvenirs as s')->join('places_tourist as p', 'p.place_id', '=', 's.place_id')
            ->when(!$all, fn ($q) => $q->where('s.status', 'نشط'))
            ->when($placeIds !== null, fn ($q) => $q->whereIn('s.place_id', $placeIds ?: ['-']))
            ->orderBy('s.created_at')->orderBy('s.souvenir_id')
            ->get(['s.souvenir_id', 's.place_id', 's.souvenir_name', 's.photo_url', 's.status', 'p.city as place_name']);
        return $this->listResponse($rows);
    }

    /** Admin: add or edit a souvenir (name, landmark, photo, status). */
    public function saveSouvenir(Request $request): JsonResponse
    {
        $id = trim((string) $request->input('souvenir_id'));
        $existing = $id !== '' ? DB::table('place_souvenirs')->where('souvenir_id', $id)->first() : null;
        $required = $existing ? 'sometimes|required' : 'required';
        $data = $this->validateArabic($request, [
            'souvenir_name' => [...explode('|', $required), 'string', 'min:2', 'max:150', 'regex:/\p{L}{2,}/u'],
            'place_id' => "{$required}|string|max:50|exists:places_tourist,place_id",
            'photo_url' => "{$required}|string|max:11000000",
            'status' => 'nullable|string|in:نشط,موقوف',
        ], ['souvenir_name' => 'اسم المنتج', 'place_id' => 'المعلم السياحي', 'photo_url' => 'الصورة', 'status' => 'الحالة'],
            ['souvenir_name.regex' => 'اكتب الاسم بالحروف', 'place_id.exists' => 'اختر معلماً مسجلاً في المنصة']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $id = $existing ? $id : 'SOU-' . now('Africa/Tripoli')->format('ymdHis') . '-' . random_int(100, 999);
        $values = array_intersect_key($data, array_flip(['souvenir_name', 'place_id', 'status']));
        if (!empty($data['photo_url'])) {
            $values['photo_url'] = str_starts_with($data['photo_url'], 'data:')
                ? Base64Image::store($data['photo_url'], "souvenir-{$id}", 'souvenirs')
                : $data['photo_url'];
        }
        $existing
            ? DB::table('place_souvenirs')->where('souvenir_id', $id)->update($values)
            : DB::table('place_souvenirs')->insert($values + ['souvenir_id' => $id, 'status' => $values['status'] ?? 'نشط', 'created_at' => now('Africa/Tripoli')]);
        return response()->json(['success' => true,
            'message' => $existing ? 'تم حفظ التعديلات بنجاح' : 'تمت الإضافة بنجاح، وتظهر في الرحلات التي تزور هذا المعلم',
            'data' => ['souvenir_id' => $id]], 201);
    }

    public static function firstName(?string $name): string
    {
        $first = trim(explode(' ', trim((string) $name))[0] ?? '');
        return $first !== '' ? $first : 'سائح';
    }
}
