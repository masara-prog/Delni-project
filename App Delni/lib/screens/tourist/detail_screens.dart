import 'package:flutter/material.dart';
import '../../core/app_state.dart';
import '../../core/format.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/cards.dart';
import '../../widgets/common.dart';
import '../../widgets/contact.dart';
import '../../widgets/delni_image.dart';
import '../../widgets/favorite_heart.dart';
import '../../widgets/motion.dart';
import 'detail_widgets.dart';
import 'extras.dart';
import 'nearby_places.dart';
import 'private_trip_screen.dart';
import 'restaurant_branches.dart';
import 'trip_details_screen.dart';

/// An icon for an amenity / feature from its words (falls back to a check mark).
IconData amenityIcon(String text) {
  final t = text.toLowerCase();
  if (t.contains('واي') || t.contains('wifi') || t.contains('wi-fi') || t.contains('انترنت') || t.contains('إنترنت')) return Icons.wifi_rounded;
  if (t.contains('مسبح') || t.contains('pool')) return Icons.pool_rounded;
  if (t.contains('موقف') || t.contains('parking')) return Icons.local_parking_rounded;
  if (t.contains('مطعم') || t.contains('restaurant')) return Icons.restaurant_rounded;
  if (t.contains('إفطار') || t.contains('افطار') || t.contains('فطور') || t.contains('breakfast')) return Icons.free_breakfast_rounded;
  if (t.contains('إطلالة') || t.contains('اطلالة') || t.contains('بحر') || t.contains('view')) return Icons.waves_rounded;
  if (t.contains('غرف') || t.contains('room')) return Icons.room_service_rounded;
  if (t.contains('رياض') || t.contains('جيم') || t.contains('gym') || t.contains('لياق')) return Icons.fitness_center_rounded;
  if (t.contains('سبا') || t.contains('spa')) return Icons.spa_rounded;
  if (t.contains('تكييف') || t.contains('مكيف')) return Icons.ac_unit_rounded;
  if (t.contains('عائل') || t.contains('أطفال') || t.contains('اطفال')) return Icons.family_restroom_rounded;
  if (t.contains('قهوة') || t.contains('مقهى') || t.contains('cafe')) return Icons.local_cafe_rounded;
  if (t.contains('توصيل') || t.contains('delivery')) return Icons.delivery_dining_rounded;
  return Icons.check_circle_rounded;
}

/// Shared layout of a hotel / restaurant page: photo header, title block, call & map actions,
/// the Delni discount, about, amenities and the details card.
class _FacilityPage extends StatefulWidget {
  final List<String> photos;
  final String name;
  final IconData fallbackIcon;
  final List<Widget> badges;
  final int stars;
  final String city;
  final double ratingAvg;
  final int reviewsCount;
  final int discount;
  final String aboutTitle;
  final String description;
  final String featuresTitle;
  final List<String> features;
  final String phone;
  final String hours;
  final String mapsUrl;
  final String address;

  /// A short inviting line under the name.
  final String tagline;

  /// The favourites heart in the header.
  final Widget? heart;

  /// Hotels and restaurants near this place, under the contact card.
  final Widget? nearby;

  /// Delni discount pass and tourist experiences, under the discount banner.
  final List<Widget> extras;

  /// Quick facts shown as tiles (icon, label, value); empty values are skipped.
  final List<(IconData, String, String)> facts;

  /// Title and note of the contact card (hotels and restaurants are booked directly with the venue).
  final String? contactTitle;
  final String? contactNote;

  /// The icon of each feature (hotel amenity by default).
  final IconData Function(String)? featureIcon;

  /// Extra lines under the opening hours (e.g. a mall's weekly closing day).
  final String hoursNote;

  const _FacilityPage({
    required this.photos,
    required this.name,
    required this.fallbackIcon,
    required this.badges,
    required this.stars,
    required this.city,
    required this.ratingAvg,
    required this.reviewsCount,
    required this.discount,
    required this.aboutTitle,
    required this.description,
    required this.featuresTitle,
    required this.features,
    required this.phone,
    required this.hours,
    required this.mapsUrl,
    required this.address,
    this.tagline = '',
    this.facts = const [],
    this.heart,
    this.nearby,
    this.extras = const [],
    this.contactTitle,
    this.contactNote,
    this.featureIcon,
    this.hoursNote = '',
  });

  @override
  State<_FacilityPage> createState() => _FacilityPageState();
}

class _FacilityPageState extends State<_FacilityPage> {

