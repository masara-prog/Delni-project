import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../api_service.dart';
import '../../core/i18n.dart';
import '../../core/nearby.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/common.dart';
import '../../widgets/contact.dart';

/// Follows a trip's bus along the trip's route: where it is (the stop it left and the stop ahead), the distance and
/// approximate driving time to the next stop, its speed and when the position was sent. Refreshes every 15 seconds.
class TrackBusScreen extends StatefulWidget {
  final String kind;
  final String tripId;
  final String title;
  const TrackBusScreen({super.key, required this.kind, required this.tripId, required this.title});

  @override
  State<TrackBusScreen> createState() => _TrackBusScreenState();
}

class _Stop {
  final String name;
  final LatLng at;
  const _Stop(this.name, this.at);
}

class _TrackBusScreenState extends State<TrackBusScreen> {
  Map<String, dynamic>? _live;
  bool _failed = false;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _load();
    _timer = Timer.periodic(const Duration(seconds: 15), (_) => _load());
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    final d = await ApiService.fetchTripLive(widget.kind, widget.tripId);
    if (!mounted) return;
    setState(() {
      _live = d ?? _live;
      _failed = d == null;
    });
  }

  // Departure city, the landmarks in nearest-next order, back to the departure city (as the platform draws it)
  List<_Stop> _route(Map<String, dynamic> live) {
    final dep = jStr(live['departure_city']);
    final start = cityCenter(dep);
    final pts = <_Stop>[
      for (final s in jMaps(live['stops']))
        if (jDouble(s['latitude']) != 0) _Stop(jStr(s['name']), LatLng(jDouble(s['latitude']), jDouble(s['longitude']))),
    ];
    final ordered = <_Stop>[];
    var here = start ?? (pts.isNotEmpty ? pts.first.at : null);
    while (pts.isNotEmpty && here != null) {
      var best = 0;
      for (var i = 1; i < pts.length; i++) {
        if (distanceKm(here, pts[i].at) < distanceKm(here, pts[best].at)) best = i;
      }
      final next = pts.removeAt(best);
      ordered.add(next);
      here = next.at;
    }
    if (start == null) return ordered;
    return [_Stop(context.tr('الانطلاق: $dep', 'Start: $dep'), start), ...ordered, _Stop(context.tr('العودة: $dep', 'Return: $dep'), start)];
  }

  // The leg the bus is closest to: the stop it left (index) and how far along the leg it is
  ({int leg, double along, _Stop next})? _progress(LatLng bus, List<_Stop> pts) {
    if (pts.length < 2) return null;
    final kx = 111.32 * math.cos(bus.lat * math.pi / 180);
    ({double x, double y}) xy(LatLng p) => (x: (p.lng - bus.lng) * kx, y: (p.lat - bus.lat) * 110.57);
    var best = (leg: 0, t: 0.0, d: double.infinity);
    for (var i = 0; i < pts.length - 1; i++) {
      final a = xy(pts[i].at), b = xy(pts[i + 1].at);
      final dx = b.x - a.x, dy = b.y - a.y;
      final len2 = math.max(dx * dx + dy * dy, 1e-9);
      final t = (-(a.x * dx + a.y * dy) / len2).clamp(0.0, 1.0);
      final d = math.sqrt(math.pow(a.x + t * dx, 2) + math.pow(a.y + t * dy, 2));
      if (d < best.d) best = (leg: i, t: t, d: d);
    }
    return (leg: best.leg, along: best.t, next: pts[best.leg + 1]);
  }

  String _minutes(double km, bool ar) {
    final m = math.max(5, ((km * 1.25 / 65) * 12).round() * 5);
    final h = m ~/ 60, r = m % 60;
    if (!ar) return [if (h > 0) '$h h', if (r > 0) '$r min'].join(' ');
    return [if (h > 0) (h == 1 ? 'ساعة' : h == 2 ? 'ساعتين' : '$h ساعات'), if (r > 0) '$r دقيقة'].join(' و');
  }

  @override
  Widget build(BuildContext context) {
    final ar = context.isAr;
    final live = _live;
    final pos = live == null ? null : (live['position'] is Map ? jMap(live['position']) : null);
    final status = jStr(live?['status']);
    final bus = pos == null ? null : LatLng(jDouble(pos['latitude']), jDouble(pos['longitude']));
    final route = live == null ? <_Stop>[] : _route(live);
    final prog = bus == null ? null : _progress(bus, route);
    final age = pos == null ? 0 : jInt(pos['age_seconds']);
    final (label, color) = switch (status) {
      'live' => (context.tr('مباشر', 'Live'), const Color(0xFF059669)),
      'stale' => (context.tr('آخر موقع معروف', 'Last known'), const Color(0xFFB45309)),
      'waiting_signal' => (context.tr('انطلقت، بانتظار الإشارة', 'Started, waiting for signal'), AppColors.primary),
      'finished' => (context.tr('انتهت الرحلة', 'Trip finished'), AppColors.mutedText),
      'no_vehicle' => (context.tr('لم تُسند حافلة', 'No bus yet'), AppColors.mutedText),
      _ => (context.tr('لم تنطلق بعد', 'Not started'), AppColors.mutedText),
    };
    String stripName(String n) => n.replaceFirst(RegExp(r'^(الانطلاق|العودة|Start|Return): '), '');

    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(title: Text(context.tr('تتبّع الحافلة', 'Track the bus'), style: AppText.h2)),
      body: live == null
          ? Center(child: _failed ? Text(context.tr('تعذّر جلب موقع الحافلة.', 'Could not load the bus position.')) : const CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(
                padding: const EdgeInsets.all(Gap.page),
                children: [
                  Text(widget.title, style: AppText.h3),
                  const SizedBox(height: 8),
                  Row(children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                      decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(20)),
                      child: Text(label, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 12)),
                    ),
                    const SizedBox(width: 8),
                    if (pos != null)
                      Text(age < 60 ? context.tr('قبل $age ثانية', '$age s ago') : context.tr('قبل ${(age / 60).round()} دقيقة', '${(age / 60).round()} min ago'),
                          style: AppText.caption),
                  ]),
                  const SizedBox(height: Gap.lg),
                  if (prog != null)
                    GridView.count(
                      crossAxisCount: 2,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      mainAxisSpacing: 10,
                      crossAxisSpacing: 10,
                      childAspectRatio: 2.3,
                      children: [
                        _Fact(Icons.flag_rounded, context.tr('المحطة التالية', 'Next stop'), stripName(prog.next.name)),
                        _Fact(Icons.straighten_rounded, context.tr('المسافة', 'Distance'), formatDistance(distanceKm(bus!, prog.next.at), false, ar)),
                        _Fact(Icons.schedule_rounded, context.tr('الوصول التقريبي', 'About'), _minutes(distanceKm(bus, prog.next.at), ar)),
                        _Fact(Icons.speed_rounded, context.tr('السرعة', 'Speed'),
                            pos!['speed_kmh'] == null ? '—' : context.tr('${jDouble(pos['speed_kmh']).round()} كم/س', '${jDouble(pos['speed_kmh']).round()} km/h')),
                      ],
                    )
                  else
                    Container(
                      padding: const EdgeInsets.all(18),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(AppRadius.lg)),
                      child: Row(children: [
                        const Icon(Icons.directions_bus_rounded, color: AppColors.mutedText, size: 30),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            status == 'finished'
                                ? context.tr('انتهت الرحلة، ولم يعد موقع الحافلة يُرسل.', 'The trip is over.')
                                : status == 'waiting_signal'
                                    ? context.tr('انطلقت الرحلة، وننتظر أول إشارة من هاتف السائق.', 'Waiting for the first signal from the driver.')
                                    : context.tr('ستظهر الحافلة هنا عندما يسجّل السائق الانطلاق.', 'The bus appears here once the driver starts the trip.'),
                            style: AppText.body,
                          ),
                        ),
                      ]),
                    ),
                  const SizedBox(height: Gap.lg),
                  if (route.length > 1) ...[
                    Text(context.tr('المسار', 'Route'), style: AppText.h3),
                    const SizedBox(height: 10),
                    for (var i = 0; i < route.length; i++)
                      Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Column(children: [
                          Container(
                            width: 24,
                            height: 24,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: prog != null && i <= prog.leg ? AppColors.primary : Colors.white,
                              border: Border.all(color: prog != null && i <= prog.leg ? AppColors.primary : AppColors.border, width: 2),
                            ),
                            child: prog != null && i <= prog.leg ? const Icon(Icons.check_rounded, size: 14, color: Colors.white) : null,
                          ),
                          if (i < route.length - 1) Container(width: 2, height: prog != null && i == prog.leg ? 52 : 28, color: AppColors.border),
                        ]),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.only(top: 2),
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text(route[i].name, style: AppText.label.copyWith(fontSize: 14)),
                              if (prog != null && i == prog.leg)
                                Container(
                                  margin: const EdgeInsets.only(top: 6),
                                  padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                                  decoration: BoxDecoration(color: const Color(0xFFFFF4EC), borderRadius: BorderRadius.circular(20)),
                                  child: Text(
                                    context.tr('الحافلة في الطريق إلى ${stripName(prog.next.name)} (${(prog.along * 100).round()}%)',
                                        'On the way to ${stripName(prog.next.name)} (${(prog.along * 100).round()}%)'),
                                    style: const TextStyle(color: Color(0xFFB4541A), fontWeight: FontWeight.w800, fontSize: 12),
                                  ),
                                ),
                            ]),
                          ),
                        ),
                      ]),
                  ],
                  const SizedBox(height: Gap.lg),
                  if (bus != null)
                    AppButton(
                      label: context.tr('موقع الحافلة في الخرائط', 'Bus on the map'),
                      icon: Icons.map_rounded,
                      onPressed: () => openLink(context, 'https://www.google.com/maps/search/?api=1&query=${bus.lat},${bus.lng}'),
                    ),
                  if (jStr(live['driver_phone']).isNotEmpty) ...[
                    const SizedBox(height: 10),
                    AppButton(
                      label: context.tr('اتصل بالسائق', 'Call the driver'),
                      icon: Icons.phone_rounded,
                      variant: ButtonVariant.outline,
                      onPressed: () => callPhone(context, jStr(live['driver_phone'])),
                    ),
                  ],
                  const SizedBox(height: 10),
                  Text(context.tr('يتحدّث كل 15 ثانية. الأوقات تقديرية حسب المسافة.', 'Updates every 15 s. Times are estimates.'), style: AppText.caption),
                ],
              ),
            ),
    );
  }
}

class _Fact extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _Fact(this.icon, this.label, this.value);

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
        child: Row(children: [
          Icon(icon, color: AppColors.primary, size: 20),
          const SizedBox(width: 8),
          Expanded(
            child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(label, style: AppText.caption.copyWith(fontSize: 11)),
              Text(value, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.label.copyWith(fontSize: 13)),
            ]),
          ),
        ]),
      );
}
