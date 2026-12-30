<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Http\Controllers\Controller;
use App\Support\Actor;
use App\Support\Base64Image;
use App\Support\PhotoSlots;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Promotions and events from organisers, and their tickets.
 *
 *  - An organiser sends a request through an open form (no account). It waits for the admin.
 *  - The admin approves it with the discount the organiser offered (the platform's return; none when entry is free
 *    and no tickets are sold), or rejects it with a reason. The admin may also add an event, published at once.
 *    An approved event gets a private check-in link for the venue's staff.
 *  - A published event shows to tourists until its end date. If it sells tickets, a tourist books them for one
 *    visit date and pays in cash at the entrance; the venue (check-in link) or the admin confirms entry by the code.
 *  - Nothing is deleted: events are suspended, ticket orders are cancelled.
 */
class EventController extends Controller
{
    use JsonApiResponses;

    public const PENDING = 'بانتظار المراجعة';
    public const PUBLISHED = 'منشور';
    public const REJECTED = 'مرفوض';
    public const SUSPENDED = 'موقوف';
    public const CONFIRMED = 'مؤكدة';
    public const CANCELLED = 'ملغاة من السائح';

    public const TYPES = ['معرض', 'مهرجان', 'حفل', 'عرض أزياء', 'متحف', 'حديقة', 'فعالية ثقافية', 'فعالية رياضية', 'أخرى'];
    private const ORGANIZER_TYPES = ['جهة حكومية', 'شركة خاصة', 'جمعية أهلية', 'فرد'];
    private const WEEK_DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
    private const MAX_PER_ORDER = 10;
    private const MIN_DISCOUNT = 5;
    // A Google Maps link: google.<tld>/maps, maps.google.<tld>, maps.app.goo.gl or goo.gl/maps
    public const MAPS_URL = '/^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i';

    // Fields a visitor never sees (organiser contact details for the admin, the venue's check-in code)
    private const PRIVATE_FIELDS = ['organizer_id', 'contact_person', 'contact_email', 'license_number', 'proposed_discount', 'admin_notes',
        'rejection_reason', 'checkin_code', 'reviewed_at', 'organizer_status'];

    /* ===================== Public ===================== */

    /** Published events that have not ended yet (the admin, with ?all=1, gets every request with its contact details). */
    public function index(Request $request): JsonResponse
    {
        $today = $this->today();
        $admin = Actor::adminOf('events') && $request->boolean('all');
        $query = $this->events()->orderBy('e.start_date');
        if (!$admin) {
            $query->where('e.status', self::PUBLISHED)->where('e.end_date', '>=', $today);
            $this->visibleOrganizer($query);
        }
        $events = $query->get();
        $types = DB::table('event_ticket_types')->whereIn('event_id', $events->pluck('event_id'))->orderBy('price')->get()->groupBy('event_id');
        $sold = $admin
            ? DB::table('event_ticket_orders as o')->join('event_ticket_order_items as i', 'i.order_id', '=', 'o.order_id')
                ->where('o.order_status', self::CONFIRMED)->groupBy('o.event_id')
                ->get(['o.event_id', DB::raw('SUM(i.quantity) as tickets'), DB::raw('COUNT(DISTINCT o.order_id) as orders'),
                    DB::raw('SUM(CASE WHEN o.checked_in_at IS NULL THEN 0 ELSE i.quantity END) as entered')])->keyBy('event_id')
            : collect();

        return $this->listResponse($events->map(function ($e) use ($types, $admin, $sold, $today) {
            $row = $this->eventRow($e, $types->get($e->event_id, collect()), $admin, $today);
            if ($admin) {
                $s = $sold->get($e->event_id);
                $row['tickets_sold'] = (int) ($s->tickets ?? 0);
                $row['orders_count'] = (int) ($s->orders ?? 0);
                $row['tickets_entered'] = (int) ($s->entered ?? 0);
            }
            return $row;
        })->values());
    }

    public function show(string $eventId): JsonResponse
    {
        $event = $this->events()->where('e.event_id', $eventId)->first();
        $admin = Actor::adminOf('events');
        if (!$event || (!$admin && ($event->status !== self::PUBLISHED || substr((string) $event->end_date, 0, 10) < $this->today()
            || in_array($event->organizer_status, \App\Models\EventOrganizer::HIDDEN, true)))) {
            return $this->error('العرض غير متاح', 404);
        }
        $types = DB::table('event_ticket_types')->where('event_id', $eventId)->orderBy('price')->get();
        return response()->json(['success' => true, 'data' => $this->eventRow($event, $types, $admin, $this->today())]);
    }

    /** Tickets left of each type for one visit date. */
    public function availability(Request $request, string $eventId): JsonResponse
    {
        $event = DB::table('events')->where('event_id', $eventId)->where('status', self::PUBLISHED)->first();
        if (!$event || !$event->sells_tickets || $this->organizerHidden($event)) {
            return $this->error('لا تُباع تذاكر لهذا العرض', 404);
        }
        $date = (string) $request->query('date', '');
        if ($reason = $this->visitDateProblem($event, $date)) {
            return $this->error($reason, 422);
        }
        return response()->json(['success' => true, 'data' => [
            'date' => $date,
            'types' => $this->remaining($eventId, $date)->values(),
        ]]);
    }

    /** The open request form: anyone may propose a promotion or an event; it waits for the admin. */
    public function submitRequest(Request $request): JsonResponse
    {
        return $this->storeEvent($request, false);
    }

    /** The admin adds an event with the same form; it is published at once. */
    public function create(Request $request): JsonResponse
    {
        return $this->storeEvent($request, true);
    }

