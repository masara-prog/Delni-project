import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import '../../api_service.dart';
import '../../core/app_state.dart';
import '../../core/format.dart';
import '../../core/i18n.dart';
import '../../core/nearby.dart';
import '../../core/theme.dart';
import '../../models_extra.dart';
import '../../widgets/account_widgets.dart';
import '../../widgets/common.dart';
import '../../widgets/delni_image.dart';
import '../../widgets/motion.dart';
import '../../widgets/states.dart';
import '../auth/auth_widgets.dart';

const _organizerTypes = ['جهة حكومية', 'شركة خاصة', 'جمعية أهلية', 'فرد'];
const _eventTypes = ['معرض', 'مهرجان', 'حفل', 'عرض أزياء', 'متحف', 'حديقة', 'فعالية ثقافية', 'فعالية رياضية', 'أخرى'];
const _weekDays = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const _minDiscount = 5;

final _phoneRe = RegExp(r'^(09\d{8}|0[1-8]\d{7,8})$');

/* ========================================================================== */
/* Sign-up: the same organiser data as the "الجهة المنظِّمة" part of the ad    */
/* ========================================================================== */

class AdvertiserSignupScreen extends StatefulWidget {
  const AdvertiserSignupScreen({super.key});

  @override
  State<AdvertiserSignupScreen> createState() => _AdvertiserSignupScreenState();
}

class _AdvertiserSignupScreenState extends State<AdvertiserSignupScreen> {
  final _org = TextEditingController();
  final _person = TextEditingController();
  final _phone = TextEditingController();
  final _email = TextEditingController();
  final _licence = TextEditingController();
  final _password = TextEditingController();
  String _type = _organizerTypes[1];
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    for (final c in [_org, _person, _phone, _email, _licence, _password]) {
      c.dispose();
    }
    super.dispose();
  }

  String? _validate() {
    if (!RegExp(r'\p{L}{2,}', unicode: true).hasMatch(_org.text)) return context.tr('اكتب اسم الجهة بالحروف', 'Write the organisation name in letters');
    if (!RegExp(r'^[\p{L}\s.\-]{3,}$', unicode: true).hasMatch(_person.text.trim())) {
      return context.tr('اسم المسؤول حروف فقط (3 على الأقل)', 'The contact name must be letters (3+)');
    }
    if (!_phoneRe.hasMatch(normalizeDigits(_phone.text))) return context.tr('رقم الهاتف غير صحيح. مثال: 0912345678 أو 0213330044', 'Invalid phone, e.g. 0912345678');
    if (!isValidEmail(_email.text)) return context.tr('يرجى إدخال بريد إلكتروني صحيح', 'Please enter a valid email');
    if (_licence.text.trim().isNotEmpty && !RegExp(r'^[\p{L}\p{N}\s/\-]+$', unicode: true).hasMatch(_licence.text.trim())) {
      return context.tr('رقم الترخيص حروف وأرقام فقط', 'The licence number is letters and digits only');
    }
    if (_password.text.trim().length < minPasswordLength) return context.tr('كلمة المرور يجب ألا تقل عن 8 خانات', 'The password must be at least 8 characters');
    return null;
  }

  Future<void> _submit() async {
    final error = _validate();
    if (error != null) {
      setState(() => _error = error);
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _loading = true;
      _error = null;
    });
    final res = await ApiService.registerAdvertiser(
      organizerName: _org.text,
      organizerType: _type,
      contactPerson: _person.text,
      phone: normalizeDigits(_phone.text),
      email: _email.text,
      licenseNumber: _licence.text,
      password: _password.text,
    );
    if (!mounted) return;
    setState(() => _loading = false);
    if (res.success && res.session != null) {
      final messenger = ScaffoldMessenger.of(context);
      final welcome = res.message.isNotEmpty ? res.message : context.tr('تم إنشاء حساب المعلن بنجاح', 'Your partner account is ready');
      AppScope.read(context).signIn(res.session!);
      Navigator.of(context).popUntil((r) => r.isFirst);
      messenger.showSnackBar(SnackBar(backgroundColor: const Color(0xFF047857), content: Text(welcome)));
    } else {
      setState(() => _error = res.message);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuthScaffold(
      photo: AuthRole.advertiser.photo,
      title: context.tr('حساب شريك إعلاني', 'Advertising partner account'),
      subtitle: context.tr('لجهتك حساب واحد لإضافة إعلاناتها الترويجية ومتابعة مراجعتها.', 'One account for your organisation\'s promotional ads.'),
      badge: const RoleBadge(role: AuthRole.advertiser),
      children: [
        Text(context.tr('نوع الجهة', 'Organisation type'), style: AppText.label),
        const SizedBox(height: 8),
        Wrap(spacing: 6, runSpacing: 6, children: [
          for (final t in _organizerTypes)
            ChoiceChip(
              label: Text(t),
              selected: _type == t,
              onSelected: (_) => setState(() => _type = t),
              selectedColor: AppColors.primary,
              labelStyle: TextStyle(color: _type == t ? Colors.white : AppColors.navy, fontWeight: FontWeight.w700),
            ),
        ]),
        const SizedBox(height: Gap.lg),
        AppTextField(
          label: context.tr('اسم الجهة', 'Organisation name'),
          controller: _org,
          icon: Icons.apartment_rounded,
          inputFormatters: [LengthLimitingTextInputFormatter(200)],
          textInputAction: TextInputAction.next,
        ),
        const SizedBox(height: Gap.lg),
        AppTextField(
          label: context.tr('اسم المسؤول', 'Contact person'),
          controller: _person,
          icon: Icons.person_outline_rounded,
          inputFormatters: [LengthLimitingTextInputFormatter(150)],
          textInputAction: TextInputAction.next,
        ),
        const SizedBox(height: Gap.lg),
        AppTextField(
          label: context.tr('رقم الهاتف', 'Phone number'),
          controller: _phone,
          icon: Icons.phone_outlined,
          hint: '0912345678',
          keyboardType: TextInputType.phone,
          ltr: true,
          inputFormatters: [LengthLimitingTextInputFormatter(10)],
          textInputAction: TextInputAction.next,
        ),
        const SizedBox(height: Gap.lg),
        AppTextField(
          label: context.tr('البريد الإلكتروني (للدخول)', 'Email (to sign in)'),
          controller: _email,
          icon: Icons.alternate_email_rounded,
          hint: 'name@example.com',
          keyboardType: TextInputType.emailAddress,
          ltr: true,
          textInputAction: TextInputAction.next,
        ),
        const SizedBox(height: Gap.lg),
        AppTextField(
          label: context.tr('رقم الترخيص أو السجل التجاري', 'Licence / registration number'),
          controller: _licence,
          icon: Icons.badge_outlined,
          optional: true,
          inputFormatters: [LengthLimitingTextInputFormatter(100)],
          textInputAction: TextInputAction.next,
        ),
        const SizedBox(height: Gap.lg),
        AppTextField(
          label: context.tr('كلمة المرور', 'Password'),
          controller: _password,
          icon: Icons.lock_outline_rounded,
          password: true,
          hint: '••••••••',
          onSubmitted: (_) => _submit(),
        ),
        const SizedBox(height: Gap.lg),
        if (_error != null) ...[InlineMessage(text: _error!), const SizedBox(height: Gap.lg)],
        AppButton(label: context.tr('إنشاء الحساب', 'Create account'), icon: Icons.campaign_rounded, loading: _loading, onPressed: _submit),
        const SizedBox(height: Gap.md),
        Text(
          context.tr('الإعلانات التي ترسلها تُراجع من إدارة المنصة قبل نشرها.', 'Your ads are reviewed by the platform before they go live.'),
          style: AppText.caption,
          textAlign: TextAlign.center,
        ),
      ],
    );
  }
}

