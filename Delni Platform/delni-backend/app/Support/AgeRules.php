<?php

namespace App\Support;

use App\Http\Controllers\Api\GuideController;
use App\Models\Notification;
use Carbon\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Ages on Delni, worked out from the birth date (tourists.birth_date, tour_guides.birth_date):
 *  - a tourist registers from 16 to 80; from 70 a caution is shown before booking a trip, the server refuses the booking
 *    until it is accepted (senior_ack), and the trip's guide is told the tourist's age;
 *  - a guide registers from 25 to 55. A verified guide who passes 55 (turns 56) is told WARN_DAYS before,
 *    then restricted («موقوف», age_suspended_at), and the admin is told. Nothing is deleted. The admin gets the list of
 *    the guide's upcoming trips with both notices, then once a day until each has another guide. No trip that ends on or
 *    after the limit day can be given to the guide.
 * The guide check runs from the scheduler (daily) and, at most once an hour, when notifications are loaded.
 */
class AgeRules
{
    public const TOURIST_MIN = 16;
    public const TOURIST_MAX = 80;
    public const TOURIST_CAUTION_FROM = 70;
    public const GUIDE_MIN = 25;
    public const GUIDE_MAX = 55;
    private const WARN_DAYS = 30;

    public static function ageOn(string $birthDate, ?Carbon $on = null): int
    {
        // Carbon 3 returns a fraction: the completed years are the whole part
        return (int) floor(abs(Carbon::parse($birthDate)->diffInYears(($on ?? now('Africa/Tripoli'))->copy()->startOfDay())));
    }

    /** Arabic reason the birth date is refused, or null when it is accepted. */
    public static function touristProblem(string $birthDate): ?string
    {
        $age = self::ageOn($birthDate);
        if ($age < self::TOURIST_MIN) {
            return 'عذراً، التسجيل في منصة «دلّني» متاح لمن أتمّ ' . self::TOURIST_MIN . ' سنة فأكثر. نتطلع لاستقبالك عند بلوغك السن المناسب.';
        }
        if ($age > self::TOURIST_MAX) {
            return 'عذراً، التسجيل متاح حتى عمر ' . self::TOURIST_MAX . ' سنة حرصاً على سلامتكم في الرحلات.';
        }
        return null;
    }

    /** Arabic reason the years of experience do not fit the guide's age (work starts at 18), or null. */
    public static function experienceProblem($birthDate, int $years): ?string
    {
        if (!$birthDate) {
            return null;
        }
        $most = max(0, self::ageOn((string) $birthDate) - 18);
        return $years > $most ? "سنوات الخبرة ({$years}) لا تناسب العمر؛ أقصاها {$most} سنة لهذا العمر" : null;
    }

    public static function guideProblem(string $birthDate): ?string
    {
        $age = self::ageOn($birthDate);
        if ($age < self::GUIDE_MIN || $age > self::GUIDE_MAX) {
            return 'التسجيل كمرشد سياحي متاح لمن تتراوح أعمارهم بين ' . self::GUIDE_MIN . ' و' . self::GUIDE_MAX . ' سنة.';
        }
        return null;
    }

    /** The tourist's age when it is 70 or more (caution before booking), else null (also without a birth date). */
    public static function seniorAge(?string $birthDate): ?int
    {
        if (!$birthDate) {
            return null;
        }
        $age = self::ageOn($birthDate);
        return $age >= self::TOURIST_CAUTION_FROM ? $age : null;
    }

    /** Arabic reason a booking is refused because a tourist of 70 or more did not accept the caution, or null. */
    public static function seniorAckProblem(?string $birthDate, bool $accepted): ?string
    {
        return self::seniorAge($birthDate) !== null && !$accepted
            ? 'يرجى قراءة تنبيه السلامة وتأكيده قبل إتمام الحجز. إن لم يظهر لك التنبيه فحدّث الصفحة أو التطبيق ثم سجّل الدخول من جديد.'
            : null;
    }

    /** The time the caution was accepted, for the booking's row (empty until upgrade_2027-01-07.sql has been run). */
    public static function seniorAckColumn(string $table, ?string $birthDate): array
    {
        static $has = [];
        if (self::seniorAge($birthDate) === null || !($has[$table] ??= Schema::hasColumn($table, 'senior_ack_at'))) {
            return [];
        }
        return ['senior_ack_at' => now('Africa/Tripoli')];
    }

    /** Added to the guide's notices about a tourist of 70 or more; empty for the others. */
    public static function guideNote(?string $birthDate): string
    {
        $age = self::seniorAge($birthDate);
        return $age === null ? '' : " عمر السائح {$age} سنة، فراعِ راحته في المشي والتنقل.";
    }

    /** Arabic reason a guide cannot take a trip because they pass the age limit before it is over, or null. */
    public static function guideTripProblem(string $license, string $lastDay): ?string
    {
        $g = DB::table('tour_guides')->where('license_number', $license)->first(['full_name', 'birth_date']);
        if (!$g?->birth_date) {
            return null;
        }
        $limit = self::limitDay((string) $g->birth_date)->toDateString();
        return substr($lastDay, 0, 10) >= $limit
            ? "المرشد ({$g->full_name}) يتجاوز العمر المسموح للمرشدين (" . self::GUIDE_MAX . " سنة) بتاريخ {$limit}، قبل انتهاء الرحلة. يرجى اختيار مرشد آخر."
            : null;
    }

    /** The day a guide passes the limit: their 56th birthday. */
    private static function limitDay(string $birthDate): Carbon
    {
        return Carbon::parse($birthDate, 'Africa/Tripoli')->startOfDay()->addYears(self::GUIDE_MAX + 1);
    }

    public static function runHourly(): void
    {
        if (Cache::add('guide-age-check', true, now()->addHour())) {
            self::checkGuides();
        }
    }

