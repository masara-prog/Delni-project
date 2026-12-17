<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Support\Base64Image;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * «لا تفوّتها»: what the admin suggests to tourists on a trip (an artefact, a local dish, a traditional dress, an
 * experience, a view, a gift), shown on the trip page behind a button. Rows of trip_highlights.
 */
class TripHighlightController extends Controller
{
    use JsonApiResponses;

    public const CATEGORIES = ['غرض', 'أثر', 'أكلة', 'لباس', 'تجربة', 'منظر', 'هدية'];
    private const MAX_PER_TRIP = 12;

    /** [column, trips table, key] for «daily» / «weekly» (multi-day) */
    private static function tripColumn(string $type): ?array
    {
        return match ($type) {
            'daily' => ['daily_trip_id', 'daily_trips', 'daily_trip_id'],
            'weekly', 'multi_day' => ['weekly_trip_id', 'multi_day_trips', 'weekly_trip_id'],
            default => null,
        };
    }

    public function index(string $type, string $tripId): JsonResponse
    {
        $col = self::tripColumn($type);
        if (!$col) {
            return $this->error('نوع الرحلة غير معروف', 404);
        }
        $rows = DB::table('trip_highlights')->where($col[0], $tripId)
            ->orderBy('highlight_order')->orderBy('highlight_id')
            ->get(['highlight_id', 'category', 'title', 'description', 'location_name', 'photo_url', 'highlight_order']);
        return $this->listResponse($rows);
    }

    /** Admin: add a suggestion to a trip, or edit one (highlight_id given). */
    public function save(Request $request, string $type, string $tripId): JsonResponse
    {
        $col = self::tripColumn($type);
        if (!$col || !DB::table($col[1])->where($col[2], $tripId)->exists()) {
            return $this->error('الرحلة غير موجودة', 404);
        }
        $id = (int) $request->input('highlight_id');
        $existing = $id ? DB::table('trip_highlights')->where('highlight_id', $id)->where($col[0], $tripId)->first() : null;
        if ($id && !$existing) {
            return $this->error('الاقتراح غير موجود في هذه الرحلة', 404);
        }
        if (!$existing && DB::table('trip_highlights')->where($col[0], $tripId)->count() >= self::MAX_PER_TRIP) {
            return $this->error('وصلت الرحلة إلى الحد الأعلى (' . self::MAX_PER_TRIP . ' اقتراحاً). احذف اقتراحاً قبل إضافة غيره.', 422);
        }
        $data = $this->validateArabic($request, [
            'category' => 'required|string|in:' . implode(',', self::CATEGORIES),
            'title' => ['required', 'string', 'min:3', 'max:150', 'regex:/\p{L}{2,}/u'],
            'description' => 'nullable|string|max:600',
            'location_name' => 'nullable|string|max:150',
            'photo_url' => 'nullable|string|max:11000000',
            'highlight_order' => 'nullable|integer|between:1,99',
        ], [
            'category' => 'التصنيف', 'title' => 'العنوان', 'description' => 'الوصف',
            'location_name' => 'المكان', 'photo_url' => 'الصورة', 'highlight_order' => 'الترتيب',
        ], ['title.regex' => 'اكتب العنوان بالحروف', 'category.in' => 'اختر تصنيفاً من القائمة']);
        if ($data instanceof JsonResponse) {
            return $data;
        }

        $values = [
            'category' => $data['category'],
            'title' => trim($data['title']),
            'description' => isset($data['description']) ? trim($data['description']) ?: null : null,
            'location_name' => isset($data['location_name']) ? trim($data['location_name']) ?: null : null,
        ];
        if (!empty($data['highlight_order'])) {
            $values['highlight_order'] = (int) $data['highlight_order'];
        }
        $photo = $data['photo_url'] ?? null;
        $oldPhoto = $existing->photo_url ?? null;
        if ($photo !== null && $photo !== '' && str_starts_with($photo, 'data:')) {
            $values['photo_url'] = Base64Image::store($photo, 'highlight-' . preg_replace('/[^A-Za-z0-9-]/', '', $tripId) . '-' . now('Africa/Tripoli')->format('ymdHis'), 'highlights');
        } elseif (is_string($photo) && preg_match('#^/(uploads|assets)/[A-Za-z0-9/_.-]+$#', $photo)) {
            $values['photo_url'] = $photo; // a picture already on the site
        } elseif ($request->has('photo_url') && ($photo === null || $photo === '')) {
            $values['photo_url'] = null; // the admin removed the picture
        }

        if ($existing) {
            DB::table('trip_highlights')->where('highlight_id', $id)->update($values);
        } else {
            $values += [
                $col[0] => $tripId,
                'highlight_order' => $values['highlight_order'] ?? ((int) DB::table('trip_highlights')->where($col[0], $tripId)->max('highlight_order') + 1),
                'created_at' => now('Africa/Tripoli'),
            ];
            $id = (int) DB::table('trip_highlights')->insertGetId($values, 'highlight_id');
        }
        if ($oldPhoto && array_key_exists('photo_url', $values) && $values['photo_url'] !== $oldPhoto) {
            Base64Image::forget($oldPhoto);
        }

        return response()->json([
            'success' => true,
            'message' => $existing ? 'تم حفظ التعديلات' : 'أُضيف الاقتراح، ويظهر للسياح في صفحة الرحلة',
            'data' => DB::table('trip_highlights')->where('highlight_id', $id)->first(),
        ], $existing ? 200 : 201);
    }

    public function destroy(int $highlightId): JsonResponse
    {
        $row = DB::table('trip_highlights')->where('highlight_id', $highlightId)->first();
        if (!$row) {
            return $this->error('الاقتراح غير موجود', 404);
        }
        DB::table('trip_highlights')->where('highlight_id', $highlightId)->delete();
        Base64Image::forget($row->photo_url);
        return response()->json(['success' => true, 'message' => 'حُذف الاقتراح']);
    }
}
