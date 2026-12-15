import 'dart:async';
import 'package:flutter/material.dart';
import '../core/i18n.dart';
import '../core/theme.dart';
import 'delni_image.dart';
import 'discount_tag.dart';

/// One ad: a trip offer, an event or a hotel / restaurant / mall discount, or a place near the open trip.
class OfferAdItem {
  final String key;
  final IconData icon;
  final String kindAr;
  final String kindEn;
  final String title;
  final String subtitle; // the city, or «قريب من … · 3 كم»
  final bool near;
  final String detail; // stars, opening hours, «العرض ساري حتى …»
  final String image;
  final int discount;
  final String price; // the price after the discount, when there is one
  final String oldPrice;
  final Widget Function() page;
  const OfferAdItem({
    required this.key,
    required this.icon,
    required this.kindAr,
    required this.kindEn,
    required this.title,
    required this.subtitle,
    required this.image,
    required this.discount,
    required this.page,
    this.near = false,
    this.detail = '',
    this.price = '',
    this.oldPrice = '',
  });
}

/// An ad closed with ✕ (or opened) stays away for five minutes, everywhere in the app.
final Map<String, DateTime> _snoozedUntil = {};
const _snooze = Duration(minutes: 5);
bool _isSnoozed(String key) {
  final until = _snoozedUntil[key];
  if (until == null) return false;
  if (DateTime.now().isAfter(until)) {
    _snoozedUntil.remove(key);
    return false;
  }
  return true;
}

/// A calm card floating at the bottom of the screen that shows the ads one at a time.
/// It slides in a moment after the screen opens, then moves on to the next ad every few seconds with a soft fade.
/// A swipe sideways moves to the next ad, a tap opens its details, ✕ hides it for five minutes.
/// Touching the card pauses it; with "reduce motion" on it only fades and does not move on by itself.
class OfferCarousel extends StatefulWidget {
  final List<OfferAdItem> items;
  const OfferCarousel({super.key, required this.items});

  @override
  State<OfferCarousel> createState() => _OfferCarouselState();
}

class _OfferCarouselState extends State<OfferCarousel> {
  static const _every = Duration(seconds: 6);
  int _index = 0;
  bool _entered = false;
  bool _held = false;
  Timer? _show;
  Timer? _turn;

  @override
  void initState() {
    super.initState();
    _show = Timer(const Duration(milliseconds: 1400), () {
      if (mounted) setState(() => _entered = true);
    });
    _turn = Timer.periodic(_every, (_) {
      if (!mounted || _held || MediaQuery.of(context).disableAnimations) return;
      setState(() => _index++);
    });
  }

  @override
  void dispose() {
    _show?.cancel();
    _turn?.cancel();
    super.dispose();
  }

  List<OfferAdItem> get _live => widget.items.where((a) => !_isSnoozed(a.key)).toList();

  void _close(OfferAdItem ad) {
    _snoozedUntil[ad.key] = DateTime.now().add(_snooze);
    setState(() {});
  }

  void _open(OfferAdItem ad) {
    _close(ad);
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => ad.page()));
  }

  @override
  Widget build(BuildContext context) {
    final live = _live;
    final ad = live.isEmpty ? null : live[_index % live.length];
    final reduce = MediaQuery.of(context).disableAnimations;
    return IgnorePointer(
      ignoring: ad == null || !_entered,
      child: AnimatedSlide(
        offset: _entered && ad != null ? Offset.zero : const Offset(0, 1.4),
        duration: Duration(milliseconds: reduce ? 1 : 520),
        curve: Curves.easeOutCubic,
        child: AnimatedOpacity(
          opacity: _entered && ad != null ? 1 : 0,
          duration: const Duration(milliseconds: 380),
          child:
              ad == null
                  ? const SizedBox.shrink()
                  : AnimatedSwitcher(
                    duration: Duration(milliseconds: reduce ? 200 : 450),
                    switchInCurve: Curves.easeOutCubic,
                    switchOutCurve: Curves.easeInCubic,
                    transitionBuilder:
                        (child, anim) => FadeTransition(
                          opacity: anim,
                          child: reduce ? child : SlideTransition(position: Tween(begin: const Offset(0, 0.18), end: Offset.zero).animate(anim), child: child),
                        ),
                    child: _AdCard(
                      key: ValueKey(ad.key),
                      ad: ad,
                      position: live.length > 1 ? '${_index % live.length + 1}/${live.length}' : '',
                      onOpen: () => _open(ad),
                      onClose: () => _close(ad),
                      onSwipe: (step) => setState(() => _index = (_index % live.length + step + live.length) % live.length),
                      onHold: (held) => _held = held,
                    ),
                  ),
        ),
      ),
    );
  }
}

