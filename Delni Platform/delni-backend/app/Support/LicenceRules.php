<?php

namespace App\Support;

use App\Models\Notification;
use Illuminate\Support\Facades\DB;

/**
 * Licences of guides and drivers, and transport companies' contracts with the platform, in three stages:
 *  1. two months (60 days) before the end date: a reminder to renew;
 *  2. one month (30 days) before: a second reminder;
 *  3. two weeks (14 days) before: the account is restricted and cannot be used for anything until it is renewed.
 * Who is told:
 *  - guide: the guide and the admin;
 *  - driver: the driver, the admin and the driver's transport company;
 *  - transport company: the company and the admin.
 * Renewed before that (a later date after a reminder): the account and the admin are told (notifyRenewals).
 * A restricted account is stamped (licence_suspended_at). Once the date is renewed past the two-week window the
 * account is restored and told. An account stopped by hand (by the admin or the company, no stamp) is never restored here.
 * Runs inside ContractExpiryAlerts::run(): hourly, at most hourly when notifications load, and right after a save
 * that changes one of these dates (middleware expiry.recheck).
 */
class LicenceRules
{
    public const FIRST_NOTICE_DAYS = 60;
    public const SECOND_NOTICE_DAYS = 30;
    public const RESTRICT_DAYS = 14;

    // Each kind: table, key, name, date column, status column, active value, restricted value, label, link for the admin
    private const KINDS = [
        'guide' => ['tour_guides', 'license_number', 'full_name', 'license_expiry_date', 'verification_status', 'موثق', 'موقوف', 'ترخيص الإرشاد'],
        'driver' => ['drivers', 'driver_license_number', 'full_name', 'license_date_valid', 'account_status', 'نشط', 'موقوف', 'رخصة القيادة'],
        'company' => ['transportation_companies', 'contract_number', 'company_name', 'contract_end_date', 'verification_status', 'نشطة', 'موقوفة', 'عقد الشركة مع المنصة'],
    ];

    /** Returns [reminders sent, accounts restricted, accounts restored]. */
    public static function run(): array
    {
        $today = now('Africa/Tripoli')->startOfDay();
        $sent = $restricted = $restored = 0;
        foreach (self::KINDS as $kind => [$table, $key, $nameCol, $dateCol, $statusCol, $active, $stopped]) {
            $isSqlite = DB::getDriverName() === 'sqlite';
            $date = $isSqlite ? "{$dateCol} as end_date" : DB::raw("CONVERT(VARCHAR(10), {$dateCol}, 23) as end_date");
            $extra = $kind === 'driver' ? ['contract_number'] : [];

            // Renewed: restore what this rule restricted
            $renewed = DB::table($table)->whereNotNull('licence_suspended_at')
                ->where(fn ($q) => $q->whereNull($dateCol)->orWhere($dateCol, '>', $today->copy()->addDays(self::RESTRICT_DAYS)->toDateString()))
                ->get([$key . ' as id', $nameCol . ' as name', $statusCol . ' as status', $date, ...$extra]);
            foreach ($renewed as $row) {
                $values = ['licence_suspended_at' => null];
                // A guide also past the age limit stays restricted (AgeRules)
                $ageLocked = $kind === 'guide' && DB::table($table)->where($key, $row->id)->whereNotNull('age_suspended_at')->exists();
                if ($row->status === $stopped && !$ageLocked) {
                    $values[$statusCol] = $active;
                }
                DB::table($table)->where($key, $row->id)->update($values);
                $restored++;
                $sent += self::notifyRestored($kind, $row);
            }

            // Ending within 60 days (or already ended), still in use
            $rows = DB::table($table)->whereNotNull($dateCol)
                ->where($dateCol, '<=', $today->copy()->addDays(self::FIRST_NOTICE_DAYS)->toDateString())
                ->when($kind === 'guide', fn ($q) => $q->whereIn($statusCol, [$active, $stopped]))
                ->get([$key . ' as id', $nameCol . ' as name', $statusCol . ' as status', 'licence_suspended_at', $date, ...$extra]);
            foreach ($rows as $row) {
                $days = (int) $today->diffInDays(\Carbon\Carbon::parse($row->end_date, 'Africa/Tripoli')->startOfDay(), false);
                if ($days <= self::RESTRICT_DAYS) {
                    // Only an account in use is restricted (and stamped); one already stopped by hand is left as it is
                    if (!$row->licence_suspended_at && $row->status === $active) {
                        DB::table($table)->where($key, $row->id)->update([$statusCol => $stopped, 'licence_suspended_at' => now('Africa/Tripoli')]);
                        $restricted++;
                        $sent += self::notifyRestricted($kind, $row, $days);
                    }
                    continue;
                }
                if ($row->status !== $active) {
                    continue;
                }
                $stage = $days <= self::SECOND_NOTICE_DAYS ? 30 : 60;
                $sent += self::notifyReminder($kind, $row, $days, $stage);
            }
        }
        $sent += self::notifyRenewals($today);
        // Trips of a guide, driver or company restricted here: the admin is asked to assign another (App\Support\TripStaffing)
        TripStaffing::run();
        return [$sent, $restricted, $restored];
    }

