import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/motion.dart';

/// «هل يكفي مصروفك؟», the same planner as the platform (src/lib/budget.ts + BudgetPlanner.tsx):
/// the tourist says how much money they will carry and for how many people, answers eight short steps
/// (money, trip, style, getting around, stay, food, experiences, shopping), and we tell them whether it is
/// enough, how much is missing or left, where the money goes, and how to save or what to add.
/// Prices are typical 2026 estimates for Libya in dinars, kept equal to the platform's.
Future<void> openBudgetPlanner(
  BuildContext context, {
  String tripTitle = '',
  double seatPrice = 0,
  int days = 1,
  int stations = 3,
  bool hotelIncluded = false,
  int? budget,
  int? adults,
}) {
  return Navigator.of(context).push(MaterialPageRoute(
    builder: (_) => BudgetPlannerScreen(
      tripTitle: tripTitle,
      seatPrice: seatPrice,
      days: days,
      stations: stations,
      hotelIncluded: hotelIncluded,
      budget: budget,
      adults: adults,
    ),
  ));
}

/// The home page's quick check (same prices and rules as the planner): what a trip of [days] days for
/// [people] adults usually costs at a [level] ('economy' / 'balanced' / 'comfort'), with the 10% reserve.
int quickTripCost({required int people, required int days, String level = 'balanced'}) {
  final a = _A(tripTitle: '', seatPrice: 0, days: days < 1 ? 1 : days, stations: (days < 1 ? 1 : days) * 2, hotelIncluded: false)
    ..adults = people < 1 ? 1 : people
    ..meals = {'breakfast', 'lunch', 'dinner'}
    ..transport = days > 1 ? 'taxi' : 'none'
    ..activities = 'low'
    ..cafe = 'mid';
  switch (level) {
    case 'economy':
      a
        ..room = 'economy'
        ..mealLevel = 'popular'
        ..cafe = 'low'
        ..activities = 'none'
        ..gifts = 'low';
    case 'comfort':
      a
        ..room = 'vip'
        ..mealLevel = 'fine'
        ..cafe = 'high'
        ..activities = 'mid'
        ..gifts = 'mid'
        ..transport = 'car';
  }
  final e = _estimate(a);
  return e.total + e.reserve;
}

/* ------------------------------------------------------------------ prices ------------------------------------------------------------------ */

class _P {
  static const room = {'economy': 150, 'standard': 280, 'vip': 650, 'camp': 220};
  static const meal = {
    'breakfast': {'popular': 12, 'mid': 25, 'fine': 55},
    'lunch': {'popular': 30, 'mid': 60, 'fine': 130},
    'dinner': {'popular': 30, 'mid': 70, 'fine': 150},
  };
  static const ticketLocal = 10, ticketForeign = 25;
  static const cafe = {'none': 0, 'low': 10, 'mid': 25, 'high': 45};
  static const transport = {'none': 0, 'taxi': 45, 'car': 210};
  static const gifts = {'none': 0, 'low': 60, 'mid': 180, 'high': 400};
  static const shop = {'crafts': 90, 'clothes': 160, 'sweets': 60, 'perfume': 70, 'silver': 220};
  static const shopLevel = {'none': 0.0, 'low': 0.6, 'mid': 1.0, 'high': 1.8};
  static const arrival = {'here': 0, 'road': 70, 'air': 460};
  static const guide = 250;
  static const sim = 30;
  static const activities = {'none': 0, 'low': 30, 'mid': 80, 'high': 160};
  static const childShare = 0.6;
}

const _stylePresets = {
  'saver': {'room': 'economy', 'meal': 'popular', 'cafe': 'low', 'gifts': 'low', 'act': 'none'},
  'balanced': {'room': 'standard', 'meal': 'mid', 'cafe': 'low', 'gifts': 'low', 'act': 'low'},
  'comfort': {'room': 'vip', 'meal': 'fine', 'cafe': 'mid', 'gifts': 'mid', 'act': 'mid'},
};

const _lineMeta = {
  'trip': ('مقاعد الرحلة', 'Trip seats', Color(0xFF00736F), Icons.confirmation_number_rounded),
  'arrival': ('الوصول والعودة', 'Getting there', Color(0xFF334155), Icons.flight_takeoff_rounded),
  'hotel': ('الإقامة', 'Stay', Color(0xFF0B4F57), Icons.hotel_rounded),
  'food': ('الوجبات', 'Meals', Color(0xFFD96B27), Icons.restaurant_rounded),
  'tickets': ('تذاكر المحطات', 'Tickets', Color(0xFFB45309), Icons.account_balance_rounded),
  'cafe': ('المقاهي والمشروبات', 'Cafés', Color(0xFF9A3412), Icons.local_cafe_rounded),
  'activities': ('الأنشطة والتجارب', 'Activities', Color(0xFF0E7490), Icons.kayaking_rounded),
  'guide': ('مرشد سياحي خاص', 'Private guide', Color(0xFF15803D), Icons.badge_rounded),
  'transport': ('التنقل داخل المدن', 'Local transport', Color(0xFF0369A1), Icons.local_taxi_rounded),
  'gifts': ('التسوق والهدايا', 'Shopping', Color(0xFF7C3AED), Icons.shopping_bag_rounded),
  'sim': ('شريحة الاتصال', 'SIM card', Color(0xFF64748B), Icons.sim_card_rounded),
};

const _shopLabels = {
  'crafts': ('حرف يدوية', 'Crafts', 'فخار، سجاد، جلود', Icons.palette_rounded),
  'clothes': ('ملابس تقليدية', 'Traditional clothes', 'جرد، فرملة، بدلة عربية', Icons.checkroom_rounded),
  'sweets': ('تمور وحلويات', 'Dates & sweets', 'تمر، مقروض، غريبة', Icons.cookie_rounded),
  'perfume': ('عطور وبخور', 'Perfume & incense', 'بخور، عود، عطور', Icons.local_fire_department_rounded),
  'silver': ('فضة ومجوهرات', 'Silver jewellery', 'حلي فضة تقليدية', Icons.diamond_rounded),
};

int _r10(num n) => (n / 10).round() * 10;

/// Rooms for the stay: two adults a room, and no more than three people in a room with the children.
int roomsFor(int adults, int children) {
  final byAdults = (adults / 2).ceil(), byAll = ((adults + children) / 3).ceil();
  return [1, byAdults, byAll].reduce((x, y) => x > y ? x : y);
}

/// Taxis (4 seats) or rented cars (5 seats) the group needs at the same time.
int vehiclesFor(String transport, int people) {
  if (transport == 'none') return 0;
  final n = (people / (transport == 'car' ? 5 : 4)).ceil();
  return n < 1 ? 1 : n;
}
String _fmt(num n) {
  final s = n.round().abs().toString();
  final b = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
    b.write(s[i]);
  }
  return (n < 0 ? '-' : '') + b.toString();
}

/* ------------------------------------------------------------------ answers ------------------------------------------------------------------ */

class _A {
  String tripTitle;
  double seatPrice;
  bool hotelIncluded;
  int days;
  int adults = 2, children = 0;
  bool foreign = false;
  String hotel = 'no'; // yes / no / included
  int nights = 0;
  String room = 'standard';
  Set<String> meals = {'lunch'};
  String mealLevel = 'mid';
  int stations;
  String tickets = 'all';
  String cafe = 'low';
  String transport = 'none';
  String gifts = 'low';
  bool sim = false;
  String activities = 'none';
  bool tripPaid = false;
  int budget = 1000;
  String style = 'balanced';
  String priority = 'experiences';
  double reserve = 0.1;
  String payment = 'cash';
  String arrival = 'here';
  int guideDays = 0;
  Set<String> shop = {'crafts', 'sweets'};

  _A({required this.tripTitle, required this.seatPrice, required this.days, required this.stations, required this.hotelIncluded}) {
    if (days > 1) {
      hotel = hotelIncluded ? 'included' : 'yes';
      nights = days - 1;
    }
  }

