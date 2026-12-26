import 'package:flutter/material.dart';
import '../core/format.dart';
import '../core/i18n.dart';
import '../core/theme.dart';
import '../models.dart';
import '../models_extra.dart';
import 'common.dart';
import 'motion.dart';
import 'delni_image.dart';
import 'favorite_heart.dart';
import 'discount_tag.dart';

String tripKindLabel(BuildContext context, String type) =>
    type == 'weekly' ? context.tr('رحلة متعددة الأيام', 'Multi-day trip') : context.tr('رحلة يومية', 'Day trip');

/// Seats line of a trip: daily trips count per run date, weekly trips per trip.
String tripSeatsLabel(BuildContext context, Trip t) {
  if (!t.isWeekly && t.openDates.isEmpty) return context.tr('الحجز مغلق حالياً', 'Booking closed');
  if (t.availableSeats <= 0) return context.tr('مكتملة العدد', 'Fully booked');
  return context.tr('${t.availableSeats} مقعد متاح', '${t.availableSeats} seats left');
}

/// Height of the compact list cards (trips, hotels, restaurants, malls): one size everywhere, so the lists read
/// as one family and lay out in a grid on wide screens.
const double kCompactCardHeight = 124;

/// The shared look of the compact list cards: a rounded photo on the start side (heart and discount on it),
/// then a coloured kind pill, the name, two short facts and a footer line.
class CompactRowCard extends StatelessWidget {
  final String image;
  final IconData fallbackIcon;
  final List<Widget> photoOverlays;
  final Widget? pill;
  final String title;
  final List<Widget> facts;
  final Widget? footer;
  final VoidCallback onTap;

  const CompactRowCard({
    super.key,
    required this.image,
    required this.fallbackIcon,
    required this.title,
    required this.onTap,
    this.photoOverlays = const [],
    this.pill,
    this.facts = const [],
    this.footer,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: kCompactCardHeight,
      child: AppCard(
        padding: const EdgeInsets.all(9),
        onTap: onTap,
        child: Row(
          children: [
            SizedBox(
              width: 106,
              height: double.infinity,
              child: Stack(
                children: [
                  Positioned.fill(child: DelniImage(image, fallbackIcon: fallbackIcon, borderRadius: BorderRadius.circular(15))),
                  ...photoOverlays,
                ],
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  if (pill != null) ...[pill!, const SizedBox(height: 5)],
                  Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.h3.copyWith(fontSize: 14.5, height: 1.3)),
                  for (final f in facts) ...[const SizedBox(height: 3), f],
                  if (footer != null) ...[const Spacer(), footer!],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Small coloured pill with an icon: the kind of the item at the top of a compact card.
class KindPill extends StatelessWidget {
  final String label;
  final IconData icon;
  final Color color;
  const KindPill({super.key, required this.label, required this.icon, required this.color});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(20)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 12, color: color),
          const SizedBox(width: 4),
          Flexible(child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: color))),
        ]),
      );
}

/// Compact trip card for lists: photo, kind, name, where from and when, seats and price.
class TripCard extends StatelessWidget {
  final Trip trip;
  final VoidCallback onTap;

