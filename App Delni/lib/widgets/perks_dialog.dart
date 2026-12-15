import 'package:flutter/material.dart';
import '../core/i18n.dart';
import '../core/theme.dart';
import 'delni_image.dart';

/// One partner offering a Delni discount (hotel or restaurant).
class PerkPlace {
  final String name;
  final String city;
  final String image;
  final int discount;
  final VoidCallback onOpen;
  const PerkPlace({required this.name, required this.city, required this.image, required this.discount, required this.onOpen});
}

/// The welcome offer shown the first time the hotels or restaurants list opens in a session:
/// Delni users get a discount at partner places. Closes with the button, the cross or a tap outside.
Future<void> showDelniPerks(BuildContext context, {required bool hotels, required List<PerkPlace> places}) {
  final reduce = MediaQuery.of(context).disableAnimations;
  return showGeneralDialog(
    context: context,
    barrierDismissible: true,
    barrierLabel: context.tr('إغلاق', 'Close'),
    barrierColor: const Color(0xFF0B1424).withValues(alpha: 0.65),
    transitionDuration: Duration(milliseconds: reduce ? 150 : 420),
    pageBuilder: (_, __, ___) => _PerksDialog(hotels: hotels, places: places),
    transitionBuilder: (_, anim, __, child) {
      final curved = CurvedAnimation(parent: anim, curve: Curves.easeOutCubic, reverseCurve: Curves.easeInCubic);
      if (reduce) return FadeTransition(opacity: curved, child: child);
      return FadeTransition(
        opacity: curved,
        child: SlideTransition(
          position: Tween(begin: const Offset(0, 0.06), end: Offset.zero).animate(curved),
          child: ScaleTransition(scale: Tween(begin: 0.94, end: 1.0).animate(curved), child: child),
        ),
      );
    },
  );
}

class _PerksDialog extends StatelessWidget {
  final bool hotels;
  final List<PerkPlace> places;
  const _PerksDialog({required this.hotels, required this.places});

