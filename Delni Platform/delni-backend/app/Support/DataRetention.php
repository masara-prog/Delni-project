<?php

namespace App\Support;

use App\Models\Notification;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

/**
 * The data retention policy (config/retention.php), run once a day by `php artisan data:cleanup` (and, when the scheduler
 * is not running, once a day after a request to a busy endpoint). The platform and the mobile app share this server and
 * this database, so both follow the same rules.
 *
 * Nothing financial is ever deleted. Tourist accounts go: active -> warned -> deactivated (restorable by signing in)
 * -> anonymised (personal data wiped, bookings and reviews kept). Files with personal data and technical data are
 * deleted for good. Each run writes a report to storage/logs/data-retention.log and tells the admin what it did.
 */
class DataRetention
{
    public const DEACTIVATED = 'معطّل';
    public const ANONYMISED = 'محذوف';
    private const ANON_NAME = 'مستخدم محذوف';
    private const ANON_ID = 'DEL-';
    // What stays, without a name, after an account is deleted
    private const KEPT_TABLES = ['bookings_daily', 'bookings_multi_day', 'private_trips', 'event_ticket_orders',
        'reviews_daily_trips', 'reviews_multi_day_trips', 'tourist_experiences'];

    /** The columns added by the 2026_12_13 migration exist (until it runs, the cleanup and the sign-in stamps stay off). */
    public static function ready(): bool
    {
        static $ready = null;
        return $ready ??= Schema::hasColumn('tourists', 'last_login_at') && Schema::hasColumn('tour_guides', 'rejected_at');
    }

    /** At most once a day, after the response is sent, from busy endpoints (notifications): works without the scheduler. */
    public static function runDaily(): void
    {
        if (!config('retention.enabled') || !self::ready()) {
            return;
        }
        if (Cache::add('data-retention-daily', true, now()->addDay())) {
            app()->terminating(fn () => self::safeRun());
        }
    }

    private static function safeRun(): void
    {
        try {
            (new self())->run();
        } catch (\Throwable $e) {
            report($e);
        }
    }

    /** A tourist signed in: stamp it, and bring back an account deactivated for inactivity. */
    public static function touristSignedIn(string $touristId): void
    {
        if (!self::ready()) {
            return;
        }
        $now = self::now();
        DB::table('tourists')->where('tourist_id', $touristId)->update(['last_login_at' => $now, 'inactivity_warned_at' => null]);
        DB::table('tourists')->where('tourist_id', $touristId)->where('account_status', self::DEACTIVATED)
            ->update(['account_status' => 'نشط', 'deactivated_at' => null]);
    }

    /**
     * Why a tourist cannot delete their account now (a booking still to come, a private trip in progress), or null.
     */
    public static function deletionBlocker(string $touristId): ?string
    {
        $today = now('Africa/Tripoli')->toDateString();
        $weekly = DB::table('bookings_multi_day as b')->join('multi_day_trips as t', 't.weekly_trip_id', '=', 'b.weekly_trip_id')
            ->where('b.tourist_id', $touristId)->where('b.booking_status', 'not like', 'ملغ%')->where('t.end_date', '>=', $today)->exists();
        $daily = DB::table('bookings_daily')->where('tourist_id', $touristId)->where('booking_status', 'not like', 'ملغ%')
            ->where('trip_date', '>=', $today)->exists();
        if ($weekly || $daily) {
            return 'لديك حجز في رحلة لم تنتهِ بعد. يرجى إلغاء الحجز أو الانتظار حتى انتهاء الرحلة، ثم حذف الحساب.';
        }
        $private = DB::table('private_trips')->where('tourist_id', $touristId)
            ->whereNotIn('status_order', ['مرفوضة من الأدمن', 'ملغاة من السائح', 'مرفوضة من السائح', 'ملغية'])
            // the trip's last day (start + duration - 1) is today or later
            ->whereRaw(DB::getDriverName() === 'sqlite'
                ? "date(preferred_start_date, '+' || (duration_days - 1) || ' days') >= ?"
                : 'DATEADD(day, duration_days - 1, preferred_start_date) >= ?', [$today])
            ->exists();
        if ($private) {
            return 'لديك طلب رحلة خاصة لم ينتهِ بعد. يرجى إلغاؤه أو الانتظار حتى انتهاء الرحلة، ثم حذف الحساب.';
        }
        return null;
    }

