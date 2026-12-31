<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Support\Actor;
use App\Support\SiteAddress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * "بطاقة رواد دلّني": a signed QR pass that proves to a hotel, restaurant/cafe or promoted event that the tourist uses
 * Delni, so they get its Delni discount. Nothing is stored: the pass is the tourist id, the place and an expiry,
 * encrypted and signed with the app key (AES-256-GCM), so whoever scans or photographs the QR cannot read the id. The staff scan it and the platform's /discount/verify page asks GET /discount-pass/{code}.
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
        if ($tourist->account_status === 'مقيّد') {
            return $this->error('حسابك مقيّد من قبل إدارة المنصة، ولا يمكنه إصدار بطاقة خصم. يرجى التواصل مع الإدارة.', 403);
        }
        $expires = now('Africa/Tripoli')->addHours(self::VALID_HOURS);
        $payload = implode('|', [$tourist->tourist_id, $data['kind'], $data['id'], $expires->timestamp]);
        $code = $this->seal($payload);

        return response()->json(['success' => true, 'data' => [
            'code' => $code,
            'verify_path' => '/discount/verify?c=' . rawurlencode($code),
            // The full link for the QR: the staff's own phone opens it, so it must never be a localhost address
            'verify_url' => ($site = SiteAddress::forOtherDevices()) ? $site . '/discount/verify?c=' . rawurlencode($code) : null,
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
        $payload = $this->open($code);
        if ($payload === null) {
            return response()->json(['success' => true, 'valid' => false, 'reason' => 'الرمز غير صحيح أو معدَّل؛ ليس بطاقة صادرة من دلّني.']);
        }
        [$touristId, $kind, $id, $exp] = array_pad(explode('|', $payload), 4, '');
        if ((int) $exp < now()->timestamp) {
            return response()->json(['success' => true, 'valid' => false, 'reason' => 'انتهت صلاحية البطاقة. يمكن للسائح إصدار بطاقة جديدة من صفحة المكان في دلّني.']);
        }
        $tourist = DB::table('tourists')->where('tourist_id', $touristId)->first(['full_name', 'account_status']);
        if (!$tourist || in_array($tourist->account_status, ['مقيّد', 'موقوف', 'محذوف'], true)) {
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

    private function seal(string $payload): string
    {
        $iv = random_bytes(12);
        $data = openssl_encrypt($payload, 'aes-256-gcm', $this->key(), OPENSSL_RAW_DATA, $iv, $tag);
        return $this->b64($iv . $tag . $data);
    }

    // The pass's text, or null when it was not made here or a character of it was changed
    private function open(string $code): ?string
    {
        $raw = $this->unb64($code);
        if ($raw === null || strlen($raw) <= 28) {
            return null;
        }
        $out = openssl_decrypt(substr($raw, 28), 'aes-256-gcm', $this->key(), OPENSSL_RAW_DATA, substr($raw, 0, 12), substr($raw, 12, 16));
        return $out === false ? null : $out;
    }

    private function key(): string
    {
        return hash_hmac('sha256', 'discount-pass', (string) config('app.key'), true);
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
