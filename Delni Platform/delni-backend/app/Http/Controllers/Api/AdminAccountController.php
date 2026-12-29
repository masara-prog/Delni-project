<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Models\Driver;
use App\Models\EventOrganizer;
use App\Models\TourGuide;
use App\Models\Tourist;
use App\Support\AgeRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * The admin edits the data of any account: tourist, guide, driver and advertiser (transport companies have their own
 * form). Only the fields listed per role can change. The private data never change here: the password, the sign-in
 * e-mail and the identity numbers that are the account's key (passport / national id, licence and contract numbers).
 */
class AdminAccountController extends Controller
{
    use JsonApiResponses;

    private const NAME = ['regex:/^[\p{L}\s.\-\']+$/u'];

    /** The advertisers («شريك إعلاني») with a sign-in account, newest first, with how many ads each sent. */
    public function advertisers(): JsonResponse
    {
        $rows = EventOrganizer::query()->whereNotNull('email')->orderBy('created_at')->get()
            ->map(fn (EventOrganizer $o) => [
                'organizer_id' => $o->organizer_id,
                'organizer_name' => $o->organizer_name,
                'organizer_type' => $o->organizer_type,
                'contact_person' => $o->contact_person,
                'contact_phone' => $o->contact_phone,
                'license_number' => $o->license_number,
                'email' => $o->email,
                'account_status' => $o->account_status,
                'created_at' => $o->created_at,
                'ads_count' => \Illuminate\Support\Facades\DB::table('events')->where('organizer_id', $o->organizer_id)->count(),
                'live_ads_count' => \Illuminate\Support\Facades\DB::table('events')->where('organizer_id', $o->organizer_id)
                    ->where('status', 'منشور')->where('end_date', '>=', now('Africa/Tripoli')->toDateString())->count(),
            ]);
        return $this->listResponse($rows->values());
    }

    public function update(Request $request, string $role, string $id): JsonResponse
    {
        return match ($role) {
            'tourist' => $this->tourist($request, $id),
            'guide' => $this->guide($request, $id),
            'driver' => $this->driver($request, $id),
            'advertiser' => $this->advertiser($request, $id),
            default => $this->error('نوع الحساب غير معروف', 404),
        };
    }

