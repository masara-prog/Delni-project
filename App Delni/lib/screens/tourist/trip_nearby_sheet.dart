import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/i18n.dart';
import '../../core/nearby.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/common.dart';
import '../../widgets/delni_image.dart';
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

/// Opens, every time a trip is opened, a sheet of the hotels, restaurants and malls closest to the trip's stops
/// (its landmarks and its departure city). Nothing shows when none is within 25 km.
class TripNearbyLauncher extends StatefulWidget {
  final Trip trip;
  const TripNearbyLauncher({super.key, required this.trip});

  @override
  State<TripNearbyLauncher> createState() => _TripNearbyLauncherState();
}

class _TripNearbyLauncherState extends State<TripNearbyLauncher> {
  bool _shown = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => Future.delayed(const Duration(milliseconds: 900), _maybeShow));
  }

  List<({String name, LatLng at, bool approx})> _stops() {
    final out = <({String name, LatLng at, bool approx})>[];
    final dep = cityCenter(widget.trip.departureCity);
    if (dep != null) out.add((name: widget.trip.departureCity, at: dep, approx: true));
    for (final p in widget.trip.places) {
      if (p.lat != 0 && p.lng != 0) {
        out.add((name: p.name, at: LatLng(p.lat, p.lng), approx: false));
      } else {
        final c = cityCenter(p.city);
        if (c != null) out.add((name: p.name, at: c, approx: true));
      }
    }
    return out;
  }

  void _maybeShow() {
    if (!mounted || _shown) return;
    final catalog = AppScope.read(context).catalog;
    final stops = _stops();
    if (stops.isEmpty) return;
    List<_Spot> near<T>(List<T>? items, String kind, String Function(T) name, String Function(T) image, int Function(T) discount,
        String Function(T) maps, String Function(T) city, Widget Function(T) page) {
      final out = <_Spot>[];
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
        if (best <= _radiusKm) out.add(_Spot(kind, name(it), image(it), discount(it), best, pos.approx || bestStop.approx, bestStop.name, () => page(it)));
      }
      out.sort((a, b) => a.km.compareTo(b.km));
      return out.take(6).toList();
    }

    final hotels = near<Hotel>(catalog.hotels, 'hotel', (h) => h.name, (h) => h.imageUrl, (h) => h.discountPercentage, (h) => h.mapsUrl, (h) => h.city,
        (h) => HotelDetailsScreen(hotel: h));
    final restaurants = near<Restaurant>(catalog.restaurants, 'restaurant', (r) => r.name, (r) => r.imageUrl, (r) => r.discountPercentage,
        (r) => r.mapsUrl, (r) => r.city, (r) => RestaurantDetailsScreen(restaurant: r));
    final malls = near<Mall>(catalog.malls, 'mall', (m) => m.name, (m) => m.imageUrl, (m) => m.discountPercentage, (m) => m.mapsUrl, (m) => m.city,
        (m) => MallDetailsScreen(mall: m));
    if (hotels.isEmpty && restaurants.isEmpty && malls.isEmpty) return;
    _shown = true;
    showAppSheet<void>(context, builder: (ctx) => _NearbySheet(title: widget.trip.title, hotels: hotels, restaurants: restaurants, malls: malls));
  }

  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}

class _NearbySheet extends StatefulWidget {
  final String title;
  final List<_Spot> hotels;
  final List<_Spot> restaurants;
  final List<_Spot> malls;
  const _NearbySheet({required this.title, required this.hotels, required this.restaurants, required this.malls});

  @override
  State<_NearbySheet> createState() => _NearbySheetState();
}

class _NearbySheetState extends State<_NearbySheet> {
  late String _tab = widget.hotels.isNotEmpty ? 'hotel' : (widget.restaurants.isNotEmpty ? 'restaurant' : 'mall');

  @override
  Widget build(BuildContext context) {
    final ar = context.isAr;
    final tabs = [
      ('hotel', Icons.hotel_rounded, context.tr('فنادق', 'Hotels'), widget.hotels),
      ('restaurant', Icons.restaurant_rounded, context.tr('مطاعم', 'Dining'), widget.restaurants),
      ('mall', Icons.local_mall_rounded, context.tr('مولات', 'Malls'), widget.malls),
    ];
    final list = tabs.firstWhere((t) => t.$1 == _tab).$4;
    return Padding(
      padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(children: [
            const Icon(Icons.place_rounded, color: AppColors.primary),
            const SizedBox(width: 6),
            Expanded(child: Text(context.tr('أماكن قريبة من محطات الرحلة', "Places near the trip's stops"), style: AppText.h2)),
          ]),
          Text(widget.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.bodyMuted),
          const SizedBox(height: 12),
          Wrap(spacing: 8, children: [
            for (final t in tabs)
              ChoiceChip(
                selected: _tab == t.$1,
                showCheckmark: false,
                avatar: Icon(t.$2, size: 16, color: _tab == t.$1 ? Colors.white : AppColors.primary),
                label: Text('${t.$3} ${t.$4.length}'),
                labelStyle: TextStyle(color: _tab == t.$1 ? Colors.white : AppColors.navy, fontWeight: FontWeight.w700),
                selectedColor: AppColors.primary,
                onSelected: t.$4.isEmpty ? null : (_) => setState(() => _tab = t.$1),
              ),
          ]),
          const SizedBox(height: 12),
          ConstrainedBox(
            constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.45),
            child: ListView.separated(
              shrinkWrap: true,
              itemCount: list.length,
              separatorBuilder: (_, __) => const SizedBox(height: 8),
              itemBuilder: (context, i) {
                final s = list[i];
                return Material(
                  color: AppColors.background,
                  borderRadius: BorderRadius.circular(16),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () {
                      final nav = Navigator.of(context);
                      nav.pop();
                      nav.push(MaterialPageRoute(builder: (_) => s.page()));
                    },
                    child: Padding(
                      padding: const EdgeInsets.all(8),
                      child: Row(children: [
                        DelniImage(s.image, width: 64, height: 64, borderRadius: BorderRadius.circular(12), fallbackIcon: Icons.place_rounded),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text(s.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.label.copyWith(fontSize: 14)),
                            Text(context.tr('قرب ${s.near}', 'Near ${s.near}'), maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption),
                            const SizedBox(height: 4),
                            Wrap(spacing: 6, children: [
                              StatusBadge(
                                label: s.approx && s.km < 1 ? context.tr('المدينة نفسها', 'Same city') : formatDistance(s.km, s.approx, ar),
                                tone: Tone.primary,
                                dense: true,
                              ),
                              if (s.discount > 0) StatusBadge(label: context.tr('خصم ${s.discount}%', '${s.discount}% off'), tone: Tone.orange, dense: true),
                            ]),
                          ]),
                        ),
                        Icon(ar ? Icons.chevron_left_rounded : Icons.chevron_right_rounded, color: AppColors.mutedText),
                      ]),
                    ),
                  ),
                );
              },
            ),
          ),
          const SizedBox(height: 12),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: OutlinedButton(onPressed: () => Navigator.of(context).pop(), child: Text(context.tr('لاحقاً', 'Later'))),
          ),
        ],
      ),
    );
  }
}
