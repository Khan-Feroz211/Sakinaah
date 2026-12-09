import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:ramadan_mobile/core/config.dart';
import 'package:ramadan_mobile/core/error_boundary.dart';

class _ThrowingWidget extends StatelessWidget {
  const _ThrowingWidget();

  @override
  Widget build(BuildContext context) {
    throw StateError('build failed');
  }
}

void main() {
  late ErrorWidgetBuilder originalBuilder;

  setUp(() {
    originalBuilder = ErrorWidget.builder;
    ErrorWidget.builder = (_) => ErrorBoundary.fallbackWidget();
  });

  tearDown(() {
    ErrorWidget.builder = originalBuilder;
  });

  testWidgets('a widget that throws during build shows the fallback text',
      (tester) async {
    await tester.pumpWidget(
      const Directionality(
        textDirection: TextDirection.ltr,
        child: _ThrowingWidget(),
      ),
    );

    expect(
      find.text('Something went wrong. Please close and reopen the app.'),
      findsOneWidget,
    );
    // The build error is still reported to the test framework.
    expect(tester.takeException(), isA<StateError>());
  });

  testWidgets('fallback widget renders on its own without a MaterialApp',
      (tester) async {
    await tester.pumpWidget(ErrorBoundary.fallbackWidget());

    expect(
      find.text('Something went wrong. Please close and reopen the app.'),
      findsOneWidget,
    );
    expect(tester.takeException(), isNull);
  });

  test('API base URL has a non-empty http default for local development', () {
    expect(AppConfig.apiBaseUrl, isNotEmpty);
    expect(AppConfig.apiBaseUrl, startsWith('http'));
  });
}
