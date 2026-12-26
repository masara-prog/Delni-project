<?php

namespace App\Support;

use App\Models\Notification;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Expiry alerts in two stages, each sent once per expiry date:
 *  1. "soon": from DAYS_BEFORE (30) days before the expiry date, with the number of days left;
 *  2. "expired": on the expiry date itself (or the first run after it, up to EXPIRED_LOOKBACK days later).
 * Covered:
 *  - hotel, restaurant/cafe, mall, beach/lake and handicraft contracts: the admin
 *  - promotional ads (events): the advertiser who sent the ad and the admin, ADS_DAYS_BEFORE (3) days before the
 *    ad's last day and the day after it ends; each alert opens that ad
 * Guides' and drivers' licences and transport companies' contracts follow App\Support\LicenceRules (run from here):
 * reminders 60 and 30 days before, then the account is restricted 14 days before.
 * Runs from the scheduler (hourly) and, at most once an hour, when notifications are loaded,
 * so it also works when no scheduler process is running.
 */
class ContractExpiryAlerts
{
    private const DAYS_BEFORE = 30;

    // Ads run for days or weeks, so they are announced closer to their end
    private const ADS_DAYS_BEFORE = 3;
    private const ADS_LOOKBACK = 7;

    // An expiry older than this is not announced any more (avoids a flood of old alerts the first time it runs)
    private const EXPIRED_LOOKBACK = 30;

    // Admin dashboard section for each kind of contract
    private const ADMIN_TABS = ['h' => 'hotels', 'r' => 'restaurants', 'm' => 'malls', 'b' => 'beaches', 'c' => 'crafts', 't' => 'companies'];

    // Table => its visibility column (beaches and handicrafts use «status», the partners «partnership_status»)
    private const STATUS_COLUMN = ['hotels' => 'partnership_status', 'restaurants_cafes' => 'partnership_status', 'malls' => 'partnership_status',
        'beaches' => 'status', 'handicrafts' => 'status'];

    // code => [label, table, id column, name column]
    private const SOURCES = [
        'h' => ['فندق', 'hotels', 'hotel_id', 'hotel_name'],
        'r' => ['مطعم/مقهى', 'restaurants_cafes', 'facility_id', 'facility_name'],
        'm' => ['مول/مركز تجاري', 'malls', 'mall_id', 'mall_name'],
        'b' => ['شاطئ/بحيرة', 'beaches', 'beach_id', 'beach_name'],
        'c' => ['حرفة يدوية', 'handicrafts', 'craft_id', 'craft_name'],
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

        // Hotels, restaurants/cafes, malls, beaches and handicrafts whose contract has ended are stopped («موقوف»):
        // they leave the public pages of the site and the app until the admin renews the contract.
        self::suspendExpired($today->toDateString());

        // Partnership contracts
        foreach (self::SOURCES as $code => [$label, $table, $idColumn, $nameColumn]) {
            if (!self::hasContract($table)) {
                continue;
            }
            $rows = DB::table($table)->whereNotNull('contract_end_date')
                ->whereBetween('contract_end_date', [$from, $to])
                ->get([$idColumn . ' as id', $nameColumn . ' as name', $dateAs('contract_end_date')]);
            foreach ($rows as $row) {
                [$expired, $left] = self::stage($row->end_date, $today);
                $stage = $expired ? 'expired' : 'soon';
                // Opens the admin's list of that kind and points at this record (?focus=<id>: opened, scrolled to, outlined)
                $adminLink = '/dashboard/admin?tab=' . self::ADMIN_TABS[$code] . '&focus=' . rawurlencode((string) $row->id);
                $created += $expired
                    ? self::send("contract-expired-{$code}-{$row->id}-{$row->end_date}", 'admin', null,
                        "انتهى عقد الشراكة: {$row->name}",
                        $code === 't'
                            ? "انتهى عقد الشراكة مع {$label} ({$row->name}) بتاريخ {$row->end_date}. يرجى تجديد العقد أو إيقاف التعامل معهم على المنصة."
                            : "انتهى عقد {$label} ({$row->name}) بتاريخ {$row->end_date}، فأُوقف تلقائياً ولم يعد يظهر للسياح. جدّد العقد ليعود للظهور.",
                        $adminLink)
                    : self::send("contract-end-{$code}-{$row->id}-{$row->end_date}", 'admin', null,
                        "تذكير: عقد {$row->name} ينتهي بعد {$left}",
                        "{$label} · ينتهي العقد في {$row->end_date}. جدّده قبل هذا التاريخ حتى لا يُوقف ويختفي عن السياح.",
                        $adminLink);
                if ($code === 't') {
                    $created += $expired
                        ? self::send("contract-expired-company-{$row->id}-{$row->end_date}", 'company', $row->id,
                            'انتهى عقد شركتكم مع المنصة',
                            "انتهى عقد شركتكم مع منصة دلّني بتاريخ {$row->end_date}. يرجى التواصل مع إدارة المنصة لتجديده.",
                            '/dashboard/transport?tab=profile')
                        : self::send("contract-end-company-{$row->id}-{$row->end_date}", 'company', $row->id,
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
     * Sets «موقوف» on every hotel, restaurant/cafe, mall, beach and handicraft whose contract ended on or before today.
     * Returns how many were stopped. Transport companies are left to the admin: their vehicles may be on trips.
     */
    public static function suspendExpired(?string $today = null): int
    {
        $today ??= now('Africa/Tripoli')->toDateString();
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

    // A database without that table or its contract dates yet (an older copy, the test schema) is skipped
    private static function hasContract(string $table): bool
    {
        static $known = [];
        return $known[$table] ??= Schema::hasTable($table) && Schema::hasColumn($table, 'contract_end_date');
    }

    /**
     * [expired?, days left in words]. The expiry date itself counts as expired: that day the person is told it has ended.
     */
    private static function stage(string $endDate, \Carbon\CarbonInterface $today): array
    {
        $days = (int) $today->diffInDays(\Carbon\Carbon::parse($endDate, 'Africa/Tripoli')->startOfDay(), false);
        return [$days <= 0, self::daysInWords(max($days, 0))];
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
