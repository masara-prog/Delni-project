import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/i18n.dart';
import '../../core/my_location.dart';
import '../../core/nearby.dart';
import '../../core/theme.dart';
import '../../api_service.dart';
import '../../models_extra.dart';
import 'explore_gallery.dart';
import '../../models.dart';
import '../../widgets/cards.dart';
import '../../widgets/common.dart';
import '../../widgets/states.dart';
import 'detail_screens.dart';
import '../../widgets/motion.dart';
import 'trip_details_screen.dart';

/// Browse the platform catalog: trips, landmarks, hotels, restaurants, malls and guides.
class ExploreTab extends StatefulWidget {
  const ExploreTab({super.key});

  @override
  State<ExploreTab> createState() => _ExploreTabState();
}

class _ExploreTabState extends State<ExploreTab> with SingleTickerProviderStateMixin {
  late final TabController _tabs;
  late final ValueNotifier<int> _section;
  List<ExploreEntry>? _beaches, _crafts;

  Future<void> _loadGalleries() async {
    final r = await Future.wait([ApiService.fetchBeaches(), ApiService.fetchHandicrafts()]);
    if (!mounted) return;
    setState(() {
      _beaches = r[0] ?? const [];
      _crafts = r[1] ?? const [];
    });
  }

  @override
  void initState() {
    super.initState();
    _section = AppScope.read(context).exploreSection;
    _tabs = TabController(length: 8, vsync: this, initialIndex: _section.value.clamp(0, 7));
    _loadGalleries();
    _section.addListener(_syncSection);
    _tabs.addListener(() {
      if (!_tabs.indexIsChanging) {
        // Each section shows its own offers at the bottom of the screen (ShellOfferAds)
        _section.value = _tabs.index;
      }
    });
  }

  void _syncSection() {
    if (_tabs.index != _section.value) _tabs.animateTo(_section.value);
  }

