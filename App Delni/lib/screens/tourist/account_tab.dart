import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../api_service.dart';
import '../../core/age.dart';
import '../../core/app_state.dart';
import '../../core/format.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/account_widgets.dart';
import '../../widgets/common.dart';
import '../../widgets/motion.dart';
import '../../widgets/states.dart';
import '../auth/auth_widgets.dart';
import '../auth/login_screen.dart';
import '../auth/tourist_signup_screen.dart';
import '../shared/notifications_screen.dart';
import 'bag_screen.dart';
import 'favorites_screen.dart';
import 'private_trip_screen.dart';

class AccountTab extends StatelessWidget {
  const AccountTab({super.key});

  void _push(BuildContext context, Widget page) => Navigator.of(context).push(MaterialPageRoute(builder: (_) => page));

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final session = state.session;
    final guest = session == null || session.isGuest;
    return Scaffold(
      body: ListView(
        padding: const EdgeInsets.only(bottom: Gap.xxl),
        children: [
          _AccountHero(
            guest: guest,
            name: guest ? context.tr('زائر دلّني', 'Delni visitor') : session.name,
            email: guest ? '' : session.email,
            actions: [
              QuickAction(
                icon: Icons.confirmation_number_rounded,
                label: context.tr('حجوزاتي', 'Bookings'),
                color: AppColors.primary,
                onTap: () => state.touristTab.value = 2,
              ),
              QuickAction(
                icon: Icons.favorite_rounded,
                label: context.tr('مفضلتي', 'Favourites'),
                color: const Color(0xFFE11D48),
                badge: state.favorites.keys.length,
                onTap: () => _push(context, const FavoritesScreen()),
              ),
              QuickAction(
                icon: Icons.notifications_rounded,
                label: context.tr('الإشعارات', 'Alerts'),
                color: AppColors.brandOrange,
                badge: state.unreadNotifications,
                onTap: () => _push(context, const NotificationsScreen()),
              ),
              QuickAction(
                icon: Icons.auto_awesome_rounded,
                label: context.tr('رحلة VIP', 'VIP trip'),
                color: const Color(0xFF7C3AED),
                onTap: () => openPrivateTripRequest(context),
              ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Gap.page),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
          const SizedBox(height: Gap.md),
          if (!guest) ...[
            MenuGroup(
              title: context.tr('حسابي', 'My account'),
              children: [
                MenuTile(
                  icon: Icons.person_outline_rounded,
                  title: context.tr('الملف الشخصي', 'Personal profile'),
                  subtitle: context.tr('الاسم والبريد والهاتف وكلمة المرور', 'Name, email, phone and password'),
                  onTap: () => _push(context, const ProfileScreen()),
                ),
                MenuTile(
                  icon: Icons.favorite_border_rounded,
                  title: context.tr('مفضلتي', 'My favourites'),
                  subtitle: state.favorites.keys.isEmpty
                      ? context.tr('احفظ الرحلات والمعالم والفنادق والمطاعم بلمسة', 'Save trips, landmarks, hotels and restaurants with a tap')
                      : context.tr('${state.favorites.keys.length} عنصر محفوظ', '${state.favorites.keys.length} saved'),
                  tone: Tone.danger,
                  onTap: () => _push(context, const FavoritesScreen()),
                ),
                ListenableBuilder(
                  listenable: state.bag,
                  builder: (context, _) => MenuTile(
                    icon: Icons.backpack_outlined,
                    title: context.tr('حقيبتي', 'My bag'),
                    subtitle: (state.bag.trips ?? const []).isEmpty
                        ? context.tr('ما ستأخذه معك في رحلاتك', 'What you will take on your trips')
                        : state.bag.remaining > 0
                            ? context.tr('المتبقي للتأكيد قبل رحلتك: ${state.bag.remaining}', '${state.bag.remaining} left to check before your trip')
                            : context.tr('كل شيء مؤكد', 'Everything is checked'),
                    tone: Tone.orange,
                    onTap: () => _push(context, const BagScreen()),
                  ),
                ),
              ],
            ),
            const SizedBox(height: Gap.xl),
          ],
          MenuGroup(
            title: context.tr('الخدمات', 'Services'),
            children: [
              MenuTile(
                icon: Icons.auto_awesome_outlined,
                title: context.tr('طلب رحلة خاصة VIP', 'Request a private VIP trip'),
                tone: Tone.warning,
                onTap: () => openPrivateTripRequest(context),
              ),
              MenuTile(
                icon: Icons.account_balance_wallet_outlined,
                title: context.tr('الدفع', 'Payments'),
                subtitle: context.tr('طرق الدفع وحالة مدفوعاتك', 'Payment methods and your payment status'),
                tone: Tone.success,
                onTap: () => _push(context, const PaymentScreen()),
              ),
            ],
          ),
          const SizedBox(height: Gap.xl),
          MenuGroup(
            title: context.tr('التطبيق', 'App'),
            children: [
              const LanguageTile(),
              if (guest)
                MenuTile(
                  icon: Icons.swap_horiz_rounded,
                  title: context.tr('تغيير نوع الحساب', 'Switch account type'),
                  tone: Tone.neutral,
                  onTap: () => state.signOut(),
                )
              else
                const SignOutTile(),
            ],
          ),
          const SizedBox(height: Gap.xl),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Top of «حسابي»: a Libya photo under the brand teal with the avatar, name and role, and a white card
/// that rises over its edge with the four shortcuts. Visitors get sign-in and sign-up buttons instead of the email.
class _AccountHero extends StatelessWidget {
  final bool guest;
  final String name;
  final String email;
  final List<QuickAction> actions;
  const _AccountHero({required this.guest, required this.name, required this.email, required this.actions});

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.paddingOf(context).top;
    final initials = name.trim().isEmpty ? '?' : name.trim().split(RegExp(r'\s+')).take(2).map((w) => w.characters.first).join();
    return Stack(
      children: [
        Column(
          children: [
            Container(
              decoration: const BoxDecoration(
                borderRadius: BorderRadius.vertical(bottom: Radius.circular(34)),
                image: DecorationImage(image: AssetImage('assets/images/libya-ghadames-palms.jpg'), fit: BoxFit.cover),
              ),
              child: Container(
                padding: EdgeInsets.fromLTRB(Gap.page, top + 10, Gap.page, 84),
                decoration: BoxDecoration(
                  borderRadius: const BorderRadius.vertical(bottom: Radius.circular(34)),
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [AppColors.navy.withValues(alpha: 0.55), AppColors.primary.withValues(alpha: 0.92)],
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text(context.tr('حسابي', 'Account'),
                            style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w800)),
                        const Spacer(),
                        if (!guest) const NotificationBell(light: true),
                      ],
                    ),
                    const SizedBox(height: 18),
                    Row(
                      children: [
                        // avatar with a sand-to-orange ring
                        Container(
                          padding: const EdgeInsets.all(3),
                          decoration: const BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: SweepGradient(colors: [AppColors.desertSand, AppColors.brandOrange, AppColors.desertSand]),
                          ),
                          child: Container(
                            width: 68,
                            height: 68,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(shape: BoxShape.circle, color: AppColors.navy.withValues(alpha: 0.55)),
                            child: guest
                                ? const Icon(Icons.person_rounded, color: Colors.white, size: 34)
                                : Text(initials, style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800)),
                          ),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(name, maxLines: 1, overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800, height: 1.3)),
                              if (email.isNotEmpty)
                                Text(email, maxLines: 1, overflow: TextOverflow.ellipsis, textDirection: TextDirection.ltr,
                                    style: const TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w600)),
                              const SizedBox(height: 7),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                                decoration: BoxDecoration(
                                  color: Colors.white.withValues(alpha: 0.16),
                                  borderRadius: BorderRadius.circular(30),
                                  border: Border.all(color: Colors.white24),
                                ),
                                child: Row(mainAxisSize: MainAxisSize.min, children: [
                                  Icon(guest ? Icons.travel_explore_rounded : Icons.verified_rounded, size: 13, color: AppColors.desertSand),
                                  const SizedBox(width: 5),
                                  Text(guest ? context.tr('تتصفح كزائر', 'Browsing as a visitor') : context.tr('سائح مسجل', 'Registered tourist'),
                                      style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800)),
                                ]),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    if (guest) ...[
                      const SizedBox(height: 16),
                      Row(
                        children: [
                          Expanded(
                            child: ElevatedButton(
                              style: ElevatedButton.styleFrom(backgroundColor: Colors.white, foregroundColor: AppColors.primary, minimumSize: const Size(0, 44)),
                              onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen(role: AuthRole.tourist))),
                              child: Text(context.tr('تسجيل الدخول', 'Sign in')),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: OutlinedButton(
                              style: OutlinedButton.styleFrom(foregroundColor: Colors.white, side: const BorderSide(color: Colors.white54), minimumSize: const Size(0, 44)),
                              onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const TouristSignupScreen())),
                              child: Text(context.tr('حساب جديد', 'New account')),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 58),
          ],
        ),
        PositionedDirectional(
          start: Gap.page,
          end: Gap.page,
          bottom: 14,
          child: Container(
            padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 6),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(AppRadius.xl),
              border: Border.all(color: AppColors.border.withValues(alpha: 0.7)),
              boxShadow: const [BoxShadow(color: Color(0x1A0F172A), blurRadius: 28, offset: Offset(0, 12), spreadRadius: -10)],
            ),
            child: Row(children: [for (final a in actions) Expanded(child: _HeroAction(action: a))]),
          ),
        ),
      ],
    );
  }
}

class _HeroAction extends StatelessWidget {
  final QuickAction action;
  const _HeroAction({required this.action});

  @override
  Widget build(BuildContext context) {
    final a = action;
    return Pressable(
      scale: 0.92,
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: a.onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 4),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Badge(
                isLabelVisible: a.badge > 0,
                backgroundColor: AppColors.brandOrange,
                label: Text(a.badge > 99 ? '99+' : '${a.badge}', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w800)),
                child: Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(colors: [a.color, Color.lerp(a.color, Colors.white, 0.25)!], begin: Alignment.topLeft, end: Alignment.bottomRight),
                    borderRadius: BorderRadius.circular(15),
                    boxShadow: [BoxShadow(color: a.color.withValues(alpha: 0.3), blurRadius: 12, offset: const Offset(0, 6), spreadRadius: -5)],
                  ),
                  child: Icon(a.icon, color: Colors.white, size: 22),
                ),
              ),
              const SizedBox(height: 7),
              Text(a.label, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.label.copyWith(fontSize: 11.5)),
            ],
          ),
        ),
      ),
    );
  }
}

