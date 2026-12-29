<?php

namespace App\Support;

use App\Models\Notification;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Partner contracts follow the same steps as licences (LicenceRules), each sent once per expiry date:
 *  1. two months (60 days) before the expiry date: a reminder to renew;
 *  2. one month (30 days) before: a second reminder;
 *  3. two weeks (14 days) before: the partner is stopped («موقوف») and leaves the public pages until renewed;
 *  4. on the expiry date itself (or the first run after it, up to EXPIRED_LOOKBACK days later): «انتهى العقد».
 * Covered:
 *  - hotel, restaurant/cafe, mall and beach/lake contracts: the admin (handicrafts have no contract with Delni)
 *  - promotional ads (events): the advertiser who sent the ad and the admin, ADS_DAYS_BEFORE (3) days before the
 *    ad's last day and the day after it ends; each alert opens that ad
 * Guides' and drivers' licences and transport companies' contracts follow App\Support\LicenceRules (run from here):
 * reminders 60 and 30 days before, then the account is restricted 14 days before.
 * Runs from the scheduler (hourly) and, at most once an hour, when notifications are loaded,
 * so it also works when no scheduler process is running.
 */
class ContractExpiryAlerts
{
    private const DAYS_BEFORE = LicenceRules::FIRST_NOTICE_DAYS;
    private const SECOND_NOTICE_DAYS = LicenceRules::SECOND_NOTICE_DAYS;
    public const RESTRICT_DAYS = LicenceRules::RESTRICT_DAYS;

    /** A partner whose contract ends on or before this date (two weeks from today) is stopped and hidden from tourists */
    public static function stopDate(): string
    {
        return now('Africa/Tripoli')->startOfDay()->addDays(self::RESTRICT_DAYS)->toDateString();
    }

    // Ads run for days or weeks, so they are announced closer to their end
    private const ADS_DAYS_BEFORE = 3;
    private const ADS_LOOKBACK = 7;

    // An expiry older than this is not announced any more (avoids a flood of old alerts the first time it runs)
    private const EXPIRED_LOOKBACK = 30;

    // Admin dashboard section for each kind of contract
    private const ADMIN_TABS = ['h' => 'hotels', 'r' => 'restaurants', 'm' => 'malls', 'b' => 'beaches', 't' => 'companies'];

    // Table => its visibility column (beaches use «status», the partners «partnership_status»)
    private const STATUS_COLUMN = ['hotels' => 'partnership_status', 'restaurants_cafes' => 'partnership_status', 'malls' => 'partnership_status',
        'beaches' => 'status'];

    // code => [label, table, id column, name column]
    private const SOURCES = [
        'h' => ['فندق', 'hotels', 'hotel_id', 'hotel_name'],
        'r' => ['مطعم/مقهى', 'restaurants_cafes', 'facility_id', 'facility_name'],
        'm' => ['مول/مركز تجاري', 'malls', 'mall_id', 'mall_name'],
        'b' => ['شاطئ/بحيرة', 'beaches', 'beach_id', 'beach_name'],
    ];

    public static function runHourly(): void
    {
        if (Cache::add('contract-expiry-check', true, now()->addHour())) {
            self::run();
        }
    }

