import 'dart:async';
import 'dart:ui' show ImageFilter;
import 'package:flutter/material.dart';
import '../../api_service.dart';
import '../../core/app_state.dart';
import '../../core/content_translator.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/account_widgets.dart';
import '../../widgets/brand.dart';
import '../../widgets/cards.dart';
import '../../widgets/common.dart';
import '../../widgets/delni_image.dart';
import '../../widgets/states.dart';
import 'events_screens.dart';
import 'private_trip_screen.dart';
import 'tourist_shell.dart';
import '../../widgets/motion.dart';
import 'trip_details_screen.dart';

class HomeTab extends StatefulWidget {
  const HomeTab({super.key});

  @override
  State<HomeTab> createState() => _HomeTabState();
}

class _HomeTabState extends State<HomeTab> {
  String _type = 'all';
  String _query = '';
  final _search = TextEditingController();

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  /// Trips with a running or coming offer, the biggest discount first
  List<Trip> _offerTrips(List<Trip> trips) {
    final today = DateTime.now().toIso8601String().substring(0, 10);
    return trips.where((t) => t.activeOffer != null && t.activeOffer!.endDate.compareTo(today) >= 0).toList()
      ..sort((a, b) => b.activeOffer!.discount.compareTo(a.activeOffer!.discount));
  }

  void _openTrip(Trip t) => Navigator.of(context).push(MaterialPageRoute(builder: (_) => TripDetailsScreen(trip: t)));

  List<Trip> _filtered(List<Trip> trips) {
    final q = _query.trim();
    return trips.where((t) {
      if (_type != 'all' && t.type != _type) return false;
      if (q.isEmpty) return true;
      return t.title.contains(q) ||
          t.departureCity.contains(q) ||
          t.destinations.any((d) => d.contains(q)) ||
          t.title.toLowerCase().contains(q.toLowerCase());
    }).toList();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final catalog = state.catalog;
    return ListenableBuilder(
      listenable: catalog,
      builder: (context, _) {
        final trips = catalog.trips;
        return RefreshIndicator(
          onRefresh: catalog.load,
          child: CustomScrollView(
            slivers: [
              SliverToBoxAdapter(child: Reveal(child: _Header(session: state.session))),
              if (catalog.failed && !catalog.loading)
                SliverToBoxAdapter(child: OfflineBanner(onRetry: catalog.load, busy: catalog.loading)),
              SliverToBoxAdapter(child: Reveal(index: 1, child: _SearchCard(controller: _search, onChanged: (v) => setState(() => _query = v)))),
              if (_query.trim().isEmpty) ...[
                SliverToBoxAdapter(child: Reveal(index: 2, child: _Categories(onTap: (section) => openExplore(context, section)))),
                // Trip offers and events in one section
                SliverToBoxAdapter(
                  child: Reveal(
                    index: 3,
                    child: _PromoHub(
                      trips: trips == null ? const [] : _offerTrips(trips),
                      events: (catalog.events ?? []).where((e) => e.showOnHome).toList(),
                      onTrip: _openTrip,
                    ),
                  ),
                ),
                if (trips == null)
                  SliverToBoxAdapter(
                    child: catalog.loading || !catalog.failed
                        ? const SizedBox(
                            height: 240,
                            child: Padding(
                              padding: EdgeInsets.symmetric(horizontal: Gap.page),
                              child: SkeletonBox(height: 220, radius: AppRadius.xl),
                            ),
                          )
                        : ErrorState(onRetry: catalog.load, compact: true),
                  )
                else ...[
                  SliverToBoxAdapter(child: Reveal(index: 4, child: _PrivateTripBanner())),
                ],
              ],
              // Search results only: the home page no longer lists open trips or guides
              if (_query.trim().isNotEmpty) ..._tripList(context, catalog),
              const SliverToBoxAdapter(child: SizedBox(height: 28)),
            ],
          ),
        );
      },
    );
  }

