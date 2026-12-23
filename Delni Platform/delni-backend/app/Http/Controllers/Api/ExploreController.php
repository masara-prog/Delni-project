<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Support\Actor;
use App\Support\Base64Image;
use App\Support\PhotoSlots;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Libya's beaches and Libyan handicrafts: pages for tourists, added and edited by the admin.
 * A handicraft belongs to a landmark of the platform (places_tourist). Nothing is deleted: status «موقوف» hides one.
 * Pictures are rows of beach_photos / handicraft_photos (PhotoSlots), answered as beach_image_n / craft_image_n.
 */
class ExploreController extends Controller
{
    use JsonApiResponses;

    public const BEACH_TYPES = ['رملي', 'صخري', 'خليج', 'جزيرة', 'بحيرة', 'بحيرة صحراوية', 'واحة'];
    private const STATUSES = 'نشط,موقوف';
    private const SLOTS = [1, 2, 3, 4, 5];

    /* ===================== Beaches ===================== */

    public function beaches(Request $request): JsonResponse
    {
        $all = $request->boolean('all') && Actor::isAdmin();
        $rows = DB::table('beaches')->when(!$all, fn ($q) => $this->publicOnly($q))->orderBy('created_at')->orderBy('beach_id')->get();
        $photos = PhotoSlots::load('beach', $rows->pluck('beach_id'));
        $features = DB::table('beach_features')->whereIn('beach_id', $rows->pluck('beach_id'))->get()->groupBy('beach_id');
        return $this->listResponse($rows->map(fn ($b) => $this->withPhotos((array) $b, 'beach', $photos[$b->beach_id] ?? []) + [
            'features' => ($features[$b->beach_id] ?? collect())->pluck('feature')->values()->all(),
        ]));
    }

