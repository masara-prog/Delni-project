import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:delni_app/api_service.dart';
import 'package:delni_app/models.dart';
import 'package:delni_app/screens/tourist/extras.dart';

String _bornYearsAgo(int years) {
  final now = DateTime.now();
  final d = DateTime(now.year - years, now.month, now.day).subtract(const Duration(days: 2));
  return '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
}

UserSession _tourist(String birth, {bool guest = false}) =>
    UserSession(role: 'tourist', name: 'سائح', token: 't', isGuest: guest, birthDate: birth);

void main() {
  tearDown(() => ApiService.currentSession = null);

  group('who sees the caution', () {
    test('a tourist of 75 sees it', () {
      ApiService.currentSession = _tourist(_bornYearsAgo(75));
      expect(seniorTouristAge(), 75);
    });

    test('exactly 70 sees it', () {
      ApiService.currentSession = _tourist(_bornYearsAgo(70));
      expect(seniorTouristAge(), 70);
    });

    test('69 does not', () {
      ApiService.currentSession = _tourist(_bornYearsAgo(69));
      expect(seniorTouristAge(), isNull);
    });

    test('no birth date, a guest, a guide or nobody signed in: none', () {
      ApiService.currentSession = _tourist('');
      expect(seniorTouristAge(), isNull);
      ApiService.currentSession = _tourist(_bornYearsAgo(75), guest: true);
      expect(seniorTouristAge(), isNull);
      ApiService.currentSession = UserSession(role: 'guide', name: 'مرشد', birthDate: _bornYearsAgo(75));
      expect(seniorTouristAge(), isNull);
      ApiService.currentSession = null;
      expect(seniorTouristAge(), isNull);
    });
  });

  group('what the caution says about the trip', () {
    List<String> titles(String text, int days) => tripDemands(text, days).map((d) => d.$2).toList();

    test('a multi-day mountain trip', () {
      final t = titles('رحلة جبل نفوسة وصعود القلعة', 3);
      expect(t, contains('رحلة لعدة أيام (3 أيام)'));
      expect(t, contains('صعود ومرتفعات'));
    });

    test('desert, walking and sea', () {
      expect(titles('سفاري في صحراء أوباري', 1), contains('أجواء صحراوية'));
      expect(titles('جولة في المدينة القديمة', 1), contains('مشي لمسافات'));
      expect(titles('رحلة بحرية بالقارب إلى الجزيرة', 1), contains('أنشطة مائية'));
    });

    test('a plain day trip still gets a general note', () {
      expect(titles('زيارة متحف', 1), ['تنقل ونشاط خلال اليوم']);
    });
  });

  testWidgets('the card shows the age and the tick box confirms', (tester) async {
    var accepted = false;
    await tester.pumpWidget(MaterialApp(
      home: Directionality(
        textDirection: TextDirection.rtl,
        child: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) => SingleChildScrollView(
              child: SeniorCautionCard(
                age: 74,
                text: 'رحلة جبل نفوسة',
                days: 2,
                accepted: accepted,
                onChanged: (v) => setState(() => accepted = v),
              ),
            ),
          ),
        ),
      ),
    ));
    expect(find.textContaining('عمرك 74 سنة'), findsOneWidget);
    expect(find.text('صعود ومرتفعات'), findsOneWidget);
    expect(find.text('رحلة لعدة أيام (2 أيام)'), findsOneWidget);
    expect(accepted, isFalse);
    await tester.tap(find.byType(Checkbox));
    await tester.pump();
    expect(accepted, isTrue);
  });
}