  List<Widget> _tripList(BuildContext context, CatalogStore catalog) {
    final trips = catalog.trips;
    if (trips == null) return const [];
    final searching = _query.trim().isNotEmpty;
    final filtered = _filtered(trips);
    final shown = searching ? filtered : filtered.take(4).toList();
    return [
      SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(Gap.page, Gap.xl, Gap.page, Gap.md),
          child: SectionHeader(
            title: searching ? context.tr('نتائج البحث', 'Search results') : context.tr('رحلات متاحة للحجز', 'Trips open for booking'),
            subtitle: context.tr('${filtered.length} رحلة', '${filtered.length} trips'),
            actionLabel: searching || filtered.length <= 4 ? null : context.tr('عرض الكل', 'See all'),
            onAction: () => openExplore(context, 0),
          ),
        ),
      ),
      SliverToBoxAdapter(
        child: ChoiceChipsRow<String>(
          options: [
            ('all', context.tr('الكل', 'All')),
            ('daily', context.tr('رحلات يومية', 'Day trips')),
            ('weekly', context.tr('رحلات متعددة الأيام', 'Multi-day trips')),
          ],
          selected: _type,
          onSelected: (v) => setState(() => _type = v),
        ),
      ),
      const SliverToBoxAdapter(child: SizedBox(height: Gap.md)),
      if (shown.isEmpty)
        SliverToBoxAdapter(
          child: EmptyState(
            compact: true,
            icon: Icons.travel_explore_rounded,
            title: context.tr('لا توجد رحلات مطابقة', 'No matching trips'),
            message: searching
                ? context.tr('جرّب كلمة بحث أخرى أو غيّر نوع الرحلة.', 'Try another search or trip type.')
                : context.tr('لا توجد رحلات متاحة حالياً، تابعنا قريباً.', 'No trips are open right now. Check back soon.'),
          ),
        )
      else
        SliverPadding(
          padding: const EdgeInsets.symmetric(horizontal: Gap.page),
          sliver: SliverList.separated(
            itemCount: shown.length,
            separatorBuilder: (_, __) => const SizedBox(height: Gap.lg),
            itemBuilder: (_, i) => Reveal(index: i, child: TripCard(trip: shown[i], onTap: () => _openTrip(shown[i]))),
          ),
        ),
    ];
  }
}

class _Header extends StatelessWidget {
  final UserSession? session;
  const _Header({required this.session});

  @override
  Widget build(BuildContext context) {
    final guest = session?.isGuest ?? true;
    final firstName = guest ? '' : (session?.name.trim().split(RegExp(r'\s+')).first ?? '');
    final greeting = context.timeGreeting;
    return SafeArea(
      bottom: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(Gap.page, 12, Gap.page, 0),
        child: Row(
          children: [
            const DelniMark(size: 44),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // English mode: the name in Latin letters (display only; the account keeps the name as typed)
                  FutureBuilder<String>(
                    initialData: context.isAr ? firstName : (ContentTranslator.cached(firstName) ?? firstName),
                    future: context.isAr || firstName.isEmpty || ContentTranslator.cached(firstName) != null
                        ? Future.value(context.isAr ? firstName : (ContentTranslator.cached(firstName) ?? firstName))
                        : ContentTranslator.text(firstName, ApiService.baseUrl),
                    builder: (context, snap) {
                      final name = snap.data ?? firstName;
                      return Text(
                        name.isEmpty ? greeting : (context.isAr ? '$greeting، $name' : '$greeting, $name'),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: AppText.h3.copyWith(fontSize: 16),
                      );
                    },
                  ),
                  Text(
                    guest ? context.tr('أنت تتصفح كزائر', 'You are browsing as a visitor') : context.tr('إلى أين وجهتك القادمة؟', 'Where to next?'),
                    style: AppText.caption,
                  ),
                ],
              ),
            ),
            if (!guest) const NotificationBell(),
          ],
        ),
      ),
    );
  }
}

/// Bright Libya photos that cross-fade with a slow zoom (the platform's home slideshow).
class _LibyaSlideshow extends StatefulWidget {
  const _LibyaSlideshow();

  @override
  State<_LibyaSlideshow> createState() => _LibyaSlideshowState();
}

class _LibyaSlideshowState extends State<_LibyaSlideshow> {
  static const _slides = [
    'assets/images/libya-sabratha-turquoise-sea.jpg',
    'assets/images/libya-ubari-palm-lake.jpg',
    'assets/images/libya-nalut-red-sky.jpg',
    'assets/images/libya-ghadames-palms.jpg',
    'assets/images/libya-leptis-aerial-green.jpg',
    'assets/images/libya-acacus-rocks.jpg',
  ];
  int _index = 0;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 5), (_) {
      // Respect the phone's "reduce motion" setting: the slideshow stays still
      if (mounted && !MediaQuery.disableAnimationsOf(context)) setState(() => _index = (_index + 1) % _slides.length);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 1200),
      child: TweenAnimationBuilder<double>(
        key: ValueKey(_index),
        tween: Tween(begin: 1.0, end: 1.12),
        duration: const Duration(seconds: 6),
        curve: Curves.easeOut,
        builder: (_, scale, child) => Transform.scale(scale: scale, child: child),
        child: Image.asset(_slides[_index], fit: BoxFit.cover, width: double.infinity, height: double.infinity, cacheWidth: 900),
      ),
    );
  }
}

