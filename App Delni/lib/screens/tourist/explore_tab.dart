import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/i18n.dart';
import '../../core/my_location.dart';
import '../../core/nearby.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/cards.dart';
import '../../widgets/common.dart';
import '../../widgets/states.dart';
import 'detail_screens.dart';
import '../../widgets/motion.dart';
import '../../widgets/perks_dialog.dart';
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
  late final CatalogStore _catalog;
  late final ValueNotifier<int> _shellTab;

  /// The discount offer opens every time the hotels or restaurants list is opened; this remembers that it was
  /// already shown for the visit in progress (it resets when the tourist moves to another tab).
  final Set<int> _perksShown = {};

  @override
  void initState() {
    super.initState();
    _section = AppScope.read(context).exploreSection;
    _tabs = TabController(length: 6, vsync: this, initialIndex: _section.value);
    _section.addListener(_syncSection);
    _tabs.addListener(() {
      if (!_tabs.indexIsChanging) {
        _section.value = _tabs.index;
        // Leaving hotels or restaurants: the offer opens again on the next visit
        _perksShown.removeWhere((i) => i != _tabs.index);
        _maybeShowPerks();
      }
    });
    _catalog = AppScope.read(context).catalog;
    _catalog.addListener(_maybeShowPerks);
    _shellTab = AppScope.read(context).touristTab..addListener(_onShellTab);
    WidgetsBinding.instance.addPostFrameCallback((_) => _maybeShowPerks());
  }

  /// Hotels (2) and restaurants (3): the first visit in a session opens the Delni discount offer,
  /// once the list has loaded so it can name the real partners.
  // Coming back to «استكشف» on hotels or restaurants opens the offer again
  void _onShellTab() {
    if (_shellTab.value != 1) {
      _perksShown.clear();
    } else {
      _maybeShowPerks();
    }
  }

  void _maybeShowPerks() {
    if (!mounted || !(ModalRoute.of(context)?.isCurrent ?? false) || _shellTab.value != 1) return;
    final i = _tabs.index;
    if ((i != 2 && i != 3) || _perksShown.contains(i)) return;
    final List<PerkPlace>? places = i == 2
        ? _catalog.hotels
            ?.map((h) => PerkPlace(
                  name: h.name,
                  city: h.city,
                  image: h.imageUrl,
                  discount: h.discountPercentage,
                  onOpen: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => HotelDetailsScreen(hotel: h))),
                ))
            .toList()
        : _catalog.restaurants
            ?.map((r) => PerkPlace(
                  name: r.name,
                  city: r.city,
                  image: r.imageUrl,
                  discount: r.discountPercentage,
                  onOpen: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => RestaurantDetailsScreen(restaurant: r))),
                ))
            .toList();
    if (places == null) return;
    _perksShown.add(i);
    showDelniPerks(context, hotels: i == 2, places: places);
  }

  void _syncSection() {
    if (_tabs.index != _section.value) _tabs.animateTo(_section.value);
  }

  @override
  void dispose() {
    _section.removeListener(_syncSection);
    _catalog.removeListener(_maybeShowPerks);
    _shellTab.removeListener(_onShellTab);
    _tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final catalog = AppScope.of(context).catalog;
    return Scaffold(
      appBar: AppBar(
        centerTitle: false,
        title: Text(context.tr('استكشف', 'Explore'), style: AppText.h1),
        bottom: TabBar(
          controller: _tabs,
          isScrollable: true,
          tabAlignment: TabAlignment.start,
          indicatorSize: TabBarIndicatorSize.tab,
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 8),
          labelPadding: const EdgeInsets.symmetric(horizontal: 14),
          tabs: [
            for (final (icon, ar, en) in const [
              (Icons.route_rounded, 'الرحلات', 'Trips'),
              (Icons.account_balance_rounded, 'المعالم', 'Landmarks'),
              (Icons.hotel_rounded, 'الفنادق', 'Hotels'),
              (Icons.restaurant_rounded, 'المطاعم', 'Dining'),
              (Icons.local_mall_rounded, 'المولات', 'Malls'),
              (Icons.badge_rounded, 'المرشدون', 'Guides'),
            ])
              Tab(
                height: 40,
                child: Row(mainAxisSize: MainAxisSize.min, children: [Icon(icon, size: 18), const SizedBox(width: 6), Text(context.tr(ar, en))]),
              ),
          ],
        ),
      ),
      body: ListenableBuilder(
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
              grid: true,
              itemBuilder: (p) => PlaceCard(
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
              matches: (r, q) => r.name.contains(q) || r.city.contains(q) || r.type.contains(q),
              position: (r) => placePosition(r.mapsUrl, r.city),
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
              matches: (m, q) => m.name.contains(q) || m.city.contains(q) || m.address.contains(q) || m.services.any((s) => s.contains(q)),
              position: (m) => placePosition(m.mapsUrl, m.city),
              // Malls open sorted by distance: the tourist asked for the nearest first
              startNearest: true,
              itemBuilder: (m) => MallCard(
                mall: m,
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => MallDetailsScreen(mall: m))),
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
  });

  @override
  State<_CatalogList<T>> createState() => _CatalogListState<T>();
}

