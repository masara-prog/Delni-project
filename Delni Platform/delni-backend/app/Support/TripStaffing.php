<?php

namespace App\Support;

use App\Models\Notification;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/**
 * Trips left without someone to lead or drive them: the guide was restricted (age, licence, by the admin), declined or
 * did not answer in time, or the vehicle's driver or company was restricted.
 *  - Such a trip takes no new bookings (blockedReason, used by the trip models) and leaves the public lists.
 *  - The admin gets one notification per trip, at once and then once a day until it is solved. Its link opens that
 *    trip's edit window at the guide or vehicle field. Once solved, its unread notifications are marked as read.
 * Runs with the age, licence and reply checks, and at most once a minute when notifications load.
 */
class TripStaffing
{
    private const GUIDE_OK = 'موثق';
    private const DECLINED = 'اعتذر المرشد';

    /** Why the trip cannot take new bookings (told to tourists), or null. A trip with no guide or vehicle recorded is not judged. */
    public static function blockedReason(?string $guide, ?string $plate): ?string
    {
        if ($guide && ($status = DB::table('tour_guides')->where('license_number', $guide)->value('verification_status')) && $status !== self::GUIDE_OK) {
            return 'الحجز على هذه الرحلة متوقف مؤقتاً حتى تعيّن الإدارة مرشداً آخر لها.';
        }
        if ($plate && self::transportProblem($plate)) {
            return 'الحجز على هذه الرحلة متوقف مؤقتاً حتى تعيّن الإدارة وسيلة نقل أخرى لها.';
        }
        return null;
    }

    /** Keeps only trips with an approved guide and a working driver and company (aliases g, d and tc of the trip lists). */
    public static function onlyStaffed($query): void
    {
        $query->where(fn ($q) => $q->whereNull('g.license_number')->orWhere('g.verification_status', self::GUIDE_OK))
            ->where(fn ($q) => $q->whereNull('tc.contract_number')->orWhereNull('tc.verification_status')->orWhere('tc.verification_status', '<>', 'موقوفة'))
            ->where(fn ($q) => $q->whereNull('d.driver_license_number')->orWhereNull('d.account_status')->orWhere('d.account_status', '<>', 'موقوف'));
    }

    /** The admin link that opens one trip's edit window. $kind: daily, weekly or private. */
    public static function link(string $kind, string $id, string $need = 'guide'): string
    {
        return '/dashboard/admin?tab=' . ($kind === 'private' ? 'private_trips' : 'trips') . '&trip=' . rawurlencode($id) . "&kind={$kind}&need={$need}";
    }

    /**
     * The key of today's notification for this trip, guide and request (guide_requested_at): the first notice and the
     * daily reminder share it, while the same guide declining a second request is a new notice.
     */
    public static function guideKey(string $kind, string $id, ?string $guide, ?string $requestedAt): string
    {
        $round = substr((string) preg_replace('/\D+/', '', (string) $requestedAt), 0, 14);
        return "trip-no-guide-{$kind}-{$id}-" . substr(md5("{$guide}|{$round}"), 0, 8) . '-' . now('Africa/Tripoli')->format('Ymd');
    }

    public static function runOften(): void
    {
        if (Cache::add('trip-staffing-check', true, now()->addMinute())) {
            self::run();
        }
    }

    /** Returns how many notifications were created. */
    public static function run(): int
    {
        $sent = 0;
        $open = [];
        foreach (self::trips() as $t) {
            $booked = $t->seats > 0 ? " عليها {$t->seats} مقعداً محجوزاً." : '';
            if ($why = self::guideProblem($t)) {
                $open[] = "trip-no-guide-{$t->kind}-{$t->id}-";
                $sent += self::send(self::guideKey($t->kind, $t->id, $t->guide, $t->requested_at), "رحلة بلا مرشد: {$t->title}",
                    "{$why}{$booked} اضغط هنا لتعيين مرشد آخر.", self::link($t->kind, $t->id));
            }
            if ($t->plate && ($why = self::transportProblem($t->plate))) {
                $open[] = "trip-no-transport-{$t->kind}-{$t->id}-";
                $sent += self::send("trip-no-transport-{$t->kind}-{$t->id}-" . substr(md5($t->plate), 0, 8) . '-' . now('Africa/Tripoli')->format('Ymd'),
                    "رحلة بلا وسيلة نقل: {$t->title}", "{$why}{$booked} اضغط هنا لتعيين مركبة أخرى.", self::link($t->kind, $t->id, 'vehicle'));
            }
        }
        // Solved (or cancelled, or over): the notifications still unread are no longer needed
        $unread = Notification::where('is_read', false)
            ->where(fn ($q) => $q->where('dedupe_key', 'like', 'trip-no-guide-%')->orWhere('dedupe_key', 'like', 'trip-no-transport-%'))
            ->get(['id', 'dedupe_key']);
        $solved = $unread->reject(fn ($n) => \Illuminate\Support\Str::startsWith((string) $n->dedupe_key, $open))->pluck('id');
        foreach ($solved->chunk(500) as $ids) {
            Notification::whereIn('id', $ids->all())->update(['is_read' => true]);
        }
        return $sent;
    }