    /**
     * An advertiser sends a promotional ad from their dashboard. The "الجهة المنظِّمة" part is not in their form:
     * it is taken from their account. The ad waits for the admin's review like the open form.
     */
    public function advertiserCreate(Request $request): JsonResponse
    {
        $org = Actor::user();
        if ($org->account_status === \App\Models\EventOrganizer::RESTRICTED) {
            return $this->error('حسابك مقيّد من إدارة المنصة، فلا يمكنك إرسال إعلانات جديدة الآن. تواصل مع الدعم الفني لرفع التقييد.', 403);
        }
        $request->merge([
            'organizer_name' => $org->organizer_name,
            'organizer_type' => $org->organizer_type,
            'contact_person' => $org->contact_person,
            'contact_phone' => $org->contact_phone,
            'contact_email' => $org->contact_email ?: $org->email,
            'license_number' => $org->license_number,
            'website_check' => '',
        ]);
        return $this->storeEvent($request, false, (int) $org->organizer_id);
    }

    /** The advertiser's own ads, newest first, with their review status (and the reason when refused). */
    public function myEvents(): JsonResponse
    {
        $orgId = (int) Actor::user()->organizer_id;
        $today = $this->today();
        $events = $this->events()->where('e.organizer_id', $orgId)->orderByDesc('e.created_at')->get();
        $types = DB::table('event_ticket_types')->whereIn('event_id', $events->pluck('event_id'))->orderBy('price')->get()->groupBy('event_id');
        return $this->listResponse($events->map(function ($e) use ($types, $today) {
            $row = $this->eventRow($e, $types->get($e->event_id, collect()), false, $today);
            // The owner sees their own review details (not the private check-in key)
            $row['status'] = $e->status;
            $row['rejection_reason'] = $e->rejection_reason;
            $row['created_at'] = $e->created_at;
            $row['proposed_discount'] = (int) $e->proposed_discount;
            return $row;
        })->values(), ['account_status' => Actor::user()->account_status ?: \App\Models\EventOrganizer::ACTIVE]);
    }