  @override
  Widget build(BuildContext context) {
    final w = widget;
    final photos = w.photos, name = w.name, fallbackIcon = w.fallbackIcon, heart = w.heart, badges = w.badges, tagline = w.tagline;
    final stars = w.stars, city = w.city, reviewsCount = w.reviewsCount, ratingAvg = w.ratingAvg, phone = w.phone, mapsUrl = w.mapsUrl;
    final extras = w.extras, description = w.description, aboutTitle = w.aboutTitle, features = w.features;
    final featuresTitle = w.featuresTitle, featureIcon = w.featureIcon, hours = w.hours, address = w.address, hoursNote = w.hoursNote;
    final contactTitle = w.contactTitle, contactNote = w.contactNote, nearby = w.nearby;
    final shownFacts = w.facts.where((f) => f.$3.trim().isNotEmpty).take(3).toList();
    return Scaffold(
      backgroundColor: AppColors.background,
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
        slivers: [
          DetailHeader(photos: photos, title: name, fallbackIcon: fallbackIcon, action: heart),
          SliverToBoxAdapter(
            child: Container(
              decoration: const BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.vertical(bottom: Radius.circular(AppRadius.xl)),
              ),
              padding: const EdgeInsets.fromLTRB(Gap.page, Gap.lg, Gap.page, Gap.xl),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (badges.isNotEmpty) ...[Wrap(spacing: 8, runSpacing: 8, children: badges), const SizedBox(height: 12)],
                  Text(name, style: AppText.display.copyWith(fontSize: 24)),
                  if (tagline.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(tagline, style: AppText.bodyMuted.copyWith(fontSize: 14, height: 1.5, color: AppColors.primary)),
                  ],
                  const SizedBox(height: 6),
                  Wrap(
                    spacing: 14,
                    runSpacing: 6,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      if (stars > 0)
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: List.generate(stars.clamp(1, 5), (_) => const Icon(Icons.star_rounded, color: AppColors.gold, size: 20)),
                        ),
                      if (city.isNotEmpty) MetaItem(icon: Icons.place_rounded, text: city, color: AppColors.primary),
                      // A negative count means the place has no reviews at all (malls)
                      if (reviewsCount >= 0) RatingLine(rating: ratingAvg, count: reviewsCount),
                    ],
                  ),
                  const SizedBox(height: Gap.lg),
                  ContactActions(phone: phone, mapsUrl: mapsUrl),
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(Gap.page, Gap.lg, Gap.page, Gap.xxl),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (shownFacts.isNotEmpty) ...[
                    IntrinsicHeight(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          for (var i = 0; i < shownFacts.length; i++) ...[
                            if (i > 0) const SizedBox(width: 8),
                            Expanded(
                              child: Reveal(
                                index: i,
                                child: _FactTile(icon: shownFacts[i].$1, label: shownFacts[i].$2, value: shownFacts[i].$3, tone: i),
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                    const SizedBox(height: Gap.lg),
                  ],
                  for (final w in extras) Padding(padding: const EdgeInsets.only(bottom: Gap.md), child: w),
                  if (description.isNotEmpty) ...[
                    DetailSection(title: aboutTitle),
                    ExpandableText(description),
                  ],
                  if (features.isNotEmpty) ...[
                    const SizedBox(height: Gap.lg),
                    FeaturesGrid(features: features, iconOf: featureIcon ?? amenityIcon, title: featuresTitle),
                  ],
                  if (hours.isNotEmpty || phone.isNotEmpty || address.isNotEmpty) ...[
                    DetailSection(title: contactTitle ?? context.tr('تواصل واحجز مباشرة', 'Get in touch and book directly')),
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Text(
                        contactNote ??
                            context.tr('الحجز يتم مباشرة مع المنشأة — اتصل بهم وأخبرهم أنك من عملاء دلّني.',
                                'Bookings are made directly with the venue — call them and mention Delni.'),
                        style: AppText.caption.copyWith(height: 1.5),
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(AppRadius.lg)),
                      child: Column(
                        children: [
                          if (address.isNotEmpty) InfoRow(icon: Icons.place_outlined, label: context.tr('العنوان', 'Address'), value: address),
                          if (hours.isNotEmpty) InfoRow(icon: Icons.schedule_rounded, label: context.tr('ساعات العمل', 'Opening hours'), value: hours),
                          if (hoursNote.isNotEmpty) InfoRow(icon: Icons.event_note_rounded, label: context.tr('أيام العمل', 'Working days'), value: hoursNote),
                          if (phone.isNotEmpty)
                            InfoRow(
                              icon: Icons.phone_outlined,
                              label: context.tr('الهاتف', 'Phone'),
                              value: phone,
                              ltrValue: true,
                              trailing: CallButton(phone: phone, size: 40),
                            ),
                        ],
                      ),
                    ),
                  ],
                  if (nearby != null) nearby,
                  const SizedBox(height: Gap.xl),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _FactTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final int tone;
  const _FactTile({required this.icon, required this.label, required this.value, this.tone = 0});

  static const _tones = [
    (Color(0xFFFFF7ED), Color(0xFFFFEDD5), Color(0xFFD96B27), Color(0xFF9A3412)),
    (Color(0xFFF0FDFA), Color(0xFFCCFBF1), Color(0xFF0D9488), Color(0xFF115E59)),
    (Color(0xFFF5F3FF), Color(0xFFEDE9FE), Color(0xFF7C3AED), Color(0xFF5B21B6)),
  ];

  @override
  Widget build(BuildContext context) {
    final (bg, border, iconBg, text) = _tones[tone % _tones.length];
    return Container(
      padding: const EdgeInsets.fromLTRB(8, 10, 8, 10),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(16), border: Border.all(color: border)),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(11)),
            child: Icon(icon, size: 18, color: Colors.white),
          ),
          const SizedBox(height: 6),
          Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: AppText.caption.copyWith(fontSize: 10.5, fontWeight: FontWeight.w700)),
          const SizedBox(height: 1),
          Text(value, maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: TextStyle(fontSize: 12, height: 1.3, fontWeight: FontWeight.w900, color: text)),
        ],
      ),
    );
  }
}

