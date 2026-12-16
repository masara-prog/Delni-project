import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/brand.dart';
import '../../widgets/motion.dart';
import '../../widgets/delni_image.dart';

/// Account types that sign in from the app.
enum AuthRole { tourist, guide, driver, advertiser }

extension AuthRoleX on AuthRole {
  String get apiName => name;

  String title(BuildContext c) => switch (this) {
        AuthRole.tourist => c.tr('سائح', 'Tourist'),
        AuthRole.guide => c.tr('مرشد سياحي', 'Tour guide'),
        AuthRole.driver => c.tr('سائق نقل سياحي', 'Tour driver'),
        AuthRole.advertiser => c.tr('شريك إعلاني', 'Advertising partner'),
      };

  IconData get icon => switch (this) {
        AuthRole.tourist => Icons.travel_explore_rounded,
        AuthRole.guide => Icons.badge_rounded,
        AuthRole.driver => Icons.directions_bus_rounded,
        AuthRole.advertiser => Icons.campaign_rounded,
      };

  String get photo => switch (this) {
        AuthRole.tourist => 'assets/images/hero-leptis.jpg',
        AuthRole.guide => 'assets/images/guide-hero.jpg',
        AuthRole.driver => 'assets/images/transport-hero.jpg',
        AuthRole.advertiser => 'assets/images/dest-tripoli-medina.jpg',
      };
}

/// Auth page layout: a photo header with the logo, then a white rounded sheet holding the form.
class AuthScaffold extends StatelessWidget {
  final String photo;
  final String title;
  final String subtitle;
  final Widget? badge;
  final List<Widget> children;

  const AuthScaffold({
    super.key,
    required this.photo,
    required this.title,
    required this.subtitle,
    required this.children,
    this.badge,
  });

  @override
  Widget build(BuildContext context) {
    final top = MediaQuery.of(context).padding.top;
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: Colors.white,
        body: CustomScrollView(
          slivers: [
            SliverToBoxAdapter(
              child: SizedBox(
                height: 230 + top,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    TweenAnimationBuilder<double>(
                      tween: Tween(begin: reduceMotion(context) ? 1.0 : 1.08, end: 1.0),
                      duration: const Duration(milliseconds: 1400),
                      curve: Curves.easeOutCubic,
                      builder: (_, scale, child) => Transform.scale(scale: scale, child: child),
                      child: DelniImage(photo),
                    ),
                    const DecoratedBox(decoration: BoxDecoration(gradient: AppGradients.hero)),
                    PositionedDirectional(
                      top: top + 6,
                      start: 8,
                      end: 16,
                      child: Row(
                        children: [
                          if (Navigator.of(context).canPop())
                            IconButton(
                              tooltip: context.tr('رجوع', 'Back'),
                              onPressed: () => Navigator.of(context).maybePop(),
                              style: IconButton.styleFrom(backgroundColor: Colors.white.withValues(alpha: 0.18)),
                              icon: Icon(context.isAr ? Icons.arrow_forward_rounded : Icons.arrow_back_rounded, color: Colors.white),
                            ),
                          const Spacer(),
                          const LanguagePill(light: true),
                        ],
                      ),
                    ),
                    const Positioned(
                      left: 0,
                      right: 0,
                      bottom: -1,
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
                        ),
                        child: SizedBox(height: 28, width: double.infinity),
                      ),
                    ),
                    PositionedDirectional(
                      start: 24,
                      end: 24,
                      bottom: 44,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Logo only over the photo, as on Delni's sign-in pages
                          const DelniMark(size: 50, framed: true),
                          if (badge != null) ...[const SizedBox(height: 12), badge!],
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(Gap.page, 4, Gap.page, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Reveal(child: Text(title, style: AppText.display)),
                    const SizedBox(height: 6),
                    Reveal(index: 1, child: Text(subtitle, style: AppText.bodyMuted)),
                    const SizedBox(height: Gap.xl),
                    // The form arrives in order, one block after the other
                    for (var i = 0; i < children.length; i++) Reveal(index: 2 + i, child: children[i]),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// AR / EN switch.
class LanguagePill extends StatelessWidget {
  final bool light;
  const LanguagePill({super.key, this.light = false});

  @override
  Widget build(BuildContext context) {
    final fg = light ? Colors.white : AppColors.navy;
    final label = context.isAr ? 'Switch to English' : 'التبديل إلى العربية';
    // Icon only (the same globe as on the platform): one tap switches Arabic <-> English and the globe turns half a round
    return Tooltip(
      message: label,
      child: Semantics(
        button: true,
        label: label,
        child: Material(
          color: light ? Colors.white.withValues(alpha: 0.16) : Colors.white,
          elevation: light ? 0 : 1,
          shadowColor: AppColors.navy.withValues(alpha: 0.18),
          shape: CircleBorder(side: BorderSide(color: light ? Colors.white.withValues(alpha: 0.35) : AppColors.border)),
          child: Pressable(scale: 0.98, child: InkWell(
            customBorder: const CircleBorder(),
            onTap: () => context.appLocale.toggle(),
            child: SizedBox(
              width: 44,
              height: 44,
              child: AnimatedRotation(
                turns: context.isAr ? 0 : 0.5,
                duration: const Duration(milliseconds: 420),
                curve: const Cubic(0.23, 1, 0.32, 1),
                child: Icon(Icons.language_rounded, size: 21, color: fg),
              ),
            ),
          )),
        ),
      ),
    );
  }
}

/// Role chip shown on top of the auth photo.
class RoleBadge extends StatelessWidget {
  final AuthRole role;
  const RoleBadge({super.key, required this.role});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.18),
          borderRadius: BorderRadius.circular(30),
          border: Border.all(color: Colors.white24),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(role.icon, size: 16, color: Colors.white),
            const SizedBox(width: 6),
            Text(role.title(context), style: const TextStyle(color: Colors.white, fontSize: 12.5, fontWeight: FontWeight.w800)),
          ],
        ),
      );
}
