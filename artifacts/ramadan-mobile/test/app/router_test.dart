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
  await tester.pump();
}

void main() {
  testWidgets('root path redirects to prayers', (tester) async {
    final router = createAppRouter();
    await pumpRouter(tester, router);
    router.go(AppRoutes.home);
    await tester.pump();

    expect(
      router.routerDelegate.currentConfiguration.uri.path,
      AppRoutes.prayers,
    );
  });

  testWidgets('bottom bar shows the five tabs', (tester) async {
    final router = createAppRouter();
    await pumpRouter(tester, router);

    expect(find.byType(NavigationBar), findsOneWidget);
    for (final label in ['Prayers', 'Quran', 'Qibla', 'Iftar', 'Alarms']) {
      expect(
        find.descendant(
          of: find.byType(NavigationBar),
          matching: find.text(label),
        ),
        findsOneWidget,
        reason: 'missing tab "$label"',
      );
    }
  });

  testWidgets('tapping a tab switches the route', (tester) async {
    final router = createAppRouter();
    await pumpRouter(tester, router);

    await tester.tap(find.descendant(
      of: find.byType(NavigationBar),
      matching: find.text('Alarms'),
    ));
    await tester.pump();

    expect(
      router.routerDelegate.currentConfiguration.uri.path,
      AppRoutes.alarms,
    );
  });

  testWidgets('out-of-range surah number shows not-found', (tester) async {
    final router = createAppRouter();
    await pumpRouter(tester, router);
    router.go('/quran/999');
    await tester.pump();

    expect(find.text('Page not found'), findsOneWidget);
  });

  testWidgets('unknown path shows a not-found screen instead of a blank screen',
      (tester) async {
    final router = createAppRouter();
    await pumpRouter(tester, router);
    router.go('/does-not-exist');
    await tester.pump();

    expect(find.text('Page not found'), findsOneWidget);
    expect(find.text('Go to prayers'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}