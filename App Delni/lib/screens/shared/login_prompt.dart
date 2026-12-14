import 'package:flutter/material.dart';
import '../../core/i18n.dart';
import '../../core/theme.dart';
import '../../widgets/common.dart';
import '../auth/auth_widgets.dart';
import '../auth/login_screen.dart';

/// Asks a visitor to sign in with a tourist account (booking, private trips, tickets).
Future<void> promptTouristLogin(BuildContext context, {String? reason}) {
  return showAppSheet<void>(
    context,
    builder: (ctx) => Padding(
      padding: const EdgeInsets.fromLTRB(Gap.page, 0, Gap.page, Gap.xl),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const IconBubble(icon: Icons.lock_person_outlined, size: 64),
          const SizedBox(height: Gap.lg),
          Text(ctx.tr('سجّل الدخول للمتابعة', 'Sign in to continue'), style: AppText.h2),
          const SizedBox(height: 6),
          Text(
            reason ?? ctx.tr('هذه الخدمة متاحة للسياح المسجلين في دلّني.', 'This service is available to registered Delni tourists.'),
            textAlign: TextAlign.center,
            style: AppText.bodyMuted,
          ),
          const SizedBox(height: Gap.xl),
          AppButton(
            label: ctx.tr('تسجيل الدخول / إنشاء حساب', 'Sign in / Create account'),
            icon: Icons.login_rounded,
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.of(context).push(MaterialPageRoute(builder: (_) => const LoginScreen(role: AuthRole.tourist)));
            },
          ),
          const SizedBox(height: 8),
          TextButton(onPressed: () => Navigator.pop(ctx), child: Text(ctx.tr('ليس الآن', 'Not now'))),
        ],
      ),
    ),
  );
}