    // Returns how many new alerts were created
    public static function run(): int
    {
        $today = now('Africa/Tripoli')->startOfDay();
        $from = $today->copy()->subDays(self::EXPIRED_LOOKBACK)->toDateString();
        $to = $today->copy()->addDays(self::DAYS_BEFORE)->toDateString();
        $isSqlite = DB::getDriverName() === 'sqlite';
        $dateAs = fn (string $column) => $isSqlite ? "{$column} as end_date" : DB::raw("CONVERT(VARCHAR(10), {$column}, 23) as end_date");
        $created = 0;

        // Hotels, restaurants/cafes, malls and beaches whose contract ends within two weeks (or has ended) are stopped
        // («موقوف»): they leave the public pages of the site and the app until the admin renews the contract.
        self::suspendExpired($today->copy()->addDays(self::RESTRICT_DAYS)->toDateString());

        // Partnership contracts
        foreach (self::SOURCES as $code => [$label, $table, $idColumn, $nameColumn]) {
            if (!self::hasContract($table)) {
                continue;
            }
            $withEmail = self::hasEmail($table);
            $rows = DB::table($table)->whereNotNull('contract_end_date')
                ->whereBetween('contract_end_date', [$from, $to])
                ->get([$idColumn . ' as id', $nameColumn . ' as name', $dateAs('contract_end_date'), ...($withEmail ? ['email'] : [])]);
            foreach ($rows as $row) {
                [$expired, $left, $daysLeft] = self::stage($row->end_date, $today);
                // Two months ahead: the first reminder; one month ahead: the second (its key is the one used before,
                // so a reminder already sent is not sent again)
                $soonKey = $daysLeft > self::SECOND_NOTICE_DAYS ? 'contract-end60' : 'contract-end';
                $stopOn = $today->copy()->addDays($daysLeft - self::RESTRICT_DAYS)->toDateString();
                // Opens the admin's list of that kind and points at this record (?focus=<id>: opened, scrolled to, outlined)
                $adminLink = '/dashboard/admin?tab=' . self::ADMIN_TABS[$code] . '&focus=' . rawurlencode((string) $row->id);
                // Two weeks before: stopped (suspendExpired above), the admin is told once
                if (!$expired && $daysLeft <= self::RESTRICT_DAYS) {
                    $new = self::send("contract-restricted-{$code}-{$row->id}-{$row->end_date}", 'admin', null,
                        "أُوقف مؤقتاً: {$row->name} (العقد ينتهي بعد {$left})",
                        "{$label} · ينتهي العقد في {$row->end_date}، فأُوقف قبل انتهائه بأسبوعين ولم يعد يظهر للسياح. جدّد العقد ليعود للظهور.",
                        $adminLink);
                    $created += $new;
                    if ($new) {
                        self::mailPartner($row->email ?? null, $row->name, "توقف ظهور {$row->name} مؤقتاً على منصة دلّني",
                            "ينتهي عقد شراكتكم مع منصة دلّني السياحية بتاريخ {$row->end_date}، أي بعد {$left}، ولم يُجدَّد بعد. لذلك توقف ظهوركم للسياح مؤقتاً في المنصة والتطبيق، "
                            . 'ويعود فور تجديد العقد. يرجى التواصل مع إدارة المنصة لتجديده.');
                    }
                    continue;
                }
                $new = $expired
                    ? self::send("contract-expired-{$code}-{$row->id}-{$row->end_date}", 'admin', null,
                        "انتهى عقد الشراكة: {$row->name}",
                        $code === 't'
                            ? "انتهى عقد الشراكة مع {$label} ({$row->name}) بتاريخ {$row->end_date}. يرجى تجديد العقد أو إيقاف التعامل معهم على المنصة."
                            : "انتهى عقد {$label} ({$row->name}) بتاريخ {$row->end_date}، وهو موقوف ولا يظهر للسياح. جدّد العقد ليعود للظهور.",
                        $adminLink)
                    : self::send("{$soonKey}-{$code}-{$row->id}-{$row->end_date}", 'admin', null,
                        "تذكير: عقد {$row->name} ينتهي بعد {$left}",
                        "{$label} · ينتهي العقد في {$row->end_date}. جدّده قبل {$stopOn}، فبعدها يُوقف (قبل انتهاء العقد بأسبوعين) ويختفي عن السياح.",
                        $adminLink);
                $created += $new;
                if ($new) {
                    $expired
                        ? self::mailPartner($row->email ?? null, $row->name, "انتهى عقد {$row->name} مع منصة دلّني",
                            "انتهى عقد شراكتكم مع منصة دلّني السياحية بتاريخ {$row->end_date}، ولا يظهر {$row->name} للسياح حالياً. "
                            . 'يسعدنا استمرار الشراكة؛ تواصلوا مع إدارة المنصة لتجديد العقد فيعود ظهوركم مباشرة.')
                        : self::mailPartner($row->email ?? null, $row->name, "تذكير: عقد {$row->name} مع منصة دلّني ينتهي بعد {$left}",
                            "ينتهي عقد شراكتكم مع منصة دلّني السياحية بتاريخ {$row->end_date}، أي بعد {$left}. يرجى التواصل مع إدارة المنصة لتجديده قبل {$stopOn}؛ "
                            . 'فبعد هذا التاريخ (قبل انتهاء العقد بأسبوعين) يتوقف ظهوركم للسياح في المنصة والتطبيق حتى التجديد.');
                }
                if ($code === 't') {
                    $created += $expired
                        ? self::send("contract-expired-company-{$row->id}-{$row->end_date}", 'company', $row->id,
                            'انتهى عقد شركتكم مع المنصة',
                            "انتهى عقد شركتكم مع منصة دلّني بتاريخ {$row->end_date}. يرجى التواصل مع إدارة المنصة لتجديده.",
                            '/dashboard/transport?tab=profile')
                        : self::send("{$soonKey}-company-{$row->id}-{$row->end_date}", 'company', $row->id,
                            "عقد شركتكم مع المنصة ينتهي بعد {$left}",
                            "ينتهي عقد شركتكم مع منصة دلّني بتاريخ {$row->end_date}، أي بعد {$left}. يرجى التواصل مع إدارة المنصة لتجديده قبل انتهائه.",
                            '/dashboard/transport?tab=profile');
                }
            }
        }

        $created += self::adAlerts($today, $dateAs);

        // Guides' and drivers' licences and transport companies' contracts: reminders two months and one month before,
        // then the account is restricted two weeks before (and restored once renewed)
        $created += \App\Support\LicenceRules::run()[0];

        return $created;
    }

