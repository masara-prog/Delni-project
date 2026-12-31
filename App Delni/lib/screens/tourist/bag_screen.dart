import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/app_state.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models_extra.dart';
import '../../widgets/common.dart';
import '../../widgets/delni_image.dart';
import '../../widgets/states.dart';
import '../auth/auth_widgets.dart';
import '../auth/login_screen.dart';
import 'extras.dart';
import 'favorites_screen.dart';
import 'tourist_shell.dart';
import 'trip_details_screen.dart';

const _green = Color(0xFF059669);

/// How long until the trip leaves, as on the platform.
String bagCountdown(BagTrip t, DateTime now, String Function(String ar, String en) tr) {
  if (t.past) return tr('انتهت الرحلة', 'Trip finished');
  final date = DateTime.tryParse(t.date);
  if (date == null) return tr('لم تحجزها بعد', 'Not booked yet');
  final days = DateTime.utc(date.year, date.month, date.day).difference(DateTime.utc(now.year, now.month, now.day)).inDays;
  if (days < 0) return tr('الرحلة جارية الآن', 'Under way');
  if (days == 0) return tr('رحلتك اليوم', 'Your trip is today');
  if (days == 1) return tr('رحلتك غداً', 'Your trip is tomorrow');
  if (days == 2) return tr('بقي يومان', '2 days left');
  return tr(days <= 10 ? 'بقيت $days أيام' : 'بقي $days يوماً', '$days days left');
}

/// «حقيبتي»: what the tourist put aside from «ماذا تأخذ معك؟», as cards side by side like the favourites and grouped by
/// trip; every card has a button to confirm it before leaving, so nothing is forgotten.
class BagScreen extends StatefulWidget {
  const BagScreen({super.key});

  @override
  State<BagScreen> createState() => _BagScreenState();
}

