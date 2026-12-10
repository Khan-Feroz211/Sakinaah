import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../features/alarms/alarm_settings_screen.dart';
import '../features/iftar/iftar_screen.dart';
import '../features/location/location_screen.dart';
import '../features/prayers/prayers_screen.dart';
import '../features/quran/surah_list_screen.dart';
import '../features/quran/surah_reader_screen.dart';

/// Route paths for the app.
abstract final class AppRoutes {
  static const String home = '/';
  static const String prayers = '/prayers';
  static const String alarms = '/alarms';
  static const String location = '/location';
  static const String quran = '/quran';
  static const String iftar = '/iftar';
}

final GlobalKey<NavigatorState> _rootNavigatorKey =
    GlobalKey<NavigatorState>(debugLabel: 'root');

/// Builds the app router. The five main screens are tabs in a bottom
/// navigation bar. The surah reader opens full screen above the tabs.
GoRouter createAppRouter() {
  return GoRouter(
    navigatorKey: _rootNavigatorKey,
    initialLocation: AppRoutes.prayers,
    routes: [
      GoRoute(
        path: AppRoutes.home,
        redirect: (context, state) => AppRoutes.prayers,
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) =>
            _TabShell(navigationShell: navigationShell),
        branches: [
          StatefulShellBranch(routes: [
            GoRoute(
              path: AppRoutes.prayers,
              builder: (context, state) => const PrayersScreen(),
            ),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: AppRoutes.quran,
              builder: (context, state) => const SurahListScreen(),
              routes: [
                GoRoute(
                  path: ':number',
                  parentNavigatorKey: _rootNavigatorKey,
                  builder: (context, state) {
                    final number =
                        int.tryParse(state.pathParameters['number'] ?? '');
                    if (number == null || number < 1 || number > 114) {
                      return const _NotFoundScreen();
                    }
                    return SurahReaderScreen(surahNumber: number);
                  },
                ),
              ],
            ),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: AppRoutes.location,
              builder: (context, state) => const LocationScreen(),
            ),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: AppRoutes.iftar,
              builder: (context, state) => const IftarScreen(),
            ),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: AppRoutes.alarms,
              builder: (context, state) => const AlarmSettingsScreen(),
            ),
          ]),
        ],
      ),
    ],
    errorBuilder: (context, state) => const _NotFoundScreen(),
  );
}

/// Riverpod provider for the app router.
final appRouterProvider = Provider<GoRouter>((ref) => createAppRouter());

/// Bottom navigation bar around the five main screens.
class _TabShell extends StatelessWidget {
  const _TabShell({required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: navigationShell,
      bottomNavigationBar: NavigationBar(
        selectedIndex: navigationShell.currentIndex,
        onDestinationSelected: (index) => navigationShell.goBranch(
          index,
          initialLocation: index == navigationShell.currentIndex,
        ),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.access_time),
            selectedIcon: Icon(Icons.access_time_filled),
            label: 'Prayers',
          ),
          NavigationDestination(
            icon: Icon(Icons.menu_book_outlined),
            selectedIcon: Icon(Icons.menu_book),
            label: 'Quran',
          ),
          NavigationDestination(
            icon: Icon(Icons.explore_outlined),
            selectedIcon: Icon(Icons.explore),
            label: 'Qibla',
          ),
          NavigationDestination(
            icon: Icon(Icons.restaurant_outlined),
            selectedIcon: Icon(Icons.restaurant),
            label: 'Iftar',
          ),
          NavigationDestination(
            icon: Icon(Icons.alarm_outlined),
            selectedIcon: Icon(Icons.alarm),
            label: 'Alarms',
          ),
        ],
      ),
    );
  }
}

class _NotFoundScreen extends StatelessWidget {
  const _NotFoundScreen();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Page not found')),
      body: Center(
        child: FilledButton(
          onPressed: () => GoRouter.of(context).go(AppRoutes.prayers),
          child: const Text('Go to prayers'),
        ),
      ),
    );
  }
}