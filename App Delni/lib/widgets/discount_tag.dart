import 'package:flutter/material.dart';
import '../core/i18n.dart';
import '../core/theme.dart';

/// The discount tag shown on every card (trips, hotels, restaurants, malls, events, ads):
/// a bold orange ribbon with a big "%" number that pops in once, then breathes gently
/// with a light sweep across it, so the saving is the first thing the eye catches.
class DiscountTag extends StatefulWidget {
  final num percent;

  /// Small label above the number (e.g. "عرض" for trip offers); defaults to "خصم".
  final String? labelAr;
  final String? labelEn;

  /// Compact size for small photos (the ad card, the restaurant thumbnail).
  final bool compact;

  const DiscountTag({super.key, required this.percent, this.labelAr, this.labelEn, this.compact = false});

  @override
  State<DiscountTag> createState() => _DiscountTagState();
}

class _DiscountTagState extends State<DiscountTag> with TickerProviderStateMixin {
  late final AnimationController _intro = AnimationController(vsync: this, duration: const Duration(milliseconds: 650));
  late final AnimationController _loop = AnimationController(vsync: this, duration: const Duration(milliseconds: 2600));

  @override
  void initState() {
    super.initState();
    _intro.forward();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final still = MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    if (still) {
      _intro.value = 1;
      _loop.stop();
    } else if (!_loop.isAnimating) {
      _loop.repeat();
    }
  }

  @override
  void dispose() {
    _intro.dispose();
    _loop.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final pct = widget.percent.round();
    final small = widget.compact;
    final label = context.tr(widget.labelAr ?? 'خصم', widget.labelEn ?? 'OFF');

    final tag = Container(
      padding: EdgeInsets.symmetric(horizontal: small ? 8 : 11, vertical: small ? 4 : 6),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: AlignmentDirectional.topStart,
          end: AlignmentDirectional.bottomEnd,
          colors: [Color(0xFFF08A3E), AppColors.brandOrange, Color(0xFFB9521A)],
        ),
        borderRadius: BorderRadius.circular(small ? 10 : 14),
        border: Border.all(color: Colors.white.withValues(alpha: 0.85), width: 1.4),
        boxShadow: [
          BoxShadow(color: AppColors.brandOrange.withValues(alpha: 0.45), blurRadius: small ? 8 : 14, offset: const Offset(0, 4)),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Icon(Icons.local_offer_rounded, size: small ? 12 : 15, color: Colors.white),
          SizedBox(width: small ? 4 : 6),
          Text(
            label,
            style: TextStyle(color: Colors.white.withValues(alpha: 0.95), fontSize: small ? 10 : 11.5, fontWeight: FontWeight.w800, height: 1),
          ),
          SizedBox(width: small ? 4 : 5),
          Text(
            '$pct%',
            textDirection: TextDirection.ltr,
            style: TextStyle(
              color: Colors.white,
              fontSize: small ? 14 : 19,
              fontWeight: FontWeight.w900,
              height: 1,
              shadows: const [Shadow(color: Color(0x55000000), blurRadius: 3, offset: Offset(0, 1))],
            ),
          ),
        ],
      ),
    );

    return Semantics(
      label: context.tr('خصم $pct بالمئة', '$pct percent off'),
      child: AnimatedBuilder(
        animation: Listenable.merge([_intro, _loop]),
        child: tag,
        builder: (context, child) {
          // Pop in: grows past full size, settles back.
          final pop = Curves.elasticOut.transform(_intro.value.clamp(0.0, 1.0));
          // Breathe: a 4% swell once per loop.
          final t = _loop.value;
          final breathe = 1 + 0.04 * (t < 0.5 ? Curves.easeInOut.transform(t * 2) : Curves.easeInOut.transform((1 - t) * 2));
          // A light sweep crosses the tag during the first part of each loop.
          final sweep = (t * 1.8 - 0.4).clamp(-0.4, 1.4);
          return Transform.scale(
            scale: (0.4 + 0.6 * pop) * breathe,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(small ? 10 : 14),
              child: Stack(
                children: [
                  child!,
                  Positioned.fill(
                    child: IgnorePointer(
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            begin: Alignment(-1 + sweep * 2 - 0.5, -1),
                            end: Alignment(-1 + sweep * 2 + 0.5, 1),
                            colors: [Colors.white.withValues(alpha: 0), Colors.white.withValues(alpha: 0.35), Colors.white.withValues(alpha: 0)],
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}
