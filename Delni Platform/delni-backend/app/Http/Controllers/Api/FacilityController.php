<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Models\Hotel;
use App\Models\Mall;
use App\Models\RestaurantCafe;
use App\Support\Actor;
use App\Support\Base64Image;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Hotels, restaurants/cafes and malls directory stored through Laravel (replaces the bridge's /hotels and /restaurants).
 * Saved records are never deleted; a partner is deactivated by setting partnership_status to «موقوف».
 */
class FacilityController extends Controller
{
    use JsonApiResponses;

    private const PHOTO_SLOTS = [1, 2, 3, 4, 5];

    /* ===================== Hotels ===================== */

    public function hotels(Request $request): JsonResponse
    {
        $hotels = $this->publicOnly(Hotel::query(), $request)
            ->with('amenities')
            ->orderBy('created_at')->orderBy('hotel_id')
            ->get()
            ->map(fn (Hotel $h) => $this->withList($h, 'amenities', 'amenity'));

        return $this->listResponse($hotels);
    }

    public function saveHotel(Request $request): JsonResponse
    {
        $existing = Hotel::find(trim((string) $request->input('hotel_id')));
        $isNew = $request->boolean('isNew');
        if ($existing && $isNew) {
            return $this->error('رقم التعاقد مسجل مسبقاً لمكان إقامة آخر', 409);
        }

        // On update, fields that are not sent keep their stored values
        $required = $existing ? 'sometimes|required' : 'required';
        $data = $this->validateArabic($request, [
            'hotel_id' => 'required|string|max:50',
            'hotel_name' => [...explode('|', $required), 'string', 'min:3', 'max:200', 'regex:/\p{L}{2,}/u'],
            'city' => "{$required}|string|max:100",
            'phone_number' => [...explode('|', $required), 'string', 'regex:' . self::PHONE],
            'star_rating' => "{$required}|integer|between:1,5",
            'partnership_status' => 'nullable|string|max:100',
            'property_type' => 'nullable|string|max:100',
            'google_maps_url' => 'nullable|string|max:500',
            'description' => "{$required}|string",
            'working_hours' => "{$required}|string|max:150",
            'discount_percentage' => "{$required}|integer|between:0,100",
            'contract_start_date' => 'nullable|date',
            'email' => 'nullable|email|max:100',
            'contract_end_date' => "{$required}|date|after_or_equal:" . $this->startDateFor($request, $existing),
            'amenities' => 'nullable',
        ] + $this->photoRules('hotel_photo_') + ['hotel_photo_1' => "{$required}|string"], $this->attributes('مكان الإقامة'), self::FORM_MESSAGES);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if ($error = $this->pastDateError($data['contract_end_date'] ?? null, $existing->contract_end_date ?? null, 'تاريخ نهاية العقد')) {
            return $this->error($error, 422);
        }

        $id = trim($data['hotel_id']);
        $values = $this->changedValues($data, [
            'hotel_name', 'city', 'phone_number', 'star_rating', 'partnership_status',
            'property_type', 'google_maps_url', 'description', 'working_hours', 'discount_percentage', 'contract_end_date',
        ]);
        $this->reactivateOnRenewal($values, $existing, $request);
        // The partner's e-mail for the contract reminders (sent empty: cleared)
        if ($request->has('email')) {
            $values['email'] = trim((string) ($data['email'] ?? '')) ?: null;
        }
        $values += $this->changedPhotos($data, 'hotel_photo_', "hotel-{$id}", 'hotels');
        if (!$existing) {
            $values += [
                'partnership_status' => 'نشط',
                'property_type' => 'hotel',
                'contract_start_date' => $data['contract_start_date'] ?? now('Africa/Tripoli')->toDateString(),
            ];
        }

        DB::transaction(function () use ($id, $values, $request) {
            $hotel = Hotel::updateOrCreate(['hotel_id' => $id], $values);
            if ($request->has('amenities')) {
                $hotel->replaceAmenities($request->input('amenities'));
            }
        });

        return response()->json(['success' => true, 'message' => $existing ? 'تم تعديل بيانات مكان الإقامة بنجاح' : 'تمت إضافة مكان الإقامة بنجاح',
            'data' => $this->withList(Hotel::with('amenities')->find($id), 'amenities', 'amenity')], 201);
    }

    /* ===================== Restaurants & cafes ===================== */

    public function restaurants(Request $request): JsonResponse
    {
        $restaurants = $this->publicOnly(RestaurantCafe::query(), $request)
            ->with('features')
            ->orderBy('created_at')->orderBy('facility_id')
            ->get();
        // Every branch, so the site shows each tourist the branch nearest to them
        $branches = DB::table('restaurant_branches')->whereIn('facility_id', $restaurants->pluck('facility_id')->all() ?: ['-'])
            ->orderBy('branch_order')->orderBy('branch_id')
            ->get(['branch_id', 'facility_id', 'branch_name', 'city', 'google_maps_url', 'phone_number', 'branch_order'])
            ->groupBy('facility_id');
        $restaurants = $restaurants->map(function (RestaurantCafe $r) use ($branches) {
            $row = $this->withList($r, 'features', 'feature');
            $row['branches'] = array_values(($branches[$r->facility_id] ?? collect())->all());
            return $row;
        });

        return $this->listResponse($restaurants);
    }

    public function saveRestaurant(Request $request): JsonResponse
    {
        $existing = RestaurantCafe::find(trim((string) $request->input('facility_id')));
        $isNew = $request->boolean('isNew');
        if ($existing && $isNew) {
            return $this->error('رقم التعاقد مسجل مسبقاً لمطعم أو مقهى آخر', 409);
        }

        $required = $existing ? 'sometimes|required' : 'required';
        $data = $this->validateArabic($request, [
            'facility_id' => 'required|string|max:50',
            'facility_name' => [...explode('|', $required), 'string', 'min:2', 'max:200', 'regex:/\p{L}{2,}/u'],
            'facility_type' => "{$required}|string|max:100",
            'city' => "{$required}|string|max:100",
            'phone_number' => [...explode('|', $required), 'string', 'regex:' . self::PHONE],
            'partnership_status' => 'nullable|string|max:50',
            'google_maps_url' => 'nullable|string|max:500',
            'description' => ['nullable', 'string', 'max:3000', 'regex:/\p{L}{3,}/u'],
            'discount_percentage' => 'nullable|integer|between:0,100',
            'contract_start_date' => 'nullable|date',
            'email' => 'nullable|email|max:100',
            'contract_end_date' => "{$required}|date|after_or_equal:" . $this->startDateFor($request, $existing),
            'features' => 'nullable',
        ] + ['facility_image_1' => "{$required}|string"] + $this->photoRules('facility_image_'), $this->attributes('المطعم/المقهى') + [
            'facility_image_1' => 'الصورة الرئيسية',
        ], [
            'facility_image_1.required' => 'الصورة الرئيسية للمطعم مطلوبة',
            'description.regex' => 'اكتب النبذة بكلمات مفهومة',
        ] + self::FORM_MESSAGES);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if ($error = $this->pastDateError($data['contract_end_date'] ?? null, $existing->contract_end_date ?? null, 'تاريخ نهاية العقد')) {
            return $this->error($error, 422);
        }

        $id = trim($data['facility_id']);
        $values = $this->changedValues($data, [
            'facility_name', 'facility_type', 'city', 'phone_number', 'partnership_status',
            'google_maps_url', 'description', 'discount_percentage', 'contract_end_date',
        ]);
        $this->reactivateOnRenewal($values, $existing, $request);
        // The partner's e-mail for the contract reminders (sent empty: cleared)
        if ($request->has('email')) {
            $values['email'] = trim((string) ($data['email'] ?? '')) ?: null;
        }
        $values += $this->changedPhotos($data, 'facility_image_', "restaurant-{$id}", 'restaurants');
        // A gallery slot sent empty was removed by the admin (the main photo, slot 1, is required)
        foreach ([2, 3, 4, 5] as $i) {
            if ($request->exists("facility_image_{$i}") && empty($data["facility_image_{$i}"])) {
                $values["facility_image_{$i}"] = null;
            }
        }
        if (!$existing) {
            $values += [
                'partnership_status' => 'نشط',
                'discount_percentage' => 0,
                'contract_start_date' => $data['contract_start_date'] ?? now('Africa/Tripoli')->toDateString(),
            ];
        }

        DB::transaction(function () use ($id, $values, $request) {
            $facility = RestaurantCafe::updateOrCreate(['facility_id' => $id], $values);
            if ($request->has('features')) {
                $facility->replaceFeatures($request->input('features'));
            }
        });

        return response()->json(['success' => true, 'message' => 'تم حفظ المطعم/المقهى بنجاح',
            'data' => $this->withList(RestaurantCafe::with('features')->find($id), 'features', 'feature')], 201);
    }

    /* ===================== Malls & shopping centres ===================== */

    // A Libyan mobile (09xxxxxxxx) or landline (0 + area code + number) phone number
    private const PHONE = '/^(09\d{8}|0[1-8]\d{7,8})$/';

    private const FORM_MESSAGES = [
        'phone_number.regex' => 'رقم الهاتف غير صحيح. مثال: 0912345678 أو 0213330044',
        'hotel_name.regex' => 'اكتب الاسم بالحروف',
        'facility_name.regex' => 'اكتب الاسم بالحروف',
    ];

    private const WEEK_DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

    public function malls(Request $request): JsonResponse
    {
        $malls = $this->publicOnly(Mall::query(), $request)
            ->with('services')
            ->orderBy('created_at')->orderBy('mall_id')
            ->get()
            ->map(fn (Mall $m) => $this->withList($m, 'services', 'service'));

        return $this->listResponse($malls);
    }

    public function saveMall(Request $request): JsonResponse
    {
        $existing = Mall::find(trim((string) $request->input('mall_id')));
        if ($existing && $request->boolean('isNew')) {
            return $this->error('رقم التعاقد مسجل مسبقاً لمول أو مركز تجاري آخر', 409);
        }

        $required = $existing ? 'sometimes|required' : 'required';
        // Array form: the pattern holds a «|», which the string form would read as a rule separator
        $time = fn () => [...explode('|', $required), 'string', 'regex:/^([01]\d|2[0-3]):[0-5]\d$/'];
        $data = $this->validateArabic($request, [
            'mall_id' => ['required', 'string', 'min:2', 'max:50', 'regex:/^[A-Za-z0-9][A-Za-z0-9\-_\/]*$/'],
            'mall_name' => [...explode('|', $required), 'string', 'min:3', 'max:200', 'regex:/\p{L}{2,}/u'],
            'city' => "{$required}|string|max:100",
            'phone_number' => ['nullable', 'string', 'regex:' . self::PHONE],
            'description' => ['nullable', 'string', 'max:3000', 'regex:/\p{L}{3,}/u'],
            'opening_time' => $time(),
            'closing_time' => $time(),
            'stores_count' => 'nullable|integer|between:1,2000',
            'floors_count' => 'nullable|integer|between:1,50',
            'google_maps_url' => ['nullable', 'string', 'max:500', 'regex:' . EventController::MAPS_URL],
            'partnership_status' => 'nullable|string|in:نشط,موقوف',
            'contract_start_date' => 'nullable|date',
            'email' => 'nullable|email|max:100',
            'contract_end_date' => 'nullable|date|after_or_equal:' . $this->startDateFor($request, $existing),
            'services' => 'nullable',
        ] + ['mall_image_1' => "{$required}|string"] + $this->photoRules('mall_image_'), $this->attributes('المول') + [
            'mall_id' => 'رقم التعاقد', 'mall_name' => 'اسم المول',
            'opening_time' => 'وقت الفتح', 'closing_time' => 'وقت الإغلاق',
            'stores_count' => 'عدد المحلات', 'floors_count' => 'عدد الطوابق',
            'mall_image_1' => 'الصورة الرئيسية',
        ], [
            'opening_time.regex' => 'وقت الفتح يجب أن يكون بصيغة ساعة:دقيقة مثل 10:00',
            'mall_name.regex' => 'اكتب اسم المول بالحروف',
            'mall_id.regex' => 'رقم التعاقد يُكتب بالأحرف الإنجليزية والأرقام والشرطة فقط، مثل MALL-001',
            'description.regex' => 'اكتب النبذة بكلمات مفهومة',
            'google_maps_url.regex' => 'رابط الموقع يجب أن يكون رابطاً من خرائط Google',
            'closing_time.regex' => 'وقت الإغلاق يجب أن يكون بصيغة ساعة:دقيقة مثل 22:00',
            'mall_image_1.required' => 'الصورة الرئيسية للمول مطلوبة',
        ] + self::FORM_MESSAGES);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if (isset($data['opening_time'], $data['closing_time']) && $data['opening_time'] === $data['closing_time']) {
            return $this->error('وقت الفتح ووقت الإغلاق متساويان؛ للعمل طوال اليوم اكتب 00:00 إلى 23:59', 422);
        }
        if ($error = $this->pastDateError($data['contract_end_date'] ?? null, $existing->contract_end_date ?? null, 'تاريخ نهاية العقد')) {
            return $this->error($error, 422);
        }

        $id = trim($data['mall_id']);
        $values = $this->changedValues($data, [
            'mall_name', 'city', 'phone_number', 'description', 'opening_time', 'closing_time',
            'stores_count', 'floors_count', 'google_maps_url',
            'partnership_status', 'contract_end_date',
        ]);
        $this->reactivateOnRenewal($values, $existing, $request);
        // The partner's e-mail for the contract reminders (sent empty: cleared)
        if ($request->has('email')) {
            $values['email'] = trim((string) ($data['email'] ?? '')) ?: null;
        }
        $values += $this->changedPhotos($data, 'mall_image_', "mall-{$id}", 'malls');
        // A gallery slot sent empty was removed by the admin (the main photo, slot 1, is required)
        foreach ([2, 3, 4, 5] as $i) {
            if ($request->exists("mall_image_{$i}") && empty($data["mall_image_{$i}"])) {
                $values["mall_image_{$i}"] = null;
            }
        }
        if (!$existing) {
            $values += [
                'partnership_status' => 'نشط',
                'contract_start_date' => $data['contract_start_date'] ?? now('Africa/Tripoli')->toDateString(),
                'created_at' => now(),
            ];
        }

        DB::transaction(function () use ($id, $values, $request) {
            $mall = Mall::updateOrCreate(['mall_id' => $id], $values);
            if ($request->has('services')) {
                $mall->replaceServices($request->input('services'));
            }
        });

        return response()->json(['success' => true, 'message' => $existing ? 'تم تعديل بيانات المول بنجاح' : 'تمت إضافة المول بنجاح',
            'data' => $this->withList(Mall::with('services')->find($id), 'services', 'service')], 201);
    }

    /* ===================== Helpers ===================== */

    // Child rows (hotel_amenities / restaurant_features) as a plain list of names, as the bridge returned them
    private function withList($model, string $relation, string $column): array
    {
        $row = $model->toArray();
        // The partner's e-mail is only for the contract reminders: hidden in the model, shown to the admin here
        if (Actor::isAdmin()) {
            $row['email'] = $model->email;
        }
        $row[$relation] = $model->{$relation}->pluck($column)->values()->all();
        return $row;
    }

    // The end date may not precede the contract start (sent, stored, or today for a new record)
    private function startDateFor(Request $request, $existing): string
    {
        $start = $request->input('contract_start_date') ?: ($existing->contract_start_date ?? null) ?: now('Africa/Tripoli')->toDateString();
        return substr((string) $start, 0, 10);
    }

    private function photoRules(string $prefix): array
    {
        $rules = [];
        foreach (self::PHOTO_SLOTS as $i) {
            $rules[$prefix . $i] = 'nullable|string';
        }
        return $rules;
    }

    // Only the fields present in the request (non-null) are written, so an update never blanks stored data
    /**
     * Public pages (the site and the app) list only partners that are active and whose contract has not ended:
     * an expired contract is no longer dealt with until the admin renews it. The admin dashboard asks for ?all=1.
     */
    private function publicOnly($query, Request $request)
    {
        if ($request->boolean('all') && Actor::isAdmin()) {
            return $query;
        }
        // Stopped two weeks before the contract ends (ContractExpiryAlerts)
        $stop = \App\Support\ContractExpiryAlerts::stopDate();
        return $query
            ->where(fn ($q) => $q->whereNull('partnership_status')->orWhere('partnership_status', '!=', 'موقوف'))
            ->where(fn ($q) => $q->whereNull('contract_end_date')->orWhere('contract_end_date', '>', $stop));
    }

    /**
     * A partner stopped because its contract ended goes back to «نشط» when the admin renews the contract
     * (a new end date after today), unless the admin keeps it stopped on purpose by sending another status.
     */
    private function reactivateOnRenewal(array &$values, $existing, Request $request): void
    {
        if (!$existing || ($existing->partnership_status ?? '') !== 'موقوف' || empty($values['contract_end_date'])) {
            return;
        }
        $stop = \App\Support\ContractExpiryAlerts::stopDate();
        $oldEnd = $existing->contract_end_date ? substr((string) $existing->contract_end_date, 0, 10) : null;
        $sent = $request->input('partnership_status');
        if ($oldEnd !== null && $oldEnd <= $stop && $values['contract_end_date'] > $stop && ($sent === null || $sent === 'موقوف')) {
            $values['partnership_status'] = 'نشط';
        }
    }

    private function changedValues(array $data, array $columns): array
    {
        $values = [];
        foreach ($columns as $column) {
            if (isset($data[$column])) {
                $values[$column] = is_string($data[$column]) ? trim($data[$column]) : $data[$column];
            }
        }
        return $values;
    }

    // An empty photo slot keeps the stored image; a new one is saved as a (compressed) file, not as text in the table
    private function changedPhotos(array $data, string $prefix, string $owner, string $folder): array
    {
        $values = [];
        foreach (self::PHOTO_SLOTS as $i) {
            if (!empty($data[$prefix . $i])) {
                $values[$prefix . $i] = Base64Image::store($data[$prefix . $i], "{$owner}-{$i}", $folder);
            }
        }
        return $values;
    }

    private function attributes(string $label): array
    {
        return [
            'hotel_id' => 'رقم التعاقد', 'facility_id' => 'رقم التعاقد',
            'hotel_name' => "اسم {$label}", 'facility_name' => "اسم {$label}", 'facility_type' => 'نوع المنشأة',
            'city' => 'المدينة', 'phone_number' => 'رقم الهاتف', 'email' => 'البريد الإلكتروني',
            'star_rating' => 'تصنيف النجوم', 'partnership_status' => 'حالة الشراكة', 'property_type' => 'نوع مكان الإقامة',
            'google_maps_url' => 'رابط خرائط جوجل', 'description' => 'الوصف', 'working_hours' => 'أوقات العمل',
            'discount_percentage' => 'نسبة الخصم', 'contract_start_date' => 'تاريخ بداية العقد', 'contract_end_date' => 'تاريخ نهاية العقد',
        ];
    }
}
