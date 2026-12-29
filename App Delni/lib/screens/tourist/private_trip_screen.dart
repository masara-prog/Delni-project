import 'package:flutter/material.dart';
import '../../api_service.dart';
import '../../core/app_state.dart';
import '../../core/format.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../models.dart';
import '../../widgets/common.dart';
import '../../widgets/delni_image.dart';
import '../../widgets/states.dart';
import '../../widgets/motion.dart';
import '../shared/login_prompt.dart';
import 'extras.dart';

/// Opens the private-trip request (tourist accounts only), optionally with a landmark or guide already chosen.
Future<void> openPrivateTripRequest(BuildContext context, {Place? place, Guide? guide}) async {
  final session = ApiService.currentSession;
  if (session == null || !session.isTourist) {
    await promptTouristLogin(
      context,
      reason: context.tr('سجّل الدخول بحساب سائح لإرسال طلب رحلة خاصة.', 'Sign in with a tourist account to request a private trip.'),
    );
    return;
  }
  await Navigator.of(context).push(MaterialPageRoute(builder: (_) => PrivateTripScreen(place: place, guide: guide)));
}

/// POST /private-trips: landmarks, a start date at least 10 days ahead, duration, companions, optional guide.
class PrivateTripScreen extends StatefulWidget {
  final Place? place;
  final Guide? guide;

  const PrivateTripScreen({super.key, this.place, this.guide});

  @override
  State<PrivateTripScreen> createState() => _PrivateTripScreenState();
}

class _PrivateTripScreenState extends State<PrivateTripScreen> {
  static const _minDaysAhead = 10;

  List<Place>? _places;
  bool _placesFailed = false;
  final Set<String> _placeIds = {};
  DateTime? _start;
  String? _departure; // طرابلس | بنغازي
  String _placeQuery = '';
  bool _allPlaces = false;
  int _duration = 3;
  int _companions = 2;

