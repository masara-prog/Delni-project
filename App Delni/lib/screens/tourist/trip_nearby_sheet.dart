import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/i18n.dart';
import '../../core/nearby.dart';
import '../../models.dart';
import '../../widgets/offer_ads.dart';
import 'detail_screens.dart';

const double _radiusKm = 25;

class _Spot {
  final String kind;
  final String name;
  final String image;
  final int discount;
  final double km;
  final bool approx;
  final String near;
  final Widget Function() page;
  const _Spot(this.kind, this.name, this.image, this.discount, this.km, this.approx, this.near, this.page);
}

/// Shows, while a trip is open, the hotels, restaurants and malls closest to the trip's stops (its landmarks and its
/// departure city) as the calm ad card at the bottom of the screen, nearest first, those with a Delni discount first.
/// Nothing shows when none is within 25 km.
class TripNearbyLauncher extends StatelessWidget {
  final Trip trip;
  const TripNearbyLauncher({super.key, required this.trip});

  List<({String name, LatLng at, bool approx})> _stops() {
    final out = <({String name, LatLng at, bool approx})>[];
    final dep = cityCenter(trip.departureCity);
    if (dep != null) out.add((name: trip.departureCity, at: dep, approx: true));
    for (final p in trip.places) {
      if (p.lat != 0 && p.lng != 0) {
        out.add((name: p.name, at: LatLng(p.lat, p.lng), approx: false));
      } else {
        final c = cityCenter(p.city);
        if (c != null) out.add((name: p.name, at: c, approx: true));
      }
    }
    return out;
  }

  @override
  Widget build(BuildContext context) {
    final catalog = AppScope.of(context).catalog;
    return ListenableBuilder(
      listenable: catalog,
      builder: (context, _) {
        final stops = _stops();
        if (stops.isEmpty) return const SizedBox.shrink();
        final spots = <_Spot>[];
        void near<T>(
          List<T>? items,
          String kind,
          String Function(T) name,
          String Function(T) image,
          int Function(T) discount,
          String Function(T) maps,
          String Function(T) city,
          Widget Function(T) page,
        ) {
          final found = <_Spot>[];
          for (final it in items ?? <T>[]) {
            final pos = placePosition(maps(it), city(it));
            if (pos == null) continue;
            var best = double.infinity;
            var bestStop = stops.first;
            for (final s in stops) {
              final km = distanceKm(pos.at, s.at);
              if (km < best) {
                best = km;
                bestStop = s;
              }
            }
            if (best <= _radiusKm) {
              found.add(_Spot(kind, name(it), image(it), discount(it), best, pos.approx || bestStop.approx, bestStop.name, () => page(it)));
            }
          }
          found.sort((a, b) => a.km.compareTo(b.km));
          spots.addAll(found.take(6));
        }

        near<Hotel>(
          catalog.hotels,
          'hotel',
          (h) => h.name,
          (h) => h.imageUrl,
          (h) => h.discountPercentage,
          (h) => h.mapsUrl,
          (h) => h.city,
          (h) => HotelDetailsScreen(hotel: h),
        );
        near<Restaurant>(
          catalog.restaurants,
          'restaurant',
          (r) => r.name,
          (r) => r.imageUrl,
          (r) => r.discountPercentage,
          (r) => r.mapsUrl,
          (r) => r.city,
          (r) => RestaurantDetailsScreen(restaurant: r),
        );
        near<Mall>(
          catalog.malls,
          'mall',
          (m) => m.name,
          (m) => m.imageUrl,
          (m) => m.discountPercentage,
          (m) => m.mapsUrl,
          (m) => m.city,
          (m) => MallDetailsScreen(mall: m),
        );
        if (spots.isEmpty) return const SizedBox.shrink();
        spots.sort(
          (a, b) => (b.discount > 0 ? 1 : 0) - (a.discount > 0 ? 1 : 0) != 0 ? (b.discount > 0 ? 1 : 0) - (a.discount > 0 ? 1 : 0) : a.km.compareTo(b.km),
        );
        final isAr = Directionality.of(context) == TextDirection.rtl;
        const look = {
          'hotel': (Icons.hotel_rounded, 'فندق قريب', 'Hotel nearby'),
          'restaurant': (Icons.restaurant_rounded, 'مطعم قريب', 'Dining nearby'),
          'mall': (Icons.local_mall_rounded, 'مول قريب', 'Mall nearby'),
        };
        return OfferCarousel(
          key: ValueKey('near-${trip.id}'),
          items: [
            for (final s in spots)
              OfferAdItem(
                key: 'near-${s.kind}-${s.name}',
                icon: look[s.kind]!.$1,
                kindAr: look[s.kind]!.$2,
                kindEn: look[s.kind]!.$3,
                title: s.name,
                subtitle: context.tr('قريب من ${s.near} · ${formatDistance(s.km, s.approx, true)}', 'Near ${s.near} · ${formatDistance(s.km, s.approx, isAr)}'),
                near: true,
                image: s.image,
                discount: s.discount,
                page: s.page,
              ),
          ],
        );
      },
    );
  }
}