/// An inviting line for a stay, from its type and city.
String _stayTagline(BuildContext context, Hotel h) {
  final type = h.propertyType.trim().toLowerCase();
  final inCity = h.city.isEmpty ? '' : context.tr(' في ${h.city}', ' in ${h.city}');
  if (type.contains('resort') || type.contains('منتجع')) {
    return context.tr('استرخِ وجدّد طاقتك في منتجع مميز$inCity', 'Unwind and recharge at a fine resort$inCity');
  }
  if (type.contains('apart') || type.contains('شقق')) {
    return context.tr('مساحتك الخاصة وراحة البيت لإقامة عائلية$inCity', 'Your own space and a home-like stay$inCity');
  }
  if (type.contains('heritage') || type.contains('camp') || type.contains('مخيم')) {
    return context.tr('ليالٍ هادئة تحت نجوم الصحراء$inCity', 'Quiet nights under the desert stars$inCity');
  }
  return context.tr('إقامة مريحة وضيافة ليبية أصيلة$inCity', 'A comfortable stay with true Libyan hospitality$inCity');
}

class HotelDetailsScreen extends StatelessWidget {
  final Hotel hotel;
  const HotelDetailsScreen({super.key, required this.hotel});

  @override
  Widget build(BuildContext context) {
    final h = hotel;
    return _FacilityPage(
      photos: h.photos,
      name: h.name,
      heart: FavoriteHeart(type: 'hotel', itemId: h.id, size: 40),
      fallbackIcon: Icons.hotel_rounded,
      badges: [
        if (h.propertyType.isNotEmpty) StatusBadge(label: propertyTypeLabel(context, h.propertyType), tone: Tone.primary, icon: Icons.apartment_rounded),
        StatusBadge(label: context.tr('شريك معتمد', 'Verified partner'), tone: Tone.success, icon: Icons.verified_rounded),
      ],
      stars: h.starRating,
      city: h.city,
      ratingAvg: h.ratingAvg,
      reviewsCount: h.reviewsCount,
      discount: h.discountPercentage,
      tagline: _stayTagline(context, h),
      facts: [
        (Icons.schedule_rounded, context.tr('الاستقبال', 'Reception'), h.workingHours.isNotEmpty ? h.workingHours : context.tr('على مدار الساعة', '24 hours')),
        (Icons.apartment_rounded, context.tr('نوع الإقامة', 'Stay type'), propertyTypeLabel(context, h.propertyType)),
        (Icons.star_rounded, context.tr('التصنيف', 'Rating'), h.starRating > 0 ? context.tr('${h.starRating} نجوم', '${h.starRating} stars') : context.tr('غير مصنف', 'Unrated')),
      ],
      aboutTitle: context.tr('لمحة عن المكان', 'A glimpse of the place'),
      description: h.description,
      featuresTitle: context.tr('المرافق والخدمات', 'Amenities'),
      features: h.amenities,
      phone: h.phone,
      hours: h.workingHours,
      mapsUrl: h.mapsUrl,
      address: h.address,
      nearby: NearbyPlacesSection(kind: 'hotel', id: h.id, mapsUrl: h.mapsUrl, city: h.city),
      extras: [
        DiscountPassButton(kind: 'hotel', id: h.id, discount: h.discountPercentage),
        ExperiencesTile(type: 'hotel', id: h.id, title: h.name),
      ],
    );
  }
}