    private function storeEvent(Request $request, bool $byAdmin, ?int $ownOrganizerId = null): JsonResponse
    {
        // A hidden field real visitors leave empty
        if (!$byAdmin && trim((string) $request->input('website_check')) !== '') {
            return $this->error('تعذّر إرسال الطلب', 422);
        }
        $time = fn (string $other) => ['nullable', 'string', 'regex:/^([01]\d|2[0-3]):[0-5]\d$/', "required_with:{$other}"];
        $letters = 'regex:/\p{L}{2,}/u';
        // An image as a data URL (at most about 8 MB) or one of the site's own files; never a link to another site
        $image = 'string|max:11000000|starts_with:data:image/,/uploads/,/assets/';
        $data = $this->validateArabic($request, [
            'title' => ['required', 'string', 'min:3', 'max:200', $letters],
            'event_type' => 'required|string|in:' . implode(',', self::TYPES),
            'description' => 'required|string|min:20|max:3000',
            'city' => ['required', 'string', 'max:100', $letters],
            'venue_name' => ['required', 'string', 'min:2', 'max:200', $letters],
            'google_maps_url' => ['nullable', 'string', 'max:500', 'regex:' . self::MAPS_URL],
            'start_date' => 'required|date_format:Y-m-d|after_or_equal:' . $this->today(),
            'end_date' => 'required|date_format:Y-m-d|after_or_equal:start_date',
            'opening_time' => $time('closing_time'),
            'closing_time' => $time('opening_time'),
            'closed_day' => 'nullable|string|in:' . implode(',', self::WEEK_DAYS),
            'cover_image' => "required|{$image}",
            'image_2' => "nullable|{$image}",
            'image_3' => "nullable|{$image}",
            'image_4' => "nullable|{$image}",
            'organizer_name' => ['required', 'string', 'min:2', 'max:200', $letters],
            'organizer_type' => 'required|string|in:' . implode(',', self::ORGANIZER_TYPES),
            'contact_person' => ['required', 'string', 'min:3', 'max:150', 'regex:/^[\p{L}\s.\-]+$/u'],
            'contact_phone' => ['required', 'string', 'regex:/^(09\d{8}|0[1-8]\d{7,8})$/'],
            'contact_email' => 'nullable|email:rfc|max:150',
            'license_number' => ['nullable', 'string', 'max:100', 'regex:/^[\p{L}\p{N}\s\/\-]+$/u'],
            'proposed_discount' => 'nullable|integer|between:0,100',
            'sells_tickets' => 'required|boolean',
            'ticket_types' => 'required_if:sells_tickets,true|array|max:5',
            'ticket_types.*.name' => ['required', 'string', 'min:2', 'max:100', 'distinct:ignore_case', $letters],
            'ticket_types.*.price' => ['required', 'numeric', 'between:0,10000', 'regex:/^\d+(\.\d{1,2})?$/'],
            'ticket_types.*.capacity_per_day' => 'required|integer|between:1,100000',
        ], [
            'title' => 'اسم العرض أو الفعالية', 'event_type' => 'نوع الفعالية', 'description' => 'الوصف', 'city' => 'المدينة',
            'venue_name' => 'مكان الإقامة (القاعة أو الموقع)', 'google_maps_url' => 'رابط الخريطة',
            'start_date' => 'تاريخ البداية', 'end_date' => 'تاريخ النهاية', 'opening_time' => 'وقت البدء', 'closing_time' => 'وقت الانتهاء',
            'closed_day' => 'يوم الإغلاق', 'cover_image' => 'صورة الغلاف', 'organizer_name' => 'اسم الجهة المنظمة',
            'organizer_type' => 'نوع الجهة', 'contact_person' => 'اسم المسؤول', 'contact_phone' => 'رقم الهاتف',
            'contact_email' => 'البريد الإلكتروني', 'license_number' => 'رقم الترخيص', 'proposed_discount' => 'نسبة الخصم لرواد دلّني',
            'ticket_types' => 'أنواع التذاكر', 'ticket_types.*.name' => 'اسم نوع التذكرة', 'ticket_types.*.price' => 'سعر التذكرة',
            'ticket_types.*.capacity_per_day' => 'عدد التذاكر في اليوم',
        ], [
            'contact_phone.regex' => 'رقم الهاتف غير صحيح. مثال: 0912345678 أو 0213330044',
            'opening_time.regex' => 'وقت البدء بصيغة 10:00',
            'closing_time.regex' => 'وقت الانتهاء بصيغة 22:00',
            'proposed_discount.between' => 'الخصم لرواد دلّني بين ' . self::MIN_DISCOUNT . '% و100%؛ هو مقابل عرض فعاليتكم في المنصة',
            'start_date.after_or_equal' => 'تاريخ البداية لا يكون في الماضي',
            'end_date.after_or_equal' => 'تاريخ نهاية الفعالية لا يكون قبل تاريخ بدايتها',
            'title.regex' => 'اكتب اسماً واضحاً للفعالية بالحروف',
            'venue_name.regex' => 'اكتب اسم المكان بالحروف',
            'organizer_name.regex' => 'اكتب اسم الجهة بالحروف',
            'city.regex' => 'اختر المدينة',
            'contact_person.regex' => 'اسم المسؤول حروف فقط',
            'license_number.regex' => 'رقم الترخيص حروف وأرقام فقط',
            'google_maps_url.regex' => 'رابط الموقع يجب أن يكون رابطاً من خرائط Google',
            'opening_time.required_with' => 'اكتب وقت البدء مع وقت الانتهاء',
            'closing_time.required_with' => 'اكتب وقت الانتهاء مع وقت البدء',
            'ticket_types.*.name.distinct' => 'اسم كل نوع تذكرة يجب أن يختلف عن الآخر',
            'ticket_types.*.name.regex' => 'اكتب اسم نوع التذكرة بالحروف، مثل: بالغ',
            'ticket_types.*.price.regex' => 'سعر التذكرة رقم بخانتين عشريتين على الأكثر',
            'starts_with' => 'أرفق صورة من جهازك (JPG أو PNG أو WEBP)',
            'cover_image.max' => 'حجم الصورة كبير؛ اختر صورة أصغر من 8 ميغابايت',
        ]);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        if ($request->boolean('sells_tickets') && empty($data['ticket_types'])) {
            return $this->error('أضف نوع تذكرة واحداً على الأقل مع سعره وعدده في اليوم', 422);
        }
        // The discount is taken off each ticket: an organiser's request with tickets gives at least MIN_DISCOUNT
        // (the platform's only return); the admin may publish an event with no discount (0%).
        // An event with free entry (no tickets) has none.
        $discount = $request->boolean('sells_tickets') ? (int) ($data['proposed_discount'] ?? 0) : 0;
        if ($request->boolean('sells_tickets') && !$byAdmin && $discount < self::MIN_DISCOUNT) {
            return $this->error('الخصم لرواد دلّني بين ' . self::MIN_DISCOUNT . '% و100%؛ هو مقابل عرض فعاليتكم في المنصة', 422);
        }
        $days = (strtotime($data['end_date']) - strtotime($data['start_date'])) / 86400;
        if ($days > 366) {
            return $this->error('مدة العرض لا تتجاوز سنة واحدة؛ يمكن تقديم طلب جديد بعدها', 422);
        }

        $known = $ownOrganizerId ? null : DB::table('event_organizers')->where('organizer_name', trim($data['organizer_name']))
            ->where('contact_phone', $data['contact_phone'])->first(['organizer_id', 'password']);
        // The open form speaks for nobody who has an account: a registered organiser sends its ads after signing in
        if (!$byAdmin && $known?->password) {
            return $this->error('هذه الجهة لها حساب معلن في دلّني. سجّل الدخول بحسابها وأرسل الإعلان من لوحة التحكم.', 409);
        }

        $id = 'EV-' . now('Africa/Tripoli')->format('ymdHis') . '-' . random_int(1000, 9999);
        $images = [];
        foreach (['cover_image', 'image_2', 'image_3', 'image_4'] as $i => $field) {
            if (!empty($data[$field])) {
                $images[$i + 1] = Base64Image::store($data[$field], "event-{$id}-" . ($i + 1), 'events');
            }
        }

        DB::transaction(function () use ($data, $id, $images, $request, $byAdmin, $discount, $ownOrganizerId, $known) {
            // The organiser is its own row: a second request from the same organiser (same name and phone) reuses it.
            // An advertiser's ad always belongs to their own account row, whose data is not rewritten here.
            $organizer = $ownOrganizerId ?? $known?->organizer_id;
            $contact = [
                'organizer_type' => $data['organizer_type'],
                'contact_person' => trim($data['contact_person']),
                'contact_email' => $data['contact_email'] ?? null,
                'license_number' => $data['license_number'] ?? null,
            ];
            if ($ownOrganizerId) {
                // nothing to update: the advertiser edits their data in their account
            } elseif ($organizer) {
                // Known without an account: only the admin changes its data; the open form fills in what is still empty
                $stored = (array) DB::table('event_organizers')->where('organizer_id', $organizer)->first();
                $contact = $byAdmin
                    ? ($known->password ? [] : array_filter($contact, fn ($v) => $v !== null))
                    : array_filter($contact, fn ($v, $k) => $v !== null && trim((string) ($stored[$k] ?? '')) === '', ARRAY_FILTER_USE_BOTH);
                if ($contact) {
                    DB::table('event_organizers')->where('organizer_id', $organizer)->update($contact);
                }
            } else {
                $organizer = DB::table('event_organizers')->insertGetId($contact + [
                    'organizer_name' => trim($data['organizer_name']),
                    'contact_phone' => $data['contact_phone'],
                    'created_at' => now('Africa/Tripoli'),
                ], 'organizer_id');
            }
            DB::table('events')->insert(array_merge([
                'event_id' => $id,
                'title' => trim($data['title']),
                'event_type' => $data['event_type'],
                'description' => trim($data['description']),
                'city' => trim($data['city']),
                'venue_name' => trim($data['venue_name']),
                'google_maps_url' => $data['google_maps_url'] ?? null,
                'start_date' => $data['start_date'],
                'end_date' => $data['end_date'],
                'opening_time' => $data['opening_time'] ?? null,
                'closing_time' => $data['closing_time'] ?? null,
                'closed_day' => $data['closed_day'] ?? null,
                'organizer_id' => $organizer,
                'proposed_discount' => $discount,
                'sells_tickets' => $request->boolean('sells_tickets'),
                'status' => self::PENDING,
                'show_on_home' => true,
                'created_at' => now('Africa/Tripoli'),
            ], $byAdmin ? [
                // Added by the admin: published at once
                'status' => self::PUBLISHED,
                'discount_percentage' => $discount,
                'reviewed_at' => now('Africa/Tripoli'),
                'checkin_code' => Str::upper(Str::random(12)),
            ] : []));
            PhotoSlots::replace('event', $id, $images);
            if ($request->boolean('sells_tickets')) {
                foreach ($data['ticket_types'] as $t) {
                    DB::table('event_ticket_types')->insert([
                        'event_id' => $id,
                        'name' => trim($t['name']),
                        'price' => round((float) $t['price'], 2),
                        'capacity_per_day' => (int) $t['capacity_per_day'],
                    ]);
                }
            }
            if ($byAdmin) {
                return;
            }
            $this->notify("event-request-{$id}", 'admin', null, 'system',
                $ownOrganizerId ? 'إعلان جديد من شريك إعلاني' : 'طلب عرض جديد',
                Str::limit("{$data['organizer_name']}: {$data['title']} ({$data['event_type']}) في {$data['city']}.", 120),
                '/dashboard/admin?tab=events&event=' . rawurlencode($id));
        });

        if ($byAdmin) {
            $types = DB::table('event_ticket_types')->where('event_id', $id)->orderBy('price')->get();
            return response()->json(['success' => true, 'message' => 'أُضيف العرض ونُشر للسياح. أرسل رابط تأكيد الدخول للجهة المنظمة.',
                'data' => $this->eventRow($this->events()->where('e.event_id', $id)->first(), $types, true, $this->today())], 201);
        }
        return response()->json(['success' => true, 'message' => 'ستراجعه إدارة دلّني وتتواصل معكم على رقم الهاتف المسجّل خلال أيام العمل.',
            'data' => ['event_id' => $id]], 201);
    }