class _BagScreenState extends State<BagScreen> {
  String _filter = 'all'; // all | todo | done
  String _query = '';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final state = AppScope.read(context);
      if (state.session?.isTourist == true) state.bag.load();
      if (!state.catalog.loaded && !state.catalog.loading) state.catalog.load();
    });
  }

  Future<bool> _save(BagTrip t, BagItem i, {bool? inBag, bool? packed}) async {
    HapticFeedback.lightImpact();
    final error = await AppScope.read(context).bag.save(t.type, t.tripId, i.id, inBag: inBag, packed: packed);
    if (error != null && mounted) showAppSnack(context, error, tone: Tone.danger);
    return error == null;
  }

  Future<void> _remove(BagTrip t, BagItem i) async {
    if (!await _save(t, i, inBag: false) || !mounted) return;
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(
        backgroundColor: AppColors.navy,
        duration: const Duration(seconds: 5),
        content: Text(context.tr('أُخرج «${i.title}» من حقيبتك', '«${i.title}» was taken out of your bag')),
        action: SnackBarAction(
          label: context.tr('تراجع', 'Undo'),
          textColor: AppColors.desertSand,
          onPressed: () {
            if (mounted) _save(t, i, inBag: true, packed: i.packed);
          },
        ),
      ));
  }

  Future<void> _openTrip(BagTrip t) async {
    final catalog = AppScope.read(context).catalog;
    if (!catalog.loaded) await catalog.load();
    if (!mounted) return;
    final trip = catalog.trips?.where((x) => x.id == t.tripId && x.type == t.type).firstOrNull;
    if (trip == null) {
      showAppSnack(context, context.tr('هذه الرحلة لم تعد متاحة في الدليل', 'This trip is no longer in the guide'), tone: Tone.warning);
      return;
    }
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => TripDetailsScreen(trip: trip)));
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        centerTitle: false,
        title: Row(mainAxisSize: MainAxisSize.min, children: [
          const Icon(Icons.backpack_rounded, color: AppColors.primary, size: 24),
          const SizedBox(width: 8),
          Text(context.tr('حقيبتي', 'My bag'), style: AppText.h1),
        ]),
      ),
      body: state.session?.isTourist != true
          ? EmptyState(
              icon: Icons.backpack_outlined,
              title: context.tr('جهّز حقيبتك', 'Get your bag ready'),
              message: context.tr('سجّل دخولك كسائح لتجمع ما ستأخذه في كل رحلة وتؤكده قبل أن تخرج.',
                  'Sign in as a tourist to collect what you will take on each trip and check it before you leave.'),
              actionLabel: context.tr('تسجيل الدخول', 'Sign in'),
              onAction: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen(role: AuthRole.tourist))),
            )
          : ListenableBuilder(listenable: state.bag, builder: (context, _) => _body(context, state.bag)),
    );
  }

  Widget _body(BuildContext context, BagStore bag) {
    final trips = bag.trips;
    if (trips == null) {
      if (bag.failed && !bag.loading) return ErrorState(onRetry: bag.load);
      return const SkeletonList();
    }
    return RefreshIndicator(
      color: AppColors.primary,
      onRefresh: bag.load,
      child: trips.isEmpty
          ? CustomScrollView(physics: const AlwaysScrollableScrollPhysics(), slivers: [
              SliverFillRemaining(
                hasScrollBody: false,
                child: EmptyState(
                  icon: Icons.backpack_outlined,
                  title: context.tr('حقيبتك فارغة', 'Your bag is empty'),
                  message: context.tr('افتح أي رحلة واضغط «ماذا تأخذ معك؟»، ثم ضع ما يناسبك في حقيبتك.',
                      'Open any trip, tap «What to take?» and put what suits you in your bag.'),
                  actionLabel: context.tr('تصفّح الرحلات', 'Browse trips'),
                  onAction: () {
                    Navigator.of(context).popUntil((r) => r.isFirst);
                    openExplore(context, 0);
                  },
                ),
              ),
            ])
          : _cards(context, bag, trips),
    );
  }

  Widget _cards(BuildContext context, BagStore bag, List<BagTrip> trips) {
    final all = [for (final t in trips) ...t.items];
    final done = all.where((i) => i.packed).length;
    final q = _query.trim().toLowerCase();
    int order(BagItem i) => takePhases.indexWhere((p) => p.$6.contains(i.category));
    final groups = [
      for (final t in trips)
        (
          t,
          t.items
              .where((i) => _filter == 'all' || (_filter == 'done') == i.packed)
              .where((i) => q.isEmpty || '${i.title} ${i.place} ${t.title}'.toLowerCase().contains(q))
              .toList()
            ..sort((a, b) => order(a).compareTo(order(b))),
        ),
    ].where((g) => g.$2.isNotEmpty).toList();
    final filters = [
      ('all', context.tr('الكل', 'All'), Icons.backpack_rounded, all.length),
      ('todo', context.tr('لم تؤكدها بعد', 'Not checked'), Icons.checklist_rounded, all.length - done),
      ('done', context.tr('مؤكدة', 'Checked'), Icons.check_circle_rounded, done),
    ];
    return CustomScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverToBoxAdapter(child: _summary(context, bag.remaining)),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(Gap.page, Gap.md, Gap.page, 0),
            child: TextField(
              onChanged: (v) => setState(() => _query = v),
              textInputAction: TextInputAction.search,
              decoration: InputDecoration(
                hintText: context.tr('ابحث في حقيبتك...', 'Search your bag...'),
                prefixIcon: const Icon(Icons.search_rounded),
                filled: true,
                fillColor: Colors.white,
                contentPadding: const EdgeInsets.symmetric(vertical: 12),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(30), borderSide: const BorderSide(color: AppColors.border)),
                enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(30), borderSide: const BorderSide(color: AppColors.border)),
              ),
            ),
          ),
        ),
        SliverToBoxAdapter(
          child: SizedBox(
            height: 58,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.fromLTRB(Gap.page, 12, Gap.page, 6),
              children: [
                for (final f in filters)
                  CountFilterChip(icon: f.$3, label: f.$2, count: f.$4, selected: _filter == f.$1, onTap: () => setState(() => _filter = f.$1)),
              ],
            ),
          ),
        ),
        if (groups.isEmpty)
          SliverToBoxAdapter(
            child: EmptyState(
              compact: true,
              icon: q.isNotEmpty ? Icons.search_off_rounded : Icons.check_circle_outline_rounded,
              title: q.isNotEmpty
                  ? context.tr('لا نتائج', 'No results')
                  : _filter == 'todo'
                      ? context.tr('أكّدت كل ما في حقيبتك', 'Everything is checked')
                      : context.tr('لم تؤكد شيئاً بعد', 'Nothing checked yet'),
              message: q.isNotEmpty ? context.tr('لا يوجد في حقيبتك ما يطابق البحث.', 'Nothing in your bag matches this search.') : '',
            ),
          ),
        for (final (t, items) in groups) ...[
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(Gap.page, 8, Gap.page, 12),
              child: BagTripHeader(trip: t, onOpen: () => _openTrip(t)),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
            sliver: SliverGrid(
              gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(maxCrossAxisExtent: 260, mainAxisSpacing: 14, crossAxisSpacing: 12, mainAxisExtent: 250),
              delegate: SliverChildBuilderDelegate(
                childCount: items.length,
                (context, n) => AppearIn(
                  key: ValueKey('${t.type}:${t.tripId}:${items[n].id}'),
                  index: n,
                  child: BagItemCard(item: items[n], onCheck: () => _save(t, items[n], packed: !items[n].packed), onRemove: () => _remove(t, items[n])),
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _summary(BuildContext context, int remaining) {
    return Container(
      margin: const EdgeInsets.fromLTRB(Gap.page, Gap.sm, Gap.page, 0),
      padding: const EdgeInsets.all(Gap.lg),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        gradient: const LinearGradient(colors: [Color(0xFF0B4F57), Color(0xFF0F766E)], begin: AlignmentDirectional.topStart, end: AlignmentDirectional.bottomEnd),
      ),
      child: Row(children: [
        Container(
          width: 52,
          height: 52,
          decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withValues(alpha: 0.18)),
          child: Icon(remaining == 0 ? Icons.check_rounded : Icons.backpack_rounded, color: Colors.white, size: 28),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(
              remaining == 0 ? context.tr('كل شيء مؤكد', 'Everything is checked') : context.tr('المتبقي للتأكيد: $remaining', 'Left to check: $remaining'),
              style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 2),
            Text(
              context.tr('راجع حقيبتك قبل أن تخرج حتى لا تنسى شيئاً', 'Check your bag before you leave so nothing is forgotten'),
              style: TextStyle(color: Colors.white.withValues(alpha: 0.9), fontSize: 12.5, fontWeight: FontWeight.w600),
            ),
          ]),
        ),
      ]),
    );
  }
}