  @override
  void dispose() {
    _section.removeListener(_syncSection);
    _tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final catalog = AppScope.of(context).catalog;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            ListenableBuilder(
              listenable: catalog,
              builder: (context, _) => _ExploreHeader(tabs: _tabs),
            ),
            Expanded(child: ListenableBuilder(
        listenable: catalog,
        builder: (context, _) => TabBarView(
          controller: _tabs,
          children: [
            _CatalogList<Trip>(
              items: catalog.trips,
              catalog: catalog,
              icon: Icons.route_rounded,
              emptyTitle: context.tr('لا توجد رحلات متاحة', 'No trips available'),
              searchHint: context.tr('ابحث في الرحلات...', 'Search trips...'),
              city: (t) => t.departureCity,
              matches: (t, q) => t.title.contains(q) || t.departureCity.contains(q) || t.destinations.any((d) => d.contains(q)),
              kind: (t) => t.type,
              kindLabel: (k) => k == 'weekly' ? context.tr('متعددة الأيام', 'Multi-day') : context.tr('يومية', 'Daily'),
              compact: true,
              itemBuilder: (t) => TripCard(
                trip: t,
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => TripDetailsScreen(trip: t))),
              ),
            ),
            _CatalogList<Place>(
              items: catalog.places,
              catalog: catalog,
              icon: Icons.account_balance_rounded,
              emptyTitle: context.tr('لا توجد معالم مسجلة', 'No landmarks yet'),
              searchHint: context.tr('ابحث عن معلم...', 'Search landmarks...'),
              city: (p) => p.region,
              matches: (p, q) => p.name.contains(q) || p.category.contains(q) || p.description.contains(q),
              compact: true,
              itemBuilder: (p) => PlaceRowCard(
                place: p,
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => PlaceDetailsScreen(place: p))),
              ),
            ),
            _CatalogList<Hotel>(
              items: catalog.hotels,
              catalog: catalog,
              icon: Icons.hotel_rounded,
              emptyTitle: context.tr('لا توجد فنادق مسجلة', 'No hotels yet'),
              searchHint: context.tr('ابحث عن فندق أو مدينة...', 'Search a hotel or city...'),
              city: (h) => h.city,
              matches: (h, q) => h.name.contains(q) || h.city.contains(q) || h.name.toLowerCase().contains(q.toLowerCase()),
              // Same wording as the cards: hotel, resort, hotel apartments, desert camp...
              kind: (h) => propertyTypeLabel(context, h.propertyType),
              kindLabel: (k) => k,
              position: (h) => placePosition(h.mapsUrl, h.city),
              discount: (h) => h.discountPercentage,
              compact: true,
              itemBuilder: (h) => HotelCard(
                hotel: h,
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => HotelDetailsScreen(hotel: h))),
              ),
            ),
            _CatalogList<Restaurant>(
              items: catalog.restaurants,
              catalog: catalog,
              icon: Icons.restaurant_rounded,
              emptyTitle: context.tr('لا توجد مطاعم مسجلة', 'No restaurants yet'),
              searchHint: context.tr('ابحث عن مطعم أو مقهى...', 'Search a restaurant or café...'),
              city: (r) => r.city,
              matches: (r, q) => r.name.contains(q) || r.city.contains(q) || r.type.contains(q) || r.features.any((f) => f.contains(q)),
              // The five kinds of the platform, international restaurants included
              kind: (r) => r.category,
              kindLabel: (k) => restaurantCategoryLook(context, k).label,
              position: (r) => placePosition(r.mapsUrl, r.city),
              discount: (r) => r.discountPercentage,
              compact: true,
              itemBuilder: (r) => RestaurantCard(
                restaurant: r,
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => RestaurantDetailsScreen(restaurant: r))),
              ),
            ),
            _CatalogList<Mall>(
              items: catalog.malls,
              catalog: catalog,
              icon: Icons.local_mall_rounded,
              emptyTitle: context.tr('لا توجد مولات مسجلة', 'No malls yet'),
              searchHint: context.tr('ابحث عن مول أو خدمة مثل سينما...', 'Search a mall or a service...'),
              city: (m) => m.city,
              matches: (m, q) => m.name.contains(q) || m.city.contains(q) || m.services.any((s) => s.contains(q)),
              position: (m) => placePosition(m.mapsUrl, m.city),
              // Malls open sorted by distance: the tourist asked for the nearest first
              startNearest: true,
              compact: true,
              itemBuilder: (m) => MallCard(
                mall: m,
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => MallDetailsScreen(mall: m))),
              ),
            ),
            for (final crafts in const [false, true])
              _CatalogList<ExploreEntry>(
                items: crafts ? _crafts : _beaches,
                catalog: catalog,
                icon: crafts ? Icons.handshake_rounded : Icons.beach_access_rounded,
                emptyTitle: crafts ? context.tr('لم تُضف حرف بعد', 'No crafts yet') : context.tr('لم تُضف شواطئ بعد', 'No beaches yet'),
                searchHint: crafts ? context.tr('ابحث عن حرفة...', 'Search a craft...') : context.tr('ابحث عن شاطئ أو بحيرة...', 'Search a beach or lake...'),
                city: (e) => e.place,
                matches: (e, q) => e.name.contains(q) || e.place.contains(q) || e.tag.contains(q) || e.description.contains(q),
                compact: true,
                itemBuilder: (e) => ExploreEntryRowCard(
                  entry: e,
                  crafts: crafts,
                  onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ExploreEntryScreen(entry: e, crafts: crafts))),
                ),
              ),
            _CatalogList<Guide>(
              items: catalog.guides,
              catalog: catalog,
              icon: Icons.badge_rounded,
              emptyTitle: context.tr('لا يوجد مرشدون معتمدون بعد', 'No licensed guides yet'),
              searchHint: context.tr('ابحث عن مرشد...', 'Search a guide...'),
              city: null,
              matches: (g, q) => g.name.contains(q) || g.places.any((p) => p.contains(q)),
              itemBuilder: (g) => GuideCard(
                guide: g,
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => GuideDetailsScreen(guide: g))),
              ),
            ),
          ],
        ),
      ),
            ),
          ],
        ),
      ),
    );
  }
}

/// «استكشف» top bar: a short title line, then one pill per section with its own colour, icon and count.
/// The chosen pill fills with its colour and follows the swipe between sections.
class _ExploreHeader extends StatefulWidget {
  final TabController tabs;
  const _ExploreHeader({required this.tabs});

  static const sections = [
    (Icons.route_rounded, 'الرحلات', 'Trips', AppColors.primary),
    (Icons.account_balance_rounded, 'المعالم', 'Landmarks', AppColors.brandOrange),
    (Icons.hotel_rounded, 'الفنادق', 'Hotels', Color(0xFF2563EB)),
    (Icons.restaurant_rounded, 'المطاعم', 'Dining', Color(0xFFDC5A3C)),
    (Icons.local_mall_rounded, 'المولات', 'Malls', Color(0xFF7C3AED)),
    (Icons.beach_access_rounded, 'الشواطئ', 'Beaches', Color(0xFF0891B2)),
    (Icons.handshake_rounded, 'الحرف', 'Crafts', Color(0xFF9A3412)),
    (Icons.badge_rounded, 'المرشدون', 'Guides', AppColors.accent),
  ];

  @override
  State<_ExploreHeader> createState() => _ExploreHeaderState();
}

class _ExploreHeaderState extends State<_ExploreHeader> {
  final _keys = List.generate(_ExploreHeader.sections.length, (_) => GlobalKey());
  int _shown = -1;