    /**
     * A licence or contract that was reminded about (60 / 30 days, or restricted) and now has a later end date was
     * renewed: the account and the admin are told once per new date (the driver's company too). An account that
     * was restricted and came back already got «أُعيد تفعيل حسابك» (notifyRestored), so it is not told twice.
     */
    private static function notifyRenewals(\Carbon\CarbonInterface $today): int
    {
        $sent = 0;
        $oldDates = [];
        $keys = Notification::where('dedupe_key', 'like', 'licence-%')
            ->where('created_at', '>=', $today->copy()->subDays(self::FIRST_NOTICE_DAYS + 60))
            ->pluck('dedupe_key');
        foreach ($keys as $key) {
            if (preg_match('/^licence-(?:60|30|restricted)-(guide|driver|company)-(.+)-(\d{4}-\d{2}-\d{2})-(?:guide|driver|company|admin)$/', $key, $m)) {
                $oldDates[$m[1]][$m[2]] = max($oldDates[$m[1]][$m[2]] ?? '', $m[3]);
            }
        }
        foreach ($oldDates as $kind => $accounts) {
            [$table, $key, $nameCol, $dateCol] = self::KINDS[$kind];
            $isSqlite = DB::getDriverName() === 'sqlite';
            $date = $isSqlite ? "{$dateCol} as end_date" : DB::raw("CONVERT(VARCHAR(10), {$dateCol}, 23) as end_date");
            $extra = $kind === 'driver' ? ['contract_number'] : [];
            $rows = DB::table($table)->whereIn($key, array_keys($accounts))
                ->get([$key . ' as id', $nameCol . ' as name', 'licence_suspended_at', $date, ...$extra]);
            foreach ($rows as $row) {
                $old = $accounts[$row->id] ?? null;
                if (!$row->end_date || !$old || $row->end_date <= $old || $row->licence_suspended_at) {
                    continue;
                }
                // Already told: restored after a restriction, or a guide's renewal the admin approved (GuideController::licenceRenewal)
                if (Notification::where('dedupe_key', 'like', "licence-restored-{$kind}-{$row->id}-{$row->end_date}-%")
                    ->orWhere('dedupe_key', 'like', "licence-renewed-{$kind}-{$row->id}-{$row->end_date}-%")->exists()) {
                    continue;
                }
                $k = "licence-renewed-{$kind}-{$row->id}-{$row->end_date}";
                $sent += match ($kind) {
                    'guide' => self::send("{$k}-guide", 'guide', $row->id, 'تم تجديد ترخيص الإرشاد',
                            "سُجِّل تاريخ انتهاء ترخيصك الجديد ({$row->end_date}) بدلاً من ({$old}). شكراً لتجديده، وحسابك مستمر دون تقييد.",
                            '/dashboard/guide?tab=profile')
                        + self::send("{$k}-admin", 'admin', null, "جدّد المرشد ({$row->name}) ترخيصه",
                            "حدّث المرشد ({$row->name}) برقم ({$row->id}) تاريخ انتهاء ترخيص الإرشاد من ({$old}) إلى ({$row->end_date}). راجع وثيقة الترخيص في ملفه للتأكد.",
                            "/dashboard/admin?tab=guides&focus={$row->id}"),
                    'driver' => self::send("{$k}-driver", 'driver', $row->id, 'تم تجديد رخصة القيادة',
                            "سُجِّل تاريخ انتهاء رخصتك الجديد ({$row->end_date}) بدلاً من ({$old}). حسابك مستمر دون تقييد.",
                            '/dashboard/driver')
                        + ($row->contract_number ? self::send("{$k}-company", 'company', $row->contract_number, "تم تجديد رخصة السائق {$row->name}",
                            "سُجِّل تاريخ انتهاء رخصة السائق ({$row->name}) الجديد ({$row->end_date}) بدلاً من ({$old}).",
                            "/dashboard/transport?tab=drivers&driver={$row->id}") : 0)
                        + self::send("{$k}-admin", 'admin', null, "تم تجديد رخصة السائق {$row->name}",
                            "حُدِّث تاريخ انتهاء رخصة السائق ({$row->name}) من ({$old}) إلى ({$row->end_date}).",
                            "/dashboard/admin?tab=drivers&driver={$row->id}"),
                    default => self::send("{$k}-company", 'company', $row->id, 'تم تجديد عقد شركتكم مع المنصة',
                            "جُدِّد عقد شركتكم مع منصة دلّني حتى ({$row->end_date}) بدلاً من ({$old}). شكراً لاستمرار الشراكة.",
                            '/dashboard/transport?tab=profile')
                        + self::send("{$k}-admin", 'admin', null, "تم تجديد عقد شركة النقل ({$row->name})",
                            "حُدِّث تاريخ انتهاء عقد شركة النقل ({$row->name}) من ({$old}) إلى ({$row->end_date}).",
                            "/dashboard/admin?tab=companies&focus=" . rawurlencode((string) $row->id)),
                };
            }
        }
        return $sent;
    }

