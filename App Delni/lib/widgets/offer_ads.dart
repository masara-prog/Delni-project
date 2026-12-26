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

/// An ad closed with ✕ (or opened) stays away for thirty minutes, everywhere in the app.
final Map<String, DateTime> _snoozedUntil = {};
const _snooze = Duration(minutes: 30);
bool _isSnoozed(String key) {
  final until = _snoozedUntil[key];
  if (until == null) return false;
  if (DateTime.now().isAfter(until)) {
    _snoozedUntil.remove(key);
    return false;
  }
  return true;
}

/// Ads must never sit on the content: one ad shows for a few seconds, then the card leaves and the next one waits
/// at least three minutes. The clock is shared by every screen, so moving between tabs does not bring an ad back early.
const _gap = Duration(minutes: 3);
const _onScreen = Duration(seconds: 9);
DateTime _nextAdAt = DateTime.now().add(const Duration(seconds: 2));
int _adTurn = 0;

/// A small card at the bottom of the screen that shows one ad, then leaves for three minutes.
/// Swipe sideways for another ad, tap to open it, ✕ to dismiss it. Touching the card holds it on screen.
class OfferCarousel extends StatefulWidget {
  final List<OfferAdItem> items;
  const OfferCarousel({super.key, required this.items});

  @override
  State<OfferCarousel> createState() => _OfferCarouselState();
}

class _OfferCarouselState extends State<OfferCarousel> {
  bool _visible = false;
  bool _held = false;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _waitForTurn();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  List<OfferAdItem> get _live => widget.items.where((a) => !_isSnoozed(a.key)).toList();

  void _waitForTurn() {
    _timer?.cancel();
    final wait = _nextAdAt.difference(DateTime.now());
    _timer = Timer(wait.isNegative ? const Duration(milliseconds: 900) : wait, _appear);
  }

  void _appear() {
    if (!mounted) return;
    if (_live.isEmpty) {
      _nextAdAt = DateTime.now().add(_gap);
      _waitForTurn();
      return;
    }
    // The next ad's turn is booked now: another screen opened meanwhile waits the full gap too
    _nextAdAt = DateTime.now().add(_onScreen + _gap);
    setState(() => _visible = true);
    _timer = Timer(_onScreen, _leave);
  }

  /// The card goes away; the next ad (another one) comes after the gap
  void _leave() {
    if (!mounted) return;
    if (_held) {
      _timer = Timer(const Duration(seconds: 2), _leave);
      return;
    }
    _adTurn++;
    if (_nextAdAt.isBefore(DateTime.now().add(_gap))) _nextAdAt = DateTime.now().add(_gap);
    setState(() => _visible = false);
    _waitForTurn();
  }

  void _close(OfferAdItem ad) {
    _snoozedUntil[ad.key] = DateTime.now().add(_snooze);
    _timer?.cancel();
    _leave();
  }

  void _open(OfferAdItem ad) {
    _close(ad);
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => ad.page()));
  }

  void _swipe(int step) {
    final n = _live.length;
    if (n < 2) return;
    setState(() => _adTurn = (_adTurn % n + step + n) % n);
    _timer?.cancel();
    _timer = Timer(_onScreen, _leave);
  }

  @override
  Widget build(BuildContext context) {
    final live = _live;
    final ad = live.isEmpty ? null : live[_adTurn % live.length];
    final show = _visible && ad != null;
    final reduce = MediaQuery.of(context).disableAnimations;
    return IgnorePointer(
      ignoring: !show,
      child: AnimatedSlide(
        offset: show ? Offset.zero : const Offset(0, 1.5),
        duration: Duration(milliseconds: reduce ? 1 : 480),
        curve: show ? Curves.easeOutBack : Curves.easeInCubic,
        child: AnimatedOpacity(
          opacity: show ? 1 : 0,
          duration: const Duration(milliseconds: 320),
          child: ad == null
              ? const SizedBox.shrink()
              : AnimatedSwitcher(
                  duration: Duration(milliseconds: reduce ? 150 : 380),
                  switchInCurve: Curves.easeOutCubic,
                  switchOutCurve: Curves.easeInCubic,
                  transitionBuilder: (child, anim) => FadeTransition(
                    opacity: anim,
                    child: reduce ? child : ScaleTransition(scale: Tween(begin: 0.94, end: 1.0).animate(anim), child: child),
                  ),
                  child: _AdCard(
                    key: ValueKey('${ad.key}-$_visible'),
                    ad: ad,
                    running: show,
                    onOpen: () => _open(ad),
                    onClose: () => _close(ad),
                    onSwipe: _swipe,
                    onHold: (held) => _held = held,
                  ),
                ),
        ),
      ),
    );
  }
}

