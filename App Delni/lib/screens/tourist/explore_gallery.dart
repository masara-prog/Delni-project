import 'dart:async';
import 'package:flutter/material.dart';
import '../../api_service.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models_extra.dart';
import '../../widgets/common.dart';
import '../../widgets/contact.dart';
import '../../widgets/delni_image.dart';
import '../../widgets/states.dart';
import 'detail_widgets.dart';

/// «شواطئ ليبيا» or «الحرف اليدوية الليبية»: the entries the admin added, with search and a city / landmark filter.
class ExploreGalleryScreen extends StatefulWidget {
  const ExploreGalleryScreen({super.key, required this.crafts});
  final bool crafts;

  @override
  State<ExploreGalleryScreen> createState() => _ExploreGalleryScreenState();
}

class _ExploreGalleryScreenState extends State<ExploreGalleryScreen> {
  List<ExploreEntry>? _items;
  bool _failed = false;
  String _query = '';
  String _place = '';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _failed = false);
    final list = widget.crafts ? await ApiService.fetchHandicrafts() : await ApiService.fetchBeaches();
    if (!mounted) return;
    setState(() {
      _items = list;
      _failed = list == null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final title = widget.crafts ? context.tr('الحرف اليدوية الليبية', 'Libyan handicrafts') : context.tr('شواطئ وبحيرات ليبيا', 'Beaches & lakes of Libya');
    final all = _items ?? [];
    final places = {for (final e in all) if (e.place.isNotEmpty) e.place}.toList()..sort();
    final shown = all
        .where((e) => _place.isEmpty || e.place == _place)
        .where((e) => _query.isEmpty || e.name.contains(_query) || e.place.contains(_query) || e.description.contains(_query))
        .toList();
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: _failed
          ? ErrorState(onRetry: _load)
          : _items == null
              ? const Center(child: CircularProgressIndicator())
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.fromLTRB(Gap.page, Gap.md, Gap.page, Gap.xxl),
                    children: [
                      Text(
                        widget.crafts
                            ? context.tr('فخار ونسيج وفضة وجلود وسعف ونحاس من مدن ليبيا', 'Pottery, weaving, silver, leather, palm and copper from Libya\'s cities')
                            : context.tr('رمال ذهبية ومياه صافية على ساحل يمتد قرابة 2000 كم', 'Golden sand and clear water along ~2000 km of coast'),
                        style: AppText.bodyMuted,
                      ),
                      const SizedBox(height: Gap.md),
                      TextField(
                        onChanged: (v) => setState(() => _query = v.trim()),
                        decoration: InputDecoration(
                          prefixIcon: const Icon(Icons.search_rounded),
                          hintText: widget.crafts ? context.tr('ابحث عن حرفة...', 'Search a craft...') : context.tr('ابحث عن شاطئ أو مدينة...', 'Search a beach or city...'),
                        ),
                      ),
                      if (places.length > 1) ...[
                        const SizedBox(height: Gap.md),
                        SizedBox(
                          height: 38,
                          child: ListView(scrollDirection: Axis.horizontal, children: [
                            for (final p in ['', ...places])
                              Padding(
                                padding: const EdgeInsetsDirectional.only(end: 6),
                                child: ChoiceChip(
                                  label: Text(p.isEmpty ? context.tr('الكل', 'All') : p),
                                  selected: _place == p,
                                  onSelected: (_) => setState(() => _place = p),
                                  selectedColor: AppColors.primary,
                                  labelStyle: TextStyle(color: _place == p ? Colors.white : AppColors.navy, fontWeight: FontWeight.w700),
                                ),
                              ),
                          ]),
                        ),
                      ],
                      const SizedBox(height: Gap.lg),
                      if (shown.isEmpty)
                        EmptyState(
                          icon: widget.crafts ? Icons.handshake_outlined : Icons.beach_access_rounded,
                          title: all.isEmpty ? context.tr('لم تُضف بعد', 'Nothing added yet') : context.tr('لا نتائج', 'No results'),
                          message: all.isEmpty
                              ? context.tr('ستظهر هنا فور إضافتها من إدارة المنصة.', 'They will show here once the platform adds them.')
                              : context.tr('جرّب كلمة أخرى أو مدينة أخرى.', 'Try another word or city.'),
                          compact: true,
                        ),
                      for (var i = 0; i < shown.length; i++) ...[
                        _GalleryCard(entry: shown[i], index: i, crafts: widget.crafts),
                        const SizedBox(height: Gap.lg),
                      ],
                    ],
                  ),
                ),
    );
  }
}

