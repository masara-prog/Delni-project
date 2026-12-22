import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../api_service.dart';
import '../core/app_state.dart';
import '../core/i18n.dart';
import '../core/theme.dart';
import '../widgets/brand.dart';

/// First screen: white with the Delni logo (continues the Android launch screen). Soft teal and orange light drifts
/// behind it, rings pulse out of the logo, the name «Delni» rises letter by letter, and a small bus drives along a
/// dotted road at the bottom while the app gets ready. Then the whole screen fades into the app.
/// The animation runs while the app finds the server and restores the saved account, so it adds no waiting:
/// the hand-over happens as soon as both the work and the animation (about 1.9 s) are done.
class SplashScreen extends StatefulWidget {
  final Widget next;
  const SplashScreen({super.key, required this.next});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> with TickerProviderStateMixin {
  // 0 → 1 over the whole intro: logo settles, then the name appears
  late final AnimationController _intro = AnimationController(vsync: this, duration: const Duration(milliseconds: 1500))..forward();
  // the closing fade, played once everything is ready
  late final AnimationController _out = AnimationController(vsync: this, duration: const Duration(milliseconds: 420));
  // the endless part: drifting light, pulsing rings and the bus on the road
  late final AnimationController _loop = AnimationController(vsync: this, duration: const Duration(milliseconds: 2600));

  static const _name = 'Delni';

  @override
  void initState() {
    super.initState();
    // after the first frame: the scopes above this screen can be read safely
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!reduce(context)) _loop.repeat();
      _start();
    });
  }

  Future<void> _start() async {
    final state = AppScope.read(context);
    final locale = LocaleScope.of(context);
    await Future.wait([
      locale.restore(),
      ApiService.testAndConnect().then((_) => state.restoreSession()),
      Future.delayed(const Duration(milliseconds: 1500)),
    ]);
    if (!mounted) return;
    await _out.forward();
    if (!mounted) return;
    Navigator.of(context).pushReplacement(PageRouteBuilder(
      transitionDuration: const Duration(milliseconds: 380),
      pageBuilder: (_, __, ___) => widget.next,
      transitionsBuilder: (_, a, __, child) => FadeTransition(opacity: a, child: child),
    ));
  }

  @override
  void dispose() {
    _intro.dispose();
    _out.dispose();
    _loop.dispose();
    super.dispose();
  }

  static bool reduce(BuildContext context) => MediaQuery.maybeDisableAnimationsOf(context) ?? false;

  // part of the intro between [a] and [b] (0..1), eased
  Animation<double> _part(double a, double b, [Curve curve = Curves.easeOutCubic]) =>
      CurvedAnimation(parent: _intro, curve: Interval(a, b, curve: curve));

  @override
  Widget build(BuildContext context) {
    final logoLift = _part(0.0, 0.45);
    final glow = _part(0.30, 0.75, Curves.easeInOut);
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.dark.copyWith(statusBarColor: Colors.transparent),
      child: Scaffold(
        backgroundColor: Colors.white,
        body: AnimatedBuilder(
          animation: Listenable.merge([_intro, _out, _loop]),
          builder: (context, _) {
            final out = Curves.easeInCubic.transform(_out.value);
            final t = _loop.value;
            final wave = math.sin(t * 2 * math.pi);
            return Opacity(
              opacity: 1 - out,
              child: Stack(
                fit: StackFit.expand,
                children: [
                  // Soft brand light drifting behind everything
                  Positioned(
                    top: -140 + 18 * wave,
                    right: -120 + 14 * wave,
                    child: _Glow(size: 380, color: AppColors.primaryGlow.withValues(alpha: 0.16 * _part(0, 0.5).value)),
                  ),
                  Positioned(
                    bottom: -160 - 16 * wave,
                    left: -130 - 12 * wave,
                    child: _Glow(size: 400, color: AppColors.brandOrange.withValues(alpha: 0.13 * _part(0.1, 0.6).value)),
                  ),
                  // The road at the bottom: the bus drives while the app gets ready
                  Positioned(
                    left: 0,
                    right: 0,
                    bottom: MediaQuery.of(context).padding.bottom + 42,
                    child: Opacity(opacity: _part(0.55, 1.0).value, child: _Road(progress: t)),
                  ),
                  Transform.scale(
                scale: 1 + 0.06 * out,
                child: Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      // Logo: starts exactly where the Android launch screen left it, then moves up a little
                      Transform.translate(
                        offset: Offset(0, 46 * (1 - logoLift.value)),
                        child: Container(
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            boxShadow: [
                              BoxShadow(
                                color: AppColors.primaryGlow.withValues(alpha: 0.28 * glow.value * (1 - glow.value) * 4 * 0.6),
                                blurRadius: 40,
                                spreadRadius: 6,
                              ),
                            ],
                          ),
                          child: SizedBox(
                            width: 190,
                            height: 190,
                            child: Stack(
                              alignment: Alignment.center,
                              children: [
                                // Two rings pulse out of the logo, one after the other
                                for (final shift in const [0.0, 0.5])
                                  Builder(builder: (_) {
                                    final r = (t + shift) % 1.0;
                                    return Opacity(
                                      opacity: (1 - r) * 0.5 * _part(0.35, 0.7).value,
                                      child: Container(
                                        width: 130 + 60 * r,
                                        height: 130 + 60 * r,
                                        decoration: BoxDecoration(
                                          shape: BoxShape.circle,
                                          border: Border.all(color: AppColors.primaryGlow, width: 1.6),
                                        ),
                                      ),
                                    );
                                  }),
                                const DelniMark(size: 128),
                              ],
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 18),
                      // The name: each letter rises and fades in a little after the one before it
                      Directionality(
                        textDirection: TextDirection.ltr,
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            for (var i = 0; i < _name.length; i++)
                              Builder(builder: (_) {
                                final start = 0.42 + i * 0.07;
                                final p = _part(start, (start + 0.30).clamp(0.0, 1.0), Curves.easeOutBack).value;
                                final o = _part(start, (start + 0.22).clamp(0.0, 1.0)).value;
                                return Opacity(
                                  opacity: o.clamp(0.0, 1.0),
                                  child: Transform.translate(
                                    offset: Offset(0, 22 * (1 - p)),
                                    child: i == 0
                                        // The «D» in the brand's bright desert orange, a touch larger than the rest
                                        ? ShaderMask(
                                            blendMode: BlendMode.srcIn,
                                            shaderCallback: (r) => const LinearGradient(
                                              begin: Alignment.topCenter,
                                              end: Alignment.bottomCenter,
                                              colors: [Color(0xFFFB923C), Color(0xFFEA580C)],
                                            ).createShader(r),
                                            child: Text(
                                              _name[i],
                                              style: const TextStyle(
                                                fontFamily: 'Cairo',
                                                fontSize: 46,
                                                fontWeight: FontWeight.w900,
                                                height: 1.0,
                                                letterSpacing: 1.5,
                                                color: Colors.white,
                                              ),
                                            ),
                                          )
                                        : Text(
                                            _name[i],
                                            style: const TextStyle(
                                              fontFamily: 'Cairo',
                                              fontSize: 40,
                                              fontWeight: FontWeight.w800,
                                              height: 1.1,
                                              letterSpacing: 1.5,
                                              color: AppColors.primary,
                                            ),
                                          ),
                                  ),
                                );
                              }),
                          ],
                        ),
                      ),
                      const SizedBox(height: 10),
                      // The promise under the name, last to arrive
                      Opacity(
                        opacity: _part(0.72, 1.0).value,
                        child: Transform.translate(
                          offset: Offset(0, 8 * (1 - _part(0.72, 1.0).value)),
                          child: Text(
                            context.tr('دليلك لاكتشاف ليبيا', 'Your guide to discovering Libya'),
                            style: const TextStyle(fontFamily: 'Cairo', fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.mutedText, letterSpacing: 0.2),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class _Glow extends StatelessWidget {
  final double size;
  final Color color;
  const _Glow({required this.size, required this.color});

  @override
  Widget build(BuildContext context) => Container(
        width: size,
        height: size,
        decoration: BoxDecoration(shape: BoxShape.circle, gradient: RadialGradient(colors: [color, color.withValues(alpha: 0)])),
      );
}

/// A dotted road with a small bus driving along it and a flag at the end; [progress] runs 0 → 1 again and again.
class _Road extends StatelessWidget {
  final double progress;
  const _Road({required this.progress});

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          width: 210,
          height: 30,
          child: LayoutBuilder(builder: (context, c) {
            final x = Curves.easeInOutCubic.transform(progress) * (c.maxWidth - 34);
            return Directionality(
              textDirection: TextDirection.ltr,
              child: Stack(
                clipBehavior: Clip.none,
                children: [
                  Positioned(left: 0, right: 0, bottom: 6, child: CustomPaint(size: Size(c.maxWidth, 2), painter: _DotsPainter())),
                  const Positioned(right: -4, bottom: 6, child: Icon(Icons.flag_rounded, size: 18, color: AppColors.gold)),
                  Positioned(
                    left: x,
                    bottom: 9,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 3),
                      decoration: BoxDecoration(color: AppColors.primary, borderRadius: BorderRadius.circular(7), boxShadow: AppShadows.glow),
                      child: const Icon(Icons.directions_bus_rounded, size: 14, color: Colors.white),
                    ),
                  ),
                ],
              ),
            );
          }),
        ),
        const SizedBox(height: 10),
        Text(
          context.tr('نجهّز رحلتك…', 'Getting your trip ready…'),
          style: const TextStyle(fontFamily: 'Cairo', fontSize: 11.5, fontWeight: FontWeight.w700, color: AppColors.mutedText),
        ),
      ],
    );
  }
}

class _DotsPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()..strokeCap = StrokeCap.round..strokeWidth = 2.4;
    for (double x = 0; x < size.width - 16; x += 9) {
      p.color = Color.lerp(AppColors.primary, AppColors.brandOrange, x / size.width)!.withValues(alpha: 0.55);
      canvas.drawCircle(Offset(x, 0), 1.3, p);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