/// The colour of the kind (as on the platform): hotel blue, restaurant orange, mall violet, event amber
Color _kindColor(IconData icon) {
  if (icon == Icons.hotel_rounded) return const Color(0xFF0EA5E9);
  if (icon == Icons.restaurant_rounded) return AppColors.brandOrange;
  if (icon == Icons.local_mall_rounded) return const Color(0xFF8B5CF6);
  if (icon == Icons.campaign_rounded) return const Color(0xFFF59E0B);
  return AppColors.primary;
}

/// A small dark glass pill: round thumbnail with a soft pulse ring, the name and the offer, a discount coin and ✕.
/// A hairline around the bottom shows how long it stays.
class _AdCard extends StatefulWidget {
  final OfferAdItem ad;
  final bool running;
  final VoidCallback onOpen;
  final VoidCallback onClose;
  final ValueChanged<int> onSwipe;
  final ValueChanged<bool> onHold;
  const _AdCard({
    super.key,
    required this.ad,
    required this.running,
    required this.onOpen,
    required this.onClose,
    required this.onSwipe,
    required this.onHold,
  });

  @override
  State<_AdCard> createState() => _AdCardState();
}

class _AdCardState extends State<_AdCard> with TickerProviderStateMixin {
  late final AnimationController _bar = AnimationController(vsync: this, duration: _onScreen);
  late final AnimationController _pulse = AnimationController(vsync: this, duration: const Duration(milliseconds: 1800));
  bool _down = false;

  @override
  void initState() {
    super.initState();
    if (widget.running) _bar.forward();
    _pulse.repeat();
  }

  @override
  void didUpdateWidget(covariant _AdCard old) {
    super.didUpdateWidget(old);
    if (widget.running && !old.running) _bar.forward(from: 0);
  }

  @override
  void dispose() {
    _bar.dispose();
    _pulse.dispose();
    super.dispose();
  }

  void _hold(bool v) {
    setState(() => _down = v);
    widget.onHold(v);
    v ? _bar.stop() : _bar.forward();
  }

