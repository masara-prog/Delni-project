<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tourist;
use App\Models\TourGuide;
use App\Models\TransportationCompany;
use App\Models\Driver;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use App\Http\Controllers\Api\Concerns\JsonApiResponses;
use App\Support\Base64Image;
use App\Support\Actor;
use App\Support\Passwords;
use App\Support\ListInput;

class AuthController extends Controller
{
    use JsonApiResponses;

    // Tourist field rules, the same as the platform (auth.signup.tsx) and the mobile app (widgets/common.dart)
    private const PHONE_RULE = '/^09\d{8}$/';
    private const PASSPORT_RULE = '/^[A-Za-z0-9]{6,10}$/';
    public const MIN_PASSWORD = 8;

    /**
     * Unified Login for all 5 roles: tourist, guide, transport, driver, admin
     */
    // When a token issued now stops working (config/sanctum.php "expiration", in minutes)
    private static function tokenExpiresAt(): \Illuminate\Support\Carbon
    {
        return now()->addMinutes((int) config('sanctum.expiration', 43200));
    }

    /**
     * GET /auth/me — the signed-in account (from its token only): role, id and basic profile.
     * Nobody can read another account here: there is no id parameter.
     */
    /**
     * POST /auth/delete-account {password} — the tourist deletes their own account. Refused while a booking or a private
     * trip is still to come; otherwise the personal data is wiped for good and the bookings stay, anonymous.
     */
    public function deleteAccount(Request $request)
    {
        $data = $this->validateArabic($request, ['password' => 'required|string'], ['password' => 'كلمة المرور']);
        if ($data instanceof \Illuminate\Http\JsonResponse) {
            return $data;
        }
        $tourist = Actor::user();
        if (!$tourist instanceof Tourist || !Passwords::matches($data['password'], $tourist->password)) {
            return $this->error('كلمة المرور غير صحيحة', 422);
        }
        if ($reason = \App\Support\DataRetention::deletionBlocker($tourist->tourist_id)) {
            return $this->error($reason, 409);
        }
        \App\Support\DataRetention::anonymiseTourist($tourist->tourist_id);
        $this->notify('tourist-deleted-' . $tourist->tourist_id, 'admin', null, 'system', 'حذف سائح حسابه',
            "حذف السائح صاحب الحساب ({$tourist->tourist_id}) حسابه بنفسه. حُذفت بياناته الشخصية وبقيت حجوزاته السابقة دون اسم.", '/dashboard/admin');
        return response()->json(['success' => true, 'message' => 'تم حذف حسابك وبياناتك الشخصية نهائياً. شكراً لاستخدامك منصة «دلّني».']);
    }

    public function me(Request $request)
    {
        $user = Actor::user();
        $token = $user?->currentAccessToken();
        $profile = $user->toArray();
        // documents and images can be large; the app loads them where it needs them
        unset($profile['digital_certificate_file']);
        return response()->json([
            'success' => true,
            'role' => Actor::role(),
            'id' => Actor::id() ?? (string) $user->getKey(),
            'user' => $profile,
            'token_expires_at' => $token?->expires_at?->toIso8601String(),
        ]);
    }

    /**
     * POST /auth/logout — ends this device's session on the server: the token is expired now, so it is
     * refused from then on. The token row is kept (records are not deleted), only its expiry is set.
     */
    public function logout(Request $request)
    {
        $token = Actor::user()?->currentAccessToken();
        if ($token && method_exists($token, 'forceFill')) {
            $token->forceFill(['expires_at' => now()])->save();
        }
        return response()->json(['success' => true, 'status' => 'success', 'message' => 'تم تسجيل الخروج بنجاح']);
    }