  const TripCard({super.key, required this.trip, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final t = trip;
    final when = t.isWeekly
        ? [if (t.durationDays > 0) context.tr('${t.durationDays} أيام', '${t.durationDays} days'), if (t.startDate.isNotEmpty) context.date(t.startDate)].join(' · ')
        : t.days.map(context.sv).join(context.isAr ? '، ' : ', ');
    final seatsOk = t.availableSeats > 0 && (t.isWeekly || t.openDates.isNotEmpty);
    return CompactRowCard(
      image: t.imageUrl,
      fallbackIcon: Icons.route_rounded,
      onTap: onTap,
      photoOverlays: [
        PositionedDirectional(top: 6, start: 6, child: FavoriteHeart(type: FavoriteHeart.tripType(t), itemId: t.id, size: 30)),
        if (t.activeOffer != null)
          PositionedDirectional(bottom: 6, start: 6, end: 6, child: Center(child: DiscountTag(percent: t.activeOffer!.discount, labelAr: 'عرض', labelEn: 'OFFER', compact: true))),
      ],
      pill: Row(children: [
        KindPill(
          label: t.isWeekly ? context.tr('متعددة الأيام', 'Multi-day') : context.tr('يومية', 'Day trip'),
          icon: t.isWeekly ? Icons.date_range_rounded : Icons.wb_sunny_rounded,
          color: t.isWeekly ? AppColors.brandOrange : AppColors.primary,
        ),
        if (t.reviewsCount > 0) ...[
          const SizedBox(width: 6),
          const Icon(Icons.star_rounded, size: 14, color: AppColors.gold),
          Text(context.rating(t.ratingAvg), style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800)),
        ],
      ]),
      title: t.title,
      facts: [
        if (t.departureCity.isNotEmpty) MetaItem(icon: Icons.place_outlined, text: context.tr('من ${t.departureCity}', 'From ${t.departureCity}')),
        if (when.isNotEmpty) MetaItem(icon: t.isWeekly ? Icons.event_rounded : Icons.event_repeat_rounded, text: when),
      ],
      footer: Row(
        children: [
          Expanded(
            child: Text(tripSeatsLabel(context, t),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: seatsOk ? AppColors.accent : AppColors.destructive)),
          ),
          if (t.price > 0)
            Text.rich(TextSpan(children: [
              if (t.offerAppliesNow)
                TextSpan(text: '${context.money(t.price)} ', style: AppText.caption.copyWith(fontSize: 10.5, decoration: TextDecoration.lineThrough)),
              TextSpan(text: context.money(t.offerAppliesNow ? t.offerPrice : t.price), style: AppText.price.copyWith(fontSize: 14.5)),
            ])),
        ],
      ),
    );
  }
}

/// A tourist's comment quoted on a trip card: initial, "by" and the name and two lines of the comment.
class FeaturedReviewQuote extends StatelessWidget {
  final String name;
  final String text;
  const FeaturedReviewQuote({super.key, required this.name, required this.text});

  @override
  Widget build(BuildContext context) {
    final who = name.isEmpty ? context.tr('سائح', 'Tourist') : name;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
      decoration: BoxDecoration(
        color: AppColors.primary.withValues(alpha: 0.06),
        borderRadius: BorderRadius.circular(AppRadius.md),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              CircleAvatar(
                radius: 11,
                backgroundColor: AppColors.accent,
                child: Text(who.characters.first,
                    style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w900)),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(context.tr('بواسطة $who', 'By $who'),
                    maxLines: 1, overflow: TextOverflow.ellipsis,
                    style: AppText.caption.copyWith(fontWeight: FontWeight.w700)),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text('“$text”', maxLines: 2, overflow: TextOverflow.ellipsis,
              style: AppText.body.copyWith(fontSize: 13, height: 1.45)),
        ],
      ),
    );
  }
}

/// Featured trip card (photo with text over it) for horizontal carousels.
class TripHeroCard extends StatelessWidget {
  final Trip trip;
  final VoidCallback onTap;
  final double width;

  const TripHeroCard({super.key, required this.trip, required this.onTap, this.width = 290});

  @override
  Widget build(BuildContext context) {
    final t = trip;
    return Pressable(child: GestureDetector(
      onTap: onTap,
      child: Container(
        width: width,
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(AppRadius.xl), boxShadow: AppShadows.card),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(AppRadius.xl),
          child: Stack(
            fit: StackFit.expand,
            children: [
              DelniImage(t.imageUrl),
              const DecoratedBox(decoration: BoxDecoration(gradient: AppGradients.hero)),
              PositionedDirectional(
                top: 14,
                start: 14,
                child: StatusBadge(
                  label: tripKindLabel(context, t.type),
                  tone: t.isWeekly ? Tone.orange : Tone.primary,
                  dense: true,
                ),
              ),
              if (t.activeOffer != null)
                PositionedDirectional(top: 14, end: 14, child: OfferBadge(offer: t.activeOffer!))
              else if (t.reviewsCount > 0)
                PositionedDirectional(
                  top: 14,
                  end: 14,
                  child: PhotoBadge(label: context.rating(t.ratingAvg), icon: Icons.star_rounded),
                ),
              PositionedDirectional(top: 50, end: 12, child: FavoriteHeart(type: FavoriteHeart.tripType(t), itemId: t.id, size: 34)),
              PositionedDirectional(
                start: 16,
                end: 16,
                bottom: 16,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      t.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w800, height: 1.35),
                    ),
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        if (t.departureCity.isNotEmpty)
                          Expanded(
                            child: MetaItem(icon: Icons.place_outlined, text: t.departureCity, color: Colors.white70),
                          )
                        else
                          const Spacer(),
                        if (t.price > 0)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(30)),
                            child: Text(context.money(t.offerAppliesNow ? t.offerPrice : t.price),
                                style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w900, color: AppColors.primary)),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    ));
  }
}