/* ========================================================================== */
/* Home: the advertiser's ads with their review status                        */
/* ========================================================================== */

class AdvertiserHome extends StatefulWidget {
  const AdvertiserHome({super.key});

  @override
  State<AdvertiserHome> createState() => _AdvertiserHomeState();
}

class _AdvertiserHomeState extends State<AdvertiserHome> {
  List<AdvertiserAd>? _ads;
  bool _failed = false;
  String _filter = 'all'; // all / بانتظار المراجعة / منشور / مرفوض

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _failed = false);
    final list = await ApiService.fetchMyAds();
    if (!mounted) return;
    setState(() {
      _ads = list;
      _failed = list == null;
    });
  }

  bool get _restricted => ApiService.advertiserStatus == 'مقيّد';

  Future<void> _add() async {
    if (_restricted) {
      showAppSnack(context, context.tr('حسابك مقيّد حالياً، فلا يمكنك إرسال إعلان جديد. تواصل مع إدارة المنصة.',
          'Your account is restricted, so you cannot send a new ad. Contact the platform team.'), tone: Tone.danger);
      return;
    }
    final sent = await Navigator.of(context).push<bool>(MaterialPageRoute(builder: (_) => const AdFormScreen()));
    if (sent == true) _load();
  }

  void _account() {
    final s = AppScope.read(context).session;
    showAppSheet<void>(
      context,
      builder: (_) => Padding(
        padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          SheetHeader(title: s?.name ?? '', subtitle: s?.email, icon: Icons.campaign_rounded, tone: Tone.warning),
          const SizedBox(height: Gap.lg),
          const LanguageTile(),
          const SignOutTile(),
        ]),
      ),
    );
  }

  String _greeting(BuildContext context) {
    final h = DateTime.now().hour;
    return h < 12 ? context.tr('صباح الخير', 'Good morning') : context.tr('مساء الخير', 'Good evening');
  }

  @override
  Widget build(BuildContext context) {
    final s = AppScope.of(context).session;
    final ads = _ads ?? [];
    int count(String st) => ads.where((a) => a.status == st).length;
    final shown = _filter == 'all' ? ads : ads.where((a) => a.status == _filter).toList();
    final name = s?.name ?? '';
    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _add,
        backgroundColor: _restricted ? const Color(0xFF94A3B8) : AppColors.brandOrange,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: Text(context.tr('إعلان جديد', 'New ad'), style: const TextStyle(fontWeight: FontWeight.w800)),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            // ---- Hero
            SliverToBoxAdapter(
              child: Container(
                padding: EdgeInsets.fromLTRB(Gap.page, MediaQuery.paddingOf(context).top + 14, Gap.page, 22),
                decoration: const BoxDecoration(
                  gradient: LinearGradient(begin: Alignment.topRight, end: Alignment.bottomLeft, colors: [Color(0xFF0B1424), Color(0xFF0B4F57), Color(0xFF0F766E)]),
                  borderRadius: BorderRadius.vertical(bottom: Radius.circular(30)),
                ),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: [
                    Container(
                      width: 52,
                      height: 52,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: const LinearGradient(colors: [Color(0xFFFBBF24), AppColors.brandOrange]),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.5), width: 2),
                      ),
                      child: Text(name.trim().isEmpty ? '?' : name.trim().characters.first,
                          style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w900)),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(_greeting(context), style: const TextStyle(color: AppColors.onDarkSoft, fontSize: 12)),
                        Text(name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w900)),
                        const SizedBox(height: 4),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.14), borderRadius: BorderRadius.circular(20)),
                          child: Row(mainAxisSize: MainAxisSize.min, children: [
                            const Icon(Icons.campaign_rounded, size: 13, color: Color(0xFFFBBF24)),
                            const SizedBox(width: 4),
                            Text(context.tr('شريك إعلاني', 'Ad partner'), style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800)),
                          ]),
                        ),
                      ]),
                    ),
                    const NotificationBell(light: true),
                    const SizedBox(width: 6),
                    IconButton(
                      tooltip: context.tr('الحساب', 'Account'),
                      onPressed: _account,
                      style: IconButton.styleFrom(backgroundColor: Colors.white.withValues(alpha: 0.12)),
                      icon: const Icon(Icons.manage_accounts_outlined, color: Colors.white),
                    ),
                  ]),
                  const SizedBox(height: 18),
                  // Stat cards: a tap filters the list below
                  Row(children: [
                    _StatCard(label: context.tr('الكل', 'All'), value: ads.length, color: Colors.white, icon: Icons.layers_rounded,
                        selected: _filter == 'all', onTap: () => setState(() => _filter = 'all')),
                    const SizedBox(width: 8),
                    _StatCard(label: context.tr('بالمراجعة', 'Pending'), value: count('بانتظار المراجعة'), color: const Color(0xFFFBBF24), icon: Icons.hourglass_top_rounded,
                        selected: _filter == 'بانتظار المراجعة', onTap: () => setState(() => _filter = 'بانتظار المراجعة')),
                    const SizedBox(width: 8),
                    _StatCard(label: context.tr('منشورة', 'Live'), value: count('منشور'), color: const Color(0xFF34D399), icon: Icons.check_circle_rounded,
                        selected: _filter == 'منشور', onTap: () => setState(() => _filter = 'منشور')),
                    const SizedBox(width: 8),
                    _StatCard(label: context.tr('مرفوضة', 'Refused'), value: count('مرفوض'), color: const Color(0xFFF87171), icon: Icons.cancel_rounded,
                        selected: _filter == 'مرفوض', onTap: () => setState(() => _filter = 'مرفوض')),
                  ]),
                ]),
              ),
            ),
            if (_restricted)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(Gap.page, Gap.lg, Gap.page, 0),
                  child: Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(colors: [Color(0xFFFFFBEB), Colors.white]),
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(color: const Color(0xFFFCD34D)),
                    ),
                    child: Row(children: [
                      Container(
                        width: 42,
                        height: 42,
                        decoration: BoxDecoration(color: const Color(0xFFF59E0B), borderRadius: BorderRadius.circular(14)),
                        child: const Icon(Icons.gpp_maybe_rounded, color: Colors.white, size: 22),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(context.tr('حسابك مقيّد من إدارة المنصة', 'Your account is restricted'), style: AppText.h3.copyWith(fontSize: 14)),
                          const SizedBox(height: 2),
                          Text(context.tr('إعلاناتك مخفية عن السياح ولا يمكنك إرسال جديد. تواصل مع إدارة المنصة لرفع التقييد.',
                                  'Your ads are hidden and you cannot send new ones. Contact the platform team to lift it.'),
                              style: AppText.caption.copyWith(fontSize: 11.5, height: 1.4)),
                        ]),
                      ),
                    ]),
                  ),
                ),
              ),
            // ---- How it works
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(Gap.page, Gap.lg, Gap.page, 0),
                child: Reveal(child: _HowItWorks(onAdd: _add)),
              ),
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(Gap.page, Gap.xl, Gap.page, Gap.md),
                child: Row(children: [
                  Text(context.tr('إعلاناتي', 'My ads'), style: AppText.h2),
                  const SizedBox(width: 8),
                  AnimatedSwitcher(
                    duration: const Duration(milliseconds: 250),
                    child: StatusBadge(key: ValueKey('${_filter}_${shown.length}'), label: '${shown.length}', tone: Tone.primary, dense: true),
                  ),
                ]),
              ),
            ),
            if (_failed)
              SliverToBoxAdapter(child: Padding(padding: const EdgeInsets.symmetric(horizontal: Gap.page), child: ErrorState(onRetry: _load, compact: true)))
            else if (_ads == null)
              const SliverToBoxAdapter(child: Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator())))
            else if (shown.isEmpty)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: Gap.page),
                  child: EmptyState(
                    icon: Icons.campaign_outlined,
                    title: ads.isEmpty ? context.tr('لا توجد إعلانات بعد', 'No ads yet') : context.tr('لا توجد إعلانات بهذه الحالة', 'No ads with this status'),
                    message: ads.isEmpty
                        ? context.tr('اضغط «إعلان جديد» لإرسال أول إعلان لجهتك.', 'Tap "New ad" to send your first one.')
                        : context.tr('اختر حالة أخرى من البطاقات بالأعلى.', 'Pick another status above.'),
                    actionLabel: ads.isEmpty ? context.tr('إضافة إعلان', 'Add an ad') : null,
                    onAction: ads.isEmpty ? _add : null,
                    compact: true,
                  ),
                ),
              )
            else
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, 110),
                sliver: SliverList.separated(
                  itemCount: shown.length,
                  separatorBuilder: (_, __) => const SizedBox(height: Gap.md),
                  itemBuilder: (_, i) => Reveal(
                    key: ValueKey('${_filter}_${shown[i].event.id}'),
                    index: i,
                    child: _AdCard(ad: shown[i], onTap: () => _showAd(shown[i])),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  void _showAd(AdvertiserAd ad) => showAppSheet<void>(context, builder: (_) => _AdDetails(ad: ad));
}

/// One stat in the hero: a glassy card; the chosen one is lit and filters the list.
class _StatCard extends StatelessWidget {
  const _StatCard({required this.label, required this.value, required this.color, required this.icon, required this.selected, required this.onTap});
  final String label;
  final int value;
  final Color color;
  final IconData icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Expanded(
        child: Pressable(
          child: GestureDetector(
            onTap: onTap,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 260),
              curve: Curves.easeOutCubic,
              padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
              decoration: BoxDecoration(
                color: selected ? Colors.white.withValues(alpha: 0.22) : Colors.white.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: selected ? color.withValues(alpha: 0.9) : Colors.white.withValues(alpha: 0.12), width: selected ? 1.5 : 1),
              ),
              child: Column(children: [
                Icon(icon, size: 16, color: color),
                const SizedBox(height: 4),
                TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0, end: value.toDouble()),
                  duration: const Duration(milliseconds: 700),
                  curve: Curves.easeOutCubic,
                  builder: (_, v, __) => Text('${v.round()}', style: TextStyle(color: color, fontSize: 20, fontWeight: FontWeight.w900, height: 1.1)),
                ),
                Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: AppColors.onDarkSoft, fontSize: 10.5, fontWeight: FontWeight.w700)),
              ]),
            ),
          ),
        ),
      );
}