    /**
     * Wipes a tourist's personal data for good. The row stays (its bookings and reviews point to it) as «مستخدم محذوف»
     * with an email and phone no one can use; sign-in tokens, favourites, notifications and support chats are deleted.
     */
    public static function anonymiseTourist(string $touristId): void
    {
        // Random, not derived from the passport number: a hash of so short a number can be guessed back
        $tag = strtolower(Str::random(16));
        DB::transaction(function () use ($touristId, $tag) {
            $values = [
                'tourist_id' => self::ANON_ID . $tag,
                'birth_date' => null,
                'full_name' => self::ANON_NAME,
                'email' => "deleted-{$tag}@deleted.invalid",
                'phone_number' => 'DEL-' . $tag,
                'password' => Hash::make(Str::random(40)),
                'account_status' => self::ANONYMISED,
            ];
            if (self::ready()) {
                $values += ['deactivated_at' => self::now(), 'inactivity_warned_at' => null];
            }
            // The account's key is the passport / national number itself: the row is copied under a new id, everything
            // that is kept (bookings, reviews, experiences...) moves to it, and the row with the number is deleted
            $row = (array) DB::table('tourists')->where('tourist_id', $touristId)->first();
            if (!$row) {
                return;
            }
            DB::table('tourists')->insert($values + $row);
            DB::table('personal_access_tokens')->where('tourist_id', $touristId)->delete();
            DB::table('personal_access_tokens')->where('tokenable_type', 'like', '%Tourist')->where('tokenable_id', $touristId)->delete();
            foreach (['favorite_daily_trips', 'favorite_multi_day_trips', 'favorite_hotels', 'favorite_restaurants', 'favorite_vehicles', 'favorite_places', 'tourist_bag_items'] as $table) {
                if (Schema::hasTable($table)) {
                    DB::table($table)->where('tourist_id', $touristId)->delete();
                }
            }
            Notification::where('tourist_id', $touristId)->delete();
            $sessions = DB::table('support_conversations')->where('tourist_id', $touristId)->pluck('session_id')->all();
            if ($sessions) {
                DB::table('support_messages')->whereIn('session_id', $sessions)->delete();
                DB::table('support_conversations')->whereIn('session_id', $sessions)->delete();
            }
            DB::table('password_reset_codes')->where('role', 'tourist')->where('email', $row['email'])->delete();
            foreach (self::KEPT_TABLES as $table) {
                if (Schema::hasTable($table)) {
                    DB::table($table)->where('tourist_id', $touristId)->update(['tourist_id' => self::ANON_ID . $tag]);
                }
            }
            DB::table('tourists')->where('tourist_id', $touristId)->delete();
        });
    }

    private bool $dry = false;
    private array $report = [];

    /**
     * Applies the whole policy. With $dry nothing changes: the report only counts what would be done.
     * Returns [step => count].
     */
    public function run(bool $dry = false): array
    {
        $this->dry = $dry;
        $this->report = [];
        if (!self::ready()) {
            return ['skipped: run php artisan migrate first' => 0];
        }
        $this->tourists();
        $this->rejectedGuideFiles();
        $this->endedCompanyFiles();
        $this->technical();
        if (!$dry) {
            $this->log();
        }
        return $this->report;
    }

    // ---- Tourist accounts: warn -> deactivate -> anonymise ----
    private function tourists(): void
    {
        $cfg = config('retention.tourists');
        $now = now('Africa/Tripoli');
        $active = fn ($q) => $q->where(fn ($s) => $s->whereNull('account_status')->orWhereIn('account_status', ['نشط', 'مقيّد']));

        // 1) Inactive for N months, not warned yet -> warning by email and notification
        $warn = DB::table('tourists')->where($active)->whereNull('inactivity_warned_at')
            ->where('last_login_at', '<', $now->copy()->subMonths($cfg['inactive_months'])->format('Y-m-d H:i:s'))
            ->get(['tourist_id', 'full_name', 'email']);
        $warned = 0;
        foreach ($warn as $t) {
            if (self::deletionBlocker($t->tourist_id)) {
                continue; // a booking still to come keeps the account active
            }
            $warned++;
            if ($this->dry) {
                continue;
            }
            DB::table('tourists')->where('tourist_id', $t->tourist_id)->update(['inactivity_warned_at' => self::now()]);
            $this->warnTourist($t, $cfg['warning_days']);
        }
        $this->count('tourists_warned', $warned);

        // 2) Warned N days ago and still not signed in -> deactivated (restorable by signing in)
        $toDeactivate = DB::table('tourists')->where($active)->whereNotNull('inactivity_warned_at')
            ->where('inactivity_warned_at', '<', $now->copy()->subDays($cfg['warning_days'])->format('Y-m-d H:i:s'))
            ->pluck('tourist_id')->map(fn ($id) => (string) $id)->filter(fn ($id) => !self::deletionBlocker($id))->values();
        if (!$this->dry) {
            foreach ($toDeactivate->chunk(config('retention.batch')) as $ids) {
                DB::table('tourists')->whereIn('tourist_id', $ids->all())
                    ->update(['account_status' => self::DEACTIVATED, 'deactivated_at' => self::now()]);
                DB::table('personal_access_tokens')->whereIn('tourist_id', $ids->all())->delete();
            }
        }
        $this->count('tourists_deactivated', $toDeactivate->count());

        // 3) Deactivated for N months -> anonymised for good
        $toAnonymise = DB::table('tourists')->where('account_status', self::DEACTIVATED)
            ->where('deactivated_at', '<', $now->copy()->subMonths($cfg['restore_months'])->format('Y-m-d H:i:s'))
            ->pluck('tourist_id')->map(fn ($id) => (string) $id);
        if (!$this->dry) {
            foreach ($toAnonymise as $id) {
                self::anonymiseTourist($id);
            }
        }
        $this->count('tourists_anonymised', $toAnonymise->count());
    }

