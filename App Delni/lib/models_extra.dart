import 'models.dart';

/// A beach or a Libyan handicraft (GET /beaches, /handicrafts).
class ExploreEntry {
  final String id;
  final String name;
  final String place; // city or landmark
  final String tag; // beach type or landmark
  final String description;
  final List<String> photos;
  final String mapsUrl;
  final List<String> chips; // beach features, craft materials
  final List<(String, String)> facts; // label, value

  ExploreEntry({
    required this.id,
    required this.name,
    required this.place,
    this.tag = '',
    this.description = '',
    this.photos = const [],
    this.mapsUrl = '',
    this.chips = const [],
    this.facts = const [],
  });

  static List<String> _list(dynamic v) => v is List ? v.map((e) => jStr(e)).where((e) => e.isNotEmpty).toList() : const [];

  /// 0 or missing means free entry; otherwise the fee per person in dinars
  static String _entry(dynamic v) {
    final fee = double.tryParse('${v ?? ''}') ?? 0;
    if (fee <= 0) return 'مجاني';
    final text = fee == fee.roundToDouble() ? fee.toStringAsFixed(0) : fee.toStringAsFixed(1);
    return '$text د.ل للشخص';
  }

  factory ExploreEntry.beach(Map<String, dynamic> j) => ExploreEntry(
        id: jStr(j['beach_id']),
        name: jStr(j['beach_name']),
        place: jStr(j['city']),
        tag: jStr(j['beach_type']).isEmpty ? '' : (RegExp('بحيرة|واحة').hasMatch(jStr(j['beach_type'])) ? jStr(j['beach_type']) : 'شاطئ ${jStr(j['beach_type'])}'),
        description: jStr(j['description']),
        photos: _list(j['photos']),
        mapsUrl: jStr(j['google_maps_url']),
        chips: _list(j['features']),
        facts: [
          ('المدينة', jStr(j['city'])),
          ('النوع', jStr(j['beach_type'])),
          ('الدخول', _entry(j['entry_fee'])),
        ].where((f) => f.$2.isNotEmpty).toList(),
      );

  /// A craft has a type (one of six), its own city and whether training courses are offered; no contract, no materials
  factory ExploreEntry.craft(Map<String, dynamic> j) {
    final courses = j['has_courses'] == true || '${j['has_courses']}' == '1';
    return ExploreEntry(
      id: jStr(j['craft_id']),
      name: jStr(j['craft_name']),
      place: jStr(j['city']),
      tag: jStr(j['craft_type']),
      description: jStr(j['description']),
      photos: _list(j['photos']),
      mapsUrl: jStr(j['google_maps_url']),
      chips: courses ? const ['دورات تعليمية متاحة'] : const [],
      facts: [
        ('نوع الصناعة', jStr(j['craft_type'])),
        ('المدينة', jStr(j['city'])),
        ('الدورات التعليمية', courses ? 'متاحة' : 'غير متاحة'),
      ].where((f) => f.$2.isNotEmpty).toList(),
    );
  }
}

/// «تجارب السياح»: photos and an optional comment.
class TouristExperience {
  final String id;
  final String touristName;
  final String comment;
  final String createdAt;
  final List<String> photos;
  final bool mine;

  TouristExperience({required this.id, required this.touristName, this.comment = '', this.createdAt = '', this.photos = const [], this.mine = false});

  factory TouristExperience.fromJson(Map<String, dynamic> j) => TouristExperience(
        id: jStr(j['experience_id']),
        touristName: jStr(j['tourist_name']).isEmpty ? 'سائح' : jStr(j['tourist_name']),
        comment: jStr(j['comment_text']),
        createdAt: jStr(j['created_at']),
        photos: j['photos'] is List ? (j['photos'] as List).map(jStr).where((e) => e.isNotEmpty).toList() : const [],
        mine: j['mine'] == true,
      );
}

/// «ماذا تأخذ معك»: a souvenir of a landmark.
class Souvenir {
  final String id;
  final String name;
  final String photo;
  final String place;
  Souvenir({required this.id, required this.name, required this.photo, required this.place});
  factory Souvenir.fromJson(Map<String, dynamic> j) =>
      Souvenir(id: jStr(j['souvenir_id']), name: jStr(j['souvenir_name']), photo: jStr(j['photo_url']), place: jStr(j['place_name']));
}