/// The trip a group of cards belongs to: when it leaves and how much of the bag is confirmed.
class BagTripHeader extends StatelessWidget {
  final BagTrip trip;
  final VoidCallback onOpen;
  const BagTripHeader({super.key, required this.trip, required this.onOpen});

  @override
  Widget build(BuildContext context) {
    final t = trip;
    return InkWell(
      onTap: onOpen,
      borderRadius: BorderRadius.circular(14),
      child: Row(children: [
        SizedBox(width: 52, height: 52, child: DelniImage(t.photo, borderRadius: BorderRadius.circular(14), fallbackIcon: Icons.route_rounded)),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(t.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: AppText.h3.copyWith(fontSize: 14.5, height: 1.35)),
            const SizedBox(height: 2),
            Text.rich(TextSpan(children: [
              TextSpan(text: bagCountdown(t, DateTime.now(), context.tr), style: const TextStyle(color: AppColors.brandOrange, fontWeight: FontWeight.w800)),
              if (t.city.isNotEmpty) TextSpan(text: '  ·  ${t.city}'),
            ]), maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption),
            const SizedBox(height: 6),
            ClipRRect(
              borderRadius: BorderRadius.circular(8),
              child: TweenAnimationBuilder<double>(
                tween: Tween(end: t.items.isEmpty ? 0 : t.packed / t.items.length),
                duration: const Duration(milliseconds: 450),
                builder: (_, v, __) => LinearProgressIndicator(value: v, minHeight: 5, backgroundColor: AppColors.muted, color: t.ready ? _green : AppColors.primary),
              ),
            ),
          ]),
        ),
        const SizedBox(width: 12),
        Text('${t.packed} / ${t.items.length}', textDirection: TextDirection.ltr, style: TextStyle(fontWeight: FontWeight.w900, color: t.ready ? _green : AppColors.navy)),
      ]),
    );
  }
}

