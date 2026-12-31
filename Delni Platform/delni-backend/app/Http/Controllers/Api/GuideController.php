<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Models\TourGuide;
use App\Models\WeeklyTrip;
use App\Support\Actor;
use App\Support\ListInput;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Tour guides directory and admin verification (replaces the bridge's /guides and /guides/verify).
 * Guides are never deleted; the admin rejects or re-reviews them through verification_status.
 */
class GuideController extends Controller
{
    use JsonApiResponses;

    // «موقوف»: an approved guide whose account the admin restricted (no sign-in on the platform or the app)
    public const STATUSES = ['قيد المراجعة', 'موثق', 'مرفوض', 'موقوف'];

    // ?status=موثق limits the list (admin). Visitors see verified guides only, without their documents or email.
    public function index(Request $request): JsonResponse
    {
        $query = TourGuide::query()->orderBy('created_at')->orderBy('license_number');
        // Visitors never see the licence document, so it is not read either: it is stored in the row as a data URL
        // (several MB per guide), and reading it made every public guides list slow
        $admin = Actor::adminOf('guides', 'trips', 'private_trips');
        if (!$admin) {
            $columns = array_values(array_diff(Schema::getColumnListing('tour_guides'), ['digital_certificate_file']));
            $query->select($columns);
        }
        $status = $admin ? $request->input('status') : 'موثق';
        if ($status) {
            $query->where('verification_status', $status);
        }
        $guides = $query->get();

        return $this->listResponse($this->withDetails($guides));
    }

    // Admin only (route group): the stored licence document of one guide
    public function certificate(string $licenseNumber): JsonResponse
    {
        if (!TourGuide::whereKey($licenseNumber)->exists()) {
            return $this->error('المرشد غير موجود', 404);
        }
        // ?pending=1: the new document of a licence renewal still waiting for the admin
        if (request()->boolean('pending') && TourGuide::hasPendingLicence()) {
            $file = DB::table('tour_guides')->where('license_number', $licenseNumber)->value('pending_certificate_file');
            return response()->json(['success' => true, 'data' => ['file' => $file]]);
        }
        return response()->json(['success' => true, 'data' => ['file' => TourGuide::certificateFile($licenseNumber)]]);
    }

    /**
     * The admin decides on a verified guide's licence renewal (sent from the guide's profile):
     *  - approve: the new expiry date and/or document replace the current ones, and the guide is told
     *    (a guide restricted meanwhile for the old date comes back through LicenceRules once the date is past the window);
     *  - reject: the request is cleared with the reason; the current licence stays and its reminders go on.
     */
    public function licenceRenewal(Request $request, string $licenseNumber): JsonResponse
    {
        $guide = TourGuide::find($licenseNumber);
        if (!$guide) {
            return $this->error('المرشد غير موجود', 404);
        }
        $data = $this->validateArabic($request, [
            'decision' => 'required|string|in:approve,reject',
            'reason' => 'nullable|string|max:500',
        ], ['decision' => 'القرار', 'reason' => 'سبب الرفض']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $pending = TourGuide::hasPendingLicence()
            ? DB::table('tour_guides')->where('license_number', $licenseNumber)
                ->select('pending_license_expiry_date', 'pending_licence_at')
                ->selectRaw('CASE WHEN pending_certificate_file IS NULL THEN 0 ELSE 1 END AS has_file')->first()
            : null;
        if (!$pending || !$pending->pending_licence_at) {
            return $this->error('لا يوجد طلب تجديد ترخيص بانتظار المراجعة لهذا المرشد', 409);
        }
        $newDate = $pending->pending_license_expiry_date ? substr((string) $pending->pending_license_expiry_date, 0, 10) : null;
        $reason = trim((string) ($data['reason'] ?? ''));
        if ($data['decision'] === 'reject' && $reason === '') {
            return $this->error('يرجى كتابة سبب رفض التجديد ليعرف المرشد ما يجب تصحيحه', 422);
        }
        if ($data['decision'] === 'approve' && $newDate && $newDate <= now('Africa/Tripoli')->toDateString()) {
            return $this->error('تاريخ الانتهاء في الطلب قد مضى؛ ارفض الطلب ليرسل المرشد تاريخاً جديداً', 422);
        }

        $clear = ['pending_license_expiry_date' => null, 'pending_certificate_file' => null, 'pending_licence_at' => null];
        $stamp = now('Africa/Tripoli')->format('YmdHis');
        DB::transaction(function () use ($guide, $data, $newDate, $pending, $clear, $stamp, $reason) {
            if ($data['decision'] === 'approve') {
                $values = $clear;
                if ($newDate) {
                    $values['license_expiry_date'] = $newDate;
                }
                if ($pending->has_file) {
                    $values['digital_certificate_file'] = DB::raw('pending_certificate_file');
                }
                DB::table('tour_guides')->where('license_number', $guide->license_number)->update($values);
                $date = $newDate ?? $guide->license_expiry_date?->format('Y-m-d');
                // Same key as LicenceRules::notifyRenewals, so the guide is not told twice about the new date
                $this->notify($newDate ? "licence-renewed-guide-{$guide->license_number}-{$newDate}-guide" : "guide_renewal_ok_{$guide->license_number}_{$stamp}",
                    'guide', $guide->license_number, 'system', 'تم اعتماد تجديد ترخيصك',
                    'اعتمدت الإدارة تجديد ترخيص الإرشاد' . ($date ? "، وتاريخ انتهائه الآن ({$date})" : '') . '. شكراً لتجديده.',
                    '/dashboard/guide?tab=profile');
            } else {
                DB::table('tour_guides')->where('license_number', $guide->license_number)->update($clear);
                $this->notify("guide_renewal_rejected_{$guide->license_number}_{$stamp}", 'guide', $guide->license_number, 'system',
                    'لم يُعتمد تجديد ترخيصك',
                    "رفضت الإدارة طلب تجديد الترخيص. السبب: {$reason}. ترخيصك الحالي" . ($guide->license_expiry_date ? ' (ينتهي ' . $guide->license_expiry_date->format('Y-m-d') . ')' : '')
                        . ' ما زال كما هو؛ صحّح البيانات وأرسل التجديد من جديد من ملفك.',
                    '/dashboard/guide?tab=profile');
            }
        });

        return response()->json([
            'success' => true,
            'message' => $data['decision'] === 'approve' ? 'تم اعتماد تجديد الترخيص وإشعار المرشد' : 'تم رفض طلب التجديد وإشعار المرشد بالسبب',
            'data' => $this->withDetails(collect([TourGuide::find($licenseNumber)]))[0],
        ]);
    }

    public function show(string $licenseNumber): JsonResponse
    {
        $guide = TourGuide::find($licenseNumber);
        if (!$guide || (!Actor::adminOf('guides', 'trips', 'private_trips') && $guide->verification_status !== 'موثق')) {
            return $this->error('المرشد غير موجود', 404);
        }
        return response()->json(['success' => true, 'data' => $this->withDetails(collect([$guide]))[0]]);
    }

    public function verify(Request $request, string $licenseNumber): JsonResponse
    {
        $guide = TourGuide::find($licenseNumber);
        if (!$guide) {
            return $this->error('المرشد غير موجود', 404);
        }
        $data = $this->validateArabic($request, [
            'verification_status' => 'required|string|in:' . implode(',', self::STATUSES),
            // The applicant must know what to correct
            'rejection_reason' => 'nullable|string|max:500',
        ], ['verification_status' => 'حالة التوثيق', 'rejection_reason' => 'سبب الرفض']);
        if ($data instanceof JsonResponse) {
            return $data;
        }

        $status = $data['verification_status'];
        $reason = trim((string) ($data['rejection_reason'] ?? ''));
        if ($status === 'مرفوض' && mb_strlen($reason) < 5) {
            return $this->error('اكتب سبب الرفض (5 أحرف على الأقل)، ليعرف المرشد ما عليه تصحيحه.', 422);
        }
        if ($status === 'موثق' && $guide->birth_date && \App\Support\AgeRules::ageOn((string) $guide->birth_date) > \App\Support\AgeRules::GUIDE_MAX) {
            return $this->error('لا يمكن تفعيل حساب المرشد لأن عمره تجاوز ' . \App\Support\AgeRules::GUIDE_MAX . ' سنة', 422);
        }
        // A guide leaving the verified list must not keep upcoming trips nobody would lead
        if ($status !== 'موثق' && $guide->verification_status === 'موثق' && ($blocking = self::upcomingTripItems($guide->license_number))) {
            $action = $status === 'موقوف' ? 'التقييد' : 'الرفض';
            $titles = array_map(fn ($t) => $t['title'], $blocking);
            return response()->json([
                'success' => false,
                'status' => 'error',
                'message' => 'هذا المرشد معيّن لرحلة «' . implode('»، «', $titles) . "». يرجى الدخول للرحلة وتغيير المرشد ليتم {$action}.",
                'blocking_trips' => $blocking,
            ], 409);
        }
        DB::transaction(function () use ($guide, $status, $reason) {
            $guide->update(['verification_status' => $status]);
            // When the application was rejected: its licence file is deleted some time after (data retention policy)
            if (\App\Support\DataRetention::ready()) {
                DB::table('tour_guides')->where('license_number', $guide->license_number)
                    ->update(['rejected_at' => $status === 'مرفوض' ? now('Africa/Tripoli')->format('Y-m-d H:i:s') : null]);
            }
            $stamp = now('Africa/Tripoli')->format('YmdHis');
            if ($status === 'موثق') {
                $this->notify("guide_approved_{$guide->license_number}_{$stamp}", 'guide', $guide->license_number, 'system',
                    'تم اعتماد حسابك',
                    "أهلاً {$guide->full_name}، اعتمدت الإدارة رخصتك وأصبح حسابك فعّالاً.",
                    '/dashboard/guide?tab=overview');
            } elseif ($status === 'موقوف') {
                $this->notify("guide_suspended_{$guide->license_number}_{$stamp}", 'guide', $guide->license_number, 'system',
                    'تم تقييد حسابك',
                    "قيّدت الإدارة حسابك، ولا يمكنك الدخول حتى يُعاد تفعيله.",
                    '/auth/login');
            } elseif ($status === 'مرفوض') {
                $this->notify("guide_rejected_{$guide->license_number}_{$stamp}", 'guide', $guide->license_number, 'system',
                    'لم يُعتمد طلبك',
                    "سبب الرفض: {$reason}",
                    '/auth/login');
            }
        });

        return response()->json([
            'success' => true,
            'message' => match ($status) {
                'موثق' => 'تم اعتماد وتفعيل حساب المرشد السياحي بنجاح',
                'موقوف' => 'تم تقييد حساب المرشد، ولا يمكنه الدخول إلى المنصة أو التطبيق حتى إعادة تفعيله',
                default => 'تم تحديث حالة المرشد بنجاح',
            },
            'data' => $this->withDetails(collect([$guide->fresh()]))[0],
        ]);
    }

    // Structured list of the guide's active daily trips, weekly trips not yet ended, and private trips still running or ahead
    public static function upcomingTripItems(string $license): array
    {
        $today = now('Africa/Tripoli')->toDateString();
        $daily = DB::table('daily_trips')->where('guide_license_number', $license)->where('is_active', true)
            ->where(fn ($q) => $q->whereNull('guide_approval_status')->orWhere('guide_approval_status', '<>', WeeklyTrip::GUIDE_DECLINED))
            ->get(['daily_trip_id', 'trip_title', 'guide_approval_status'])
            ->map(fn ($t) => [
                'id' => (string) $t->daily_trip_id,
                'kind' => 'daily',
                'title' => (string) $t->trip_title,
                'schedule' => 'رحلة يومية متكررة',
                'status' => (string) ($t->guide_approval_status ?? 'وافق المرشد'),
            ]);
        $weekly = DB::table('multi_day_trips')->where('guide_license_number', $license)->where('is_active', true)
            ->where('end_date', '>=', $today)
            ->where(fn ($q) => $q->whereNull('guide_approval_status')->orWhere('guide_approval_status', '<>', WeeklyTrip::GUIDE_DECLINED))
            ->get(['weekly_trip_id', 'trip_title', 'start_date', 'end_date', 'guide_approval_status'])
            ->map(fn ($t) => [
                'id' => (string) $t->weekly_trip_id,
                'kind' => 'weekly',
                'title' => (string) $t->trip_title,
                'schedule' => substr((string) $t->start_date, 0, 10) . ' ← ' . substr((string) $t->end_date, 0, 10),
                'status' => (string) ($t->guide_approval_status ?? 'وافق المرشد'),
            ]);
        $privateEndExpr = DB::getDriverName() === 'sqlite'
            ? "date(preferred_start_date, '+' || duration_days || ' days') > ?"
            : 'DATEADD(day, duration_days, preferred_start_date) > ?';
        $private = DB::table('private_trips')->where('guide_license_number', $license)
            ->whereIn('status_order', [PrivateTripController::GUIDE_PENDING, PrivateTripController::QUOTED, PrivateTripController::CONFIRMED])
            ->whereRaw($privateEndExpr, [$today])
            ->get(['private_trip_id', 'preferred_start_date', 'duration_days', 'status_order'])
            ->map(fn ($t) => [
                'id' => (string) $t->private_trip_id,
                'kind' => 'private',
                'title' => "رحلة خاصة #{$t->private_trip_id}",
                'schedule' => substr((string) $t->preferred_start_date, 0, 10) . " ({$t->duration_days} أيام)",
                'status' => (string) $t->status_order,
            ]);
        return $daily->concat($weekly)->concat($private)->values()->all();
    }

    /**
     * Adds landmarks of expertise, working days, regions and ratings (from the guide's daily/weekly trip reviews).
     */
    /**
     * Daily trips (active, not declined by the guide) and weekly trips (active, not ended, not declined) per guide.
     * A guide with any of them is not offered for private trips.
     */
    public static function scheduledTripCounts(array $licenses): array
    {
        if (!$licenses) {
            return [];
        }
        $today = now('Africa/Tripoli')->toDateString();
        $notDeclined = fn ($q) => $q->whereNull('guide_approval_status')->orWhere('guide_approval_status', '<>', 'اعتذر المرشد');
        $daily = DB::table('daily_trips')->whereIn('guide_license_number', $licenses)->where('is_active', true)->where($notDeclined)
            ->groupBy('guide_license_number')->selectRaw('guide_license_number, COUNT(*) as total')->pluck('total', 'guide_license_number');
        $weekly = DB::table('multi_day_trips')->whereIn('guide_license_number', $licenses)->where('is_active', true)
            ->where('end_date', '>=', $today)->where($notDeclined)
            ->groupBy('guide_license_number')->selectRaw('guide_license_number, COUNT(*) as total')->pluck('total', 'guide_license_number');
        $counts = [];
        foreach ($licenses as $lic) {
            $counts[$lic] = (int) ($daily[$lic] ?? 0) + (int) ($weekly[$lic] ?? 0);
        }
        return $counts;
    }

    private function withDetails($guides): array
    {
        $licenses = $guides->pluck('license_number')->all();
        if (!$licenses) {
            return [];
        }

        $places = DB::table('guide_places as gp')
            ->join('places_tourist as pt', 'gp.place_id', '=', 'pt.place_id')
            ->whereIn('gp.license_number', $licenses)
            ->select('gp.license_number', 'pt.place_id', 'pt.city as place_name', 'pt.city', 'pt.category', 'pt.place_image')
            ->get()->groupBy('license_number');
        $days = DB::table('guide_working_days')->whereIn('license_number', $licenses)->get()->groupBy('license_number');

        $ratings = DB::query()->fromSub(
            DB::table('reviews_daily_trips as r')->join('daily_trips as t', 'r.daily_trip_id', '=', 't.daily_trip_id')
                ->select('t.guide_license_number as license_number', 'r.stars_rating')
                ->unionAll(
                    DB::table('reviews_multi_day_trips as r')->join('multi_day_trips as t', 'r.weekly_trip_id', '=', 't.weekly_trip_id')
                        ->select('t.guide_license_number as license_number', 'r.stars_rating')
                ),
            'all_reviews'
        )->whereIn('license_number', $licenses)
            ->groupBy('license_number')
            ->selectRaw('license_number, AVG(CAST(stars_rating AS FLOAT)) as rating_avg, COUNT(*) as reviews_count')
            ->get()->keyBy('license_number');

        // Tours already run: accepted weekly trips past their end date and confirmed private trips past their last day
        $today = now('Africa/Tripoli')->toDateString();
        $privateEndPast = DB::getDriverName() === 'sqlite'
            ? "date(preferred_start_date, '+' || (duration_days - 1) || ' days') < ?"
            : 'DATEADD(day, duration_days - 1, preferred_start_date) < ?';
        $completed = DB::query()->fromSub(
            DB::table('multi_day_trips')->whereIn('guide_license_number', $licenses)->where('end_date', '<', $today)
                ->where(fn ($q) => $q->whereNull('guide_approval_status')->orWhere('guide_approval_status', WeeklyTrip::GUIDE_APPROVED))
                ->select('guide_license_number')
                ->unionAll(DB::table('private_trips')->whereIn('guide_license_number', $licenses)->where('status_order', PrivateTripController::CONFIRMED)
                    ->whereRaw($privateEndPast, [$today])->select('guide_license_number')),
            'done'
        )->groupBy('guide_license_number')->selectRaw('guide_license_number, COUNT(*) as total')->pluck('total', 'guide_license_number');
        $scheduled = $this->scheduledTripCounts($licenses);
        $isAdmin = Actor::adminOf('guides');
        return $guides->map(function (TourGuide $g) use ($places, $days, $ratings, $isAdmin, $completed, $scheduled) {
            $lic = $g->license_number;
            $myPlaces = ($places[$lic] ?? collect())->map(fn ($p) => (array) $p)->values();
            $rating = $ratings[$lic] ?? null;
            $fields = $isAdmin ? $g->toArray() : collect($g->toArray())->except(['digital_certificate_file', 'email', 'birth_date'])->all();
            return $fields + [
                'places' => $myPlaces->all(),
                'place_ids' => $myPlaces->pluck('place_id')->all(),
                'working_days' => ListInput::weekOrder(($days[$lic] ?? collect())->pluck('day_of_week')->all()),
                // the cities of the landmarks the guide works at
                'operating_regions' => $myPlaces->pluck('city')->filter()->unique()->values()->all(),
                'rating_avg' => $rating ? round((float) $rating->rating_avg, 1) : 0,
                'reviews_count' => $rating ? (int) $rating->reviews_count : 0,
                'total_tours_completed' => (int) ($completed[$lic] ?? 0),
                // Guides on a daily or weekly trip are kept for those trips: they are not offered for private trips
                'scheduled_trips_count' => (int) ($scheduled[$lic] ?? 0),
                'available_for_private' => ($scheduled[$lic] ?? 0) === 0 && $g->availability_status !== TourGuide::ON_LEAVE,
            ];
        })->values()->all();
    }
}
