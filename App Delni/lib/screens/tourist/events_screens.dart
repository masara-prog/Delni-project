import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../api_service.dart';
import '../../core/app_state.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/common.dart';
import '../../widgets/contact.dart';
import '../../widgets/delni_image.dart';
import '../../widgets/motion.dart';
import '../../widgets/slideshow.dart';
import 'trip_details_screen.dart';
import '../shared/login_prompt.dart';
import 'detail_widgets.dart';
import 'extras.dart';
import '../../widgets/discount_tag.dart';

/* Promotions and events approved by the admin, and their tickets (paid in cash at the entrance). */

/// Bumped after a ticket is booked or cancelled (and on pull-to-refresh in «حجوزاتي») so the tickets list reloads.
final eventTicketsRevision = ValueNotifier<int>(0);

const _monthsAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const _monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const _weekDaysAr = ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'];

/// Today in Libya (UTC+2 all year).
DateTime _libyaToday() {
  final n = DateTime.now().toUtc().add(const Duration(hours: 2));
  return DateTime(n.year, n.month, n.day);
}

String _iso(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
DateTime? _parse(String iso) => DateTime.tryParse(iso);

String eventDay(String iso, bool ar) {
  final d = _parse(iso);
  if (d == null) return iso;
  final year = d.year == _libyaToday().year ? '' : ' ${d.year}';
  return ar ? '${d.day} ${_monthsAr[d.month - 1]}$year' : '${_monthsEn[d.month - 1]} ${d.day}$year';
}

String eventDates(DelniEvent e, bool ar) {
  if (e.startDate == e.endDate) return eventDay(e.startDate, ar);
  return ar ? 'من ${eventDay(e.startDate, true)} إلى ${eventDay(e.endDate, true)}' : '${eventDay(e.startDate, false)} – ${eventDay(e.endDate, false)}';
}

String _time(String hhmm, bool ar) {
  final p = hhmm.split(':');
  final h = int.tryParse(p.first) ?? 0, m = p.length > 1 ? int.tryParse(p[1]) ?? 0 : 0;
  final h12 = h % 12 == 0 ? 12 : h % 12;
  return '$h12${m == 0 ? '' : ':${m.toString().padLeft(2, '0')}'} ${h < 12 ? (ar ? 'ص' : 'am') : (ar ? 'م' : 'pm')}';
}

String eventTime(String open, String close, bool ar) =>
    open.isEmpty ? '' : (close.isEmpty ? _time(open, ar) : '${_time(open, ar)} – ${_time(close, ar)}');

String _money(double v) => '${v == v.roundToDouble() ? v.toInt() : v.toStringAsFixed(2)} د.ل';

IconData eventTypeIcon(String type) => switch (type) {
      'معرض' => Icons.museum_outlined,
      'مهرجان' => Icons.celebration_rounded,
      'حفل' => Icons.music_note_rounded,
      'عرض أزياء' => Icons.checkroom_rounded,
      'متحف' => Icons.account_balance_rounded,
      'حديقة' => Icons.park_rounded,
      'فعالية ثقافية' => Icons.theater_comedy_rounded,
      'فعالية رياضية' => Icons.sports_soccer_rounded,
      _ => Icons.auto_awesome_rounded,
    };

/* ---------------------------------------------------------------------------
   Home: «عروض وفعاليات»
   --------------------------------------------------------------------------- */

/// The home row of approved events: one card at a time, moving on its own until the user touches it.
/// The close button hides it for this session.
class EventsCarousel extends StatefulWidget {
  const EventsCarousel({super.key});
  static bool hiddenThisSession = false;

  @override
  State<EventsCarousel> createState() => _EventsCarouselState();
}

class _EventsCarouselState extends State<EventsCarousel> {
  final _page = PageController(viewportFraction: 0.86);
  Timer? _timer;
  bool _userTouched = false;
  int _index = 0;

  @override
  void dispose() {
    _timer?.cancel();
    _page.dispose();
    super.dispose();
  }

  void _start(int count) {
    if (_timer != null || _userTouched || count < 2 || MediaQuery.of(context).disableAnimations) return;
    _timer = Timer.periodic(const Duration(milliseconds: 4800), (_) {
      if (!mounted || !_page.hasClients) return;
      final next = (_index + 1) % count;
      _page.animateToPage(next, duration: const Duration(milliseconds: 520), curve: Curves.easeOutCubic);
    });
  }

  @override
  Widget build(BuildContext context) {
    if (EventsCarousel.hiddenThisSession) return const SizedBox.shrink();
    final catalog = AppScope.of(context).catalog;
    return ListenableBuilder(
      listenable: catalog,
      builder: (context, _) {
        final events = (catalog.events ?? []).where((e) => e.showOnHome).toList();
        final offers = (catalog.trips ?? []).where((t) => t.offerAppliesNow).toList()
          ..sort((a, b) => b.activeOffer!.discount.compareTo(a.activeOffer!.discount));
        // Events and trip offers take turns, so both kinds show near the start
        final promos = <Widget Function(BuildContext)>[];
        for (var k = 0; k < events.length || k < offers.length; k++) {
          if (k < events.length) {
            final e = events[k];
            promos.add((ctx) => EventCard(
                  event: e,
                  onTap: () => Navigator.of(ctx).push(MaterialPageRoute(builder: (_) => EventDetailsScreen(event: e))),
                ));
          }
          if (k < offers.length) {
            final t = offers[k];
            promos.add((ctx) => TripOfferCard(
                  trip: t,
                  onTap: () => Navigator.of(ctx).push(MaterialPageRoute(builder: (_) => TripDetailsScreen(trip: t))),
                ));
          }
        }
        if (promos.isEmpty) return const SizedBox.shrink();
        WidgetsBinding.instance.addPostFrameCallback((_) => mounted ? _start(promos.length) : null);
        return Padding(
          padding: const EdgeInsets.only(top: Gap.xl),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: Gap.page),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                            decoration: BoxDecoration(color: const Color(0xFFFFF4EC), borderRadius: BorderRadius.circular(20)),
                            child: Row(mainAxisSize: MainAxisSize.min, children: [
                              const Icon(Icons.campaign_rounded, size: 14, color: Color(0xFFB4541A)),
                              const SizedBox(width: 4),
                              Text(context.tr('عروض وفعاليات', 'Offers & events'),
                                  style: const TextStyle(color: Color(0xFFB4541A), fontSize: 11.5, fontWeight: FontWeight.w800)),
                            ]),
                          ),
                          const SizedBox(height: 6),
                          Text(context.tr('ماذا يحدث في ليبيا؟', "What's on in Libya"), style: AppText.h2),
                        ],
                      ),
                    ),
                    IconButton(
                      tooltip: context.tr('إخفاء العروض', 'Hide offers'),
                      style: IconButton.styleFrom(backgroundColor: Colors.white),
                      onPressed: () {
                        _timer?.cancel();
                        setState(() => EventsCarousel.hiddenThisSession = true);
                      },
                      icon: const Icon(Icons.close_rounded, size: 20, color: AppColors.mutedText),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: Gap.md),
              SizedBox(
                height: 268,
                child: Listener(
                  onPointerDown: (_) {
                    _userTouched = true;
                    _timer?.cancel();
                  },
                  child: PageView.builder(
                    controller: _page,
                    padEnds: false,
                    itemCount: promos.length,
                    onPageChanged: (i) => _index = i,
                    itemBuilder: (context, i) => Padding(
                      padding: EdgeInsetsDirectional.only(start: i == 0 ? Gap.page : 6, end: 6),
                      // The card in front is full size, the ones beside it slightly smaller and dimmer
                      child: AnimatedBuilder(
                        animation: _page,
                        builder: (context, child) {
                          final page = _page.hasClients && _page.position.haveDimensions ? (_page.page ?? 0) : 0.0;
                          final away = (page - i).abs().clamp(0.0, 1.0);
                          return Opacity(
                            opacity: 1 - away * 0.25,
                            child: Transform.scale(scale: 1 - away * 0.06, child: child),
                          );
                        },
                        child: promos[i](context),
                      ),
                    ),
                  ),
                ),
              ),
              if (promos.length > 1)
                Padding(
                  padding: const EdgeInsets.only(top: 10),
                  child: AnimatedBuilder(
                    animation: _page,
                    builder: (_, __) {
                      final page = _page.hasClients ? (_page.page ?? 0).round() : 0;
                      return Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          for (var i = 0; i < promos.length; i++)
                            AnimatedContainer(
                              duration: const Duration(milliseconds: 250),
                              margin: const EdgeInsets.symmetric(horizontal: 3),
                              width: i == page ? 18 : 6,
                              height: 6,
                              decoration: BoxDecoration(
                                color: i == page ? AppColors.brandOrange : AppColors.border,
                                borderRadius: BorderRadius.circular(6),
                              ),
                            ),
                        ],
                      );
                    },
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class EventCard extends StatelessWidget {
  final DelniEvent event;
  final VoidCallback onTap;
  const EventCard({super.key, required this.event, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final e = event;
    final ar = context.isAr;
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      clipBehavior: Clip.antiAlias,
      child: Pressable(
        scale: 0.98,
        child: InkWell(
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  SizedBox(
                    height: 160,
                    width: double.infinity,
                    child: PhotoSlideshow(
                      photos: e.photos,
                      showDots: false,
                      // Cards change their photos at slightly different moments, not all together
                      interval: Duration(milliseconds: 3600 + (e.id.hashCode.abs() % 5) * 350),
                    ),
                  ),
                  const Positioned.fill(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xB3000000)]),
                      ),
                    ),
                  ),
                  PositionedDirectional(
                    top: 10,
                    start: 10,
                    child: _Pill(icon: eventTypeIcon(e.type), label: e.type, bg: Colors.white, fg: AppColors.navy),
                  ),
                  if (e.discount > 0)
                    PositionedDirectional(
                      top: 10,
                      end: 10,
                      child: DiscountTag(percent: e.discount),
                    ),
                  PositionedDirectional(
                    bottom: 10,
                    start: 12,
                    end: 12,
                    child: Row(children: [
                      const Icon(Icons.calendar_month_rounded, size: 15, color: Colors.white),
                      const SizedBox(width: 5),
                      Flexible(
                        child: Text(eventDates(e, ar), maxLines: 1, overflow: TextOverflow.ellipsis,
                            style: const TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w800)),
                      ),
                    ]),
                  ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(e.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.h3),
                    const SizedBox(height: 2),
                    MetaItem(icon: Icons.place_outlined, text: '${e.venue} · ${e.city}'),
                    const SizedBox(height: 6),
                    if (e.sellsTickets && e.minPrice != null)
                      Row(children: [
                        const Icon(Icons.confirmation_number_outlined, size: 16, color: AppColors.brandOrange),
                        const SizedBox(width: 5),
                        Text(
                          e.minPrice == 0 ? context.tr('دخول مجاني بحجز', 'Free with booking') : context.tr('تذاكر من ${_money(e.minPrice!)}', 'Tickets from ${_money(e.minPrice!)}'),
                          style: AppText.label.copyWith(fontSize: 13),
                        ),
                      ]),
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

/// A trip with a running promotional offer, in the same frame as [EventCard].
class TripOfferCard extends StatelessWidget {
  final Trip trip;
  final VoidCallback onTap;
  const TripOfferCard({super.key, required this.trip, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final t = trip;
    final o = t.activeOffer!;
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(AppRadius.lg),
      clipBehavior: Clip.antiAlias,
      child: Pressable(
        scale: 0.98,
        child: InkWell(
          onTap: onTap,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Stack(
                children: [
                  SizedBox(
                    height: 160,
                    width: double.infinity,
                    child: PhotoSlideshow(
                      photos: t.photos,
                      showDots: false,
                      interval: Duration(milliseconds: 3600 + (t.id.hashCode.abs() % 5) * 350),
                    ),
                  ),
                  const Positioned.fill(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xB3000000)]),
                      ),
                    ),
                  ),
                  PositionedDirectional(
                    top: 10,
                    start: 10,
                    child: _Pill(
                      icon: Icons.directions_bus_rounded,
                      label: t.isWeekly ? context.tr('عرض رحلة متعددة الأيام', 'Multi-day trip offer') : context.tr('عرض رحلة يومية', 'Day trip offer'),
                      bg: Colors.white,
                      fg: AppColors.navy,
                    ),
                  ),
                  PositionedDirectional(
                    top: 10,
                    end: 10,
                    child: DiscountTag(percent: o.discount, labelAr: 'عرض', labelEn: 'Offer'),
                  ),
                  PositionedDirectional(
                    bottom: 10,
                    start: 12,
                    end: 12,
                    child: Text(o.title.isNotEmpty ? o.title : t.title, maxLines: 1, overflow: TextOverflow.ellipsis,
                        style: const TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w800)),
                  ),
                ],
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.h3),
                    const SizedBox(height: 2),
                    MetaItem(icon: Icons.place_outlined, text: t.departureCity.isNotEmpty ? context.tr('الانطلاق من ${t.departureCity}', 'From ${t.departureCity}') : t.title),
                    const SizedBox(height: 6),
                    Row(children: [
                      Text(_money(t.offerPrice), style: AppText.label.copyWith(fontSize: 14, color: AppColors.brandOrange)),
                      const SizedBox(width: 8),
                      Text(_money(t.price),
                          style: AppText.label.copyWith(fontSize: 12, color: AppColors.mutedText, decoration: TextDecoration.lineThrough)),
                      const SizedBox(width: 4),
                      Text(context.tr('للمقعد', 'per seat'), style: AppText.label.copyWith(fontSize: 12, color: AppColors.mutedText)),
                    ]),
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