    public function saveBeach(Request $request): JsonResponse
    {
        // «رقم التعاقد» typed by the admin is the key of a new record; is_new says the form adds one (not an edit)
        [$id, $existing, $idError] = $this->resolveKey($request, 'beaches', 'beach_id', 'الشاطئ أو البحيرة');
        if ($idError) {
            return $this->error($idError, 422);
        }
        $required = $existing ? 'sometimes|required' : 'required';
        $data = $this->validateArabic($request, [
            'beach_name' => [...explode('|', $required), 'string', 'min:3', 'max:200', 'regex:/\p{L}{2,}/u'],
            'city' => [...explode('|', $required), 'string', 'max:100', 'regex:/\p{L}{2,}/u'],
            'beach_type' => 'nullable|string|in:' . implode(',', self::BEACH_TYPES),
            'description' => ['nullable', 'string', 'max:3000', 'regex:/\p{L}{3,}/u'],
            'google_maps_url' => ['nullable', 'string', 'max:500', 'regex:' . EventController::MAPS_URL],
            'status' => 'nullable|string|in:' . self::STATUSES,
            'entry_fee' => 'nullable|numeric|min:0|max:1000',
            'features' => 'nullable|array|max:15',
            'features.*' => 'string|min:2|max:100',
            'beach_image_1' => "{$required}|string",
        ] + $this->contractRules($request, $existing, $required) + $this->photoRules('beach_image_'), [
            'beach_name' => 'اسم الشاطئ أو البحيرة', 'city' => 'المدينة', 'beach_type' => 'النوع', 'description' => 'الوصف',
            'google_maps_url' => 'رابط خرائط Google', 'status' => 'الحالة',
            'features' => 'المميزات', 'beach_image_1' => 'صورة الغلاف', 'entry_fee' => 'رسوم الدخول',
            'contract_start_date' => 'تاريخ بداية العقد', 'contract_end_date' => 'تاريخ نهاية العقد',
        ], [
            'beach_name.regex' => 'اكتب الاسم بالحروف',
            'description.regex' => 'اكتب الوصف بكلمات مفهومة',
            'city.regex' => 'اختر المدينة',
            'google_maps_url.regex' => 'رابط الموقع يجب أن يكون رابطاً من خرائط Google',
            'beach_image_1.required' => 'الصورة الرئيسية مطلوبة',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if ($error = $this->pastDateError($data['contract_end_date'] ?? null, $existing->contract_end_date ?? null, 'تاريخ نهاية العقد')) {
            return $this->error($error, 422);
        }
        $id = $id !== '' ? $id : 'BCH-' . now('Africa/Tripoli')->format('ymdHis') . '-' . random_int(100, 999);
        $values = $this->pick($data, ['beach_name', 'city', 'beach_type', 'description', 'google_maps_url', 'status', 'contract_start_date', 'contract_end_date']);
        $this->reactivateOnRenewal($values, $existing, $request);
        // 0 means free entry; a missing value keeps the beach free
        if (array_key_exists('entry_fee', $data) || !$existing) {
            $values['entry_fee'] = round((float) ($data['entry_fee'] ?? 0), 2);
        }
        $photos = $this->photos($request, $data, 'beach_image_', "beach-{$id}", 'beaches');

        DB::transaction(function () use ($id, $existing, $values, $photos, $request, $data) {
            $existing
                ? ($values ? DB::table('beaches')->where('beach_id', $id)->update($values) : null)
                : DB::table('beaches')->insert($values + ['beach_id' => $id, 'status' => $values['status'] ?? 'نشط', 'contract_start_date' => $values['contract_start_date'] ?? now('Africa/Tripoli')->toDateString(), 'created_at' => now('Africa/Tripoli')]);
            PhotoSlots::replace('beach', $id, $photos);
            if ($request->has('features')) {
                DB::table('beach_features')->where('beach_id', $id)->delete();
                foreach (array_values(array_unique(array_map('trim', $data['features'] ?? []))) as $f) {
                    if ($f !== '') {
                        DB::table('beach_features')->insert(['beach_id' => $id, 'feature' => mb_substr($f, 0, 100)]);
                    }
                }
            }
        });

        return response()->json(['success' => true,
            'message' => $existing ? 'تم حفظ تعديلات الشاطئ بنجاح' : 'تمت إضافة الشاطئ بنجاح، وظهر للسياح في صفحة شواطئ ليبيا',
            'data' => ['beach_id' => $id]], 201);
    }

    /* ===================== Handicrafts ===================== */

    public function handicrafts(Request $request): JsonResponse
    {
        $all = $request->boolean('all') && Actor::isAdmin();
        $rows = DB::table('handicrafts as h')->join('places_tourist as p', 'p.place_id', '=', 'h.place_id')
            ->when(!$all, fn ($q) => $this->publicOnly($q, 'h.'))
            ->orderBy('h.created_at')->orderBy('h.craft_id')
            ->get(['h.*', 'p.city as place_city', 'p.region as place_region', 'p.category as place_category']);
        $photos = PhotoSlots::load('craft', $rows->pluck('craft_id'));
        // Materials live one per row in handicraft_materials; the pages read them as a list and as one line
        $materials = DB::table('handicraft_materials')->whereIn('craft_id', $rows->pluck('craft_id'))
            ->orderBy('material_order')->get()->groupBy('craft_id');
        return $this->listResponse($rows->map(function ($c) use ($photos, $materials) {
            $list = ($materials[$c->craft_id] ?? collect())->pluck('material_name')->values()->all();
            return $this->withPhotos((array) $c, 'craft', $photos[$c->craft_id] ?? []) + [
                // A landmark is a tourist city on Delni: its name is its city
                'place_name' => $c->place_city,
                'materials' => $list ? implode('، ', $list) : null,
                'materials_list' => $list,
            ];
        }));
    }

    public function saveHandicraft(Request $request): JsonResponse
    {
        // «رقم التعاقد» typed by the admin is the key of a new record; is_new says the form adds one (not an edit)
        [$id, $existing, $idError] = $this->resolveKey($request, 'handicrafts', 'craft_id', 'الحرفة');
        if ($idError) {
            return $this->error($idError, 422);
        }
        $required = $existing ? 'sometimes|required' : 'required';
        $data = $this->validateArabic($request, [
            'craft_name' => [...explode('|', $required), 'string', 'min:3', 'max:200', 'regex:/\p{L}{2,}/u'],
            'place_id' => "{$required}|string|max:50|exists:places_tourist,place_id",
            'description' => ['nullable', 'string', 'max:3000', 'regex:/\p{L}{3,}/u'],
            'materials' => ['nullable', 'string', 'max:300', 'regex:/^[\p{L}\s،,\-]+$/u'],
            'market_name' => ['nullable', 'string', 'min:3', 'max:200', 'regex:/\p{L}{2,}/u'],
            'google_maps_url' => ['nullable', 'string', 'max:500', 'regex:' . EventController::MAPS_URL],
            'status' => 'nullable|string|in:' . self::STATUSES,
            'craft_image_1' => "{$required}|string",
        ] + $this->contractRules($request, $existing, $required) + $this->photoRules('craft_image_'), [
            'craft_name' => 'اسم الحرفة', 'place_id' => 'المعلم السياحي', 'description' => 'الوصف', 'materials' => 'المواد المستخدمة',
            'market_name' => 'مكان المشاهدة أو الشراء', 'google_maps_url' => 'رابط خرائط Google', 'status' => 'الحالة',
            'craft_image_1' => 'صورة الغلاف',
            'contract_start_date' => 'تاريخ بداية العقد', 'contract_end_date' => 'تاريخ نهاية العقد',
        ], [
            'craft_name.regex' => 'اكتب اسم الحرفة بالحروف',
            'description.regex' => 'اكتب الوصف بكلمات مفهومة',
            'materials.regex' => 'اكتب المواد بالحروف وافصل بينها بفاصلة، مثل: طين، صوف',
            'market_name.regex' => 'اكتب مكان المشاهدة أو الشراء بالحروف',
            'place_id.exists' => 'اختر معلماً سياحياً مسجلاً في المنصة',
            'google_maps_url.regex' => 'رابط الموقع يجب أن يكون رابطاً من خرائط Google',
            'craft_image_1.required' => 'الصورة الرئيسية للحرفة مطلوبة',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if ($error = $this->pastDateError($data['contract_end_date'] ?? null, $existing->contract_end_date ?? null, 'تاريخ نهاية العقد')) {
            return $this->error($error, 422);
        }
        $id = $id !== '' ? $id : 'CRF-' . now('Africa/Tripoli')->format('ymdHis') . '-' . random_int(100, 999);
        $values = $this->pick($data, ['craft_name', 'place_id', 'description', 'market_name', 'google_maps_url', 'status', 'contract_start_date', 'contract_end_date']);
        $this->reactivateOnRenewal($values, $existing, $request);
        $photos = $this->photos($request, $data, 'craft_image_', "craft-{$id}", 'crafts');
        // «طين، ماء، ألوان» is kept as one row per material (null = not sent, so the saved list stays)
        $materials = array_key_exists('materials', $data) ? self::splitList((string) ($data['materials'] ?? '')) : null;

        DB::transaction(function () use ($id, $existing, $values, $photos, $materials) {
            $existing
                ? ($values ? DB::table('handicrafts')->where('craft_id', $id)->update($values) : null)
                : DB::table('handicrafts')->insert($values + ['craft_id' => $id, 'status' => $values['status'] ?? 'نشط', 'contract_start_date' => $values['contract_start_date'] ?? now('Africa/Tripoli')->toDateString(), 'created_at' => now('Africa/Tripoli')]);
            PhotoSlots::replace('craft', $id, $photos);
            if ($materials !== null) {
                DB::table('handicraft_materials')->where('craft_id', $id)->delete();
                foreach ($materials as $i => $name) {
                    DB::table('handicraft_materials')->insert(['craft_id' => $id, 'material_order' => $i + 1, 'material_name' => $name]);
                }
            }
        });

        return response()->json(['success' => true,
            'message' => $existing ? 'تم حفظ تعديلات الحرفة بنجاح' : 'تمت إضافة الحرفة بنجاح، وظهرت للسياح في صفحة الحرف اليدوية',
            'data' => ['craft_id' => $id]], 201);
    }

    /* ===================== Helpers ===================== */

    /**
     * [key, existing row, error]. A new record (is_new) takes the contract number the admin typed as its key; it must be
     * free and made of letters, digits, «-», «_» or «/». Without is_new the key names the record to edit.
     * A new record sent without a number (older clients) gets a generated key.
     */
    private function resolveKey(Request $request, string $table, string $column, string $label): array
    {
        $id = trim((string) $request->input($column));
        if (!$request->boolean('is_new')) {
            return [$id, $id !== '' ? DB::table($table)->where($column, $id)->first() : null, null];
        }
        if ($id === '') {
            return ['', null, null];
        }
        if (!preg_match('~^[A-Za-z0-9][A-Za-z0-9_/\-]{1,49}$~', $id)) {
            return [$id, null, 'رقم التعاقد يتكون من حرفين إلى 50 حرفاً: أحرف إنجليزية أو أرقام أو - أو _ أو /'];
        }
        if (DB::table($table)->where($column, $id)->exists()) {
            return [$id, null, "رقم التعاقد {$id} مسجل من قبل لـ{$label} آخر. تأكد من الرقم في العقد الورقي."];
        }
        return [$id, null, null];
    }

    // Contract dates: the end is needed for a new record and may not come before the start
    private function contractRules(Request $request, $existing, string $required): array
    {
        $start = $request->input('contract_start_date') ?: ($existing->contract_start_date ?? null) ?: now('Africa/Tripoli')->toDateString();
        return [
            'contract_start_date' => 'nullable|date',
            'contract_end_date' => "{$required}|date|after_or_equal:" . substr((string) $start, 0, 10),
        ];
    }

    // The public pages list a beach or a craft that is active and whose contract has not ended
    private function publicOnly($query, string $prefix = '')
    {
        $today = now('Africa/Tripoli')->toDateString();
        return $query->where("{$prefix}status", 'نشط')
            ->where(fn ($q) => $q->whereNull("{$prefix}contract_end_date")->orWhere("{$prefix}contract_end_date", '>', $today));
    }

    // Stopped because the contract ended: back to «نشط» when the admin sets a new end date after today (and no other status)
    private function reactivateOnRenewal(array &$values, $existing, Request $request): void
    {
        if (!$existing || ($existing->status ?? '') !== 'موقوف' || empty($values['contract_end_date']) || $request->filled('status') && $request->input('status') !== 'موقوف') {
            return;
        }
        $today = now('Africa/Tripoli')->toDateString();
        $oldEnd = $existing->contract_end_date ? substr((string) $existing->contract_end_date, 0, 10) : null;
        if ($oldEnd !== null && $oldEnd <= $today && $values['contract_end_date'] > $today) {
            $values['status'] = 'نشط';
        }
    }

    /** "طين، ماء ، ألوان طبيعية" -> ['طين', 'ماء', 'ألوان طبيعية'] (Arabic or Latin commas, no repeats, 20 at most) */
    public static function splitList(string $text): array
    {
        $out = [];
        foreach (preg_split('/\s*[،,؛;\n]\s*/u', $text) ?: [] as $p) {
            $p = mb_substr(trim($p), 0, 80);
            if ($p !== '' && !in_array($p, $out, true)) {
                $out[] = $p;
            }
        }
        return array_slice($out, 0, 20);
    }

    private function withPhotos(array $row, string $kind, array $byOrder): array
    {
        foreach (self::SLOTS as $n) {
            $row[PhotoSlots::key($kind, $n)] = $byOrder[$n] ?? null;
        }
        $row['photos'] = array_values(array_filter(array_map(fn ($n) => $byOrder[$n] ?? null, self::SLOTS)));
        return $row;
    }

    private function photoRules(string $prefix): array
    {
        $rules = [];
        foreach ([2, 3, 4, 5] as $i) {
            $rules[$prefix . $i] = 'nullable|string';
        }
        return $rules;
    }

    // Fields sent (an empty optional text clears it); the name, city and landmark are never blanked
    private function pick(array $data, array $columns): array
    {
        $values = [];
        foreach ($columns as $column) {
            if (array_key_exists($column, $data)) {
                $value = is_string($data[$column]) ? trim($data[$column]) : $data[$column];
                $values[$column] = $value === '' ? null : $value;
            }
        }
        return array_filter($values, fn ($v, $k) => $v !== null || !in_array($k, ['beach_name', 'city', 'craft_name', 'place_id', 'status'], true), ARRAY_FILTER_USE_BOTH);
    }

    // A new picture is stored as a file; a slot sent empty (2..5) was removed by the admin; slots not sent stay
    private function photos(Request $request, array $data, string $prefix, string $owner, string $folder): array
    {
        $out = [];
        foreach (self::SLOTS as $i) {
            $value = $data[$prefix . $i] ?? null;
            if (!empty($value)) {
                $out[$i] = str_starts_with($value, 'data:') ? Base64Image::store($value, "{$owner}-{$i}", $folder) : $value;
            } elseif ($i > 1 && $request->exists($prefix . $i)) {
                $out[$i] = null;
            }
        }
        return $out;
    }
}
