/// Build-time configuration for the app.
///
/// Override the API base URL at build or run time with:
/// `flutter run --dart-define=API_BASE_URL=https://example.com/api`
abstract final class AppConfig {
  /// Default target is the Sakinah API server on the host machine as seen from
  /// the Android emulator (`10.0.2.2` is the emulator's alias for the host).
  ///
  /// The Express server mounts every route under `/api` (for example
  /// `GET /api/quran/surahs`), so the prefix belongs in the base URL. A base
  /// URL without it answers 404 and every screen shows a network error.
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:4000/api',
  );
}