  // A tourist aged 70 to 80 confirms the caution about the landmarks and length chosen; changing them asks again
  final int? _seniorAge = seniorTouristAge();
  bool _cautionAccepted = false;
  String? _guideId;
  final _notes = TextEditingController();
  bool _sending = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    if (widget.place != null) _placeIds.add(widget.place!.id);
    _guideId = widget.guide?.licenseNumber;
    _places = AppScope.read(context).catalog.places;
    if (_places == null) _loadPlaces();
  }

  @override
  void dispose() {
    _notes.dispose();
    super.dispose();
  }

  Future<void> _loadPlaces() async {
    setState(() => _placesFailed = false);
    final places = await ApiService.fetchPlaces();
    if (!mounted) return;
    setState(() {
      _places = places;
      _placesFailed = places == null;
    });
  }

  Future<void> _pickDate() async {
    final first = DateTime.now().add(const Duration(days: _minDaysAhead));
    final picked = await showDatePicker(
      context: context,
      initialDate: _start ?? first,
      firstDate: first,
      lastDate: DateTime.now().add(const Duration(days: 365 * 2)),
      // Earlier days are greyed out: the platform needs 10 days to prepare the programme, the bus and the guide
      helpText: context.tr('تاريخ البدء — بعد 10 أيام على الأقل من اليوم', 'Start date — at least 10 days from today'),
    );
    if (picked != null) setState(() => _start = picked);
  }

  Future<void> _submit() async {
    String? error;
    if (_departure == null) {
      error = context.tr('يرجى اختيار مدينة الانطلاق', 'Please choose the departure city');
    } else if (_placeIds.isEmpty) {
      error = context.tr('يرجى اختيار معلم سياحي واحد على الأقل', 'Please choose at least one landmark');
    } else if (_start == null) {
      error = context.tr('يرجى اختيار تاريخ بدء الرحلة', 'Please choose a start date');
    } else if (_seniorAge != null && !_cautionAccepted) {
      error = context.tr('يرجى قراءة تنبيه السلامة وتأكيده قبل إرسال الطلب', 'Please read and confirm the safety notice first');
    }
    if (error != null) {
      setState(() => _error = error);
      return;
    }
    FocusScope.of(context).unfocus();
    setState(() {
      _sending = true;
      _error = null;
    });
    final res = await ApiService.requestPrivateTrip(
      placeIds: _placeIds.toList(),
      departureCity: _departure!,
      companions: _companions,
      preferredStartDate: isoDate(_start!),
      durationDays: _duration,
      guideLicenseNumber: _guideId,
      notes: _notes.text,
      seniorAck: _cautionAccepted,
    );
    if (!mounted) return;
    setState(() => _sending = false);
    if (!res.success) {
      setState(() => _error = res.message);
      return;
    }
    final state = AppScope.read(context);
    state.bookingsRevision.value++;
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: const IconBubble(icon: Icons.auto_awesome_rounded, tone: Tone.success, size: 60),
        title: Text(ctx.tr('تم إرسال طلبك', 'Request sent'), textAlign: TextAlign.center),
        content: Text(
          res.message.isNotEmpty
              ? res.message
              : ctx.tr('تدرس الإدارة طلبك وترسل لك البرنامج والتسعيرة لتأكيدها.', 'The team will study your request and send you a program and price to confirm.'),
          textAlign: TextAlign.center,
        ),
        actionsPadding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
        actions: [
          AppButton(
            label: ctx.tr('متابعة طلباتي', 'Follow my requests'),
            onPressed: () => Navigator.pop(ctx),
          ),
        ],
      ),
    );
    if (!mounted) return;
    Navigator.of(context).popUntil((r) => r.isFirst);
    state.touristTab.value = 2;
  }

  // DateTime.weekday of a stored working day, in any spelling (الإثنين / الاثنين, الأحد / الاحد ...)
  static int? _weekday(String day) {
    final d = day.trim().toLowerCase().replaceAll(RegExp('[أإآ]'), 'ا');
    const map = {
      'السبت': DateTime.saturday, 'sat': DateTime.saturday, 'الاحد': DateTime.sunday, 'sun': DateTime.sunday,
      'الاثنين': DateTime.monday, 'mon': DateTime.monday, 'الثلاثاء': DateTime.tuesday, 'tue': DateTime.tuesday,
      'الاربعاء': DateTime.wednesday, 'wed': DateTime.wednesday, 'الخميس': DateTime.thursday, 'thu': DateTime.thursday,
      'الجمعة': DateTime.friday, 'fri': DateTime.friday,
    };
    return map[d];
  }

  // The weekdays the trip covers (all seven once it lasts a week); empty until a start date is chosen
  Set<int> get _tripWeekdays {
    final start = _start;
    if (start == null) return {};
    return {for (var i = 0; i < (_duration < 7 ? _duration : 7); i++) start.add(Duration(days: i)).weekday};
  }

  @override
  Widget build(BuildContext context) {
    // Only once the dates are known, and only guides whose stored working days cover every day of the trip
    final tripDays = _tripWeekdays;
    final guides = tripDays.isEmpty
        ? <Guide>[]
        : (AppScope.of(context).catalog.guides ?? []).where((g) {
            final works = g.workingDays.map(_weekday).whereType<int>().toSet();
            return g.canTakePrivate && works.isNotEmpty && works.containsAll(tripDays);
          }).toList();
    // A guide chosen before the dates changed is dropped once they no longer fit the trip
    if (tripDays.isNotEmpty && _guideId != null && !guides.any((g) => g.licenseNumber == _guideId)) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) setState(() => _guideId = null);
      });
    }
    final done = [_departure != null, _placeIds.isNotEmpty, _start != null];
    final doneCount = done.where((d) => d).length;
    return Scaffold(
      backgroundColor: AppColors.background,
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            pinned: true,
            expandedHeight: 176,
            backgroundColor: AppColors.navy,
            foregroundColor: Colors.white,
            title: Text(context.tr('رحلتك الخاصة', 'Your private trip'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 17)),
            flexibleSpace: FlexibleSpaceBar(
              collapseMode: CollapseMode.parallax,
              background: Stack(fit: StackFit.expand, children: [
                Image.asset('assets/images/libya-acacus-rocks.jpg', fit: BoxFit.cover),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [Color(0x990B1424), Color(0xF20B1424)],
                    ),
                  ),
                ),
                PositionedDirectional(
                  start: Gap.page,
                  end: Gap.page,
                  bottom: 16,
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      const Icon(Icons.auto_awesome_rounded, size: 15, color: AppColors.desertSand),
                      const SizedBox(width: 6),
                      Text(context.tr('صمّمها كما تحب', 'Shape it your way'),
                          style: const TextStyle(color: AppColors.desertSand, fontSize: 12, fontWeight: FontWeight.w800)),
                    ]),
                    const SizedBox(height: 4),
                    Text(
                      context.tr('اختر المعالم والموعد، ونرسل لك البرنامج والسعر لتؤكد.', 'Pick the landmarks and dates; we send the program and price to confirm.'),
                      style: const TextStyle(color: Colors.white, fontSize: 13.5, height: 1.5, fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 12),
                    Row(children: [
                      for (var k = 0; k < done.length; k++)
                        Expanded(
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 380),
                            curve: Curves.easeOutCubic,
                            height: 4,
                            margin: EdgeInsetsDirectional.only(end: k < done.length - 1 ? 6 : 0),
                            decoration: BoxDecoration(
                              color: done[k] ? AppColors.brandOrange : Colors.white24,
                              borderRadius: BorderRadius.circular(4),
                            ),
                          ),
                        ),
                      const SizedBox(width: 10),
                      Text(context.tr('$doneCount من ${done.length}', '$doneCount of ${done.length}'),
                          style: const TextStyle(color: Colors.white70, fontSize: 11.5, fontWeight: FontWeight.w800)),
                    ]),
                  ]),
                ),
              ]),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(Gap.page, Gap.lg, Gap.page, Gap.xl),
            sliver: SliverList.list(children: [
              _StepCard(
                n: 1,
                title: context.tr('من أين تنطلق؟', 'Where do you start?'),
                done: done[0],
                child: Row(children: [
                  for (final c in const [('طرابلس', 'Tripoli', 'الغرب'), ('بنغازي', 'Benghazi', 'الشرق')]) ...[
                    if (c.$1 == 'بنغازي') const SizedBox(width: 10),
                    Expanded(
                      child: _DepartureChoice(
                        title: context.tr(c.$1, c.$2),
                        sub: context.tr('الانطلاق من ${c.$3}', c.$1 == 'طرابلس' ? 'From the west' : 'From the east'),
                        selected: _departure == c.$1,
                        onTap: () => setState(() {
                          _departure = c.$1;
                          _error = null;
                        }),
                      ),
                    ),
                  ],
                ]),
              ),
              _StepCard(
                n: 2,
                title: context.tr('المعالم التي تريد زيارتها', 'Landmarks to visit'),
                badge: _placeIds.isEmpty ? null : context.tr('${_placeIds.length} مختارة', '${_placeIds.length} chosen'),
                done: done[1],
                child: _placesPicker(context),
              ),
              _StepCard(
                n: 3,
                title: context.tr('الموعد والمجموعة', 'Dates & group'),
                done: done[2],
                child: Column(children: [
                  _DateTile(
                    date: _start,
                    onTap: _pickDate,
                    hint: context.tr('بعد 10 أيام على الأقل، لنجهّز البرنامج والحافلة والمرشد', 'At least 10 days ahead, to prepare the program, bus and guide'),
                  ),
                  const SizedBox(height: 10),
                  Row(children: [
                    Expanded(
                      child: _CounterRow(
                        icon: Icons.schedule_rounded,
                        label: context.tr('المدة', 'Length'),
                        valueLabel: context.tr('$_duration أيام', '$_duration days'),
                        onMinus: _duration > 1 ? () => setState(() { _duration--; _cautionAccepted = false; }) : null,
                        onPlus: _duration < 30 ? () => setState(() { _duration++; _cautionAccepted = false; }) : null,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _CounterRow(
                        icon: Icons.groups_rounded,
                        label: context.tr('الأفراد', 'People'),
                        valueLabel: context.tr('$_companions', '$_companions'),
                        onMinus: _companions > 1 ? () => setState(() => _companions--) : null,
                        onPlus: _companions < 50 ? () => setState(() => _companions++) : null,
                      ),
                    ),
                  ]),
                ]),
              ),
              _StepCard(
                n: 4,
                title: context.tr('المرشد المفضل', 'Preferred guide'),
                optional: true,
                done: _guideId != null,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(
                    tripDays.isEmpty
                        ? context.tr('اختر الموعد أولاً، فنعرض المرشدين المتاحين في كل أيام رحلتك.', 'Choose the dates first to see the guides free on every day of your trip.')
                        : guides.isEmpty
                            ? context.tr('لا يوجد مرشد متاح في كل أيام رحلتك. اترك الاختيار للإدارة أو غيّر الموعد.', 'No guide is free on every day. Let the team choose or change the dates.')
                            : context.tr('${guides.length} مرشدين متاحين في كل أيام رحلتك', '${guides.length} guides free on every day of your trip'),
                    style: AppText.caption,
                  ),
                  if (guides.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    SizedBox(
                      height: 100,
                      child: ListView(
                        scrollDirection: Axis.horizontal,
                        children: [
                          _GuideOption(
                            name: context.tr('تختار الإدارة', 'Team picks'),
                            selected: _guideId == null,
                            onTap: () => setState(() => _guideId = null),
                          ),
                          ...guides.map((g) => _GuideOption(
                                name: g.name,
                                avatar: g.avatar,
                                selected: _guideId == g.licenseNumber,
                                onTap: () => setState(() => _guideId = g.licenseNumber),
                              )),
                        ],
                      ),
                    ),
                  ],
                ]),
              ),
              _StepCard(
                n: 5,
                title: context.tr('ملاحظاتك', 'Your notes'),
                optional: true,
                done: _notes.text.trim().isNotEmpty,
                child: TextField(
                  controller: _notes,
                  maxLines: 3,
                  onChanged: (_) => setState(() {}),
                  style: const TextStyle(fontSize: 13.5),
                  decoration: InputDecoration(
                    hintText: context.tr('مستوى الإقامة، الوجبات، احتياجات خاصة...', 'Accommodation level, meals, special needs...'),
                  ),
                ),
              ),
              if (_seniorAge != null && _placeIds.isNotEmpty) ...[
                const SizedBox(height: 10),
                SeniorCautionCard(
                  age: _seniorAge,
                  text: [for (final p in _places ?? const <Place>[]) if (_placeIds.contains(p.id)) '${p.name} ${p.region} ${p.category} ${p.description}'].join(' '),
                  days: _duration,
                  accepted: _cautionAccepted,
                  onChanged: (v) => setState(() {
                    _cautionAccepted = v;
                    _error = null;
                  }),
                ),
              ],
            ]),
          ),
        ],
      ),
      bottomNavigationBar: _SummaryBar(
        summary: [
          if (_departure != null) context.tr('من $_departure', 'From $_departure'),
          context.tr('${_placeIds.length} معالم', '${_placeIds.length} landmarks'),
          context.tr('$_duration أيام', '$_duration days'),
          context.tr('$_companions أفراد', '$_companions people'),
        ].join(' · '),
        ready: done.every((d) => d),
        error: _error,
        sending: _sending,
        onSend: _submit,
      ),
    );
  }

  Widget _placesPicker(BuildContext context) {
    if (_places == null) {
      return _placesFailed
          ? ErrorState(compact: true, onRetry: _loadPlaces)
          : const Wrap(spacing: 8, runSpacing: 8, children: [
              SkeletonBox(width: 96, height: 96, radius: 16),
              SkeletonBox(width: 96, height: 96, radius: 16),
              SkeletonBox(width: 96, height: 96, radius: 16),
            ]);
    }
    if (_places!.isEmpty) {
      return InlineMessage(tone: Tone.warning, text: context.tr('لا توجد معالم مسجلة في دلّني حالياً.', 'No landmarks on Delni yet.'));
    }
    final q = _placeQuery.trim();
    final all = _places!.where((p) => q.isEmpty || p.name.contains(q) || p.region.contains(q)).toList()
      // the chosen ones first, so they stay in view
      ..sort((a, b) => (_placeIds.contains(b.id) ? 1 : 0) - (_placeIds.contains(a.id) ? 1 : 0));
    final shown = _allPlaces || q.isNotEmpty ? all : all.take(6).toList();
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      TextField(
        onChanged: (v) => setState(() => _placeQuery = v),
        style: const TextStyle(fontSize: 13.5),
        decoration: InputDecoration(
          hintText: context.tr('ابحث عن معلم أو مدينة', 'Search a landmark or city'),
          prefixIcon: const Icon(Icons.search_rounded, size: 20),
          isDense: true,
        ),
      ),
      const SizedBox(height: 12),
      if (shown.isEmpty)
        Text(context.tr('لا يوجد معلم بهذا الاسم.', 'No landmark by that name.'), style: AppText.caption)
      else
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          padding: EdgeInsets.zero,
          itemCount: shown.length,
          gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(maxCrossAxisExtent: 130, mainAxisSpacing: 8, crossAxisSpacing: 8, childAspectRatio: 0.95),
          itemBuilder: (_, i) {
            final p = shown[i];
            final on = _placeIds.contains(p.id);
            return _PlaceTile(
              name: p.name,
              image: p.image,
              selected: on,
              onTap: () => setState(() {
                on ? _placeIds.remove(p.id) : _placeIds.add(p.id);
                _cautionAccepted = false;
                _error = null;
              }),
            );
          },
        ),
      if (q.isEmpty && all.length > 6)
        Center(
          child: TextButton.icon(
            onPressed: () => setState(() => _allPlaces = !_allPlaces),
            icon: Icon(_allPlaces ? Icons.expand_less_rounded : Icons.expand_more_rounded),
            label: Text(_allPlaces ? context.tr('عرض أقل', 'Show less') : context.tr('كل المعالم (${all.length})', 'All landmarks (${all.length})')),
          ),
        ),
    ]);
  }
}