  _A copy() {
    final c = _A(tripTitle: tripTitle, seatPrice: seatPrice, days: days, stations: stations, hotelIncluded: hotelIncluded)
      ..adults = adults
      ..children = children
      ..foreign = foreign
      ..hotel = hotel
      ..nights = nights
      ..room = room
      ..meals = {...meals}
      ..mealLevel = mealLevel
      ..tickets = tickets
      ..cafe = cafe
      ..transport = transport
      ..gifts = gifts
      ..sim = sim
      ..activities = activities
      ..tripPaid = tripPaid
      ..budget = budget
      ..style = style
      ..priority = priority
      ..reserve = reserve
      ..payment = payment
      ..arrival = arrival
      ..guideDays = guideDays
      ..shop = {...shop};
    return c;
  }
}

class _Line {
  final String key;
  final int value;
  final String detail;
  const _Line(this.key, this.value, this.detail);
}

class _Est {
  final List<_Line> lines;
  final int total, reserve, people;
  const _Est(this.lines, this.total, this.reserve, this.people);
}

_Est _estimate(_A a) {
  final people = a.adults + a.children;
  final eaters = a.adults + a.children * _P.childShare;
  final rooms = roomsFor(a.adults, a.children);
  final vehicles = vehiclesFor(a.transport, people);
  final forPeople = people > 1 ? ' لـ $people أشخاص' : '';
  final nights = a.hotel == 'yes' ? a.nights : 0;
  final ticketStations = a.tickets == 'all' ? a.stations : a.tickets == 'some' ? (a.stations / 2).ceil() : 0;
  final ticketPrice = a.foreign ? _P.ticketForeign : _P.ticketLocal;
  final picked = ['breakfast', 'lunch', 'dinner'].where(a.meals.contains).toList();
  final perMeal = picked.fold<int>(0, (s, m) => s + _P.meal[m]![a.mealLevel]!);
  final shopPicked = _P.shop.keys.where(a.shop.contains).toList();
  final shopValue = shopPicked.isEmpty
      ? _P.gifts[a.gifts]! * a.adults
      : shopPicked.fold<int>(0, (s, k) => s + _P.shop[k]!) * _P.shopLevel[a.gifts]! * a.adults;
  final guideDays = a.guideDays.clamp(0, a.days);
  final raw = <String, (num, String)>{
    'trip': (a.tripPaid ? 0 : a.seatPrice * people, a.tripTitle.isNotEmpty ? '$people مقعد × ${_fmt(a.seatPrice)} د.ل' : ''),
    'arrival': (_P.arrival[a.arrival]! * eaters, a.arrival == 'air' ? 'طيران داخلي ذهاباً وعودة' : a.arrival == 'road' ? 'حافلة أو سيارة بين المدن' : ''),
    'hotel': (_P.room[a.room]! * rooms * nights, nights > 0 ? '$nights ليلة × $rooms ${rooms == 1 ? 'غرفة' : 'غرف'} × ${_P.room[a.room]} د.ل$forPeople' : ''),
    'food': (perMeal * eaters * a.days, picked.isNotEmpty ? '${picked.length} ${picked.length == 1 ? 'وجبة' : 'وجبات'} يومياً × ${a.days} ${a.days == 1 ? 'يوم' : 'أيام'}$forPeople' : ''),
    'tickets': (ticketPrice * ticketStations * (a.adults + a.children * 0.5), ticketStations > 0 ? '$ticketStations محطة × $ticketPrice د.ل للشخص' : ''),
    'cafe': (_P.cafe[a.cafe]! * people * a.days, ''),
    'activities': (_P.activities[a.activities]! * eaters * a.days, ''),
    'guide': (_P.guide * guideDays, guideDays > 0 ? '$guideDays يوم × ${_P.guide} د.ل للمجموعة' : ''),
    'transport': (_P.transport[a.transport]! * vehicles * a.days, a.transport == 'car' ? 'إيجار ${vehicles == 1 ? 'سيارة' : '$vehicles سيارات'} مع الوقود$forPeople' : a.transport == 'taxi' ? 'سيارات أجرة${vehicles > 1 ? ' ($vehicles سيارات معاً)' : ''}$forPeople' : ''),
    'gifts': (shopValue, shopPicked.isNotEmpty && a.gifts != 'none' ? shopPicked.map((k) => _shopLabels[k]!.$1).join('، ') : ''),
    'sim': (a.sim ? _P.sim * a.adults : 0, ''),
  };
  final lines = [
    for (final e in raw.entries)
      if (_r10(e.value.$1) > 0) _Line(e.key, _r10(e.value.$1), e.value.$2),
  ]..sort((x, y) => y.value.compareTo(x.value));
  final total = lines.fold<int>(0, (s, l) => s + l.value);
  return _Est(lines, total, _r10(total * a.reserve), people);
}

List<(String, int)> _savingTips(_A a) {
  final base = _estimate(a).total;
  (String, int)? tryIt(void Function(_A) change, String text) {
    final c = a.copy();
    change(c);
    final saves = base - _estimate(c).total;
    return saves >= 20 ? (text, saves) : null;
  }

  final tips = [
    if (a.hotel == 'yes' && a.room == 'vip') tryIt((c) => c.room = 'standard', 'غرفة عادية بدل الفندق الفاخر'),
    if (a.hotel == 'yes' && a.room == 'standard') tryIt((c) => c.room = 'economy', 'فندق اقتصادي بدل العادي'),
    if (a.mealLevel == 'fine') tryIt((c) => c.mealLevel = 'mid', 'مطاعم متوسطة بدل الفاخرة'),
    if (a.mealLevel == 'mid') tryIt((c) => c.mealLevel = 'popular', 'الأكل في المطاعم الشعبية'),
    if (a.transport == 'car') tryIt((c) => c.transport = 'taxi', 'سيارات الأجرة بدل إيجار سيارة'),
    if (a.gifts == 'high') tryIt((c) => c.gifts = 'mid', 'مشتريات أقل'),
    if (a.cafe == 'high') tryIt((c) => c.cafe = 'mid', 'مقاهٍ أقل'),
    if (a.activities == 'high') tryIt((c) => c.activities = 'mid', 'أنشطة أقل كلفة'),
    if (a.hotel == 'yes' && a.nights > 1) tryIt((c) => c.nights = a.nights - 1, 'ليلة أقل في الفندق'),
    if (a.tickets == 'all' && a.stations > 2) tryIt((c) => c.tickets = 'some', 'تذاكر بعض المحطات فقط'),
    if (a.arrival == 'air') tryIt((c) => c.arrival = 'road', 'السفر براً بدل الطيران'),
    if (a.guideDays > 1) tryIt((c) => c.guideDays = (a.guideDays / 2).floor().clamp(1, 99), 'مرشد خاص لنصف الأيام'),
  ].whereType<(String, int)>().toList()
    ..sort((x, y) => y.$2.compareTo(x.$2));
  return tips.take(3).toList();
}

List<(String, int)> _upgradeIdeas(_A a, int left) {
  if (left <= 0) return const [];
  final base = _estimate(a).total;
  (String, int)? tryIt(void Function(_A) change, String text) {
    final c = a.copy();
    change(c);
    final costs = _estimate(c).total - base;
    return costs >= 20 && costs <= left ? (text, costs) : null;
  }

  final ideas = [
    if (a.hotel == 'yes' && a.room == 'economy') tryIt((c) => c.room = 'standard', 'فندق عادي بدل الاقتصادي'),
    if (a.hotel == 'yes' && a.room == 'standard') tryIt((c) => c.room = 'vip', 'فندق فاخر بدل العادي'),
    if (a.mealLevel == 'popular') tryIt((c) => c.mealLevel = 'mid', 'مطاعم متوسطة بدل الشعبية'),
    if (a.mealLevel == 'mid') tryIt((c) => c.mealLevel = 'fine', 'عشاء في مطاعم راقية'),
    if (a.activities == 'none') tryIt((c) => c.activities = 'low', 'نشاط بسيط كل يوم (قارب، جولة…)'),
    if (a.activities == 'low') tryIt((c) => c.activities = 'mid', 'تجارب أكثر في الرحلة'),
    if (a.gifts != 'high') tryIt((c) => c.gifts = a.gifts == 'none' ? 'low' : a.gifts == 'low' ? 'mid' : 'high', 'هدايا أكثر لمن تحب'),
    if (a.guideDays == 0) tryIt((c) => c.guideDays = 1, 'يوم مع مرشد سياحي خاص من دلّني'),
  ].whereType<(String, int)>().toList()
    ..sort((x, y) => x.$2.compareTo(y.$2));
  return ideas.take(3).toList();
}

