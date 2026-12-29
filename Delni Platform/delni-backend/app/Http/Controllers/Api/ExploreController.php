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
 * A handicraft has its own city and one of six types; Delni has no contract with it. Nothing is deleted: «موقوف» hides one.
 * Pictures are rows of beach_photos / handicraft_photos (PhotoSlots), answered as beach_image_n / craft_image_n.
 */
class ExploreController extends Controller
{
    use JsonApiResponses;

    public const BEACH_TYPES = ['رملي', 'صخري', 'خليج', 'جزيرة', 'بحيرة', 'بحيرة صحراوية', 'واحة'];
    /** The six families of Libyan handicrafts (CK_handicrafts_type) */
    public const CRAFT_TYPES = ['فخار وخزف', 'نسيج وسجاد', 'الفضة والحلي', 'الجلود والأحذية', 'السعف والخوص', 'النحاس والنقش'];
    private const STATUSES = 'نشط,موقوف';
    private const SLOTS = [1, 2, 3, 4, 5];

    /* ===================== Beaches ===================== */

    public function beaches(Request $request): JsonResponse
    {
        $all = $request->boolean('all') && Actor::isAdmin();
        $rows = DB::table('beaches')->when(!$all, fn ($q) => $this->publicOnly($q))->orderBy('created_at')->orderBy('beach_id')->get();
        $photos = PhotoSlots::load('beach', $rows->pluck('beach_id'));
        $features = DB::table('beach_features')->whereIn('beach_id', $rows->pluck('beach_id'))->get()->groupBy('beach_id');
        // The partner's e-mail is only for the contract reminders: the admin sees it, the public pages do not
        $admin = Actor::isAdmin();
        $rows = $rows->map(function ($b) use ($admin) {
            if (!$admin) {
                unset($b->email);
            }
            return $b;
        });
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
            'email' => 'nullable|email|max:100',
            'features' => 'nullable|array|max:15',
            'features.*' => 'string|min:2|max:100',
            'beach_image_1' => "{$required}|string",
        ] + $this->contractRules($request, $existing, $required) + $this->photoRules('beach_image_'), [
            'beach_name' => 'اسم الشاطئ أو البحيرة', 'city' => 'المدينة', 'beach_type' => 'النوع', 'description' => 'الوصف',
            'google_maps_url' => 'رابط خرائط Google', 'status' => 'الحالة',
            'features' => 'المميزات', 'beach_image_1' => 'صورة الغلاف', 'entry_fee' => 'رسوم الدخول', 'email' => 'البريد الإلكتروني',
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
        // The partner's e-mail for the contract reminders (sent empty: cleared)
        if ($request->has('email')) {
            $values['email'] = trim((string) ($data['email'] ?? '')) ?: null;
        }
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
        // No contract with a craft: the admin's «موقوف» is the only thing that hides one
        $rows = DB::table('handicrafts')->when(!$all, fn ($q) => $q->where('status', 'نشط'))
            ->orderBy('created_at')->orderBy('craft_id')->get();
        $photos = PhotoSlots::load('craft', $rows->pluck('craft_id'));
        // SQL Server sends the bit as "0" / "1": the pages get a real true / false
        return $this->listResponse($rows->map(fn ($c) => array_merge($this->withPhotos((array) $c, 'craft', $photos[$c->craft_id] ?? []), [
            'has_courses' => (bool) (int) $c->has_courses,
        ])));
    }