/// One numbered step of the form: a white card with the number (a check when done), the title and its content
class _StepCard extends StatelessWidget {
  final int n;
  final String title;
  final bool done;
  final bool optional;
  final String? badge;
  final Widget child;
  const _StepCard({required this.n, required this.title, required this.done, required this.child, this.optional = false, this.badge});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(AppRadius.lg),
        border: Border.all(color: done ? AppColors.primary.withValues(alpha: 0.35) : AppColors.border),
        boxShadow: AppShadows.card,
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          AnimatedContainer(
            duration: const Duration(milliseconds: 260),
            width: 28,
            height: 28,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: done ? AppColors.primary : AppColors.muted,
            ),
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
              child: done
                  ? const Icon(Icons.check_rounded, key: ValueKey('d'), size: 17, color: Colors.white)
                  : Text('$n', key: const ValueKey('n'), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w900, color: AppColors.primary)),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(child: Text(title, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w900, color: AppColors.navy))),
          if (badge != null)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
              decoration: BoxDecoration(color: AppColors.primarySoft, borderRadius: BorderRadius.circular(20)),
              child: Text(badge!, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: AppColors.primary)),
            )
          else if (optional)
            Text(context.tr('اختياري', 'Optional'), style: AppText.caption.copyWith(fontSize: 11)),
        ]),
        const SizedBox(height: 12),
        child,
      ]),
    );
  }
}