/// Three steps of an ad's life, as a small strip under the hero.
class _HowItWorks extends StatelessWidget {
  const _HowItWorks({required this.onAdd});
  final VoidCallback onAdd;

  @override
  Widget build(BuildContext context) {
    Widget step(int n, IconData icon, String ar, String en, Color c) => Expanded(
          child: Column(children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(color: c.withValues(alpha: 0.12), shape: BoxShape.circle),
              child: Icon(icon, color: c, size: 20),
            ),
            const SizedBox(height: 6),
            Text('$n. ${context.tr(ar, en)}', textAlign: TextAlign.center, style: AppText.caption.copyWith(fontSize: 11, fontWeight: FontWeight.w800, color: AppColors.navy)),
          ]),
        );
    Widget line() => Expanded(
          child: Padding(
            padding: const EdgeInsets.only(bottom: 22),
            child: Container(height: 2, decoration: BoxDecoration(color: AppColors.border, borderRadius: BorderRadius.circular(2))),
          ),
        );
    return AppCard(
      onTap: onAdd,
      padding: const EdgeInsets.fromLTRB(12, 14, 12, 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          const Icon(Icons.tips_and_updates_rounded, size: 16, color: AppColors.brandOrange),
          const SizedBox(width: 6),
          Text(context.tr('كيف يصل إعلانك للسياح؟', 'How your ad reaches tourists'), style: AppText.h3.copyWith(fontSize: 14)),
        ]),
        const SizedBox(height: 12),
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          step(1, Icons.edit_note_rounded, 'أرسل الإعلان', 'Send it', AppColors.brandOrange),
          line(),
          step(2, Icons.fact_check_rounded, 'مراجعة الإدارة', 'Admin review', const Color(0xFFD97706)),
          line(),
          step(3, Icons.celebration_rounded, 'يظهر للسياح', 'Goes live', const Color(0xFF059669)),
        ]),
      ]),
    );
  }
}