List<String> _advice(_A a, int left) {
  const pr = {
    'stay': 'أولويتك النوم المريح: إن ضاق المبلغ فوفّر من الأكل والهدايا قبل الفندق.',
    'food': 'أولويتك الأكل: جرّب مطعماً شعبياً في الغداء ومطعماً أفضل في العشاء لتتذوق الاثنين.',
    'experiences': 'أولويتك التجارب: احجز الأنشطة مبكراً، فالأسعار في نهاية الأسبوع أعلى.',
    'gifts': 'أولويتك الهدايا: اترك شراءها لآخر يوم حتى تعرف كم بقي معك.',
  };
  return [
    pr[a.priority]!,
    a.payment != 'card'
        ? 'الدفع النقدي هو الأشيع في ليبيا: قسّم المبلغ بين محفظتين، واحمل فئات صغيرة للمقاهي والتاكسي.'
        : 'البطاقات لا تُقبل في كل مكان: احمل نقداً يكفي يومين على الأقل.',
    if (a.reserve == 0) 'لم تترك احتياطاً: نقترح 10% على الأقل للطوارئ.',
    if (a.arrival == 'air') 'احجز الطيران الداخلي قبل أسبوعين على الأقل، فالسعر يرتفع قرب موعد السفر.',
    if (a.shop.contains('sweets') && a.gifts != 'none') 'التمور والحلويات أرخص في الأسواق الشعبية منها قرب الأماكن السياحية.',
    if (left > 0 && a.days > 1) 'حدّد مصروفاً يومياً ولا تتجاوزه؛ ما يفضل من يوم يُضاف لليوم التالي.',
  ].take(5).toList();
}

/* ------------------------------------------------------------------ screen ------------------------------------------------------------------ */

class BudgetPlannerScreen extends StatefulWidget {
  final String tripTitle;
  final double seatPrice;
  final int days;
  final int stations;
  final bool hotelIncluded;
  /// From the home page's quick check: the amount and number of adults already chosen there
  final int? budget;
  final int? adults;
  const BudgetPlannerScreen({super.key, this.tripTitle = '', this.seatPrice = 0, this.days = 1, this.stations = 3, this.hotelIncluded = false, this.budget, this.adults});

  @override
  State<BudgetPlannerScreen> createState() => _BudgetPlannerScreenState();
}

const _steps = [
  ('المصروف', 'Money', Icons.account_balance_wallet_rounded),
  ('الرحلة', 'Trip', Icons.explore_rounded),
  ('الأسلوب', 'Style', Icons.speed_rounded),
  ('التنقل', 'Getting around', Icons.directions_bus_rounded),
  ('الإقامة', 'Stay', Icons.bed_rounded),
  ('الأكل', 'Food', Icons.restaurant_rounded),
  ('التجارب', 'Experiences', Icons.account_balance_rounded),
  ('التسوق', 'Shopping', Icons.shopping_bag_rounded),
];

class _BudgetPlannerScreenState extends State<BudgetPlannerScreen> {
  late _A a = _fresh();
  int _step = 0;
  int _dir = 1;
  bool _done = false;
  late final _amount = TextEditingController(text: '${a.budget}');

  _A _fresh() => _A(
        tripTitle: widget.tripTitle,
        seatPrice: widget.seatPrice,
        days: widget.days < 1 ? 1 : widget.days,
        stations: widget.stations < 0 ? 0 : widget.stations,
        hotelIncluded: widget.hotelIncluded,
      )
        ..budget = widget.budget ?? 1000
        ..adults = (widget.adults ?? 2).clamp(1, 20);

  @override
  void dispose() {
    _amount.dispose();
    super.dispose();
  }

  void _set(VoidCallback f) => setState(f);

  void _go(int d) {
    if (d == 1 && _step == _steps.length - 1) {
      setState(() => _done = true);
      return;
    }
    setState(() {
      _dir = d;
      _step = (_step + d).clamp(0, _steps.length - 1);
    });
  }

  void _jump(int i) => setState(() {
        _dir = i > _step ? 1 : -1;
        _step = i;
      });

