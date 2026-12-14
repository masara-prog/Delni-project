import 'dart:ui' show ImageFilter;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../core/theme.dart';

/// Motion for the whole app, in one place so every screen moves the same way:
/// feedback starts the instant a finger touches (not on release), entrances are short and never bounce,
/// and everything is skipped when the phone asks for reduced motion.

bool reduceMotion(BuildContext context) => MediaQuery.maybeDisableAnimationsOf(context) ?? false;

/// The standard curves and timings.
class Motion {
  static const fast = Duration(milliseconds: 160);
  static const base = Duration(milliseconds: 260);
  static const slow = Duration(milliseconds: 420);
  static const out = Curves.easeOutCubic; // things arriving
  static const inOut = Curves.easeInOutCubic; // things moving between two places
}

/// Shrinks its child slightly while a finger is on it (from touch-down), then springs back.
/// It only listens to the pointer, so the child's own tap (InkWell, button) keeps working unchanged.
class Pressable extends StatefulWidget {
  final Widget child;
  final double scale;
  final bool enabled;
  const Pressable({super.key, required this.child, this.scale = 0.97, this.enabled = true});

  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool _down = false;

  void _set(bool v) {
    if (_down != v && mounted) setState(() => _down = v);
  }

  @override
  Widget build(BuildContext context) {
    if (!widget.enabled || reduceMotion(context)) return widget.child;
    return Listener(
      onPointerDown: (_) => _set(true),
      onPointerUp: (_) => _set(false),
      onPointerCancel: (_) => _set(false),
      child: AnimatedScale(
        scale: _down ? widget.scale : 1,
        duration: _down ? const Duration(milliseconds: 90) : const Duration(milliseconds: 240),
        curve: _down ? Curves.easeOut : Curves.easeOutBack,
        child: widget.child,
      ),
    );
  }
}

/// Fades and lifts its child into place the first time it is built. [index] staggers a list (capped, so a
/// long list never waits), [offset] is the distance travelled in logical pixels.
class Reveal extends StatefulWidget {
  final Widget child;
  final int index;
  final double offset;
  final Axis axis;
  const Reveal({super.key, required this.child, this.index = 0, this.offset = 14, this.axis = Axis.vertical});

  @override
  State<Reveal> createState() => _RevealState();
}

class _RevealState extends State<Reveal> with SingleTickerProviderStateMixin {
  // The stagger is part of the animation (an Interval), not a timer: nothing is left pending if the widget goes away
  static const _stepMs = 45;
  late final int _delayMs = _stepMs * widget.index.clamp(0, 8);
  late final AnimationController _c =
      AnimationController(vsync: this, duration: Duration(milliseconds: Motion.slow.inMilliseconds + _delayMs))..forward();
  late final Animation<double> _t = CurvedAnimation(
    parent: _c,
    curve: Interval(_delayMs / (Motion.slow.inMilliseconds + _delayMs), 1, curve: Motion.out),
  );

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (reduceMotion(context)) return widget.child;
    return AnimatedBuilder(
      animation: _t,
      child: widget.child,
      builder: (context, child) {
        final d = (1 - _t.value) * widget.offset;
        return Opacity(
          opacity: _t.value,
          child: Transform.translate(offset: widget.axis == Axis.vertical ? Offset(0, d) : Offset(d, 0), child: child),
        );
      },
    );
  }
}

/// An IndexedStack (every tab keeps its scroll position and data) whose newly shown tab fades and rises in.
class FadeIndexedStack extends StatefulWidget {
  final int index;
  final List<Widget> children;
  const FadeIndexedStack({super.key, required this.index, required this.children});

  @override
  State<FadeIndexedStack> createState() => _FadeIndexedStackState();
}

class _FadeIndexedStackState extends State<FadeIndexedStack> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: Motion.base, value: 1);

  @override
  void didUpdateWidget(FadeIndexedStack old) {
    super.didUpdateWidget(old);
    if (old.index != widget.index) _c.forward(from: 0);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final t = CurvedAnimation(parent: _c, curve: Motion.out);
    return AnimatedBuilder(
      animation: t,
      builder: (context, child) => Opacity(
        opacity: 0.35 + 0.65 * t.value,
        child: Transform.translate(offset: Offset(0, (1 - t.value) * 10), child: child),
      ),
      child: IndexedStack(index: widget.index, children: widget.children),
    );
  }
}

