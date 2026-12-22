import 'dart:async';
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
import '../../widgets/discount_tag.dart';
import '../../widgets/states.dart';
import 'detail_screens.dart';
import 'events_screens.dart';
import 'explore_gallery.dart';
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
                if (trips != null && _offerTrips(trips).isNotEmpty)
                  SliverToBoxAdapter(child: Reveal(index: 3, child: _OffersCarousel(trips: _offerTrips(trips), onOpen: _openTrip))),
                const SliverToBoxAdapter(child: EventsCarousel()),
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
                  if (trips.isNotEmpty) ..._featured(context, trips),
                  SliverToBoxAdapter(child: Reveal(index: 4, child: _PrivateTripBanner())),
                  if ((catalog.places ?? []).isNotEmpty) ..._places(context, catalog.places!),
                ],
              ],
              ..._tripList(context, catalog),
              if (_query.trim().isEmpty && (catalog.guides ?? []).isNotEmpty) ..._guides(context, catalog.guides!),
              const SliverToBoxAdapter(child: SizedBox(height: 28)),
            ],
          ),
        );
      },
    );
  }

  List<Widget> _featured(BuildContext context, List<Trip> trips) {
    final featured = [...trips]..sort((a, b) {
        final byRating = b.ratingAvg.compareTo(a.ratingAvg);
        return byRating != 0 ? byRating : b.bookingsCount.compareTo(a.bookingsCount);
      });
    final list = featured.take(6).toList();
    return [
      SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(Gap.page, Gap.xl, Gap.page, Gap.md),
          child: SectionHeader(
            title: context.tr('رحلات مميزة', 'Featured trips'),
            subtitle: context.tr('الأعلى تقييماً وحجزاً', 'Top rated and most booked'),
            actionLabel: context.tr('عرض الكل', 'See all'),
            onAction: () => openExplore(context, 0),
          ),
        ),
      ),
      SliverToBoxAdapter(
        child: SizedBox(
          height: 230,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(horizontal: Gap.page),
            itemCount: list.length,
            separatorBuilder: (_, __) => const SizedBox(width: 14),
            itemBuilder: (_, i) => Reveal(index: i, axis: Axis.horizontal, child: TripHeroCard(
              trip: list[i],
              width: MediaQuery.of(context).size.width * 0.78,
              onTap: () => _openTrip(list[i]),
            )),
          ),
        ),
      ),
    ];
  }

  List<Widget> _places(BuildContext context, List<Place> places) => [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(Gap.page, Gap.xl, Gap.page, Gap.md),
            child: SectionHeader(
              title: context.tr('معالم ليبيا', 'Landmarks of Libya'),
              actionLabel: context.tr('عرض الكل', 'See all'),
              onAction: () => openExplore(context, 1),
            ),
          ),
        ),
        SliverToBoxAdapter(
          child: SizedBox(
            height: 190,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: Gap.page),
              itemCount: places.length.clamp(0, 10),
              separatorBuilder: (_, __) => const SizedBox(width: 12),
              itemBuilder: (_, i) => Reveal(index: i, axis: Axis.horizontal, child: PlaceCard(
                place: places[i],
                width: 150,
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => PlaceDetailsScreen(place: places[i]))),
              )),
            ),
          ),
        ),
      ];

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

  List<Widget> _guides(BuildContext context, List<Guide> guides) => [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(Gap.page, Gap.xl, Gap.page, Gap.md),
            child: SectionHeader(
              title: context.tr('مرشدون معتمدون', 'Licensed guides'),
              actionLabel: context.tr('عرض الكل', 'See all'),
              onAction: () => openExplore(context, 5),
            ),
          ),
        ),
        SliverToBoxAdapter(
          child: SizedBox(
            height: 128,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: Gap.page),
              itemCount: guides.length,
              separatorBuilder: (_, __) => const SizedBox(width: 10),
              itemBuilder: (_, i) {
                final g = guides[i];
                return Pressable(scale: 0.98, child: InkWell(
                  borderRadius: BorderRadius.circular(AppRadius.md),
                  onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => GuideDetailsScreen(guide: g))),
                  child: Container(
                    width: 104,
                    padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(AppRadius.md),
                      border: Border.all(color: AppColors.border),
                    ),
                    child: Column(
                      children: [
                        DelniAvatar(path: g.avatar, name: g.name, size: 54, ring: AppColors.primarySoft),
                        const SizedBox(height: 8),
                        Text(g.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.label.copyWith(fontSize: 12)),
                        if (g.reviewsCount > 0)
                          Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              const Icon(Icons.star_rounded, size: 13, color: AppColors.gold),
                              Text(g.ratingAvg.toStringAsFixed(1), style: AppText.caption.copyWith(fontSize: 11)),
                            ],
                          )
                        else
                          Text(context.tr('مرشد معتمد', 'Licensed'), style: AppText.caption.copyWith(fontSize: 10.5)),
                      ],
                    ),
                  ),
                ));
              },
            ),
          ),
        ),
      ];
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