  @override
  Widget build(BuildContext context) {
    final est = _estimate(a);
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        centerTitle: false,
        title: Text(context.tr('هل يكفي مصروفك؟', 'Is my money enough?'), style: AppText.h2),
        leading: IconButton(
          tooltip: context.tr('رجوع', 'Back'),
          icon: const Icon(Icons.arrow_back_rounded),
          onPressed: () => _done ? setState(() => _done = false) : Navigator.of(context).maybePop(),
        ),
      ),
      body: AnimatedSwitcher(
        duration: const Duration(milliseconds: 320),
        child: _done
            ? _Result(
                key: const ValueKey('result'),
                a: a,
                est: est,
                onEdit: () => setState(() {
                  _done = false;
                  _step = 0;
                }),
                onRestart: () => setState(() {
                  a = _fresh();
                  _amount.text = '${a.budget}';
                  _done = false;
                  _step = 0;
                }),
              )
            : Column(
                key: const ValueKey('steps'),
                children: [
                  _StepHeader(step: _step, onJump: _jump),
                  Expanded(
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 340),
                      switchInCurve: Curves.easeOutCubic,
                      switchOutCurve: Curves.easeInCubic,
                      transitionBuilder: (child, anim) {
                        final incoming = child.key == ValueKey(_step);
                        final dx = (incoming ? 0.12 : -0.12) * _dir * (Directionality.of(context) == TextDirection.rtl ? -1 : 1);
                        return FadeTransition(
                          opacity: anim,
                          child: SlideTransition(position: Tween(begin: Offset(dx, 0), end: Offset.zero).animate(anim), child: child),
                        );
                      },
                      child: ListView(
                        key: ValueKey(_step),
                        padding: const EdgeInsets.fromLTRB(Gap.page, 6, Gap.page, 24),
                        children: [_body(context)],
                      ),
                    ),
                  ),
                  _BottomBar(
                    step: _step,
                    total: est.total + est.reserve,
                    canNext: !(_step == 0 && a.budget <= 0),
                    onBack: () => _go(-1),
                    onNext: () => _go(1),
                  ),
                ],
              ),
      ),
    );
  }

  Widget _body(BuildContext context) {
    switch (_step) {
      case 0:
        return _money(context);
      case 1:
        return _trip(context);
      case 2:
        return _style(context);
      case 3:
        return _move(context);
      case 4:
        return _stay(context);
      case 5:
        return _food(context);
      case 6:
        return _see(context);
      default:
        return _shopStep(context);
    }
  }

  /* ---------------- steps ---------------- */

  Widget _money(BuildContext context) => _Ask(
        title: 'كم ستأخذ معك لهذه الرحلة؟',
        sub: 'اكتب المبلغ كله الذي ستحمله لكل المسافرين، ونقارنه بما ستحتاجه.',
        children: [
          Container(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 6),
            decoration: BoxDecoration(
              gradient: const LinearGradient(colors: [Color(0xFF0B4F57), AppColors.primary], begin: Alignment.topLeft, end: Alignment.bottomRight),
              borderRadius: BorderRadius.circular(22),
              boxShadow: AppShadows.glow,
            ),
            child: Column(
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Expanded(
                      child: TextField(
                        controller: _amount,
                        keyboardType: TextInputType.number,
                        inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(6)],
                        style: const TextStyle(color: Colors.white, fontSize: 34, fontWeight: FontWeight.w800, height: 1.1),
                        cursorColor: AppColors.desertSand,
                        decoration: const InputDecoration(
                          isDense: true,
                          filled: false,
                          border: InputBorder.none,
                          enabledBorder: InputBorder.none,
                          focusedBorder: InputBorder.none,
                          contentPadding: EdgeInsets.zero,
                        ),
                        onChanged: (v) => _set(() => a.budget = int.tryParse(v) ?? 0),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Text(context.tr('د.ل', 'LYD'), style: const TextStyle(color: Colors.white70, fontSize: 15, fontWeight: FontWeight.w800)),
                    ),
                  ],
                ),
                SliderTheme(
                  data: SliderTheme.of(context).copyWith(
                    activeTrackColor: AppColors.desertSand,
                    inactiveTrackColor: Colors.white24,
                    thumbColor: Colors.white,
                    overlayColor: Colors.white12,
                    trackHeight: 4,
                  ),
                  child: Slider(
                    min: 100,
                    max: 15000,
                    divisions: 298,
                    value: a.budget.clamp(100, 15000).toDouble(),
                    onChanged: (v) => _set(() {
                      a.budget = v.round();
                      _amount.text = '${a.budget}';
                    }),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final v in const [500, 1000, 2000, 3000, 5000])
              _Chip(
                label: '${_fmt(v)} د.ل',
                on: a.budget == v,
                onTap: () => _set(() {
                  a.budget = v;
                  _amount.text = '$v';
                }),
              ),
          ]),
          _Q(label: 'من يسافر؟', children: [
            _Counter(icon: Icons.person_rounded, label: 'بالغون', value: a.adults, min: 1, max: 30, onChanged: (n) => _set(() => a.adults = n)),
            const SizedBox(height: 8),
            _Counter(icon: Icons.child_care_rounded, label: 'أطفال', hint: 'تحت 12 سنة', value: a.children, min: 0, max: 20, onChanged: (n) => _set(() => a.children = n)),
          ]),
          _Q(label: 'الجنسية', hint: 'سعر التذاكر يختلف', children: [
            _PickRow(children: [
              _Pick(on: !a.foreign, icon: Icons.flag_rounded, title: 'ليبيون', sub: 'التذكرة نحو ${_P.ticketLocal} د.ل', onTap: () => _set(() => a.foreign = false)),
              _Pick(on: a.foreign, icon: Icons.public_rounded, title: 'أجانب', sub: 'التذكرة نحو ${_P.ticketForeign} د.ل', onTap: () => _set(() => a.foreign = true)),
            ]),
          ]),
        ],
      );

  Widget _trip(BuildContext context) => _Ask(
        title: a.tripTitle.isNotEmpty ? 'رحلتك مع دلّني' : 'كم ستدوم رحلتك؟',
        sub: a.tripTitle.isNotEmpty ? 'أخذنا سعر الرحلة ومدتها ومحطاتها، ويمكنك تعديل الأيام والأماكن.' : 'عدد الأيام والأماكن التي ستزورها.',
        children: [
          if (a.tripTitle.isNotEmpty) ...[
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: AppColors.border),
                boxShadow: AppShadows.card,
              ),
              child: Row(children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(color: AppColors.primarySoft, borderRadius: BorderRadius.circular(14)),
                  child: const Icon(Icons.route_rounded, color: AppColors.primary),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(a.tripTitle, maxLines: 2, overflow: TextOverflow.ellipsis, style: AppText.h3),
                    Text('${_fmt(a.seatPrice)} د.ل للمقعد · ${a.days} ${a.days == 1 ? 'يوم' : 'أيام'}', style: AppText.caption),
                  ]),
                ),
              ]),
            ),
            _Q(label: 'هل سعر الرحلة من هذا المبلغ؟', children: [
              _PickRow(children: [
                _Pick(on: !a.tripPaid, icon: Icons.account_balance_wallet_rounded, title: 'نعم، سأدفعه منه', sub: '${_fmt(a.seatPrice * (a.adults + a.children))} د.ل', onTap: () => _set(() => a.tripPaid = false)),
                _Pick(on: a.tripPaid, icon: Icons.verified_user_rounded, title: 'لا، دفعت الرحلة', sub: 'المبلغ للمصاريف فقط', onTap: () => _set(() => a.tripPaid = true)),
              ]),
            ]),
          ],
          const SizedBox(height: 14),
          _Counter(
            icon: Icons.calendar_month_rounded,
            label: 'كم يوماً؟',
            value: a.days,
            min: 1,
            max: 30,
            onChanged: (n) => _set(() {
              a.days = n;
              if (a.hotel == 'yes') a.nights = (n - 1).clamp(1, 30);
              a.guideDays = a.guideDays.clamp(0, n);
            }),
          ),
          const SizedBox(height: 8),
          _Counter(icon: Icons.account_balance_rounded, label: 'كم مكاناً ستزور؟', value: a.stations, min: 0, max: 30, onChanged: (n) => _set(() => a.stations = n)),
        ],
      );

  Widget _style(BuildContext context) {
    const styles = [
      ('saver', 'موفّر', 'أقل تكلفة', Icons.savings_rounded, Color(0xFF15803D)),
      ('balanced', 'متوازن', 'راحة بسعر معقول', Icons.balance_rounded, AppColors.primary),
      ('comfort', 'مريح', 'أفضل الخيارات', Icons.diamond_rounded, Color(0xFFB45309)),
    ];
    const priorities = [
      ('stay', 'النوم المريح', Icons.bed_rounded),
      ('food', 'الأكل', Icons.restaurant_rounded),
      ('experiences', 'التجارب', Icons.kayaking_rounded),
      ('gifts', 'الهدايا', Icons.card_giftcard_rounded),
    ];
    const payments = [
      ('cash', 'نقداً', 'الأشيع في ليبيا', Icons.payments_rounded),
      ('mixed', 'نقد وبطاقة', 'الاثنان معاً', Icons.account_balance_wallet_rounded),
      ('card', 'بطاقة', 'أغلب المصاريف', Icons.credit_card_rounded),
    ];
    return _Ask(
      title: 'كيف تحب أن تسافر؟',
      sub: 'اختيار الأسلوب يضبط لك باقي الخطوات، ويمكنك تعديل أي شيء بعده.',
      children: [
        _PickRow(children: [
          for (final s in styles)
            _Pick(
              on: a.style == s.$1,
              icon: s.$4,
              tone: s.$5,
              title: s.$2,
              sub: s.$3,
              onTap: () => _set(() {
                final p = _stylePresets[s.$1]!;
                a
                  ..style = s.$1
                  ..room = p['room']!
                  ..mealLevel = p['meal']!
                  ..cafe = p['cafe']!
                  ..gifts = p['gifts']!
                  ..activities = p['act']!;
              }),
            ),
        ]),
        _Q(label: 'لو ضاق المبلغ، على ماذا تصرف أولاً؟', children: [
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final p in priorities) _Chip(label: p.$2, icon: p.$3, on: a.priority == p.$1, onTap: () => _set(() => a.priority = p.$1)),
          ]),
        ]),
        _Q(label: 'احتياط للطوارئ', hint: 'نوصي بـ 10%', children: [
          _Segmented(
            options: const [('0', 'بدون'), ('0.05', '5%'), ('0.1', '10%'), ('0.15', '15%')],
            value: '${a.reserve}'.replaceAll(RegExp(r'\.0$'), ''),
            onChanged: (v) => _set(() => a.reserve = double.parse(v)),
          ),
        ]),
        _Q(label: 'كيف ستدفع غالباً؟', children: [
          _PickRow(children: [
            for (final p in payments) _Pick(on: a.payment == p.$1, icon: p.$4, title: p.$2, sub: p.$3, onTap: () => _set(() => a.payment = p.$1)),
          ]),
        ]),
      ],
    );
  }

  Widget _move(BuildContext context) => _Ask(
        title: 'كيف تصل وتتنقل؟',
        sub: 'الوصول إلى مدينة الانطلاق والعودة منها، والتنقل داخل المدن خارج برنامج الرحلة.',
        children: [
          _Q(label: 'كيف تصل إلى مدينة الانطلاق؟', hint: 'ذهاباً وعودة', children: [
            _PickRow(children: [
              _Pick(on: a.arrival == 'here', icon: Icons.location_on_rounded, title: 'أنا فيها', sub: 'أسكن هناك', onTap: () => _set(() => a.arrival = 'here')),
              _Pick(on: a.arrival == 'road', icon: Icons.directions_bus_rounded, title: 'براً', sub: 'نحو ${_P.arrival['road']} د.ل', onTap: () => _set(() => a.arrival = 'road')),
              _Pick(on: a.arrival == 'air', icon: Icons.flight_rounded, title: 'جواً', sub: 'نحو ${_P.arrival['air']} د.ل', onTap: () => _set(() => a.arrival = 'air')),
            ]),
          ]),
          _Q(label: 'كيف ستتنقل داخل المدن؟', hint: vehiclesFor(a.transport, a.adults + a.children) > 1 ? 'مجموعتك تحتاج ${vehiclesFor(a.transport, a.adults + a.children)} سيارات معاً' : null, children: [
            _PickRow(children: [
              _Pick(on: a.transport == 'none', icon: Icons.verified_user_rounded, title: 'لا أحتاج', sub: 'حافلة الرحلة تكفي', onTap: () => _set(() => a.transport = 'none')),
              _Pick(on: a.transport == 'taxi', icon: Icons.local_taxi_rounded, title: 'سيارة أجرة', sub: 'نحو ${_P.transport['taxi']} د.ل يومياً', onTap: () => _set(() => a.transport = 'taxi')),
              _Pick(on: a.transport == 'car', icon: Icons.directions_car_rounded, title: 'إيجار سيارة', sub: 'نحو ${_P.transport['car']} د.ل يومياً', onTap: () => _set(() => a.transport = 'car')),
            ]),
          ]),
          _Q(label: 'شريحة اتصال وإنترنت', children: [
            _PickRow(children: [
              _Pick(on: a.sim, icon: Icons.sim_card_rounded, title: 'نعم، أحتاج', sub: 'نحو ${_P.sim} د.ل للشخص', onTap: () => _set(() => a.sim = true)),
              _Pick(on: !a.sim, icon: Icons.wifi_off_rounded, title: 'لا، عندي', sub: 'لن نحسبها', onTap: () => _set(() => a.sim = false)),
            ]),
          ]),
        ],
      );

  Widget _stay(BuildContext context) {
    const rooms = [
      ('economy', 'فندق اقتصادي', Icons.bed_rounded),
      ('standard', 'فندق عادي', Icons.hotel_rounded),
      ('vip', 'فندق فاخر', Icons.workspace_premium_rounded),
      ('camp', 'مخيم صحراوي', Icons.cabin_rounded),
    ];
    return _Ask(
      title: 'أين ستنام؟',
      sub: 'نحسب لـ ${a.adults + a.children} ${a.adults + a.children == 1 ? 'شخص' : 'أشخاص'} ${roomsFor(a.adults, a.children)} ${roomsFor(a.adults, a.children) == 1 ? 'غرفة' : 'غرف'}: غرفة لكل بالغَين، وثلاثة على الأكثر في الغرفة مع الأطفال. المخيم الصحراوي مناسب لرحلات الجنوب.',
      children: [
        _PickRow(children: [
          _Pick(on: a.hotel == 'no', icon: Icons.home_rounded, title: 'لا أحتاج', sub: 'أعود في يومي', onTap: () => _set(() {
                a.hotel = 'no';
                a.nights = 0;
              })),
          if (a.hotelIncluded)
            _Pick(on: a.hotel == 'included', icon: Icons.verified_rounded, title: 'مع الرحلة', sub: 'الفندق مشمول', onTap: () => _set(() => a.hotel = 'included')),
        ]),
        const SizedBox(height: 8),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          childAspectRatio: 1.55,
          children: [
            for (final r in rooms)
              _Pick(
                on: a.hotel == 'yes' && a.room == r.$1,
                icon: r.$3,
                tone: r.$1 == 'vip' ? const Color(0xFFB45309) : null,
                title: r.$2,
                sub: 'نحو ${_P.room[r.$1]} د.ل لليلة',
                onTap: () => _set(() {
                  a.hotel = 'yes';
                  a.room = r.$1;
                  a.nights = a.nights > 0 ? a.nights : (a.days - 1).clamp(1, 30);
                }),
              ),
          ],
        ),
        if (a.hotel == 'yes') ...[
          const SizedBox(height: 12),
          _Counter(icon: Icons.nights_stay_rounded, label: 'كم ليلة؟', value: a.nights, min: 1, max: 30, onChanged: (n) => _set(() => a.nights = n)),
        ],
      ],
    );
  }

  Widget _food(BuildContext context) {
    const levels = [('popular', 'شعبي', 'بازين، كسكسي، شاورما'), ('mid', 'متوسط', 'مطاعم عائلية'), ('fine', 'راقٍ', 'مطاعم فاخرة')];
    const meals = [('breakfast', 'فطور', Icons.free_breakfast_rounded), ('lunch', 'غداء', Icons.lunch_dining_rounded), ('dinner', 'عشاء', Icons.dinner_dining_rounded)];
    const cafes = [('none', 'لا'), ('low', 'مرة في اليوم'), ('mid', 'مرتين'), ('high', 'كثيراً')];
    return _Ask(
      title: 'كيف تحب أن تأكل؟',
      sub: 'الأسعار للبالغ، والطفل نحو نصف الوجبة. لا نحسب الوجبات المشمولة في الرحلة.',
      children: [
        _PickRow(children: [
          for (final l in levels)
            _Pick(on: a.mealLevel == l.$1, icon: Icons.restaurant_menu_rounded, title: l.$2, sub: '${l.$3}\nغداء نحو ${_P.meal['lunch']![l.$1]} د.ل', onTap: () => _set(() => a.mealLevel = l.$1)),
        ]),
        _Q(label: 'أي الوجبات ستأكلها خارج الرحلة كل يوم؟', children: [
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final m in meals)
              _Chip(
                label: m.$2,
                icon: m.$3,
                on: a.meals.contains(m.$1),
                onTap: () => _set(() => a.meals.contains(m.$1) ? a.meals.remove(m.$1) : a.meals.add(m.$1)),
              ),
          ]),
        ]),
        _Q(label: 'المقاهي والمشروبات', children: [
          _Segmented(options: [for (final c in cafes) (c.$1, c.$2)], value: a.cafe, onChanged: (v) => _set(() => a.cafe = v)),
        ]),
      ],
    );
  }

  Widget _see(BuildContext context) {
    const acts = [('none', 'لا', 'أكتفي بالمشاهدة'), ('low', 'قليلة', 'قارب، تصوير'), ('mid', 'متوسطة', 'سفاري، دراجات'), ('high', 'كثيرة', 'تخييم، بحر')];
    return _Ask(
      title: 'ماذا تحب أن ترى وتجرّب؟',
      sub: 'تذاكر الأماكن الأثرية والمتاحف، والأنشطة المدفوعة، ومرشد خاص إن أردت.',
      children: [
        _Q(label: 'تذاكر الآثار والمتاحف', hint: '${a.stations} ${a.stations == 1 ? 'مكان' : 'أماكن'} في رحلتك', children: [
          _Segmented(options: const [('all', 'كل الأماكن'), ('some', 'بعضها'), ('none', 'لا أدخل')], value: a.tickets, onChanged: (v) => _set(() => a.tickets = v)),
        ]),
        _Q(label: 'الأنشطة والتجارب', hint: 'للشخص في اليوم', children: [
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 8,
            crossAxisSpacing: 8,
            childAspectRatio: 1.7,
            children: [
              for (final x in acts)
                _Pick(
                  on: a.activities == x.$1,
                  icon: Icons.terrain_rounded,
                  title: x.$2,
                  sub: x.$1 == 'none' ? x.$3 : '${x.$3} · ${_P.activities[x.$1]} د.ل',
                  onTap: () => _set(() => a.activities = x.$1),
                ),
            ],
          ),
        ]),
        _Q(label: 'مرشد سياحي خاص من دلّني', hint: 'نحو ${_P.guide} د.ل لليوم للمجموعة', children: [
          _Counter(
            icon: Icons.badge_rounded,
            label: 'كم يوماً مع مرشد؟',
            hint: a.guideDays > 0 ? 'يشرح التاريخ ويختصر الطريق' : 'صفر يعني بدون مرشد',
            value: a.guideDays,
            min: 0,
            max: a.days,
            onChanged: (n) => _set(() => a.guideDays = n),
          ),
        ]),
      ],
    );
  }

  Widget _shopStep(BuildContext context) {
    final picked = _P.shop.keys.where(a.shop.contains).toList();
    final perAdult = picked.fold<int>(0, (s, k) => s + _P.shop[k]!) * _P.shopLevel[a.gifts]!;
    return _Ask(
      title: 'ماذا ستشتري من ليبيا؟',
      sub: 'اختر ما تنوي شراءه، ثم كم. ما لا تختاره لا نحسبه.',
      children: [
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          childAspectRatio: 1.55,
          children: [
            for (final e in _shopLabels.entries)
              _Pick(
                on: a.shop.contains(e.key),
                icon: e.value.$4,
                tone: const Color(0xFF7C3AED),
                title: e.value.$1,
                sub: e.value.$3,
                onTap: () => _set(() => a.shop.contains(e.key) ? a.shop.remove(e.key) : a.shop.add(e.key)),
              ),
          ],
        ),
        _Q(label: 'كم ستشتري؟', hint: picked.isEmpty ? null : 'للبالغ نحو ${_fmt(perAdult)} د.ل', children: [
          _Segmented(
            options: const [('none', 'لا شيء'), ('low', 'قليلاً'), ('mid', 'متوسط'), ('high', 'كثيراً')],
            value: a.gifts,
            onChanged: (v) => _set(() => a.gifts = v),
          ),
        ]),
      ],
    );
  }
}

