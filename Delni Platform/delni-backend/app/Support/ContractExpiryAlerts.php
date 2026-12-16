<?php

namespace App\Support;

use App\Models\Notification;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Expiry alerts in two stages, each sent once per expiry date:
 *  1. "soon": from DAYS_BEFORE (30) days before the expiry date, with the number of days left;
 *  2. "expired": on the expiry date itself (or the first run after it, up to EXPIRED_LOOKBACK days later).
 * Covered:
 *  - hotel, restaurant/cafe and mall contracts: the admin
 * Guides' and drivers' licences and transport companies' contracts follow App\Support\LicenceRules (run from here):
 * reminders 60 and 30 days before, then the account is restricted 14 days before.
 * Runs from the scheduler (hourly) and, at most once an hour, when notifications are loaded,
 * so it also works when no scheduler process is running.
 */
class ContractExpiryAlerts
{
    private const DAYS_BEFORE = 30;

    // An expiry older than this is not announced any more (avoids a flood of old alerts the first time it runs)
    private const EXPIRED_LOOKBACK = 30;

    // Admin dashboard section for each kind of contract
    private const ADMIN_TABS = ['h' => 'hotels', 'r' => 'restaurants', 'm' => 'malls', 't' => 'companies'];

    // code => [label, table, id column, name column]
    private const SOURCES = [
        'h' => ['فندق', 'hotels', 'hotel_id', 'hotel_name'],
        'r' => ['مطعم/مقهى', 'restaurants_cafes', 'facility_id', 'facility_name'],
        'm' => ['مول/مركز تجاري', 'malls', 'mall_id', 'mall_name'],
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

        // Hotels, restaurants/cafes and malls whose contract has ended are stopped («موقوف»):
        // they leave the public pages of the site and the app until the admin renews the contract.
        self::suspendExpired($today->toDateString());

        // Partnership contracts
        foreach (self::SOURCES as $code => [$label, $table, $idColumn, $nameColumn]) {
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
                        "عقد شراكة ينتهي بعد {$left}: {$row->name}",
                        "ينتهي عقد الشراكة مع {$label} ({$row->name}) بتاريخ {$row->end_date}، أي بعد {$left}. يرجى التواصل معهم لتجديد العقد قبل انتهائه.",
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

        // Guides' and drivers' licences and transport companies' contracts: reminders two months and one month before,
        // then the account is restricted two weeks before (and restored once renewed)
        $created += \App\Support\LicenceRules::run()[0];

        return $created;
    }

    /**
     * Sets «موقوف» on every hotel, restaurant/cafe and mall whose contract ended on or before today.
     * Returns how many were stopped. Transport companies are left to the admin: their vehicles may be on trips.
     */
    public static function suspendExpired(?string $today = null): int
    {
        $today ??= now('Africa/Tripoli')->toDateString();
        $stopped = 0;
        foreach (['hotels', 'restaurants_cafes', 'malls'] as $table) {
            $stopped += DB::table($table)->whereNotNull('contract_end_date')->where('contract_end_date', '<=', $today)
                ->where(fn ($q) => $q->whereNull('partnership_status')->orWhere('partnership_status', '!=', 'موقوف'))
                ->update(['partnership_status' => 'موقوف']);
        }
        return $stopped;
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