  void _reveal(int i) {
    if (i == _shown) return;
    _shown = i;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final c = _keys[i].currentContext;
      if (c != null) Scrollable.ensureVisible(c, alignment: 0.5, duration: const Duration(milliseconds: 380), curve: Curves.easeOutCubic);
    });
  }

  @override
  Widget build(BuildContext context) {
    final tabs = widget.tabs;
    return Container(
      decoration: BoxDecoration(
        color: AppColors.background,
        border: Border(bottom: BorderSide(color: AppColors.border.withValues(alpha: 0.7))),
      ),
      padding: const EdgeInsets.only(top: 10, bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: Gap.page),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(context.tr('استكشف', 'Explore'), style: AppText.h1.copyWith(fontSize: 22)),
                      const SizedBox(height: 2),
                      Text(context.tr('رحلات وأماكن وتجارب من كل ليبيا', 'Trips, places and experiences across Libya'), style: AppText.caption),
                    ],
                  ),
                ),
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(colors: [AppColors.primary, AppColors.primaryMid]),
                    borderRadius: BorderRadius.circular(14),
                    boxShadow: AppShadows.glow,
                  ),
                  child: const Icon(Icons.explore_rounded, color: Colors.white, size: 22),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          SizedBox(
            height: 44,
            child: AnimatedBuilder(
              animation: tabs.animation!,
              builder: (context, _) {
                final pos = tabs.animation!.value;
                _reveal(pos.round());
                return ListView.separated(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: Gap.page),
                  itemCount: _ExploreHeader.sections.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 8),
                  itemBuilder: (context, i) {
                    final (icon, ar, en, color) = _ExploreHeader.sections[i];
                    // 1 when this pill is the chosen one, sliding smoothly during a swipe
                    final on = (1 - (pos - i).abs()).clamp(0.0, 1.0);
                    final fg = Color.lerp(AppColors.navy, Colors.white, on)!;
                    return Pressable(
                      key: _keys[i],
                      scale: 0.96,
                      child: GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: () => tabs.animateTo(i),
                        child: Container(
                          padding: const EdgeInsetsDirectional.fromSTEB(6, 6, 14, 6),
                          decoration: BoxDecoration(
                            color: Color.lerp(Colors.white, color, on),
                            borderRadius: BorderRadius.circular(22),
                            border: Border.all(color: Color.lerp(AppColors.border, color, on)!),
                            boxShadow: on > 0.5
                                ? [BoxShadow(color: color.withValues(alpha: 0.32 * on), blurRadius: 14, offset: const Offset(0, 6), spreadRadius: -4)]
                                : null,
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Container(
                                width: 30,
                                height: 30,
                                decoration: BoxDecoration(
                                  color: Color.lerp(color.withValues(alpha: 0.12), Colors.white.withValues(alpha: 0.22), on),
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(icon, size: 16, color: Color.lerp(color, Colors.white, on)),
                              ),
                              const SizedBox(width: 8),
                              Text(context.tr(ar, en), style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: fg)),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

/// Search box + city chips + list (or grid) with loading, error and empty states.
class _CatalogList<T> extends StatefulWidget {
  final List<T>? items;
  final CatalogStore catalog;
  final IconData icon;
  final String emptyTitle;
  final String searchHint;
  final String Function(T)? city;
  final bool Function(T, String) matches;
  final Widget Function(T) itemBuilder;
  final bool grid;

  /// Optional second filter (trip type, accommodation type); its chips list the kinds present in the data.
  final String Function(T)? kind;
  final String Function(String)? kindLabel;

  /// Where an item is (hotels, restaurants): turns on the "nearest to me" and "within 50 km" filters.
  final ({LatLng at, bool approx})? Function(T)? position;

  /// Start with "nearest to me" on (the location is asked for when the list first shows).
  final bool startNearest;

  /// The Delni discount of an item: turns on the "with a Delni discount" filter.
  final int Function(T)? discount;

  /// The cards have the fixed compact height (trips, hotels, restaurants, malls): two columns on wide screens.
  final bool compact;

  const _CatalogList({
    super.key,
    required this.items,
    required this.catalog,
    required this.icon,
    required this.emptyTitle,
    required this.searchHint,
    required this.city,
    required this.matches,
    required this.itemBuilder,
    this.grid = false,
    this.kind,
    this.kindLabel,
    this.position,
    this.startNearest = false,
    this.discount,
    this.compact = false,
  });

  @override
  State<_CatalogList<T>> createState() => _CatalogListState<T>();
}

class _CatalogListState<T> extends State<_CatalogList<T>> with AutomaticKeepAliveClientMixin {
  String _query = '';
  String _city = '';
  String _type = 'all';
  bool _onlyDiscount = false;

  /// off, near (sort by distance) or within (only places within [_radiusKm])
  String _loc = 'off';
  static const _radiusKm = 50.0;
  final MyLocation _me = MyLocation.instance;

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    _me.addListener(_onLocation);
    if (widget.startNearest && widget.position != null) {
      _loc = 'near';
      if (_me.state != LocState.ready && _me.state != LocState.locating) {
        WidgetsBinding.instance.addPostFrameCallback((_) => _me.locate());
      }
    }
  }

  @override
  void dispose() {
    _me.removeListener(_onLocation);
    super.dispose();
  }

  void _onLocation() {
    if (mounted && _loc != 'off') setState(() {});
  }

  void _setLoc(String v) {
    setState(() => _loc = _loc == v ? 'off' : v);
    if (_loc != 'off' && _me.state != LocState.ready && _me.state != LocState.locating) _me.locate();
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final items = widget.items;
    if (items == null) {
      return widget.catalog.failed && !widget.catalog.loading
          ? ErrorState(onRetry: widget.catalog.load)
          : SkeletonList(imageHeight: widget.grid ? 120 : 150);
    }
    final cities = widget.city == null
        ? <String>[]
        : (items.map(widget.city!).where((c) => c.isNotEmpty).toSet().toList()..sort());
    final kinds = widget.kind == null
        ? <String>[]
        : (items.map(widget.kind!).where((k) => k.isNotEmpty).toSet().toList()..sort());
    final q = _query.trim();
    final filtered = items.where((it) {
      if (_city.isNotEmpty && widget.city != null && widget.city!(it) != _city) return false;
      if (widget.kind != null && _type != 'all' && widget.kind!(it) != _type) return false;
      if (_onlyDiscount && widget.discount != null && widget.discount!(it) <= 0) return false;
      return q.isEmpty || widget.matches(it, q);
    }).toList();

    // Distance from the tourist, when a location filter is on and the position is known
    final origin = _loc != 'off' && _me.state == LocState.ready ? _me.at : null;
    final dist = <T, ({double km, bool approx})>{};
    if (origin != null && widget.position != null) {
      for (final it in filtered) {
        final p = widget.position!(it);
        if (p != null) dist[it] = (km: distanceKm(origin, p.at), approx: p.approx || _me.approx);
      }
      if (_loc == 'within') filtered.removeWhere((it) => (dist[it]?.km ?? double.infinity) > _radiusKm);
      filtered.sort((a, b) => (dist[a]?.km ?? double.infinity).compareTo(dist[b]?.km ?? double.infinity));
    }
    Widget withDistance(T it, Widget card) {
      final d = dist[it];
      if (d == null) return card;
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Padding(
            padding: const EdgeInsetsDirectional.only(start: 4, bottom: 6),
            child: IconLabel(
              icon: Icons.near_me_rounded,
              iconSize: 15,
              // Without exact coordinates a place in the same city sits on the city centre: say so instead of "≈ 0 m"
              label: d.approx && d.km < 3
                  ? context.tr('في مدينتك', 'In your city')
                  : context.tr('يبعد عنك ${formatDistance(d.km, d.approx, true)}', '${formatDistance(d.km, d.approx, false)} from you'),
              style: AppText.caption.copyWith(color: AppColors.primary, fontWeight: FontWeight.w700),
            ),
          ),
          card,
        ],
      );
    }

    final active = (_city.isNotEmpty ? 1 : 0) + (_type != 'all' ? 1 : 0) + (_onlyDiscount ? 1 : 0) + (_loc != 'off' ? 1 : 0);
    // Fixed-height cards lay out in two columns on a tablet; the guides' cards keep their own height
    final fixed = widget.compact;
    final extent = kCompactCardHeight + (origin != null && widget.position != null ? 24 : 0);

    return RefreshIndicator(
      onRefresh: widget.catalog.load,
      child: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(Gap.page, 14, Gap.page, 0),
              child: Row(children: [
                Expanded(
                  child: _SearchField(hint: widget.searchHint, onChanged: (v) => setState(() => _query = v)),
                ),
                if (cities.isNotEmpty || kinds.isNotEmpty || widget.position != null || widget.discount != null) ...[
                  const SizedBox(width: 10),
                  _FilterButton(active: active, onTap: () => _openFilters(context, kinds, cities)),
                ],
              ]),
            ),
          ),
          if (kinds.length >= 2)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.only(top: 12),
                child: kinds.length <= 3
                    ? Padding(
                        padding: const EdgeInsets.symmetric(horizontal: Gap.page),
                        child: _Segmented(
                          options: [('all', context.tr('الكل', 'All')), ...kinds.map((k) => (k, widget.kindLabel?.call(k) ?? k))],
                          selected: _type,
                          onSelected: (v) => setState(() => _type = v),
                        ),
                      )
                    : _CategoryStrip(
                        options: [('all', context.tr('الكل', 'All')), ...kinds.map((k) => (k, widget.kindLabel?.call(k) ?? k))],
                        selected: _type,
                        onSelected: (v) => setState(() => _type = v),
                      ),
              ),
            ),
          SliverToBoxAdapter(child: _quickRow(context, cities, kinds)),
          SliverToBoxAdapter(child: _summary(context, filtered.length, active)),
          if (filtered.isEmpty)
            SliverFillRemaining(
              hasScrollBody: false,
              child: EmptyState(
                icon: widget.icon,
                title: items.isEmpty ? widget.emptyTitle : context.tr('لا توجد نتائج مطابقة', 'No matching results'),
                message: items.isEmpty
                    ? context.tr('ستظهر هنا فور إضافتها في دلّني.', 'They will appear here once added on Delni.')
                    : _loc == 'within' && origin != null
                        ? context.tr('لا توجد أماكن ضمن 50 كم منك. جرّب «الأقرب إليّ» لترى الأبعد.',
                            'Nothing within 50 km of you. Try "Nearest" to see farther places.')
                        : context.tr('جرّب كلمة بحث أخرى أو امسح الفلاتر.', 'Try another search or clear the filters.'),
              ),
            )
          else if (widget.grid)
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, 96),
              sliver: SliverGrid(
                gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                  maxCrossAxisExtent: 190,
                  mainAxisSpacing: 10,
                  crossAxisSpacing: 10,
                  childAspectRatio: 0.9,
                ),
                delegate: SliverChildBuilderDelegate((_, i) => Reveal(index: i, child: widget.itemBuilder(filtered[i])), childCount: filtered.length),
              ),
            )
          else if (fixed)
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, 96),
              sliver: SliverGrid(
                gridDelegate: SliverGridDelegateWithMaxCrossAxisExtent(
                  maxCrossAxisExtent: 560,
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                  mainAxisExtent: extent,
                ),
                delegate: SliverChildBuilderDelegate(
                  (_, i) => Reveal(index: i, child: withDistance(filtered[i], widget.itemBuilder(filtered[i]))),
                  childCount: filtered.length,
                ),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, 96),
              sliver: SliverList.separated(
                itemCount: filtered.length,
                separatorBuilder: (_, __) => const SizedBox(height: Gap.md),
                itemBuilder: (_, i) => Reveal(index: i, child: withDistance(filtered[i], widget.itemBuilder(filtered[i]))),
              ),
            ),
        ],
      ),
    );
  }

  /// One row of quick pills: nearest / within 50 km / Delni discount / the city
  Widget _quickRow(BuildContext context, List<String> cities, List<String> kinds) {
    final pills = <Widget>[
      if (widget.position != null) ...[
        _QuickPill(icon: Icons.near_me_rounded, label: context.tr('الأقرب إليّ', 'Nearest'), on: _loc == 'near', onTap: () => _setLoc('near')),
        _QuickPill(icon: Icons.radar_rounded, label: context.tr('ضمن 50 كم', 'Within 50 km'), on: _loc == 'within', onTap: () => _setLoc('within')),
      ],
      if (widget.discount != null)
        _QuickPill(
          icon: Icons.local_offer_rounded,
          label: context.tr('خصم دلّني', 'Delni deal'),
          on: _onlyDiscount,
          color: AppColors.brandOrange,
          onTap: () => setState(() => _onlyDiscount = !_onlyDiscount),
        ),
      if (cities.isNotEmpty)
        _QuickPill(
          icon: Icons.location_city_rounded,
          label: _city.isEmpty ? context.tr('كل المدن', 'All cities') : _city,
          on: _city.isNotEmpty,
          trailing: _city.isEmpty ? Icons.expand_more_rounded : Icons.close_rounded,
          onTap: () => _city.isEmpty ? _openFilters(context, kinds, cities, citiesOnly: true) : setState(() => _city = ''),
        ),
    ];
    if (pills.isEmpty) return const SizedBox(height: 4);
    return SizedBox(
      height: 50,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(Gap.page, 10, Gap.page, 4),
        itemCount: pills.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (_, i) => pills[i],
      ),
    );
  }

  /// "12 results" with the location status, and «مسح الفلاتر» when something is on
  Widget _summary(BuildContext context, int count, int active) {
    final status = _loc == 'off' ? null : _me.state;
    final where = switch (status) {
      LocState.locating => context.tr('جارٍ تحديد موقعك...', 'Finding your location...'),
      LocState.ready => _me.approx ? context.tr('من مركز ${_me.city}', 'from ${_me.city} centre') : context.tr('من موقعك', 'from where you are'),
      LocState.denied => context.tr('تعذّر معرفة موقعك', 'Location unavailable'),
      _ => null,
    };
    return Padding(
      padding: const EdgeInsets.fromLTRB(Gap.page, 6, Gap.page, 10),
      child: Row(children: [
        AnimatedSwitcher(
          duration: const Duration(milliseconds: 220),
          transitionBuilder: (c, a) => FadeTransition(opacity: a, child: SlideTransition(position: Tween(begin: const Offset(0, .4), end: Offset.zero).animate(a), child: c)),
          child: Text(context.tr('$count نتيجة', '$count results'),
              key: ValueKey(count), style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: AppColors.navy)),
        ),
        if (where != null) ...[
          const Text('  ·  ', style: TextStyle(color: AppColors.mutedText)),
          Flexible(child: Text(where, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption)),
          if (status == LocState.denied || status == LocState.ready) _cityMenu(context, context.tr('تغيير', 'Change')),
        ] else
          const Spacer(),
        if (active > 0)
          TextButton.icon(
            onPressed: () => setState(() {
              _city = '';
              _type = 'all';
              _onlyDiscount = false;
              _loc = 'off';
            }),
            style: TextButton.styleFrom(padding: const EdgeInsets.symmetric(horizontal: 8), minimumSize: const Size(0, 32), visualDensity: VisualDensity.compact),
            icon: const Icon(Icons.restart_alt_rounded, size: 16),
            label: Text(context.tr('مسح الفلاتر', 'Clear'), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
          ),
      ]),
    );
  }

  /// Every filter in one sheet: city, type, distance and the Delni discount, with the live number of results
  Future<void> _openFilters(BuildContext context, List<String> kinds, List<String> cities, {bool citiesOnly = false}) {
    return showAppSheet<void>(
      context,
      builder: (sheet) => StatefulBuilder(builder: (sheet, setSheet) {
        void change(VoidCallback fn) {
          setState(fn);
          setSheet(() {});
        }

        Widget section(String title, IconData icon, Widget child) => Padding(
              padding: const EdgeInsets.only(bottom: 18),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Icon(icon, size: 17, color: AppColors.primary),
                  const SizedBox(width: 6),
                  Text(title, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w900, color: AppColors.navy)),
                ]),
                const SizedBox(height: 10),
                child,
              ]),
            );
        Widget choices(List<(String, String)> opts, String selected, ValueChanged<String> pick) => Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [for (final o in opts) _SheetChip(label: o.$2, on: o.$1 == selected, onTap: () => pick(o.$1))],
            );

        return Padding(
          padding: const EdgeInsets.fromLTRB(Gap.page, 4, Gap.page, Gap.page),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Text(citiesOnly ? context.tr('اختر المدينة', 'Pick a city') : context.tr('الفلاتر', 'Filters'), style: AppText.h2),
                const Spacer(),
                IconButton(onPressed: () => Navigator.pop(sheet), icon: const Icon(Icons.close_rounded)),
              ]),
              const SizedBox(height: 8),
              Flexible(
                child: SingleChildScrollView(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    if (cities.isNotEmpty)
                      section(context.tr('المدينة', 'City'), Icons.location_city_rounded,
                          choices([('', context.tr('كل المدن', 'All cities')), ...cities.map((c) => (c, c))], _city, (v) {
                        change(() => _city = v);
                        if (citiesOnly) Navigator.pop(sheet);
                      })),
                    if (!citiesOnly && kinds.isNotEmpty)
                      section(context.tr('النوع', 'Type'), Icons.category_rounded,
                          choices([('all', context.tr('الكل', 'All')), ...kinds.map((k) => (k, widget.kindLabel?.call(k) ?? k))], _type, (v) => change(() => _type = v))),
                    if (!citiesOnly && widget.position != null)
                      section(context.tr('القرب منك', 'Distance'), Icons.near_me_rounded,
                          choices([
                            ('off', context.tr('بلا ترتيب', 'Any')),
                            ('near', context.tr('الأقرب أولاً', 'Nearest first')),
                            ('within', context.tr('ضمن 50 كم', 'Within 50 km')),
                          ], _loc, (v) => change(() => v == 'off' ? _loc = 'off' : _setLocTo(v)))),
                    if (!citiesOnly && widget.discount != null)
                      Container(
                        margin: const EdgeInsets.only(bottom: 18),
                        decoration: BoxDecoration(color: AppColors.orangeSoft, borderRadius: BorderRadius.circular(16)),
                        child: SwitchListTile.adaptive(
                          value: _onlyDiscount,
                          onChanged: (v) => change(() => _onlyDiscount = v),
                          activeColor: AppColors.brandOrange, // activeThumbColor needs Flutter 3.31+; this machine has 3.29
                          secondary: const Icon(Icons.local_offer_rounded, color: AppColors.brandOrange),
                          title: Text(context.tr('بخصم لرواد دلّني فقط', 'Delni discount only'), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13.5)),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                        ),
                      ),
                  ]),
                ),
              ),
              if (!citiesOnly)
                AppButton(
                  label: context.tr('عرض النتائج', 'Show results'),
                  icon: Icons.check_rounded,
                  onPressed: () => Navigator.pop(sheet),
                ),
            ],
          ),
        );
      }),
    );
  }

  void _setLocTo(String v) {
    _loc = v;
    if (_me.state != LocState.ready && _me.state != LocState.locating) _me.locate();
  }

  Widget _cityMenu(BuildContext context, String label) {
    return PopupMenuButton<String>(
      tooltip: label,
      onSelected: _me.pickCity,
      itemBuilder: (_) => [for (final c in libyaCityNames) PopupMenuItem(value: c, child: Text(c))],
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
        child: Text(label, style: TextStyle(color: AppColors.primary, fontWeight: FontWeight.w700)),
      ),
    );
  }
}