class RestaurantDetailsScreen extends StatelessWidget {
  final Restaurant restaurant;
  const RestaurantDetailsScreen({super.key, required this.restaurant});

  @override
  Widget build(BuildContext context) {
    final r = restaurant;
    final look = restaurantCategoryLook(context, r.category);
    final branchCount = r.branches.length + 1;
    return _FacilityPage(
      photos: r.photos,
      name: r.name,
      heart: FavoriteHeart(type: 'restaurant', itemId: r.id, size: 40),
      fallbackIcon: Icons.restaurant_rounded,
      badges: [
        StatusBadge(label: look.label, tone: Tone.orange, icon: look.icon),
        StatusBadge(label: context.tr('شريك معتمد', 'Verified partner'), tone: Tone.success, icon: Icons.verified_rounded),
      ],
      stars: 0,
      city: r.city,
      ratingAvg: r.ratingAvg,
      reviewsCount: r.reviewsCount,
      discount: r.discountPercentage,
      tagline: context.tr(
          '${r.type.isEmpty ? 'نكهات أصيلة' : 'نكهات ${r.type}'}${r.city.isEmpty ? '' : ' في قلب ${r.city}'} بانتظارك',
          'Authentic flavours${r.city.isEmpty ? '' : ' in the heart of ${r.city}'} await you'),
      facts: [
        (look.icon, context.tr('الصنف', 'Type'), look.label),
        (Icons.location_city_rounded, context.tr('المدينة', 'City'), r.city.isNotEmpty ? r.city : '—'),
        branchCount > 1
            ? (Icons.storefront_rounded, context.tr('الفروع', 'Branches'), context.tr('$branchCount فروع', '$branchCount branches'))
            : (Icons.local_offer_rounded, context.tr('خصم دلّني', 'Delni discount'), r.discountPercentage > 0 ? '${r.discountPercentage}%' : '—'),
      ],
      aboutTitle: context.tr('عن المطعم', 'About'),
      description: r.description,
      featuresTitle: context.tr('المزايا المتوفرة', 'Features'),
      features: r.features,
      phone: r.phone,
      hours: '',
      mapsUrl: r.mapsUrl,
      address: r.address,
      // Nearby places show as location-based ads on the restaurants list instead (as on the platform)
      extras: [
        DiscountPassButton(kind: 'restaurant', id: r.id, discount: r.discountPercentage),
        if (r.branches.isNotEmpty) RestaurantBranchesSection(restaurant: r),
        ExperiencesTile(type: 'restaurant', id: r.id, title: r.name),
      ],
    );
  }
}

class MallDetailsScreen extends StatelessWidget {
  final Mall mall;
  const MallDetailsScreen({super.key, required this.mall});

  @override
  Widget build(BuildContext context) {
    final m = mall;
    final ar = context.isAr;
    return _FacilityPage(
      photos: m.photos,
      name: m.name,
      fallbackIcon: Icons.local_mall_rounded,
      badges: [
        MallOpenBadge(mall: m, withHint: true),
        StatusBadge(label: context.tr('مركز تجاري', 'Shopping centre'), tone: Tone.primary, icon: Icons.local_mall_rounded),
      ],
      stars: 0,
      city: m.city,
      ratingAvg: 0,
      reviewsCount: -1,
      discount: 0,
      tagline: context.tr('تسوّق ومطاعم وترفيه${m.city.isEmpty ? '' : ' في ${m.city}'}', 'Shopping, food and fun${m.city.isEmpty ? '' : ' in ${m.city}'}'),
      facts: [
        (Icons.schedule_rounded, context.tr('ساعات العمل', 'Hours'), m.hoursShort(ar)),
        (Icons.storefront_rounded, context.tr('المحلات', 'Stores'), m.storesCount > 0 ? context.tr('${m.storesCount} محلاً', '${m.storesCount} stores') : ''),
        (Icons.layers_rounded, context.tr('الطوابق', 'Floors'), m.floorsCount > 0 ? context.tr('${m.floorsCount} طوابق', '${m.floorsCount} floors') : ''),
      ],
      aboutTitle: context.tr('عن المكان', 'About'),
      description: m.description,
      featuresTitle: context.tr('الخدمات المتوفرة', 'Services'),
      features: m.services,
      featureIcon: mallServiceIcon,
      phone: m.phone,
      hours: m.hoursLabel(ar),
      hoursNote: '',
      mapsUrl: m.mapsUrl,
      address: '',
      contactTitle: context.tr('معلومات الزيارة', 'Visiting'),
      contactNote: context.tr('ساعات العمل ورقم التواصل وموقع المول على الخريطة.', 'Opening hours, phone number and the mall on the map.'),
      extras: [ExperiencesTile(type: 'mall', id: m.id, title: m.name)],
    );
  }
}