/// Orange "-X%" badge of a trip's promotional offer.
class OfferBadge extends StatelessWidget {
  final TripOffer offer;
  const OfferBadge({super.key, required this.offer});

  @override
  Widget build(BuildContext context) => DiscountTag(percent: offer.discount, labelAr: 'عرض', labelEn: 'OFFER');
}

/// Seat price; when an offer covers the trip's dates: the old price struck through and the saving.
class TripPrice extends StatelessWidget {
  final Trip trip;
  const TripPrice({super.key, required this.trip});

  @override
  Widget build(BuildContext context) {
    final t = trip;
    if (!t.offerAppliesNow) {
      return Text.rich(TextSpan(children: [
        TextSpan(text: context.money(t.price), style: AppText.price.copyWith(fontSize: 17)),
        TextSpan(text: context.tr(' / مقعد', ' / seat'), style: AppText.caption),
      ]));
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.end,
      mainAxisSize: MainAxisSize.min,
      children: [
        Text.rich(TextSpan(children: [
          TextSpan(text: '${context.money(t.price)} ', style: AppText.caption.copyWith(decoration: TextDecoration.lineThrough)),
          TextSpan(text: context.money(t.offerPrice), style: AppText.price.copyWith(fontSize: 17)),
        ])),
        Text(context.tr('وفّر ${context.money(t.price - t.offerPrice)}', 'Save ${context.money(t.price - t.offerPrice)}'),
            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF047857))),
      ],
    );
  }
}

/// The kind of stay in the app's language (the platform stores English codes such as "hotel").
String propertyTypeLabel(BuildContext context, String value) {
  const ar = {
    'hotel': 'فندق',
    'resort': 'منتجع',
    'apartment': 'شقق فندقية',
    'apartments': 'شقق فندقية',
    'hotel apartments': 'شقق فندقية',
    'guest house': 'دار ضيافة',
    'guesthouse': 'دار ضيافة',
    'hostel': 'نُزل',
    'motel': 'موتيل',
    'villa': 'فيلا',
    'chalet': 'شاليه',
    'camp': 'مخيم',
    'heritage': 'مخيم صحراوي',
    'boutique': 'فندق بوتيك',
  };
  const en = {
    'فندق': 'Hotel',
    'منتجع': 'Resort',
    'شقق فندقية': 'Hotel apartments',
    'دار ضيافة': 'Guest house',
    'مخيم': 'Camp',
    'مخيم صحراوي': 'Desert camp',
  };
  final key = value.trim().toLowerCase();
  final arabic = ar[key] ?? value.trim();
  if (context.isAr) return arabic.isEmpty ? 'فندق' : arabic;
  if (key == 'heritage') return 'Desert camp';
  return en[arabic] ?? (value.isEmpty ? 'Hotel' : value[0].toUpperCase() + value.substring(1));
}

class HotelCard extends StatelessWidget {
  final Hotel hotel;
  final VoidCallback onTap;