/// A landmark to pick: a small photo with its name; picked = teal frame and a check
class _PlaceTile extends StatelessWidget {
  final String name;
  final String image;
  final bool selected;
  final VoidCallback onTap;
  const _PlaceTile({required this.name, required this.image, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      label: name,
      child: Pressable(
        scale: 0.95,
        child: GestureDetector(
          onTap: onTap,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            padding: EdgeInsets.all(selected ? 3 : 0),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              color: selected ? AppColors.primary : Colors.transparent,
            ),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(selected ? 13 : 16),
              child: Stack(fit: StackFit.expand, children: [
                DelniImage(image, fallbackIcon: Icons.account_balance_rounded),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, stops: [0.35, 1], colors: [Colors.transparent, Color(0xD90B1424)]),
                  ),
                ),
                PositionedDirectional(
                  start: 8,
                  end: 8,
                  bottom: 7,
                  child: Text(name, maxLines: 2, overflow: TextOverflow.ellipsis,
                      style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w800, height: 1.25)),
                ),
                PositionedDirectional(
                  top: 6,
                  end: 6,
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 220),
                    width: 22,
                    height: 22,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: selected ? AppColors.primary : Colors.white.withValues(alpha: 0.85),
                      border: Border.all(color: Colors.white, width: 1.5),
                    ),
                    child: Icon(selected ? Icons.check_rounded : Icons.add_rounded, size: 14, color: selected ? Colors.white : AppColors.primary),
                  ),
                ),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}