    private function tourist(Request $request, string $id): JsonResponse
    {
        $t = Tourist::find(trim($id));
        if (!$t) {
            return $this->error('حساب السائح غير موجود', 404);
        }
        $data = $this->validateArabic($request, [
            'full_name' => ['required', 'string', 'min:3', 'max:150', ...self::NAME],
            'phone_number' => ['required', 'string', 'regex:/^09\d{8}$/', Rule::unique('tourists', 'phone_number')->ignore($t->tourist_id, 'tourist_id')],
            'birth_date' => 'nullable|date_format:Y-m-d|before:today',
        ], ['full_name' => 'الاسم الكامل', 'phone_number' => 'رقم الهاتف', 'birth_date' => 'تاريخ الميلاد'], [
            'full_name.regex' => 'الاسم حروف فقط',
            'phone_number.regex' => 'رقم الهاتف يجب أن يبدأ بـ 09 ويتكون من 10 أرقام',
            'phone_number.unique' => 'رقم الهاتف مسجل لسائح آخر',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if (!empty($data['birth_date']) && ($problem = AgeRules::touristProblem($data['birth_date']))) {
            return $this->error($problem, 422);
        }
        $t->update([
            'full_name' => trim($data['full_name']),
            'phone_number' => $data['phone_number'],
            'birth_date' => $data['birth_date'] ?? $t->birth_date,
        ]);
        return $this->saved('تم تعديل بيانات السائح بنجاح', $t->fresh());
    }

    private function guide(Request $request, string $id): JsonResponse
    {
        $g = TourGuide::find(trim($id));
        if (!$g) {
            return $this->error('المرشد غير موجود', 404);
        }
        $data = $this->validateArabic($request, [
            'full_name' => ['required', 'string', 'min:3', 'max:150', ...self::NAME],
            'gender' => 'nullable|string|in:male,female',
            'phone_number' => ['required', 'string', 'regex:/^09\d{8}$/', Rule::unique('tour_guides', 'phone_number')->ignore($g->license_number, 'license_number')],
            'birth_date' => 'nullable|date_format:Y-m-d|before:today',
            'years_of_experience' => 'nullable|integer|min:2|max:40',
            'price_per_day' => 'nullable|numeric|min:0|max:100000',
            'bio' => 'nullable|string|max:2000',
            'license_expiry_date' => 'nullable|date_format:Y-m-d',
            'availability_status' => 'nullable|string|in:' . implode(',', TourGuide::AVAILABILITY),
            'speaks_english' => 'nullable|boolean',
            'speaks_french' => 'nullable|boolean',
            'speaks_italian' => 'nullable|boolean',
        ], [
            'full_name' => 'الاسم الكامل', 'gender' => 'الجنس', 'phone_number' => 'رقم الهاتف', 'birth_date' => 'تاريخ الميلاد',
            'years_of_experience' => 'سنوات الخبرة', 'price_per_day' => 'الأجر اليومي', 'bio' => 'النبذة',
            'license_expiry_date' => 'تاريخ انتهاء الترخيص', 'availability_status' => 'حالة التوافر',
        ], [
            'full_name.regex' => 'الاسم حروف فقط',
            'phone_number.regex' => 'رقم الهاتف يجب أن يبدأ بـ 09 ويتكون من 10 أرقام',
            'phone_number.unique' => 'رقم الهاتف مسجل لمرشد آخر',
            'years_of_experience.min' => 'سنوات الخبرة سنتان على الأقل',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if (!empty($data['birth_date'])) {
            $age = AgeRules::ageOn($data['birth_date']);
            if ($age < 18 || $age > 100) {
                return $this->error('تاريخ الميلاد غير منطقي؛ راجع السنة', 422);
            }
            // A new birth date must fit the guides' ages (25 to 55); an unchanged one is not judged again here
            if ($data['birth_date'] !== substr((string) $g->birth_date, 0, 10) && ($problem = AgeRules::guideProblem($data['birth_date']))) {
                return $this->error($problem, 422);
            }
        }
        $years = $data['years_of_experience'] ?? null;
        if ($years !== null && (int) $years !== (int) $g->years_of_experience
            && ($problem = AgeRules::experienceProblem($data['birth_date'] ?? $g->birth_date, (int) $years))) {
            return $this->error($problem, 422);
        }
        $values = array_filter($data, fn ($v) => $v !== null && $v !== '');
        foreach (['speaks_english', 'speaks_french', 'speaks_italian'] as $k) {
            if (array_key_exists($k, $data) && $data[$k] !== null) {
                $values[$k] = (bool) $data[$k];
            }
        }
        if (array_key_exists('bio', $data)) {
            $values['bio'] = trim((string) $data['bio']) ?: null;
        }
        $values['full_name'] = trim($data['full_name']);
        $g->update($values);
        return $this->saved('تم تعديل بيانات المرشد بنجاح', $g->fresh());
    }

    private function driver(Request $request, string $id): JsonResponse
    {
        $d = Driver::find(trim($id));
        if (!$d) {
            return $this->error('حساب السائق غير موجود', 404);
        }
        $data = $this->validateArabic($request, [
            'full_name' => ['required', 'string', 'min:3', 'max:150', ...self::NAME],
            'phone_number' => ['required', 'string', 'regex:/^09\d{8}$/', Rule::unique('drivers', 'phone_number')->ignore($d->driver_license_number, 'driver_license_number')],
            'license_date_valid' => 'required|date_format:Y-m-d',
        ], ['full_name' => 'اسم السائق', 'phone_number' => 'رقم الهاتف', 'license_date_valid' => 'صلاحية الرخصة'], [
            'full_name.regex' => 'الاسم حروف فقط',
            'phone_number.regex' => 'رقم الهاتف يجب أن يبدأ بـ 09 ويتكون من 10 أرقام',
            'phone_number.unique' => 'رقم الهاتف مسجل لسائق آخر',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if ($problem = $this->pastDateError($data['license_date_valid'], $d->license_date_valid?->format('Y-m-d'), 'تاريخ صلاحية الرخصة')) {
            return $this->error($problem, 422);
        }
        $d->update(['full_name' => trim($data['full_name']), 'phone_number' => $data['phone_number'], 'license_date_valid' => $data['license_date_valid']]);
        return $this->saved('تم تعديل بيانات السائق بنجاح', $d->fresh());
    }

    private function advertiser(Request $request, string $id): JsonResponse
    {
        $o = EventOrganizer::query()->whereNotNull('email')->find((int) $id);
        if (!$o) {
            return $this->error('حساب المعلن غير موجود', 404);
        }
        $data = $this->validateArabic($request, [
            'organizer_name' => ['required', 'string', 'min:2', 'max:200', 'regex:/\p{L}{2,}/u'],
            'organizer_type' => 'required|string|in:جهة حكومية,شركة خاصة,جمعية أهلية,فرد',
            'contact_person' => ['required', 'string', 'min:3', 'max:150', ...self::NAME],
            'contact_phone' => ['required', 'string', 'regex:/^(09\d{8}|0[1-8]\d{7,8})$/'],
            'license_number' => ['nullable', 'string', 'max:100', 'regex:/^[\p{L}\p{N}\s\/\-]+$/u'],
            'account_status' => 'required|string|in:' . EventOrganizer::ACTIVE . ',' . EventOrganizer::RESTRICTED . ',' . EventOrganizer::SUSPENDED,
        ], [
            'organizer_name' => 'اسم الجهة', 'organizer_type' => 'نوع الجهة', 'contact_person' => 'اسم المسؤول',
            'contact_phone' => 'رقم الهاتف', 'license_number' => 'رقم الترخيص', 'account_status' => 'حالة الحساب',
        ], [
            'organizer_name.regex' => 'اكتب اسم الجهة بالحروف',
            'contact_person.regex' => 'اسم المسؤول حروف فقط',
            'contact_phone.regex' => 'رقم الهاتف غير صحيح. مثال: 0912345678 أو 0213330044',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $before = $o->account_status;
        $o->update([
            'organizer_name' => trim($data['organizer_name']),
            'organizer_type' => $data['organizer_type'],
            'contact_person' => trim($data['contact_person']),
            'contact_phone' => $data['contact_phone'],
            'license_number' => trim((string) ($data['license_number'] ?? '')) ?: null,
            'account_status' => $data['account_status'],
        ]);
        // A suspended advertiser is refused on the next request (RequireRole checks the status)
        $this->tellAdvertiser($o, $before, $data['account_status'], null);
        return $this->saved('تم تعديل بيانات المعلن بنجاح', $o->fresh());
    }

    /**
     * One-click status of an advertiser from the admin's list: «نشط», «مقيّد» (signs in, sends nothing, ads hidden)
     * or «موقوف» (cannot sign in, ads hidden). The ads themselves are kept; lifting the restriction shows them again.
     */
    public function advertiserStatus(Request $request, string $id): JsonResponse
    {
        $o = EventOrganizer::query()->whereNotNull('email')->find((int) $id);
        if (!$o) {
            return $this->error('حساب المعلن غير موجود', 404);
        }
        $data = $this->validateArabic($request, [
            'account_status' => 'required|string|in:' . EventOrganizer::ACTIVE . ',' . EventOrganizer::RESTRICTED . ',' . EventOrganizer::SUSPENDED,
            'reason' => 'nullable|string|max:300',
        ], ['account_status' => 'حالة الحساب', 'reason' => 'سبب التقييد']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $before = $o->account_status;
        $o->update(['account_status' => $data['account_status']]);
        $this->tellAdvertiser($o, $before, $data['account_status'], trim((string) ($data['reason'] ?? '')) ?: null);
        $message = match ($data['account_status']) {
            EventOrganizer::RESTRICTED => 'تم تقييد حساب المعلن، وأُخفيت إعلاناته من المنصة والتطبيق',
            EventOrganizer::SUSPENDED => 'تم إيقاف حساب المعلن، وأُخفيت إعلاناته من المنصة والتطبيق',
            default => 'تم رفع التقييد، وعادت إعلانات المعلن المنشورة للظهور',
        };
        return $this->saved($message, $o->fresh());
    }

    // The advertiser is told when their account is restricted or the restriction is lifted (link: their ads)
    private function tellAdvertiser(EventOrganizer $o, ?string $before, string $after, ?string $reason): void
    {
        if (($before ?: EventOrganizer::ACTIVE) === $after) {
            return;
        }
        [$title, $body] = match ($after) {
            EventOrganizer::RESTRICTED => ['تم تقييد حسابك',
                'إعلاناتك مخفية عن السياح ولا يمكنك إرسال إعلان جديد الآن.' . ($reason ? " السبب: {$reason}" : '') . ' تواصل مع الدعم لرفع التقييد.'],
            EventOrganizer::SUSPENDED => ['تم إيقاف حسابك', 'إعلاناتك مخفية عن السياح. تواصل مع إدارة المنصة.'],
            default => ['رُفع التقييد عن حسابك', 'عادت إعلاناتك المنشورة للظهور، ويمكنك إرسال إعلانات جديدة.'],
        };
        $this->notify('advertiser-account-' . $o->organizer_id . '-' . now('Africa/Tripoli')->format('YmdHis'), 'advertiser',
            (string) $o->organizer_id, 'system', $title, \Illuminate\Support\Str::limit($body, 200), '/dashboard/advertiser?tab=offers');
    }

    private function saved(string $message, $row): JsonResponse
    {
        return response()->json(['success' => true, 'message' => $message, 'data' => $row]);
    }
}