/// The search box: white, rounded, with a soft shadow and a clear button
class _SearchField extends StatefulWidget {
  final String hint;
  final ValueChanged<String> onChanged;
  const _SearchField({required this.hint, required this.onChanged});

  @override
  State<_SearchField> createState() => _SearchFieldState();
}

class _SearchFieldState extends State<_SearchField> {
  final _c = TextEditingController();
  final _focus = FocusNode();

  @override
  void initState() {
    super.initState();
    _focus.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _c.dispose();
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final on = _focus.hasFocus;
    return AnimatedContainer(
      duration: const Duration(milliseconds: 200),
      height: 48,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: on ? AppColors.primary : AppColors.border, width: on ? 1.4 : 1),
        boxShadow: [BoxShadow(color: (on ? AppColors.primary : AppColors.navy).withValues(alpha: on ? 0.14 : 0.05), blurRadius: on ? 16 : 10, offset: const Offset(0, 4))],
      ),
      child: Row(children: [
        const SizedBox(width: 12),
        Icon(Icons.search_rounded, size: 21, color: on ? AppColors.primary : AppColors.mutedText),
        const SizedBox(width: 8),
        Expanded(
          child: TextField(
            controller: _c,
            focusNode: _focus,
            onChanged: (v) {
              setState(() {});
              widget.onChanged(v);
            },
            textInputAction: TextInputAction.search,
            style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
            decoration: InputDecoration(
              hintText: widget.hint,
              hintStyle: const TextStyle(fontSize: 13.5, color: AppColors.mutedText, fontWeight: FontWeight.w500),
              border: InputBorder.none,
              enabledBorder: InputBorder.none,
              focusedBorder: InputBorder.none,
              filled: false,
              isDense: true,
              contentPadding: EdgeInsets.zero,
            ),
          ),
        ),
        if (_c.text.isNotEmpty)
          IconButton(
            tooltip: context.tr('مسح', 'Clear'),
            onPressed: () {
              _c.clear();
              setState(() {});
              widget.onChanged('');
            },
            icon: const Icon(Icons.cancel_rounded, size: 19, color: AppColors.mutedText),
          )
        else
          const SizedBox(width: 12),
      ]),
    );
  }
}