/// The start date as a big readable tile; tap to open the calendar
class _DateTile extends StatelessWidget {
  final DateTime? date;
  final VoidCallback onTap;
  final String hint;
  const _DateTile({required this.date, required this.onTap, required this.hint});

  @override
  Widget build(BuildContext context) {
    final d = date;
    return Pressable(
      scale: 0.98,
      child: Material(
        color: d == null ? AppColors.sand : AppColors.primarySoft,
        borderRadius: BorderRadius.circular(AppRadius.md),
        child: InkWell(
          borderRadius: BorderRadius.circular(AppRadius.md),
          onTap: onTap,
          child: Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(AppRadius.md),
              border: Border.all(color: d == null ? AppColors.border : AppColors.primary.withValues(alpha: 0.4)),
            ),
            child: Row(children: [
              Container(
                width: 50,
                height: 54,
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12), boxShadow: AppShadows.card),
                child: d == null
                    ? const Icon(Icons.event_rounded, color: AppColors.primary)
                    : Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                        Text('${d.day}', style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: AppColors.primary, height: 1.1)),
                        Text(context.date(isoDate(d)).split(' ').skip(1).take(1).join(),
                            maxLines: 1, style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: AppColors.mutedText)),
                      ]),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(d == null ? context.tr('اختر تاريخ البدء', 'Choose the start date') : context.date(isoDate(d)),
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w900, color: AppColors.navy)),
                  const SizedBox(height: 2),
                  Text(hint, style: AppText.caption.copyWith(fontSize: 11.5)),
                ]),
              ),
              const Icon(Icons.chevron_right_rounded, color: AppColors.mutedText),
            ]),
          ),
        ),
      ),
    );
  }
}