class _Pill extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color bg;
  final Color fg;
  const _Pill({required this.icon, required this.label, required this.bg, required this.fg});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 13, color: fg == Colors.white ? Colors.white : AppColors.primary),
          const SizedBox(width: 4),
          Text(label, style: TextStyle(color: fg, fontSize: 11.5, fontWeight: FontWeight.w800)),
        ]),
      );
}

/* ---------------------------------------------------------------------------
   Event page with ticket booking
   --------------------------------------------------------------------------- */

class EventDetailsScreen extends StatefulWidget {
  final DelniEvent event;
  const EventDetailsScreen({super.key, required this.event});

  @override
  State<EventDetailsScreen> createState() => _EventDetailsScreenState();
}

class _EventDetailsScreenState extends State<EventDetailsScreen> {
  late DateTime _date;
  List<EventTicketType>? _types;
  String _dateError = '';
  final Map<int, int> _qty = {};
  bool _booking = false;

  DelniEvent get e => widget.event;
  DateTime get _first {
    final today = _libyaToday();
    final start = _parse(e.startDate) ?? today;
    return start.isAfter(today) ? start : today;
  }

  DateTime get _last => _parse(e.endDate) ?? _first;

  bool _open(DateTime d) => e.closedDay.isEmpty || _weekDaysAr[d.weekday - 1] != e.closedDay;