  const HotelCard({super.key, required this.hotel, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final h = hotel;
    return CompactRowCard(
      image: h.imageUrl,
      fallbackIcon: Icons.hotel_rounded,
      onTap: onTap,
      photoOverlays: [
        PositionedDirectional(top: 6, start: 6, child: FavoriteHeart(type: 'hotel', itemId: h.id, size: 30)),
        if (h.discountPercentage > 0)
          PositionedDirectional(bottom: 6, start: 6, end: 6, child: Center(child: DiscountTag(percent: h.discountPercentage, compact: true))),
      ],
      pill: Row(children: [
        Flexible(child: KindPill(label: propertyTypeLabel(context, h.propertyType), icon: Icons.apartment_rounded, color: const Color(0xFF0369A1))),
        if (h.starRating > 0) ...[
          const SizedBox(width: 6),
          for (var k = 0; k < h.starRating.clamp(1, 5); k++) const Icon(Icons.star_rounded, size: 12, color: AppColors.gold),
        ],
      ]),
      title: h.name,
      facts: [
        if (h.city.isNotEmpty) MetaItem(icon: Icons.place_outlined, text: h.city),
        if (h.amenities.isNotEmpty)
          MetaItem(
            icon: Icons.room_service_outlined,
            text: [h.amenities.take(2).join(context.isAr ? '، ' : ', '), if (h.amenities.length > 2) '+${h.amenities.length - 2}'].join(' '),
          ),
      ],
      footer: RatingLine(rating: h.ratingAvg, count: h.reviewsCount),
    );
  }
}

/// Colour and icon of a stay kind, for the chip on the hotel card.
({String label, IconData icon, Color color}) hotelKindLook(BuildContext context, String type) {
  final label = propertyTypeLabel(context, type);
  final t = '$type $label'.toLowerCase();
  if (t.contains('منتجع') || t.contains('resort')) return (label: label, icon: Icons.beach_access_rounded, color: const Color(0xFF0284C7));
  if (t.contains('شقق') || t.contains('apartment')) return (label: label, icon: Icons.apartment_rounded, color: const Color(0xFF7C3AED));
  if (t.contains('مخيم') || t.contains('camp') || t.contains('heritage')) return (label: label, icon: Icons.cabin_rounded, color: const Color(0xFFB45309));
  if (t.contains('ضيافة') || t.contains('guest')) return (label: label, icon: Icons.house_rounded, color: const Color(0xFF059669));
  return (label: label, icon: Icons.hotel_rounded, color: AppColors.primary);
}

/// Small coloured pill with an icon, used at the top of the list cards (restaurants, hotels, malls).
class CategoryChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final Color color;
  const CategoryChip({super.key, required this.label, required this.icon, required this.color});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(color: color.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(20)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 13, color: color),
          const SizedBox(width: 4),
          Text(label, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: color)),
        ]),
      );
}

/// The name, icon and colour of a restaurant category (traditional, seafood, fastfood, international, cafe).
({String label, IconData icon, Color color}) restaurantCategoryLook(BuildContext context, String category) => switch (category) {
      'seafood' => (label: context.tr('مأكولات بحرية', 'Seafood'), icon: Icons.set_meal_rounded, color: const Color(0xFF0284C7)),
      'fastfood' => (label: context.tr('وجبات سريعة', 'Fast food'), icon: Icons.lunch_dining_rounded, color: const Color(0xFFE11D48)),
      'international' => (label: context.tr('مطاعم عالمية', 'International'), icon: Icons.public_rounded, color: const Color(0xFF7C3AED)),
      'cafe' => (label: context.tr('مقاهي', 'Cafés'), icon: Icons.local_cafe_rounded, color: const Color(0xFF92400E)),
      _ => (label: context.tr('مأكولات شعبية', 'Traditional'), icon: Icons.restaurant_menu_rounded, color: const Color(0xFFD96B27)),
    };

class RestaurantCard extends StatelessWidget {
  final Restaurant restaurant;
  final VoidCallback onTap;