    /** The message shown when a restricted account tries to sign in or use the platform. */
    public static function blockedMessage(string $kind, ?string $endDate): string
    {
        $on = $endDate ? ' (' . substr($endDate, 0, 10) . ')' : '';
        return match ($kind) {
            'guide' => "تم تقييد حسابك كمرشد سياحي لقرب انتهاء ترخيص الإرشاد{$on}. جدّد الترخيص وأرسل الوثيقة الجديدة وتاريخ انتهائها، فيُعاد تفعيل حسابك بعد مراجعة الإدارة.",
            'driver' => "تم تقييد حسابك لقرب انتهاء رخصة القيادة{$on}. جدّد الرخصة وسلّم نسخة منها لشركة النقل لتحدّث بياناتك، فيُعاد تفعيل حسابك تلقائياً.",
            default => "تم تقييد حساب الشركة لقرب انتهاء عقدها مع منصة دلّني{$on}. تواصل مع إدارة المنصة لتجديد العقد، فيُعاد تفعيل الحساب تلقائياً.",
        };
    }

    private static function notifyReminder(string $kind, object $row, int $days, int $stage): int
    {
        $left = self::daysInWords($days);
        $restrictOn = \Carbon\Carbon::parse($row->end_date)->subDays(self::RESTRICT_DAYS)->toDateString();
        $k = "licence-{$stage}-{$kind}-{$row->id}-{$row->end_date}";
        $warn = "سيُقيَّد الحساب تلقائياً يوم {$restrictOn} (قبل الانتهاء بأسبوعين) إن لم يُجدَّد.";
        return match ($kind) {
            'guide' => self::send("{$k}-guide", 'guide', $row->id, "ترخيص الإرشاد ينتهي بعد {$left}، جدّده الآن",
                    "ينتهي ترخيص الإرشاد الخاص بك بتاريخ {$row->end_date}، أي بعد {$left}. جدّده وحدّث تاريخ الانتهاء ووثيقة الترخيص في ملفك الشخصي. {$warn}",
                    '/dashboard/guide?tab=profile')
                + self::send("{$k}-admin", 'admin', null, "ترخيص المرشد ({$row->name}) ينتهي بعد {$left}",
                    "ينتهي ترخيص الإرشاد للمرشد ({$row->name}) برقم ({$row->id}) بتاريخ {$row->end_date}، أي بعد {$left}. {$warn}",
                    "/dashboard/admin?tab=guides&focus={$row->id}"),
            'driver' => self::send("{$k}-driver", 'driver', $row->id, "رخصة القيادة تنتهي بعد {$left}، جدّدها الآن",
                    "تنتهي رخصة قيادتك بتاريخ {$row->end_date}، أي بعد {$left}. جدّدها وسلّم نسخة منها لشركة النقل لتحدّث تاريخها في بياناتك. {$warn}",
                    '/dashboard/driver')
                + ($row->contract_number ? self::send("{$k}-company", 'company', $row->contract_number, "رخصة السائق {$row->name} تنتهي بعد {$left}",
                    "تنتهي رخصة قيادة السائق ({$row->name}) بتاريخ {$row->end_date}، أي بعد {$left}. تابع تجديدها وحدّث تاريخ الرخصة في بياناته. {$warn}",
                    "/dashboard/transport?tab=drivers&driver={$row->id}") : 0)
                + self::send("{$k}-admin", 'admin', null, "رخصة السائق {$row->name} تنتهي بعد {$left}",
                    "تنتهي رخصة قيادة السائق ({$row->name}) بتاريخ {$row->end_date}، أي بعد {$left}. {$warn}",
                    "/dashboard/admin?tab=drivers&driver={$row->id}"),
            default => self::send("{$k}-company", 'company', $row->id, "عقد شركتكم مع المنصة ينتهي بعد {$left}",
                    "ينتهي عقد شركتكم مع منصة دلّني بتاريخ {$row->end_date}، أي بعد {$left}. تواصلوا مع إدارة المنصة لتجديده. {$warn}",
                    '/dashboard/transport?tab=profile')
                + self::send("{$k}-admin", 'admin', null, "عقد شركة النقل ({$row->name}) ينتهي بعد {$left}",
                    "ينتهي عقد الشراكة مع شركة النقل ({$row->name}) بتاريخ {$row->end_date}، أي بعد {$left}. {$warn}",
                    "/dashboard/admin?tab=companies&focus=" . rawurlencode((string) $row->id)),
        };
    }