    /* ===================== Admin ===================== */

    public function review(Request $request, string $eventId): JsonResponse
    {
        $event = DB::table('events')->where('event_id', $eventId)->first();
        if (!$event) {
            return $this->error('الطلب غير موجود', 404);
        }
        $data = $this->validateArabic($request, [
            'action' => 'required|in:approve,reject,suspend,resume,update',
            'show_on_home' => 'nullable|boolean',
            'rejection_reason' => 'required_if:action,reject|nullable|string|min:5|max:500',
            'admin_notes' => 'nullable|string|max:500',
        ], ['rejection_reason' => 'سبب الرفض', 'admin_notes' => 'ملاحظات الإدارة'],
            ['rejection_reason.required_if' => 'اكتب سبب الرفض حتى تبلغه للجهة']);
        if ($data instanceof JsonResponse) {
            return $data;
        }

        $values = array_filter([
            'admin_notes' => $data['admin_notes'] ?? null,
        ], fn ($v) => $v !== null);
        if ($request->has('show_on_home')) {
            $values['show_on_home'] = $request->boolean('show_on_home');
        }
        switch ($data['action']) {
            case 'approve':
                if ($event->status === self::PUBLISHED) {
                    return $this->error('العرض منشور مسبقاً', 409);
                }
                if (substr((string) $event->end_date, 0, 10) < $this->today()) {
                    return $this->error('انتهت فترة هذا العرض ولا يمكن نشره', 409);
                }
                $values += [
                    'status' => self::PUBLISHED,
                    // The discount is the one the organiser offered; the admin does not change it
                    'discount_percentage' => (int) $event->proposed_discount,
                    'rejection_reason' => null,
                    'reviewed_at' => now('Africa/Tripoli'),
                    'checkin_code' => $event->checkin_code ?: Str::upper(Str::random(12)),
                ];
                $message = 'نُشر العرض للسياح. أرسل رابط تأكيد الدخول للجهة المنظمة.';
                break;
            case 'reject':
                if ($event->status === self::PUBLISHED) {
                    return $this->error('لا يمكن رفض عرض منشور؛ أوقفه بدلاً من ذلك', 409);
                }
                $values += ['status' => self::REJECTED, 'rejection_reason' => trim($data['rejection_reason']), 'reviewed_at' => now('Africa/Tripoli')];
                $message = 'رُفض الطلب. أبلغ الجهة بالسبب على رقم هاتفها.';
                break;
            case 'suspend':
                if ($event->status !== self::PUBLISHED) {
                    return $this->error('يمكن إيقاف العروض المنشورة فقط', 409);
                }
                $values += ['status' => self::SUSPENDED];
                $message = 'أُوقف العرض وأُخفي عن السياح. التذاكر المحجوزة تبقى صالحة.';
                break;
            case 'resume':
                if ($event->status !== self::SUSPENDED) {
                    return $this->error('العرض غير موقوف', 409);
                }
                $values += ['status' => self::PUBLISHED];
                $message = 'عاد العرض للظهور للسياح.';
                break;
            default:
                $message = 'حُفظت التعديلات.';
        }
        DB::table('events')->where('event_id', $eventId)->update($values);
        $this->notifyAdvertiser($event, $data['action'], $data['rejection_reason'] ?? null);
        if (in_array($data['action'], ['suspend', 'resume'], true) && ($told = $this->notifyTicketHolders($event, $data['action'] === 'suspend'))) {
            $message .= " أُرسل إشعار إلى {$told} من حاملي التذاكر.";
        }

        $types = DB::table('event_ticket_types')->where('event_id', $eventId)->orderBy('price')->get();
        return response()->json(['success' => true, 'message' => $message,
            'data' => $this->eventRow($this->events()->where('e.event_id', $eventId)->first(), $types, true, $this->today())]);
    }