/// Edit the tourist profile (POST /auth/tourist/update-profile).
class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late final UserSession _session = AppScope.read(context).session!;
  late final _name = TextEditingController(text: _session.name);
  late final _email = TextEditingController(text: _session.email);
  late final _phone = TextEditingController(text: _session.phone);
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  final _current = TextEditingController();
  late DateTime? _birth = DateTime.tryParse(_session.birthDate);
  bool _saving = false;
  String? _error;

  Future<void> _pickBirth() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _birth ?? DateTime(now.year - 30, now.month, now.day),
      firstDate: DateTime(now.year - 100),
      lastDate: now,
      initialDatePickerMode: DatePickerMode.year,
      helpText: context.tr('تاريخ الميلاد', 'Date of birth'),
    );
    if (picked != null) setState(() => _birth = picked);
  }

  @override
  void dispose() {
    for (final c in [_name, _email, _phone, _password, _confirm, _current]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    String? error;
    if (_name.text.trim().length < 3) {
      error = context.tr('يرجى إدخال الاسم بالكامل', 'Please enter your full name');
    } else if (!isValidEmail(_email.text)) {
      error = context.tr('صيغة البريد الإلكتروني غير صحيحة', 'Invalid email');
    } else if (!isValidPhone(_phone.text)) {
      error = context.tr('رقم الهاتف يجب أن يبدأ بـ 09 ويتكون من 10 أرقام (مثال: 0912345678)', 'The phone must start with 09 and have 10 digits');
    } else if (_password.text.isNotEmpty && _password.text.length < minPasswordLength) {
      error = context.tr('كلمة المرور الجديدة يجب ألا تقل عن 8 خانات', 'The new password must be at least 8 characters');
    } else if (_password.text != _confirm.text) {
      error = context.tr('تأكيد كلمة المرور غير مطابق', 'Passwords do not match');
    } else if (_password.text.isNotEmpty && _current.text.isEmpty) {
      error = context.tr('يرجى إدخال كلمة المرور الحالية لتغيير كلمة المرور', 'Enter your current password to change it');
    } else if (_email.text.trim().toLowerCase() != _session.email.trim().toLowerCase() && _current.text.isEmpty) {
      error = context.tr('يرجى إدخال كلمة المرور الحالية لتغيير البريد الإلكتروني', 'Enter your current password to change the email');
    } else if (_birth != null && touristAgeProblem(_birth) != null) {
      final p = touristAgeProblem(_birth)!;
      error = context.tr(p.$1, p.$2);
    }
    if (error != null) {
      setState(() => _error = error);
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _saving = true;
      _error = null;
    });
    final res = await ApiService.updateTouristProfile(
      fullName: _name.text,
      email: _email.text,
      phone: normalizeDigits(_phone.text),
      newPassword: _password.text.isEmpty ? null : _password.text,
      currentPassword: _current.text,
      birthDate: _birth == null ? null : isoDate(_birth!),
    );
    if (!mounted) return;
    setState(() => _saving = false);
    if (res.success) {
      AppScope.read(context).updateSession(ApiService.currentSession!);
      showAppSnack(context, res.message.isEmpty ? context.tr('تم حفظ بياناتك', 'Profile saved') : res.message, tone: Tone.success);
      Navigator.of(context).pop();
    } else {
      setState(() => _error = res.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(context.tr('الملف الشخصي', 'Personal profile'))),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(Gap.page, Gap.sm, Gap.page, Gap.xxl),
        children: [
          ProfileHeader(
            name: _session.name,
            subtitle: _session.email,
            roleLabel: context.tr('سائح مسجل', 'Registered tourist'),
            roleIcon: Icons.verified_rounded,
          ),
          const SizedBox(height: Gap.xl),
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(context.tr('البيانات الأساسية', 'Basic details'), style: AppText.h3),
                const SizedBox(height: Gap.lg),
                AppTextField(
                  label: context.tr('رقم الجواز / الرقم الوطني', 'Passport / national ID'),
                  controller: TextEditingController(text: _session.identifier ?? ''),
                  icon: Icons.badge_outlined,
                  readOnly: true,
                  ltr: true,
                  helper: context.tr('معرّف الحساب ولا يمكن تعديله', 'Account ID — cannot be changed'),
                ),
                const SizedBox(height: Gap.lg),
                AppTextField(
                  label: context.tr('الاسم الكامل', 'Full name'),
                  controller: _name,
                  icon: Icons.person_outline_rounded,
                  inputFormatters: [LengthLimitingTextInputFormatter(150)],
                ),
                const SizedBox(height: Gap.lg),
                AppTextField(
                  label: context.tr('البريد الإلكتروني', 'Email'),
                  controller: _email,
                  icon: Icons.alternate_email_rounded,
                  keyboardType: TextInputType.emailAddress,
                  ltr: true,
                ),
                const SizedBox(height: Gap.lg),
                AppTextField(
                  label: context.tr('رقم الهاتف', 'Phone number'),
                  controller: _phone,
                  inputFormatters: const [DigitsInputFormatter(phoneLength)],
                  icon: Icons.phone_outlined,
                  keyboardType: TextInputType.phone,
                  ltr: true,
                ),
                const SizedBox(height: Gap.lg),
                AppTextField(
                  label: context.tr('تاريخ الميلاد', 'Date of birth'),
                  controller: TextEditingController(text: _birth == null ? '' : context.date(isoDate(_birth!))),
                  icon: Icons.cake_outlined,
                  hint: context.tr('اختر التاريخ', 'Choose a date'),
                  helper: _birth == null ? null : context.tr('العمر: ${ageOn(_birth!)} سنة', 'Age: ${ageOn(_birth!)}'),
                  readOnly: true,
                  onTap: _pickBirth,
                ),
              ],
            ),
          ),
          const SizedBox(height: Gap.lg),
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(context.tr('تغيير كلمة المرور', 'Change password'), style: AppText.h3),
                Text(context.tr('اتركها فارغة للإبقاء على كلمة المرور الحالية', 'Leave empty to keep your current password'), style: AppText.caption),
                const SizedBox(height: Gap.lg),
                AppTextField(label: context.tr('كلمة المرور الجديدة', 'New password'), controller: _password, icon: Icons.lock_outline_rounded, password: true),
                const SizedBox(height: Gap.lg),
                AppTextField(label: context.tr('تأكيد كلمة المرور', 'Confirm password'), controller: _confirm, icon: Icons.lock_outline_rounded, password: true),
                const SizedBox(height: Gap.lg),
                AppTextField(
                  label: context.tr('كلمة المرور الحالية', 'Current password'),
                  controller: _current,
                  icon: Icons.key_rounded,
                  password: true,
                  helper: context.tr('مطلوبة عند تغيير كلمة المرور أو البريد الإلكتروني', 'Needed when you change the password or the email'),
                ),
              ],
            ),
          ),
          const SizedBox(height: Gap.lg),
          if (_error != null) ...[InlineMessage(text: _error!), const SizedBox(height: Gap.lg)],
          AppButton(label: context.tr('حفظ التغييرات', 'Save changes'), icon: Icons.save_outlined, loading: _saving, onPressed: _save),
        ],
      ),
    );
  }
}