    public function login(Request $request)
    {
        $validated = $request->validate([
            'role' => 'required|string|in:tourist,guide,transport,driver,admin',
            'login' => 'required|email', // every account type signs in with its email only
            'password' => 'required|string',
        ]);

        $role = $validated['role'];
        $login = $validated['login'];
        $password = $validated['password'];

        $user = null;
        $token = null;

        // The platform's administration has no account-type button: its email signs in as admin whatever type is chosen
        if ($role !== 'admin' && User::where('email', $login)->exists()) {
            $role = 'admin';
        }

        switch ($role) {
            case 'tourist':
                $user = Tourist::where('email', $login)->first();

                if ($user && Passwords::matches($password, $user->password)) {
                    // Stamps the sign-in; an account deactivated for inactivity comes back (data retention policy)
                    \App\Support\DataRetention::touristSignedIn($user->tourist_id);
                    $user->refresh();
                    $token = $user->createToken('tourist-token', ['role:tourist'], self::tokenExpiresAt())->plainTextToken;
                    return response()->json([
                        'status' => 'success',
                        'role' => 'tourist',
                        'user' => $user,
                        'token' => $token,
                        'expires_at' => self::tokenExpiresAt()->toIso8601String(),
                    ]);
                }
                break;

            case 'guide':
                $user = TourGuide::where('email', $login)->first();

                if ($user && Passwords::matches($password, $user->password)) {
                    // Only guides approved by the admin can sign in
                    if ($user->verification_status !== 'موثق') {
                        // A rejected guide is told here and can resubmit (POST /auth/guide/resubmit)
                        $rejected = $user->verification_status === 'مرفوض';
                        return response()->json([
                            'status' => 'error',
                            'message' => match (true) {
                                $rejected => 'تم رفض طلب اعتماد حسابك كمرشد سياحي. يمكنك تصحيح وثيقة الترخيص وإعادة تقديم الطلب.',
                                $user->verification_status === 'موقوف' => 'تم تقييد حسابك كمرشد سياحي من قبل إدارة المنصة. يرجى التواصل مع الإدارة.',
                                default => 'الحساب قيد المراجعة: لم تعتمد إدارة المنصة حسابك كمرشد سياحي بعد، ولا يمكنك الدخول إلى لوحتك قبل الاعتماد. سيتم إشعارك فور اعتماده.',
                            },
                            'verification_status' => $user->verification_status,
                            'can_resubmit' => $rejected,
                        ], 403);
                    }
                    $token = $user->createToken('guide-token', ['role:guide'], self::tokenExpiresAt())->plainTextToken;
                    return response()->json([
                        'status' => 'success',
                        'role' => 'guide',
                        'user' => $user,
                        'token' => $token,
                        'expires_at' => self::tokenExpiresAt()->toIso8601String(),
                    ]);
                }
                break;

            case 'transport':
                $user = TransportationCompany::where('email', $login)->first();

                if ($user && Passwords::matches($password, $user->password)) {
                    // A company the admin suspended keeps its records but cannot use the platform
                    if ($user->verification_status === 'موقوفة') {
                        return response()->json([
                            'status' => 'error',
                            'message' => 'حساب شركة النقل موقوف من قبل إدارة المنصة. يرجى التواصل مع الإدارة.',
                        ], 403);
                    }
                    $token = $user->createToken('transport-token', ['role:transport'], self::tokenExpiresAt())->plainTextToken;
                    return response()->json([
                        'status' => 'success',
                        'role' => 'transport',
                        'user' => $user,
                        'token' => $token,
                        'expires_at' => self::tokenExpiresAt()->toIso8601String(),
                    ]);
                }
                break;

            case 'driver':
                $user = Driver::where('email', $login)->first();

                if ($user && Passwords::matches($password, $user->password)) {
                    // A driver suspended by the company, or working for a suspended company, cannot sign in
                    if ($blocked = $user->blockedReason()) {
                        return response()->json(['status' => 'error', 'message' => $blocked], 403);
                    }
                    $token = $user->createToken('driver-token', ['role:driver'], self::tokenExpiresAt())->plainTextToken;
                    return response()->json([
                        'status' => 'success',
                        'role' => 'driver',
                        'user' => $user,
                        'token' => $token,
                        'expires_at' => self::tokenExpiresAt()->toIso8601String(),
                    ]);
                }
                break;

            case 'admin':
                $user = User::where('email', $login)->first();
                if ($user && Passwords::matches($password, $user->password)) {
                    $token = $user->createToken('admin-token', ['role:admin'], self::tokenExpiresAt())->plainTextToken;
                    return response()->json([
                        'status' => 'success',
                        'role' => 'admin',
                        'user' => $user,
                        'token' => $token,
                        'expires_at' => self::tokenExpiresAt()->toIso8601String(),
                    ]);
                }
                break;
        }

        return response()->json([
            'status' => 'error',
            'message' => 'بيانات تسجيل الدخول غير صحيحة، يرجى التأكد من البريد أو كلمة المرور',
        ], 401);
    }

