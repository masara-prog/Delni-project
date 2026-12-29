import 'package:flutter_test/flutter_test.dart';
import 'package:delni_app/screens/tourist/budget_planner.dart';

// The home page's «هل يكفي مصروفك؟» check uses the planner's prices: more comfort, days or people cost more.
void main() {
  test('quick trip cost grows with comfort, days and people', () {
    final eco = quickTripCost(people: 2, days: 3, level: 'economy');
    final mid = quickTripCost(people: 2, days: 3);
    final top = quickTripCost(people: 2, days: 3, level: 'comfort');
    // ignore: avoid_print
    print('2 people, 3 days: economy $eco · balanced $mid · comfort $top · 1 day ${quickTripCost(people: 2, days: 1)} · week ${quickTripCost(people: 2, days: 7)} · 1 person ${quickTripCost(people: 1, days: 3)}');
    expect(eco < mid && mid < top, isTrue);
    expect(quickTripCost(people: 2, days: 1) < mid, isTrue);
    expect(quickTripCost(people: 2, days: 7) > mid, isTrue);
    expect(quickTripCost(people: 1, days: 3) < mid, isTrue);
  });
}
