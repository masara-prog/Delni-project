<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * The admin's statistics page in one request: headline numbers for a chosen period (with the period before it, for
 * the trend), a time series of bookings and revenue, what sells best, the private-trip funnel, partners' contract
 * health, people, ads, support, ratings, and a list of things waiting for the admin, each with the section it opens.
 * Everything is counted from the database tables; nothing is stored twice.
 */
class AdminStatsController extends Controller
{
    use JsonApiResponses;

    private const CONFIRMED = 'مؤكدة';
    private const PERIODS = [7, 30, 90, 365];

    public function index(Request $request): JsonResponse
    {
        $days = (int) $request->query('days', 30);
        if (!in_array($days, self::PERIODS, true)) {
            $days = 30;
        }
        $now = now('Africa/Tripoli');
        $today = $now->copy()->startOfDay();
        $from = $today->copy()->subDays($days - 1);
        $prevFrom = $from->copy()->subDays($days);
        $prevTo = $from->copy()->subSecond();
        $end = $today->copy()->endOfDay();

        $bookings = $this->bookingRows($prevFrom, $end);
        $events = $this->ticketRows($prevFrom, $end);
        $private = $this->privateRows($prevFrom, $end);
        $tourists = $this->table('tourists') ? DB::table('tourists')->where('created_at', '>=', $prevFrom)->pluck('created_at') : collect();

        $in = fn ($rows, $a, $b, string $key = 'at') => $rows->filter(fn ($r) => $r[$key] >= $a && $r[$key] <= $b);
        $cur = ['b' => $in($bookings, $from, $end), 'e' => $in($events, $from, $end), 'p' => $in($private, $from, $end)];
        $old = ['b' => $in($bookings, $prevFrom, $prevTo), 'e' => $in($events, $prevFrom, $prevTo), 'p' => $in($private, $prevFrom, $prevTo)];
        $touristsIn = fn ($a, $b) => $tourists->filter(fn ($t) => $t && Carbon::parse($t, 'Africa/Tripoli')->between($a, $b))->count();

        $kpi = function (array $set) {
            $ok = $set['b']->where('confirmed', true);
            $okPrivate = $set['p']->where('confirmed', true);
            $okTickets = $set['e']->where('confirmed', true);
            $revenue = $ok->sum('price') + $okTickets->sum('price') + $okPrivate->sum('price');
            $paid = $ok->where('paid', true)->sum('price') + $okTickets->where('paid', true)->sum('price');
            $all = $set['b']->count();
            return [
                'revenue' => round($revenue, 2),
                'collected' => round($paid, 2),
                'bookings' => $ok->count(),
                'seats' => (int) $ok->sum('seats'),
                'tickets' => (int) $okTickets->sum('seats'),
                'private_requests' => $set['p']->count(),
                'private_confirmed' => $okPrivate->count(),
                'cancel_rate' => $all ? round(100 * $set['b']->where('confirmed', false)->count() / $all, 1) : 0,
            ];
        };
        $kpis = $kpi($cur);
        $prev = $kpi($old);
        $kpis['new_tourists'] = $touristsIn($from, $end);
        $prev['new_tourists'] = $touristsIn($prevFrom, $prevTo);
        // Attendance: confirmed seats on trips already run that were marked attended
        $ran = $cur['b']->where('confirmed', true)->filter(fn ($r) => $r['trip_date'] !== null && $r['trip_date'] < $today->toDateString());
        $kpis['attendance_rate'] = $ran->count() ? round(100 * $ran->where('attended', true)->count() / $ran->count(), 1) : null;

        return response()->json(['success' => true, 'data' => [
            'period' => ['days' => $days, 'from' => $from->toDateString(), 'to' => $today->toDateString()],
            'kpis' => $kpis,
            'previous' => $prev,
            'series' => $this->series($cur, $tourists, $from, $today, $days),
            'mix' => [
                ['key' => 'daily', 'label' => 'رحلات يومية', 'revenue' => round($cur['b']->where('kind', 'daily')->where('confirmed', true)->sum('price'), 2), 'count' => $cur['b']->where('kind', 'daily')->where('confirmed', true)->count()],
                ['key' => 'multi', 'label' => 'رحلات متعددة الأيام', 'revenue' => round($cur['b']->where('kind', 'multi')->where('confirmed', true)->sum('price'), 2), 'count' => $cur['b']->where('kind', 'multi')->where('confirmed', true)->count()],
                ['key' => 'private', 'label' => 'رحلات خاصة', 'revenue' => round($cur['p']->where('confirmed', true)->sum('price'), 2), 'count' => $cur['p']->where('confirmed', true)->count()],
                ['key' => 'events', 'label' => 'تذاكر الفعاليات', 'revenue' => round($cur['e']->where('confirmed', true)->sum('price'), 2), 'count' => (int) $cur['e']->where('confirmed', true)->sum('seats')],
            ],
            'top_trips' => $this->topTrips($cur['b']),
            'top_cities' => $this->topCities($cur['b']),
            'weekdays' => $this->weekdays($cur['b']),
            'private_funnel' => $this->privateFunnel($from),
            'partners' => $this->partners($today),
            'people' => $this->people(),
            'ads' => $this->ads($today),
            'support' => $this->support($from),
            'ratings' => $this->ratings(),
            'actions' => $this->actions($today),
        ]]);
    }