/// A big photo card whose photos change by themselves (each card a little after the other).
class _GalleryCard extends StatefulWidget {
  const _GalleryCard({required this.entry, required this.index, required this.crafts});
  final ExploreEntry entry;
  final int index;
  final bool crafts;

  @override
  State<_GalleryCard> createState() => _GalleryCardState();
}

class _GalleryCardState extends State<_GalleryCard> {
  int _photo = 0;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    if (widget.entry.photos.length > 1) {
      Future.delayed(Duration(milliseconds: 600 * (widget.index % 5)), () {
        if (!mounted) return;
        _timer = Timer.periodic(const Duration(milliseconds: 3500), (_) {
          if (mounted) setState(() => _photo = (_photo + 1) % widget.entry.photos.length);
        });
      });
    }
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final e = widget.entry;
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(22),
      clipBehavior: Clip.antiAlias,
      elevation: 0,
      child: InkWell(
        onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ExploreEntryScreen(entry: e, crafts: widget.crafts))),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          AspectRatio(
            aspectRatio: 16 / 10,
            child: Stack(fit: StackFit.expand, children: [
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 700),
                child: e.photos.isEmpty
                    ? Container(
                        key: const ValueKey('none'),
                        color: AppColors.primarySoft,
                        child: Icon(widget.crafts ? Icons.handshake_outlined : Icons.beach_access_rounded, size: 48, color: AppColors.primary),
                      )
                    : DelniImage(e.photos[_photo], key: ValueKey(_photo)),
              ),
              const DecoratedBox(
                decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.bottomCenter, end: Alignment.center, colors: [Colors.black87, Colors.transparent])),
              ),
              if (e.photos.length > 1)
                PositionedDirectional(
                  top: 10,
                  start: 10,
                  end: 10,
                  child: Row(children: [
                    for (var i = 0; i < e.photos.length; i++)
                      Expanded(
                        child: GestureDetector(
                          onTap: () => setState(() => _photo = i),
                          child: Container(
                            height: 3.5,
                            margin: const EdgeInsets.symmetric(horizontal: 2),
                            decoration: BoxDecoration(color: i == _photo ? Colors.white : Colors.white38, borderRadius: BorderRadius.circular(4)),
                          ),
                        ),
                      ),
                  ]),
                ),
              PositionedDirectional(
                start: 14,
                end: 14,
                bottom: 12,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  if (e.tag.isNotEmpty)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(color: AppColors.brandOrange, borderRadius: BorderRadius.circular(20)),
                      child: Text(e.tag, style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800)),
                    ),
                  const SizedBox(height: 4),
                  Text(e.name, style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w900)),
                  if (e.place.isNotEmpty)
                    Row(children: [
                      const Icon(Icons.place_rounded, color: Colors.white70, size: 15),
                      const SizedBox(width: 3),
                      Text(e.place, style: const TextStyle(color: Colors.white70, fontSize: 12.5, fontWeight: FontWeight.w600)),
                    ]),
                ]),
              ),
            ]),
          ),
          if (e.description.isNotEmpty || e.chips.isNotEmpty)
            Padding(
              padding: const EdgeInsets.all(Gap.md),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                if (e.description.isNotEmpty) Text(e.description, maxLines: 2, overflow: TextOverflow.ellipsis, style: AppText.bodyMuted),
                if (e.chips.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Wrap(spacing: 6, runSpacing: 6, children: [
                    for (final c in e.chips.take(4))
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(color: AppColors.primarySoft, borderRadius: BorderRadius.circular(20)),
                        child: Text(c, style: const TextStyle(color: AppColors.primary, fontSize: 11.5, fontWeight: FontWeight.w700)),
                      ),
                  ]),
                ],
              ]),
            ),
        ]),
      ),
    );
  }
}

class ExploreEntryScreen extends StatelessWidget {
  const ExploreEntryScreen({super.key, required this.entry, required this.crafts});
  final ExploreEntry entry;
  final bool crafts;

  static const _tones = [
    (Color(0xFFF0F9FF), Color(0xFFBAE6FD), Color(0xFF0891B2), Color(0xFF155E75)),
    (Color(0xFFFFF7ED), Color(0xFFFFEDD5), Color(0xFFD96B27), Color(0xFF9A3412)),
    (Color(0xFFF0FDFA), Color(0xFFCCFBF1), Color(0xFF0D9488), Color(0xFF115E59)),
  ];

