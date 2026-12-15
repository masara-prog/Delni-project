import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../api_service.dart';

/// The app language (Arabic RTL by default, English LTR), switchable at runtime.
class AppLocale extends ChangeNotifier {
  static const arabic = Locale('ar', 'LY');
  static const english = Locale('en', 'US');

  Locale _locale = arabic;
  Locale get locale => _locale;
  bool get isArabic => _locale.languageCode == 'ar';

  void set(Locale locale) {
    if (locale == _locale) return;
    _locale = locale;
    ApiService.english = !isArabic;
    notifyListeners();
    // Remembered on the phone, so the app opens in the language the user chose
    SharedPreferences.getInstance().then((p) => p.setString('delni_language', locale.languageCode)).catchError((_) => false);
  }

  /// At start-up: the language saved on the phone, if any.
  Future<void> restore() async {
    try {
      final code = (await SharedPreferences.getInstance()).getString('delni_language');
      if (code == 'en') set(english);
    } catch (_) {}
  }

  void toggle() => set(isArabic ? english : arabic);
}

class LocaleScope extends InheritedNotifier<AppLocale> {
  const LocaleScope({super.key, required AppLocale locale, required super.child}) : super(notifier: locale);

  static AppLocale of(BuildContext context) => context.dependOnInheritedWidgetOfExactType<LocaleScope>()!.notifier!;
}

extension L10nX on BuildContext {
  bool get isAr => Localizations.localeOf(this).languageCode == 'ar';

  /// The text in the current language (UI copy lives next to the widget that shows it).
  String tr(String ar, String en) => isAr ? ar : en;

  /// Greeting for the hour on the phone's clock: 04:00–11:59 صباح الخير / Good morning,
  /// otherwise مساء الخير (Good afternoon until 17:00, then Good evening). Same rule as the platform.
  String get timeGreeting {
    final h = DateTime.now().hour;
    if (h >= 4 && h < 12) return tr('صباح الخير', 'Good morning');
    return tr('مساء الخير', h >= 12 && h < 17 ? 'Good afternoon' : 'Good evening');
  }

  AppLocale get appLocale => LocaleScope.of(this);
}

/// English labels for the Arabic values the server stores (statuses, days, trip kinds).
const Map<String, String> _serverValuesEn = {
  'مؤكدة': 'Confirmed',
  'ملغاة من السائح': 'Cancelled by you',
  'ملغاة من الإدارة': 'Cancelled by admin',
  'ملغية': 'Cancelled',
  'قيد الدراسة': 'Under review',
  'بانتظار رد المرشد': 'Awaiting guide',
  'اعتذر المرشد': 'Guide declined',
  'وافق المرشد': 'Guide accepted',
  'بانتظار تأكيد السائح': 'Awaiting your confirmation',
  'مرفوضة من الأدمن': 'Rejected by admin',
  'مرفوضة من السائح': 'Rejected by you',
  'متاح': 'Available',
  'إجازة': 'On leave',
  'في الانتظار': 'Waiting',
  'تم الانطلاق': 'Departed',
  'في الطريق - استراحة': 'On the road – break',
  'وصلنا الوجهة': 'Arrived',
  'مكتملة': 'Completed',
  'يومية': 'Daily',
  'متعددة الأيام': 'Multi-day',
  'خاصة': 'Private',
  'السبت': 'Saturday',
  'الأحد': 'Sunday',
  'الاثنين': 'Monday',
  'الثلاثاء': 'Tuesday',
  'الأربعاء': 'Wednesday',
  'الخميس': 'Thursday',
  'الجمعة': 'Friday',
  'موثق': 'Verified',
  'قيد المراجعة': 'Under review',
  'مرفوض': 'Rejected',
};

extension ServerValueX on BuildContext {
  /// A server value shown in the current language (unknown values are shown as they are).
  String sv(String value) => isAr ? value : (_serverValuesEn[value] ?? value);
}
