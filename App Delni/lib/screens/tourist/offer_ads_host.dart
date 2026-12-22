import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/format.dart';
import '../../core/i18n.dart';
import '../../core/my_location.dart';
import '../../core/nearby.dart';
import '../../models.dart';
import '../../widgets/offer_ads.dart';
import 'detail_screens.dart';
import 'events_screens.dart';
import 'trip_details_screen.dart';

String _money(BuildContext context, double v) => context.tr('${v.round()} د.ل', '${v.round()} LYD');

/// The trips with a running offer, as ads
List<OfferAdItem> tripAds(BuildContext context, List<Trip>? trips) => [
  for (final t in trips ?? <Trip>[])
    if (t.activeOffer != null && t.activeOffer!.discount > 0)
      OfferAdItem(
        key: 'trip-${t.id}',
        icon: Icons.route_rounded,
        kindAr: 'عرض رحلة',
        kindEn: 'Trip offer',
        title: t.title,
        subtitle: t.departureCity,
        image: t.imageUrl,
        discount: t.activeOffer!.discount.round(),
        detail:
            t.activeOffer!.endDate.isNotEmpty
                ? context.tr('العرض ساري حتى ${context.date(t.activeOffer!.endDate)}', 'Until ${context.date(t.activeOffer!.endDate)}')
                : '',
        price: t.offerAppliesNow ? context.tr('${_money(context, t.offerPrice)} للمقعد', '${_money(context, t.offerPrice)} / seat') : '',
        oldPrice: t.offerAppliesNow ? _money(context, t.price) : '',
        page: () => TripDetailsScreen(trip: t),
      ),
];

List<OfferAdItem> hotelAds(BuildContext context, List<Hotel>? hotels) => [
  for (final h in hotels ?? <Hotel>[])
    if (h.discountPercentage > 0)
      OfferAdItem(
        key: 'hotel-${h.id}',
        icon: Icons.hotel_rounded,
        kindAr: 'خصم فندق',
        kindEn: 'Hotel deal',
        title: h.name,
        subtitle: h.city,
        image: h.imageUrl,
        discount: h.discountPercentage,
        detail: h.starRating > 0 ? '★' * h.starRating : '',
        page: () => HotelDetailsScreen(hotel: h),
      ),
];

List<OfferAdItem> restaurantAds(BuildContext context, List<Restaurant>? restaurants) => [
  for (final r in restaurants ?? <Restaurant>[])
    if (r.discountPercentage > 0)
      OfferAdItem(
        key: 'restaurant-${r.id}',
        icon: Icons.restaurant_rounded,
        kindAr: 'خصم مطعم',
        kindEn: 'Dining deal',
        title: r.name,
        subtitle: r.city,
        image: r.imageUrl,
        discount: r.discountPercentage,
        detail: r.type.trim(),
        page: () => RestaurantDetailsScreen(restaurant: r),
      ),
];

List<OfferAdItem> eventAds(BuildContext context, List<DelniEvent>? events) => [
  for (final e in events ?? <DelniEvent>[])
    if (e.discount > 0)
      OfferAdItem(
        key: 'event-${e.id}',
        icon: Icons.campaign_rounded,
        kindAr: 'فعالية',
        kindEn: 'Event',
        title: e.title,
        subtitle: [e.venue, e.city].where((x) => x.trim().isNotEmpty).join(' · '),
        image: e.imageUrl,
        discount: e.discount,
        detail: e.startDate.isNotEmpty ? context.date(e.startDate) : '',
        page: () => EventDetailsScreen(event: e),
      ),
];

/// Every mall as an ad (malls have no discount): the ones near the tourist first, with their distance
List<OfferAdItem> mallAds(BuildContext context, CatalogStore c) {
  final near = nearbyAds(context, c, {'mall'});
  final shown = near.map((a) => a.key.replaceFirst('me-mall-', '')).toSet();
  return [
    ...near,
    for (final m in c.malls ?? <Mall>[])
      if (!m.isSuspended && !shown.contains(m.id))
        OfferAdItem(
          key: 'mall-${m.id}',
          icon: Icons.local_mall_rounded,
          kindAr: 'مول ومركز تجاري',
          kindEn: 'Shopping mall',
          title: m.name,
          subtitle: m.city,
          image: m.imageUrl,
          discount: 0,
          detail: m.storesCount > 0 ? context.tr('${m.storesCount} محلاً', '${m.storesCount} stores') : '',
          page: () => MallDetailsScreen(mall: m),
        ),
  ];
}