/// How payment works on Delni (cash at the office) and the status of the tourist's own bookings.
class PaymentScreen extends StatefulWidget {
  const PaymentScreen({super.key});

  @override
  State<PaymentScreen> createState() => _PaymentScreenState();
}

class _PaymentScreenState extends State<PaymentScreen> {
  List<Booking>? _bookings;
  bool _failed = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _failed = false);
    final list = await ApiService.fetchMyBookings();
    if (!mounted) return;
    setState(() {
      _bookings = list;
      _failed = list == null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final active = (_bookings ?? []).where((b) => !b.isCancelled).toList();
    final unpaid = active.where((b) => !b.isPaid).toList();
    final paid = active.where((b) => b.isPaid).toList();
    double sum(List<Booking> l) => l.fold(0, (s, b) => s + b.totalPrice);
    return Scaffold(
      appBar: AppBar(title: Text(context.tr('الدفع', 'Payments'))),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(Gap.page, Gap.sm, Gap.page, Gap.xxl),
        children: [
          AppCard(
            child: Row(
              children: [
                const IconBubble(icon: Icons.storefront_rounded, tone: Tone.success, size: 48),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(context.tr('الدفع نقداً بمقر الشركة', 'Cash at the office'), style: AppText.h3),
                      Text(
                        context.tr('تُسدد تكلفة الحجز نقداً بمقر الشركة قبل موعد الرحلة، ويُحدَّث حجزك إلى «مدفوع».',
                            'Bookings are paid in cash at the office before the trip, then marked as paid.'),
                        style: AppText.caption,
                      ),
                    ],
                  ),
                ),
                StatusBadge(label: context.tr('متاح', 'Available'), tone: Tone.success, dense: true),
              ],
            ),
          ),
          const SizedBox(height: 10),
          AppCard(
            child: Row(
              children: [
                const IconBubble(icon: Icons.credit_card_rounded, tone: Tone.neutral, size: 48),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(context.tr('الدفع الإلكتروني', 'Online payment'), style: AppText.h3),
                      Text(context.tr('البطاقات والمحافظ الإلكترونية', 'Cards and e-wallets'), style: AppText.caption),
                    ],
                  ),
                ),
                StatusBadge(label: context.tr('قريباً', 'Coming soon'), tone: Tone.orange, dense: true),
              ],
            ),
          ),
          const SizedBox(height: Gap.xl),
          SectionHeader(title: context.tr('ملخص مدفوعاتك', 'Your payments')),
          const SizedBox(height: Gap.md),
          if (_bookings == null)
            _failed ? ErrorState(compact: true, onRetry: _load) : const SkeletonBox(height: 110, radius: AppRadius.lg)
          else
            Row(
              children: [
                Expanded(
                  child: StatTile(
                    value: context.tr('${sum(unpaid).toStringAsFixed(0)} د.ل', '${sum(unpaid).toStringAsFixed(0)} LYD'),
                    label: context.tr('${unpaid.length} حجز بانتظار الدفع', '${unpaid.length} awaiting payment'),
                    icon: Icons.hourglass_bottom_rounded,
                    tone: Tone.warning,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: StatTile(
                    value: context.tr('${sum(paid).toStringAsFixed(0)} د.ل', '${sum(paid).toStringAsFixed(0)} LYD'),
                    label: context.tr('${paid.length} حجز مدفوع', '${paid.length} paid'),
                    icon: Icons.verified_rounded,
                    tone: Tone.success,
                  ),
                ),
              ],
            ),
        ],
      ),
    );
  }
}