class _SearchCard extends StatelessWidget {
  final TextEditingController controller;
  final ValueChanged<String> onChanged;

  const _SearchCard({required this.controller, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(Gap.page, Gap.lg, Gap.page, 0),
      decoration: BoxDecoration(borderRadius: BorderRadius.circular(AppRadius.xl), boxShadow: AppShadows.soft),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        child: Stack(
          children: [
            const Positioned.fill(child: _LibyaSlideshow()),
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: AlignmentDirectional.topStart,
                    end: AlignmentDirectional.bottomEnd,
                    colors: [AppColors.primary.withValues(alpha: 0.82), AppColors.navy.withValues(alpha: 0.55)],
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    context.tr('اكتشف ليبيا مع دلّني', 'Discover Libya with Delni'),
                    style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    context.tr('من لبدة وصبراتة إلى غدامس وأكاكوس', 'From Leptis and Sabratha to Ghadames and Acacus'),
                    style: const TextStyle(color: Colors.white70, fontSize: 12.5, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 14),
                  TextField(
                    controller: controller,
                    onChanged: onChanged,
                    textInputAction: TextInputAction.search,
                    style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                    decoration: InputDecoration(
                      hintText: context.tr('ابحث عن رحلة، مدينة أو وجهة...', 'Search a trip, city or destination...'),
                      prefixIcon: const Icon(Icons.search_rounded, color: AppColors.primary),
                      suffixIcon: controller.text.isEmpty
                          ? null
                          : IconButton(
                              tooltip: context.tr('مسح البحث', 'Clear search'),
                              icon: const Icon(Icons.close_rounded, size: 19),
                              onPressed: () {
                                controller.clear();
                                onChanged('');
                              },
                            ),
                      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
                      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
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
            5,
          ),
          // Not Explore tabs: open their own screens
          ('assets/images/dest-sabratha-coast.jpg', context.tr('شواطئ وبحيرات', 'Beaches & lakes'), context.tr('من الساحل إلى الصحراء', 'Coast to desert'), Icons.beach_access_rounded,
              const Color(0xFF0284C7), 6),
          ('assets/images/dest-ghadames-alleys.jpg', context.tr('الحرف اليدوية', 'Handicrafts'), context.tr('صناعات تقليدية', 'Traditional crafts'),
              Icons.handshake_outlined, const Color(0xFF9A3412), 7),
        ];
        return Padding(
          padding: const EdgeInsets.only(top: Gap.xl),
          child: SizedBox(
            height: 178,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: Gap.page),
              itemCount: items.length,
              separatorBuilder: (_, __) => const SizedBox(width: 12),
              itemBuilder: (_, i) {
                final c = items[i];
                return _CategoryCard(
                  image: c.$1,
                  title: c.$2,
                  subtitle: c.$3,
                  icon: c.$4,
                  color: c.$5,
                  index: i,
                  onTap: () => c.$6 >= 6
                      ? Navigator.of(context).push(MaterialPageRoute(builder: (_) => ExploreGalleryScreen(crafts: c.$6 == 7)))
                      : onTap(c.$6),
                );
              },
            ),
          ),
        );
      },
    );
  }
}

/// One section card: slides in, shrinks a little under the finger, the photo slowly zooms while pressed.
class _CategoryCard extends StatefulWidget {
  final String image;
  final String title;
  final String subtitle;
  final IconData icon;
  final Color color;
  final int index;
  final VoidCallback onTap;