  const RestaurantCard({super.key, required this.restaurant, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final r = restaurant;
    final look = restaurantCategoryLook(context, r.category);
    return CompactRowCard(
      image: r.imageUrl,
      fallbackIcon: Icons.restaurant_rounded,
      onTap: onTap,
      photoOverlays: [
        PositionedDirectional(top: 6, start: 6, child: FavoriteHeart(type: 'restaurant', itemId: r.id, size: 30)),
        if (r.discountPercentage > 0)
          PositionedDirectional(bottom: 6, start: 6, end: 6, child: Center(child: DiscountTag(percent: r.discountPercentage, compact: true))),
      ],
      pill: KindPill(label: look.label, icon: look.icon, color: look.color),
      title: r.name,
      facts: [
        if (r.city.isNotEmpty) MetaItem(icon: Icons.place_outlined, text: r.city),
        if (r.branches.isNotEmpty)
          MetaItem(icon: Icons.storefront_rounded, text: context.tr('${r.branches.length + 1} فروع', '${r.branches.length + 1} branches'), color: AppColors.primary),
      ],
      footer: RatingLine(rating: r.ratingAvg, count: r.reviewsCount),
    );
  }
}

/// The icon of a mall service (same list as the platform's malls page).
IconData mallServiceIcon(String s) {
  final t = s.toLowerCase();
  if (t.contains('موقف') || t.contains('مواقف') || t.contains('parking')) return Icons.local_parking_rounded;
  if (t.contains('سوبر') || t.contains('market')) return Icons.shopping_cart_rounded;
  if (t.contains('مطاعم') || t.contains('restaurant')) return Icons.restaurant_rounded;
  if (t.contains('مقهى') || t.contains('café') || t.contains('cafe')) return Icons.local_cafe_rounded;
  if (t.contains('أزياء') || t.contains('ازياء') || t.contains('fashion')) return Icons.checkroom_rounded;
  if (t.contains('إلكترون') || t.contains('الكترون') || t.contains('هواتف') || t.contains('phone')) return Icons.smartphone_rounded;
  if (t.contains('مجوهرات') || t.contains('عطور') || t.contains('jewel')) return Icons.diamond_rounded;
  if (t.contains('ألعاب') || t.contains('العاب') || t.contains('play')) return Icons.sports_esports_rounded;
  if (t.contains('سينما') || t.contains('cinema')) return Icons.movie_rounded;
  if (t.contains('صراف') || t.contains('atm')) return Icons.local_atm_rounded;
  if (t.contains('مصلى') || t.contains('prayer')) return Icons.mosque_rounded;
  if (t.contains('دورات مياه') || t.contains('restroom')) return Icons.wc_rounded;
  if (t.contains('رعاية') || t.contains('baby')) return Icons.child_friendly_rounded;
  if (t.contains('مصاعد') || t.contains('سلالم') || t.contains('lift')) return Icons.elevator_rounded;
  if (t.contains('إعاقة') || t.contains('اعاقة') || t.contains('wheelchair')) return Icons.accessible_rounded;
  if (t.contains('إنترنت') || t.contains('انترنت') || t.contains('wi-fi') || t.contains('wifi')) return Icons.wifi_rounded;
  if (t.contains('صيدلية') || t.contains('pharmacy')) return Icons.local_pharmacy_rounded;
  if (t.contains('رياضي') || t.contains('gym')) return Icons.fitness_center_rounded;
  if (t.contains('عيادة') || t.contains('طبي') || t.contains('clinic')) return Icons.medical_services_rounded;
  if (t.contains('أثاث') || t.contains('اثاث') || t.contains('furniture')) return Icons.chair_rounded;
  if (t.contains('فرش') || t.contains('مفروشات') || t.contains('bedding')) return Icons.bed_rounded;
  if (t.contains('منزلية') || t.contains('household')) return Icons.soup_kitchen_rounded;
  return Icons.storefront_rounded;
}

/// Open / closed pill shown on a mall photo.
class MallOpenBadge extends StatelessWidget {
  final Mall mall;
  final bool withHint;
  const MallOpenBadge({super.key, required this.mall, this.withHint = false});

  @override
  Widget build(BuildContext context) {
    final open = mall.isOpenNow;
    final label = open ? context.tr('مفتوح الآن', 'Open now') : context.tr('مغلق الآن', 'Closed now');
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: open ? const Color(0xFF059669) : Colors.white.withValues(alpha: 0.95),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Container(width: 7, height: 7, decoration: BoxDecoration(shape: BoxShape.circle, color: open ? Colors.white : const Color(0xFFE11D48))),
        const SizedBox(width: 6),
        Text(withHint ? '$label · ${mall.stateHint(context.isAr)}' : label,
            style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: open ? Colors.white : AppColors.navy)),
      ]),
    );
  }
}

class MallCard extends StatelessWidget {
  final Mall mall;
  final VoidCallback onTap;