    public function orders(string $eventId): JsonResponse
    {
        if (!DB::table('events')->where('event_id', $eventId)->exists()) {
            return $this->error('العرض غير موجود', 404);
        }
        $orders = DB::table('event_ticket_orders as o')->leftJoin('tourists as t', 'o.tourist_id', '=', 't.tourist_id')
            ->where('o.event_id', $eventId)->orderByDesc('o.created_at')
            ->get(['o.*', 't.full_name as tourist_name', 't.phone_number as tourist_phone']);
        return $this->listResponse($this->withItems($orders));
    }

    /* ===================== Tourist tickets ===================== */

    public function book(Request $request, string $eventId): JsonResponse
    {
        $data = $this->validateArabic($request, [
            'tourist_id' => 'required|string|max:50',
            'visit_date' => 'required|date_format:Y-m-d',
            'items' => 'required|array|min:1|max:5',
            'items.*.ticket_type_id' => 'required|integer',
            'items.*.quantity' => 'required|integer|between:0,' . self::MAX_PER_ORDER,
        ], ['visit_date' => 'تاريخ الزيارة', 'items' => 'التذاكر', 'items.*.quantity' => 'عدد التذاكر']);
        if ($data instanceof JsonResponse) {
            return $data;
        }
        $tourist = DB::table('tourists')->where('tourist_id', $data['tourist_id'])->first();
        if (!$tourist) {
            return $this->error('حجز التذاكر متاح للسياح المسجلين. يرجى تسجيل الدخول بحساب سائح.', 401);
        }
        if ($tourist->account_status === 'مقيّد') {
            return $this->error('حسابك مقيّد من قبل إدارة المنصة ولا يمكنه إجراء حجوزات جديدة.', 403);
        }
        $event = DB::table('events')->where('event_id', $eventId)->first();
        if (!$event || $event->status !== self::PUBLISHED || !$event->sells_tickets || $this->organizerHidden($event)) {
            return $this->error('حجز التذاكر غير متاح لهذا العرض', 404);
        }
        $date = $data['visit_date'];
        if ($reason = $this->visitDateProblem($event, $date)) {
            return $this->error($reason, 422);
        }
        // One line per ticket type; empty lines are ignored
        $wanted = [];
        foreach ($data['items'] as $item) {
            if ((int) $item['quantity'] > 0) {
                $wanted[(int) $item['ticket_type_id']] = ($wanted[(int) $item['ticket_type_id']] ?? 0) + (int) $item['quantity'];
            }
        }
        $count = array_sum($wanted);
        if ($count < 1) {
            return $this->error('اختر تذكرة واحدة على الأقل', 422);
        }
        if ($count > self::MAX_PER_ORDER) {
            return $this->error('الحد الأقصى ' . self::MAX_PER_ORDER . ' تذاكر في الطلب الواحد', 422);
        }
        $types = DB::table('event_ticket_types')->where('event_id', $eventId)->get()->keyBy('ticket_type_id');
        foreach (array_keys($wanted) as $typeId) {
            if (!$types->has($typeId)) {
                return $this->error('نوع التذكرة غير موجود في هذا العرض', 422);
            }
        }

        $id = 'EVT-' . now('Africa/Tripoli')->format('ymdHis') . '-' . random_int(1000, 9999);
        $result = DB::transaction(function () use ($event, $eventId, $date, $wanted, $types, $tourist, $id, $count) {
            // Lock the event so two orders can't take the last tickets of the same day
            DB::table('events')->where('event_id', $eventId)->lockForUpdate()->first();
            $left = $this->remaining($eventId, $date)->keyBy('ticket_type_id');
            foreach ($wanted as $typeId => $qty) {
                $free = (int) ($left[$typeId]['remaining'] ?? 0);
                if ($free < $qty) {
                    $name = $types[$typeId]->name;
                    return $this->error($free > 0 ? "بقي {$free} فقط من تذاكر «{$name}» في هذا اليوم" : "نفدت تذاكر «{$name}» في هذا اليوم", 422);
                }
            }
            $before = 0;
            foreach ($wanted as $typeId => $qty) {
                $before += (float) $types[$typeId]->price * $qty;
            }
            $discount = (int) $event->discount_percentage;
            $total = round($before * (1 - $discount / 100), 2);
            DB::table('event_ticket_orders')->insert([
                'order_id' => $id,
                'event_id' => $eventId,
                'tourist_id' => $tourist->tourist_id,
                'visit_date' => $date,
                'discount_percentage' => $discount,
                'total_price' => $total,
                'payment_status' => 'unpaid',
                'order_status' => self::CONFIRMED,
                'created_at' => now('Africa/Tripoli'),
            ]);
            foreach ($wanted as $typeId => $qty) {
                DB::table('event_ticket_order_items')->insert([
                    'order_id' => $id, 'ticket_type_id' => $typeId, 'quantity' => $qty, 'unit_price' => $types[$typeId]->price,
                ]);
            }
            $this->notify("event-ticket-{$id}", 'tourist', $tourist->tourist_id, 'booking',
                'تم حجز تذكرتك',
                "{$event->title} يوم {$date} · {$count} " . ($count == 1 ? 'تذكرة' : 'تذاكر') . ". الدفع {$total} د.ل عند الدخول.",
                '/dashboard/tourist?tab=event_tickets');
            $this->notify("admin-event-ticket-{$id}", 'admin', null, 'booking',
                'حجز تذاكر فعالية',
                "{$tourist->full_name} حجز {$count} " . ($count == 1 ? 'تذكرة' : 'تذاكر') . " في {$event->title} يوم {$date} ({$total} د.ل).",
                '/dashboard/admin?tab=events');
            return null;
        });
        if ($result instanceof JsonResponse) {
            return $result;
        }

        return response()->json(['success' => true, 'message' => 'تم حجز التذاكر. اعرض رمز التذكرة عند الدخول وادفع نقداً.',
            'data' => $this->orderRow($id)], 201);
    }