  @override
  Widget build(BuildContext context) {
    final ad = widget.ad;
    final kindColor = _kindColor(ad.icon);
    final reduce = MediaQuery.of(context).disableAnimations;
    if (reduce) _pulse.stop();
    final offer = ad.price.isNotEmpty
        ? ad.price
        : ad.discount > 0
            ? context.tr('خصم لرواد دلّني', 'Delni member deal')
            : (ad.subtitle.isNotEmpty ? ad.subtitle : context.tr('اكتشف المكان', 'Discover'));
    final kind = ad.near ? context.tr('قريب منك', 'Near you') : context.tr(ad.kindAr, ad.kindEn);
    return Align(
      alignment: Alignment.bottomCenter,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 390),
        child: Semantics(
          button: true,
          label: '${context.tr('إعلان', 'Ad')}: ${context.tr(ad.kindAr, ad.kindEn)}، ${ad.title}',
          child: GestureDetector(
            onTap: widget.onOpen,
            onTapDown: (_) => _hold(true),
            onTapUp: (_) => _hold(false),
            onTapCancel: () => _hold(false),
            onHorizontalDragEnd: (d) {
              final v = d.primaryVelocity ?? 0;
              if (v.abs() > 150) widget.onSwipe(v < 0 ? 1 : -1);
            },
            child: AnimatedScale(
              scale: _down && !reduce ? 0.96 : 1,
              duration: const Duration(milliseconds: 140),
              curve: Curves.easeOut,
              child: Container(
                height: 78,
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    begin: AlignmentDirectional.centerStart,
                    end: AlignmentDirectional.centerEnd,
                    colors: [Color(0xFF0B1424), Color(0xFF0F2A33)],
                  ),
                  borderRadius: BorderRadius.circular(39),
                  border: Border.all(color: Colors.white.withValues(alpha: 0.08)),
                  boxShadow: const [
                    BoxShadow(color: Color(0x400B1424), blurRadius: 22, offset: Offset(0, 10), spreadRadius: -6),
                  ],
                ),
                child: Stack(
                  children: [
                    Padding(
                      padding: const EdgeInsetsDirectional.fromSTEB(8, 8, 12, 8),
                      child: Row(
                        children: [
                          // round thumbnail with a soft ring that breathes in the kind colour
                          SizedBox(
                            width: 62,
                            height: 62,
                            child: AnimatedBuilder(
                              animation: _pulse,
                              builder: (_, child) => Container(
                                padding: const EdgeInsets.all(2),
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  border: Border.all(color: kindColor.withValues(alpha: 0.55 + 0.45 * (1 - _pulse.value)), width: 2),
                                  boxShadow: [BoxShadow(color: kindColor.withValues(alpha: 0.35 * (1 - _pulse.value)), blurRadius: 10 * _pulse.value, spreadRadius: 2 * _pulse.value)],
                                ),
                                child: child,
                              ),
                              child: ClipOval(child: SizedBox.expand(child: DelniImage(ad.image, fallbackIcon: ad.icon))),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(ad.title,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w800, height: 1.3)),
                                const SizedBox(height: 4),
                                Row(children: [
                                  Icon(ad.near ? Icons.near_me_rounded : ad.icon, size: 13, color: kindColor),
                                  const SizedBox(width: 4),
                                  Text(kind, style: TextStyle(color: kindColor, fontSize: 12, fontWeight: FontWeight.w800)),
                                  const Text('  ·  ', style: TextStyle(fontSize: 10, color: Colors.white38)),
                                  Flexible(
                                    child: Text(offer,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(color: Color(0xFFB7E8E2), fontSize: 12, fontWeight: FontWeight.w700)),
                                  ),
                                ]),
                              ],
                            ),
                          ),
                          if (ad.discount > 0) ...[
                            const SizedBox(width: 6),
                            Container(
                              height: 40,
                              padding: const EdgeInsets.symmetric(horizontal: 12),
                              alignment: Alignment.center,
                              decoration: BoxDecoration(
                                gradient: const LinearGradient(colors: [Color(0xFFF59E0B), AppColors.brandOrange]),
                                borderRadius: BorderRadius.circular(20),
                              ),
                              child: Text('-${ad.discount}%',
                                  textDirection: TextDirection.ltr,
                                  style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w900)),
                            ),
                          ],
                          const SizedBox(width: 4),
                          InkResponse(
                            onTap: widget.onClose,
                            radius: 18,
                            child: Tooltip(
                              message: context.tr('إخفاء', 'Hide'),
                              child: Container(
                                width: 30,
                                height: 30,
                                decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.1), shape: BoxShape.circle),
                                child: const Icon(Icons.close_rounded, size: 17, color: Colors.white70),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    // how long the ad stays
                    if (!reduce)
                      PositionedDirectional(
                        start: 36,
                        end: 36,
                        bottom: 0,
                        child: AnimatedBuilder(
                          animation: _bar,
                          builder: (_, __) => Align(
                            alignment: AlignmentDirectional.centerStart,
                            child: FractionallySizedBox(
                              widthFactor: 1 - _bar.value,
                              child: Container(
                                height: 2.5,
                                decoration: BoxDecoration(color: kindColor, borderRadius: BorderRadius.circular(2)),
                              ),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