    private static function notifyRestricted(string $kind, object $row, int $days): int
    {
        $k = "licence-restricted-{$kind}-{$row->id}-{$row->end_date}";
        $when = $days > 0 ? 'ينتهي بتاريخ ' . $row->end_date : 'انتهى بتاريخ ' . $row->end_date;
        return match ($kind) {
            'guide' => self::send("{$k}-guide", 'guide', $row->id, 'تم تقييد حسابك: ترخيص الإرشاد قارب على الانتهاء',
                    "ترخيص الإرشاد الخاص بك {$when}، فتم تقييد حسابك ولا يمكن استخدامه لأي غرض حتى تجدده. أرسل الوثيقة الجديدة وتاريخ انتهائها من صفحة تسجيل الدخول، وبعد مراجعة الإدارة يعود حسابك.",
                    '/auth/login')
                + self::send("{$k}-admin", 'admin', null, "تم تقييد حساب المرشد ({$row->name})",
                    "قُيِّد حساب المرشد ({$row->name}) برقم ({$row->id}) تلقائياً، لأن ترخيص الإرشاد {$when}. يعود الحساب بعد تجديد الترخيص.",
                    "/dashboard/admin?tab=guides&focus={$row->id}"),
            'driver' => self::send("{$k}-driver", 'driver', $row->id, 'تم تقييد حسابك: رخصة القيادة قاربت على الانتهاء',
                    "رخصة قيادتك {$when}، فتم تقييد حسابك ولا يمكن استخدامه حتى تجددها. سلّم نسخة الرخصة الجديدة لشركة النقل لتحدّث بياناتك، فيعود حسابك تلقائياً.",
                    '/auth/login')
                + ($row->contract_number ? self::send("{$k}-company", 'company', $row->contract_number, "تم تقييد حساب السائق {$row->name}",
                    "قُيِّد حساب السائق ({$row->name}) تلقائياً ولا يمكنه استخدام المنصة، لأن رخصة قيادته {$when}. حدّث تاريخ الرخصة في بياناته بعد تجديدها فيعود الحساب تلقائياً، ولا تُسند إليه رحلات قبل ذلك.",
                    "/dashboard/transport?tab=drivers&driver={$row->id}") : 0)
                + self::send("{$k}-admin", 'admin', null, "تم تقييد حساب السائق {$row->name}",
                    "قُيِّد حساب السائق ({$row->name}) تلقائياً، لأن رخصة قيادته {$when}.",
                    "/dashboard/admin?tab=drivers&driver={$row->id}"),
            default => self::send("{$k}-company", 'company', $row->id, 'تم تقييد حساب شركتكم',
                    "عقد شركتكم مع منصة دلّني {$when}، فتم تقييد حساب الشركة ولا يمكن استخدامه لأي غرض حتى يُجدَّد العقد. تواصلوا مع إدارة المنصة.",
                    '/auth/login')
                + self::send("{$k}-admin", 'admin', null, "تم تقييد حساب شركة النقل ({$row->name})",
                    "قُيِّد حساب شركة النقل ({$row->name}) تلقائياً، لأن عقدها مع المنصة {$when}. جدّد العقد ليعود الحساب.",
                    "/dashboard/admin?tab=companies&focus=" . rawurlencode((string) $row->id)),
        };
    }