/* ------------------------------------------------------------------ pieces ------------------------------------------------------------------ */

class _StepHeader extends StatelessWidget {
  final int step;
  final ValueChanged<int> onJump;
  const _StepHeader({required this.step, required this.onJump});

  @override
  Widget build(BuildContext context) {
    final s = _steps[step];
    return Container(
      padding: const EdgeInsets.fromLTRB(Gap.page, 4, Gap.page, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(children: [
            Text(context.tr('الخطوة ${step + 1} من ${_steps.length}', 'Step ${step + 1} of ${_steps.length}'),
                style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: AppColors.brandOrange)),
            const SizedBox(width: 8),
            Text('·  ${context.tr(s.$1, s.$2)}', style: AppText.label),
          ]),
          const SizedBox(height: 10),
          Row(
            children: [
              for (var i = 0; i < _steps.length; i++) ...[
                if (i > 0)
                  Expanded(
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 400),
                      height: 3,
                      decoration: BoxDecoration(color: i <= step ? AppColors.primary : AppColors.border, borderRadius: BorderRadius.circular(3)),
                    ),
                  ),
                Semantics(
                  button: true,
                  label: context.tr(_steps[i].$1, _steps[i].$2),
                  child: GestureDetector(
                    onTap: () => onJump(i),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 300),
                      curve: Curves.easeOutCubic,
                      width: i == step ? 34 : 28,
                      height: i == step ? 34 : 28,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: i == step ? AppColors.brandOrange : i < step ? AppColors.primary : Colors.white,
                        border: Border.all(color: i <= step ? Colors.transparent : AppColors.border, width: 1.5),
                        boxShadow: i == step ? [BoxShadow(color: AppColors.brandOrange.withValues(alpha: 0.35), blurRadius: 12, offset: const Offset(0, 4))] : null,
                      ),
                      child: Icon(i < step ? Icons.check_rounded : _steps[i].$3, size: i == step ? 17 : 14, color: i <= step ? Colors.white : AppColors.mutedText),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}

class _BottomBar extends StatelessWidget {
  final int step;
  final int total;
  final bool canNext;
  final VoidCallback onBack, onNext;
  const _BottomBar({required this.step, required this.total, required this.canNext, required this.onBack, required this.onNext});

  @override
  Widget build(BuildContext context) {
    final last = step == _steps.length - 1;
    return Container(
      padding: EdgeInsets.fromLTRB(Gap.page, 12, Gap.page, 12 + MediaQuery.paddingOf(context).bottom),
      decoration: const BoxDecoration(color: Colors.white, boxShadow: AppShadows.navBar),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(context.tr('تحتاج تقريباً', 'You need about'), style: AppText.caption.copyWith(fontSize: 10.5)),
                TweenAnimationBuilder<double>(
                  tween: Tween(end: total.toDouble()),
                  duration: const Duration(milliseconds: 500),
                  curve: Curves.easeOutCubic,
                  builder: (_, v, __) => Text('${_fmt(v)} ${context.tr('د.ل', 'LYD')}',
                      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: AppColors.primary)),
                ),
              ],
            ),
          ),
          if (step > 0)
            IconButton(
              tooltip: context.tr('السابق', 'Back'),
              style: IconButton.styleFrom(backgroundColor: AppColors.muted, fixedSize: const Size(48, 48)),
              onPressed: onBack,
              icon: const Icon(Icons.arrow_back_rounded, color: AppColors.navy),
            ),
          const SizedBox(width: 8),
          Pressable(
            scale: 0.96,
            child: FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: last ? AppColors.brandOrange : AppColors.primary,
                minimumSize: const Size(0, 48),
                padding: const EdgeInsets.symmetric(horizontal: 18),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              onPressed: canNext ? onNext : null,
              child: Row(mainAxisSize: MainAxisSize.min, children: [
                Text(last ? context.tr('هل يكفي مصروفي؟', 'Is it enough?') : context.tr('التالي', 'Next'),
                    style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
                const SizedBox(width: 6),
                Icon(last ? Icons.auto_awesome_rounded : Icons.arrow_forward_rounded, size: 18),
              ]),
            ),
          ),
        ],
      ),
    );
  }
}