class GuideDetailsScreen extends StatelessWidget {
  final Guide guide;
  const GuideDetailsScreen({super.key, required this.guide});

  @override
  Widget build(BuildContext context) {
    final g = guide;
    final top = MediaQuery.of(context).padding.top;
    return Scaffold(
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
        slivers: [
          SliverToBoxAdapter(
            child: Container(
              padding: EdgeInsets.fromLTRB(Gap.page, top + 8, Gap.page, 28),
              decoration: const BoxDecoration(
                gradient: AppGradients.sun,
                borderRadius: BorderRadius.vertical(bottom: Radius.circular(32)),
              ),
              child: Column(
                children: [
                  Align(
                    alignment: AlignmentDirectional.centerStart,
                    child: IconButton(
                      tooltip: context.tr('رجوع', 'Back'),
                      style: IconButton.styleFrom(backgroundColor: Colors.white.withValues(alpha: 0.16)),
                      icon: Icon(Icons.arrow_back_rounded, color: Colors.white),
                      onPressed: () => Navigator.of(context).maybePop(),
                    ),
                  ),
                  DelniAvatar(path: g.avatar, name: g.name, size: 104, ring: Colors.white),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Flexible(
                        child: Text(g.name,
                            textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w900)),
                      ),
                      const SizedBox(width: 6),
                      const Icon(Icons.verified_rounded, color: AppColors.onDarkSoft, size: 22),
                    ],
                  ),
                  Text(context.tr('مرشد سياحي معتمد من دلّني', 'Delni licensed tour guide'),
                      style: const TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w600)),
                  const SizedBox(height: 10),
                  StatusBadge(
                    label: !g.isAvailable
                        ? context.tr('في إجازة حالياً', 'On leave')
                        : g.availableForPrivate
                            ? context.tr('متاح للرحلات الخاصة', 'Available for private trips')
                            : context.tr('مشغول برحلات دلّني المجدولة', 'Busy with scheduled trips'),
                    tone: g.canTakePrivate ? Tone.success : Tone.warning,
                    icon: g.canTakePrivate ? Icons.check_circle_rounded : Icons.event_busy_rounded,
                  ),
                ],
              ),
            ),
          ),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(Gap.page, Gap.lg, Gap.page, Gap.xxl),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: StatTile(
                          value: '${g.experienceYears}',
                          label: context.tr('سنوات الخبرة', 'Years exp.'),
                          icon: Icons.workspace_premium_rounded,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: StatTile(
                          value: g.reviewsCount > 0 ? g.ratingAvg.toStringAsFixed(1) : '—',
                          label: context.tr('${g.reviewsCount} تقييم', '${g.reviewsCount} reviews'),
                          icon: Icons.star_rounded,
                          tone: Tone.warning,
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: StatTile(
                          value: '${g.toursCompleted}',
                          label: context.tr('جولة مكتملة', 'Tours done'),
                          icon: Icons.flag_rounded,
                          tone: Tone.success,
                        ),
                      ),
                    ],
                  ),
                  if (g.bio.isNotEmpty) ...[
                    DetailSection(title: context.tr('نبذة', 'About')),
                    ExpandableText(g.bio),
                  ],
                  DetailSection(title: context.tr('اللغات', 'Languages')),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: guideLanguages(context, g).map((l) => StatusBadge(label: l, tone: Tone.primary, icon: Icons.translate_rounded)).toList(),
                  ),
                  if (g.places.isNotEmpty) ...[
                    DetailSection(title: context.tr('أماكن العمل', 'Works at')),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: g.places.map((p) => StatusBadge(label: p, tone: Tone.orange, icon: Icons.place_rounded)).toList(),
                    ),
                  ],
                  if (g.workingDays.isNotEmpty) ...[
                    DetailSection(title: context.tr('أيام العمل', 'Working days')),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: g.workingDays.map((d) => StatusBadge(label: context.sv(d), tone: Tone.neutral)).toList(),
                    ),
                  ],
                  if (g.pricePerDay > 0) ...[
                    DetailSection(title: context.tr('الأجر اليومي', 'Daily rate')),
                    Text(context.money(g.pricePerDay), style: AppText.price),
                  ],
                ],
              ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: BookingBar(
        price: 0,
        unit: '',
        icon: Icons.auto_awesome_rounded,
        label: context.tr('اطلب رحلة خاصة مع هذا المرشد', 'Request a private trip with this guide'),
        onPressed: g.canTakePrivate ? () => openPrivateTripRequest(context, guide: g) : null,
      ),
    );
  }
}

