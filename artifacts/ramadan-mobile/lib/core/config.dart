/// Build-time configuration for the app.
///
/// Override the API base URL at build or run time with:
/// `flutter run --dart-define=API_BASE_URL=https://example.com`
abstract final class AppConfig {
  /// Default is the API server on the host machine as seen from the Android
  /// emulator (`10.0.2.2` is the emulator's alias for the host). Port 4000
  /// matches `NEXT_PUBLIC_API_BASE_URL` in the repository `.env.example`.
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:4000',
  );
}
