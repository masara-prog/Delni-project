import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/format.dart';
import '../../core/i18n.dart';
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
        detail: [r.type, r.workingHours].where((x) => x.trim().isNotEmpty).join(' · '),
        page: () => RestaurantDetailsScreen(restaurant: r),
      ),
];

List<OfferAdItem> mallAds(BuildContext context, List<Mall>? malls) => [
  for (final m in malls ?? <Mall>[])
    if (m.discountPercentage > 0)
      OfferAdItem(
        key: 'mall-${m.id}',
        icon: Icons.local_mall_rounded,
        kindAr: 'خصم مول',
        kindEn: 'Mall deal',
        title: m.name,
        subtitle: m.city,
        image: m.imageUrl,
        discount: m.discountPercentage,
        detail:
            m.openingTime.isNotEmpty && m.closingTime.isNotEmpty
                ? context.tr('يفتح ${m.openingTime} – ${m.closingTime}', 'Open ${m.openingTime} – ${m.closingTime}')
                : '',
        page: () => MallDetailsScreen(mall: m),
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

/// The ads at the bottom of the tourist's screens: the home tab shows every discount; each Explore section shows its
/// own kind (trips, hotels, restaurants, malls); the other tabs show none.
class ShellOfferAds extends StatelessWidget {
  const ShellOfferAds({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return ListenableBuilder(
      listenable: Listenable.merge([state.touristTab, state.exploreSection, state.catalog]),
      builder: (context, _) {
        final c = state.catalog;
        final tab = state.touristTab.value;
        final section = state.exploreSection.value;
        final List<OfferAdItem> items;
        final String where;
        if (tab == 0) {
          where = 'home';
          items = [
            ...tripAds(context, c.trips),
            ...eventAds(context, c.events),
            ...hotelAds(context, c.hotels),
            ...restaurantAds(context, c.restaurants),
            ...mallAds(context, c.malls),
          ];
        } else if (tab == 1) {
          where = 'explore-$section';
          items = switch (section) {
            0 => tripAds(context, c.trips),
            2 => hotelAds(context, c.hotels),
            3 => restaurantAds(context, c.restaurants),
            4 => mallAds(context, c.malls),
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