/// The hero: Libya photos that cross-fade, the title on them, and a white search bar floating half over the photo.
class _SearchCard extends StatelessWidget {
  final TextEditingController controller;
  final ValueChanged<String> onChanged;

  const _SearchCard({required this.controller, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(Gap.page, Gap.lg, Gap.page, 0),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            height: 196,
            margin: const EdgeInsets.only(bottom: 28),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(28),
              boxShadow: const [BoxShadow(color: Color(0x290B1424), blurRadius: 28, offset: Offset(0, 14), spreadRadius: -10)],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(28),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  const _LibyaSlideshow(),
                  const DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [Color(0x1A0B1424), Color(0x000B1424), Color(0xCC0B1424)],
                        stops: [0, 0.35, 1],
                      ),
                    ),
                  ),
                  PositionedDirectional(
                    top: 14,
                    start: 14,
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(20),
                      child: BackdropFilter(
                        filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                          color: Colors.white.withValues(alpha: 0.18),
                          child: Row(mainAxisSize: MainAxisSize.min, children: [
                            const Icon(Icons.auto_awesome_rounded, size: 12, color: AppColors.desertSand),
                            const SizedBox(width: 5),
                            Text(context.tr('ليبيا بعيون ليبية', 'Libya through Libyan eyes'),
                                style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w800)),
                          ]),
                        ),
                      ),
                    ),
                  ),
                  PositionedDirectional(
                    start: 18,
                    end: 18,
                    bottom: 40,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          context.tr('إلى أين في ليبيا؟', 'Where to in Libya?'),
                          style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w900, height: 1.15, letterSpacing: -0.3),
                        ),
                        const SizedBox(height: 3),
                        Text(
                          context.tr('من لبدة وصبراتة إلى غدامس وأكاكوس', 'From Leptis and Sabratha to Ghadames and Acacus'),
                          style: const TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          // floating search bar
          PositionedDirectional(
            start: 14,
            end: 14,
            bottom: 0,
            child: Container(
              height: 54,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                boxShadow: const [
                  BoxShadow(color: Color(0x1F0B1424), blurRadius: 22, offset: Offset(0, 10), spreadRadius: -6),
                  BoxShadow(color: Color(0x0D0B1424), blurRadius: 3, offset: Offset(0, 1)),
                ],
              ),
              child: Row(
                children: [
                  const SizedBox(width: 6),
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(color: AppColors.primarySoft, borderRadius: BorderRadius.circular(13)),
                    child: const Icon(Icons.search_rounded, color: AppColors.primary, size: 21),
                  ),
                  Expanded(
                    child: TextField(
                      controller: controller,
                      onChanged: onChanged,
                      textInputAction: TextInputAction.search,
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: AppColors.navy),
                      decoration: InputDecoration(
                        isDense: true,
                        filled: false,
                        hintText: context.tr('ابحث عن رحلة أو مدينة أو وجهة', 'Search a trip, city or destination'),
                        hintStyle: const TextStyle(fontSize: 13, color: Color(0xFF94A3B8), fontWeight: FontWeight.w600),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 10, vertical: 12),
                        border: InputBorder.none,
                        enabledBorder: InputBorder.none,
                        focusedBorder: InputBorder.none,
                      ),
                    ),
                  ),
                  if (controller.text.isNotEmpty)
                    IconButton(
                      tooltip: context.tr('مسح البحث', 'Clear search'),
                      icon: const Icon(Icons.close_rounded, size: 19, color: AppColors.mutedText),
                      onPressed: () {
                        controller.clear();
                        onChanged('');
                      },
                    )
                  else
                    const SizedBox(width: 10),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// The sections of the app as photo cards: each photo shows the section itself (the Acacus mountains,
/// Cyrene's temple of Apollo, a hotel room, a Libyan table, a guide with travellers), with how many items it holds.
class _Categories extends StatelessWidget {
  final ValueChanged<int> onTap;
  const _Categories({required this.onTap});

  @override
  Widget build(BuildContext context) {
    final catalog = AppScope.of(context).catalog;
    return ListenableBuilder(
      listenable: catalog,
      builder: (context, _) {
        String count(List? l, String ar, String en) => l == null || l.isEmpty ? context.tr('استكشف', 'Explore') : context.tr('${l.length} $ar', '${l.length} $en');
        final items = [
          (
            'assets/images/libya-acacus-rocks.jpg',
            context.tr('الرحلات', 'Trips'),
            count(catalog.trips, 'رحلة', 'trips'),
            Icons.route_rounded,
            AppColors.primary,
            0,
          ),
          (
            'assets/images/dest-cyrene-apollo.jpg',
            context.tr('المعالم', 'Landmarks'),
            count(catalog.places, 'معلم', 'landmarks'),
            Icons.account_balance_rounded,
            const Color(0xFFB45309),
            1,
          ),
          (
            'assets/images/ai_hotel.jpg',
            context.tr('الفنادق', 'Hotels'),
            count(catalog.hotels, 'فندق', 'hotels'),
            Icons.hotel_rounded,
            const Color(0xFF0369A1),
            2,
          ),
          (
            'assets/images/ai_food.jpg',
            context.tr('المطاعم', 'Dining'),
            count(catalog.restaurants, 'مطعم', 'places'),
            Icons.restaurant_rounded,
            AppColors.brandOrange,
            3,
          ),
          (
            'assets/images/ai_city.jpg',
            context.tr('المولات', 'Malls'),
            count(catalog.malls, 'مول', 'malls'),
            Icons.local_mall_rounded,
            const Color(0xFF7C3AED),
            4,
          ),
          (
            'assets/images/8702d47f-212d-4558-84f1-333597168a7c.jpg',
            context.tr('المرشدون', 'Guides'),
            count(catalog.guides, 'مرشد', 'guides'),
            Icons.badge_rounded,
            const Color(0xFF047857),
            7,
          ),
          ('assets/images/dest-sabratha-coast.jpg', context.tr('الشواطئ', 'Beaches'), context.tr('وبحيرات الجنوب', '& lakes'), Icons.beach_access_rounded,
              const Color(0xFF0284C7), 5),
          ('assets/images/dest-ghadames-alleys.jpg', context.tr('الحرف', 'Crafts'), context.tr('تراث ليبي', 'Libyan heritage'),
              Icons.handshake_outlined, const Color(0xFF9A3412), 6),
        ];
        return Padding(
          padding: const EdgeInsets.fromLTRB(Gap.page, Gap.xl, Gap.page, 0),
          child: GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            padding: EdgeInsets.zero,
            itemCount: items.length,
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 4, mainAxisSpacing: 14, crossAxisSpacing: 8, mainAxisExtent: 96),
            itemBuilder: (_, i) {
              final c = items[i];
              return _CategoryTile(
                image: c.$1,
                title: c.$2,
                subtitle: c.$3,
                icon: c.$4,
                color: c.$5,
                index: i,
                onTap: () => onTap(c.$6),
              );
            },
          ),
        );
      },
    );
  }
}