/// An ad in the list: photo, status, title, type and city, dates and the Delni discount. A tap opens the details.
class _AdCard extends StatelessWidget {
  const _AdCard({required this.ad, required this.onTap});
  final AdvertiserAd ad;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final e = ad.event;
    final (tone, icon, label) = _statusLook(context, ad.status);
    return AppCard(
      padding: const EdgeInsets.all(10),
      onTap: onTap,
      child: Row(children: [
        Stack(children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(14),
            child: SizedBox(
              width: 96,
              height: 96,
              child: e.imageUrl.isEmpty
                  ? Container(color: AppColors.primarySoft, child: const Icon(Icons.campaign_rounded, color: AppColors.primary))
                  : DelniImage(e.imageUrl),
            ),
          ),
          if (ad.proposedDiscount > 0)
            PositionedDirectional(
              bottom: 6,
              start: 6,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(color: const Color(0xFFFBBF24), borderRadius: BorderRadius.circular(20)),
                child: Text('-${ad.proposedDiscount}%', textDirection: TextDirection.ltr,
                    style: const TextStyle(color: Color(0xFF0B1727), fontSize: 10, fontWeight: FontWeight.w900)),
              ),
            ),
        ]),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            StatusBadge(label: label, tone: tone, icon: icon, dense: true),
            const SizedBox(height: 6),
            Text(e.title, style: AppText.h3, maxLines: 1, overflow: TextOverflow.ellipsis),
            const SizedBox(height: 3),
            MetaItem(icon: Icons.category_rounded, text: [e.type, e.city].where((x) => x.trim().isNotEmpty).join(' · ')),
            const SizedBox(height: 2),
            MetaItem(icon: Icons.event_rounded, text: '${e.startDate} ← ${e.endDate}'),
          ]),
        ),
        const Icon(Icons.chevron_right_rounded, color: AppColors.mutedText), // mirrors itself in Arabic
      ]),
    );
  }
}