class _AdCard extends StatelessWidget {
  final OfferAdItem ad;
  final String position;
  final VoidCallback onOpen;
  final VoidCallback onClose;
  final ValueChanged<int> onSwipe;
  final ValueChanged<bool> onHold;
  const _AdCard({
    super.key,
    required this.ad,
    required this.position,
    required this.onOpen,
    required this.onClose,
    required this.onSwipe,
    required this.onHold,
  });

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: '${context.tr(ad.kindAr, ad.kindEn)}: ${ad.title}',
      child: GestureDetector(
        onTap: onOpen,
        onTapDown: (_) => onHold(true),
        onTapUp: (_) => onHold(false),
        onTapCancel: () => onHold(false),
        onHorizontalDragEnd: (d) {
          final v = d.primaryVelocity ?? 0;
          if (v.abs() > 150) onSwipe(v < 0 ? 1 : -1);
        },
        child: Container(
          height: 108,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: AppColors.border),
            boxShadow: [BoxShadow(color: AppColors.navy.withValues(alpha: 0.12), blurRadius: 24, offset: const Offset(0, 10))],
          ),
          padding: const EdgeInsets.all(10),
          child: Row(
            children: [
              // The photo, with the discount on it
              SizedBox(
                width: 88,
                height: 88,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    DelniImage(ad.image, borderRadius: BorderRadius.circular(16), fallbackIcon: ad.icon),
                    if (ad.discount > 0)
                      PositionedDirectional(
                        bottom: 6,
                        start: 6,
                        child: DiscountTag(percent: ad.discount, compact: true),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(color: AppColors.primarySoft, borderRadius: BorderRadius.circular(20)),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(ad.icon, size: 12, color: AppColors.primary),
                              const SizedBox(width: 4),
                              Text(
                                context.tr(ad.kindAr, ad.kindEn),
                                style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: AppColors.primary),
                              ),
                            ],
                          ),
                        ),
                        if (position.isNotEmpty) ...[
                          const SizedBox(width: 6),
                          Text(position, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: AppColors.mutedText)),
                        ],
                      ],
                    ),
                    const SizedBox(height: 5),
                    Text(
                      ad.title,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: AppColors.navy, height: 1.2),
                    ),
                    const SizedBox(height: 3),
                    Row(
                      children: [
                        Icon(Icons.location_on_rounded, size: 13, color: ad.near ? AppColors.accent : AppColors.mutedText),
                        const SizedBox(width: 3),
                        Expanded(
                          child: Text(
                            ad.subtitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 11.5,
                              fontWeight: ad.near ? FontWeight.w800 : FontWeight.w600,
                              color: ad.near ? AppColors.accent : AppColors.mutedText,
                            ),
                          ),
                        ),
                      ],
                    ),
                    if (ad.price.isNotEmpty || ad.detail.isNotEmpty) ...[
                      const SizedBox(height: 3),
                      ad.price.isNotEmpty
                          ? Row(
                            children: [
                              Text(ad.price, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: AppColors.primary)),
                              if (ad.oldPrice.isNotEmpty) ...[
                                const SizedBox(width: 6),
                                Text(ad.oldPrice, style: const TextStyle(fontSize: 11, color: AppColors.mutedText, decoration: TextDecoration.lineThrough)),
                              ],
                            ],
                          )
                          : Text(
                            ad.detail,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: AppColors.mutedText),
                          ),
                    ],
                  ],
                ),
              ),
              // Close (comes back in five minutes) and a hint that the card opens
              Column(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  InkResponse(
                    onTap: onClose,
                    radius: 22,
                    child: Tooltip(
                      message: context.tr('إخفاء لمدة 5 دقائق', 'Hide for 5 minutes'),
                      child: Container(
                        width: 28,
                        height: 28,
                        decoration: const BoxDecoration(color: AppColors.sand, shape: BoxShape.circle),
                        child: const Icon(Icons.close_rounded, size: 16, color: AppColors.mutedText),
                      ),
                    ),
                  ),
                  Container(
                    width: 28,
                    height: 28,
                    decoration: const BoxDecoration(color: AppColors.orangeSoft, shape: BoxShape.circle),
                    child: Icon(
                      Directionality.of(context) == TextDirection.rtl ? Icons.chevron_left_rounded : Icons.chevron_right_rounded,
                      size: 18,
                      color: AppColors.brandOrange,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