    /** Warns, then restricts, verified guides who pass the age limit. Returns [warned, restricted]. */
    public static function checkGuides(?string $onlyLicense = null): array
    {
        $today = now('Africa/Tripoli')->startOfDay();
        $warned = $restricted = 0;
        $guides = DB::table('tour_guides')->whereNotNull('birth_date')->where('verification_status', 'موثق')
            ->whereNull('age_suspended_at')
            ->when($onlyLicense, fn ($q) => $q->where('license_number', $onlyLicense))
            ->get(['license_number', 'full_name', 'birth_date', 'age_warned_at']);

        foreach ($guides as $g) {
            $limit = self::limitDay((string) $g->birth_date);
            if ($today->greaterThanOrEqualTo($limit)) {
                DB::table('tour_guides')->where('license_number', $g->license_number)->update([
                    'verification_status' => 'موقوف',
                    'age_suspended_at' => now('Africa/Tripoli'),
                ]);
                self::send("guide-age-suspended-{$g->license_number}", 'guide', $g->license_number,
                    'تم تقييد حسابك كمرشد سياحي',
                    'نشكرك على مسيرتك مع «دلّني». بلغتَ ' . (self::GUIDE_MAX + 1) . ' سنة، وهو أكبر من العمر المسموح للمرشدين في المنصة (' . self::GUIDE_MIN . '–' . self::GUIDE_MAX . ' سنة)، لذلك قُيّد حسابك. بياناتك ورحلاتك السابقة محفوظة، ويمكنك التواصل مع الإدارة لأي استفسار.',
                    '/dashboard/guide');
                self::send("guide-age-suspended-admin-{$g->license_number}", 'admin', null,
                    'تقييد مرشد لتجاوز العمر',
                    "قُيّد حساب المرشد {$g->full_name} ({$g->license_number}) تلقائياً لأن عمره تجاوز " . self::GUIDE_MAX . ' سنة.' . self::tripsNote($g->license_number),
                    "/dashboard/admin?tab=guides&focus={$g->license_number}");
                $restricted++;
            } elseif ($g->age_warned_at === null && $today->diffInDays($limit, false) <= self::WARN_DAYS) {
                $days = (int) $today->diffInDays($limit, false);
                DB::table('tour_guides')->where('license_number', $g->license_number)->update(['age_warned_at' => now('Africa/Tripoli')]);
                self::send("guide-age-warning-{$g->license_number}", 'guide', $g->license_number,
                    'تنبيه: اقتراب تقييد حسابك',
                    "سيُقيَّد حسابك كمرشد بعد {$days} يوماً (في {$limit->format('Y-m-d')}) لبلوغك " . (self::GUIDE_MAX + 1) . ' سنة، وهو أكبر من العمر المسموح للمرشدين (' . self::GUIDE_MIN . '–' . self::GUIDE_MAX . ' سنة). يرجى إنهاء رحلاتك القادمة قبل هذا التاريخ أو التواصل مع الإدارة.',
                    '/dashboard/guide');
                self::send("guide-age-warning-admin-{$g->license_number}", 'admin', null,
                    'مرشد يقترب من العمر المسموح',
                    "سيُقيَّد حساب المرشد {$g->full_name} ({$g->license_number}) تلقائياً في {$limit->format('Y-m-d')} لبلوغه " . (self::GUIDE_MAX + 1) . ' سنة.' . self::tripsNote($g->license_number),
                    "/dashboard/admin?tab=guides&focus={$g->license_number}");
                $warned++;
            }
        }
        if ($onlyLicense === null) {
            self::remindAboutTrips($today);
        }
        return [$warned, $restricted];
    }

    /** Once a day while a guide restricted for age still has upcoming trips: the admin is asked to choose another guide. */
    private static function remindAboutTrips(Carbon $today): void
    {
        $guides = DB::table('tour_guides')->where('verification_status', 'موقوف')
            ->whereNotNull('age_suspended_at')->where('age_suspended_at', '<', $today->format('Y-m-d H:i:s'))
            ->get(['license_number', 'full_name']);
        foreach ($guides as $g) {
            if ($note = self::tripsNote($g->license_number)) {
                self::send("guide-age-trips-{$g->license_number}-{$today->toDateString()}", 'admin', null,
                    'رحلات بحاجة إلى مرشد بديل',
                    "المرشد {$g->full_name} ({$g->license_number}) مقيَّد لتجاوز العمر.{$note}",
                    "/dashboard/admin?tab=guides&focus={$g->license_number}");
            }
        }
    }

    /** « رحلاته القادمة…» with the titles of the guide's upcoming trips, or empty when there are none. */
    private static function tripsNote(string $license): string
    {
        $titles = array_column(GuideController::upcomingTripItems($license), 'title');
        if (!$titles) {
            return '';
        }
        $more = count($titles) - 5;
        return ' رحلاته القادمة (' . count($titles) . ') تحتاج إلى مرشد بديل: «' . implode('»، «', array_slice($titles, 0, 5)) . '»'
            . ($more > 0 ? "، و{$more} غيرها" : '') . '.';
    }

    private static function send(string $key, string $role, ?string $recipientId, string $title, string $body, string $link): void
    {
        if (Notification::where('dedupe_key', $key)->exists()) {
            return;
        }
        $recipient = Notification::recipientColumns($role, $recipientId);
        if ($recipient === null) {
            return;
        }
        Notification::create($recipient + [
            'id' => 'notif-' . (int) (microtime(true) * 1000) . '-' . random_int(1000, 9999),
            'type' => 'system',
            'title' => $title,
            'body' => $body,
            'link' => $link,
            'is_read' => false,
            'created_at' => now('Africa/Tripoli'),
            'dedupe_key' => $key,
        ]);
    }
}