/// One section: a soft rounded square with a small photo behind a coloured glaze and the icon, the name and the count.
class _CategoryTile extends StatefulWidget {
  final String image;
  final String title;
  final String subtitle;
  final IconData icon;
  final Color color;
  final int index;
  final VoidCallback onTap;
  const _CategoryTile({required this.image, required this.title, required this.subtitle, required this.icon, required this.color, required this.index, required this.onTap});

  @override
  State<_CategoryTile> createState() => _CategoryTileState();
}

class _CategoryTileState extends State<_CategoryTile> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final c = widget.color;
    final tile = Column(
      children: [
        AnimatedScale(
          scale: _pressed ? 0.9 : 1,
          duration: const Duration(milliseconds: 140),
          curve: Curves.easeOut,
          child: Container(
            width: 58,
            height: 58,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(19),
              boxShadow: [BoxShadow(color: c.withValues(alpha: 0.30), blurRadius: 14, offset: const Offset(0, 7), spreadRadius: -6)],
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(19),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  Image.asset(widget.image, fit: BoxFit.cover, cacheWidth: 180),
                  DecoratedBox(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [c.withValues(alpha: 0.78), Color.lerp(c, const Color(0xFF0B1424), 0.45)!.withValues(alpha: 0.88)],
                      ),
                    ),
                  ),
                  Icon(widget.icon, color: Colors.white, size: 24),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 7),
        Text(widget.title,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.center,
            style: const TextStyle(color: AppColors.navy, fontSize: 11.5, fontWeight: FontWeight.w800, height: 1.2)),
        Text(widget.subtitle,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textAlign: TextAlign.center,
            style: const TextStyle(color: AppColors.mutedText, fontSize: 9.5, fontWeight: FontWeight.w600, height: 1.3)),
      ],
    );
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: Duration(milliseconds: 360 + widget.index * 60),
      curve: Curves.easeOutCubic,
      builder: (_, v, child) => Opacity(opacity: v, child: Transform.translate(offset: Offset(0, 14 * (1 - v)), child: child)),
      child: Semantics(
        button: true,
        label: '${widget.title}، ${widget.subtitle}',
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: (_) => setState(() => _pressed = true),
          onTapCancel: () => setState(() => _pressed = false),
          onTapUp: (_) => setState(() => _pressed = false),
          onTap: widget.onTap,
          child: tile,
        ),
      ),
    );
  }
}