/// One thing in the bag, a card like the favourites' with a check button.
class BagItemCard extends StatelessWidget {
  final BagItem item;
  final VoidCallback onCheck;
  final VoidCallback onRemove;
  const BagItemCard({super.key, required this.item, required this.onCheck, required this.onRemove});

  @override
  Widget build(BuildContext context) {
    final i = item;
    final cat = takeCategories[i.category] ?? takeCategories['تجربة']!;
    final phase = takePhases.firstWhere((p) => p.$6.contains(i.category), orElse: () => takePhases[1]);
    final (todo, done) = switch (takePhases.indexOf(phase)) {
      0 => (context.tr('أكّد أنه معك', 'Confirm'), context.tr('معك', 'With you')),
      1 => (context.tr('أكّد بعد تجربته', 'Confirm once done'), context.tr('تم', 'Done')),
      _ => (context.tr('أكّد بعد شرائه', 'Confirm once bought'), context.tr('معك', 'With you')),
    };
    return Material(
      color: Colors.white,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.lg),
        side: BorderSide(color: i.packed ? const Color(0xFF6EE7B7) : AppColors.border),
      ),
      child: InkWell(
        onTap: onCheck,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          SizedBox(
            height: 118,
            child: Stack(fit: StackFit.expand, children: [
              i.photo.isNotEmpty
                  ? DelniImage(i.photo, fallbackIcon: cat.$3)
                  : ColoredBox(color: cat.$4.withValues(alpha: 0.09), child: Icon(cat.$3, color: cat.$4, size: 46)),
              PositionedDirectional(
                top: 8,
                start: 8,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                  decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.95), borderRadius: BorderRadius.circular(30)),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    Icon(cat.$3, size: 13, color: cat.$4),
                    const SizedBox(width: 4),
                    Text(context.tr(phase.$1, phase.$2), style: TextStyle(color: cat.$4, fontSize: 10.5, fontWeight: FontWeight.w800)),
                  ]),
                ),
              ),
              PositionedDirectional(
                top: 6,
                end: 6,
                child: Semantics(
                  button: true,
                  label: context.tr('إخراج من الحقيبة', 'Take out of the bag'),
                  child: GestureDetector(
                    onTap: onRemove,
                    child: Container(
                      width: 32,
                      height: 32,
                      decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withValues(alpha: 0.95)),
                      child: const Icon(Icons.close_rounded, color: AppColors.mutedText, size: 18),
                    ),
                  ),
                ),
              ),
            ]),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.all(10),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Text(i.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: AppText.h3.copyWith(fontSize: 13.5, height: 1.35)),
                const SizedBox(height: 2),
                Text(i.place.isEmpty ? context.tr(cat.$1, cat.$2) : i.place, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption),
                const Spacer(),
                Semantics(
                  checked: i.packed,
                  label: i.title,
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    height: 36,
                    padding: const EdgeInsets.symmetric(horizontal: 6),
                    decoration: BoxDecoration(color: i.packed ? const Color(0xFFECFDF5) : AppColors.primarySoft, borderRadius: BorderRadius.circular(12)),
                    child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                      Icon(i.packed ? Icons.check_box_rounded : Icons.check_box_outline_blank_rounded, size: 20, color: i.packed ? _green : AppColors.primary),
                      const SizedBox(width: 6),
                      Flexible(
                        child: Text(i.packed ? done : todo,
                            maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: i.packed ? _green : AppColors.primary)),
                      ),
                    ]),
                  ),
                ),
              ]),
            ),
          ),
        ]),
      ),
    );
  }
}
