import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

/// Route paths for the app.
abstract final class AppRoutes {
  static const String home = '/';
  static const String prayers = '/prayers';
  static const String alarms = '/alarms';
  static const String location = '/location';
  static const String quran = '/quran';
  static const String iftar = '/iftar';
}

/// Builds the app router. Feature screens replace the placeholders in later
/// tasks.
GoRouter createAppRouter() {
  return GoRouter(
    initialLocation: AppRoutes.prayers,
    routes: [
      GoRoute(
        path: AppRoutes.home,
        redirect: (context, state) => AppRoutes.prayers,
      ),
      GoRoute(
        path: AppRoutes.prayers,
        builder: (context, state) => const _PlaceholderScreen(title: 'Prayers'),
      ),
      GoRoute(
        path: AppRoutes.alarms,
        builder: (context, state) => const _PlaceholderScreen(title: 'Alarms'),
      ),
      GoRoute(
        path: AppRoutes.location,
        builder: (context, state) =>
            const _PlaceholderScreen(title: 'Location'),
      ),
      GoRoute(
        path: AppRoutes.quran,
        builder: (context, state) => const _PlaceholderScreen(title: 'Quran'),
      ),
      GoRoute(
        path: AppRoutes.iftar,
        builder: (context, state) => const _PlaceholderScreen(title: 'Iftar'),
      ),
    ],
    errorBuilder: (context, state) => const _NotFoundScreen(),
  );
}

/// Riverpod provider for the app router.
final appRouterProvider = Provider<GoRouter>((ref) => createAppRouter());

class _PlaceholderScreen extends StatelessWidget {
  const _PlaceholderScreen({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: Center(
        child: Text(
          '$title is coming soon',
          style: Theme.of(context).textTheme.titleMedium,
        ),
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