  @override
  Widget build(BuildContext context) {
    final top = places.where((p) => p.discount > 0).toList()..sort((a, b) => b.discount.compareTo(a.discount));
    final best = top.isEmpty ? 0 : top.first.discount;
    final partners = top.length;
    final where = hotels ? context.tr('الفندق', 'hotel') : context.tr('المطعم أو المقهى', 'restaurant or café');
    final steps = [
      (Icons.storefront_rounded, context.tr('اختر $where المشارك من القائمة', 'Pick a participating $where')),
      (Icons.smartphone_rounded, context.tr('اعرض حسابك في دلّني أو تذكرة رحلتك عند الدفع', 'Show your Delni account or trip ticket when paying')),
      (Icons.receipt_long_rounded, context.tr('تحصل على الخصم مباشرة من فاتورتك', 'The discount comes off your bill')),
    ];
    String partnersLine() {
      if (partners == 0) return context.tr('لدى الشركاء المعتمدين في دلّني', "At Delni's approved partners");
      if (!context.isAr) return '$partners partner${partners == 1 ? '' : 's'} offer${partners == 1 ? 's' : ''} a Delni discount';
      if (partners == 1) return 'شريك واحد يقدّم خصماً لرواد دلّني';
      if (partners == 2) return 'شريكان يقدّمان خصماً لرواد دلّني';
      return '$partners ${partners <= 10 ? 'شركاء' : 'شريكاً'} يقدّمون خصماً لرواد دلّني';
    }

    return SafeArea(
      child: Center(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 24),
          child: Material(
            color: Colors.white,
            borderRadius: BorderRadius.circular(28),
            clipBehavior: Clip.antiAlias,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    SizedBox(
                      height: 190,
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          Image.asset(hotels ? 'assets/images/ai_hotel.jpg' : 'assets/images/ai_food.jpg', fit: BoxFit.cover),
                          const DecoratedBox(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                colors: [Color(0x330B1424), Color(0xE60B1424)],
                              ),
                            ),
                          ),
                          PositionedDirectional(
                            top: 10,
                            end: 10,
                            child: IconButton.filled(
                              tooltip: context.tr('إغلاق', 'Close'),
                              style: IconButton.styleFrom(backgroundColor: Colors.white, foregroundColor: AppColors.navy),
                              onPressed: () => Navigator.of(context).pop(),
                              icon: const Icon(Icons.close_rounded),
                            ),
                          ),
                          PositionedDirectional(
                            start: 18,
                            bottom: 16,
                            end: 18,
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: [
                                TweenAnimationBuilder<double>(
                                  tween: Tween(begin: 0.6, end: 1),
                                  duration: Duration(milliseconds: MediaQuery.of(context).disableAnimations ? 0 : 650),
                                  curve: Curves.easeOutBack,
                                  builder: (_, v, child) => Transform.scale(scale: v, child: child),
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                                    decoration: BoxDecoration(
                                      color: AppColors.brandOrange,
                                      borderRadius: BorderRadius.circular(20),
                                      boxShadow: [BoxShadow(color: AppColors.brandOrange.withValues(alpha: 0.5), blurRadius: 24, offset: const Offset(0, 10))],
                                    ),
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(best > 0 ? context.tr('خصم يصل إلى', 'Up to') : context.tr('خصومات', 'Discounts'),
                                            style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800)),
                                        best > 0
                                            ? Text('$best%',
                                                textDirection: TextDirection.ltr,
                                                style: const TextStyle(color: Colors.white, fontSize: 38, height: 1.05, fontWeight: FontWeight.w900))
                                            : const Icon(Icons.local_offer_rounded, color: Colors.white, size: 36),
                                      ],
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Text(partnersLine(),
                                      style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700, height: 1.4)),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.fromLTRB(20, 18, 20, 20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(color: const Color(0xFFFFF4EC), borderRadius: BorderRadius.circular(20)),
                            child: Text(context.tr('عرض خاص لرواد دلّني', 'A Delni member perk'),
                                style: const TextStyle(color: Color(0xFFB4541A), fontSize: 11.5, fontWeight: FontWeight.w800)),
                          ),
                          const SizedBox(height: 10),
                          Text(
                            hotels
                                ? context.tr('خصومات حصرية في الفنادق الشريكة', 'Exclusive discounts at partner hotels')
                                : context.tr('خصومات حصرية في المطاعم والمقاهي الشريكة', 'Exclusive discounts at partner restaurants'),
                            style: AppText.h2.copyWith(fontSize: 20),
                          ),
                          const SizedBox(height: 14),
                          for (final (icon, text) in steps)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: Row(children: [
                                Container(
                                  width: 36,
                                  height: 36,
                                  decoration: BoxDecoration(color: AppColors.primarySoft, borderRadius: BorderRadius.circular(12)),
                                  child: Icon(icon, size: 19, color: AppColors.primary),
                                ),
                                const SizedBox(width: 10),
                                Expanded(child: Text(text, style: AppText.label.copyWith(fontSize: 13, height: 1.4))),
                              ]),
                            ),
                          if (top.isNotEmpty) ...[
                            const SizedBox(height: 6),
                            Text(context.tr('أكبر الخصومات الآن', 'Top discounts now'), style: AppText.caption.copyWith(fontWeight: FontWeight.w800)),
                            const SizedBox(height: 8),
                            for (final p in top.take(3))
                              Padding(
                                padding: const EdgeInsets.only(bottom: 8),
                                child: Material(
                                  color: AppColors.background,
                                  borderRadius: BorderRadius.circular(16),
                                  child: InkWell(
                                    borderRadius: BorderRadius.circular(16),
                                    onTap: () {
                                      Navigator.of(context).pop();
                                      p.onOpen();
                                    },
                                    child: Padding(
                                      padding: const EdgeInsets.all(8),
                                      child: Row(children: [
                                        DelniImage(p.image, width: 46, height: 46, borderRadius: BorderRadius.circular(12),
                                            fallbackIcon: hotels ? Icons.hotel_rounded : Icons.restaurant_rounded),
                                        const SizedBox(width: 10),
                                        Expanded(
                                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                            Text(p.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.label.copyWith(fontSize: 13.5)),
                                            if (p.city.isNotEmpty) Text(p.city, style: AppText.caption.copyWith(fontSize: 11.5)),
                                          ]),
                                        ),
                                        Container(
                                          padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                                          decoration: BoxDecoration(color: AppColors.brandOrange, borderRadius: BorderRadius.circular(20)),
                                          child: Text(context.tr('خصم ${p.discount}%', '${p.discount}% off'),
                                              style: const TextStyle(color: Colors.white, fontSize: 11.5, fontWeight: FontWeight.w800)),
                                        ),
                                      ]),
                                    ),
                                  ),
                                ),
                              ),
                          ],
                          const SizedBox(height: 10),
                          SizedBox(
                            width: double.infinity,
                            height: 50,
                            child: FilledButton(
                              onPressed: () => Navigator.of(context).pop(),
                              child: Text(context.tr('تصفّح الأماكن', 'Browse places')),
                            ),
                          ),
                        ],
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