/// «لا تفوّتها»: what the admin suggests for a trip (a thing to carry, clothes, a dish, a landmark, an experience,
/// a view or a gift). Rows of trip_highlights, as on the platform.
class TripHighlight {
  final String id;
  final String category; // غرض | لباس | أكلة | أثر | تجربة | منظر | هدية
  final String title;
  final String description;
  final String place;
  final String photo;
  TripHighlight({required this.id, required this.category, required this.title, this.description = '', this.place = '', this.photo = ''});
  factory TripHighlight.fromJson(Map<String, dynamic> j) => TripHighlight(
        id: jStr(j['highlight_id']),
        category: jStr(j['category']),
        title: jStr(j['title']),
        description: jStr(j['description']),
        place: jStr(j['location_name']),
        photo: jStr(j['photo_url']),
      );
}

/// One thing in «حقيبتي»: something of «ماذا تأخذ معك؟» the tourist will take, and whether it was checked.
class BagItem {
  final String id; // h<highlight_id> or s<souvenir_id>
  final String category;
  final String title;
  final String description;
  final String place;
  final String photo;
  final bool packed;
  BagItem({required this.id, required this.category, required this.title, this.description = '', this.place = '', this.photo = '', this.packed = false});
  factory BagItem.fromJson(Map<String, dynamic> j) => BagItem(
        id: jStr(j['item_id']),
        category: jStr(j['category']),
        title: jStr(j['title']),
        description: jStr(j['description']),
        place: jStr(j['place_name']),
        photo: jStr(j['photo_url']),
        packed: j['is_packed'] == true,
      );
  BagItem withPacked(bool v) => BagItem(id: id, category: category, title: title, description: description, place: place, photo: photo, packed: v);
}

/// The bag of one trip. [date] is the booked day (empty when a daily trip is not booked yet).
class BagTrip {
  final String type; // daily / weekly
  final String tripId;
  final String title;
  final String city;
  final String photo;
  final String date;
  final bool past;
  final List<BagItem> items;
  BagTrip({required this.type, required this.tripId, required this.title, this.city = '', this.photo = '', this.date = '', this.past = false, required this.items});
  factory BagTrip.fromJson(Map<String, dynamic> j) => BagTrip(
        type: jStr(j['trip_type']),
        tripId: jStr(j['trip_id']),
        title: jStr(j['trip_title']),
        city: jStr(j['departure_city']),
        photo: jStr(j['photo']),
        date: jStr(j['departure_date']),
        past: j['is_past'] == true,
        items: jMaps(j['items']).map(BagItem.fromJson).toList(),
      );
  BagTrip withItems(List<BagItem> list) => BagTrip(type: type, tripId: tripId, title: title, city: city, photo: photo, date: date, past: past, items: list);
  int get packed => items.where((i) => i.packed).length;
  bool get ready => packed == items.length;
}

/// Delni discount pass (QR) of a hotel, restaurant or promotional ad.
class DiscountPass {
  final String code;
  final String verifyPath;
  final String verifyUrl; // full link reachable from other phones ('' when the server does not know it)
  final String touristName;
  final String touristRef;
  final String placeName;
  final String placeKind;
  final String city;
  final int discount;
  final DateTime? expiresAt;
  DiscountPass({
    required this.code,
    required this.verifyPath,
    this.verifyUrl = '',
    required this.touristName,
    required this.touristRef,
    required this.placeName,
    required this.placeKind,
    required this.city,
    required this.discount,
    this.expiresAt,
  });
  factory DiscountPass.fromJson(Map<String, dynamic> j) => DiscountPass(
        code: jStr(j['code']),
        verifyPath: jStr(j['verify_path']),
        verifyUrl: jStr(j['verify_url']),
        touristName: jStr(j['tourist_name']),
        touristRef: jStr(j['tourist_ref']),
        placeName: jStr(j['place_name']),
        placeKind: jStr(j['place_kind']),
        city: jStr(j['city']),
        discount: jInt(j['discount']),
        expiresAt: DateTime.tryParse(jStr(j['expires_at'])),
      );
}

/// One of the advertiser's own ads (GET /my/events) with its review status.
class AdvertiserAd {
  final DelniEvent event;
  final String status; // بانتظار المراجعة / منشور / مرفوض
  final String rejectionReason;
  final String createdAt;
  final int proposedDiscount;

  AdvertiserAd({required this.event, required this.status, this.rejectionReason = '', this.createdAt = '', this.proposedDiscount = 0});

  factory AdvertiserAd.fromJson(Map<String, dynamic> j) => AdvertiserAd(
        event: DelniEvent.fromJson(j),
        status: jStr(j['status']),
        rejectionReason: jStr(j['rejection_reason']),
        createdAt: jStr(j['created_at']),
        proposedDiscount: jInt(j['proposed_discount']),
      );
}