  @override
  void initState() {
    super.initState();
    var d = _first;
    // Start on the first day the place is open
    while (!_open(d) && d.isBefore(_last)) {
      d = d.add(const Duration(days: 1));
    }
    _date = d;
    if (e.sellsTickets) _loadAvailability();
  }

  Future<void> _loadAvailability() async {
    setState(() {
      _types = null;
      _dateError = '';
    });
    final r = await ApiService.fetchEventAvailability(e.id, _iso(_date));
    if (!mounted) return;
    setState(() {
      _types = r.types ?? [];
      _dateError = r.error;
    });
  }

  Future<void> _pickDate() async {
    final picked = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: _first,
      lastDate: _last,
      selectableDayPredicate: _open,
      helpText: context.tr('يوم الزيارة', 'Visit day'),
    );
    if (picked != null && picked != _date) {
      setState(() {
        _date = picked;
        _qty.clear();
      });
      _loadAvailability();
    }
  }

  int get _count => _qty.values.fold(0, (a, b) => a + b);
  double get _before => (_types ?? []).fold(0.0, (sum, t) => sum + t.price * (_qty[t.id] ?? 0));
  double get _after => ((_before * (1 - e.discount / 100)) * 100).roundToDouble() / 100;

  Future<void> _book() async {
    final session = AppScope.read(context).session;
    if (session == null || !session.isTourist) {
      await promptTouristLogin(context, reason: context.tr('سجّل الدخول بحساب سائح لحجز التذاكر.', 'Sign in as a tourist to book tickets.'));
      return;
    }
    setState(() => _booking = true);
    final r = await ApiService.bookEventTickets(e.id, _iso(_date), _qty);
    if (!mounted) return;
    setState(() => _booking = false);
    if (!r.success) {
      showAppSnack(context, r.message, tone: Tone.danger);
      return;
    }
    HapticFeedback.mediumImpact();
    eventTicketsRevision.value++;
    final count = _count, total = _after;
    setState(_qty.clear);
    _loadAvailability();
    await showAppSheet<void>(
      context,
      builder: (ctx) => _BookedSheet(code: r.code, title: e.title, day: eventDay(_iso(_date), ctx.isAr), count: count, total: total),
    );
  }

  @override
  Widget build(BuildContext context) {
    final ar = context.isAr;
    final time = eventTime(e.openingTime, e.closingTime, ar);
    return Scaffold(
      backgroundColor: AppColors.background,
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
        slivers: [
          DetailHeader(photos: e.photos, title: e.title, fallbackIcon: eventTypeIcon(e.type)),
          SliverToBoxAdapter(
            child: Container(
              decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(bottom: Radius.circular(AppRadius.xl))),
              padding: const EdgeInsets.fromLTRB(Gap.page, Gap.lg, Gap.page, Gap.xl),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(spacing: 8, runSpacing: 8, children: [
                    StatusBadge(label: e.type, tone: Tone.primary, icon: eventTypeIcon(e.type)),
                    if (e.discount > 0) StatusBadge(label: context.tr('خصم ${e.discount}% لرواد دلّني', '${e.discount}% off for Delni users'), tone: Tone.orange, icon: Icons.local_offer_rounded),
                  ]),
                  const SizedBox(height: 12),
                  Text(e.title, style: AppText.display.copyWith(fontSize: 24)),
                  const SizedBox(height: 4),
                  Text(context.tr('تنظيم: ${e.organizer}', 'By ${e.organizer}'), style: AppText.bodyMuted),
                  const SizedBox(height: Gap.lg),
                  ContactActions(phone: e.phone, mapsUrl: e.mapsUrl.isNotEmpty ? e.mapsUrl : 'https://www.google.com/maps/search/?api=1&query=${Uri.encodeComponent('${e.venue} ${e.city}')}'),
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
                  _InfoTile(icon: Icons.calendar_month_rounded, label: context.tr('الموعد', 'Dates'), value: eventDates(e, ar)),
                  if (time.isNotEmpty) _InfoTile(icon: Icons.schedule_rounded, label: context.tr('الوقت', 'Time'), value: time),
                  _InfoTile(icon: Icons.place_rounded, label: context.tr('المكان', 'Venue'), value: '${e.venue} · ${e.city}'),
                  if (e.closedDay.isNotEmpty) _InfoTile(icon: Icons.event_busy_rounded, label: context.tr('الإغلاق', 'Closed'), value: context.tr('مغلق يوم ${e.closedDay}', 'Closed on ${e.closedDay}')),
                  if (e.description.isNotEmpty) ...[
                    DetailSection(title: context.tr('عن الفعالية', 'About')),
                    ExpandableText(e.description),
                  ],
                  const SizedBox(height: Gap.lg),
                  if (e.discount > 0) ...[DiscountPassButton(kind: 'event', id: e.id, discount: e.discount), const SizedBox(height: Gap.md)],
                  ExperiencesTile(type: 'event', id: e.id, title: e.title),
                  DetailSection(title: e.sellsTickets ? context.tr('احجز تذكرتك', 'Book tickets') : context.tr('الحضور', 'Attending')),
                  if (!e.sellsTickets)
                    Text(
                      context.tr('الدخول مجاني، ولا يحتاج إلى تذاكر. للاستفسار اتصل بالجهة المنظمة.',
                          'Entry is free and needs no tickets. Call the organiser for any questions.'),
                      style: AppText.bodyMuted.copyWith(height: 1.6),
                    )
                  else
                    _bookingCard(context),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _bookingCard(BuildContext context) {
    final types = _types;
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(AppRadius.lg)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          OutlinedButton.icon(
            onPressed: _pickDate,
            icon: const Icon(Icons.event_rounded),
            label: Text(context.tr('يوم الزيارة: ${eventDay(_iso(_date), true)}', 'Visit day: ${eventDay(_iso(_date), false)}')),
          ),
          if (_dateError.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(_dateError, style: const TextStyle(color: Color(0xFFB91C1C), fontWeight: FontWeight.w700, fontSize: 12.5))),
          const SizedBox(height: 10),
          if (types == null)
            const Padding(padding: EdgeInsets.all(16), child: Center(child: CircularProgressIndicator()))
          else
            for (final t in types)
              Container(
                margin: const EdgeInsets.only(bottom: 8),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(color: AppColors.background, borderRadius: BorderRadius.circular(14)),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(t.name, style: AppText.label.copyWith(fontSize: 14)),
                        Text(
                          '${_money(t.price)} · ${t.remaining == 0 ? context.tr('نفدت', 'Sold out') : context.tr('بقي ${t.remaining}', '${t.remaining} left')}',
                          style: AppText.caption,
                        ),
                      ]),
                    ),
                    IconButton(
                      tooltip: context.tr('إنقاص', 'Fewer'),
                      onPressed: (_qty[t.id] ?? 0) == 0 ? null : () => setState(() => _qty[t.id] = (_qty[t.id] ?? 0) - 1),
                      icon: const Icon(Icons.remove_circle_outline_rounded),
                    ),
                    SizedBox(width: 22, child: Text('${_qty[t.id] ?? 0}', textAlign: TextAlign.center, style: AppText.label.copyWith(fontSize: 15))),
                    IconButton(
                      tooltip: context.tr('زيادة', 'More'),
                      color: AppColors.primary,
                      onPressed: (_qty[t.id] ?? 0) >= t.remaining || _count >= 10
                          ? null
                          : () {
                              HapticFeedback.selectionClick();
                              setState(() => _qty[t.id] = (_qty[t.id] ?? 0) + 1);
                            },
                      icon: const Icon(Icons.add_circle_rounded),
                    ),
                  ],
                ),
              ),
          const SizedBox(height: 6),
          if (e.discount > 0 && _before > 0)
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              Text(context.tr('قبل الخصم', 'Before discount'), style: AppText.caption),
              Text(_money(_before), style: AppText.caption.copyWith(decoration: TextDecoration.lineThrough)),
            ]),
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Text(context.tr('الإجمالي', 'Total'), style: AppText.label.copyWith(fontSize: 15)),
            Text(_money(_after), style: AppText.h3.copyWith(color: AppColors.primary)),
          ]),
          Text(context.tr('الدفع نقداً عند الدخول.', 'Pay in cash at the entrance.'), style: AppText.caption),
          const SizedBox(height: 12),
          SizedBox(
            height: 52,
            child: FilledButton(
              style: FilledButton.styleFrom(backgroundColor: AppColors.brandOrange),
              onPressed: _count == 0 || _booking || _dateError.isNotEmpty ? null : _book,
              child: _booking
                  ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.4, color: Colors.white))
                  : Text(_count == 0 ? context.tr('اختر عدد التذاكر', 'Choose tickets') : context.tr('احجز $_count ${_count == 1 ? 'تذكرة' : 'تذاكر'}', 'Book $_count ticket${_count == 1 ? '' : 's'}')),
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _InfoTile({required this.icon, required this.label, required this.value});

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
        child: Row(children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(color: AppColors.primarySoft, borderRadius: BorderRadius.circular(12)),
            child: Icon(icon, size: 20, color: AppColors.primary),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(label, style: AppText.caption),
              Text(value, style: AppText.label.copyWith(fontSize: 14)),
            ]),
          ),
        ]),
      );
}