    // Trips still ahead: active daily trips, active multi-day trips not over, private trips already given to a guide
    private static function trips(): \Illuminate\Support\Collection
    {
        $today = now('Africa/Tripoli')->toDateString();
        $guide = fn ($q) => $q->leftJoin('tour_guides as g', 't.guide_license_number', '=', 'g.license_number');
        $columns = ['t.guide_license_number as guide', 't.vehicle_plate as plate', 't.guide_reply_expired as expired', 't.guide_requested_at as requested_at',
            'g.full_name as guide_name', 'g.verification_status as guide_status'];
        $row = fn (string $kind) => function ($t) use ($kind, $today) {
            $t->kind = $kind;
            $t->id = (string) $t->id;
            $t->title = $kind === 'private' ? "رحلة خاصة #{$t->id}" : (string) $t->title;
            $t->seats = match ($kind) {
                'daily' => (int) DB::table('bookings_daily')->where('daily_trip_id', $t->id)->where('trip_date', '>=', $today)
                    ->where('booking_status', 'not like', 'ملغ%')->sum('number_of_seats'),
                'weekly' => (int) DB::table('bookings_multi_day')->where('weekly_trip_id', $t->id)
                    ->where('booking_status', 'not like', 'ملغ%')->sum('number_of_seats'),
                default => 0,
            };
            return $t;
        };
        $daily = $guide(DB::table('daily_trips as t'))->where('t.is_active', true)
            ->get(['t.daily_trip_id as id', 't.trip_title as title', 't.guide_approval_status as answer', ...$columns]);
        $weekly = $guide(DB::table('multi_day_trips as t'))->where('t.is_active', true)->where('t.end_date', '>=', $today)
            ->get(['t.weekly_trip_id as id', 't.trip_title as title', 't.guide_approval_status as answer', ...$columns]);
        $private = $guide(DB::table('private_trips as t'))->where('t.preferred_start_date', '>', $today)
            ->whereIn('t.status_order', ['بانتظار رد المرشد', self::DECLINED, 'بانتظار تأكيد السائح', 'مؤكدة'])
            ->get(['t.private_trip_id as id', 't.status_order as answer', ...$columns]);
        $problem = fn ($t) => self::guideProblem($t) || ($t->plate && self::transportProblem($t->plate));
        return $daily->filter($problem)->map($row('daily'))
            ->concat($weekly->filter($problem)->map($row('weekly')))
            ->concat($private->filter($problem)->map($row('private')));
    }

    private static function guideProblem(object $t): ?string
    {
        if (!$t->guide) {
            return 'لا يوجد مرشد لهذه الرحلة.';
        }
        $name = $t->guide_name ?: $t->guide;
        return match (true) {
            $t->answer === self::DECLINED => $t->expired ? "لم يرد المرشد {$name} خلال " . GuideReplyTimeout::HOURS . ' ساعة.' : "اعتذر المرشد {$name} عن هذه الرحلة.",
            $t->guide_status !== self::GUIDE_OK => "حساب المرشد {$name} مقيَّد، والحجز على الرحلة متوقف.",
            default => null,
        };
    }

    // The vehicle's company or driver is restricted: said in Arabic for the admin, or null
    private static function transportProblem(string $plate): ?string
    {
        $v = DB::table('vehicles as v')->leftJoin('transportation_companies as c', 'v.contract_number', '=', 'c.contract_number')
            ->leftJoin('drivers as d', 'd.assigned_vehicle_plate', '=', 'v.plate_number')->where('v.plate_number', $plate)
            ->first(['c.company_name', 'c.verification_status', 'd.full_name', 'd.account_status']);
        return match (true) {
            !$v => null,
            $v->verification_status === 'موقوفة' => "حساب شركة النقل {$v->company_name} مقيَّد، والحجز على الرحلة متوقف.",
            $v->account_status === 'موقوف' => "حساب السائق {$v->full_name} مقيَّد، والحجز على الرحلة متوقف.",
            default => null,
        };
    }

    private static function send(string $key, string $title, string $body, string $link): int
    {
        if (Notification::where('dedupe_key', $key)->exists() || ($recipient = Notification::recipientColumns('admin', null)) === null) {
            return 0;
        }
        // Yesterday's reminder about the same trip is replaced by today's
        Notification::where('dedupe_key', 'like', preg_replace('/\d{8}$/', '', $key) . '%')->where('is_read', false)->update(['is_read' => true]);
        Notification::create($recipient + [
            'id' => 'notif-' . (int) (microtime(true) * 1000) . '-' . random_int(1000, 9999),
            'type' => 'trip',
            'title' => mb_substr($title, 0, 200),
            'body' => $body,
            'link' => $link,
            'is_read' => false,
            'created_at' => now('Africa/Tripoli'),
            'dedupe_key' => $key,
        ]);
        return 1;
    }
}