/// World Heritage sites are visited only on the scheduled trips, so no private trip is offered for them
/// (same rule as the platform's landmark window).
/// Landmarks carry the city's name as the admin entered it: Leptis Magna is «الخمس», Sabratha is also written «صبراته».
bool isUnescoSite(String name) => ['لبدة', 'الخمس', 'صبراتة', 'صبراته', 'غدامس', 'شحات', 'أكاكوس'].any(name.contains);

class PlaceDetailsScreen extends StatelessWidget {
  final Place place;
  const PlaceDetailsScreen({super.key, required this.place});

  @override
  Widget build(BuildContext context) {
    final p = place;
    final trips = (AppScope.of(context).catalog.trips ?? []).where((t) => t.destinations.contains(p.name)).toList();
    final unesco = isUnescoSite(p.name);
    return Scaffold(
      backgroundColor: Colors.white,
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
        slivers: [
          DetailHeader(
              photos: [p.image],
              title: p.name,
              fallbackIcon: Icons.account_balance_rounded,
              action: FavoriteHeart(type: 'landmark', itemId: p.id, size: 40)),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(Gap.page, Gap.sm, Gap.page, Gap.xxl),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(spacing: 8, runSpacing: 8, children: [
                    if (p.category.isNotEmpty) StatusBadge(label: p.category, tone: Tone.orange, icon: Icons.account_balance_rounded),
                    if (unesco) const StatusBadge(label: 'تراث عالمي', tone: Tone.warning, icon: Icons.workspace_premium_rounded),
                  ]),
                  const SizedBox(height: 10),
                  Text(p.name, style: AppText.display.copyWith(fontSize: 26)),
                  if (p.region.isNotEmpty && p.region != p.name) ...[
                    const SizedBox(height: 6),
                    MetaItem(icon: Icons.place_rounded, text: p.region, color: AppColors.primary),
                  ],
                  const SizedBox(height: Gap.lg),
                  IntrinsicHeight(
                    child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      for (final (i, f) in [
                        (Icons.category_rounded, context.tr('التصنيف', 'Type'), p.category.isEmpty ? context.tr('معلم سياحي', 'Landmark') : p.category),
                        (Icons.map_rounded, context.tr('المنطقة', 'Region'), p.region.isEmpty ? '—' : p.region.split('(').first.trim()),
                        (Icons.route_rounded, context.tr('رحلات تزوره', 'Trips'), trips.isEmpty ? context.tr('قريباً', 'Soon') : context.tr('${trips.length} رحلة', '${trips.length} trips')),
                      ].indexed) ...[
                        if (i > 0) const SizedBox(width: 8),
                        Expanded(child: Reveal(index: i, child: _FactTile(icon: f.$1, label: f.$2, value: f.$3, tone: i))),
                      ],
                    ]),
                  ),
                  if (unesco) ...[
                    const SizedBox(height: Gap.lg),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(colors: [Color(0xFF3B2A12), Color(0xFF6B4A1B)], begin: Alignment.topRight, end: Alignment.bottomLeft),
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: const [BoxShadow(color: Color(0x406B4A1B), blurRadius: 20, offset: Offset(0, 10), spreadRadius: -10)],
                      ),
                      child: Row(children: [
                        Container(
                          width: 48,
                          height: 48,
                          decoration: BoxDecoration(color: AppColors.gold.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(15)),
                          child: const Icon(Icons.workspace_premium_rounded, color: AppColors.gold, size: 26),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text(context.tr('موقع تراث عالمي · اليونسكو', 'UNESCO World Heritage Site'),
                                style: const TextStyle(color: Color(0xFFFDE68A), fontSize: 14, fontWeight: FontWeight.w800)),
                            const SizedBox(height: 2),
                            Text(context.tr('تُزار حصرياً عبر الرحلات المجدولة حفاظاً على التراث.', 'Visited only on scheduled trips, to protect it.'),
                                style: const TextStyle(color: Colors.white70, fontSize: 11.5, height: 1.45, fontWeight: FontWeight.w600)),
                          ]),
                        ),
                      ]),
                    ),
                  ],
                  if (p.description.isNotEmpty) ...[
                    DetailSection(title: context.tr('عن المعلم', 'About')),
                    ExpandableText(p.description),
                  ],
                  if (p.highlights.isNotEmpty) ...[
                    DetailSection(title: context.tr('أبرز ما فيه', 'Highlights'), subtitle: context.tr('لا تفوّت هذه الأماكن', "Don't miss these")),
                    GridView.builder(
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      padding: EdgeInsets.zero,
                      itemCount: p.highlights.length,
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2, mainAxisSpacing: 10, crossAxisSpacing: 10, mainAxisExtent: 62),
                      itemBuilder: (_, i) => Reveal(index: i, child: _HighlightTile(index: i, text: p.highlights[i])),
                    ),
                  ],
                  if (p.mapsUrl.isNotEmpty) ...[
                    const SizedBox(height: Gap.lg),
                    ContactActions(phone: '', mapsUrl: p.mapsUrl),
                  ],
                ],
              ),
            ),
          ),
          if (trips.isNotEmpty) ...[
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: Gap.page),
                child: DetailSection(title: context.tr('رحلات تزور هذا المعلم', 'Trips visiting this landmark'), subtitle: context.tr('احجز مقعدك وانطلق', 'Book a seat and go')),
              ),
            ),
            SliverToBoxAdapter(
              child: SizedBox(
                height: 230,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.symmetric(horizontal: Gap.page),
                  itemCount: trips.length,
                  separatorBuilder: (_, __) => const SizedBox(width: 12),
                  itemBuilder: (_, i) => Reveal(
                    index: i,
                    axis: Axis.horizontal,
                    child: TripHeroCard(
                      trip: trips[i],
                      width: MediaQuery.sizeOf(context).width * (trips.length == 1 ? 0.9 : 0.78),
                      onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => TripDetailsScreen(trip: trips[i]))),
                    ),
                  ),
                ),
              ),
            ),
            const SliverToBoxAdapter(child: SizedBox(height: Gap.xxl)),
          ],
        ],
      ),
      bottomNavigationBar: unesco
          ? BookingBar(
              price: 0,
              unit: '',
              icon: Icons.route_rounded,
              label: context.tr('تصفّح الرحلات المجدولة', 'Browse scheduled trips'),
              onPressed: () {
                final state = AppScope.read(context);
                Navigator.of(context).popUntil((r) => r.isFirst);
                state.exploreSection.value = 0;
                state.touristTab.value = 1;
              },
            )
          : BookingBar(
              price: 0,
              unit: '',
              icon: Icons.auto_awesome_rounded,
              label: context.tr('خطط لرحلة خاصة إلى هنا', 'Plan a private trip here'),
              onPressed: () => openPrivateTripRequest(context, place: p),
            ),
    );
  }
}


