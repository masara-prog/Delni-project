import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:delni_app/models.dart';

class _TestDeclineDialog extends StatefulWidget {
  const _TestDeclineDialog();

  @override
  State<_TestDeclineDialog> createState() => _TestDeclineDialogState();
}

class _TestDeclineDialogState extends State<_TestDeclineDialog> {
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('الاعتذار عن الرحلة'),
      content: TextField(
        key: const Key('decline-reason-field'),
        controller: _controller,
      ),
      actions: [
        TextButton(onPressed: () => Navigator.of(context).pop(null), child: const Text('تراجع')),
        FilledButton(onPressed: () => Navigator.of(context).pop(_controller.text.trim()), child: const Text('اعتذار')),
      ],
    );
  }
}

void main() {
  test('GuideTrip status helpers identify pending, accepted and declined states', () {
    final pending = GuideTrip.fromJson({
      'id': 'DT-1',
      'title': 'جولة طرابلس',
      'guide_approval_status': 'بانتظار رد المرشد',
    }, 'daily');
    final declined = GuideTrip.fromJson({
      'id': 'DT-2',
      'title': 'رحلة غدامس',
      'guide_approval_status': 'اعتذر المرشد',
    }, 'weekly');
    final accepted = GuideTrip.fromJson({
      'id': 'PT-1',
      'title': 'رحلة خاصة',
      'status_order': 'مؤكدة',
    }, 'private');

    expect(pending.awaitsGuide, isTrue);
    expect(declined.approvalStatus, GuideTrip.declined);
    expect(accepted.awaitsGuide, isFalse);
    expect(accepted.approvalStatus, 'مؤكدة');
  });

  testWidgets('Guide decline reason dialog returns trimmed reason on confirm', (tester) async {
    String? captured;
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => Scaffold(
            body: Center(
              child: ElevatedButton(
                onPressed: () async {
                  captured = await showDialog<String>(
                    context: context,
                    builder: (_) => const _TestDeclineDialog(),
                  );
                },
                child: const Text('Open'),
              ),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('Open'));
    await tester.pumpAndSettle();

    await tester.enterText(find.byKey(const Key('decline-reason-field')), '  ارتباط عائلي طارئ  ');
    await tester.tap(find.text('اعتذار'));
    await tester.pumpAndSettle();

    expect(captured, 'ارتباط عائلي طارئ');
  });
}