class _PrivateTripBanner extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(Gap.page, Gap.xl, Gap.page, 0),
      child: Material(
        color: Colors.transparent,
        child: Pressable(scale: 0.98, child: InkWell(
          borderRadius: BorderRadius.circular(AppRadius.xl),
          onTap: () => openPrivateTripRequest(context),
          child: Ink(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppRadius.xl),
              gradient: const LinearGradient(colors: [AppColors.navy, AppColors.primary]),
              boxShadow: AppShadows.card,
            ),
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Row(
                children: [
                  Container(
                    width: 54,
                    height: 54,
                    decoration: BoxDecoration(color: AppColors.gold.withValues(alpha: 0.18), borderRadius: BorderRadius.circular(16)),
                    child: const Icon(Icons.auto_awesome_rounded, color: AppColors.gold, size: 28),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(context.tr('رحلة خاصة VIP', 'Private VIP trip'),
                            style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w900)),
                        const SizedBox(height: 2),
                        Text(
                          context.tr('اختر المعالم والتاريخ، وتصمم لك الإدارة البرنامج والتسعيرة.',
                              'Pick the landmarks and date — the team designs your program and price.'),
                          style: const TextStyle(color: Colors.white70, fontSize: 12, height: 1.5, fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: const BoxDecoration(color: Colors.white, shape: BoxShape.circle),
                    child: Icon(Icons.arrow_forward_rounded, color: AppColors.primary, size: 18),
                  ),
                ],
              ),
            ),
          ),
        )),
      ),
    );
  }
}


/// «عروض وفعاليات»: trip offers and approved events in one section. A small segmented switch on top
/// (الكل / عروض الرحلات / فعاليات), then one card at a time that moves on by itself (paused while touched,
/// still when motion is reduced), with a progress bar under it. The close button hides it for this session.
class _PromoHub extends StatefulWidget {
  final List<Trip> trips;
  final List<DelniEvent> events;
  final void Function(Trip) onTrip;
  const _PromoHub({required this.trips, required this.events, required this.onTrip});
  static bool hidden = false;

  @override
  State<_PromoHub> createState() => _PromoHubState();
}

class _Promo {
  final Trip? trip;
  final DelniEvent? event;
  const _Promo.trip(Trip t) : trip = t, event = null;
  const _Promo.event(DelniEvent e) : event = e, trip = null;
}

class _PromoHubState extends State<_PromoHub> with SingleTickerProviderStateMixin {
  final _page = PageController(viewportFraction: 0.8);
  late final AnimationController _clock = AnimationController(vsync: this, duration: const Duration(milliseconds: 5000));
  String _tab = 'all';
  int _index = 0;

  @override
  void initState() {
    super.initState();
    _clock.addStatusListener((s) {
      if (s != AnimationStatus.completed || !mounted || !_page.hasClients) return;
      final n = _items.length;
      if (n < 2) return;
      _page.animateToPage((_index + 1) % n, duration: const Duration(milliseconds: 600), curve: Curves.easeOutCubic);
    });
  }

  @override
  void dispose() {
    _clock.dispose();
    _page.dispose();
    super.dispose();
  }

  List<_Promo> get _items {
    final t = widget.trips.map(_Promo.trip).toList();
    final e = widget.events.map(_Promo.event).toList();
    if (_tab == 'trips') return t;
    if (_tab == 'events') return e;
    final out = <_Promo>[];
    for (var k = 0; k < t.length || k < e.length; k++) {
      if (k < t.length) out.add(t[k]);
      if (k < e.length) out.add(e[k]);
    }
    return out;
  }

  void _run() {
    if (reduceMotion(context) || _items.length < 2) {
      _clock.stop();
      return;
    }
    _clock.forward(from: 0);
  }