    public function myTickets(Request $request): JsonResponse
    {
        $orders = DB::table('event_ticket_orders')->where('tourist_id', $request->input('tourist_id'))->orderByDesc('created_at')->get();
        return $this->listResponse($this->withItems($orders));
    }

    public function cancel(Request $request, string $orderId): JsonResponse
    {
        $order = DB::table('event_ticket_orders')->where('order_id', $orderId)->first();
        if (!$order || $order->tourist_id !== $request->input('tourist_id')) {
            return $this->error('التذكرة غير موجودة', 404);
        }
        if ($order->order_status !== self::CONFIRMED) {
            return $this->error('هذه التذكرة ملغاة مسبقاً', 409);
        }
        if ($order->checked_in_at || $order->payment_status === 'paid') {
            return $this->error('استُخدمت هذه التذكرة ولا يمكن إلغاؤها', 409);
        }
        if (substr((string) $order->visit_date, 0, 10) < $this->today()) {
            return $this->error('مضى تاريخ هذه التذكرة', 409);
        }
        DB::table('event_ticket_orders')->where('order_id', $orderId)->update(['order_status' => self::CANCELLED]);
        $title = DB::table('events')->where('event_id', $order->event_id)->value('title');
        $this->notify("admin-event-ticket-cancel-{$orderId}", 'admin', null, 'booking',
            'إلغاء تذاكر فعالية',
            "ألغى سائح حجزه في {$title} يوم " . substr((string) $order->visit_date, 0, 10) . '.',
            '/dashboard/admin?tab=events');
        return response()->json(['success' => true, 'message' => 'أُلغيت التذكرة.', 'data' => $this->orderRow($orderId)]);
    }

    /* ===================== Entry at the venue ===================== */

    /** The event summary behind a check-in link (the venue's staff page). */
    public function checkinEvent(string $key): JsonResponse
    {
        $event = DB::table('events')->where('checkin_code', $key)->first();
        if (!$event) {
            return $this->error('رابط تأكيد الدخول غير صحيح', 404);
        }
        $today = $this->today();
        $lines = DB::table('event_ticket_orders as o')->join('event_ticket_order_items as i', 'i.order_id', '=', 'o.order_id')
            ->where('o.event_id', $event->event_id)->where('o.visit_date', $today)->where('o.order_status', self::CONFIRMED)
            ->get(['i.quantity', 'o.checked_in_at']);
        return response()->json(['success' => true, 'data' => [
            'event_id' => $event->event_id, 'title' => $event->title, 'venue_name' => $event->venue_name, 'city' => $event->city,
            'cover_image' => PhotoSlots::load('event', [$event->event_id])[$event->event_id][1] ?? '', 'today' => $today,
            'tickets_today' => (int) $lines->sum('quantity'),
            'entered_today' => (int) $lines->whereNotNull('checked_in_at')->sum('quantity'),
        ]]);
    }

    /** Looks a ticket code up: the admin, or the staff of that ticket's event (their check-in key). */
    public function findTicket(Request $request, string $code): JsonResponse
    {
        $order = $this->orderRow(trim($code));
        if (!$order || !$this->mayCheckIn($request, $order['event_id'])) {
            return $this->error('رمز التذكرة غير موجود', 404);
        }
        return response()->json(['success' => true, 'data' => $order]);
    }