  const _CategoryCard({
    required this.image,
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.color,
    required this.index,
    required this.onTap,
  });

  @override
  State<_CategoryCard> createState() => _CategoryCardState();
}

class _CategoryCardState extends State<_CategoryCard> {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    final card = AnimatedScale(
      scale: _pressed ? 0.95 : 1,
      duration: const Duration(milliseconds: 140),
      curve: Curves.easeOut,
      child: Container(
        width: 136,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(22),
          boxShadow: [BoxShadow(color: widget.color.withValues(alpha: 0.28), blurRadius: 16, offset: const Offset(0, 8), spreadRadius: -6)],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(22),
          child: Stack(
            fit: StackFit.expand,
            children: [
              AnimatedScale(
                scale: _pressed ? 1.12 : 1.0,
                duration: const Duration(milliseconds: 400),
                curve: Curves.easeOut,
                // decoded by height (the card is tall), sharp on 3x screens too
                child: Image.asset(widget.image, fit: BoxFit.cover, cacheHeight: 620, filterQuality: FilterQuality.medium),
              ),
              DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    stops: const [0.3, 1],
                    colors: [Colors.transparent, Color.lerp(const Color(0xFF0B1727), widget.color, 0.25)!.withValues(alpha: 0.92)],
                  ),
                ),
              ),
              PositionedDirectional(
                top: 10,
                start: 10,
                child: Container(
                  width: 34,
                  height: 34,
                  decoration: BoxDecoration(
                    color: Colors.white,
                    shape: BoxShape.circle,
                    boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 8, offset: Offset(0, 2))],
                  ),
                  child: Icon(widget.icon, size: 18, color: widget.color),
                ),
              ),
              PositionedDirectional(
                start: 12,
                end: 10,
                bottom: 12,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(widget.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w900, height: 1.2)),
                    const SizedBox(height: 4),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(20)),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(widget.subtitle, style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800)),
                          const SizedBox(width: 2),
                          Icon(context.isAr ? Icons.chevron_left_rounded : Icons.chevron_right_rounded, color: Colors.white, size: 14),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: Duration(milliseconds: 420 + widget.index * 90),
      curve: Curves.easeOutCubic,
      builder: (_, v, child) => Opacity(opacity: v, child: Transform.translate(offset: Offset(24 * (1 - v), 0), child: child)),
      child: Semantics(
        button: true,
        label: widget.title,
        child: GestureDetector(
          onTapDown: (_) => setState(() => _pressed = true),
          onTapCancel: () => setState(() => _pressed = false),
          onTapUp: (_) => setState(() => _pressed = false),
          onTap: widget.onTap,
          child: card,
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


/// «عروض لفترة محدودة»: the trips with an offer as large swipeable cards that move on by themselves
/// (paused while touched, still when motion is reduced). The card in the middle is full size, its neighbours a little smaller.
class _OffersCarousel extends StatefulWidget {
  final List<Trip> trips;
  final void Function(Trip) onOpen;
  const _OffersCarousel({required this.trips, required this.onOpen});

  @override
  State<_OffersCarousel> createState() => _OffersCarouselState();
}

class _OffersCarouselState extends State<_OffersCarousel> {
  final _page = PageController(viewportFraction: 0.84);
  Timer? _timer;
  int _index = 0;
  bool _holding = false;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(milliseconds: 4500), (_) {
      if (!mounted || _holding || widget.trips.length < 2 || !_page.hasClients || reduceMotion(context)) return;
      final next = (_index + 1) % widget.trips.length;
      _page.animateToPage(next, duration: const Duration(milliseconds: 650), curve: Curves.easeOutCubic);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _page.dispose();
    super.dispose();
  }

  int _daysLeft(String end) {
    final e = DateTime.tryParse(end);
    if (e == null) return -1;
    final now = DateTime.now();
    return DateTime(e.year, e.month, e.day).difference(DateTime(now.year, now.month, now.day)).inDays;
  }

  @override
  Widget build(BuildContext context) {
    final trips = widget.trips;
    return Padding(
      padding: const EdgeInsets.only(top: Gap.lg),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Gap.page),
            child: SectionHeader(
              title: context.tr('عروض لفترة محدودة', 'Limited-time offers'),
              subtitle: context.tr('خصومات على الرحلات اليومية ومتعددة الأيام', 'Discounts on day and multi-day trips'),
            ),
          ),
          const SizedBox(height: Gap.md),
          SizedBox(
            height: 210,
            child: Listener(
              onPointerDown: (_) => _holding = true,
              onPointerUp: (_) => _holding = false,
              onPointerCancel: (_) => _holding = false,
              child: PageView.builder(
                controller: _page,
                itemCount: trips.length,
                onPageChanged: (i) => setState(() => _index = i),
                itemBuilder: (context, i) => AnimatedBuilder(
                  animation: _page,
                  builder: (context, child) {
                    // neighbours shrink and dim a little; the card in the middle is full size
                    var d = 0.0;
                    if (_page.hasClients && _page.position.haveDimensions) {
                      d = ((_page.page ?? 0) - i).abs().clamp(0.0, 1.0);
                    } else {
                      d = i == _index ? 0 : 1;
                    }
                    return Transform.scale(scale: 1 - 0.07 * d, child: Opacity(opacity: 1 - 0.25 * d, child: child));
                  },
                  child: _offerCard(context, trips[i]),
                ),
              ),
            ),
          ),
          const SizedBox(height: 10),
          if (trips.length > 1)
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(
                trips.length.clamp(0, 8),
                (i) => AnimatedContainer(
                  duration: const Duration(milliseconds: 300),
                  margin: const EdgeInsets.symmetric(horizontal: 2.5),
                  width: i == _index % 8 ? 18 : 6,
                  height: 6,
                  decoration: BoxDecoration(color: i == _index % 8 ? AppColors.brandOrange : AppColors.border, borderRadius: BorderRadius.circular(6)),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _offerCard(BuildContext context, Trip t) {
    final o = t.activeOffer!;
    final left = _daysLeft(o.endDate);
    final started = o.startDate.isEmpty || o.startDate.compareTo(DateTime.now().toIso8601String().substring(0, 10)) <= 0;
    final radius = BorderRadius.circular(AppRadius.xl);
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 5),
      child: Pressable(
        scale: 0.98,
        child: Material(
          borderRadius: radius,
          clipBehavior: Clip.antiAlias,
          elevation: 0,
          child: InkWell(
            onTap: () => widget.onOpen(t),
            child: Stack(
              fit: StackFit.expand,
              children: [
                DelniImage(t.imageUrl, fit: BoxFit.cover),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x33000000), Color(0x00000000), Color(0xD90B1424)], stops: [0, 0.35, 1]),
                  ),
                ),
                PositionedDirectional(
                  top: 12,
                  start: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                    decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.94), borderRadius: BorderRadius.circular(20)),
                    child: Text(t.isWeekly ? context.tr('متعددة الأيام', 'Multi-day') : context.tr('رحلة يومية', 'Day trip'),
                        style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: AppColors.primary)),
                  ),
                ),
                PositionedDirectional(top: 10, end: 10, child: DiscountTag(percent: o.discount, labelAr: 'عرض', labelEn: 'Offer')),
                PositionedDirectional(
                  start: 14,
                  end: 14,
                  bottom: 12,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(t.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w800, height: 1.3)),
                      const SizedBox(height: 6),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(context.tr('${t.offerPrice.round()} د.ل', '${t.offerPrice.round()} LYD'),
                              style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w900, height: 1)),
                          const SizedBox(width: 6),
                          Text('${t.price.round()}',
                              style: const TextStyle(color: Colors.white60, fontSize: 12, fontWeight: FontWeight.w600, decoration: TextDecoration.lineThrough, decorationColor: Colors.white60)),
                          const Spacer(),
                          if (left >= 0)
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                              decoration: BoxDecoration(color: AppColors.brandOrange, borderRadius: BorderRadius.circular(20)),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(Icons.timer_outlined, size: 12, color: Colors.white),
                                  const SizedBox(width: 3),
                                  Text(
                                    !started
                                        ? context.tr('يبدأ قريباً', 'Starts soon')
                                        : left == 0
                                            ? context.tr('ينتهي اليوم', 'Ends today')
                                            : context.tr('ينتهي بعد $left يوم', '$left days left'),
                                    style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w800),
                                  ),
                                ],
                              ),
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
      ),
    );
  }
}