/// The navy filter button with the number of filters that are on
class _FilterButton extends StatelessWidget {
  final int active;
  final VoidCallback onTap;
  const _FilterButton({required this.active, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Pressable(
      child: Semantics(
        button: true,
        label: context.tr('الفلاتر', 'Filters'),
        child: GestureDetector(
          onTap: onTap,
          child: SizedBox(
            width: 48,
            height: 48,
            child: Stack(clipBehavior: Clip.none, children: [
              Container(
                decoration: BoxDecoration(
                  gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [AppColors.navy, Color(0xFF0F3D44)]),
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [BoxShadow(color: AppColors.navy.withValues(alpha: 0.25), blurRadius: 12, offset: const Offset(0, 5))],
                ),
                child: const Center(child: Icon(Icons.tune_rounded, color: Colors.white, size: 21)),
              ),
              if (active > 0)
                PositionedDirectional(
                  top: -5,
                  end: -5,
                  child: TweenAnimationBuilder<double>(
                    key: ValueKey(active),
                    tween: Tween(begin: 0.4, end: 1),
                    duration: const Duration(milliseconds: 360),
                    curve: Curves.elasticOut,
                    builder: (_, v, child) => Transform.scale(scale: v, child: child),
                    child: Container(
                      width: 20,
                      height: 20,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: AppColors.brandOrange, shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 2)),
                      child: Text('$active', style: const TextStyle(color: Colors.white, fontSize: 10.5, fontWeight: FontWeight.w900)),
                    ),
                  ),
                ),
            ]),
          ),
        ),
      ),
    );
  }
}

