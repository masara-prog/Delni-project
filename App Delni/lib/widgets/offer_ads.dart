import 'dart:async';
import 'package:flutter/material.dart';
import '../core/i18n.dart';
import '../core/theme.dart';
import 'delni_image.dart';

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

/// The ads were pushed off the screen with a swipe toward the edge: only a small arrow stays, a tap on it brings
/// them back. Shared by every screen of the app, so the choice holds while the tourist moves around.
final ValueNotifier<bool> adsDocked = ValueNotifier(false);

/// A calm card floating at the bottom of the screen that shows the ads one at a time.
/// It slides in a moment after the screen opens, then moves on to the next ad every few seconds with a soft fade.
/// A swipe toward the screen's edge (left in Arabic) tucks the ads away behind a small arrow; a swipe the other way
/// moves to the next ad. A tap opens its details, ✕ hides that ad for five minutes.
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
    adsDocked.addListener(_redraw);
    _show = Timer(const Duration(milliseconds: 1400), () {
      if (mounted) setState(() => _entered = true);
    });
    _turn = Timer.periodic(_every, (_) {
      if (!mounted || _held || MediaQuery.of(context).disableAnimations) return;
      setState(() => _index++);
    });
  }

  void _redraw() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    adsDocked.removeListener(_redraw);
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
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final docked = adsDocked.value;
    final show = _entered && ad != null;
    final edge = rtl ? -1.0 : 1.0; // the card sits at the end side: left in Arabic, right in English
    final card = IgnorePointer(
      ignoring: !show || docked,
      child: AnimatedSlide(
        offset: !show ? const Offset(0, 1.4) : docked ? Offset(1.25 * edge, 0) : Offset.zero,
        duration: Duration(milliseconds: reduce ? 1 : 460),
        curve: Curves.easeOutCubic,
        child: AnimatedOpacity(
          opacity: show && !docked ? 1 : 0,
          duration: const Duration(milliseconds: 320),
          child: ad == null
              ? const SizedBox.shrink()
              : AnimatedSwitcher(
                  duration: Duration(milliseconds: reduce ? 200 : 450),
                  switchInCurve: Curves.easeOutCubic,
                  switchOutCurve: Curves.easeInCubic,
                  transitionBuilder: (child, anim) => FadeTransition(
                    opacity: anim,
                    child: reduce ? child : SlideTransition(position: Tween(begin: const Offset(0, 0.18), end: Offset.zero).animate(anim), child: child),
                  ),
                  child: _AdCard(
                    key: ValueKey(ad.key),
                    ad: ad,
                    position: '', // no '2/10' counter: it says nothing to the tourist
                    onOpen: () => _open(ad),
                    onClose: () => _close(ad),
                    onSwipe: (step) => setState(() => _index = (_index % live.length + step + live.length) % live.length),
                    onDock: () => adsDocked.value = true,
                    onHold: (held) => _held = held,
                  ),
                ),
        ),
      ),
    );
    return Stack(
      clipBehavior: Clip.none,
      alignment: AlignmentDirectional.bottomEnd,
      children: [
        card,
        // The arrow left at the screen's edge: a tap (or a swipe inward) brings the ads back
        IgnorePointer(
          ignoring: !(show && docked),
          child: AnimatedOpacity(
            opacity: show && docked ? 1 : 0,
            duration: Duration(milliseconds: reduce ? 1 : 300),
            child: Transform.translate(
              offset: Offset(10 * edge, -6),
              child: _AdsTab(onOpen: () => adsDocked.value = false, count: live.length),
            ),
          ),
        ),
      ],
    );
  }
}

/// The small tab at the edge of the screen when the ads are tucked away.
class _AdsTab extends StatelessWidget {
  final VoidCallback onOpen;
  final int count;
  const _AdsTab({required this.onOpen, required this.count});