    /* ---------- Rows of the period (plus the period before it) ---------- */

    private function bookingRows(CarbonInterface $from, CarbonInterface $to)
    {
        $rows = collect();
        $sources = [
            'daily' => ['bookings_daily', 'daily_trip_id', 'daily_trips', 'daily_trip_id', 'trip_date'],
            'multi' => ['bookings_multi_day', 'weekly_trip_id', 'multi_day_trips', 'weekly_trip_id', null],
        ];
        foreach ($sources as $kind => [$table, $fk, $trips, $pk, $dateCol]) {
            if (!$this->table($table)) {
                continue;
            }
            $cols = ["b.{$fk} as trip_id", 'b.booking_date', 'b.number_of_seats', 'b.total_price', 'b.booking_status', 'b.payment_status', 'b.attended',
                't.trip_title', 't.departure_city'];
            if ($dateCol) {
                $cols[] = "b.{$dateCol} as trip_date";
            } else {
                $cols[] = 't.start_date as trip_date';
            }
            $list = DB::table("{$table} as b")->leftJoin("{$trips} as t", "t.{$pk}", '=', "b.{$fk}")
                ->whereBetween('b.booking_date', [$from, $to])->get($cols);
            foreach ($list as $r) {
                $rows->push([
                    'kind' => $kind, 'trip_id' => (string) $r->trip_id, 'title' => (string) ($r->trip_title ?? $r->trip_id),
                    'city' => trim((string) ($r->departure_city ?? '')) ?: 'غير محدد',
                    'at' => Carbon::parse($r->booking_date, 'Africa/Tripoli'),
                    'seats' => (int) $r->number_of_seats, 'price' => (float) $r->total_price,
                    'confirmed' => $r->booking_status === self::CONFIRMED, 'paid' => $r->payment_status === 'paid',
                    'attended' => (bool) $r->attended,
                    'trip_date' => $r->trip_date ? substr((string) $r->trip_date, 0, 10) : null,
                ]);
            }
        }
        return $rows;
    }

    private function ticketRows(CarbonInterface $from, CarbonInterface $to)
    {
        if (!$this->table('event_ticket_orders')) {
            return collect();
        }
        $orders = DB::table('event_ticket_orders')->whereBetween('created_at', [$from, $to])
            ->get(['order_id', 'total_price', 'order_status', 'payment_status', 'created_at']);
        $qty = DB::table('event_ticket_order_items')->whereIn('order_id', $orders->pluck('order_id')->all() ?: ['-'])
            ->groupBy('order_id')->get(['order_id', DB::raw('SUM(quantity) as q')])->pluck('q', 'order_id');
        return $orders->map(fn ($o) => [
            'at' => Carbon::parse($o->created_at, 'Africa/Tripoli'), 'price' => (float) $o->total_price,
            'seats' => (int) ($qty[$o->order_id] ?? 0), 'confirmed' => $o->order_status === self::CONFIRMED, 'paid' => $o->payment_status === 'paid',
        ]);
    }

    private function privateRows(CarbonInterface $from, CarbonInterface $to)
    {
        if (!$this->table('private_trips')) {
            return collect();
        }
        return DB::table('private_trips')->whereBetween('created_at', [$from, $to])
            ->get(['status_order', 'quoted_price', 'additional_expenses', 'created_at'])
            ->map(fn ($p) => [
                'at' => Carbon::parse($p->created_at, 'Africa/Tripoli'),
                'price' => (float) $p->quoted_price + (float) $p->additional_expenses,
                'confirmed' => $p->status_order === self::CONFIRMED,
            ]);
    }