/// Two or three choices (all / day / multi-day): a soft track with a sliding white thumb
class _Segmented extends StatelessWidget {
  final List<(String, String)> options;
  final String selected;
  final ValueChanged<String> onSelected;
  const _Segmented({required this.options, required this.selected, required this.onSelected});

  @override
  Widget build(BuildContext context) {
    final index = options.indexWhere((o) => o.$1 == selected).clamp(0, options.length - 1);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    return Container(
      height: 44,
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(color: AppColors.muted, borderRadius: BorderRadius.circular(14)),
      child: LayoutBuilder(builder: (context, box) {
        final w = box.maxWidth / options.length;
        return Stack(children: [
          AnimatedPositioned(
            duration: const Duration(milliseconds: 320),
            curve: Curves.easeOutBack,
            top: 0,
            bottom: 0,
            left: rtl ? null : w * index,
            right: rtl ? w * index : null,
            width: w,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(11),
                boxShadow: [BoxShadow(color: AppColors.navy.withValues(alpha: 0.1), blurRadius: 8, offset: const Offset(0, 2))],
              ),
            ),
          ),
          Row(children: [
            for (final o in options)
              Expanded(
                child: Semantics(
                  button: true,
                  selected: o.$1 == selected,
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () => onSelected(o.$1),
                    child: Center(
                      child: AnimatedDefaultTextStyle(
                        duration: const Duration(milliseconds: 200),
                        style: TextStyle(
                          fontFamily: DefaultTextStyle.of(context).style.fontFamily,
                          fontSize: 13,
                          fontWeight: o.$1 == selected ? FontWeight.w900 : FontWeight.w700,
                          color: o.$1 == selected ? AppColors.primary : AppColors.mutedText,
                        ),
                        child: Text(o.$2, maxLines: 1, overflow: TextOverflow.ellipsis),
                      ),
                    ),
                  ),
                ),
              ),
          ]),
        ]);
      }),
    );
  }
}

