import 'package:flutter/material.dart';
import '../../core/i18n.dart';
import '../../core/my_location.dart';
import '../../core/nearby.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/contact.dart';
import '../../widgets/motion.dart';

/// A Google Maps address for a branch: its own link, or a search by the restaurant's name and the branch's city.
String branchMapsHref(String restaurantName, RestaurantBranch b) {
  if (RegExp(r'^https?://', caseSensitive: false).hasMatch(b.mapsUrl)) return b.mapsUrl;
  final q = b.mapsUrl.isNotEmpty ? b.mapsUrl : '$restaurantName ${b.address} ${b.city}';
  return 'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent(q.trim())}';
}

/// The restaurant's branches, kept short: one line for the nearest branch (distance, directions, call) and the other
/// branches folded behind a button, shown as small cards side by side. Same idea as the platform's details window.
class RestaurantBranchesSection extends StatefulWidget {
  final Restaurant restaurant;
  const RestaurantBranchesSection({super.key, required this.restaurant});

  @override
  State<RestaurantBranchesSection> createState() => _RestaurantBranchesSectionState();
}

class _RestaurantBranchesSectionState extends State<RestaurantBranchesSection> {
  final MyLocation _me = MyLocation.instance;
  bool _open = false;

  @override
  void initState() {
    super.initState();
    _me.addListener(_onLocation);
    if (_me.state == LocState.idle) WidgetsBinding.instance.addPostFrameCallback((_) => _me.locate());
  }

  @override
  void dispose() {
    _me.removeListener(_onLocation);
    super.dispose();
  }