    /**
     * Register a new Tourist
     */
    public function registerTourist(Request $request)
    {
        $validated = $request->validate([
            // The same rules as the platform's and the app's sign-up forms, so a direct request cannot bypass them
            'tourist_id' => ['required', 'string', 'regex:' . self::PASSPORT_RULE, 'unique:tourists,tourist_id'],
            'full_name' => 'required|string|min:3|max:150',
            'email' => 'required|email|max:100|unique:tourists,email',
            'phone_number' => ['required', 'string', 'regex:' . self::PHONE_RULE, 'unique:tourists,phone_number'],
            'password' => 'required|string|min:' . self::MIN_PASSWORD,
        ], [
            'tourist_id.required' => 'رقم جواز السفر أو الرقم الوطني مطلوب',
            'tourist_id.regex' => 'رقم جواز السفر / الرقم الوطني يجب أن يتكون من 6 إلى 10 خانات (أحرف إنجليزية أو أرقام)',
            'tourist_id.unique' => 'رقم جواز السفر / الرقم الوطني مسجل مسبقاً',
            'full_name.required' => 'الاسم الكامل مطلوب',
            'full_name.min' => 'يرجى إدخال الاسم بالكامل (3 أحرف على الأقل)',
            'email.required' => 'البريد الإلكتروني مطلوب',
            'email.email' => 'صيغة البريد الإلكتروني غير صحيحة',
            'email.unique' => 'البريد الإلكتروني مسجل مسبقاً',
            'phone_number.required' => 'رقم الهاتف مطلوب',
            'phone_number.regex' => 'رقم الهاتف يجب أن يبدأ بـ 09 ويتكون من 10 أرقام (مثال: 0912345678)',
            'phone_number.unique' => 'رقم الهاتف مسجل مسبقاً',
            'password.required' => 'كلمة المرور مطلوبة',
            'password.min' => 'كلمة المرور يجب ألا تقل عن 8 خانات',
        ]);

        $tourist = Tourist::create([
            'tourist_id' => strtoupper(trim($validated['tourist_id'])),
            'full_name' => trim($validated['full_name']),
            'email' => strtolower($validated['email']),
            'phone_number' => $validated['phone_number'],
            'password' => bcrypt($validated['password']),
        ]);

        $token = $tourist->createToken('tourist-token', ['role:tourist'], self::tokenExpiresAt())->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'تم إنشاء حساب السائح بنجاح',
            'user' => $tourist,
            'token' => $token,
            'expires_at' => self::tokenExpiresAt()->toIso8601String(),
        ], 201);
    }

    /**
     * Update Tourist Profile in DelniDB
     */
    public function updateTouristProfile(Request $request)
    {
        $touristId = (string) $request->input('tourist_id');
        $validated = $request->validate([
            'tourist_id' => 'required|string|exists:tourists,tourist_id',
            'full_name' => 'required|string|min:3|max:150',
            'email' => ['required', 'email', 'max:100', Rule::unique('tourists', 'email')->ignore($touristId, 'tourist_id')],
            'phone_number' => ['required', 'string', 'regex:' . self::PHONE_RULE, Rule::unique('tourists', 'phone_number')->ignore($touristId, 'tourist_id')],
            'password' => 'nullable|string|min:' . self::MIN_PASSWORD,
            'current_password' => 'required_with:password|nullable|string',
        ], [
            'tourist_id.exists' => 'حساب السائح غير موجود',
            'full_name.required' => 'الاسم الكامل مطلوب',
            'full_name.min' => 'يرجى إدخال الاسم بالكامل (3 أحرف على الأقل)',
            'email.required' => 'البريد الإلكتروني مطلوب',
            'email.email' => 'صيغة البريد الإلكتروني غير صحيحة',
            'email.unique' => 'البريد الإلكتروني مسجل مسبقاً لحساب آخر',
            'phone_number.required' => 'رقم الهاتف مطلوب',
            'phone_number.regex' => 'رقم الهاتف يجب أن يبدأ بـ 09 ويتكون من 10 أرقام (مثال: 0912345678)',
            'phone_number.unique' => 'رقم الهاتف مسجل مسبقاً لحساب آخر',
            'password.min' => 'كلمة المرور الجديدة يجب ألا تقل عن 8 خانات',
            'current_password.required_with' => 'يرجى إدخال كلمة المرور الحالية لتغيير كلمة المرور',
        ]);

        $tourist = Tourist::where('tourist_id', $validated['tourist_id'])->firstOrFail();

        // A new password needs the current one, so an open session on a lost phone cannot take over the account
        if (!empty($validated['password']) && !Passwords::matches((string) $validated['current_password'], $tourist->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'كلمة المرور الحالية غير صحيحة',
                'errors' => ['current_password' => ['كلمة المرور الحالية غير صحيحة']],
            ], 422);
        }

        $updateData = [
            'full_name' => $validated['full_name'],
            'email' => strtolower($validated['email']),
            'phone_number' => $validated['phone_number'],
        ];

        if (!empty($validated['password'])) {
            $updateData['password'] = bcrypt($validated['password']);
        }

        $tourist->update($updateData);

        // After a password change every other session of this account ends; this device stays signed in
        if (!empty($validated['password'])) {
            $current = Actor::user()?->currentAccessToken();
            $tourist->tokens()->when($current?->id, fn ($q, $id) => $q->where('id', '!=', $id))->delete();
        }

        return response()->json([
            'status' => 'success',
            'message' => 'تم تحديث بيانات ملف السائح بنجاح',
            'user' => $tourist->fresh(),
        ]);
    }

    /**
     * Register a new Tour Guide. The account stays «قيد المراجعة» until the admin approves it, so no token is issued here.
     */
    public function registerGuide(Request $request)
    {
        $validated = $request->validate([
            'license_number' => 'required|string|max:50|unique:tour_guides,license_number',
            'full_name' => 'required|string|max:150',
            'phone_number' => ['required', 'string', 'regex:' . self::PHONE_RULE, 'unique:tour_guides,phone_number'],
            'years_of_experience' => 'required|integer|min:2|max:40',
            'digital_certificate_file' => 'nullable|string',
            'bio' => 'nullable|string',
            'speaks_english' => 'boolean',
            'speaks_french' => 'boolean',
            'speaks_italian' => 'boolean',
            'email' => 'required|email|max:100|unique:tour_guides,email',
            'password' => 'required|string|min:' . self::MIN_PASSWORD,
            'gender' => 'nullable|string|max:10',
            'license_expiry_date' => 'required|date_format:Y-m-d|after:today',
            'working_days' => 'nullable',
            'place_ids' => 'required|array|min:1',
            'place_ids.*' => 'string|max:50|exists:places_tourist,place_id',
            'price_per_day' => 'nullable|numeric|min:0',
            'avatar' => 'nullable|string',
        ], [
            'place_ids.required' => 'يرجى اختيار مكان عمل واحد على الأقل من المعالم السياحية المسجلة في المنصة',
            'place_ids.min' => 'يرجى اختيار مكان عمل واحد على الأقل من المعالم السياحية المسجلة في المنصة',
            'place_ids.*.exists' => 'أحد أماكن العمل المختارة غير مسجل ضمن معالم المنصة',
            'license_number.required' => 'رقم ترخيص المرشد مطلوب',
            'license_number.unique' => 'رقم ترخيص المرشد مسجل مسبقاً في المنصة',
            'full_name.required' => 'الاسم الكامل مطلوب',
            'phone_number.required' => 'رقم الهاتف مطلوب',
            'phone_number.unique' => 'رقم الهاتف مسجل مسبقاً لمرشد آخر',
            'phone_number.regex' => 'رقم الهاتف يجب أن يبدأ بـ 09 ويتكون من 10 أرقام (مثال: 0912345678)',
            'years_of_experience.required' => 'سنوات الخبرة مطلوبة',
            'years_of_experience.min' => 'سنوات الخبرة السياحية للمرشد يجب أن تكون سنتين على الأقل',
            'years_of_experience.max' => 'سنوات الخبرة لا يمكن أن تتجاوز 40 سنة',
            'email.required' => 'البريد الإلكتروني مطلوب',
            'email.email' => 'صيغة البريد الإلكتروني غير صحيحة',
            'email.unique' => 'البريد الإلكتروني مسجل مسبقاً لمرشد آخر',
            'password.required' => 'كلمة المرور مطلوبة',
            'password.min' => 'كلمة المرور يجب ألا تقل عن 8 خانات',
            'license_expiry_date.required' => 'تاريخ انتهاء ترخيص الإرشاد مطلوب',
            'license_expiry_date.date_format' => 'تاريخ انتهاء الترخيص غير صحيح',
            'license_expiry_date.after' => 'تاريخ انتهاء الترخيص يجب أن يكون تاريخاً قادماً؛ الترخيص المنتهي لا يُقبل',
        ]);

        // A guide is only assigned trips that fall on their working days, so at least one day is required (the site checks it too)
        if (ListInput::dayNames($validated['working_days'] ?? null) === []) {
            return response()->json(['status' => 'error', 'message' => 'يرجى تحديد يوم عمل واحد على الأقل في أسبوع المرشد.',
                'errors' => ['working_days' => ['يرجى تحديد يوم عمل واحد على الأقل في أسبوع المرشد.']]], 422);
        }

        // Working days and workplaces (landmarks registered on the platform) live in guide_working_days / guide_places
        $guide = DB::transaction(function () use ($validated) {
            $lic = trim($validated['license_number']);
            $guide = TourGuide::create([
                'license_number' => $lic,
                'full_name' => trim($validated['full_name']),
                'phone_number' => trim($validated['phone_number']),
                'years_of_experience' => $validated['years_of_experience'],
                'digital_certificate_file' => $validated['digital_certificate_file'] ?? null,
                'bio' => $validated['bio'] ?? null,
                'speaks_english' => $validated['speaks_english'] ?? false,
                'speaks_french' => $validated['speaks_french'] ?? false,
                'speaks_italian' => $validated['speaks_italian'] ?? false,
                'verification_status' => 'قيد المراجعة',
                'password' => Hash::make($validated['password']),
                'email' => strtolower(trim($validated['email'])),
                'gender' => $validated['gender'] ?? null,
                'price_per_day' => $validated['price_per_day'] ?? null,
                'license_expiry_date' => $validated['license_expiry_date'],
                'availability_status' => TourGuide::AVAILABLE,
                'avatar' => Base64Image::store($validated['avatar'] ?? null, "guide-{$lic}", 'guides'),
            ]);
            $guide->replaceWorkingDays($validated['working_days'] ?? null);
            $guide->replacePlaces($validated['place_ids'] ?? []);

            $this->notify("guide_reg_{$lic}", 'admin', null, 'system',
                "‍طلب تسجيل مرشد سياحي جديد ({$guide->full_name})",
                "قدم المرشد ({$guide->full_name}) برقم ترخيص ({$lic}) طلباً للانضمام إلى منصة دَلّني، وبياناته ووثائقه بانتظار مراجعة وتدقيق الإدارة لاتخاذ قرار الاعتماد أو الرفض.",
                '/dashboard/admin');
            return $guide;
        });

        return response()->json([
            'status' => 'success',
            'message' => 'تم إرسال طلب تسجيلك كمرشد سياحي بنجاح، وهو الآن قيد مراجعة وتدقيق الإدارة',
            'user' => $guide->fresh(),
        ], 201);
    }

    /**
     * A rejected guide sends a corrected licence document (and its expiry date) with their sign-in credentials;
     * the application goes back to «قيد المراجعة» and the admin is told. No token is issued.
     */
    public function resubmitGuide(Request $request)
    {
        $data = $this->validateArabic($request, [
            'login' => 'required|email',
            'password' => 'required|string',
            'digital_certificate_file' => 'required|string',
            'license_expiry_date' => 'required|date_format:Y-m-d|after:today',
            'note' => 'nullable|string|max:1000',
        ], ['login' => 'البريد الإلكتروني', 'password' => 'كلمة المرور', 'digital_certificate_file' => 'وثيقة الترخيص',
            'license_expiry_date' => 'تاريخ انتهاء الترخيص', 'note' => 'الملاحظة']);
        if ($data instanceof \Illuminate\Http\JsonResponse) {
            return $data;
        }
        $guide = TourGuide::where('email', $data['login'])->first();
        if (!$guide || !Passwords::matches($data['password'], $guide->password)) {
            return $this->error('بيانات تسجيل الدخول غير صحيحة', 401);
        }
        if ($guide->verification_status !== 'مرفوض') {
            return $this->error('إعادة تقديم الطلب متاحة للطلبات المرفوضة فقط', 409);
        }

        DB::transaction(function () use ($guide, $data) {
            $guide->update([
                'digital_certificate_file' => $data['digital_certificate_file'],
                'license_expiry_date' => $data['license_expiry_date'],
                'verification_status' => 'قيد المراجعة',
            ]);
            if (\App\Support\DataRetention::ready()) {
                DB::table('tour_guides')->where('license_number', $guide->license_number)->update(['rejected_at' => null]);
            }
            $note = trim((string) ($data['note'] ?? ''));
            $this->notify("guide_resubmit_{$guide->license_number}_" . now('Africa/Tripoli')->format('YmdHis'), 'admin', null, 'system',
                "أعاد المرشد ({$guide->full_name}) تقديم طلب الاعتماد",
                "حدّث المرشد ({$guide->full_name}) برقم ترخيص ({$guide->license_number}) وثيقة الترخيص بعد رفض طلبه، والطلب الآن بانتظار المراجعة."
                    . ($note !== '' ? " ملاحظة المرشد: {$note}" : ''),
                '/dashboard/admin');
        });

        return response()->json(['success' => true, 'status' => 'success',
            'message' => 'تم إرسال طلبك من جديد، وهو الآن قيد مراجعة الإدارة. سيتم إشعارك فور اتخاذ القرار.']);
    }

    // Accounts that can recover a forgotten password: role => [model, id column, notification role, owner's page]
    private const RECOVERABLE = [
        'tourist' => [Tourist::class, 'tourist_id', 'tourist', '/dashboard/tourist'],
        'guide' => [TourGuide::class, 'license_number', 'guide', '/dashboard/guide?tab=profile'],
        'transport' => [TransportationCompany::class, 'contract_number', 'company', '/dashboard/transport?tab=profile'],
        'driver' => [Driver::class, 'driver_license_number', 'driver', '/dashboard/driver?tab=profile'],
    ];
    private const CODE_MINUTES = 10;
    private const CODE_ATTEMPTS = 5;

    /**
     * Forgotten password, step 1: a 6-digit code is emailed to the account (valid 10 minutes, kept hashed).
     * The answer is the same whether the email is registered or not, so nobody can find out which emails have accounts.
     */
    public function forgotPassword(Request $request)
    {
        $data = $this->validateArabic($request, [
            'role' => 'required|string|in:tourist,guide,transport,driver',
            'email' => 'required|email|max:100',
        ], ['role' => 'نوع الحساب', 'email' => 'البريد الإلكتروني']);
        if ($data instanceof \Illuminate\Http\JsonResponse) {
            return $data;
        }
        $email = trim($data['email']);
        [$model] = self::RECOVERABLE[$data['role']];
        $account = $model::where('email', $email)->first();
        if ($account) {
            $code = (string) random_int(100000, 999999);
            DB::table('password_reset_codes')->where('role', $data['role'])->where('email', $email)->delete();
            DB::table('password_reset_codes')->insert([
                'role' => $data['role'], 'email' => $email, 'code_hash' => Hash::make($code), 'attempts' => 0,
                'expires_at' => now('Africa/Tripoli')->addMinutes(self::CODE_MINUTES)->format('Y-m-d H:i:s'),
                'created_at' => now('Africa/Tripoli')->format('Y-m-d H:i:s'),
            ]);
            $name = e($account->full_name ?? $account->company_name ?? '');
            $html = '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;font-size:16px;color:#0B1F2A;line-height:1.8">'
                . "<p>مرحباً {$name}،</p><p>طلبتَ استعادة كلمة مرور حسابك في منصة «دلّني». رمز التحقق هو:</p>"
                . "<p style=\"font-size:32px;font-weight:bold;letter-spacing:8px;color:#00736F\">{$code}</p>"
                . '<p>الرمز صالح لمدة ' . self::CODE_MINUTES . ' دقائق. إذا لم تطلب ذلك فتجاهل هذه الرسالة، ولن يتغير شيء في حسابك.</p>'
                . '<p>فريق دلّني</p></div>';
            try {
                \Illuminate\Support\Facades\Mail::html($html, fn ($m) => $m->to($email)->subject('رمز استعادة كلمة المرور - دلّني'));
            } catch (\Throwable $e) {
                report($e);
                return $this->error('تعذر إرسال البريد الآن، يرجى المحاولة بعد قليل', 503);
            }
        }
        return response()->json(['success' => true, 'status' => 'success',
            'message' => 'إذا كان البريد مسجلاً لهذا النوع من الحسابات فسيصلك رمز من 6 أرقام خلال دقائق، وهو صالح لمدة ' . self::CODE_MINUTES . ' دقائق.']);
    }

    /**
     * Forgotten password, step 2: the code and a new password (8 characters at least). Five wrong codes end the request.
     * The account's open sessions end, and the owner is told by a notification.
     */
    public function resetPassword(Request $request)
    {
        $data = $this->validateArabic($request, [
            'role' => 'required|string|in:tourist,guide,transport,driver',
            'email' => 'required|email|max:100',
            'code' => 'required|digits:6',
            'password' => 'required|string|min:' . self::MIN_PASSWORD . '|confirmed',
        ], ['role' => 'نوع الحساب', 'email' => 'البريد الإلكتروني', 'code' => 'رمز التحقق', 'password' => 'كلمة المرور الجديدة']);
        if ($data instanceof \Illuminate\Http\JsonResponse) {
            return $data;
        }
        $email = trim($data['email']);
        $row = DB::table('password_reset_codes')->where('role', $data['role'])->where('email', $email)->orderByDesc('id')->first();
        $invalid = 'رمز التحقق غير صحيح أو انتهت صلاحيته، يمكنك طلب رمز جديد';
        if (!$row || now('Africa/Tripoli')->format('Y-m-d H:i:s') > substr((string) $row->expires_at, 0, 19)) {
            return $this->error($invalid, 422);
        }
        if ($row->attempts >= self::CODE_ATTEMPTS) {
            DB::table('password_reset_codes')->where('id', $row->id)->delete();
            return $this->error('تجاوزت عدد المحاولات المسموح، يرجى طلب رمز جديد', 429);
        }
        if (!Hash::check($data['code'], $row->code_hash)) {
            DB::table('password_reset_codes')->where('id', $row->id)->increment('attempts');
            $left = self::CODE_ATTEMPTS - $row->attempts - 1;
            return $left > 0
                ? $this->error("رمز التحقق غير صحيح، بقيت لك {$left} محاولات", 422)
                : $this->error('تجاوزت عدد المحاولات المسموح، يرجى طلب رمز جديد', 429);
        }
        [$model, $idColumn, $notifyRole, $link] = self::RECOVERABLE[$data['role']];
        $account = $model::where('email', $email)->first();
        if (!$account) {
            return $this->error($invalid, 422);
        }
        DB::transaction(function () use ($account, $data, $email, $idColumn, $notifyRole, $link) {
            $account->forceFill(['password' => Hash::make($data['password'])])->save();
            $account->tokens()->delete();
            DB::table('password_reset_codes')->where('role', $data['role'])->where('email', $email)->delete();
            $this->notify("password-reset-{$notifyRole}-{$account->{$idColumn}}-" . now()->timestamp, $notifyRole, (string) $account->{$idColumn}, 'system',
                'تم تغيير كلمة مرور حسابك',
                'تم تغيير كلمة مرور حسابك برمز التحقق الذي وصل إلى بريدك. إذا لم تكن أنت من غيّرها فتواصل مع إدارة دلّني فوراً.',
                $link);
        });
        return response()->json(['success' => true, 'status' => 'success', 'message' => 'تم تغيير كلمة المرور بنجاح، يمكنك الآن تسجيل الدخول بها']);
    }
}