  @override
  Widget build(BuildContext context) {
    final rtl = Directionality.of(context) == TextDirection.rtl;
    const navy = Color(0xFF0B1727);
    final inner = const Radius.circular(18);
    return Semantics(
      button: true,
      label: context.tr('إظهار العروض', 'Show offers'),
      child: GestureDetector(
        onTap: onOpen,
        onHorizontalDragEnd: (d) {
          final v = d.primaryVelocity ?? 0;
          if ((rtl && v > 120) || (!rtl && v < -120)) onOpen();
        },
        child: Container(
          padding: const EdgeInsetsDirectional.fromSTEB(8, 7, 6, 7),
          decoration: BoxDecoration(
            color: navy,
            // flat on the screen's edge, round toward the screen
            borderRadius: rtl ? BorderRadius.horizontal(right: inner) : BorderRadius.horizontal(left: inner),
            boxShadow: [BoxShadow(color: navy.withValues(alpha: 0.3), blurRadius: 12, offset: const Offset(0, 4))],
          ),
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Stack(clipBehavior: Clip.none, children: [
              const Icon(Icons.campaign_rounded, size: 17, color: Color(0xFFFBBF24)),
              if (count > 0)
                PositionedDirectional(
                  top: -5,
                  end: -7,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 1),
                    decoration: BoxDecoration(color: AppColors.brandOrange, borderRadius: BorderRadius.circular(10)),
                    child: Text('$count', style: const TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.w900)),
                  ),
                ),
            ]),
            const SizedBox(width: 4),
            Icon(Icons.chevron_left_rounded, size: 18, color: Colors.white), // mirrors itself: points into the screen
          ]),
        ),
      ),
    );
  }
}

/// The colour of the kind chip on the photo (as on the platform): hotel blue, restaurant orange, mall violet…
Color _kindColor(IconData icon) {
  if (icon == Icons.hotel_rounded) return const Color(0xFF0EA5E9);
  if (icon == Icons.restaurant_rounded) return AppColors.brandOrange;
  if (icon == Icons.local_mall_rounded) return const Color(0xFF8B5CF6);
  if (icon == Icons.campaign_rounded) return const Color(0xFFF59E0B);
  return AppColors.primary;
}

/// The «قريب منك الآن» look of the platform: a navy header, a big photo with the name on it, and a call to action.
class _AdCard extends StatelessWidget {
  final OfferAdItem ad;
  final String position;
  final VoidCallback onOpen;
  final VoidCallback onClose;
  final ValueChanged<int> onSwipe;
  final VoidCallback onDock;
  final ValueChanged<bool> onHold;
  const _AdCard({
    super.key,
    required this.ad,
    required this.position,
    required this.onOpen,
    required this.onClose,
    required this.onSwipe,
    required this.onDock,
    required this.onHold,
  });

  static const _navy = Color(0xFF0B1727);
  static const _amber = Color(0xFFFBBF24);