/// «المزايا المتوفرة» / «المرافق والخدمات» behind a show/hide button.
class FeaturesGrid extends StatefulWidget {
  final List<String> features;
  final IconData Function(String) iconOf;
  final String title;
  const FeaturesGrid({super.key, required this.features, required this.iconOf, required this.title});

  @override
  State<FeaturesGrid> createState() => _FeaturesGridState();
}

/// The amenities as one tidy card: closed it shows the title, the count and a few icons;
/// a tap opens it smoothly into a list of chips, and a second tap folds it away.
class _FeaturesGridState extends State<FeaturesGrid> {
  bool _open = false;

  static const _tones = [
    Color(0xFF00736F),
    Color(0xFFD96B27),
    Color(0xFF2563EB),
    Color(0xFF7C3AED),
    Color(0xFF0E9F6E),
    Color(0xFFDB2777),
  ];

  @override
  Widget build(BuildContext context) {
    final list = widget.features;
    final peek = list.take(4).toList();
    final dur = reduceMotion(context) ? Duration.zero : const Duration(milliseconds: 320);
    return AnimatedContainer(
      duration: dur,
      curve: Curves.easeOutCubic,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _open ? AppColors.primary.withValues(alpha: 0.30) : AppColors.border),
        boxShadow: [
          BoxShadow(color: AppColors.primary.withValues(alpha: _open ? 0.10 : 0.04), blurRadius: 20, offset: const Offset(0, 8), spreadRadius: -6),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Material(
            color: Colors.transparent,
            child: InkWell(
              borderRadius: BorderRadius.circular(20),
              onTap: () => setState(() => _open = !_open),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                child: Row(children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(colors: [Color(0xFF00736F), Color(0xFF0E9F6E)]),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(Icons.auto_awesome_rounded, color: Colors.white, size: 20),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(widget.title, style: AppText.h3.copyWith(fontSize: 15)),
                      const SizedBox(height: 2),
                      Text(
                        _open
                            ? context.tr('اضغط للإخفاء', 'Tap to hide')
                            : context.tr('${list.length} ميزة · اضغط للعرض', '${list.length} features · tap to show'),
                        style: AppText.caption.copyWith(fontSize: 11.5),
                      ),
                    ]),
                  ),
                  // A few icons as a teaser while the card is closed
                  AnimatedOpacity(
                    duration: dur,
                    opacity: _open ? 0 : 1,
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      for (var i = 0; i < peek.length; i++)
                        Align(
                          widthFactor: 0.72,
                          child: Container(
                            width: 30,
                            height: 30,
                            decoration: BoxDecoration(
                              color: Color.alphaBlend(_tones[i % _tones.length].withValues(alpha: 0.12), Colors.white),
                              shape: BoxShape.circle,
                              border: Border.all(color: Colors.white, width: 2),
                            ),
                            child: Icon(widget.iconOf(peek[i]), size: 14, color: _tones[i % _tones.length]),
                          ),
                        ),
                    ]),
                  ),
                  const SizedBox(width: 8),
                  AnimatedRotation(
                    duration: dur,
                    turns: _open ? 0.5 : 0,
                    child: Container(
                      width: 30,
                      height: 30,
                      decoration: BoxDecoration(color: _open ? AppColors.primary : AppColors.primarySoft, shape: BoxShape.circle),
                      child: Icon(Icons.keyboard_arrow_down_rounded, size: 20, color: _open ? Colors.white : AppColors.primary),
                    ),
                  ),
                ]),
              ),
            ),
          ),
          AnimatedSize(
            duration: dur,
            curve: Curves.easeOutCubic,
            alignment: Alignment.topCenter,
            child: !_open
                ? const SizedBox(width: double.infinity)
                : Padding(
                    padding: const EdgeInsets.fromLTRB(14, 0, 14, 14),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      const Divider(height: 1, color: AppColors.border),
                      const SizedBox(height: 12),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          for (var i = 0; i < list.length; i++)
                            Reveal(index: i, child: _FeatureChip(label: list[i], icon: widget.iconOf(list[i]), color: _tones[i % _tones.length])),
                        ],
                      ),
                    ]),
                  ),
          ),
        ],
      ),
    );
  }
}

