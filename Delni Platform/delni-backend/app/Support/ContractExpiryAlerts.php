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
 *  - hotel, restaurant/cafe, mall and transport company contracts: the admin, and the transport company itself
 *  - drivers' licenses (drivers.license_date_valid): the driver, the driver's company and the admin
 *  - guides' licences (tour_guides.license_expiry_date, verified guides): the guide and the admin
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
        't' => ['شركة نقل', 'transportation_companies', 'contract_number', 'company_name'],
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

        // Drivers' licenses
        $drivers = DB::table('drivers as d')->leftJoin('transportation_companies as c', 'd.contract_number', '=', 'c.contract_number')
            ->whereBetween('d.license_date_valid', [$from, $to])
            ->get(['d.driver_license_number as id', 'd.full_name as name', 'd.contract_number', 'c.company_name', $dateAs('d.license_date_valid')]);
        foreach ($drivers as $d) {
            [$expired, $left] = self::stage($d->end_date, $today);
            $ofCompany = $d->company_name ? " التابع لشركة ({$d->company_name})" : '';
            if ($expired) {
                $created += self::send("license-expired-driver-{$d->id}-{$d->end_date}", 'driver', $d->id,
                    'انتهت صلاحية رخصة القيادة الخاصة بك',
                    "انتهت صلاحية رخصة قيادتك بتاريخ {$d->end_date}. لا يمكنك قيادة رحلات المنصة حتى تجددها وتسلّم نسخة منها لشركة النقل.",
                    '/dashboard/driver?tab=profile');
                if ($d->contract_number) {
                    $created += self::send("license-expired-company-{$d->id}-{$d->end_date}", 'company', $d->contract_number,
                        "انتهت صلاحية رخصة السائق {$d->name}",
                        "انتهت صلاحية رخصة قيادة السائق ({$d->name}) بتاريخ {$d->end_date}. يرجى عدم إسناد رحلات إليه حتى يجددها، ثم تحديث تاريخ الرخصة في بياناته.",
                        "/dashboard/transport?tab=drivers&driver={$d->id}");
                }
                $created += self::send("license-expired-admin-{$d->id}-{$d->end_date}", 'admin', null,
                    "انتهت صلاحية رخصة السائق {$d->name}",
                    "انتهت صلاحية رخصة قيادة السائق ({$d->name}){$ofCompany} بتاريخ {$d->end_date}.",
                    "/dashboard/admin?tab=drivers&driver={$d->id}");
                continue;
            }
            $created += self::send("license-end-driver-{$d->id}-{$d->end_date}", 'driver', $d->id,
                "رخصة القيادة الخاصة بك تنتهي بعد {$left}",
                "تنتهي صلاحية رخصة قيادتك بتاريخ {$d->end_date}، أي بعد {$left}. يرجى تجديدها وتسليم نسخة منها لشركة النقل قبل انتهائها.",
                '/dashboard/driver?tab=profile');
            if ($d->contract_number) {
                $created += self::send("license-end-company-{$d->id}-{$d->end_date}", 'company', $d->contract_number,
                    "رخصة السائق {$d->name} تنتهي بعد {$left}",
                    "تنتهي صلاحية رخصة قيادة السائق ({$d->name}) بتاريخ {$d->end_date}، أي بعد {$left}. يرجى متابعة تجديدها وتحديث بياناته.",
                    "/dashboard/transport?tab=drivers&driver={$d->id}");
            }
            $created += self::send("license-end-admin-{$d->id}-{$d->end_date}", 'admin', null,
                "رخصة السائق {$d->name} تنتهي بعد {$left}",
                "تنتهي صلاحية رخصة قيادة السائق ({$d->name}){$ofCompany} بتاريخ {$d->end_date}، أي بعد {$left}.",
                "/dashboard/admin?tab=drivers&driver={$d->id}");
        }

        // Guides' licences
        $guides = DB::table('tour_guides')->where('verification_status', 'موثق')->whereNotNull('license_expiry_date')
            ->whereBetween('license_expiry_date', [$from, $to])
            ->get(['license_number', 'full_name', $dateAs('license_expiry_date')]);
        foreach ($guides as $g) {
            [$expired, $left] = self::stage($g->end_date, $today);
            if ($expired) {
                $created += self::send("licence-expired-admin-{$g->license_number}-{$g->end_date}", 'admin', null,
                    "انتهى ترخيص المرشد ({$g->full_name})",
                    "انتهى ترخيص الإرشاد للمرشد ({$g->full_name}) برقم ({$g->license_number}) بتاريخ {$g->end_date}. لا تُسند إليه رحلات حتى يجدده.",
                    "/dashboard/admin?tab=guides&focus={$g->license_number}");
                $created += self::send("licence-expired-guide-{$g->license_number}-{$g->end_date}", 'guide', $g->license_number,
                    'انتهت صلاحية ترخيص الإرشاد الخاص بك',
                    "انتهت صلاحية ترخيص الإرشاد الخاص بك بتاريخ {$g->end_date}. يرجى تجديده ورفع الوثيقة الجديدة وتاريخ انتهائها في ملفك الشخصي لتعود إليك الرحلات.",
                    '/dashboard/guide?tab=profile');
                continue;
            }
            $created += self::send("licence-end-admin-{$g->license_number}-{$g->end_date}", 'admin', null,
                "ترخيص المرشد ({$g->full_name}) ينتهي بعد {$left}",
                "ينتهي ترخيص الإرشاد للمرشد ({$g->full_name}) برقم ({$g->license_number}) بتاريخ {$g->end_date}، أي بعد {$left}. لن تُسند إليه رحلات تنتهي بعد هذا التاريخ.",
                "/dashboard/admin?tab=guides&focus={$g->license_number}");
            $created += self::send("licence-end-guide-{$g->license_number}-{$g->end_date}", 'guide', $g->license_number,
                "ترخيص الإرشاد الخاص بك ينتهي بعد {$left}",
                "ينتهي ترخيص الإرشاد الخاص بك بتاريخ {$g->end_date}، أي بعد {$left}. يرجى تجديده وتحديث تاريخ الانتهاء ووثيقة الترخيص في ملفك الشخصي.",
                '/dashboard/guide?tab=profile');
        }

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