/// The bottom bar: what the trip looks like so far, and the send button
class _SummaryBar extends StatelessWidget {
  final String summary;
  final bool ready;
  final String? error;
  final bool sending;
  final VoidCallback onSend;
  const _SummaryBar({required this.summary, required this.ready, required this.error, required this.sending, required this.onSend});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.fromLTRB(Gap.page, 10, Gap.page, 10 + MediaQuery.of(context).padding.bottom),
      decoration: BoxDecoration(
        color: Colors.white,
        boxShadow: [BoxShadow(color: AppColors.navy.withValues(alpha: 0.08), blurRadius: 18, offset: const Offset(0, -4))],
      ),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        if (error != null) ...[InlineMessage(text: error!), const SizedBox(height: 8)],
        Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
              Text(context.tr('رحلتك', 'Your trip'), style: AppText.caption.copyWith(fontSize: 11)),
              const SizedBox(height: 2),
              Text(summary, maxLines: 2, overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: AppColors.navy, height: 1.35)),
            ]),
          ),
          const SizedBox(width: 10),
          AnimatedOpacity(
            duration: const Duration(milliseconds: 200),
            opacity: 1,
            child: SizedBox(
              width: 150,
              child: AppButton(label: context.tr('أرسل الطلب', 'Send request'), icon: Icons.send_rounded, loading: sending, onPressed: onSend),
            ),
          ),
        ]),
      ]),
    );
  }
}