  const MallCard({super.key, required this.mall, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final m = mall;
    final open = m.isOpenNow;
    return CompactRowCard(
      image: m.imageUrl,
      fallbackIcon: Icons.local_mall_rounded,
      onTap: onTap,
      pill: KindPill(
        label: open ? context.tr('مفتوح الآن', 'Open now') : context.tr('مغلق الآن', 'Closed now'),
        icon: open ? Icons.circle : Icons.circle_outlined,
        color: open ? const Color(0xFF059669) : const Color(0xFFE11D48),
      ),
      title: m.name,
      facts: [
        MetaItem(icon: Icons.place_outlined, text: m.storesCount > 0 ? context.tr('${m.city} · ${m.storesCount} محلاً', '${m.city} · ${m.storesCount} stores') : m.city),
        MetaItem(icon: Icons.schedule_rounded, text: m.hoursLabel(context.isAr)),
      ],
      footer: m.services.isEmpty
          ? null
          : Row(children: [
              for (final sv in m.services.take(5))
                Padding(
                  padding: const EdgeInsetsDirectional.only(end: 5),
                  child: Tooltip(
                    message: sv,
                    child: Container(
                      width: 24,
                      height: 24,
                      decoration: BoxDecoration(color: const Color(0xFF7C3AED).withValues(alpha: 0.08), borderRadius: BorderRadius.circular(8)),
                      child: Icon(mallServiceIcon(sv), size: 14, color: const Color(0xFF7C3AED)),
                    ),
                  ),
                ),
              if (m.services.length > 5)
                Text('+${m.services.length - 5}', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: Color(0xFF7C3AED))),
            ]),
    );
  }
}

List<String> guideLanguages(BuildContext context, Guide g) => [
      context.tr('العربية', 'Arabic'),
      if (g.speaksEnglish) context.tr('الإنجليزية', 'English'),
      if (g.speaksFrench) context.tr('الفرنسية', 'French'),
      if (g.speaksItalian) context.tr('الإيطالية', 'Italian'),
    ];

class GuideCard extends StatelessWidget {
  final Guide guide;
  final VoidCallback onTap;