    /**
     * Published ads near their last day, then ended: the advertiser (when the ad came from an account) and the admin
     * are told once per ad and end date. «ينتهي غداً» / «ينتهي اليوم» / «بعد 3 أيام», then «انتهى».
     */
    private static function adAlerts(\Carbon\CarbonInterface $today, \Closure $dateAs): int
    {
        if (!Schema::hasTable('events')) {
            return 0;
        }
        $from = $today->copy()->subDays(self::ADS_LOOKBACK)->toDateString();
        $to = $today->copy()->addDays(self::ADS_DAYS_BEFORE)->toDateString();
        $rows = DB::table('events as e')->join('event_organizers as o', 'o.organizer_id', '=', 'e.organizer_id')
            ->where('e.status', 'منشور')->whereBetween('e.end_date', [$from, $to])
            ->get(['e.event_id', 'e.title', $dateAs('e.end_date'), 'o.organizer_id', 'o.organizer_name', 'o.email']);
        $created = 0;
        foreach ($rows as $row) {
            $days = (int) $today->diffInDays(\Carbon\Carbon::parse($row->end_date, 'Africa/Tripoli')->startOfDay(), false);
            $ended = $days < 0; // the end date is the ad's last day: it has ended from the next day
            $title = \Illuminate\Support\Str::limit((string) $row->title, 50);
            $when = match (true) {
                $days === 0 => 'اليوم',
                $days === 1 => 'غداً',
                default => 'بعد ' . self::daysInWords($days),
            };
            $adminLink = '/dashboard/admin?tab=events&event=' . rawurlencode((string) $row->event_id);
            $ownerLink = '/dashboard/advertiser?tab=offers&ad=' . rawurlencode((string) $row->event_id);
            $created += $ended
                ? self::send("ad-ended-admin-{$row->event_id}-{$row->end_date}", 'admin', null,
                    "انتهى إعلان: {$title}",
                    "إعلان {$row->organizer_name} انتهى في {$row->end_date} واختفى من المنصة والتطبيق.", $adminLink, 'event')
                : self::send("ad-soon-admin-{$row->event_id}-{$row->end_date}", 'admin', null,
                    "إعلان ينتهي {$when}: {$title}",
                    "إعلان {$row->organizer_name} · آخر يوم {$row->end_date}. افتحه لتمديده أو مراجعته.", $adminLink, 'event');
            if ($row->email) {
                $created += $ended
                    ? self::send("ad-ended-owner-{$row->event_id}-{$row->end_date}", 'advertiser', (string) $row->organizer_id,
                        'انتهى عرض إعلانك',
                        "«{$title}» لم يعد يظهر للسياح. أرسل إعلاناً جديداً لتعود للظهور.", $ownerLink, 'event')
                    : self::send("ad-soon-owner-{$row->event_id}-{$row->end_date}", 'advertiser', (string) $row->organizer_id,
                        "إعلانك ينتهي {$when}",
                        "«{$title}» · آخر يوم للظهور {$row->end_date}. جهّز إعلانك التالي حتى لا يتوقف ظهورك.", $ownerLink, 'event');
            }
        }
        return $created;
    }

