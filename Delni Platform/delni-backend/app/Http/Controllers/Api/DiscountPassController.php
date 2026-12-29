<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Support\Actor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * "بطاقة رواد دلّني": a signed QR pass that proves to a hotel, restaurant/cafe or promoted event that the tourist uses
 * Delni, so they get its Delni discount. Nothing is stored: the pass is the tourist id, the place and an expiry,
 * signed with the app key (HMAC). The staff scan it and the platform's /discount/verify page asks GET /discount-pass/{code}.
 */
class DiscountPassController extends Controller
{
    use JsonApiResponses;

    private const VALID_HOURS = 48;

    // kind => [table, id column, name column, status rule]
    private const KINDS = [
        'hotel' => ['hotels', 'hotel_id', 'hotel_name', 'فندق'],
        'restaurant' => ['restaurants_cafes', 'facility_id', 'facility_name', 'مطعم/مقهى'],
        'event' => ['events', 'event_id', 'title', 'عرض/فعالية'],
    ];

    /** POST /discount-pass {kind, id} — the signed-in tourist gets a pass for one place that offers a discount. */
    public function issue(Request $request): JsonResponse
    {
        $data = $this->validateArabic($request, [
            'kind' => 'required|string|in:hotel,restaurant,event',
            'id' => 'required|string|max:50',
        ], ['kind' => 'نوع المكان', 'id' => 'المكان']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $place = $this->place($data['kind'], $data['id']);
        if (!$place) {
            return $this->error('هذا المكان غير متاح حالياً', 404);
        }
        if ($place['discount'] <= 0) {
            return $this->error('لا يقدّم هذا المكان خصماً لرواد دلّني حالياً', 422);
        }
        $tourist = Actor::user();
        $expires = now('Africa/Tripoli')->addHours(self::VALID_HOURS);
        $payload = implode('|', [$tourist->tourist_id, $data['kind'], $data['id'], $expires->timestamp]);
        $code = $this->b64($payload) . '.' . $this->sign($payload);

        return response()->json(['success' => true, 'data' => [
            'code' => $code,
            'verify_path' => '/discount/verify?c=' . rawurlencode($code),
            'tourist_name' => $tourist->full_name,
            'tourist_ref' => $this->ref($tourist->tourist_id),
            'place_name' => $place['name'],
            'place_kind' => $place['label'],
            'city' => $place['city'],
            'discount' => $place['discount'],
            'expires_at' => $expires->toIso8601String(),
        ]]);
    }

    /** GET /discount-pass/{code} — public check for the staff: is this pass genuine, current, and for which discount? */
    public function verify(string $code): JsonResponse
    {
        [$b64, $sig] = array_pad(explode('.', $code, 2), 2, '');
        $payload = $this->unb64($b64);
        if ($payload === null || !hash_equals($this->sign($payload), $sig)) {
            return response()->json(['success' => true, 'valid' => false, 'reason' => 'الرمز غير صحيح أو معدَّل؛ ليس بطاقة صادرة من دلّني.']);
        }
        [$touristId, $kind, $id, $exp] = array_pad(explode('|', $payload), 4, '');
        if ((int) $exp < now()->timestamp) {
            return response()->json(['success' => true, 'valid' => false, 'reason' => 'انتهت صلاحية البطاقة. يمكن للسائح إصدار بطاقة جديدة من صفحة المكان في دلّني.']);
        }
        $tourist = DB::table('tourists')->where('tourist_id', $touristId)->first(['full_name', 'account_status']);
        if (!$tourist || in_array($tourist->account_status, ['موقوف', 'محذوف'], true)) {
            return response()->json(['success' => true, 'valid' => false, 'reason' => 'حساب السائح غير نشط في دلّني.']);
        }
        $place = $this->place($kind, $id);
        if (!$place || $place['discount'] <= 0) {
            return response()->json(['success' => true, 'valid' => false, 'reason' => 'المكان لم يعد يقدّم خصم رواد دلّني.']);
        }
        return response()->json(['success' => true, 'valid' => true, 'data' => [
            'tourist_name' => $tourist->full_name,
            'tourist_ref' => $this->ref($touristId),
            'place_name' => $place['name'],
            'place_kind' => $place['label'],
            'city' => $place['city'],
            'discount' => $place['discount'],
            'expires_at' => now('Africa/Tripoli')->setTimestamp((int) $exp)->toIso8601String(),
        ]]);
    }

    // The place, if it is open to tourists now, with its current Delni discount
    private function place(string $kind, string $id): ?array
    {
        if (!isset(self::KINDS[$kind])) {
            return null;
        }
        [$table, $key, $nameCol, $label] = self::KINDS[$kind];
        $row = DB::table($table)->where($key, $id)->first();
        if (!$row) {
            return null;
        }
        $today = now('Africa/Tripoli')->toDateString();
        if ($kind === 'event') {
            if ($row->status !== EventController::PUBLISHED || substr((string) $row->end_date, 0, 10) < $today) {
                return null;
            }
        } elseif (($row->partnership_status ?? '') === 'موقوف' || ($row->contract_end_date && substr((string) $row->contract_end_date, 0, 10) <= \App\Support\ContractExpiryAlerts::stopDate())) {
            return null;
        }
        return ['name' => $row->{$nameCol}, 'label' => $label, 'city' => $row->city ?? '', 'discount' => (int) ($row->discount_percentage ?? 0)];
    }

    // A short public reference instead of the passport number: the staff can compare it with the tourist's app
    private function ref(string $touristId): string
    {
        return 'DLN-' . strtoupper(substr(hash_hmac('sha256', $touristId, (string) config('app.key')), 0, 6));
    }

    private function sign(string $payload): string
    {
        return substr($this->b64(hash_hmac('sha256', 'discount-pass|' . $payload, (string) config('app.key'), true)), 0, 22);
    }

    private function b64(string $s): string
    {
        return rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
    }

    private function unb64(string $s): ?string
    {
        $out = base64_decode(strtr($s, '-_', '+/'), true);
        return $out === false || $out === '' ? null : $out;
    }
}