class _BookedSheet extends StatelessWidget {
  final String code;
  final String title;
  final String day;
  final int count;
  final double total;
  const _BookedSheet({required this.code, required this.title, required this.day, required this.count, required this.total});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.check_circle_rounded, size: 52, color: Color(0xFF059669)),
          const SizedBox(height: 8),
          Text(context.tr('تم حجز تذكرتك', 'Your tickets are booked'), style: AppText.h2),
          const SizedBox(height: 4),
          Text('$title · $day', textAlign: TextAlign.center, style: AppText.bodyMuted),
          const SizedBox(height: 14),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(vertical: 14),
            decoration: BoxDecoration(color: AppColors.primarySoft, borderRadius: BorderRadius.circular(16)),
            child: Column(children: [
              Text(context.tr('رمز التذكرة', 'Ticket code'), style: AppText.caption),
              const SizedBox(height: 4),
              SelectableText(code, textDirection: TextDirection.ltr, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: AppColors.primary, letterSpacing: 1)),
            ]),
          ),
          const SizedBox(height: 10),
          Text(context.tr('$count ${count == 1 ? 'تذكرة' : 'تذاكر'} · ادفع ${_money(total)} نقداً عند الدخول واعرض الرمز على موظف البوابة.',
              '$count ticket${count == 1 ? '' : 's'} · pay ${_money(total)} in cash at the entrance and show the code.'),
              textAlign: TextAlign.center, style: AppText.caption.copyWith(height: 1.5)),
          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            height: 50,
            child: FilledButton(
              onPressed: () {
                // Read everything before the sheet closes: its context is gone afterwards
                final nav = Navigator.of(context);
                final state = AppScope.read(context);
                nav.popUntil((r) => r.isFirst);
                state.bookingsSegment.value = 0;
                state.touristTab.value = 2;
              },
              child: Text(context.tr('عرض تذاكري', 'My tickets')),
            ),
          ),
        ],
      ),
    );
  }
}