  void _onLocation() {
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final r = widget.restaurant;
    final all = r.allBranches;
    if (all.length < 2) return const SizedBox.shrink();
    final origin = _me.state == LocState.ready ? _me.at : null;

    final rows = [
      for (final b in all)
        () {
          final p = origin == null ? null : placePosition(b.mapsUrl, b.city);
          return (branch: b, km: p == null ? null : distanceKm(origin!, p.at), approx: (p?.approx ?? false) || _me.approx);
        }(),
    ];
    if (origin != null) rows.sort((a, b) => (a.km ?? double.infinity).compareTo(b.km ?? double.infinity));
    final first = rows.first;
    final rest = rows.skip(1).toList();

    String? dist(double? km, bool approx) {
      if (km == null) return null;
      if (approx && km < 3) return context.tr('في مدينتك', 'In your city');
      return formatDistance(km, approx, context.isAr);
    }

    String label(RestaurantBranch b) => b.main ? context.tr('الفرع الرئيسي', 'Main branch') : b.name;
    String place(RestaurantBranch b) => [b.city, b.address].where((x) => x.trim().isNotEmpty).join(' · ');

    final status = switch (_me.state) {
      LocState.locating => context.tr('نحدد موقعك…', 'Finding you…'),
      LocState.ready => _me.approx ? context.tr('الأقرب إلى ${_me.city}', 'Nearest to ${_me.city}') : context.tr('الأقرب إليك', 'Nearest to you'),
      _ => context.tr('الفرع الرئيسي', 'Main branch'),
    };
    final firstDist = dist(first.km, first.approx);
    final cities = rest.map((x) => x.branch.city.isNotEmpty ? x.branch.city : x.branch.name).toSet().join('، ');
    final restLabel = rest.length == 1
        ? context.tr('فرع آخر', '1 more branch')
        : rest.length == 2
            ? context.tr('فرعان آخران', '2 more branches')
            : context.tr('${rest.length} فروع أخرى', '${rest.length} more branches');

    return Container(
      margin: const EdgeInsets.only(bottom: Gap.md),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          // The nearest branch, one line
          Padding(
            padding: const EdgeInsets.all(10),
            child: Row(
              children: [
                Stack(
                  clipBehavior: Clip.none,
                  children: [
                    Container(
                      width: 38,
                      height: 38,
                      decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(12)),
                      child: const Icon(Icons.near_me_rounded, color: Colors.white, size: 19),
                    ),
                    if (origin != null)
                      PositionedDirectional(
                        top: -2,
                        end: -2,
                        child: Container(
                          width: 11,
                          height: 11,
                          decoration: BoxDecoration(color: AppColors.gold, shape: BoxShape.circle, border: Border.all(color: Colors.white, width: 2)),
                        ),
                      ),
                  ],
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text.rich(
                        TextSpan(children: [
                          TextSpan(text: status),
                          if (firstDist != null) TextSpan(text: ' · $firstDist', style: const TextStyle(color: AppColors.mutedText, fontWeight: FontWeight.w600)),
                        ]),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: AppColors.primary),
                      ),
                      Text(label(first.branch), maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.label.copyWith(fontSize: 13.5, fontWeight: FontWeight.w900)),
                      if (place(first.branch).isNotEmpty)
                        Text(place(first.branch), maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption.copyWith(fontSize: 11)),
                    ],
                  ),
                ),
                _PressTap(
                  onTap: () => openLink(context, branchMapsHref(r.name, first.branch)),
                  child: Container(
                    height: 38,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(12)),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(Icons.directions_rounded, color: Colors.white, size: 17),
                      const SizedBox(width: 4),
                      Text(context.tr('الاتجاهات', 'Directions'), style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w800)),
                    ]),
                  ),
                ),
                if (first.branch.phone.isNotEmpty) ...[
                  const SizedBox(width: 6),
                  _PressTap(
                    onTap: () => callPhone(context, first.branch.phone),
                    child: Container(
                      width: 38,
                      height: 38,
                      decoration: BoxDecoration(color: const Color(0xFFF1F5F9), borderRadius: BorderRadius.circular(12)),
                      child: const Icon(Icons.call_rounded, size: 18, color: AppColors.navy),
                    ),
                  ),
                ],
              ],
            ),
          ),

          // The other branches, folded
          if (rest.isNotEmpty) ...[
            const Divider(height: 1, color: Color(0xFFF1F5F9)),
            InkWell(
              onTap: () => setState(() => _open = !_open),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                child: Row(children: [
                  const Icon(Icons.storefront_rounded, size: 16, color: AppColors.primary),
                  const SizedBox(width: 6),
                  Text(_open ? context.tr('إخفاء الفروع', 'Hide branches') : restLabel,
                      style: AppText.label.copyWith(fontSize: 12, fontWeight: FontWeight.w800)),
                  if (!_open && cities.isNotEmpty)
                    Expanded(
                      child: Text(' · $cities', maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption.copyWith(fontSize: 11.5)),
                    )
                  else
                    const Spacer(),
                  AnimatedRotation(
                    turns: _open ? 0.5 : 0,
                    duration: const Duration(milliseconds: 250),
                    child: const Icon(Icons.keyboard_arrow_down_rounded, size: 20, color: AppColors.mutedText),
                  ),
                ]),
              ),
            ),
            AnimatedSize(
              duration: const Duration(milliseconds: 280),
              curve: Curves.easeOutCubic,
              alignment: Alignment.topCenter,
              child: !_open
                  ? const SizedBox(width: double.infinity)
                  : SizedBox(
                      height: 122,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.fromLTRB(10, 0, 10, 10),
                        itemCount: rest.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 8),
                        itemBuilder: (_, i) {
                          final x = rest[i];
                          final d = dist(x.km, x.approx);
                          return Reveal(
                            index: i,
                            child: Container(
                              width: 196,
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                color: const Color(0xFFF8FAFC),
                                borderRadius: BorderRadius.circular(14),
                                border: Border.all(color: const Color(0xFFE2E8F0)),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(children: [
                                    const Icon(Icons.place_outlined, size: 15, color: AppColors.mutedText),
                                    const SizedBox(width: 4),
                                    Expanded(
                                      child: Text(label(x.branch), maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.label.copyWith(fontSize: 12.5, fontWeight: FontWeight.w900)),
                                    ),
                                    if (d != null) Text(d, style: const TextStyle(fontSize: 10.5, fontWeight: FontWeight.w800, color: AppColors.primary)),
                                  ]),
                                  Padding(
                                    padding: const EdgeInsetsDirectional.only(start: 19),
                                    child: Text(place(x.branch).isEmpty ? '—' : place(x.branch),
                                        maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption.copyWith(fontSize: 10.5)),
                                  ),
                                  // The branch's own hours, or the restaurant's when it has none
                                  if (x.branch.hours.trim().isNotEmpty)
                                    Padding(
                                      padding: const EdgeInsetsDirectional.only(start: 2, top: 2),
                                      child: Row(children: [
                                        const Icon(Icons.schedule_rounded, size: 13, color: AppColors.mutedText),
                                        const SizedBox(width: 4),
                                        Expanded(
                                          child: Text(x.branch.hours, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption.copyWith(fontSize: 10.5)),
                                        ),
                                      ]),
                                    ),
                                  const Spacer(),
                                  Row(children: [
                                    Expanded(
                                      child: _PressTap(
                                        onTap: () => openLink(context, branchMapsHref(r.name, x.branch)),
                                        child: Container(
                                          height: 30,
                                          alignment: Alignment.center,
                                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(9), border: Border.all(color: const Color(0xFFE2E8F0))),
                                          child: Row(mainAxisSize: MainAxisSize.min, children: [
                                            const Icon(Icons.directions_rounded, size: 14, color: AppColors.navy),
                                            const SizedBox(width: 4),
                                            Text(context.tr('الاتجاهات', 'Directions'), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: AppColors.navy)),
                                          ]),
                                        ),
                                      ),
                                    ),
                                    if (x.branch.phone.isNotEmpty) ...[
                                      const SizedBox(width: 6),
                                      _PressTap(
                                        onTap: () => callPhone(context, x.branch.phone),
                                        child: Container(
                                          width: 30,
                                          height: 30,
                                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(9), border: Border.all(color: const Color(0xFFE2E8F0))),
                                          child: const Icon(Icons.call_rounded, size: 14, color: AppColors.navy),
                                        ),
                                      ),
                                    ],
                                  ]),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
            ),
          ],
        ],
      ),
    );
  }
}

/// A small button that shrinks under the finger and runs [onTap].
class _PressTap extends StatelessWidget {
  final VoidCallback onTap;
  final Widget child;
  const _PressTap({required this.onTap, required this.child});

  @override
  Widget build(BuildContext context) =>
      Pressable(scale: 0.94, child: GestureDetector(behavior: HitTestBehavior.opaque, onTap: onTap, child: child));
}