    private static function notifyRestored(string $kind, object $row): int
    {
        $k = "licence-restored-{$kind}-{$row->id}-" . ($row->end_date ?: 'none');
        return match ($kind) {
            'guide' => self::send("{$k}-guide", 'guide', $row->id, 'أُعيد تفعيل حسابك', 'تم تحديث ترخيص الإرشاد الخاص بك، وأُعيد تفعيل حسابك. مرحباً بعودتك.', '/dashboard/guide')
                + self::send("{$k}-admin", 'admin', null, "أُعيد تفعيل حساب المرشد ({$row->name})", "جُدِّد ترخيص المرشد ({$row->name}) حتى {$row->end_date}، فأُعيد تفعيل حسابه.", "/dashboard/admin?tab=guides&focus={$row->id}"),
            'driver' => self::send("{$k}-driver", 'driver', $row->id, 'أُعيد تفعيل حسابك', "جُدِّدت رخصة قيادتك حتى {$row->end_date}، وأُعيد تفعيل حسابك. مرحباً بعودتك.", '/dashboard/driver')
                + ($row->contract_number ? self::send("{$k}-company", 'company', $row->contract_number, "أُعيد تفعيل حساب السائق {$row->name}", "جُدِّدت رخصة السائق ({$row->name}) حتى {$row->end_date}، فأُعيد تفعيل حسابه.", "/dashboard/transport?tab=drivers&driver={$row->id}") : 0)
                + self::send("{$k}-admin", 'admin', null, "أُعيد تفعيل حساب السائق {$row->name}", "جُدِّدت رخصة السائق ({$row->name}) حتى {$row->end_date}، فأُعيد تفعيل حسابه.", "/dashboard/admin?tab=drivers&driver={$row->id}"),
            default => self::send("{$k}-company", 'company', $row->id, 'أُعيد تفعيل حساب شركتكم', "جُدِّد عقد شركتكم مع المنصة حتى {$row->end_date}، وأُعيد تفعيل الحساب.", '/dashboard/transport?tab=profile')
                + self::send("{$k}-admin", 'admin', null, "أُعيد تفعيل حساب شركة النقل ({$row->name})", "جُدِّد عقد شركة النقل ({$row->name}) حتى {$row->end_date}، فأُعيد تفعيل حسابها.", "/dashboard/admin?tab=companies&focus=" . rawurlencode((string) $row->id)),
        };
    }

    private static function daysInWords(int $days): string
    {
        return match (true) {
            $days === 1 => 'يوم واحد',
            $days === 2 => 'يومين',
            $days >= 3 && $days <= 10 => "{$days} أيام",
            default => "{$days} يوماً",
        };
    }

    // Creates the alert once (dedupe key); returns 1 when created
    private static function send(string $key, string $role, ?string $recipientId, string $title, string $body, string $link): int
    {
        if (Notification::where('dedupe_key', $key)->exists()) {
            return 0;
        }
        $recipient = Notification::recipientColumns($role, $recipientId);
        if ($recipient === null) {
            return 0;
        }
        Notification::create($recipient + [
            'id' => 'notif-' . (int) (microtime(true) * 1000) . '-' . random_int(1000, 9999),
            'type' => 'contract',
            'title' => $title,
            'body' => $body,
            'link' => $link,
            'is_read' => false,
            'created_at' => now('Africa/Tripoli'),
            'dedupe_key' => $key,
        ]);
        return 1;
    }
}
