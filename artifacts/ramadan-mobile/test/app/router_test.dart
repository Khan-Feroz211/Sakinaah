import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';
import 'package:ramadan_mobile/app/router.dart';

Future<void> pumpRouter(WidgetTester tester, GoRouter router) async {
  await tester.pumpWidget(
    ProviderScope(
      child: MaterialApp.router(routerConfig: router),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('root path redirects to prayers', (tester) async {
    final router = createAppRouter();
    await pumpRouter(tester, router);
    router.go(AppRoutes.home);
    await tester.pumpAndSettle();

    expect(
      router.routerDelegate.currentConfiguration.uri.path,
      AppRoutes.prayers,
    );
    expect(find.text('Prayers is coming soon'), findsOneWidget);
  });

  for (final entry in {
    'Alarms': AppRoutes.alarms,
    'Location': AppRoutes.location,
    'Quran': AppRoutes.quran,
    'Iftar': AppRoutes.iftar,
  }.entries) {
    testWidgets('${entry.key} placeholder route renders', (tester) async {
      final router = createAppRouter();
      await pumpRouter(tester, router);
      router.go(entry.value);
      await tester.pumpAndSettle();

      expect(find.text('${entry.key} is coming soon'), findsOneWidget);
    });
  }

  testWidgets('unknown path shows a not-found screen instead of a blank screen',
      (tester) async {
    final router = createAppRouter();
    await pumpRouter(tester, router);
    router.go('/does-not-exist');
    await tester.pumpAndSettle();

    expect(find.text('Page not found'), findsOneWidget);
    expect(find.text('Go to prayers'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