class _Ask extends StatelessWidget {
  final String title, sub;
  final List<Widget> children;
  const _Ask({required this.title, required this.sub, required this.children});

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(title, style: AppText.display.copyWith(fontSize: 22)),
          const SizedBox(height: 4),
          Text(sub, style: AppText.bodyMuted),
          const SizedBox(height: 16),
          ...children,
        ],
      );
}

class _Q extends StatelessWidget {
  final String label;
  final String? hint;
  final List<Widget> children;
  const _Q({required this.label, this.hint, required this.children});

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(children: [
              Flexible(child: Text(label, style: AppText.h3)),
              if (hint != null) ...[
                const SizedBox(width: 8),
                Flexible(child: Text(hint!, style: AppText.caption.copyWith(fontSize: 11), maxLines: 1, overflow: TextOverflow.ellipsis)),
              ],
            ]),
            const SizedBox(height: 10),
            ...children,
          ],
        ),
      );
}

/// A row of equal [_Pick] cards.
class _PickRow extends StatelessWidget {
  final List<Widget> children;
  const _PickRow({required this.children});

  @override
  Widget build(BuildContext context) => IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (var i = 0; i < children.length; i++) ...[
              if (i > 0) const SizedBox(width: 8),
              Expanded(child: children[i]),
            ],
          ],
        ),
      );
}

/// A choice card: icon tile, title and a short line; the chosen one lifts, takes the colour and shows a tick.
class _Pick extends StatelessWidget {
  final bool on;
  final IconData icon;
  final String title;
  final String sub;
  final Color? tone;
  final VoidCallback onTap;
  const _Pick({required this.on, required this.icon, required this.title, required this.sub, required this.onTap, this.tone});