/// Many types (hotel, resort, apartments...): a quiet scrolling strip with an underline that follows the choice
class _CategoryStrip extends StatelessWidget {
  final List<(String, String)> options;
  final String selected;
  final ValueChanged<String> onSelected;
  const _CategoryStrip({required this.options, required this.selected, required this.onSelected});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 36,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: Gap.page),
        itemCount: options.length,
        separatorBuilder: (_, __) => const SizedBox(width: 18),
        itemBuilder: (_, i) {
          final o = options[i];
          final on = o.$1 == selected;
          return Semantics(
            button: true,
            selected: on,
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () => onSelected(o.$1),
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                AnimatedDefaultTextStyle(
                  duration: const Duration(milliseconds: 200),
                  style: TextStyle(
                    fontFamily: DefaultTextStyle.of(context).style.fontFamily,
                    fontSize: on ? 14 : 13.5,
                    fontWeight: on ? FontWeight.w900 : FontWeight.w600,
                    color: on ? AppColors.navy : AppColors.mutedText,
                  ),
                  child: Text(o.$2),
                ),
                const SizedBox(height: 6),
                AnimatedContainer(
                  duration: const Duration(milliseconds: 260),
                  curve: Curves.easeOutCubic,
                  height: 3,
                  width: on ? 22 : 0,
                  decoration: BoxDecoration(color: AppColors.brandOrange, borderRadius: BorderRadius.circular(3)),
                ),
              ]),
            ),
          );
        },
      ),
    );
  }
}

