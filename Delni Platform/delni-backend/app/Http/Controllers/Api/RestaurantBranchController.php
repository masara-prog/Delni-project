<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * A restaurant's other branches (rows of restaurant_branches). The restaurant's own city and map link are its main
 * branch; the public list sends every branch so the tourist sees the one nearest to them.
 */
class RestaurantBranchController extends Controller
{
    use JsonApiResponses;

    private const PHONE = '/^(09\d{8}|0[1-8]\d{7,8})$/';
    private const MAX_BRANCHES = 30;

    public function index(string $facilityId): JsonResponse
    {
        return $this->listResponse(DB::table('restaurant_branches')->where('facility_id', $facilityId)
            ->orderBy('branch_order')->orderBy('branch_id')->get());
    }

    public function save(Request $request, string $facilityId): JsonResponse
    {
        if (!DB::table('restaurants_cafes')->where('facility_id', $facilityId)->exists()) {
            return $this->error('المطعم غير موجود', 404);
        }
        $id = (int) $request->input('branch_id');
        $existing = $id ? DB::table('restaurant_branches')->where('branch_id', $id)->where('facility_id', $facilityId)->first() : null;
        if ($id && !$existing) {
            return $this->error('الفرع غير موجود', 404);
        }
        if (!$existing && DB::table('restaurant_branches')->where('facility_id', $facilityId)->count() >= self::MAX_BRANCHES) {
            return $this->error('وصل المطعم إلى الحد الأعلى للفروع', 422);
        }
        $data = $this->validateArabic($request, [
            'branch_name' => ['required', 'string', 'min:2', 'max:150', 'regex:/\p{L}{2,}/u',
                Rule::unique('restaurant_branches', 'branch_name')->where('facility_id', $facilityId)->ignore($id ?: null, 'branch_id')],
            'city' => 'required|string|min:2|max:100',
            'address' => 'nullable|string|max:255',
            'google_maps_url' => ['nullable', 'string', 'max:500', 'regex:/^https?:\/\//i'],
            'phone_number' => ['nullable', 'string', 'regex:' . self::PHONE],
            'working_hours' => 'nullable|string|max:100',
            'branch_order' => 'nullable|integer|between:1,99',
        ], [
            'branch_name' => 'اسم الفرع', 'city' => 'المدينة', 'address' => 'العنوان', 'google_maps_url' => 'رابط الخريطة',
            'phone_number' => 'رقم الهاتف', 'working_hours' => 'أوقات العمل', 'branch_order' => 'الترتيب',
        ], [
            'branch_name.regex' => 'اكتب اسم الفرع بالحروف',
            'branch_name.unique' => 'يوجد فرع بهذا الاسم لهذا المطعم',
            'google_maps_url.regex' => 'رابط الخريطة يجب أن يبدأ بـ https://',
            'phone_number.regex' => 'رقم الهاتف غير صحيح. مثال: 0912345678 أو 0213330044',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $values = [];
        foreach (['branch_name', 'city', 'address', 'google_maps_url', 'phone_number', 'working_hours'] as $k) {
            $v = isset($data[$k]) ? trim((string) $data[$k]) : '';
            $values[$k] = $v === '' ? null : $v;
        }
        if (!empty($data['branch_order'])) {
            $values['branch_order'] = (int) $data['branch_order'];
        }
        if ($existing) {
            DB::table('restaurant_branches')->where('branch_id', $id)->update($values);
        } else {
            $values += ['facility_id' => $facilityId,
                'branch_order' => $values['branch_order'] ?? ((int) DB::table('restaurant_branches')->where('facility_id', $facilityId)->max('branch_order') + 1)];
            $id = (int) DB::table('restaurant_branches')->insertGetId($values, 'branch_id');
        }
        return response()->json(['success' => true, 'message' => $existing ? 'تم حفظ الفرع' : 'أُضيف الفرع',
            'data' => DB::table('restaurant_branches')->where('branch_id', $id)->first()], $existing ? 200 : 201);
    }

    public function destroy(int $branchId): JsonResponse
    {
        $deleted = DB::table('restaurant_branches')->where('branch_id', $branchId)->delete();
        return $deleted ? response()->json(['success' => true, 'message' => 'حُذف الفرع']) : $this->error('الفرع غير موجود', 404);
    }
}