    /* ---------- Sections ---------- */

    // Days for a week or a month, weeks for a quarter, months for a year
    private function series(array $cur, $tourists, CarbonInterface $from, CarbonInterface $today, int $days): array
    {
        $step = $days <= 31 ? 'day' : ($days <= 90 ? 'week' : 'month');
        $keyOf = fn (CarbonInterface $d) => match ($step) {
            'day' => $d->toDateString(),
            'week' => $d->copy()->startOfWeek(Carbon::SATURDAY)->toDateString(),
            default => $d->format('Y-m'),
        };
        $buckets = [];
        for ($d = $from->copy(); $d <= $today; $d->addDay()) {
            $k = $keyOf($d);
            $buckets[$k] ??= ['key' => $k, 'bookings' => 0, 'seats' => 0, 'revenue' => 0.0, 'tickets' => 0, 'tourists' => 0, 'cancelled' => 0];
        }
        foreach ($cur['b'] as $r) {
            $k = $keyOf($r['at']);
            if (!isset($buckets[$k])) {
                continue;
            }
            if ($r['confirmed']) {
                $buckets[$k]['bookings']++;
                $buckets[$k]['seats'] += $r['seats'];
                $buckets[$k]['revenue'] += $r['price'];
            } else {
                $buckets[$k]['cancelled']++;
            }
        }
        foreach ($cur['e'] as $r) {
            $k = $keyOf($r['at']);
            if (isset($buckets[$k]) && $r['confirmed']) {
                $buckets[$k]['tickets'] += $r['seats'];
                $buckets[$k]['revenue'] += $r['price'];
            }
        }
        foreach ($cur['p'] as $r) {
            $k = $keyOf($r['at']);
            if (isset($buckets[$k]) && $r['confirmed']) {
                $buckets[$k]['revenue'] += $r['price'];
            }
        }
        foreach ($tourists as $t) {
            if (!$t) {
                continue;
            }
            $k = $keyOf(Carbon::parse($t, 'Africa/Tripoli'));
            if (isset($buckets[$k])) {
                $buckets[$k]['tourists']++;
            }
        }
        return ['step' => $step, 'points' => array_values(array_map(fn ($b) => ['revenue' => round($b['revenue'], 2)] + $b, $buckets))];
    }

    private function topTrips($rows): array
    {
        return $rows->where('confirmed', true)->groupBy(fn ($r) => $r['kind'] . '|' . $r['trip_id'])
            ->map(fn ($g) => ['kind' => $g->first()['kind'], 'id' => $g->first()['trip_id'], 'title' => $g->first()['title'], 'city' => $g->first()['city'],
                'bookings' => $g->count(), 'seats' => (int) $g->sum('seats'), 'revenue' => round($g->sum('price'), 2)])
            ->sortByDesc('revenue')->take(6)->values()->all();
    }

    private function topCities($rows): array
    {
        return $rows->where('confirmed', true)->groupBy('city')
            ->map(fn ($g, $city) => ['city' => $city, 'seats' => (int) $g->sum('seats'), 'revenue' => round($g->sum('price'), 2)])
            ->sortByDesc('seats')->take(6)->values()->all();
    }

    // Which days tourists book on (Saturday first)
    private function weekdays($rows): array
    {
        $names = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
        $counts = array_fill(0, 7, 0);
        foreach ($rows->where('confirmed', true) as $r) {
            $counts[($r['at']->dayOfWeek + 1) % 7]++;
        }
        return array_map(fn ($i) => ['day' => $names[$i], 'count' => $counts[$i]], range(0, 6));
    }

    private function privateFunnel(CarbonInterface $from): array
    {
        if (!$this->table('private_trips')) {
            return [];
        }
        $byStatus = DB::table('private_trips')->where('created_at', '>=', $from)->groupBy('status_order')
            ->get(['status_order', DB::raw('COUNT(*) as n')])->pluck('n', 'status_order');
        $total = (int) $byStatus->sum();
        $sum = fn (array $s) => (int) collect($s)->sum(fn ($x) => $byStatus[$x] ?? 0);
        $confirmed = $sum(['مؤكدة']);
        $quoted = $confirmed + $sum(['بانتظار تأكيد السائح', 'مرفوضة من السائح']);
        $studied = $quoted + $sum(['بانتظار رد المرشد', 'اعتذر المرشد', 'مرفوضة من الأدمن']);
        return [
            ['label' => 'طلبات وصلت', 'n' => $total],
            ['label' => 'دُرست وأُرسلت للمرشد أو رُدّ عليها', 'n' => $studied],
            ['label' => 'وصل السائح عرض سعر', 'n' => $quoted],
            ['label' => 'أكّدها السائح', 'n' => $confirmed],
        ];
    }