  const GuideCard({super.key, required this.guide, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final g = guide;
    return AppCard(
      onTap: onTap,
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Stack(
                children: [
                  DelniAvatar(path: g.avatar, name: g.name, size: 60, ring: AppColors.primarySoft),
                  PositionedDirectional(
                    bottom: 0,
                    end: 0,
                    child: Container(
                      width: 16,
                      height: 16,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: g.isAvailable ? AppColors.accent : AppColors.gold,
                        border: Border.all(color: Colors.white, width: 2.5),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(child: Text(g.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.h3)),
                        const SizedBox(width: 4),
                        const Icon(Icons.verified_rounded, size: 17, color: AppColors.primaryGlow),
                      ],
                    ),
                    Text(context.tr('مرشد سياحي معتمد', 'Licensed tour guide'), style: AppText.caption),
                    const SizedBox(height: 4),
                    RatingLine(rating: g.ratingAvg, count: g.reviewsCount),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              if (g.experienceYears > 0)
                StatusBadge(
                  label: context.tr('${g.experienceYears} سنوات خبرة', '${g.experienceYears} yrs experience'),
                  tone: Tone.primary,
                  icon: Icons.workspace_premium_rounded,
                  dense: true,
                ),
              StatusBadge(label: guideLanguages(context, g).join(' • '), tone: Tone.neutral, icon: Icons.translate_rounded, dense: true),
              if (g.toursCompleted > 0)
                StatusBadge(
                  label: context.tr('${g.toursCompleted} جولة مكتملة', '${g.toursCompleted} tours done'),
                  tone: Tone.success,
                  dense: true,
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class PlaceCard extends StatelessWidget {
  final Place place;
  final VoidCallback onTap;
  final double? width;

  const PlaceCard({super.key, required this.place, required this.onTap, this.width});

  @override
  Widget build(BuildContext context) {
    return Pressable(child: Semantics(
      button: true,
      label: place.name,
      child: Material(
        color: AppColors.muted,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          child: SizedBox(
            width: width,
            child: Stack(
              fit: StackFit.expand,
              children: [
                DelniImage(place.image, fallbackIcon: Icons.account_balance_rounded),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      stops: [0.4, 1],
                      colors: [Colors.transparent, Color(0xE00F172A)],
                    ),
                  ),
                ),
                if (place.category.isNotEmpty)
                  PositionedDirectional(
                    top: 10,
                    start: 10,
                    end: 48,
                    child: Align(
                      alignment: AlignmentDirectional.centerStart,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                        decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.94), borderRadius: BorderRadius.circular(30)),
                        child: Text(place.category,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: AppColors.primary, fontSize: 10.5, fontWeight: FontWeight.w800)),
                      ),
                    ),
                  ),
                PositionedDirectional(top: 8, end: 8, child: FavoriteHeart(type: 'landmark', itemId: place.id, size: 32)),
                PositionedDirectional(
                  start: 12,
                  end: 12,
                  bottom: 12,
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Expanded(
                        child: Text(place.name,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w800, height: 1.3)),
                      ),
                      Container(
                        width: 24,
                        height: 24,
                        decoration: const BoxDecoration(color: AppColors.brandOrange, shape: BoxShape.circle),
                        child: Icon(Icons.arrow_forward_rounded, color: Colors.white, size: 14),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ));
  }
}

/// Compact landmark row for the Explore list (same family as the hotel and restaurant cards)
class PlaceRowCard extends StatelessWidget {
  final Place place;
  final VoidCallback onTap;
  const PlaceRowCard({super.key, required this.place, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final p = place;
    return CompactRowCard(
      image: p.image,
      fallbackIcon: Icons.account_balance_rounded,
      onTap: onTap,
      photoOverlays: [PositionedDirectional(top: 6, start: 6, child: FavoriteHeart(type: 'landmark', itemId: p.id, size: 30))],
      pill: p.category.isEmpty ? null : KindPill(label: p.category, icon: Icons.account_balance_rounded, color: const Color(0xFFB45309)),
      title: p.name,
      facts: [
        if (p.region.isNotEmpty && p.region != p.name) MetaItem(icon: Icons.place_outlined, text: p.region),
        if (p.description.isNotEmpty)
          Text(p.description, maxLines: 2, overflow: TextOverflow.ellipsis, style: AppText.caption.copyWith(fontSize: 11.5, height: 1.45)),
      ],
    );
  }
}


/// Compact card for a beach / lake or a handicraft, like the restaurant and mall cards: photo, type, name, city,
/// and the first two features (or materials).
class ExploreEntryRowCard extends StatelessWidget {
  final ExploreEntry entry;
  final bool crafts;
  final VoidCallback onTap;
  const ExploreEntryRowCard({super.key, required this.entry, required this.crafts, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final e = entry;
    final color = crafts ? const Color(0xFF9A3412) : const Color(0xFF0891B2);
    final fee = e.facts.where((f) => f.$1.contains('الدخول') || f.$1.contains('رسوم')).map((f) => f.$2).firstOrNull;
    return CompactRowCard(
      image: e.photos.isEmpty ? '' : e.photos.first,
      fallbackIcon: crafts ? Icons.handshake_rounded : Icons.beach_access_rounded,
      onTap: onTap,
      photoOverlays: [
        if (e.photos.length > 1)
          PositionedDirectional(
            bottom: 6,
            start: 6,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
              decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.45), borderRadius: BorderRadius.circular(10)),
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                const Icon(Icons.photo_library_rounded, size: 11, color: Colors.white),
                const SizedBox(width: 3),
                Text('${e.photos.length}', style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
              ]),
            ),
          ),
      ],
      pill: KindPill(
        label: e.tag.isNotEmpty ? e.tag : (crafts ? context.tr('حرفة تقليدية', 'Traditional craft') : context.tr('شاطئ', 'Beach')),
        icon: crafts ? Icons.handshake_rounded : Icons.waves_rounded,
        color: color,
      ),
      title: e.name,
      facts: [
        if (e.place.isNotEmpty) MetaItem(icon: Icons.place_outlined, text: e.place),
        if (e.chips.isNotEmpty)
          Text(e.chips.take(3).join(' · '), maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption.copyWith(fontSize: 11.5)),
      ],
      footer: fee == null
          ? null
          : Row(children: [
              Icon(Icons.confirmation_number_outlined, size: 14, color: color),
              const SizedBox(width: 4),
              Text(fee, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: color)),
            ]),
    );
  }
}