    public function checkIn(Request $request, string $code): JsonResponse
    {
        $order = $this->orderRow(trim($code));
        if (!$order || !$this->mayCheckIn($request, $order['event_id'])) {
            return $this->error('رمز التذكرة غير موجود', 404);
        }
        if ($order['order_status'] !== self::CONFIRMED) {
            return $this->error('هذه التذكرة ملغاة', 409);
        }
        if ($order['checked_in_at']) {
            return $this->error('دخل صاحب هذه التذكرة مسبقاً (' . substr((string) $order['checked_in_at'], 0, 16) . ')', 409);
        }
        $visit = substr((string) $order['visit_date'], 0, 10);
        if ($visit !== $this->today()) {
            return $this->error("هذه التذكرة ليوم {$visit} وليست لليوم", 409);
        }
        // The condition is part of the update: of two scans at the same moment only one lets its holder in
        $entered = DB::table('event_ticket_orders')->where('order_id', $order['order_id'])
            ->where('order_status', self::CONFIRMED)->whereNull('checked_in_at')
            ->update(['payment_status' => 'paid', 'checked_in_at' => now('Africa/Tripoli')]);
        if (!$entered) {
            return $this->error('سُجّل دخول هذه التذكرة أو أُلغيت قبل لحظات. حدّث الصفحة وتحقق منها.', 409);
        }
        $this->notify("event-checkin-{$order['order_id']}", 'tourist', $order['tourist_id'], 'booking',
            'تم تأكيد دخولك',
            "استلمنا المبلغ وسجّلنا دخولك إلى {$order['event_title']}. وقتاً ممتعاً.",
            '/dashboard/tourist?tab=event_tickets');
        return response()->json(['success' => true, 'message' => 'تم تأكيد الدخول واستلام المبلغ.', 'data' => $this->orderRow($order['order_id'])]);
    }

    /* ===================== Helpers ===================== */

    // An event with its organiser (event_organizers) and its pictures (event_photos), under the keys the pages read
    private function events()
    {
        return DB::table('events as e')->join('event_organizers as org', 'e.organizer_id', '=', 'org.organizer_id')
            ->select('e.*', 'org.organizer_name', 'org.organizer_type', 'org.contact_person', 'org.contact_phone', 'org.contact_email',
                'org.license_number', 'org.account_status as organizer_status', ...PhotoSlots::columns('event', 'e.event_id'));
    }

    // Ads of a restricted or suspended advertiser are hidden from tourists (kept in the database and in the admin's list)
    private function visibleOrganizer($query): void
    {
        $query->where(fn ($q) => $q->whereNull('org.account_status')->orWhereNotIn('org.account_status', \App\Models\EventOrganizer::HIDDEN));
    }

    private function organizerHidden(object $event): bool
    {
        return in_array(DB::table('event_organizers')->where('organizer_id', $event->organizer_id)->value('account_status'),
            \App\Models\EventOrganizer::HIDDEN, true);
    }

    private function today(): string
    {
        return now('Africa/Tripoli')->toDateString();
    }

    private function mayCheckIn(Request $request, string $eventId): bool
    {
        if (Actor::adminOf('events', 'scanner')) {
            return true;
        }
        $key = trim((string) ($request->input('key') ?? $request->query('key', '')));
        return $key !== '' && DB::table('events')->where('event_id', $eventId)->where('checkin_code', $key)->exists();
    }