  IconData _factIcon(String label) {
    if (label.contains('الدخول') || label.contains('رسوم')) return Icons.confirmation_number_rounded;
    if (label.contains('نوع')) return Icons.category_rounded;
    if (label.contains('مدين') || label.contains('موقع') || label.contains('منطق')) return Icons.place_rounded;
    if (label.contains('وقت') || label.contains('ساع')) return Icons.schedule_rounded;
    if (label.contains('مادة') || label.contains('مواد')) return Icons.texture_rounded;
    return Icons.info_rounded;
  }

  @override
  Widget build(BuildContext context) {
    final e = entry;
    final color = crafts ? const Color(0xFF9A3412) : const Color(0xFF0891B2);
    final maps = e.mapsUrl.isNotEmpty ? e.mapsUrl : 'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent('${e.name} ${e.place}')}';
    // the city is already under the name, so its tile is left out
    final facts = e.facts.where((f) => f.$2.trim().isNotEmpty && f.$2.trim() != e.place.trim()).take(3).toList();
    return Scaffold(
      backgroundColor: Colors.white,
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
        slivers: [
          DetailHeader(photos: e.photos, title: e.name, fallbackIcon: crafts ? Icons.handshake_rounded : Icons.beach_access_rounded),
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(Gap.page, Gap.sm, Gap.page, Gap.xxl),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Wrap(spacing: 8, runSpacing: 8, children: [
                  StatusBadge(
                    label: e.tag.isNotEmpty ? e.tag : (crafts ? context.tr('حرفة تقليدية', 'Traditional craft') : context.tr('شاطئ', 'Beach')),
                    tone: crafts ? Tone.orange : Tone.primary,
                    icon: crafts ? Icons.handshake_rounded : Icons.waves_rounded,
                  ),
                ]),
                const SizedBox(height: 10),
                Text(e.name, style: AppText.display.copyWith(fontSize: 24)),
                if (e.place.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  MetaItem(icon: Icons.place_rounded, text: e.place, color: color),
                ],
                if (facts.isNotEmpty) ...[
                  const SizedBox(height: Gap.lg),
                  IntrinsicHeight(
                    child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      for (var i = 0; i < facts.length; i++) ...[
                        if (i > 0) const SizedBox(width: 8),
                        Expanded(child: _fact(facts[i], i)),
                      ],
                    ]),
                  ),
                ],
                if (e.description.isNotEmpty) ...[
                  DetailSection(title: crafts ? context.tr('عن الحرفة', 'About the craft') : context.tr('عن المكان', 'About the place')),
                  ExpandableText(e.description),
                ],
                if (e.chips.isNotEmpty) ...[
                  DetailSection(title: crafts ? context.tr('تعلّم الصنعة', 'Learn the craft') : context.tr('المميزات', 'Features')),
                  Wrap(spacing: 8, runSpacing: 8, children: [
                    for (final c in e.chips)
                      Container(
                        padding: const EdgeInsets.fromLTRB(8, 7, 12, 7),
                        decoration: BoxDecoration(
                          color: color.withValues(alpha: 0.06),
                          borderRadius: BorderRadius.circular(22),
                          border: Border.all(color: color.withValues(alpha: 0.18)),
                        ),
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          Icon(crafts ? Icons.school_rounded : Icons.check_circle_rounded, size: 15, color: color),
                          const SizedBox(width: 6),
                          Text(c, style: AppText.label.copyWith(fontSize: 12.5)),
                        ]),
                      ),
                  ]),
                ],
              ]),
            ),
          ),
        ],
      ),
      bottomNavigationBar: Container(
        padding: EdgeInsets.fromLTRB(Gap.page, 12, Gap.page, 12 + MediaQuery.paddingOf(context).bottom),
        decoration: const BoxDecoration(color: Colors.white, boxShadow: AppShadows.navBar),
        child: AppButton(label: context.tr('الاتجاهات على الخريطة', 'Directions'), icon: Icons.directions_rounded, onPressed: () => openLink(context, maps)),
      ),
    );
  }

  Widget _fact((String, String) f, int i) {
    final (bg, border, iconBg, text) = _tones[i % _tones.length];
    return Container(
      padding: const EdgeInsets.fromLTRB(8, 10, 8, 10),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(16), border: Border.all(color: border)),
      child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
        Container(
          width: 34,
          height: 34,
          decoration: BoxDecoration(color: iconBg, borderRadius: BorderRadius.circular(11)),
          child: Icon(_factIcon(f.$1), size: 18, color: Colors.white),
        ),
        const SizedBox(height: 6),
        Text(f.$1, maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: AppText.caption.copyWith(fontSize: 10.5, fontWeight: FontWeight.w700)),
        Text(f.$2, maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: TextStyle(fontSize: 12, height: 1.3, fontWeight: FontWeight.w900, color: text)),
      ]),
    );
  }
}