class _FeatureChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final Color color;
  const _FeatureChip({required this.label, required this.icon, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsetsDirectional.fromSTEB(6, 6, 12, 6),
      decoration: BoxDecoration(
        color: Color.alphaBlend(color.withValues(alpha: 0.06), Colors.white),
        borderRadius: BorderRadius.circular(30),
        border: Border.all(color: color.withValues(alpha: 0.18)),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Container(
          width: 24,
          height: 24,
          decoration: BoxDecoration(color: color.withValues(alpha: 0.14), shape: BoxShape.circle),
          child: Icon(icon, size: 13, color: color),
        ),
        const SizedBox(width: 7),
        Text(label, style: AppText.label.copyWith(fontSize: 12, fontWeight: FontWeight.w700)),
      ]),
    );
  }
}


/// One «أبرز ما فيه» item: a big soft number behind the name, in the landmark's warm colours.
class _HighlightTile extends StatelessWidget {
  final int index;
  final String text;
  const _HighlightTile({required this.index, required this.text});

  @override
  Widget build(BuildContext context) {
    const tones = [Color(0xFFB45309), Color(0xFF00736F), Color(0xFF7C3AED), Color(0xFFD96B27)];
    final c = tones[index % tones.length];
    return Pressable(
      scale: 0.96,
      child: Container(
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: Color.alphaBlend(c.withValues(alpha: 0.05), Colors.white),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: c.withValues(alpha: 0.16)),
        ),
        child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Row(children: [
              Container(
                width: 26,
                height: 26,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(9)),
                child: Text('${index + 1}', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w800)),
              ),
              const SizedBox(width: 9),
              Expanded(
                child: Text(text, maxLines: 2, overflow: TextOverflow.ellipsis, style: AppText.label.copyWith(fontSize: 12.5, height: 1.35)),
              ),
            ]),
          ),
      ),
    );
  }
}