    private function warnTourist(object $t, int $days): void
    {
        $title = 'سيُعطَّل حسابك في «دلّني» لعدم استخدامه';
        $body = "لم تسجّل الدخول إلى حسابك منذ مدة طويلة. سيُعطَّل الحساب بعد {$days} يوماً ما لم تسجّل الدخول، "
            . 'وبعد التعطيل تبقى لديك فرصة لاسترجاعه بتسجيل الدخول قبل حذف بياناتك الشخصية نهائياً.';
        Notification::create([
            'id' => 'notif-' . (int) (microtime(true) * 1000) . '-' . random_int(1000, 9999),
            'type' => 'system', 'title' => $title, 'body' => $body, 'link' => '/auth/login', 'is_read' => false,
            'created_at' => now('Africa/Tripoli'), 'dedupe_key' => 'inactive-warning-' . $t->tourist_id . '-' . now('Africa/Tripoli')->format('Ymd'),
        ] + (Notification::recipientColumns('tourist', $t->tourist_id) ?? []));
        try {
            $name = e($t->full_name);
            Mail::html('<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;color:#0B1F2A;line-height:1.8">'
                . "<p>مرحباً {$name}،</p><p>" . e($body) . '</p><p>لتبقي حسابك نشطاً، سجّل الدخول إلى منصة «دلّني» أو تطبيقها.</p><p>فريق دلّني</p></div>',
                fn ($m) => $m->to($t->email)->subject($title));
        } catch (\Throwable $e) {
            report($e); // the notification is there; the account is only deactivated after the waiting days anyway
        }
    }

    // ---- Files with personal data ----
    private function rejectedGuideFiles(): void
    {
        $before = now('Africa/Tripoli')->subDays(config('retention.rejected_guide_files_days'))->format('Y-m-d H:i:s');
        $guides = DB::table('tour_guides')->where('verification_status', 'مرفوض')->where('rejected_at', '<', $before)
            ->where(fn ($q) => $q->whereNotNull('digital_certificate_file')->orWhereNotNull('avatar'))
            ->get(['license_number', 'digital_certificate_file', 'avatar']);
        foreach ($guides as $g) {
            if ($this->dry) {
                continue;
            }
            $this->deleteFile($g->digital_certificate_file);
            $this->deleteFile($g->avatar);
            DB::table('tour_guides')->where('license_number', $g->license_number)->update(['digital_certificate_file' => null, 'avatar' => null]);
        }
        $this->count('rejected_guides_files_deleted', $guides->count());
    }

    private function endedCompanyFiles(): void
    {
        $before = now('Africa/Tripoli')->subMonths(config('retention.ended_company_files_months'))->toDateString();
        $vehicles = DB::table('vehicles as v')->join('transportation_companies as c', 'c.contract_number', '=', 'v.contract_number')
            ->where('c.verification_status', 'موقوفة')->where('c.contract_end_date', '<', $before)->whereNotNull('v.insurance_image')
            ->get(['v.plate_number', 'v.insurance_image']);
        foreach ($vehicles as $v) {
            if ($this->dry) {
                continue;
            }
            $this->deleteFile($v->insurance_image);
            DB::table('vehicles')->where('plate_number', $v->plate_number)->update(['insurance_image' => null]);
        }
        $this->count('ended_company_insurance_images_deleted', $vehicles->count());
    }

    // A file under public/uploads named by its site path (/uploads/...); images still stored as base64 text just go with the column
    private function deleteFile(?string $path): void
    {
        if (!$path || !str_starts_with($path, '/uploads/') || str_contains($path, '..')) {
            return;
        }
        File::delete(public_path(ltrim($path, '/')));
    }