class _CounterRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String valueLabel;
  final VoidCallback? onMinus;
  final VoidCallback? onPlus;

  const _CounterRow({required this.icon, required this.label, required this.valueLabel, this.onMinus, this.onPlus});

  @override
  Widget build(BuildContext context) {
    Widget btn(IconData i, VoidCallback? onTap) => Material(
          color: onTap == null ? AppColors.muted : AppColors.primarySoft,
          shape: const CircleBorder(),
          child: InkResponse(
            onTap: onTap,
            radius: 20,
            child: SizedBox(
              width: 32,
              height: 32,
              child: Icon(i, size: 18, color: onTap == null ? AppColors.mutedText : AppColors.primary, semanticLabel: i == Icons.add_rounded ? context.tr('زيادة', 'Increase') : context.tr('إنقاص', 'Decrease')),
            ),
          ),
        );
    return Container(
      padding: const EdgeInsets.fromLTRB(10, 10, 10, 10),
      decoration: BoxDecoration(color: AppColors.sand, borderRadius: BorderRadius.circular(AppRadius.md), border: Border.all(color: AppColors.border)),
      child: Column(children: [
        Row(children: [
          Icon(icon, size: 16, color: AppColors.primary),
          const SizedBox(width: 6),
          Text(label, style: AppText.caption.copyWith(fontSize: 11.5, fontWeight: FontWeight.w700)),
        ]),
        const SizedBox(height: 8),
        Row(children: [
          btn(Icons.remove_rounded, onMinus),
          Expanded(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 200),
              transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
              child: Text(valueLabel, key: ValueKey(valueLabel), textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: AppColors.navy)),
            ),
          ),
          btn(Icons.add_rounded, onPlus),
        ]),
      ]),
    );
  }
}

class _GuideOption extends StatelessWidget {
  final String name;
  final String? avatar;
  final bool selected;
  final VoidCallback onTap;

  const _GuideOption({required this.name, this.avatar, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsetsDirectional.only(end: 10),
      child: Pressable(scale: 0.98, child: InkWell(
        borderRadius: BorderRadius.circular(AppRadius.md),
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          width: 92,
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: selected ? AppColors.primarySoft : Colors.white,
            borderRadius: BorderRadius.circular(AppRadius.md),
            border: Border.all(color: selected ? AppColors.primary : AppColors.border, width: selected ? 1.6 : 1),
          ),
          child: Column(
            children: [
              avatar == null
                  ? const CircleAvatar(radius: 24, backgroundColor: AppColors.muted, child: Icon(Icons.shuffle_rounded, color: AppColors.primary))
                  : DelniAvatar(path: avatar, name: name, size: 48),
              const SizedBox(height: 6),
              Text(name, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.label.copyWith(fontSize: 11.5)),
            ],
          ),
        ),
      )),
    );
  }
}


/// One of the two departure cities, as a tappable card that fills with the brand colour when chosen.
class _DepartureChoice extends StatelessWidget {
  final String title;
  final String sub;
  final bool selected;
  final VoidCallback onTap;

  const _DepartureChoice({required this.title, required this.sub, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      selected: selected,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(AppRadius.md),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            curve: Curves.easeOutCubic,
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
            decoration: BoxDecoration(
              color: selected ? AppColors.primary : Colors.white,
              borderRadius: BorderRadius.circular(AppRadius.md),
              border: Border.all(color: selected ? AppColors.primary : AppColors.border),
              boxShadow: selected
                  ? [BoxShadow(color: AppColors.primary.withValues(alpha: .28), blurRadius: 14, offset: const Offset(0, 6))]
                  : const [],
            ),
            child: Row(
              children: [
                Icon(selected ? Icons.check_circle_rounded : Icons.trip_origin_rounded, size: 20, color: selected ? Colors.white : AppColors.primary),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: selected ? Colors.white : AppColors.navy)),
                      Text(sub, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: selected ? Colors.white70 : AppColors.mutedText)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
