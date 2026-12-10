# Sakinah mobile apps

This directory contains two implementations:

- The Expo React Native app (`app/`, `package.json`) remains the configured Replit preview and existing mobile workflow.
- The Flutter Android/iOS app (`lib/`, `pubspec.yaml`, `android/`, `ios/`) was added from `feature/flutter-mobile-app`. It shares the API server but is not wired into the current Expo preview.

To work on Flutter, use Flutter 3.50+ and Dart 3.14+, then run `flutter pub get`, `flutter analyze`, and `flutter test` from this directory. The Replit environment currently has no Flutter toolchain, so those checks have not been run here. iOS device builds require macOS and Xcode.
