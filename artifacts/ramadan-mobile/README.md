# Sakinah Flutter mobile source

The intended native mobile implementation is Flutter (`lib/`, `pubspec.yaml`, `android/`, `ios/`). It uses the shared Sakinah API server. The previous Expo source (`app/`, `package.json`) remains in this directory as an inactive rollback copy.

Replit does not provide a supported native Flutter preview or publishing workflow, so build and run this app with Flutter tooling outside Replit. Use Flutter 3.50+ and Dart 3.14+, then run `flutter pub get`, `flutter analyze`, and `flutter test` from this directory. iOS device builds require macOS and Xcode.