    // ---- Technical data ----
    private function technical(): void
    {
        $now = now('Africa/Tripoli');
        $minutes = (int) config('sanctum.expiration', 43200);
        $this->purge('expired_tokens', DB::table('personal_access_tokens')->where(fn ($q) => $q
            ->where('expires_at', '<', now()->format('Y-m-d H:i:s'))
            ->orWhere(fn ($s) => $s->whereNull('expires_at')->where('created_at', '<', now()->subMinutes($minutes)->format('Y-m-d H:i:s')))), 'id');
        $this->purge('expired_reset_codes', DB::table('password_reset_codes')
            ->where('expires_at', '<', $now->copy()->subMinutes(config('retention.reset_codes_grace_minutes'))->format('Y-m-d H:i:s')), 'id');
        $n = config('retention.notifications');
        $this->purge('old_read_notifications', DB::table('notifications')->where('is_read', true)
            ->where('created_at', '<', $now->copy()->subMonths($n['read_months'])->format('Y-m-d H:i:s')), 'id');
        $this->purge('old_unread_notifications', DB::table('notifications')->where('is_read', false)
            ->where('created_at', '<', $now->copy()->subMonths($n['unread_months'])->format('Y-m-d H:i:s')), 'id');

        // Support conversations with no message since N months (a conversation with no message at all goes by its creation)
        $idle = $now->copy()->subMonths(config('retention.support_idle_months'))->format('Y-m-d H:i:s');
        $sessions = DB::table('support_conversations as c')
            ->where('c.created_at', '<', $idle)
            ->whereNotExists(fn ($q) => $q->select(DB::raw(1))->from('support_messages as m')
                ->whereColumn('m.session_id', 'c.session_id')->where('m.created_at', '>=', $idle))
            ->pluck('c.session_id');
        if (!$this->dry) {
            foreach ($sessions->chunk(config('retention.batch')) as $ids) {
                DB::table('support_messages')->whereIn('session_id', $ids->all())->delete();
                DB::table('support_conversations')->whereIn('session_id', $ids->all())->delete();
            }
        }
        $this->count('idle_support_conversations', $sessions->count());
    }

    // Deletes the matching rows in batches (by key), so a large cleanup never holds a lock for long
    private function purge(string $step, $query, string $key): void
    {
        $total = (clone $query)->count();
        if (!$this->dry) {
            do {
                $ids = (clone $query)->orderBy($key)->limit(config('retention.batch'))->pluck($key)->all();
                if ($ids) {
                    DB::table($query->from)->whereIn($key, $ids)->delete();
                }
            } while (count($ids) === config('retention.batch'));
        }
        $this->count($step, $total);
    }

    private function count(string $step, int $n): void
    {
        $this->report[$step] = $n;
    }

    // A line in storage/logs/data-retention.log, and a notification to the admin when something was done
    private function log(): void
    {
        File::append(storage_path('logs/data-retention.log'),
            now('Africa/Tripoli')->format('Y-m-d H:i:s') . ' ' . json_encode($this->report) . PHP_EOL);
        $done = array_filter($this->report);
        if (!$done) {
            return;
        }
        $labels = [
            'tourists_warned' => 'سائح أُرسل له تنبيه عدم الاستخدام',
            'tourists_deactivated' => 'حساب سائح عُطّل لعدم الاستخدام',
            'tourists_anonymised' => 'حساب سائح حُذفت بياناته الشخصية نهائياً',
            'rejected_guides_files_deleted' => 'مرشد مرفوض حُذفت رخصته وصورته',
            'ended_company_insurance_images_deleted' => 'صورة تأمين لشركة منتهية حُذفت',
            'expired_tokens' => 'رمز دخول منتهٍ',
            'expired_reset_codes' => 'رمز استعادة منتهٍ',
            'old_read_notifications' => 'إشعار مقروء قديم',
            'old_unread_notifications' => 'إشعار غير مقروء قديم',
            'idle_support_conversations' => 'محادثة دعم قديمة',
        ];
        $lines = collect($done)->map(fn ($n, $k) => "{$n} " . ($labels[$k] ?? $k))->implode('، ');
        Notification::create([
            'id' => 'notif-' . (int) (microtime(true) * 1000) . '-' . random_int(1000, 9999),
            'type' => 'system', 'title' => 'تنظيف البيانات اليومي', 'body' => "حُذف: {$lines}.",
            'link' => '/dashboard/admin', 'is_read' => false, 'created_at' => now('Africa/Tripoli'),
            'dedupe_key' => 'data-retention-' . now('Africa/Tripoli')->format('YmdHis'),
        ] + (Notification::recipientColumns('admin', null) ?? ['recipient_role' => 'admin']));
    }

    private static function now(): string
    {
        return now('Africa/Tripoli')->format('Y-m-d H:i:s');
    }
}