  @override
  Widget build(BuildContext context) {
    final c = tone ?? AppColors.primary;
    return Semantics(
      button: true,
      selected: on,
      child: Pressable(
        scale: 0.96,
        child: GestureDetector(
          onTap: onTap,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 240),
            curve: Curves.easeOutCubic,
            padding: const EdgeInsets.all(11),
            decoration: BoxDecoration(
              color: on ? Color.alphaBlend(c.withValues(alpha: 0.07), Colors.white) : Colors.white,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: on ? c : AppColors.border, width: on ? 1.8 : 1.2),
              boxShadow: on ? [BoxShadow(color: c.withValues(alpha: 0.22), blurRadius: 16, offset: const Offset(0, 6), spreadRadius: -6)] : null,
            ),
            child: Stack(
              clipBehavior: Clip.none,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    AnimatedContainer(
                      duration: const Duration(milliseconds: 240),
                      width: 34,
                      height: 34,
                      decoration: BoxDecoration(color: on ? c : c.withValues(alpha: 0.1), borderRadius: BorderRadius.circular(11)),
                      child: Icon(icon, size: 18, color: on ? Colors.white : c),
                    ),
                    const SizedBox(height: 8),
                    Text(title, style: AppText.label.copyWith(fontSize: 13)),
                    const SizedBox(height: 2),
                    Text(sub, style: AppText.caption.copyWith(fontSize: 10.5, height: 1.35), maxLines: 3, overflow: TextOverflow.ellipsis),
                  ],
                ),
                PositionedDirectional(
                  top: -2,
                  end: -2,
                  child: AnimatedScale(
                    scale: on ? 1 : 0,
                    duration: const Duration(milliseconds: 220),
                    curve: Curves.easeOutBack,
                    child: Container(
                      width: 20,
                      height: 20,
                      decoration: BoxDecoration(color: c, shape: BoxShape.circle),
                      child: const Icon(Icons.check_rounded, size: 13, color: Colors.white),
                    ),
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

class _Chip extends StatelessWidget {
  final String label;
  final IconData? icon;
  final bool on;
  final VoidCallback onTap;
  const _Chip({required this.label, required this.on, required this.onTap, this.icon});

  @override
  Widget build(BuildContext context) => Pressable(
        scale: 0.95,
        child: GestureDetector(
          onTap: onTap,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
            decoration: BoxDecoration(
              color: on ? AppColors.primary : Colors.white,
              borderRadius: BorderRadius.circular(22),
              border: Border.all(color: on ? AppColors.primary : AppColors.border),
            ),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              if (icon != null) ...[Icon(icon, size: 15, color: on ? Colors.white : AppColors.primary), const SizedBox(width: 6)],
              Text(label, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w800, color: on ? Colors.white : AppColors.navy)),
            ]),
          ),
        ),
      );
}

/// A soft track with a sliding white thumb.
class _Segmented extends StatelessWidget {
  final List<(String, String)> options;
  final String value;
  final ValueChanged<String> onChanged;
  const _Segmented({required this.options, required this.value, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    final i = options.indexWhere((o) => o.$1 == value).clamp(0, options.length - 1);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    return Container(
      height: 42,
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(color: AppColors.muted, borderRadius: BorderRadius.circular(14)),
      child: LayoutBuilder(builder: (context, box) {
        final w = box.maxWidth / options.length;
        return Stack(children: [
          AnimatedPositioned(
            duration: const Duration(milliseconds: 280),
            curve: Curves.easeOutCubic,
            left: rtl ? null : w * i,
            right: rtl ? w * i : null,
            top: 0,
            bottom: 0,
            width: w,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(11),
                boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.08), blurRadius: 8, offset: const Offset(0, 2))],
              ),
            ),
          ),
          Row(children: [
            for (final o in options)
              Expanded(
                child: GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: () => onChanged(o.$1),
                  child: Center(
                    child: Text(o.$2,
                        maxLines: 1,
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: o.$1 == value ? AppColors.navy : AppColors.mutedText)),
                  ),
                ),
              ),
          ]),
        ]);
      }),
    );
  }
}

class _Counter extends StatelessWidget {
  final IconData icon;
  final String label;
  final String? hint;
  final int value, min, max;
  final ValueChanged<int> onChanged;
  const _Counter({required this.icon, required this.label, required this.value, required this.min, required this.max, required this.onChanged, this.hint});

  @override
  Widget build(BuildContext context) {
    Widget btn(IconData i, bool enabled, VoidCallback f) => IconButton(
          onPressed: enabled
              ? () {
                  HapticFeedback.selectionClick();
                  f();
                }
              : null,
          style: IconButton.styleFrom(
            backgroundColor: enabled ? AppColors.primarySoft : AppColors.muted,
            fixedSize: const Size(36, 36),
            minimumSize: const Size(36, 36),
          ),
          icon: Icon(i, size: 18, color: enabled ? AppColors.primary : AppColors.mutedText),
        );
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 8, 8, 8),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: AppColors.border)),
      child: Row(children: [
        Icon(icon, size: 20, color: AppColors.primary),
        const SizedBox(width: 10),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
            Text(label, style: AppText.label.copyWith(fontSize: 13)),
            if (hint != null) Text(hint!, style: AppText.caption.copyWith(fontSize: 10.5)),
          ]),
        ),
        btn(Icons.remove_rounded, value > min, () => onChanged(value - 1)),
        SizedBox(
          width: 38,
          child: AnimatedSwitcher(
            duration: const Duration(milliseconds: 180),
            transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
            child: Text('$value', key: ValueKey(value), textAlign: TextAlign.center, style: AppText.h2),
          ),
        ),
        btn(Icons.add_rounded, value < max, () => onChanged(value + 1)),
      ]),
    );
  }
}

/* ------------------------------------------------------------------ result ------------------------------------------------------------------ */

class _Result extends StatelessWidget {
  final _A a;
  final _Est est;
  final VoidCallback onEdit, onRestart;
  const _Result({super.key, required this.a, required this.est, required this.onEdit, required this.onRestart});

