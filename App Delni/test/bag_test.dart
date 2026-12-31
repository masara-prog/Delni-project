import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:delni_app/models_extra.dart';
import 'package:delni_app/screens/tourist/bag_screen.dart';

BagTrip bag({String date = '2027-01-10', bool past = false, bool packed = false}) => BagTrip.fromJson({
      'trip_type': 'daily', 'trip_id': 'DT-1', 'trip_title': 'جولة غدامس', 'departure_city': 'طرابلس', 'departure_date': date, 'is_past': past,
      'items': [
        {'item_id': 'h1', 'category': 'لباس', 'title': 'قبعة للشمس', 'is_packed': packed},
        {'item_id': 'sSV-1', 'category': 'هدية', 'title': 'سلة سعف من صنع يدوي محلي بألوان الصحراء الليبية', 'place_name': 'غدامس', 'is_packed': true},
      ],
    });

void main() {
  test('countdown to the departure', () {
    String ar(String a, String e) => a;
    final now = DateTime(2027, 1, 8, 23, 50);
    expect(bagCountdown(bag(), now, ar), 'بقي يومان');
    expect(bagCountdown(bag(date: '2027-01-09'), now, ar), 'رحلتك غداً');
    expect(bagCountdown(bag(date: '2027-01-08'), now, ar), 'رحلتك اليوم');
    expect(bagCountdown(bag(date: ''), now, ar), 'لم تحجزها بعد');
    expect(bagCountdown(bag(past: true), now, ar), 'انتهت الرحلة');
  });

  testWidgets('the cards sit side by side on a small phone and each one can be checked or taken out', (tester) async {
    tester.view.physicalSize = const Size(360, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final checked = <String>[], removed = <String>[];
    final trip = bag();
    await tester.pumpWidget(MaterialApp(
        home: Scaffold(
            body: ListView(children: [
      BagTripHeader(trip: trip, onOpen: () {}),
      GridView.count(shrinkWrap: true, crossAxisCount: 2, crossAxisSpacing: 12, childAspectRatio: 158 / 250, children: [
        for (final i in trip.items) BagItemCard(item: i, onCheck: () => checked.add(i.id), onRemove: () => removed.add(i.id)),
      ]),
    ]))));
    await tester.pump(const Duration(milliseconds: 600));
    expect(find.text('1 / 2'), findsOneWidget);
    expect(find.byIcon(Icons.check_box_rounded), findsOneWidget);
    await tester.tap(find.byIcon(Icons.check_box_outline_blank_rounded));
    await tester.tap(find.byIcon(Icons.close_rounded).last);
    expect(checked, ['h1']);
    expect(removed, ['sSV-1']);
    expect(tester.takeException(), isNull);
  });
}