    // Why a tourist cannot visit on this date (null when the date is fine)
    private function visitDateProblem(object $event, string $date): ?string
    {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            return 'اختر تاريخ الزيارة';
        }
        $start = substr((string) $event->start_date, 0, 10);
        $end = substr((string) $event->end_date, 0, 10);
        if ($date < $this->today()) {
            return 'تاريخ الزيارة مضى';
        }
        if ($date < $start || $date > $end) {
            return "العرض متاح من {$start} إلى {$end}";
        }
        if ($event->closed_day) {
            $map = ['Sat' => 'السبت', 'Sun' => 'الأحد', 'Mon' => 'الاثنين', 'Tue' => 'الثلاثاء', 'Wed' => 'الأربعاء', 'Thu' => 'الخميس', 'Fri' => 'الجمعة'];
            if (($map[date('D', strtotime($date))] ?? '') === $event->closed_day) {
                return "المكان مغلق يوم {$event->closed_day}؛ اختر يوماً آخر";
            }
        }
        return null;
    }

    // Each ticket type of an event with how many are left on a date
    private function remaining(string $eventId, string $date)
    {
        $used = DB::table('event_ticket_order_items as i')->join('event_ticket_orders as o', 'i.order_id', '=', 'o.order_id')
            ->where('o.event_id', $eventId)->where('o.visit_date', $date)->where('o.order_status', self::CONFIRMED)
            ->groupBy('i.ticket_type_id')->get(['i.ticket_type_id', DB::raw('SUM(i.quantity) as qty')])->keyBy('ticket_type_id');
        return DB::table('event_ticket_types')->where('event_id', $eventId)->orderBy('price')->get()->map(fn ($t) => [
            'ticket_type_id' => (int) $t->ticket_type_id,
            'name' => $t->name,
            'price' => (float) $t->price,
            'capacity_per_day' => (int) $t->capacity_per_day,
            'remaining' => max(0, (int) $t->capacity_per_day - (int) ($used[$t->ticket_type_id]->qty ?? 0)),
        ]);
    }

    private function eventRow(object $e, $types, bool $admin, string $today): array
    {
        $row = $this->typed((array) $e);
        foreach (['start_date', 'end_date'] as $d) {
            $row[$d] = substr((string) $row[$d], 0, 10);
        }
        $row['sells_tickets'] = (bool) $e->sells_tickets;
        $row['show_on_home'] = (bool) $e->show_on_home;
        $row['ended'] = $row['end_date'] < $today;
        $row['ticket_types'] = collect($types)->map(fn ($t) => [
            'ticket_type_id' => (int) $t->ticket_type_id, 'name' => $t->name, 'price' => (float) $t->price,
            'capacity_per_day' => (int) $t->capacity_per_day,
        ])->values()->all();
        $row['min_price'] = $row['ticket_types'] ? min(array_column($row['ticket_types'], 'price')) : null;
        if (!$admin) {
            foreach (self::PRIVATE_FIELDS as $f) {
                unset($row[$f]);
            }
        }
        return $row;
    }

    private function orderRow(string $orderId): ?array
    {
        $o = DB::table('event_ticket_orders as o')->join('events as e', 'o.event_id', '=', 'e.event_id')
            ->leftJoin('tourists as t', 'o.tourist_id', '=', 't.tourist_id')
            ->where('o.order_id', $orderId)
            ->first(['o.*', 't.full_name as tourist_name', 't.phone_number as tourist_phone']);
        return $o ? $this->withItems(collect([$o]))->first() : null;
    }

    // Orders with their ticket lines (name, quantity, unit price) and the event's title and place
    private function withItems($orders)
    {
        $ids = $orders->pluck('order_id');
        $items = DB::table('event_ticket_order_items as i')->join('event_ticket_types as t', 'i.ticket_type_id', '=', 't.ticket_type_id')
            ->whereIn('i.order_id', $ids)->get(['i.order_id', 'i.quantity', 'i.unit_price', 't.name'])->groupBy('order_id');
        $events = DB::table('events as e')->whereIn('e.event_id', $orders->pluck('event_id')->unique())
            ->get(['e.event_id', 'e.title', 'e.venue_name', 'e.city', 'e.opening_time', 'e.closing_time', PhotoSlots::column('event', 'e.event_id')])->keyBy('event_id');
        return $orders->map(function ($o) use ($items, $events) {
            $row = $this->typed((array) $o);
            $e = $events->get($o->event_id);
            $row += ['event_title' => $e->title ?? '', 'venue_name' => $e->venue_name ?? '', 'city' => $e->city ?? '',
                'cover_image' => $e->cover_image ?? '', 'opening_time' => $e->opening_time ?? null, 'closing_time' => $e->closing_time ?? null];
            $row['visit_date'] = substr((string) $o->visit_date, 0, 10);
            $row['items'] = collect($items->get($o->order_id, []))->map(fn ($i) => [
                'name' => $i->name, 'quantity' => (int) $i->quantity, 'unit_price' => (float) $i->unit_price,
            ])->values()->all();
            // Counted from the order lines (not stored twice)
            $row['tickets_count'] = array_sum(array_column($row['items'], 'quantity'));
            $row['total_before_discount'] = round(array_sum(array_map(fn ($i) => $i['quantity'] * $i['unit_price'], $row['items'])), 2);
            return $row;
        })->values();
    }

    /** Tells the advertiser who sent the ad what the administration decided; the link opens that ad in their dashboard. */
    // Tourists with a ticket still ahead are told when the event is suspended or comes back. Returns how many were told.
    private function notifyTicketHolders(object $event, bool $suspended): int
    {
        $orders = DB::table('event_ticket_orders')->where('event_id', $event->event_id)->where('order_status', self::CONFIRMED)
            ->where('visit_date', '>=', $this->today())->distinct()->pluck('tourist_id');
        $title = Str::limit((string) $event->title, 60);
        foreach ($orders as $touristId) {
            $this->notify('event-' . ($suspended ? 'suspend' : 'resume') . "-{$event->event_id}-{$touristId}-" . now('Africa/Tripoli')->format('YmdHis'),
                'tourist', (string) $touristId, 'booking',
                $suspended ? 'أُوقفت فعالية حجزت تذكرتها' : 'عادت فعالية حجزت تذكرتها',
                $suspended ? "«{$title}» متوقفة مؤقتاً. تواصل مع دلّني قبل الذهاب، أو ألغِ تذكرتك من «تذاكري»." : "«{$title}» متاحة من جديد، وتذكرتك صالحة.",
                '/dashboard/tourist?tab=event_tickets');
        }
        return $orders->count();
    }

    private function notifyAdvertiser(object $event, string $action, ?string $reason): void
    {
        $organizer = DB::table('event_organizers')->where('organizer_id', $event->organizer_id)->whereNotNull('email')->value('organizer_id');
        if (!$organizer) {
            return; // an organiser without an account is told by phone
        }
        $title = Str::limit((string) $event->title, 60);
        [$head, $body] = match ($action) {
            'approve' => ['نُشر إعلانك للسياح', "«{$title}» يظهر الآن في المنصة والتطبيق."],
            'reject' => ['إعلانك يحتاج تعديلاً', Str::limit("«{$title}»: " . trim((string) $reason), 160)],
            'suspend' => ['أُوقف إعلانك مؤقتاً', "«{$title}» مخفي عن السياح الآن. تواصل مع الدعم للاستفسار."],
            'resume' => ['عاد إعلانك للظهور', "«{$title}» يظهر للسياح من جديد."],
            default => [null, null],
        };
        if ($head === null) {
            return;
        }
        $this->notify("advertiser-{$action}-{$event->event_id}-" . now('Africa/Tripoli')->format('YmdHis'), 'advertiser', (string) $organizer,
            'system', $head, $body, '/dashboard/advertiser?tab=offers&ad=' . rawurlencode((string) $event->event_id));
    }
}