  @override
  Widget build(BuildContext context) {
    final need = est.total + est.reserve;
    final left = a.budget - need;
    final verdict = a.budget >= need ? 'enough' : a.budget >= est.total ? 'tight' : 'short';
    final missing = need - a.budget;
    final theme = {
      'enough': (
        const [Color(0xFF064E3B), Color(0xFF047857), Color(0xFF10B981)],
        Icons.trending_up_rounded,
        'مصروفك يكفي',
        'ويفضل معك نحو ${_fmt(left)} د.ل',
        'بعد كل المصاريف (${_fmt(est.total)} د.ل) واحتياط ${_fmt(est.reserve)} د.ل للطوارئ.',
      ),
      'tight': (
        const [Color(0xFF78350F), Color(0xFFB45309), Color(0xFFF59E0B)],
        Icons.shield_rounded,
        'يكفي بالكاد',
        'زِد نحو ${_fmt(missing)} د.ل لتكون مرتاحاً',
        'يغطي المصاريف (${_fmt(est.total)} د.ل) لكن لا يترك احتياطاً كافياً للطوارئ.',
      ),
      'short': (
        const [Color(0xFF7F1D1D), Color(0xFFB91C1C), Color(0xFFF97316)],
        Icons.trending_down_rounded,
        'مصروفك لا يكفي',
        'تحتاج نحو ${_fmt(missing)} د.ل إضافية',
        'المبلغ المناسب لرحلتك نحو ${_fmt(need)} د.ل، منها ${_fmt(est.reserve)} د.ل احتياطاً.',
      ),
    }[verdict]!;
    final scale = [a.budget, need, 1].reduce((x, y) => x > y ? x : y).toDouble();
    final people = est.people < 1 ? 1 : est.people;
    final tips = verdict == 'enough' ? const <(String, int)>[] : _savingTips(a);
    final ideas = verdict == 'enough' ? _upgradeIdeas(a, left) : const <(String, int)>[];
    final perDay = a.days > 1 && a.budget > 0 ? _r10((a.budget - est.reserve) / a.days) : 0;

    return ListView(
      padding: const EdgeInsets.fromLTRB(Gap.page, 6, Gap.page, 32),
      children: [
        // verdict
        Reveal(
          child: Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: LinearGradient(colors: theme.$1, begin: Alignment.topRight, end: Alignment.bottomLeft),
              borderRadius: BorderRadius.circular(26),
              boxShadow: [BoxShadow(color: theme.$1[1].withValues(alpha: 0.35), blurRadius: 30, offset: const Offset(0, 14), spreadRadius: -12)],
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Container(
                  width: 52,
                  height: 52,
                  decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.16), borderRadius: BorderRadius.circular(16)),
                  child: Icon(theme.$2, color: Colors.white, size: 28),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(theme.$3, style: const TextStyle(color: Colors.white70, fontSize: 13, fontWeight: FontWeight.w800)),
                    Text(theme.$4, style: const TextStyle(color: Colors.white, fontSize: 21, fontWeight: FontWeight.w800, height: 1.3)),
                    const SizedBox(height: 4),
                    Text(theme.$5, style: const TextStyle(color: Colors.white70, fontSize: 12, height: 1.5, fontWeight: FontWeight.w600)),
                  ]),
                ),
              ]),
              const SizedBox(height: 18),
              for (final b in [
                ('مصروفك', a.budget, Colors.white),
                ('ما تحتاجه', need, const Color(0xFFFDE68A)),
              ]) ...[
                TweenAnimationBuilder<double>(
                  tween: Tween(begin: 0, end: 1),
                  duration: const Duration(milliseconds: 1100),
                  curve: Curves.easeOutCubic,
                  builder: (_, t, __) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Row(children: [
                      Text(b.$1, style: const TextStyle(color: Colors.white70, fontSize: 12, fontWeight: FontWeight.w800)),
                      const Spacer(),
                      Text('${_fmt(b.$2 * t)} د.ل · ${_fmt(b.$2 / people)} للشخص',
                          style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w800)),
                    ]),
                    const SizedBox(height: 6),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: Container(
                        height: 12,
                        color: Colors.black.withValues(alpha: 0.2),
                        alignment: AlignmentDirectional.centerStart,
                        child: FractionallySizedBox(
                          widthFactor: (b.$2 / scale * t).clamp(0.0, 1.0),
                          child: Container(decoration: BoxDecoration(color: b.$3, borderRadius: BorderRadius.circular(8))),
                        ),
                      ),
                    ),
                  ]),
                ),
                const SizedBox(height: 10),
              ],
              if (perDay > 0)
                Text('متوسط ما يمكنك صرفه في اليوم: ${_fmt(perDay)} د.ل',
                    style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w800)),
            ]),
          ),
        ),
        const SizedBox(height: 22),
        Text('أين يذهب مصروفك؟', style: AppText.h2),
        const SizedBox(height: 10),
        for (var i = 0; i < est.lines.length; i++) Reveal(index: i, child: _LineTile(line: est.lines[i], total: est.total)),
        if (tips.isNotEmpty) ...[
          const SizedBox(height: 14),
          _ListCard(
            title: 'لتقلّل المصروف',
            icon: Icons.lightbulb_rounded,
            color: const Color(0xFF9A3412),
            bg: const Color(0xFFFFF7ED),
            rows: [for (final t in tips) (t.$1, 'توفّر ${_fmt(t.$2)} د.ل')],
            valueColor: const Color(0xFF047857),
          ),
        ],
        if (ideas.isNotEmpty) ...[
          const SizedBox(height: 14),
          _ListCard(
            title: 'بما يفضل معك تستطيع',
            icon: Icons.auto_awesome_rounded,
            color: const Color(0xFF065F46),
            bg: const Color(0xFFECFDF5),
            rows: [for (final t in ideas) (t.$1, '+${_fmt(t.$2)} د.ل')],
            valueColor: const Color(0xFF0B4F57),
          ),
        ],
        const SizedBox(height: 18),
        Text('نصائح لرحلتك', style: AppText.h2),
        const SizedBox(height: 10),
        for (final t in _advice(a, left))
          Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: const Color(0xFFF0FDFA),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0xFFCCFBF1)),
            ),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(
                width: 28,
                height: 28,
                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(9)),
                child: const Icon(Icons.tips_and_updates_rounded, size: 16, color: AppColors.primary),
              ),
              const SizedBox(width: 10),
              Expanded(child: Text(t, style: AppText.body.copyWith(fontSize: 12.5, fontWeight: FontWeight.w600))),
            ]),
          ),
        const SizedBox(height: 6),
        Text('الأرقام تقديرية حسب الأسعار المعتادة في ليبيا، وتتغيّر حسب الموسم والمدينة واختياراتك.',
            style: AppText.caption.copyWith(fontSize: 10.5)),
        const SizedBox(height: 16),
        Row(children: [
          Expanded(
            child: FilledButton.icon(
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF0B4F57),
                minimumSize: const Size(0, 48),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              ),
              onPressed: onEdit,
              icon: const Icon(Icons.edit_rounded, size: 18),
              label: const Text('عدّل إجاباتك', style: TextStyle(fontWeight: FontWeight.w800)),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: OutlinedButton.icon(
              style: OutlinedButton.styleFrom(minimumSize: const Size(0, 48), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
              onPressed: onRestart,
              icon: const Icon(Icons.restart_alt_rounded, size: 18),
              label: const Text('من جديد', style: TextStyle(fontWeight: FontWeight.w800)),
            ),
          ),
        ]),
      ],
    );
  }
}

class _LineTile extends StatelessWidget {
  final _Line line;
  final int total;
  const _LineTile({required this.line, required this.total});

  @override
  Widget build(BuildContext context) {
    final m = _lineMeta[line.key]!;
    final share = line.value / (total < 1 ? 1 : total);
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: AppColors.border)),
      child: Column(children: [
        Row(children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(color: m.$3.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(11)),
            child: Icon(m.$4, size: 18, color: m.$3),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(context.tr(m.$1, m.$2), style: AppText.label.copyWith(fontSize: 13)),
              if (line.detail.isNotEmpty) Text(line.detail, maxLines: 1, overflow: TextOverflow.ellipsis, style: AppText.caption.copyWith(fontSize: 10.5)),
            ]),
          ),
          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
            Text('${_fmt(line.value)} د.ل', style: AppText.label.copyWith(fontSize: 13.5)),
            Text('${(share * 100).round()}%', style: AppText.caption.copyWith(fontSize: 10)),
          ]),
        ]),
        const SizedBox(height: 8),
        TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: share),
          duration: const Duration(milliseconds: 900),
          curve: Curves.easeOutCubic,
          builder: (_, v, __) => ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(value: v, minHeight: 4, backgroundColor: AppColors.muted, valueColor: AlwaysStoppedAnimation(m.$3)),
          ),
        ),
      ]),
    );
  }
}

class _ListCard extends StatelessWidget {
  final String title;
  final IconData icon;
  final Color color, bg, valueColor;
  final List<(String, String)> rows;
  const _ListCard({required this.title, required this.icon, required this.color, required this.bg, required this.rows, required this.valueColor});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20), border: Border.all(color: color.withValues(alpha: 0.2))),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Icon(icon, size: 19, color: color),
            const SizedBox(width: 6),
            Text(title, style: TextStyle(fontWeight: FontWeight.w800, fontSize: 14, color: color)),
          ]),
          const SizedBox(height: 8),
          for (final r in rows)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Row(children: [
                Expanded(child: Text(r.$1, style: AppText.body.copyWith(fontSize: 12.5, fontWeight: FontWeight.w700))),
                Text(r.$2, style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12.5, color: valueColor)),
              ]),
            ),
        ]),
      );
}