(Tone, IconData, String) _statusLook(BuildContext context, String status) => switch (status) {
      'منشور' => (Tone.success, Icons.check_circle_rounded, context.tr('منشور', 'Live')),
      'مرفوض' => (Tone.danger, Icons.cancel_rounded, context.tr('مرفوض', 'Refused')),
      _ => (Tone.warning, Icons.hourglass_top_rounded, context.tr('بانتظار المراجعة', 'Under review')),
    };

/// The details of one ad in a sheet: photo, the steps it went through, the event's data and the refusal reason.
class _AdDetails extends StatelessWidget {
  const _AdDetails({required this.ad});
  final AdvertiserAd ad;

  @override
  Widget build(BuildContext context) {
    final e = ad.event;
    final refused = ad.status == 'مرفوض';
    final live = ad.status == 'منشور';
    final reached = refused || live ? 3 : 2; // sent, under review, then live or refused
    Widget stage(int n, IconData icon, String text, Color c) {
      final done = n <= reached;
      return Expanded(
        child: Column(children: [
          AnimatedContainer(
            duration: Duration(milliseconds: 300 + n * 150),
            width: 34,
            height: 34,
            decoration: BoxDecoration(color: done ? c : AppColors.border, shape: BoxShape.circle),
            child: Icon(icon, size: 17, color: Colors.white),
          ),
          const SizedBox(height: 5),
          Text(text, textAlign: TextAlign.center, style: AppText.caption.copyWith(fontSize: 10.5, fontWeight: FontWeight.w800, color: done ? AppColors.navy : AppColors.mutedText)),
        ]),
      );
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: SizedBox(
            height: 150,
            width: double.infinity,
            child: e.imageUrl.isEmpty ? Container(color: AppColors.primarySoft, child: const Icon(Icons.campaign_rounded, size: 40, color: AppColors.primary)) : DelniImage(e.imageUrl),
          ),
        ),
        const SizedBox(height: Gap.md),
        Text(e.title, style: AppText.h2),
        const SizedBox(height: Gap.md),
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          stage(1, Icons.send_rounded, context.tr('أُرسل', 'Sent'), AppColors.brandOrange),
          stage(2, Icons.fact_check_rounded, context.tr('قيد المراجعة', 'In review'), const Color(0xFFD97706)),
          stage(3, refused ? Icons.close_rounded : Icons.celebration_rounded,
              refused ? context.tr('مرفوض', 'Refused') : context.tr('منشور للسياح', 'Live'), refused ? AppColors.destructive : const Color(0xFF059669)),
        ]),
        const SizedBox(height: Gap.md),
        if (e.type.isNotEmpty || e.city.isNotEmpty) InfoRow(icon: Icons.category_rounded, label: context.tr('النوع والمدينة', 'Type & city'), value: [e.type, e.city].where((x) => x.trim().isNotEmpty).join(' · ')),
        if (e.venue.isNotEmpty) InfoRow(icon: Icons.place_rounded, label: context.tr('المكان', 'Venue'), value: e.venue),
        InfoRow(icon: Icons.event_rounded, label: context.tr('الموعد', 'Dates'), value: '${e.startDate} ← ${e.endDate}'),
        if (ad.proposedDiscount > 0)
          InfoRow(icon: Icons.local_offer_rounded, label: context.tr('خصم رواد دلّني', 'Delni discount'), value: '${ad.proposedDiscount}%'),
        if (refused && ad.rejectionReason.isNotEmpty) ...[
          const SizedBox(height: Gap.sm),
          InlineMessage(text: context.tr('سبب الرفض: ${ad.rejectionReason}', 'Reason: ${ad.rejectionReason}')),
        ],
      ]),
    );
  }
}

/* ========================================================================== */
/* The ad form (same fields as the platform's, without the organiser part)    */
/* ========================================================================== */

class _Ticket {
  final name = TextEditingController();
  final price = TextEditingController();
  final capacity = TextEditingController();
  void dispose() {
    name.dispose();
    price.dispose();
    capacity.dispose();
  }
}

class AdFormScreen extends StatefulWidget {
  const AdFormScreen({super.key});

  @override
  State<AdFormScreen> createState() => _AdFormScreenState();
}