    private function partners(CarbonInterface $today): array
    {
        $soon = $today->copy()->addDays(30)->toDateString();
        $t = $today->toDateString();
        $out = [];
        foreach ([
            ['hotels', 'partnership_status', 'الفنادق', 'hotels'],
            ['restaurants_cafes', 'partnership_status', 'المطاعم والمقاهي', 'restaurants'],
            ['malls', 'partnership_status', 'المولات', 'malls'],
            ['beaches', 'status', 'الشواطئ والبحيرات', 'beaches'],
            ['handicrafts', 'status', 'الحرف اليدوية', 'crafts'],
            ['transportation_companies', 'verification_status', 'شركات النقل', 'companies'],
        ] as [$table, $status, $label, $tab]) {
            if (!$this->table($table)) {
                continue;
            }
            $q = fn () => DB::table($table);
            $out[] = [
                'label' => $label, 'tab' => $tab,
                'total' => $q()->count(),
                'active' => $q()->where(fn ($w) => $w->whereNull($status)->orWhereNotIn($status, ['موقوف', 'موقوفة']))->count(),
                'expiring' => Schema::hasColumn($table, 'contract_end_date') ? $q()->whereBetween('contract_end_date', [$t, $soon])->count() : 0,
                'expired' => Schema::hasColumn($table, 'contract_end_date') ? $q()->where('contract_end_date', '<', $t)->count() : 0,
            ];
        }
        return $out;
    }

    private function people(): array
    {
        $count = fn (string $table, ?string $col = null, $values = null) => !$this->table($table) ? 0
            : ($col ? DB::table($table)->whereIn($col, (array) $values)->count() : DB::table($table)->count());
        return [
            'tourists' => ['total' => $count('tourists') - $count('tourists', 'account_status', ['محذوف']), 'active' => $count('tourists', 'account_status', ['نشط']),
                'restricted' => $count('tourists', 'account_status', ['مقيّد', 'معطّل']),
                'active_30' => $this->table('tourists') ? DB::table('tourists')->where('last_login_at', '>=', now('Africa/Tripoli')->subDays(30))->count() : 0],
            'guides' => ['total' => $count('tour_guides'), 'verified' => $count('tour_guides', 'verification_status', ['موثق']),
                'pending' => $count('tour_guides', 'verification_status', ['قيد المراجعة']), 'available' => $count('tour_guides', 'availability_status', ['متاح'])],
            'drivers' => ['total' => $count('drivers'), 'active' => $count('drivers', 'account_status', ['نشط'])],
            'vehicles' => ['total' => $count('vehicles')],
            'advertisers' => ['total' => $this->table('event_organizers') ? DB::table('event_organizers')->whereNotNull('email')->count() : 0,
                'restricted' => $count('event_organizers', 'account_status', ['مقيّد', 'موقوف'])],
            'trips' => ['daily' => $count('daily_trips', 'is_active', [1]), 'multi' => $count('multi_day_trips', 'is_active', [1])],
        ];
    }

    private function ads(CarbonInterface $today): array
    {
        if (!$this->table('events')) {
            return [];
        }
        $t = $today->toDateString();
        $q = fn () => DB::table('events');
        $sold = $this->table('event_ticket_orders')
            ? DB::table('event_ticket_orders as o')->join('event_ticket_order_items as i', 'i.order_id', '=', 'o.order_id')->where('o.order_status', self::CONFIRMED)
                ->selectRaw('SUM(i.quantity) as q, SUM(CASE WHEN o.checked_in_at IS NULL THEN 0 ELSE i.quantity END) as entered')->first()
            : null;
        return [
            'live' => $q()->where('status', 'منشور')->where('end_date', '>=', $t)->count(),
            'pending' => $q()->where('status', 'بانتظار المراجعة')->where('end_date', '>=', $t)->count(),
            'ending' => $q()->where('status', 'منشور')->whereBetween('end_date', [$t, $today->copy()->addDays(3)->toDateString()])->count(),
            'tickets_sold' => (int) ($sold->q ?? 0),
            'tickets_entered' => (int) ($sold->entered ?? 0),
        ];
    }

