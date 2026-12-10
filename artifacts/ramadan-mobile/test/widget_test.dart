import 'package:flutter_test/flutter_test.dart';
import 'package:ramadan_mobile/app/app.dart';

void main() {
  testWidgets('app starts on the prayers placeholder screen', (tester) async {
    await tester.pumpWidget(const RamadanApp());
    await tester.pumpAndSettle();

    expect(find.text('Prayers'), findsOneWidget);
    expect(find.text('Prayers is coming soon'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