class _AdFormScreenState extends State<AdFormScreen> {
  final _title = TextEditingController();
  final _description = TextEditingController();
  final _venue = TextEditingController();
  final _maps = TextEditingController();
  final _discount = TextEditingController(text: '10');
  String _type = _eventTypes.first;
  String _city = '';
  DateTime? _start;
  DateTime? _end;
  TimeOfDay? _open;
  TimeOfDay? _close;
  String _closedDay = '';
  final List<String> _images = []; // data URLs, the first is the cover
  bool _tickets = false;
  final List<_Ticket> _ticketTypes = [_Ticket()];
  bool _sending = false;
  String? _error;

  @override
  void dispose() {
    for (final c in [_title, _description, _venue, _maps, _discount]) {
      c.dispose();
    }
    for (final t in _ticketTypes) {
      t.dispose();
    }
    super.dispose();
  }

  String _hm(TimeOfDay t) => '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';

  Future<void> _pickImages() async {
    try {
      final files = await ImagePicker().pickMultiImage(maxWidth: 1600, imageQuality: 80, limit: 4 - _images.length);
      for (final f in files.take(4 - _images.length)) {
        final bytes = await f.readAsBytes();
        final mime = f.name.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
        _images.add('data:$mime;base64,${base64Encode(bytes)}');
      }
      if (mounted) setState(() {});
    } catch (_) {
      if (mounted) setState(() => _error = context.tr('تعذر اختيار الصور', 'Could not pick the photos'));
    }
  }

  Future<void> _pickDate(bool start) async {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final first = start ? today : (_start ?? today);
    final picked = await showDatePicker(
      context: context,
      initialDate: (start ? _start : _end) ?? first,
      firstDate: first,
      lastDate: today.add(const Duration(days: 730)),
    );
    if (picked == null) return;
    setState(() {
      if (start) {
        _start = picked;
        if (_end != null && _end!.isBefore(picked)) _end = null;
      } else {
        _end = picked;
      }
    });
  }

  Future<void> _pickTime(bool open) async {
    final picked = await showTimePicker(context: context, initialTime: (open ? _open : _close) ?? TimeOfDay(hour: open ? 10 : 22, minute: 0));
    if (picked != null) setState(() => open ? _open = picked : _close = picked);
  }

  String? _validate() {
    final letters = RegExp(r'\p{L}{2,}', unicode: true);
    if (_title.text.trim().length < 3 || !letters.hasMatch(_title.text)) return context.tr('اكتب اسماً واضحاً للإعلان بالحروف', 'Write a clear title');
    if (_description.text.trim().length < 20) return context.tr('الوصف 20 حرفاً على الأقل', 'The description needs at least 20 characters');
    if (_city.isEmpty) return context.tr('اختر المدينة', 'Choose the city');
    if (_venue.text.trim().length < 2 || !letters.hasMatch(_venue.text)) return context.tr('اكتب اسم المكان بالحروف', 'Write the venue name');
    final maps = _maps.text.trim();
    if (maps.isNotEmpty && !RegExp(r'^https?://((www\.)?google\.[a-z.]+/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl/maps)', caseSensitive: false).hasMatch(maps)) {
      return context.tr('رابط الموقع يجب أن يكون رابطاً من خرائط Google', 'The location must be a Google Maps link');
    }
    if (_start == null || _end == null) return context.tr('اختر تاريخ البداية والنهاية', 'Choose the start and end dates');
    if (_end!.difference(_start!).inDays > 366) return context.tr('مدة العرض لا تتجاوز سنة واحدة', 'An ad lasts at most one year');
    if ((_open == null) != (_close == null)) return context.tr('اكتب وقت البدء ووقت الانتهاء معاً', 'Set both opening and closing times');
    if (_images.isEmpty) return context.tr('أضف صورة الغلاف', 'Add the cover photo');
    if (_tickets) {
      for (final t in _ticketTypes) {
        if (!letters.hasMatch(t.name.text)) return context.tr('اكتب اسم نوع التذكرة بالحروف، مثل: بالغ', 'Name each ticket type, e.g. Adult');
        final p = double.tryParse(normalizeDigits(t.price.text));
        if (p == null || p < 0 || p > 10000) return context.tr('سعر التذكرة رقم بين 0 و10000', 'Ticket price must be 0–10000');
        final c = int.tryParse(normalizeDigits(t.capacity.text));
        if (c == null || c < 1) return context.tr('عدد التذاكر في اليوم رقم صحيح من 1', 'Tickets per day must be 1 or more');
      }
      final names = _ticketTypes.map((t) => t.name.text.trim().toLowerCase()).toSet();
      if (names.length != _ticketTypes.length) return context.tr('اسم كل نوع تذكرة يجب أن يختلف عن الآخر', 'Each ticket type needs its own name');
      final d = int.tryParse(normalizeDigits(_discount.text)) ?? -1;
      if (d < _minDiscount || d > 100) return context.tr('الخصم لرواد دلّني بين $_minDiscount% و100%', 'The Delni discount is $_minDiscount%–100%');
    }
    return null;
  }