/// Places near the tourist (device location or picked city), within 50 km, nearest first: hotels, restaurants and/or
/// malls, as promotional ads. Same as the platform: nearby places are promoted, not listed inside a place's details.
List<OfferAdItem> nearbyAds(BuildContext context, CatalogStore c, Set<String> kinds) {
  final me = MyLocation.instance;
  final origin = me.state == LocState.ready ? me.at : null;
  if (origin == null) return const [];
  final isAr = Directionality.of(context) == TextDirection.rtl;
  final found = <(double, OfferAdItem)>[];
  void add(String kind, String id, String name, String image, int discount, String maps, String city, IconData icon, String ar, String en, Widget Function() page) {
    final pos = placePosition(maps, city);
    if (pos == null) return;
    final km = distanceKm(origin, pos.at);
    if (km > 50) return;
    found.add((
      km,
      OfferAdItem(
        key: 'me-$kind-$id',
        icon: icon,
        kindAr: ar,
        kindEn: en,
        title: name,
        subtitle: context.tr('${formatDistance(km, pos.approx || me.approx, true)} منك', '${formatDistance(km, pos.approx || me.approx, isAr)} from you'),
        near: true,
        image: image,
        discount: discount,
        page: page,
      ),
    ));
  }

  if (kinds.contains('hotel')) {
    for (final h in c.hotels ?? <Hotel>[]) {
      add('hotel', h.id, h.name, h.imageUrl, h.discountPercentage, h.mapsUrl, h.city, Icons.hotel_rounded, 'فندق قريب منك', 'Hotel near you', () => HotelDetailsScreen(hotel: h));
    }
  }
  if (kinds.contains('restaurant')) {
    for (final r in c.restaurants ?? <Restaurant>[]) {
      add('restaurant', r.id, r.name, r.imageUrl, r.discountPercentage, r.mapsUrl, r.city, Icons.restaurant_rounded, 'مطعم قريب منك', 'Dining near you',
          () => RestaurantDetailsScreen(restaurant: r));
    }
  }
  if (kinds.contains('mall')) {
    for (final m in c.malls ?? <Mall>[]) {
      add('mall', m.id, m.name, m.imageUrl, 0, m.mapsUrl, m.city, Icons.local_mall_rounded, 'مول قريب منك', 'Mall near you', () => MallDetailsScreen(mall: m));
    }
  }
  found.sort((a, b) => a.$1.compareTo(b.$1));
  return found.take(8).map((e) => e.$2).toList();
}

/// The ads at the bottom of the tourist's screens (as on the platform): the home tab shows every ad (all the discounts
/// and all the malls); each Explore section shows only its own kind (trips, hotels, restaurants, malls); the other tabs none.
class ShellOfferAds extends StatelessWidget {
  const ShellOfferAds({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return ListenableBuilder(
      listenable: Listenable.merge([state.touristTab, state.exploreSection, state.catalog, MyLocation.instance]),
      builder: (context, _) {
        final c = state.catalog;
        final tab = state.touristTab.value;
        final section = state.exploreSection.value;
        final List<OfferAdItem> items;
        final String where;
        if (tab == 0) {
          where = 'home';
          // Location known: the places around the tourist first, nearest first (as on the platform), then the trip and event offers
          final near = nearbyAds(context, c, {'hotel', 'restaurant', 'mall'});
          items = near.isNotEmpty
              ? [...near, ...tripAds(context, c.trips), ...eventAds(context, c.events)]
              : [
                  ...tripAds(context, c.trips),
                  ...eventAds(context, c.events),
                  ...hotelAds(context, c.hotels),
                  ...restaurantAds(context, c.restaurants),
                  ...mallAds(context, c),
                ];
        } else if (tab == 1) {
          where = 'explore-$section';
          items = switch (section) {
            0 => tripAds(context, c.trips),
            2 => hotelAds(context, c.hotels),
            3 => restaurantAds(context, c.restaurants),
            4 => mallAds(context, c),
            _ => const <OfferAdItem>[],
          };
        } else {
          where = 'none';
          items = const [];
        }
        if (items.isEmpty) return const SizedBox.shrink();
        // A new screen starts its own card (it slides in again)
        return OfferCarousel(key: ValueKey(where), items: items);
      },
    );
  }
}
