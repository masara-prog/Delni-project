<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Support\Actor;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class NotificationController extends Controller
{
    /**
     * Retrieve notifications strictly filtered for the authenticated user/role
     */
    public function index(Request $request)
    {
        [$role, $userId] = $this->recipient();
        // Expiry alerts (partner contracts, guides' and drivers' licences) are checked at most hourly, whoever loads notifications
        \App\Support\ContractExpiryAlerts::runHourly();
        \App\Support\AgeRules::runHourly();
        // Trips a guide has not answered within 24 hours go back to the admin
        \App\Support\GuideReplyTimeout::runOften();
        \App\Support\TripStaffing::runOften();
        // The data retention cleanup, once a day after this response (also scheduled daily at 03:00)
        \App\Support\DataRetention::runDaily();

        $query = Notification::query();

        // Strict isolation: only show notifications targeted to this user or role-wide broadcasts
        $this->forRecipient($query, $role, $userId);

        $unreadCount = (clone $query)->where('is_read', false)->count();

        // ?page=&per_page= pages through all of them; otherwise the latest 50 as before
        $meta = [];
        if ($request->filled('page')) {
            $page = min(1000000, max(1, (int) $request->input('page')));
            $perPage = min(100, max(1, (int) $request->input('per_page', 20)));
            $total = (clone $query)->count();
            $meta = ['meta' => ['page' => $page, 'per_page' => $perPage, 'total' => $total, 'last_page' => max(1, (int) ceil($total / $perPage))]];
            $query->orderBy('created_at', 'desc')->skip(($page - 1) * $perPage)->take($perPage);
        } else {
            $query->orderBy('created_at', 'desc')->limit(50);
        }

        $notifications = $query
            ->get()
            ->map(function ($item) {
                return [
                    'id' => $item->id,
                    'type' => $item->type,
                    'title' => $item->title,
                    'body' => $item->body,
                    'recipient_role' => $item->recipient_role,
                    'recipient_id' => $item->recipient_id,
                    'link' => $item->link,
                    'read' => (bool)$item->is_read,
                    // Stored in Libya local time; sent without a timezone so the browser reads it as local time
                    'time' => $item->created_at ? $item->created_at->format('Y-m-d H:i') : null,
                    'created_at' => $item->created_at ? $item->created_at->format('Y-m-d\TH:i:s') : null,
                ];
            });

        return response()->json([
            'success' => true,
            'status' => 'success',
            'data' => $notifications,
            'unread_count' => $unreadCount,
        ] + $meta);
    }

    /**
     * Get unread notifications count
     */
    public function unreadCount(Request $request)
    {
        [$role, $userId] = $this->recipient();

        $query = Notification::where('is_read', false);

        $this->forRecipient($query, $role, $userId);

        return response()->json([
            'success' => true,
            'status' => 'success',
            'count' => $query->count(),
        ]);
    }

    /**
     * Store and dispatch a verified notification with deduplication
     */
    public function store(Request $request)
    {
        // Visitors have no notifications to send: the admin's inbox accepts them from signed-in accounts only
        if (Actor::role() === null) {
            return response()->json(['status' => 'error', 'message' => 'يرجى تسجيل الدخول أولاً'], 401);
        }
        $validated = $request->validate([
            'type' => 'nullable|string|max:50',
            'title' => 'required|string|max:255',
            'body' => 'required|string|max:1000',
            'recipient_role' => 'nullable|string|max:50',
            'recipient_id' => 'nullable|string|max:100',
            'link' => 'nullable|string|max:255',
            'dedupe_key' => 'nullable|string|max:100',
        ]);

        // Only the admin addresses notifications to users/roles; non-admin callers can only write to the admin
        $requestedRole = $validated['recipient_role'] ?? 'all';
        if (!Actor::isAdmin()) {
            if ($requestedRole !== 'admin' && !empty($validated['recipient_id'])) {
                return response()->json(['status' => 'error', 'message' => 'ليست لديك صلاحية إرسال إشعار لمستخدم آخر'], 403);
            }
            $validated['recipient_role'] = 'admin';
            $validated['recipient_id'] = null;
            $validated['link'] = '/dashboard/admin';
        }

        // Deduplication check (explicit dedupe_key or identical notification within 15 seconds)
        if (!empty($validated['dedupe_key'])) {
            $existing = Notification::where('dedupe_key', $validated['dedupe_key'])->first();
            if ($existing) {
                return response()->json([
                    'status' => 'success',
                    'message' => 'الإشعار مسجل مسبقاً (تم تفادي التكرار)',
                    'data' => $existing,
                ], 200);
            }
        }

        $id = 'notif-' . (int) (microtime(true) * 1000) . '-' . random_int(100000, 999999);

        // The recipient account is stored in its own foreign key column (tourist, guide, driver or company)
        $recipient = Notification::recipientColumns($validated['recipient_role'] ?? 'all', $validated['recipient_id'] ?? null);
        if ($recipient === null) {
            return response()->json(['status' => 'error', 'message' => 'الحساب المستلم للإشعار غير موجود'], 422);
        }

        $recentDup = Notification::where('title', $validated['title'])
            ->where('body', $validated['body'])
            ->where('created_at', '>=', now('Africa/Tripoli')->subSeconds(15));
        foreach ($recipient as $col => $val) {
            $recentDup->where($col, $val);
        }
        if (empty($validated['recipient_id'])) {
            $recentDup->whereNull('recipient_id');
        }
        if ($existingDup = $recentDup->first()) {
            return response()->json([
                'status' => 'success',
                'message' => 'الإشعار مسجل مسبقاً (تم تفادي التكرار)',
                'data' => $existingDup,
            ], 200);
        }
        $notification = Notification::create($recipient + [
            'id' => $id,
            'type' => $validated['type'] ?? 'system',
            'title' => $validated['title'],
            'body' => $validated['body'],
            'link' => $validated['link'] ?? null,
            'dedupe_key' => $validated['dedupe_key'] ?? null,
            'is_read' => false,
            'created_at' => now('Africa/Tripoli'),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'تم إنشاء وحفظ الإشعار بنجاح',
            'data' => $notification,
        ], 201);
    }

    /**
     * Mark single or all notifications as read
     */
    public function markRead(Request $request)
    {
        // Only a signed-in account marks notifications as read: a visitor would otherwise mark the public
        // notifications as read for everyone, since they carry one shared read flag
        if (Actor::role() === null) {
            return response()->json(['status' => 'error', 'message' => 'يرجى تسجيل الدخول أولاً'], 401);
        }
        $all = $request->boolean('all');
        $id = $request->input('id');
        [$role, $userId] = $this->recipient();

        if ($all) {
            $query = Notification::where('is_read', false);
            $this->forRecipient($query, $role, $userId);
            $query->update(['is_read' => true]);

            return response()->json([
                'status' => 'success',
                'message' => 'تم تحديد جميع الإشعارات كمقروءة بنجاح',
            ]);
        }

        if ($id) {
            $query = Notification::where('id', $id);
            $this->forRecipient($query, $role, $userId);
            $query->update(['is_read' => true]);
            return response()->json([
                'status' => 'success',
                'message' => 'تم تحديد الإشعار كمقروء',
            ]);
        }

        return response()->json([
            'status' => 'error',
            'message' => 'مطلوب معرف الإشعار أو خيار تحديد الكل',
        ], 400);
    }

    // The signed-in account's role and id (visitors see role-wide broadcasts only)
    private function recipient(): array
    {
        return [Actor::role() ?? 'guest', Actor::id()];
    }

    // Personal notifications must match both the id and the role (a driver's record also carries its company's
    // contract number); role-wide broadcasts have no recipient id. A transport company's notifications use "company".
    private function forRecipient($query, string $role, ?string $userId): void
    {
        $roles = $role === 'transport' ? ['transport', 'company'] : [$role];
        $normRole = $role === 'transport' ? 'company' : $role;
        $accountCol = Notification::ACCOUNT_COLUMNS[$normRole][0] ?? null;
        $isSqlite = \Illuminate\Support\Facades\DB::getDriverName() === 'sqlite';
        // An admin with chosen sections reads only the notices that open one of them (they name tourists and bookings)
        $own = $role === 'admin' ? \App\Support\AdminSections::own(Actor::user()) : null;
        if ($own !== null) {
            $query->where(function ($q) use ($own) {
                $q->whereNull('link')->orWhere('link', 'not like', '%tab=%');
                foreach ($own as $section) {
                    $q->orWhere('link', 'like', "%tab={$section}")->orWhere('link', 'like', "%tab={$section}&%");
                }
            });
        }
        $query->where(function ($q) use ($roles, $userId, $accountCol, $isSqlite) {
            if ($userId) {
                $q->where(function ($own) use ($roles, $userId, $accountCol, $isSqlite) {
                    $own->whereIn('recipient_role', $roles);
                    if ($isSqlite && $accountCol) {
                        $own->where($accountCol, $userId);
                    } else {
                        $own->where('recipient_id', $userId);
                    }
                });
            }
            $q->orWhere(function ($all) use ($roles, $isSqlite) {
                if ($isSqlite) {
                    $all->whereNull('tourist_id')->whereNull('guide_license_number')
                        ->whereNull('driver_license_number')->whereNull('company_contract_number')->whereNull('organizer_id');
                } else {
                    $all->whereNull('recipient_id');
                }
                $all->where(fn ($r) => $r->where('recipient_role', 'all')->orWhereIn('recipient_role', $roles));
            });
        });
    }
}
