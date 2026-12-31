import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/motion.dart';
import 'budget_planner.dart';

/// «هل يكفي مصروفك؟» on the home page: a live mini check, not just a link. The tourist slides the amount they
/// will carry, picks how many people, how many days and how comfortable, and sees at once whether it is enough,
/// using the planner's own prices (quickTripCost). «احسب بالتفصيل» opens the full eight-step planner with
/// those answers already filled in.
class BudgetSpotlight extends StatefulWidget {
  const BudgetSpotlight({super.key});

  @override
  State<BudgetSpotlight> createState() => _BudgetSpotlightState();
}

class _BudgetSpotlightState extends State<BudgetSpotlight> {
  static const _min = 200.0, _max = 10000.0, _step = 100.0;
  double _budget = 1500;
  int _people = 2;
  int _days = 3;
  String _level = 'balanced';

  int get _cost => quickTripCost(people: _people, days: _days, level: _level);

  void _setBudget(double v) {
    final snapped = (v / _step).round() * _step;
    if (snapped != _budget) {
      HapticFeedback.selectionClick();
      setState(() => _budget = snapped);
    }
  }

  void _pick(VoidCallback change) {
    HapticFeedback.lightImpact();
    setState(change);
  }

  @override
  Widget build(BuildContext context) {
    final cost = _cost;
    final budget = _budget.round();
    final left = budget - cost;
    // enough with room / just about (within 10%) / short
    final state = left >= cost * 0.1 ? 0 : left >= -cost * 0.1 ? 1 : 2;
    final tone = [AppColors.accent, AppColors.gold, const Color(0xFFF87171)][state];
    final ar = context.isAr;

    return Padding(
      padding: const EdgeInsets.fromLTRB(Gap.page, Gap.xl, Gap.page, 0),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.xl),
        child: DecoratedBox(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topRight,
              end: Alignment.bottomLeft,
              colors: [Color(0xFF0B1424), Color(0xFF0B4F57), Color(0xFF0F766E)],
            ),
          ),
          child: Stack(
            children: [
              // soft light behind the content
              PositionedDirectional(top: -60, end: -40, child: _glow(170, AppColors.gold.withValues(alpha: 0.22))),
              PositionedDirectional(bottom: -70, start: -50, child: _glow(190, AppColors.primaryGlow.withValues(alpha: 0.22))),
              PositionedDirectional(
                top: 14,
                end: 10,
                child: Transform.rotate(
                  angle: -0.25,
                  child: Icon(Icons.account_balance_wallet_rounded, size: 120, color: Colors.white.withValues(alpha: 0.05)),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(18, 18, 18, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    _pill(Icons.auto_awesome_rounded, context.tr('أداة ذكية · مجانية', 'Smart tool · free')),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Container(
                          width: 50,
                          height: 50,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: const LinearGradient(colors: [Color(0xFFFBBF24), AppColors.brandOrange]),
                            boxShadow: [BoxShadow(color: AppColors.gold.withValues(alpha: 0.45), blurRadius: 18, offset: const Offset(0, 6))],
                          ),
                          child: const Icon(Icons.savings_rounded, color: Colors.white, size: 26),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(context.tr('هل يكفي مصروفك؟', 'Is your budget enough?'),
                                  style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900, height: 1.25)),
                              const SizedBox(height: 2),
                              Text(
                                context.tr('حرّك المبلغ واعرف فوراً إن كان يكفي رحلتك في ليبيا',
                                    'Slide the amount and see at once if it covers your trip in Libya'),
                                style: const TextStyle(color: AppColors.onDarkSoft, fontSize: 12, height: 1.5, fontWeight: FontWeight.w600),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 16),

                    // the controls
                    Container(
                      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.07),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.12)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              Text(context.tr('معك', 'You carry'),
                                  style: const TextStyle(color: AppColors.onDarkSoft, fontSize: 12, fontWeight: FontWeight.w700)),
                              const Spacer(),
                              TweenAnimationBuilder<double>(
                                tween: Tween(end: _budget),
                                duration: const Duration(milliseconds: 260),
                                curve: Curves.easeOutCubic,
                                builder: (_, v, __) => Text.rich(
                                  TextSpan(children: [
                                    TextSpan(text: _fmt(v.round()), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900)),
                                    TextSpan(text: ar ? ' د.ل' : ' LYD', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: AppColors.desertSand)),
                                  ]),
                                  style: const TextStyle(color: Colors.white, fontFeatures: [FontFeature.tabularFigures()]),
                                ),
                              ),
                            ],
                          ),
                          SliderTheme(
                            data: SliderTheme.of(context).copyWith(
                              trackHeight: 6,
                              activeTrackColor: AppColors.gold,
                              inactiveTrackColor: Colors.white.withValues(alpha: 0.16),
                              thumbColor: Colors.white,
                              overlayColor: AppColors.gold.withValues(alpha: 0.18),
                              thumbShape: const RoundSliderThumbShape(enabledThumbRadius: 11, elevation: 4),
                              trackShape: const RoundedRectSliderTrackShape(),
                              showValueIndicator: ShowValueIndicator.never,
                            ),
                            child: Semantics(
                              label: context.tr('المبلغ الذي معك', 'The amount you carry'),
                              child: Slider(value: _budget, min: _min, max: _max, onChanged: _setBudget),
                            ),
                          ),
                          const SizedBox(height: 4),
                          Row(
                            children: [
                              _peopleStepper(context),
                              const SizedBox(width: 8),
                              Expanded(
                                child: _segments<int>(
                                  [(1, context.tr('يوم', '1 day')), (3, context.tr('3 أيام', '3 days')), (7, context.tr('أسبوع', 'Week'))],
                                  _days,
                                  (v) => _pick(() => _days = v),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          _segments<String>(
                            [
                              ('economy', context.tr('اقتصادي', 'Budget')),
                              ('balanced', context.tr('متوسط', 'Mid-range')),
                              ('comfort', context.tr('مريح', 'Comfort')),
                            ],
                            _level,
                            (v) => _pick(() => _level = v),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),

                    // the answer
                    AnimatedContainer(
                      duration: const Duration(milliseconds: 320),
                      curve: Curves.easeOutCubic,
                      padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
                      decoration: BoxDecoration(
                        color: tone.withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(color: tone.withValues(alpha: 0.5)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              AnimatedSwitcher(
                                duration: const Duration(milliseconds: 250),
                                transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
                                child: Icon(
                                  [Icons.check_circle_rounded, Icons.error_rounded, Icons.cancel_rounded][state],
                                  key: ValueKey(state),
                                  color: tone,
                                  size: 22,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: AnimatedSwitcher(
                                  duration: const Duration(milliseconds: 250),
                                  child: Text(
                                    _verdict(context, state, left),
                                    key: ValueKey('$state-${(left / 10).round()}'),
                                    style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w900, height: 1.4),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          // how much of the amount the trip takes
                          LayoutBuilder(
                            builder: (_, box) => Stack(
                              children: [
                                Container(height: 8, decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.14), borderRadius: BorderRadius.circular(8))),
                                TweenAnimationBuilder<double>(
                                  tween: Tween(end: (cost / (budget == 0 ? 1 : budget)).clamp(0.0, 1.0)),
                                  duration: const Duration(milliseconds: 420),
                                  curve: Curves.easeOutCubic,
                                  builder: (_, f, __) => Container(
                                    height: 8,
                                    width: box.maxWidth * f,
                                    decoration: BoxDecoration(
                                      borderRadius: BorderRadius.circular(8),
                                      gradient: LinearGradient(colors: [tone.withValues(alpha: 0.7), tone]),
                                      boxShadow: [BoxShadow(color: tone.withValues(alpha: 0.5), blurRadius: 8)],
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            context.tr(
                              'التكلفة المتوقعة ≈ ${_fmt(cost)} د.ل لـ ${_peopleLabel(_people)} و${_daysLabel(_days)}',
                              'Expected cost ≈ ${_fmt(cost)} LYD for $_people ${_people == 1 ? 'person' : 'people'}, $_days ${_days == 1 ? 'day' : 'days'}',
                            ),
                            style: const TextStyle(color: AppColors.onDarkSoft, fontSize: 11.5, fontWeight: FontWeight.w700),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 14),

                    // the full planner, already filled in
                    Pressable(
                      scale: 0.97,
                      child: SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: FilledButton.icon(
                          style: FilledButton.styleFrom(
                            backgroundColor: Colors.white,
                            foregroundColor: AppColors.navy,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                            textStyle: const TextStyle(fontFamily: AppTheme.fontFamily, fontSize: 14, fontWeight: FontWeight.w900),
                          ),
                          onPressed: () => openBudgetPlanner(context, budget: budget, adults: _people, days: _days, stations: _days * 2),
                          icon: const Icon(Icons.calculate_rounded, size: 20, color: AppColors.primary),
                          // shrinks on very narrow phones instead of running past the button
                          label: FittedBox(
                            fit: BoxFit.scaleDown,
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Text(context.tr('احسب بالتفصيل في 8 خطوات', 'Plan it in detail: 8 steps')),
                                const SizedBox(width: 6),
                                const Icon(Icons.arrow_forward_rounded, size: 18),
                              ],
                            ),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      context.tr('تقدير بأسعار 2026: الإقامة والأكل والتنقل وتذاكر المعالم، مع 10% احتياط.',
                          '2026 estimate: stay, food, getting around and landmark tickets, with a 10% reserve.'),
                      style: TextStyle(color: Colors.white.withValues(alpha: 0.6), fontSize: 10.5, fontWeight: FontWeight.w600, height: 1.5),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _verdict(BuildContext context, int state, int left) {
    final n = _fmt(left.abs());
    return switch (state) {
      0 => context.tr('يكفي، ويفضل لك تقريباً $n د.ل', 'Enough, with about $n LYD to spare'),
      1 => left >= 0
          ? context.tr('يكفي على الحافة: يفضل لك $n د.ل فقط', 'Just enough: only $n LYD to spare')
          : context.tr('على الحافة: ينقصك تقريباً $n د.ل', 'Very close: about $n LYD short'),
      _ => context.tr('لا يكفي: ينقصك تقريباً $n د.ل', 'Not enough: about $n LYD short'),
    };
  }

  // − 2 أشخاص +
  Widget _peopleStepper(BuildContext context) {
    Widget btn(IconData icon, bool on, VoidCallback tap) => InkResponse(
          onTap: on ? tap : null,
          radius: 18,
          child: Container(
            width: 28,
            height: 28,
            alignment: Alignment.center,
            decoration: BoxDecoration(shape: BoxShape.circle, color: Colors.white.withValues(alpha: on ? 0.16 : 0.05)),
            child: Icon(icon, size: 16, color: Colors.white.withValues(alpha: on ? 1 : 0.35)),
          ),
        );
    return Container(
      height: 38,
      padding: const EdgeInsets.symmetric(horizontal: 5),
      decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.18), borderRadius: BorderRadius.circular(19)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          btn(Icons.remove_rounded, _people > 1, () => _pick(() => _people--)),
          SizedBox(
            width: 62,
            child: Text(
              context.tr(_peopleLabel(_people), '$_people ${_people == 1 ? 'person' : 'people'}'),
              textAlign: TextAlign.center,
              style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w900),
            ),
          ),
          btn(Icons.add_rounded, _people < 10, () => _pick(() => _people++)),
        ],
      ),
    );
  }

  // a segmented switch whose highlight slides to the chosen option
  Widget _segments<T>(List<(T, String)> options, T selected, ValueChanged<T> onPick) {
    final index = options.indexWhere((o) => o.$1 == selected).clamp(0, options.length - 1);
    return Container(
      height: 38,
      padding: const EdgeInsets.all(3),
      decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.18), borderRadius: BorderRadius.circular(19)),
      child: LayoutBuilder(
        builder: (context, box) {
          final w = box.maxWidth / options.length;
          return Stack(
            children: [
              AnimatedPositionedDirectional(
                duration: const Duration(milliseconds: 260),
                curve: Curves.easeOutCubic,
                start: w * index,
                top: 0,
                bottom: 0,
                width: w,
                child: Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: const [BoxShadow(color: Color(0x33000000), blurRadius: 6, offset: Offset(0, 2))],
                  ),
                ),
              ),
              Row(
                children: [
                  for (var i = 0; i < options.length; i++)
                    Expanded(
                      child: Semantics(
                        button: true,
                        selected: i == index,
                        child: GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: () => onPick(options[i].$1),
                          child: Center(
                            child: AnimatedDefaultTextStyle(
                              duration: const Duration(milliseconds: 200),
                              style: TextStyle(
                                fontFamily: AppTheme.fontFamily,
                                fontSize: 12,
                                fontWeight: FontWeight.w900,
                                color: i == index ? AppColors.navy : Colors.white.withValues(alpha: 0.85),
                              ),
                              child: Text(options[i].$2, maxLines: 1),
                            ),
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            ],
          );
        },
      ),
    );
  }

  static Widget _glow(double size, Color color) => IgnorePointer(
        child: Container(
          width: size,
          height: size,
          decoration: BoxDecoration(shape: BoxShape.circle, gradient: RadialGradient(colors: [color, color.withValues(alpha: 0)])),
        ),
      );

  static Widget _pill(IconData icon, String text) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: Colors.white.withValues(alpha: 0.16)),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 13, color: const Color(0xFFFBBF24)),
            const SizedBox(width: 5),
            Text(text, style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w800)),
          ],
        ),
      );

  static String _peopleLabel(int n) => n == 1 ? 'شخص' : n == 2 ? 'شخصين' : n <= 10 ? '$n أشخاص' : '$n شخصاً';
  static String _daysLabel(int n) => n == 1 ? 'يوم' : n == 7 ? 'أسبوع' : n == 2 ? 'يومين' : '$n أيام';

  static String _fmt(int n) {
    final s = n.abs().toString();
    final b = StringBuffer();
    for (var i = 0; i < s.length; i++) {
      if (i > 0 && (s.length - i) % 3 == 0) b.write(',');
      b.write(s[i]);
    }
    return (n < 0 ? '-' : '') + b.toString();
  }
}