    private function support(CarbonInterface $from): array
    {
        if (!$this->table('support_messages')) {
            return [];
        }
        // A conversation is waiting when its last message came from the user
        $last = DB::table('support_messages')->select('session_id', DB::raw('MAX(id) as id'))->groupBy('session_id');
        $waiting = DB::table('support_messages as m')->joinSub($last, 'l', 'l.id', '=', 'm.id')->where('m.from_admin', false)->count();
        return [
            'conversations' => $this->table('support_conversations') ? DB::table('support_conversations')->count() : 0,
            'messages' => DB::table('support_messages')->where('created_at', '>=', $from)->count(),
            'waiting' => $waiting,
        ];
    }

    private function ratings(): array
    {
        $rows = collect();
        foreach (['reviews_daily_trips', 'reviews_multi_day_trips'] as $t) {
            if ($this->table($t)) {
                $rows = $rows->merge(DB::table($t)->pluck('stars_rating'));
            }
        }
        $dist = [];
        for ($s = 5; $s >= 1; $s--) {
            $dist[] = ['stars' => $s, 'n' => $rows->filter(fn ($v) => (int) $v === $s)->count()];
        }
        return ['count' => $rows->count(), 'average' => $rows->count() ? round($rows->avg(), 2) : null, 'distribution' => $dist];
    }

    // What waits for the admin now, most urgent first; each opens its section
    private function actions(CarbonInterface $today): array
    {
        $t = $today->toDateString();
        $items = [];
        $add = function (string $key, string $label, int $n, string $tab, string $tone) use (&$items) {
            if ($n > 0) {
                $items[] = compact('key', 'label', 'n', 'tab', 'tone');
            }
        };
        if ($this->table('private_trips')) {
            $add('private', 'طلبات رحلات خاصة تنتظر الدراسة', DB::table('private_trips')->where('status_order', 'قيد الدراسة')->count(), 'private_trips', 'orange');
        }
        if ($this->table('events')) {
            $add('ads', 'إعلانات تنتظر المراجعة', DB::table('events')->where('status', 'بانتظار المراجعة')->where('end_date', '>=', $t)->count(), 'events', 'orange');
        }
        if ($this->table('tour_guides')) {
            $add('guides', 'مرشدون ينتظرون التوثيق', DB::table('tour_guides')->where('verification_status', 'قيد المراجعة')->count(), 'guides', 'amber');
        }
        $noGuide = 0;
        foreach (['daily_trips', 'multi_day_trips'] as $tb) {
            if ($this->table($tb)) {
                $noGuide += DB::table($tb)->where('is_active', 1)->where(fn ($q) => $q->whereNull('guide_license_number')->orWhere('guide_approval_status', 'اعتذر المرشد'))->count();
            }
        }
        $add('no_guide', 'رحلات نشطة بلا مرشد', $noGuide, 'trips', 'rose');
        if ($this->table('bookings_daily')) {
            $add('unpaid', 'حجوزات مؤكدة لم تُدفع لرحلات خلال 3 أيام',
                DB::table('bookings_daily')->where('booking_status', self::CONFIRMED)->where('payment_status', '<>', 'paid')
                    ->whereBetween('trip_date', [$t, $today->copy()->addDays(3)->toDateString()])->count(), 'bookings', 'amber');
        }
        $expiring = 0;
        foreach (['hotels', 'restaurants_cafes', 'malls', 'beaches', 'handicrafts'] as $tb) {
            if ($this->table($tb) && Schema::hasColumn($tb, 'contract_end_date')) {
                $expiring += DB::table($tb)->whereBetween('contract_end_date', [$t, $today->copy()->addDays(30)->toDateString()])->count();
            }
        }
        $add('contracts', 'عقود شركاء تنتهي خلال شهر', $expiring, 'hotels', 'amber');
        $support = $this->support($today);
        $add('support', 'محادثات دعم تنتظر ردك', (int) ($support['waiting'] ?? 0), 'inquiries_chat', 'teal');
        return $items;
    }

    private function table(string $name): bool
    {
        static $known = [];
        return $known[$name] ??= Schema::hasTable($name);
    }
}