class _CatalogListState<T> extends State<_CatalogList<T>> with AutomaticKeepAliveClientMixin {
  String _query = '';
  String _city = '';
  String _type = 'all';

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

    return RefreshIndicator(
      onRefresh: widget.catalog.load,
      child: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(Gap.page, Gap.lg, Gap.page, Gap.md),
              child: TextField(
                onChanged: (v) => setState(() => _query = v),
                decoration: InputDecoration(
                  hintText: widget.searchHint,
                  prefixIcon: const Icon(Icons.search_rounded),
                  isDense: true,
                ),
              ),
            ),
          ),
          if (widget.position != null) SliverToBoxAdapter(child: _locationBar(context, filtered.length)),
          if (kinds.isNotEmpty)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.only(bottom: Gap.sm),
                child: ChoiceChipsRow<String>(
                  options: [
                    ('all', context.tr('كل الأنواع', 'All types')),
                    ...kinds.map((k) => (k, widget.kindLabel?.call(k) ?? k)),
                  ],
                  selected: _type,
                  onSelected: (v) => setState(() => _type = v),
                ),
              ),
            ),
          if (cities.isNotEmpty)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.only(bottom: Gap.md),
                child: ChoiceChipsRow<String>(
                  options: [('', context.tr('كل المدن', 'All cities')), ...cities.map((c) => (c, c))],
                  selected: _city,
                  onSelected: (v) => setState(() => _city = v),
                ),
              ),
            ),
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
                        : context.tr('جرّب كلمة بحث أخرى أو مدينة مختلفة.', 'Try another search or city.'),
              ),
            )
          else if (widget.grid)
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
              sliver: SliverGrid(
                gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                  maxCrossAxisExtent: 220,
                  mainAxisSpacing: 12,
                  crossAxisSpacing: 12,
                  childAspectRatio: 0.74,
                ),
                delegate: SliverChildBuilderDelegate((_, i) => withDistance(filtered[i], widget.itemBuilder(filtered[i])),
                    childCount: filtered.length),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
              sliver: SliverList.separated(
                itemCount: filtered.length,
                separatorBuilder: (_, __) => const SizedBox(height: Gap.lg),
                itemBuilder: (_, i) => Reveal(index: i, child: withDistance(filtered[i], widget.itemBuilder(filtered[i]))),
              ),
            ),
        ],
      ),
    );
  }

  Widget _locationBar(BuildContext context, int count) {
    Widget chip(String value, IconData icon, String label) {
      final on = _loc == value;
      return FilterChip(
        selected: on,
        showCheckmark: false,
        avatar: Icon(icon, size: 17, color: on ? Colors.white : AppColors.primary),
        label: Text(label),
        labelStyle: TextStyle(color: on ? Colors.white : AppColors.navy, fontWeight: FontWeight.w700),
        selectedColor: AppColors.primary,
        onSelected: (_) => _setLoc(value),
      );
    }

    final status = switch (_loc == 'off' ? null : _me.state) {
      null || LocState.idle => null,
      LocState.locating => Row(children: [
          const SizedBox(width: 14, height: 14, child: CircularProgressIndicator(strokeWidth: 2)),
          const SizedBox(width: 8),
          Text(context.tr('جارٍ تحديد موقعك...', 'Finding your location...'), style: AppText.caption),
        ]),
      LocState.ready => Row(children: [
          Icon(_me.approx ? Icons.location_city_rounded : Icons.my_location_rounded, size: 15, color: AppColors.primary),
          const SizedBox(width: 6),
          Expanded(
            child: Text(
              _me.approx
                  ? context.tr('المسافات من مركز ${_me.city} · $count نتيجة', 'Distances from ${_me.city} centre · $count results')
                  : context.tr('المسافات من موقعك الحالي · $count نتيجة', 'Distances from where you are · $count results'),
              style: AppText.caption,
            ),
          ),
          _cityMenu(context, context.tr('تغيير', 'Change')),
          TextButton(onPressed: _me.locate, child: Text(context.tr('تحديث موقعي', 'Update'))),
        ]),
      LocState.denied => Row(children: [
          const Icon(Icons.location_off_rounded, size: 15, color: AppColors.mutedText),
          const SizedBox(width: 6),
          Expanded(
            child: Text(context.tr('تعذّر معرفة موقعك. اختر مدينتك:', 'Could not get your location. Pick your city:'),
                style: AppText.caption),
          ),
          _cityMenu(context, context.tr('اختر المدينة', 'Pick city')),
        ]),
    };

    return Padding(
      padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.sm),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(spacing: 8, runSpacing: 8, children: [
            chip('near', Icons.near_me_rounded, context.tr('الأقرب إليّ', 'Nearest to me')),
            chip('within', Icons.radar_rounded, context.tr('ضمن 50 كم مني', 'Within 50 km')),
          ]),
          if (status != null) Padding(padding: const EdgeInsets.only(top: 6), child: status),
        ],
      ),
    );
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