  void _setTab(String v) {
    if (v == _tab) return;
    setState(() {
      _tab = v;
      _index = 0;
    });
    if (_page.hasClients) _page.jumpToPage(0);
    WidgetsBinding.instance.addPostFrameCallback((_) => mounted ? _run() : null);
  }

  static int _days(String iso) {
    final d = DateTime.tryParse(iso);
    if (d == null) return -999;
    final n = DateTime.now().toUtc().add(const Duration(hours: 2));
    return DateTime(d.year, d.month, d.day).difference(DateTime(n.year, n.month, n.day)).inDays;
  }

  static const _months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  static const _monthsEn = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  @override
  Widget build(BuildContext context) {
    if (_PromoHub.hidden || (widget.trips.isEmpty && widget.events.isEmpty)) return const SizedBox.shrink();
    final items = _items;
    if (!_clock.isAnimating && items.length > 1) WidgetsBinding.instance.addPostFrameCallback((_) => mounted && !_clock.isAnimating ? _run() : null);
    final tabs = [
      ('all', context.tr('الكل', 'All'), Icons.apps_rounded),
      if (widget.trips.isNotEmpty) ('trips', context.tr('عروض', 'Offers'), Icons.local_offer_rounded),
      if (widget.events.isNotEmpty) ('events', context.tr('فعاليات', 'Events'), Icons.celebration_rounded),
    ];
    final w = MediaQuery.sizeOf(context).width;
    return Padding(
      padding: const EdgeInsets.only(top: Gap.xl),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Gap.page),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(children: [
                        Text(context.tr('عروض وفعاليات', 'Offers & events'), style: AppText.h2.copyWith(fontSize: 19)),
                        const SizedBox(width: 6),
                        const Icon(Icons.auto_awesome_rounded, size: 16, color: AppColors.brandOrange),
                      ]),
                      const SizedBox(height: 2),
                      Text(context.tr('خصومات حصرية لرواد دلّني وما يحدث في ليبيا', "Delni-only deals and what's on in Libya"),
                          style: AppText.caption.copyWith(fontSize: 11.5)),
                    ],
                  ),
                ),
                IconButton(
                  tooltip: context.tr('إخفاء', 'Hide'),
                  visualDensity: VisualDensity.compact,
                  style: IconButton.styleFrom(backgroundColor: AppColors.muted),
                  onPressed: () => setState(() => _PromoHub.hidden = true),
                  icon: const Icon(Icons.close_rounded, size: 16, color: AppColors.mutedText),
                ),
              ],
            ),
          ),
          if (tabs.length > 2) ...[
            const SizedBox(height: 12),
            SizedBox(
              height: 34,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: Gap.page),
                itemCount: tabs.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (_, i) {
                  final t = tabs[i];
                  final on = _tab == t.$1;
                  return Pressable(
                    scale: 0.95,
                    child: GestureDetector(
                      onTap: () => _setTab(t.$1),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 240),
                        curve: Curves.easeOutCubic,
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        decoration: BoxDecoration(
                          color: on ? AppColors.navy : Colors.white,
                          borderRadius: BorderRadius.circular(17),
                          border: Border.all(color: on ? AppColors.navy : AppColors.border),
                        ),
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          Icon(t.$3, size: 14, color: on ? AppColors.desertSand : AppColors.mutedText),
                          const SizedBox(width: 6),
                          Text(t.$2, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: on ? Colors.white : AppColors.navy)),
                        ]),
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
          const SizedBox(height: 14),
          SizedBox(
            height: 310,
            child: Listener(
              onPointerDown: (_) => _clock.stop(),
              onPointerUp: (_) => _run(),
              onPointerCancel: (_) => _run(),
              child: PageView.builder(
                key: ValueKey(_tab),
                controller: _page,
                padEnds: false,
                itemCount: items.length,
                onPageChanged: (i) {
                  setState(() => _index = i);
                  _run();
                },
                itemBuilder: (context, i) => AnimatedBuilder(
                  animation: Listenable.merge([_page, _clock]),
                  builder: (context, _) {
                    var off = i == _index ? 0.0 : 1.0;
                    if (_page.hasClients && _page.position.haveDimensions) off = ((_page.page ?? 0) - i).clamp(-1.0, 1.0);
                    final d = off.abs();
                    final zoom = reduceMotion(context) || i != _index ? 0.0 : _clock.value;
                    return Padding(
                      padding: EdgeInsetsDirectional.only(start: i == 0 ? Gap.page : 6, end: i == items.length - 1 ? Gap.page : 6),
                      child: Transform.scale(
                        scale: 1 - 0.05 * d,
                        alignment: Alignment.bottomCenter,
                        child: _card(context, items[i], shift: off, zoom: zoom, width: w),
                      ),
                    );
                  },
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _card(BuildContext context, _Promo p, {double shift = 0, double zoom = 0, double width = 390}) {
    final ar = context.isAr;
    final t = p.trip, e = p.event;
    final image = t != null ? t.imageUrl : (e!.photos.isNotEmpty ? e.photos.first : '');
    final title = t?.title ?? e!.title;
    final discount = t != null ? t.activeOffer!.discount : e!.discount;
    final kindIcon = t != null ? Icons.airport_shuttle_rounded : eventTypeIcon(e!.type);
    final kind = t != null
        ? (t.isWeekly ? context.tr('رحلة متعددة الأيام', 'Multi-day trip') : context.tr('رحلة يومية', 'Day trip'))
        : (e!.type.isEmpty ? context.tr('فعالية', 'Event') : e.type);
    String status;
    Color statusColor;
    if (t != null) {
      final o = t.activeOffer!;
      final left = _days(o.endDate), start = _days(o.startDate);
      statusColor = AppColors.brandOrange;
      status = o.startDate.isNotEmpty && start > 0
          ? context.tr('يبدأ العرض قريباً', 'Offer starts soon')
          : left <= 0
              ? context.tr('آخر يوم للعرض', 'Last day')
              : context.tr('العرض ينتهي بعد $left ${left <= 10 ? 'أيام' : 'يوماً'}', 'Ends in $left days');
    } else {
      final start = _days(e!.startDate), end = _days(e.endDate);
      final on = start <= 0 && end >= 0;
      statusColor = on ? AppColors.accent : AppColors.primaryMid;
      status = on
          ? context.tr('يحدث الآن', 'On now')
          : start == 1
              ? context.tr('غداً', 'Tomorrow')
              : context.tr('بعد $start ${start <= 10 ? 'أيام' : 'يوماً'}', 'In $start days');
    }
    final date = e == null ? null : DateTime.tryParse(e.startDate);
    final radius = BorderRadius.circular(28);
    return Pressable(
      scale: 0.97,
      child: Material(
        borderRadius: radius,
        clipBehavior: Clip.antiAlias,
        color: AppColors.navy,
        elevation: 0,
        child: InkWell(
          onTap: () => t != null
              ? widget.onTrip(t)
              : Navigator.of(context).push(MaterialPageRoute(builder: (_) => EventDetailsScreen(event: e!))),
          child: Stack(
            fit: StackFit.expand,
            children: [
              ClipRect(
                child: Transform.translate(
                  offset: Offset(shift * 60, 0),
                  child: Transform.scale(scale: 1.14 + 0.08 * zoom, child: DelniImage(image, fit: BoxFit.cover)),
                ),
              ),
              const DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [Color(0x59000000), Color(0x00000000), Color(0x330B1424), Color(0xE60B1424)],
                    stops: [0, 0.3, 0.55, 1],
                  ),
                ),
              ),
              // top: a calendar leaf for events, the trip kind for offers
              PositionedDirectional(
                top: 14,
                start: 14,
                child: date != null
                    ? Container(
                        width: 52,
                        padding: const EdgeInsets.only(bottom: 6),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(14),
                          boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 12, offset: Offset(0, 4))],
                        ),
                        child: Column(mainAxisSize: MainAxisSize.min, children: [
                          Container(
                            height: 18,
                            alignment: Alignment.center,
                            decoration: const BoxDecoration(
                              color: AppColors.brandOrange,
                              borderRadius: BorderRadius.vertical(top: Radius.circular(14)),
                            ),
                            child: Text(ar ? _months[date.month - 1] : _monthsEn[date.month - 1],
                                style: const TextStyle(color: Colors.white, fontSize: 9.5, fontWeight: FontWeight.w800)),
                          ),
                          Text('${date.day}', style: const TextStyle(color: AppColors.navy, fontSize: 22, fontWeight: FontWeight.w900, height: 1.25)),
                        ]),
                      )
                    : ClipRRect(
                        borderRadius: BorderRadius.circular(20),
                        child: BackdropFilter(
                          filter: ImageFilter.blur(sigmaX: 10, sigmaY: 10),
                          child: Container(
                            padding: const EdgeInsets.fromLTRB(10, 6, 12, 6),
                            color: Colors.white.withValues(alpha: 0.2),
                            child: Row(mainAxisSize: MainAxisSize.min, children: [
                              Icon(kindIcon, size: 14, color: Colors.white),
                              const SizedBox(width: 5),
                              Text(kind, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Colors.white)),
                            ]),
                          ),
                        ),
                      ),
              ),
              if (discount > 0)
                PositionedDirectional(
                  top: 14,
                  end: 14,
                  child: Container(
                    padding: const EdgeInsets.fromLTRB(10, 6, 10, 6),
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(colors: [Color(0xFFF59E0B), AppColors.brandOrange]),
                      borderRadius: BorderRadius.circular(14),
                      boxShadow: [BoxShadow(color: AppColors.brandOrange.withValues(alpha: 0.45), blurRadius: 14, offset: const Offset(0, 5))],
                    ),
                    child: Column(mainAxisSize: MainAxisSize.min, children: [
                      Text('-$discount%', textDirection: TextDirection.ltr, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w900, height: 1.1)),
                      Text(context.tr('لرواد دلّني', 'Delni'), style: const TextStyle(color: Colors.white, fontSize: 8.5, fontWeight: FontWeight.w800)),
                    ]),
                  ),
                ),
              // bottom: status, title, details and the way in
              PositionedDirectional(
                start: 16,
                end: 16,
                bottom: 16,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      padding: const EdgeInsets.fromLTRB(8, 4, 10, 4),
                      decoration: BoxDecoration(color: statusColor, borderRadius: BorderRadius.circular(20)),
                      child: Row(mainAxisSize: MainAxisSize.min, children: [
                        const _LiveDot(),
                        const SizedBox(width: 5),
                        Text(status, style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w800)),
                      ]),
                    ),
                    const SizedBox(height: 8),
                    Text(title,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800, height: 1.3, letterSpacing: -0.2)),
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        Expanded(
                          child: t != null
                              ? Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                                  Text(context.tr('${t.offerPrice.round()} د.ل', '${t.offerPrice.round()} LYD'),
                                      style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w900, height: 1)),
                                  const SizedBox(width: 6),
                                  Text('${t.price.round()}',
                                      style: const TextStyle(color: Colors.white60, fontSize: 12, decoration: TextDecoration.lineThrough, decorationColor: Colors.white60)),
                                  Text(context.tr('  للمقعد', ' / seat'), style: const TextStyle(color: Colors.white60, fontSize: 11, fontWeight: FontWeight.w600)),
                                ])
                              : Row(children: [
                                  const Icon(Icons.place_rounded, size: 14, color: AppColors.desertSand),
                                  const SizedBox(width: 4),
                                  Flexible(
                                    child: Text(
                                        [if (e!.city.isNotEmpty) e.city, if (e.venue.isNotEmpty) e.venue, if (e.city.isEmpty && e.venue.isEmpty) eventDates(e, ar)].join(' · '),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w700)),
                                  ),
                                ]),
                        ),
                        const SizedBox(width: 8),
                        Container(
                          height: 38,
                          padding: const EdgeInsets.symmetric(horizontal: 14),
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(19)),
                          child: Row(mainAxisSize: MainAxisSize.min, children: [
                            Text(t != null ? context.tr('احجز', 'Book') : context.tr('التفاصيل', 'Details'),
                                style: const TextStyle(color: AppColors.navy, fontSize: 12.5, fontWeight: FontWeight.w800)),
                            const SizedBox(width: 4),
                            const Icon(Icons.arrow_forward_rounded, size: 16, color: AppColors.navy),
                          ]),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}


/// A small white dot that breathes, on the offer status (still when motion is reduced).
class _LiveDot extends StatefulWidget {
  const _LiveDot();

  @override
  State<_LiveDot> createState() => _LiveDotState();
}

class _LiveDotState extends State<_LiveDot> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (reduceMotion(context)) {
      _c.stop();
    } else if (!_c.isAnimating) {
      _c.repeat();
    }
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SizedBox(
        width: 10,
        height: 10,
        child: AnimatedBuilder(
          animation: _c,
          builder: (_, __) => Stack(alignment: Alignment.center, children: [
            Container(
              width: 6 + 4 * _c.value,
              height: 6 + 4 * _c.value,
              decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withValues(alpha: 0.5 * (1 - _c.value))),
            ),
            Container(width: 6, height: 6, decoration: const BoxDecoration(shape: BoxShape.circle, color: Colors.white)),
          ]),
        ),
      );
}