    public function saveHandicraft(Request $request): JsonResponse
    {
        $id = trim((string) $request->input('craft_id'));
        $existing = $id !== '' && !$request->boolean('is_new') ? DB::table('handicrafts')->where('craft_id', $id)->first() : null;
        if ($id !== '' && !$request->boolean('is_new') && !$existing) {
            return $this->error('الحرفة غير موجودة، ربما حُذفت. حدّث الصفحة.', 404);
        }
        $required = $existing ? 'sometimes|required' : 'required';
        $data = $this->validateArabic($request, [
            'craft_name' => [...explode('|', $required), 'string', 'min:3', 'max:200', 'regex:/\p{L}{2,}/u'],
            'craft_type' => "{$required}|string|in:" . implode(',', self::CRAFT_TYPES),
            'city' => [...explode('|', $required), 'string', 'min:2', 'max:100', 'regex:/^[\p{L}\s\-]+$/u'],
            'google_maps_url' => ['nullable', 'string', 'max:500', 'regex:' . EventController::MAPS_URL],
            'description' => [...explode('|', $required), 'string', 'min:20', 'max:3000', 'regex:/\p{L}{3,}/u'],
            'has_courses' => 'nullable|boolean',
            'status' => 'nullable|string|in:' . self::STATUSES,
            'craft_image_1' => "{$required}|string",
        ] + $this->photoRules('craft_image_'), [
            'craft_name' => 'اسم الصناعة', 'craft_type' => 'نوع الصناعة', 'city' => 'المدينة', 'google_maps_url' => 'رابط خرائط Google',
            'description' => 'وصف الصناعة', 'has_courses' => 'الدورات التعليمية', 'status' => 'الحالة', 'craft_image_1' => 'صورة الغلاف',
        ], [
            'craft_name.regex' => 'اكتب اسم الصناعة بالحروف',
            'craft_type.in' => 'اختر نوع الصناعة من الأنواع الستة',
            'city.regex' => 'اكتب اسم المدينة بالحروف',
            'description.min' => 'اكتب وصفاً للصناعة لا يقل عن 20 حرفاً',
            'description.regex' => 'اكتب الوصف بكلمات مفهومة',
            'google_maps_url.regex' => 'رابط الموقع يجب أن يكون رابطاً من خرائط Google',
            'craft_image_1.required' => 'صورة الغلاف للصناعة مطلوبة',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $id = $existing ? $id : 'CRF-' . now('Africa/Tripoli')->format('ymdHis') . '-' . random_int(100, 999);
        $values = $this->pick($data, ['craft_name', 'craft_type', 'city', 'google_maps_url', 'description', 'status']);
        if (array_key_exists('has_courses', $data) && $data['has_courses'] !== null) {
            $values['has_courses'] = (bool) $data['has_courses'] ? 1 : 0;
        }
        $photos = $this->photos($request, $data, 'craft_image_', "craft-{$id}", 'crafts');

        DB::transaction(function () use ($id, $existing, $values, $photos) {
            $existing
                ? ($values ? DB::table('handicrafts')->where('craft_id', $id)->update($values) : null)
                : DB::table('handicrafts')->insert($values + ['craft_id' => $id, 'status' => $values['status'] ?? 'نشط', 'has_courses' => $values['has_courses'] ?? 0, 'created_at' => now('Africa/Tripoli')]);
            PhotoSlots::replace('craft', $id, $photos);
        });

        return response()->json(['success' => true,
            'message' => $existing ? 'تم حفظ تعديلات الصناعة بنجاح' : 'تمت إضافة الصناعة بنجاح، وظهرت للسياح في صفحة الحرف اليدوية',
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

    // The public pages list a beach that is active and whose contract has not ended
    private function publicOnly($query, string $prefix = '')
    {
        // Stopped two weeks before the contract ends (ContractExpiryAlerts)
        $stop = \App\Support\ContractExpiryAlerts::stopDate();
        return $query->where("{$prefix}status", 'نشط')
            ->where(fn ($q) => $q->whereNull("{$prefix}contract_end_date")->orWhere("{$prefix}contract_end_date", '>', $stop));
    }

    // Stopped because the contract ended: back to «نشط» when the admin sets a new end date after today (and no other status)
    private function reactivateOnRenewal(array &$values, $existing, Request $request): void
    {
        if (!$existing || ($existing->status ?? '') !== 'موقوف' || empty($values['contract_end_date']) || $request->filled('status') && $request->input('status') !== 'موقوف') {
            return;
        }
        $stop = \App\Support\ContractExpiryAlerts::stopDate();
        $oldEnd = $existing->contract_end_date ? substr((string) $existing->contract_end_date, 0, 10) : null;
        if ($oldEnd !== null && $oldEnd <= $stop && $values['contract_end_date'] > $stop) {
            $values['status'] = 'نشط';
        }
    }

    /** "طين، ماء ، ألوان طبيعية" -> ['طين', 'ماء', 'ألوان طبيعية'] (Arabic or Latin commas, no repeats, 20 at most) */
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

    // Fields sent (an empty optional text clears it); the name, city, type and status are never blanked
    private function pick(array $data, array $columns): array
    {
        $values = [];
        foreach ($columns as $column) {
            if (array_key_exists($column, $data)) {
                $value = is_string($data[$column]) ? trim($data[$column]) : $data[$column];
                $values[$column] = $value === '' ? null : $value;
            }
        }
        return array_filter($values, fn ($v, $k) => $v !== null || !in_array($k, ['beach_name', 'city', 'craft_name', 'craft_type', 'status'], true), ARRAY_FILTER_USE_BOTH);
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