/* ---------------------------------------------------------------------------
   «حجوزاتي»: the tourist's event tickets
   --------------------------------------------------------------------------- */

class EventTicketsSection extends StatefulWidget {
  const EventTicketsSection({super.key});

  @override
  State<EventTicketsSection> createState() => _EventTicketsSectionState();
}

class _EventTicketsSectionState extends State<EventTicketsSection> {
  List<EventOrder>? _orders;

  @override
  void initState() {
    super.initState();
    eventTicketsRevision.addListener(_load);
    _load();
  }

  @override
  void dispose() {
    eventTicketsRevision.removeListener(_load);
    super.dispose();
  }

  Future<void> _load() async {
    final list = await ApiService.fetchMyEventTickets();
    if (mounted) setState(() => _orders = list ?? []);
  }

  bool _upcoming(EventOrder o) => !o.cancelled && !o.entered && (o.visitDate.compareTo(_iso(_libyaToday())) >= 0);

  Future<void> _cancel(EventOrder o) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(ctx.tr('إلغاء التذكرة؟', 'Cancel the ticket?')),
        content: Text('${o.eventTitle} · ${eventDay(o.visitDate, ctx.isAr)}'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(ctx.tr('تراجع', 'Keep'))),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: Text(ctx.tr('إلغاء التذكرة', 'Cancel ticket'))),
        ],
      ),
    );
    if (ok != true) return;
    final r = await ApiService.cancelEventTicket(o.id);
    if (!mounted) return;
    showAppSnack(context, r.success ? context.tr('أُلغيت التذكرة.', 'Ticket cancelled.') : r.message, tone: r.success ? Tone.success : Tone.danger);
    if (r.success) eventTicketsRevision.value++;
  }

  @override
  Widget build(BuildContext context) {
    final orders = _orders;
    if (orders == null || orders.isEmpty) return const SizedBox.shrink();
    final upcoming = orders.where(_upcoming).toList();
    if (upcoming.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SectionHeader(title: context.tr('تذاكر الفعاليات', 'Event tickets'), subtitle: context.tr('${upcoming.length} حجز', '${upcoming.length} bookings')),
        const SizedBox(height: Gap.md),
        for (final o in upcoming)
          Container(
            margin: const EdgeInsets.only(bottom: Gap.md),
            decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(AppRadius.lg)),
            clipBehavior: Clip.antiAlias,
            child: Column(children: [
              Row(children: [
                DelniImage(o.image, width: 96, height: 96, fallbackIcon: Icons.confirmation_number_rounded),
                const SizedBox(width: 12),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 10),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(o.eventTitle, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.h3),
                      const SizedBox(height: 2),
                      MetaItem(icon: Icons.calendar_month_rounded, text: eventDay(o.visitDate, context.isAr)),
                      MetaItem(icon: Icons.place_outlined, text: o.venue),
                      Text(o.items.map((i) => '${i.quantity} ${i.name}').join(' · '), style: AppText.caption),
                    ]),
                  ),
                ),
              ]),
              Container(
                color: AppColors.primarySoft,
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                child: Row(children: [
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(context.tr('رمز التذكرة', 'Ticket code'), style: AppText.caption.copyWith(fontSize: 11)),
                      SelectableText(o.id, textDirection: TextDirection.ltr, style: const TextStyle(fontWeight: FontWeight.w900, color: AppColors.primary, fontSize: 14)),
                    ]),
                  ),
                  Text(_money(o.total), style: AppText.label.copyWith(fontSize: 14)),
                  TextButton(onPressed: () => _cancel(o), child: Text(context.tr('إلغاء', 'Cancel'), style: const TextStyle(color: Color(0xFFB91C1C)))),
                ]),
              ),
            ]),
          ),
        const SizedBox(height: Gap.md),
      ],
    );
  }
}