  Future<void> _submit() async {
    final error = _validate();
    if (error != null) {
      setState(() => _error = error);
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _sending = true;
      _error = null;
    });
    final body = <String, dynamic>{
      'title': _title.text.trim(),
      'event_type': _type,
      'description': _description.text.trim(),
      'city': _city,
      'venue_name': _venue.text.trim(),
      if (_maps.text.trim().isNotEmpty) 'google_maps_url': _maps.text.trim(),
      'start_date': isoDate(_start!),
      'end_date': isoDate(_end!),
      if (_open != null) 'opening_time': _hm(_open!),
      if (_close != null) 'closing_time': _hm(_close!),
      if (_closedDay.isNotEmpty) 'closed_day': _closedDay,
      'cover_image': _images.first,
      for (var i = 1; i < _images.length; i++) 'image_${i + 1}': _images[i],
      'sells_tickets': _tickets,
      if (_tickets) 'proposed_discount': int.parse(normalizeDigits(_discount.text)),
      if (_tickets)
        'ticket_types': [
          for (final t in _ticketTypes)
            {
              'name': t.name.text.trim(),
              'price': double.parse(normalizeDigits(t.price.text)),
              'capacity_per_day': int.parse(normalizeDigits(t.capacity.text)),
            },
        ],
    };
    final res = await ApiService.createAdvertiserAd(body);
    if (!mounted) return;
    setState(() => _sending = false);
    if (res.success) {
      showAppSnack(context, res.message.isNotEmpty ? res.message : context.tr('تم إرسال الإعلان للمراجعة بنجاح', 'Sent for review'), tone: Tone.success);
      Navigator.of(context).pop(true);
    } else {
      setState(() => _error = res.message);
    }
  }

  Widget _section(String title, IconData icon, List<Widget> children) => Padding(
        padding: const EdgeInsets.only(bottom: Gap.lg),
        child: AppCard(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [IconBubble(icon: icon, size: 34), const SizedBox(width: 8), Text(title, style: AppText.h3)]),
            const SizedBox(height: Gap.md),
            ...children,
          ]),
        ),
      );

  Widget _pickerTile(String label, String value, IconData icon, VoidCallback onTap) => Expanded(
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(14),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(borderRadius: BorderRadius.circular(14), border: Border.all(color: AppColors.border)),
            child: Row(children: [
              Icon(icon, size: 18, color: AppColors.primary),
              const SizedBox(width: 8),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(label, style: AppText.caption.copyWith(fontSize: 11)),
                  Text(value.isEmpty ? '—' : value, style: AppText.label),
                ]),
              ),
            ]),
          ),
        ),
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(context.tr('إعلان ترويجي جديد', 'New promotional ad'))),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(Gap.page, Gap.md, Gap.page, Gap.xxl),
        children: [
          InlineMessage(
            tone: Tone.neutral,
            icon: Icons.info_outline_rounded,
            text: context.tr('بيانات جهتك تُؤخذ من حسابك تلقائياً. يُراجع الإعلان من إدارة المنصة قبل نشره.',
                'Your organisation details come from your account. The ad is reviewed before it goes live.'),
          ),
          const SizedBox(height: Gap.lg),
          _section(context.tr('بيانات الإعلان', 'Ad details'), Icons.campaign_outlined, [
            AppTextField(label: context.tr('اسم العرض أو الفعالية', 'Title'), controller: _title, inputFormatters: [LengthLimitingTextInputFormatter(200)]),
            const SizedBox(height: Gap.md),
            Text(context.tr('نوع الفعالية', 'Type'), style: AppText.label),
            const SizedBox(height: 6),
            Wrap(spacing: 6, runSpacing: 6, children: [
              for (final t in _eventTypes)
                ChoiceChip(
                  label: Text(t),
                  selected: _type == t,
                  onSelected: (_) => setState(() => _type = t),
                  selectedColor: AppColors.primary,
                  labelStyle: TextStyle(color: _type == t ? Colors.white : AppColors.navy, fontWeight: FontWeight.w700, fontSize: 12),
                ),
            ]),
            const SizedBox(height: Gap.md),
            AppTextField(
              label: context.tr('الوصف', 'Description'),
              controller: _description,
              maxLines: 4,
              hint: context.tr('ما الذي ينتظر الزائر؟ (20 حرفاً على الأقل)', 'What awaits visitors? (20+ characters)'),
              inputFormatters: [LengthLimitingTextInputFormatter(3000)],
            ),
          ]),
          _section(context.tr('المكان والموعد', 'Place and dates'), Icons.place_outlined, [
            DropdownButtonFormField<String>(
              value: _city.isEmpty ? null : _city,
              isExpanded: true,
              decoration: InputDecoration(labelText: context.tr('المدينة', 'City')),
              items: [for (final c in libyaCityNames) DropdownMenuItem(value: c, child: Text(c))],
              onChanged: (v) => setState(() => _city = v ?? ''),
            ),
            const SizedBox(height: Gap.md),
            AppTextField(label: context.tr('المكان (القاعة أو الموقع)', 'Venue'), controller: _venue, inputFormatters: [LengthLimitingTextInputFormatter(200)]),
            const SizedBox(height: Gap.md),
            AppTextField(label: context.tr('رابط خرائط Google', 'Google Maps link'), controller: _maps, ltr: true, optional: true, keyboardType: TextInputType.url),
            const SizedBox(height: Gap.md),
            Row(children: [
              _pickerTile(context.tr('من', 'From'), _start == null ? '' : isoDate(_start!), Icons.event_rounded, () => _pickDate(true)),
              const SizedBox(width: 8),
              _pickerTile(context.tr('إلى', 'To'), _end == null ? '' : isoDate(_end!), Icons.event_available_rounded, () => _pickDate(false)),
            ]),
            const SizedBox(height: 8),
            Row(children: [
              _pickerTile(context.tr('يبدأ (اختياري)', 'Opens (optional)'), _open == null ? '' : _hm(_open!), Icons.schedule_rounded, () => _pickTime(true)),
              const SizedBox(width: 8),
              _pickerTile(context.tr('ينتهي (اختياري)', 'Closes (optional)'), _close == null ? '' : _hm(_close!), Icons.schedule_outlined, () => _pickTime(false)),
            ]),
            const SizedBox(height: Gap.md),
            DropdownButtonFormField<String>(
              value: _closedDay,
              isExpanded: true,
              decoration: InputDecoration(labelText: context.tr('يوم الإغلاق', 'Closed day')),
              items: [
                DropdownMenuItem(value: '', child: Text(context.tr('لا يوجد', 'None'))),
                for (final d in _weekDays) DropdownMenuItem(value: d, child: Text(d)),
              ],
              onChanged: (v) => setState(() => _closedDay = v ?? ''),
            ),
          ]),
          _section(context.tr('الصور', 'Photos'), Icons.photo_library_outlined, [
            Text(context.tr('حتى 4 صور، الأولى هي صورة الغلاف', 'Up to 4 photos; the first is the cover'), style: AppText.caption),
            const SizedBox(height: 8),
            Wrap(spacing: 8, runSpacing: 8, children: [
              for (var i = 0; i < _images.length; i++)
                Stack(children: [
                  ClipRRect(borderRadius: BorderRadius.circular(12), child: Image.memory(base64Decode(_images[i].split(',').last), width: 84, height: 84, fit: BoxFit.cover)),
                  if (i == 0)
                    PositionedDirectional(
                      bottom: 4,
                      start: 4,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(color: AppColors.brandOrange, borderRadius: BorderRadius.circular(8)),
                        child: Text(context.tr('الغلاف', 'Cover'), style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
                      ),
                    ),
                  PositionedDirectional(
                    top: 2,
                    end: 2,
                    child: InkWell(
                      onTap: () => setState(() => _images.removeAt(i)),
                      child: const CircleAvatar(radius: 12, backgroundColor: Colors.white, child: Icon(Icons.close_rounded, size: 15, color: AppColors.destructive)),
                    ),
                  ),
                ]),
              if (_images.length < 4)
                InkWell(
                  onTap: _pickImages,
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    width: 84,
                    height: 84,
                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(12), border: Border.all(color: AppColors.border, width: 1.5)),
                    child: const Icon(Icons.add_photo_alternate_outlined, color: AppColors.primary),
                  ),
                ),
            ]),
          ]),
          _section(context.tr('التذاكر والخصم', 'Tickets and discount'), Icons.confirmation_number_outlined, [
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              value: _tickets,
              onChanged: (v) => setState(() => _tickets = v),
              title: Text(context.tr('تُباع تذاكر للدخول', 'Sells entry tickets'), style: AppText.label),
              subtitle: Text(context.tr('بدونها يكون الدخول مجانياً', 'Otherwise entry is free'), style: AppText.caption),
            ),
            if (_tickets) ...[
              for (var i = 0; i < _ticketTypes.length; i++) ...[
                Row(children: [
                  Expanded(flex: 3, child: AppTextField(label: context.tr('النوع', 'Type'), controller: _ticketTypes[i].name, hint: context.tr('بالغ', 'Adult'))),
                  const SizedBox(width: 6),
                  Expanded(flex: 2, child: AppTextField(label: context.tr('السعر', 'Price'), controller: _ticketTypes[i].price, keyboardType: const TextInputType.numberWithOptions(decimal: true), ltr: true)),
                  const SizedBox(width: 6),
                  Expanded(flex: 2, child: AppTextField(label: context.tr('في اليوم', 'Per day'), controller: _ticketTypes[i].capacity, keyboardType: TextInputType.number, ltr: true)),
                  if (_ticketTypes.length > 1)
                    IconButton(
                      onPressed: () => setState(() => _ticketTypes.removeAt(i).dispose()),
                      icon: const Icon(Icons.remove_circle_outline, color: AppColors.destructive),
                    ),
                ]),
                const SizedBox(height: 8),
              ],
              if (_ticketTypes.length < 5)
                TextButton.icon(
                  onPressed: () => setState(() => _ticketTypes.add(_Ticket())),
                  icon: const Icon(Icons.add_rounded),
                  label: Text(context.tr('نوع تذكرة آخر', 'Another ticket type')),
                ),
              const SizedBox(height: 8),
              AppTextField(
                label: context.tr('نسبة الخصم لرواد دلّني (%)', 'Discount for Delni users (%)'),
                controller: _discount,
                keyboardType: TextInputType.number,
                ltr: true,
                helper: context.tr('بين $_minDiscount% و100%، مقابل عرض إعلانك في المنصة', '$_minDiscount%–100%, in return for the promotion'),
              ),
            ],
          ]),
          if (_error != null) ...[InlineMessage(text: _error!), const SizedBox(height: Gap.lg)],
          AppButton(label: context.tr('إرسال الإعلان للمراجعة', 'Send for review'), icon: Icons.send_rounded, loading: _sending, onPressed: _submit),
        ],
      ),
    );
  }
}