    /**
     * Sets «موقوف» on every hotel, restaurant/cafe, mall and beach whose contract ends on or before $today
     * (run() passes the stop date: two weeks from today).
     * Returns how many were stopped. Transport companies are left to the admin: their vehicles may be on trips.
     */
    public static function suspendExpired(?string $today = null): int
    {
        $today ??= self::stopDate();
        $stopped = 0;
        foreach (self::STATUS_COLUMN as $table => $status) {
            if (!self::hasContract($table)) {
                continue;
            }
            $stopped += DB::table($table)->whereNotNull('contract_end_date')->where('contract_end_date', '<=', $today)
                ->where(fn ($q) => $q->whereNull($status)->orWhere($status, '!=', 'موقوف'))
                ->update([$status => 'موقوف']);
        }
        return $stopped;
    }

    // The partner's e-mail column (upgrade_2027-01-05.sql); an older copy of the database has none
    private static function hasEmail(string $table): bool
    {
        static $known = [];
        return $known[$table] ??= Schema::hasColumn($table, 'email');
    }

    /**
     * The partner (who has no account on Delni) gets the same contract step by e-mail, when an address is saved.
     * A mail that fails is reported and skipped: the admin's notification is there either way.
     */
    private static function mailPartner(?string $email, string $name, string $subject, string $body): void
    {
        $email = trim((string) $email);
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return;
        }
        try {
            \Illuminate\Support\Facades\Mail::html('<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;color:#0B1F2A;line-height:1.8">'
                . '<p>السادة إدارة ' . e($name) . ' المحترمين،</p><p>' . e($body) . '</p><p>مع التحية،<br>فريق منصة دلّني السياحية</p></div>',
                fn ($m) => $m->to($email)->subject($subject));
        } catch (\Throwable $e) {
            report($e);
        }
    }

    // A database without that table or its contract dates yet (an older copy, the test schema) is skipped
    private static function hasContract(string $table): bool
    {
        static $known = [];
        return $known[$table] ??= Schema::hasTable($table) && Schema::hasColumn($table, 'contract_end_date');
    }

    /**
     * [expired?, days left in words, days left]. The expiry date itself counts as expired: that day the person is told it has ended.
     */
    private static function stage(string $endDate, \Carbon\CarbonInterface $today): array
    {
        $days = (int) $today->diffInDays(\Carbon\Carbon::parse($endDate, 'Africa/Tripoli')->startOfDay(), false);
        return [$days <= 0, self::daysInWords(max($days, 0)), $days];
    }

    // Arabic count of days: يوم واحد، يومين، 3 أيام ... 10 أيام، 11 يوماً ...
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
    private static function send(string $key, string $role, ?string $recipientId, string $title, string $body, string $link, string $type = 'contract'): int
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
            'type' => $type,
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