  @override
  Widget build(BuildContext context) {
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final cta = ad.price.isNotEmpty
        ? ad.price
        : ad.discount > 0
            ? context.tr('خصم ${ad.discount}% لرواد دلّني', '${ad.discount}% off with Delni')
            : context.tr('اكتشف المكان', 'Discover');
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
          if (v.abs() < 150) return;
          // toward the edge the card sits on: tuck the ads away; the other way: the next ad
          final towardEdge = rtl ? v < 0 : v > 0;
          towardEdge ? onDock() : onSwipe(1);
        },
        child: Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            boxShadow: [BoxShadow(color: _navy.withValues(alpha: 0.3), blurRadius: 16, offset: const Offset(0, 8))],
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Header
              Container(
                color: _navy,
                padding: const EdgeInsets.fromLTRB(7, 4, 5, 4),
                child: Row(
                  children: [
                    Container(
                      width: 17,
                      height: 17,
                      decoration: const BoxDecoration(color: _amber, shape: BoxShape.circle),
                      child: const Icon(Icons.campaign_rounded, size: 10.5, color: _navy),
                    ),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            ad.near ? context.tr('قريب منك الآن', 'Near you now') : context.tr('عروض دلّني', 'Delni offers'),
                            style: const TextStyle(color: Colors.white, fontSize: 9.5, fontWeight: FontWeight.w900),
                          ),
                          Row(
                            children: [
                              Icon(ad.near ? Icons.my_location_rounded : Icons.local_offer_outlined, size: 8.5, color: Colors.white60),
                              const SizedBox(width: 3),
                              Flexible(
                                child: Text(
                                  ad.near ? context.tr('حسب موقعك · إعلان', 'By your location · Ad') : context.tr('عرض حصري لرواد دلّني · إعلان', 'Members deal · Ad'),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(color: Colors.white60, fontSize: 8.5, fontWeight: FontWeight.w700),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    if (position.isNotEmpty)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(20)),
                        child: Text(position, textDirection: TextDirection.ltr, style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w900)),
                      ),
                    const SizedBox(width: 6),
                    InkResponse(
                      onTap: onClose,
                      radius: 20,
                      child: Tooltip(
                        message: context.tr('إخفاء لمدة 5 دقائق', 'Hide for 5 minutes'),
                        child: Container(
                          width: 19,
                          height: 19,
                          decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.1), shape: BoxShape.circle),
                          child: const Icon(Icons.close_rounded, size: 13, color: Colors.white),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              // The photo, with the kind, the discount, the name and the place on it
              SizedBox(
                height: 76,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    DelniImage(ad.image, fallbackIcon: ad.icon),
                    const DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(begin: Alignment.bottomCenter, end: Alignment.topCenter, colors: [Color(0xD9000000), Color(0x33000000), Colors.transparent]),
                      ),
                    ),
                    PositionedDirectional(
                      top: 6,
                      start: 6,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(color: _kindColor(ad.icon), borderRadius: BorderRadius.circular(20)),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(ad.icon, size: 10, color: Colors.white),
                            const SizedBox(width: 4),
                            Text(context.tr(ad.kindAr, ad.kindEn), style: const TextStyle(color: Colors.white, fontSize: 8.5, fontWeight: FontWeight.w900)),
                          ],
                        ),
                      ),
                    ),
                    if (ad.discount > 0)
                      PositionedDirectional(
                        top: 6,
                        end: 6,
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(color: _amber, borderRadius: BorderRadius.circular(20)),
                          child: Text('-${ad.discount}%', textDirection: TextDirection.ltr, style: const TextStyle(color: _navy, fontSize: 10, fontWeight: FontWeight.w900)),
                        ),
                      ),
                    PositionedDirectional(
                      start: 8,
                      end: 8,
                      bottom: 5,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(ad.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w900, height: 1.2)),
                          const SizedBox(height: 2),
                          Row(
                            children: [
                              Flexible(
                                child: Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                                  decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.2), borderRadius: BorderRadius.circular(20)),
                                  child: Text(ad.subtitle, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w700)),
                                ),
                              ),
                              if (ad.detail.isNotEmpty && ad.price.isEmpty) ...[
                                const SizedBox(width: 6),
                                Flexible(
                                  child: Text(ad.detail, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white70, fontSize: 9.5, fontWeight: FontWeight.w700)),
                                ),
                              ],
                            ],
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              // The call to action
              Padding(
                padding: const EdgeInsets.fromLTRB(8, 4, 8, 5),
                child: Row(
                  children: [
                    Flexible(
                      child: Text(cta, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: AppColors.primary, fontSize: 10, fontWeight: FontWeight.w900)),
                    ),
                    if (ad.oldPrice.isNotEmpty) ...[
                      const SizedBox(width: 6),
                      Text(ad.oldPrice, style: const TextStyle(fontSize: 11, color: AppColors.mutedText, decoration: TextDecoration.lineThrough)),
                    ],
                    Icon(Icons.chevron_right_rounded, size: 15, color: AppColors.primary), // mirrors itself in Arabic
                    const Spacer(),
                    Icon(rtl ? Icons.keyboard_double_arrow_left_rounded : Icons.keyboard_double_arrow_right_rounded, size: 12, color: AppColors.mutedText),
                    Text(context.tr('اسحب للإخفاء', 'Swipe to hide'), style: const TextStyle(fontSize: 8, color: AppColors.mutedText, fontWeight: FontWeight.w600)),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
