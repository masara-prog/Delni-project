import 'dart:math' as math;

/// Distances between hotels and restaurants, the same way as the platform (src/lib/nearby.ts).
///
/// A place's position comes from its map link when the link carries coordinates (Google !3d..!4d.., @lat,lng,
/// ?q=lat,lng, Bing cp=lat~lng), otherwise from the centre of its city, and the distance is then approximate.
class LatLng {
  final double lat;
  final double lng;
  const LatLng(this.lat, this.lng);
}

class _City {
  final String ar;
  final String en;
  final List<String> aliases;
  final LatLng at;
  const _City(this.ar, this.en, this.at, [this.aliases = const []]);
}

// City centres (approximate): the names stored with hotels and restaurants
const List<_City> _cities = [
  _City('طرابلس', 'Tripoli', LatLng(32.8872, 13.1913)),
  _City('تاجوراء', 'Tajoura', LatLng(32.8817, 13.35)),
  _City('جنزور', 'Janzour', LatLng(32.817, 13.02)),
  _City('بنغازي', 'Benghazi', LatLng(32.1167, 20.0667)),
  _City('مصراتة', 'Misrata', LatLng(32.3754, 15.0925), ['مصراته']),
  _City('الزاوية', 'Zawiya', LatLng(32.7571, 12.7276), ['الزاويه']),
  _City('صبراتة', 'Sabratha', LatLng(32.7933, 12.4885), ['صبراته']),
  _City('زوارة', 'Zuwara', LatLng(32.9312, 12.082), ['زواره']),
  _City('الخمس', 'Al-Khoms', LatLng(32.6486, 14.2619), ['Khoms', 'لبدة', 'Leptis']),
  _City('زليتن', 'Zliten', LatLng(32.4674, 14.5687)),
  _City('ترهونة', 'Tarhuna', LatLng(32.435, 13.6332), ['ترهونه']),
  _City('بني وليد', 'Bani Walid', LatLng(31.7566, 13.9942)),
  _City('غريان', 'Gharyan', LatLng(32.1722, 13.0203)),
  _City('يفرن', 'Yefren', LatLng(32.0628, 12.5267)),
  _City('نالوت', 'Nalut', LatLng(31.8685, 10.9812)),
  _City('غدامس', 'Ghadames', LatLng(30.1337, 9.5007)),
  _City('سرت', 'Sirte', LatLng(31.2089, 16.5887)),
  _City('هون', 'Hun', LatLng(29.1268, 15.9477)),
  _City('سبها', 'Sabha', LatLng(27.0377, 14.4283)),
  _City('براك', 'Brak', LatLng(27.5496, 14.2776)),
  _City('أوباري', 'Ubari', LatLng(26.5903, 12.7751), ['اوباري']),
  _City('مرزق', 'Murzuq', LatLng(25.9155, 13.9184)),
  _City('غات', 'Ghat', LatLng(24.9647, 10.1728)),
  _City('الكفرة', 'Kufra', LatLng(24.1997, 23.2905)),
  _City('أجدابيا', 'Ajdabiya', LatLng(30.7554, 20.2263), ['اجدابيا']),
  _City('جالو', 'Jalu', LatLng(29.0331, 21.5482)),
  _City('المرج', 'Al Marj', LatLng(32.4925, 20.8312), ['Marj']),
  _City('البيضاء', 'Bayda', LatLng(32.7627, 21.7551), ['البيضا']),
  _City('شحات', 'Shahhat', LatLng(32.8281, 21.8622), ['Cyrene', 'قورينا', 'الجبل الأخضر']),
  _City('درنة', 'Derna', LatLng(32.7648, 22.6367), ['درنه']),
  _City('طبرق', 'Tobruk', LatLng(32.0836, 23.9764)),
];

bool _valid(double lat, double lng) =>
    lat.isFinite && lng.isFinite && lat.abs() <= 90 && lng.abs() <= 180 && !(lat == 0 && lng == 0);

/// The coordinates written in a map link, or null (search links and short links carry none).
LatLng? coordsFromMapsUrl(String? url) {
  if (url == null || url.trim().isEmpty) return null;
  var s = url;
  try {
    s = Uri.decodeFull(url);
  } catch (_) {}
  const n = r'(-?\d{1,3}(?:\.\d+)?)';
  final patterns = [
    RegExp('!3d$n!4d$n'), // Google place data
    RegExp('@$n,$n'), // Google /@lat,lng,zoom
    RegExp('[?&](?:q|query|ll|sll|daddr|destination|center)=$n\\s*,\\s*$n'), // Google ?q=lat,lng
    RegExp('[?&]cp=$n[~,]$n'), // Bing cp=lat~lng
    RegExp('ppois=${n}_$n'), // Bing pinned place
  ];
  for (final re in patterns) {
    final m = re.firstMatch(s);
    if (m != null) {
      final lat = double.tryParse(m.group(1)!);
      final lng = double.tryParse(m.group(2)!);
      if (lat != null && lng != null && _valid(lat, lng)) return LatLng(lat, lng);
    }
  }
  return null;
}

String _norm(String s) => s
    .toLowerCase()
    .replaceAll(RegExp('[إأآ]'), 'ا')
    .replaceAll('ة', 'ه')
    .replaceAll(RegExp(r'\s+'), ' ')
    .trim();

_City? _findCity(String? name) {
  if (name == null || name.trim().isEmpty) return null;
  final n = _norm(name);
  List<String> names(_City c) => [c.ar, c.en, ...c.aliases].map(_norm).toList();
  // An exact name first, so "هون" is not taken for "ترهونة" (which contains it)
  for (final c in _cities) {
    if (names(c).contains(n)) return c;
  }
  for (final c in _cities) {
    if (names(c).any((a) => n.contains(a))) return c;
  }
  return null;
}

/// Where a place is: its map link's coordinates, else its city's centre (approx = true).
({LatLng at, bool approx})? placePosition(String? mapsUrl, String? city) {
  final exact = coordsFromMapsUrl(mapsUrl);
  if (exact != null) return (at: exact, approx: false);
  final c = _findCity(city);
  return c == null ? null : (at: c.at, approx: true);
}

/// Great-circle distance in kilometres.
double distanceKm(LatLng a, LatLng b) {
  const r = 6371.0;
  double rad(double d) => d * math.pi / 180;
  final dLat = rad(b.lat - a.lat);
  final dLng = rad(b.lng - a.lng);
  final h = math.pow(math.sin(dLat / 2), 2) + math.cos(rad(a.lat)) * math.cos(rad(b.lat)) * math.pow(math.sin(dLng / 2), 2);
  return 2 * r * math.asin(math.sqrt(h));
}

String formatDistance(double km, bool approx, bool isAr) {
  final String value;
  if (km < 1) {
    value = '${(km * 1000).round()} ${isAr ? 'م' : 'm'}';
  } else {
    value = '${km < 10 ? km.toStringAsFixed(1) : km.round().toString()} ${isAr ? 'كم' : 'km'}';
  }
  return '${approx ? '≈ ' : ''}$value';
}

/// City names (Arabic) for the "where are you" picker when the device location is not available.
List<String> get libyaCityNames => _cities.map((c) => c.ar).toList();

/// The centre of a known city, or null.
LatLng? cityCenter(String name) => _findCity(name)?.at;