/// Page transition for every pushed screen: the new page slides in a little from the reading side and fades in,
/// the old page drifts back and dims; going back plays the same path in reverse.
class DelniPageTransitionsBuilder extends PageTransitionsBuilder {
  const DelniPageTransitionsBuilder();

  @override
  Widget buildTransitions<T>(PageRoute<T> route, BuildContext context, Animation<double> animation,
      Animation<double> secondaryAnimation, Widget child) {
    if (reduceMotion(context)) return FadeTransition(opacity: animation, child: child);
    final rtl = Directionality.of(context) == TextDirection.rtl;
    final dir = rtl ? -1.0 : 1.0;
    final inCurve = CurvedAnimation(parent: animation, curve: Motion.out, reverseCurve: Curves.easeInCubic);
    final outCurve = CurvedAnimation(parent: secondaryAnimation, curve: Motion.out, reverseCurve: Curves.easeInCubic);
    return SlideTransition(
      position: Tween(begin: Offset.zero, end: Offset(-0.06 * dir, 0)).animate(outCurve),
      child: SlideTransition(
        position: Tween(begin: Offset(0.12 * dir, 0), end: Offset.zero).animate(inCurve),
        child: FadeTransition(
          opacity: Tween(begin: 0.0, end: 1.0).animate(CurvedAnimation(parent: animation, curve: const Interval(0, 0.7, curve: Curves.easeOut))),
          child: child,
        ),
      ),
    );
  }
}

/// One destination of [DelniNavBar].
class DelniNavItem {
  final IconData icon;
  final IconData selectedIcon;
  final String label;
  final int badge;
  const DelniNavItem({required this.icon, required this.selectedIcon, required this.label, this.badge = 0});
}

/// The bottom bar of the tourist, guide and driver areas: a frosted bar whose selected tab sits in a teal pill
/// that glides between tabs.
class DelniNavBar extends StatelessWidget {
  final List<DelniNavItem> items;
  final int index;
  final ValueChanged<int> onTap;
  const DelniNavBar({super.key, required this.items, required this.index, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.paddingOf(context).bottom;
    return ClipRect(
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 18, sigmaY: 18),
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.88),
            border: const Border(top: BorderSide(color: Color(0x14000000), width: 0.6)),
          ),
          padding: EdgeInsets.fromLTRB(10, 8, 10, bottom > 0 ? bottom : 10),
          child: Row(
            children: [
              for (var i = 0; i < items.length; i++)
                Expanded(
                  child: _NavButton(
                    item: items[i],
                    selected: i == index,
                    onTap: () {
                      if (i != index) HapticFeedback.selectionClick();
                      onTap(i);
                    },
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NavButton extends StatelessWidget {
  final DelniNavItem item;
  final bool selected;
  final VoidCallback onTap;
  const _NavButton({required this.item, required this.selected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final color = selected ? AppColors.primary : const Color(0xFF7A8794);
    return Semantics(
      button: true,
      selected: selected,
      label: item.label,
      child: Pressable(
        scale: 0.92,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              AnimatedContainer(
                duration: Motion.base,
                curve: Motion.out,
                width: selected ? 60 : 44,
                height: 32,
                decoration: BoxDecoration(
                  color: selected ? AppColors.primarySoft : Colors.transparent,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Badge(
                  isLabelVisible: item.badge > 0,
                  label: Text('${item.badge}'),
                  backgroundColor: AppColors.brandOrange,
                  child: AnimatedSwitcher(
                    duration: Motion.fast,
                    transitionBuilder: (c, a) => ScaleTransition(scale: Tween(begin: 0.8, end: 1.0).animate(a), child: FadeTransition(opacity: a, child: c)),
                    child: Icon(selected ? item.selectedIcon : item.icon, key: ValueKey(selected), size: 23, color: color),
                  ),
                ),
              ),
              const SizedBox(height: 4),
              AnimatedDefaultTextStyle(
                duration: Motion.base,
                style: TextStyle(
                  fontFamily: AppTheme.fontFamily,
                  fontSize: 11.5,
                  fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
                  color: color,
                  height: 1.2,
                ),
                child: Text(item.label, maxLines: 1, overflow: TextOverflow.ellipsis),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
