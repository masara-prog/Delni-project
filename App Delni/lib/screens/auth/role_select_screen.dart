import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import '../../core/app_state.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/brand.dart';
import '../../widgets/common.dart';
import 'auth_widgets.dart';
import '../../widgets/motion.dart';
import 'login_screen.dart';

/// First screen: pick how to use Delni (tourist, guide, driver) or browse as a visitor.
class RoleSelectScreen extends StatefulWidget {
  const RoleSelectScreen({super.key});

  @override
  State<RoleSelectScreen> createState() => _RoleSelectScreenState();
}

class _RoleSelectScreenState extends State<RoleSelectScreen> {
  static const _photos = [
    'assets/images/hero-leptis.jpg',
    'assets/images/dest-ubari-gaberoun.jpg',
    'assets/images/dest-sabratha-theater.jpg',
    'assets/images/dest-ghadames-oasis.jpg',
    'assets/images/dest-jabal-akhdar.jpg',
  ];
  int _index = 0;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 5), (_) {
      // Respect the phone's "reduce motion" setting: the slideshow stays still
      if (mounted && !MediaQuery.disableAnimationsOf(context)) setState(() => _index = (_index + 1) % _photos.length);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  void _openLogin(AuthRole role) {
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => LoginScreen(role: role)));
  }

  void _enterAsGuest() {
    AppScope.read(context).signIn(UserSession(
      role: 'tourist',
      name: context.tr('زائر', 'Visitor'),
      isGuest: true,
    ));
  }

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.of(context).padding.bottom;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: AppColors.navy,
        body: Stack(
          fit: StackFit.expand,
          children: [
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 1200),
              // Each photo drifts slowly closer while it is shown (a gentle Ken Burns), unless motion is reduced
              child: TweenAnimationBuilder<double>(
                key: ValueKey(_index),
                tween: Tween(begin: 1.0, end: reduceMotion(context) ? 1.0 : 1.09),
                duration: const Duration(seconds: 7),
                curve: Curves.easeOut,
                builder: (_, scale, child) => Transform.scale(scale: scale, child: child),
                child: Image.asset(_photos[_index], fit: BoxFit.cover, width: double.infinity, height: double.infinity),
              ),
            ),
            const DecoratedBox(decoration: BoxDecoration(gradient: AppGradients.hero)),
            SafeArea(
              bottom: false,
              child: LayoutBuilder(
                builder: (context, constraints) => SingleChildScrollView(
                  child: ConstrainedBox(
                    constraints: BoxConstraints(minHeight: constraints.maxHeight),
                    child: IntrinsicHeight(
                      child: Column(
                        children: [
                          Padding(
                            padding: const EdgeInsets.fromLTRB(Gap.page, 12, Gap.page, 0),
                            child: Row(
                              children: [
                                const DelniMark(size: 38, framed: true),
                                const Spacer(),
                                const LanguagePill(light: true),
                              ],
                            ),
                          ),
                          const Spacer(),
                          Padding(
                            padding: const EdgeInsets.symmetric(horizontal: Gap.page),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Reveal(
                                  offset: 22,
                                  child: Text(
                                    context.tr('اكتشف ليبيا\nكما لم تعرفها من قبل', 'Discover Libya\nlike never before'),
                                    style: const TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w900, height: 1.25, letterSpacing: -0.5),
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Reveal(
                                  index: 1,
                                  child: Text(
                                    context.tr('كل ما تحتاجه لرحلتك في تطبيق واحد.', 'Everything for your trip in one app.'),
                                    style: const TextStyle(color: Colors.white70, fontSize: 12.5, height: 1.6, fontWeight: FontWeight.w600),
                                  ),
                                ),
                                const SizedBox(height: 10),
                                Row(
                                  children: List.generate(
                                    _photos.length,
                                    (i) => AnimatedContainer(
                                      duration: const Duration(milliseconds: 300),
                                      margin: const EdgeInsetsDirectional.only(end: 5),
                                      width: i == _index ? 18 : 6,
                                      height: 6,
                                      decoration: BoxDecoration(color: i == _index ? AppColors.desertSand : Colors.white38, borderRadius: BorderRadius.circular(10)),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 14),
                          // What is inside Delni: glass chips that glide by on their own
                          const Reveal(index: 2, child: _ServicesMarquee()),
                          const SizedBox(height: 16),
                          Reveal(
                            index: 3,
                            offset: 48,
                            child: Container(
                              width: double.infinity,
                              decoration: const BoxDecoration(
                                color: Colors.white,
                                borderRadius: BorderRadius.vertical(top: Radius.circular(30)),
                                boxShadow: [BoxShadow(color: Color(0x330F172A), blurRadius: 30, offset: Offset(0, -8))],
                              ),
                              padding: EdgeInsets.fromLTRB(Gap.page, 18, Gap.page, 10 + bottom),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  Text(context.tr('كيف تريد استخدام دلّني؟', 'How will you use Delni?'), style: AppText.h3),
                                  const SizedBox(height: 12),
                                  // The tourist is the main way in: a large card; the other accounts sit under it
                                  Reveal(index: 4, child: _TouristTile(onTap: () => _openLogin(AuthRole.tourist))),
                                  const SizedBox(height: 10),
                                  Row(
                                    children: [
                                      Expanded(child: Reveal(index: 5, child: _RoleTile(role: AuthRole.guide, subtitle: context.tr('رحلاتك ومسافروك', 'Trips & travellers'), tone: Tone.orange, onTap: () => _openLogin(AuthRole.guide)))),
                                      const SizedBox(width: 8),
                                      Expanded(child: Reveal(index: 6, child: _RoleTile(role: AuthRole.driver, subtitle: context.tr('مركبتك ومسارك', 'Vehicle & route'), tone: Tone.success, onTap: () => _openLogin(AuthRole.driver)))),
                                      const SizedBox(width: 8),
                                      Expanded(child: Reveal(index: 7, child: _RoleTile(role: AuthRole.advertiser, subtitle: context.tr('روّج لجهتك', 'Promote'), tone: Tone.warning, onTap: () => _openLogin(AuthRole.advertiser)))),
                                    ],
                                  ),
                                  const SizedBox(height: 6),
                                  Reveal(
                                    index: 8,
                                    child: TextButton.icon(
                                      onPressed: _enterAsGuest,
                                      icon: const Icon(Icons.explore_outlined, size: 18),
                                      label: Text(context.tr('تصفّح كزائر بدون حساب', 'Browse as a visitor')),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// The services of Delni as glass chips that glide sideways without end (still when motion is reduced).
class _ServicesMarquee extends StatefulWidget {
  const _ServicesMarquee();

  @override
  State<_ServicesMarquee> createState() => _ServicesMarqueeState();
}

class _ServicesMarqueeState extends State<_ServicesMarquee> with SingleTickerProviderStateMixin {
  final _scroll = ScrollController();
  late final Ticker _ticker = createTicker((_) {
    if (!_scroll.hasClients) return;
    final max = _scroll.position.maxScrollExtent;
    if (max <= 0 || _half <= 0) return;
    var next = _scroll.offset + 0.45;
    // the list holds the chips twice: once a whole copy has passed, jump back by one copy (looks the same)
    if (next >= _half || next >= max) next -= _half;
    _scroll.jumpTo(next.clamp(0.0, max));
  });
  double _half = 0;
  final _first = GlobalKey();

  static List<(IconData, String, String)> get _items => const [
        (Icons.wb_sunny_outlined, 'رحلات يومية', 'Day trips'),
        (Icons.date_range_rounded, 'رحلات متعددة الأيام', 'Multi-day trips'),
        (Icons.local_offer_outlined, 'عروض وخصومات', 'Offers'),
        (Icons.hotel_rounded, 'فنادق', 'Hotels'),
        (Icons.restaurant_rounded, 'مطاعم ومقاهٍ', 'Restaurants'),
        (Icons.local_mall_outlined, 'مولات', 'Malls'),
        (Icons.celebration_outlined, 'فعاليات', 'Events'),
        (Icons.beach_access_rounded, 'شواطئ وبحيرات', 'Beaches & lakes'),
        (Icons.diamond_outlined, 'حرف يدوية', 'Crafts'),
        (Icons.badge_outlined, 'مرشدون معتمدون', 'Licensed guides'),
      ];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final box = _first.currentContext?.findRenderObject() as RenderBox?;
      _half = box?.size.width ?? 0;
      if (_half > 0 && !reduceMotion(context)) _ticker.start();
    });
  }

  @override
  void dispose() {
    _ticker.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Widget _row(Key? key) => Row(
        key: key,
        children: [
          for (final it in _items)
            Container(
              margin: const EdgeInsetsDirectional.only(end: 8),
              padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.14),
                borderRadius: BorderRadius.circular(30),
                border: Border.all(color: Colors.white.withValues(alpha: 0.22)),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(it.$1, size: 15, color: AppColors.desertSand),
                  const SizedBox(width: 6),
                  Text(context.tr(it.$2, it.$3), style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w700)),
                ],
              ),
            ),
        ],
      );

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 34,
      child: ShaderMask(
        // the chips fade in and out at the screen edges
        blendMode: BlendMode.dstIn,
        shaderCallback: (r) => const LinearGradient(colors: [Colors.transparent, Colors.black, Colors.black, Colors.transparent], stops: [0, 0.06, 0.94, 1]).createShader(r),
        child: SingleChildScrollView(
          controller: _scroll,
          scrollDirection: Axis.horizontal,
          physics: const NeverScrollableScrollPhysics(),
          padding: const EdgeInsets.symmetric(horizontal: Gap.page),
          child: Row(children: [_row(_first), _row(null)]),
        ),
      ),
    );
  }
}

/// The tourist's way in: a teal card with a short promise and a moving arrow.
class _TouristTile extends StatelessWidget {
  final VoidCallback onTap;
  const _TouristTile({required this.onTap});

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(AppRadius.lg);
    return Pressable(
      scale: 0.98,
      child: Material(
        borderRadius: radius,
        clipBehavior: Clip.antiAlias,
        child: Ink(
          decoration: BoxDecoration(gradient: AppGradients.sea, borderRadius: radius, boxShadow: AppShadows.glow),
          child: InkWell(
            onTap: onTap,
            child: Stack(
              children: [
                PositionedDirectional(
                  end: -18,
                  bottom: -22,
                  child: Icon(Icons.travel_explore_rounded, size: 96, color: Colors.white.withValues(alpha: 0.08)),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(14, 13, 14, 13),
                  child: Row(
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.16), borderRadius: BorderRadius.circular(14)),
                        child: Icon(AuthRole.tourist.icon, color: Colors.white, size: 22),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(AuthRole.tourist.title(context), style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w800)),
                            const SizedBox(height: 1),
                            Text(context.tr('احجز الرحلات واستفد من العروض', 'Book trips and enjoy the offers'),
                                style: const TextStyle(color: AppColors.onDarkSoft, fontSize: 11.5, fontWeight: FontWeight.w600)),
                          ],
                        ),
                      ),
                      const _NudgeArrow(),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// An arrow in a white circle that nudges forward now and then, inviting a tap.
class _NudgeArrow extends StatefulWidget {
  const _NudgeArrow();

  @override
  State<_NudgeArrow> createState() => _NudgeArrowState();
}

class _NudgeArrowState extends State<_NudgeArrow> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1600));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!reduceMotion(context) && !_c.isAnimating) _c.repeat();
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final dir = Directionality.of(context) == TextDirection.rtl ? -1.0 : 1.0;
    return AnimatedBuilder(
      animation: _c,
      builder: (_, child) {
        // a quick nudge in the first third of each cycle, then rest
        final p = _c.value < 0.35 ? Curves.easeInOut.transform((_c.value / 0.35)) : 0.0;
        return Transform.translate(offset: Offset(dir * 4 * (p < 0.5 ? p * 2 : (1 - p) * 2), 0), child: child);
      },
      child: Container(
        width: 34,
        height: 34,
        decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
        child: const Icon(Icons.arrow_forward_rounded, color: AppColors.primary, size: 18),
      ),
    );
  }
}

/// A small account tile: icon, name and a short line.
class _RoleTile extends StatelessWidget {
  final AuthRole role;
  final String subtitle;
  final Tone tone;
  final VoidCallback onTap;

  const _RoleTile({required this.role, required this.subtitle, required this.tone, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(AppRadius.md);
    final (soft, strong) = toneColors(tone);
    return Pressable(
      scale: 0.96,
      child: Material(
        color: Colors.white,
        borderRadius: radius,
        child: InkWell(
          borderRadius: radius,
          onTap: onTap,
          child: Ink(
            decoration: BoxDecoration(borderRadius: radius, border: Border.all(color: AppColors.border.withValues(alpha: 0.8))),
            padding: const EdgeInsets.fromLTRB(8, 12, 8, 11),
            child: Column(
              children: [
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(color: soft, borderRadius: BorderRadius.circular(12)),
                  child: Icon(role.icon, color: strong, size: 19),
                ),
                const SizedBox(height: 7),
                FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Text(role.title(context), maxLines: 1, textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: AppColors.navy)),
                ),
                const SizedBox(height: 1),
                Text(subtitle, maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w600, color: AppColors.mutedText)),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
