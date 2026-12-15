import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/i18n.dart';
import '../../core/nearby.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/delni_image.dart';
import 'detail_screens.dart';
import '../../widgets/motion.dart';
import 'detail_widgets.dart';

const double _radiusKm = 20;
const int _perKind = 4;

class _Near {
  final String id;
  final String name;
  final String city;
  final String image;
  final double km;
  final bool approx;
  final Widget Function() page;
  const _Near(this.id, this.name, this.city, this.image, this.km, this.approx, this.page);
}

/// "Nearby": up to four hotels, restaurants and malls within 20 km of this place, nearest first,
/// from the catalog already loaded for the explore tab (same rules as the platform's details window).
class NearbyPlacesSection extends StatelessWidget {
  /// 'hotel', 'restaurant' or 'mall': the kind of the place being shown, so it is left out of its own list.
  final String kind;
  final String id;
  final String mapsUrl;
  final String city;

  const NearbyPlacesSection({super.key, required this.kind, required this.id, required this.mapsUrl, required this.city});

  @override
  Widget build(BuildContext context) {
    final catalog = AppScope.of(context).catalog;
    return ListenableBuilder(
      listenable: catalog,
      builder: (context, _) {
        final origin = placePosition(mapsUrl, city);
        if (origin == null) return const SizedBox.shrink();
        if (catalog.hotels == null && catalog.restaurants == null && catalog.malls == null) {
          // Opened before the catalog loaded (e.g. from favourites): load it after this frame
          if (!catalog.loading) WidgetsBinding.instance.addPostFrameCallback((_) => catalog.load());
          return const SizedBox.shrink();
        }

        List<_Near> pick<T>(List<T>? items, String itemKind, String Function(T) idOf, String Function(T) nameOf,
            String Function(T) cityOf, String Function(T) imageOf, String Function(T) mapsOf, Widget Function(T) pageOf) {
          final out = <_Near>[];
          for (final t in items ?? <T>[]) {
            final tid = idOf(t);
            if (itemKind == kind && tid == id) continue;
            final p = placePosition(mapsOf(t), cityOf(t));
            if (p == null) continue;
            final km = distanceKm(origin.at, p.at);
            if (km > _radiusKm) continue;
            out.add(_Near(tid, nameOf(t), cityOf(t), imageOf(t), km, origin.approx || p.approx, () => pageOf(t)));
          }
          out.sort((a, b) => a.km.compareTo(b.km));
          return out.take(_perKind).toList();
        }

        final hotels = pick<Hotel>(catalog.hotels, 'hotel', (h) => h.id, (h) => h.name, (h) => h.city, (h) => h.imageUrl,
            (h) => h.mapsUrl, (h) => HotelDetailsScreen(hotel: h));
        final restaurants = pick<Restaurant>(catalog.restaurants, 'restaurant', (r) => r.id, (r) => r.name, (r) => r.city,
            (r) => r.imageUrl, (r) => r.mapsUrl, (r) => RestaurantDetailsScreen(restaurant: r));
        final malls = pick<Mall>(catalog.malls, 'mall', (m) => m.id, (m) => m.name, (m) => m.city, (m) => m.imageUrl,
            (m) => m.mapsUrl, (m) => MallDetailsScreen(mall: m));
        if (hotels.isEmpty && restaurants.isEmpty && malls.isEmpty) return const SizedBox.shrink();

        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            DetailSection(
              title: context.tr('أماكن قريبة منك', 'Places nearby'),
              subtitle: origin.approx
                  ? context.tr('المسافات تقريبية من مركز المدينة', 'Distances are approximate, from the city centre')
                  : context.tr('ضمن 20 كم من هذا المكان', 'Within 20 km of this place'),
            ),
            if (hotels.isNotEmpty) _Group(title: context.tr('فنادق وأماكن إقامة', 'Hotels and stays'), icon: Icons.hotel_rounded, items: hotels),
            if (restaurants.isNotEmpty)
              _Group(title: context.tr('مطاعم ومقاهٍ', 'Restaurants and cafés'), icon: Icons.restaurant_rounded, items: restaurants),
            if (malls.isNotEmpty)
              _Group(title: context.tr('مولات ومراكز تجارية', 'Malls and shopping centres'), icon: Icons.local_mall_rounded, items: malls),
          ],
        );
      },
    );
  }
}

class _Group extends StatelessWidget {
  final String title;
  final IconData icon;
  final List<_Near> items;
  const _Group({required this.title, required this.icon, required this.items});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: Gap.md),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(bottom: Gap.sm),
            child: Row(
              children: [
                Icon(icon, size: 16, color: AppColors.primary),
                const SizedBox(width: 6),
                Text(title, style: AppText.label.copyWith(fontSize: 13, fontWeight: FontWeight.w800)),
              ],
            ),
          ),
          SizedBox(
            height: 176,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: items.length,
              separatorBuilder: (_, __) => const SizedBox(width: 10),
              itemBuilder: (context, i) => Reveal(index: i, axis: Axis.horizontal, child: _NearCard(item: items[i], fallbackIcon: icon)),
            ),
          ),
        ],
      ),
    );
  }
}

class _NearCard extends StatelessWidget {
  final _Near item;
  final IconData fallbackIcon;
  const _NearCard({required this.item, required this.fallbackIcon});

  @override
  Widget build(BuildContext context) {
    final sameCity = item.approx && item.km < 1;
    final distance = sameCity ? context.tr('المدينة نفسها', 'Same city') : formatDistance(item.km, item.approx, context.isAr);
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.md),
      clipBehavior: Clip.antiAlias,
      child: Pressable(scale: 0.98, child: InkWell(
        onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => item.page())),
        child: SizedBox(
          width: 150,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  DelniImage(item.image, width: 150, height: 100, fit: BoxFit.cover, fallbackIcon: fallbackIcon),
                  PositionedDirectional(
                    top: 6,
                    start: 6,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.92), borderRadius: BorderRadius.circular(20)),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Icon(Icons.near_me_rounded, size: 11, color: AppColors.primary),
                          const SizedBox(width: 3),
                          Text(distance, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: AppColors.primary)),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(9, 8, 9, 0),
                child: Text(item.name, maxLines: 2, overflow: TextOverflow.ellipsis, style: AppText.label.copyWith(fontSize: 12.5, height: 1.3)),
              ),
              if (item.city.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.fromLTRB(9, 2, 9, 0),
                  child: Text(item.city, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption.copyWith(fontSize: 11)),
                ),
            ],
          ),
        ),
      )),
    );
  }
}