/// A quick filter pill: outline when off, filled when on
class _QuickPill extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool on;
  final VoidCallback onTap;
  final Color color;
  final IconData? trailing;
  const _QuickPill({required this.icon, required this.label, required this.on, required this.onTap, this.color = AppColors.primary, this.trailing});

  @override
  Widget build(BuildContext context) {
    return Pressable(
      child: Semantics(
        button: true,
        selected: on,
        child: GestureDetector(
          onTap: onTap,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            curve: Curves.easeOutCubic,
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(
              color: on ? color : Colors.white,
              borderRadius: BorderRadius.circular(30),
              border: Border.all(color: on ? color : AppColors.border),
              boxShadow: on ? [BoxShadow(color: color.withValues(alpha: 0.3), blurRadius: 10, offset: const Offset(0, 4))] : const [],
            ),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Icon(icon, size: 15, color: on ? Colors.white : color),
              const SizedBox(width: 6),
              Text(label, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: on ? Colors.white : AppColors.navy)),
              if (trailing != null) ...[
                const SizedBox(width: 4),
                Icon(trailing, size: 15, color: on ? Colors.white : AppColors.mutedText),
              ],
            ]),
          ),
        ),
      ),
    );
  }
}

/// A choice inside the filter sheet
class _SheetChip extends StatelessWidget {
  final String label;
  final bool on;
  final VoidCallback onTap;
  const _SheetChip({required this.label, required this.on, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
        decoration: BoxDecoration(
          color: on ? AppColors.primarySoft : Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: on ? AppColors.primary : AppColors.border, width: on ? 1.4 : 1),
        ),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (on) ...[const Icon(Icons.check_rounded, size: 15, color: AppColors.primary), const SizedBox(width: 4)],
          Text(label, style: TextStyle(fontSize: 13, fontWeight: on ? FontWeight.w800 : FontWeight.w600, color: on ? AppColors.primary : AppColors.navy)),
        ]),
      ),
    );
  }
}
