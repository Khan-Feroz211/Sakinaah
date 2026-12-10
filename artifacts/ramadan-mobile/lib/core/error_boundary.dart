import 'dart:async';
import 'dart:developer' as developer;

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

/// Root error handling so the app never shows a blank screen.
///
/// - Widget build errors are replaced by [fallbackWidget] instead of a blank
///   or red error box.
/// - Errors reported to Flutter and uncaught async errors are logged and do not
///   stop the app.
abstract final class ErrorBoundary {
  /// Runs [appMain] inside a guarded zone with error handlers installed.
  static void run(void Function() appMain) {
    runZonedGuarded(
      () {
        WidgetsFlutterBinding.ensureInitialized();
        install();
        appMain();
      },
      (error, stack) => report(error, stack),
    );
  }

  /// Installs the Flutter error handlers. Call once, inside the guarded zone.
  static void install() {
    final previousOnError = FlutterError.onError;
    FlutterError.onError = (details) {
      previousOnError?.call(details);
      report(details.exception, details.stack);
    };
    PlatformDispatcher.instance.onError = (error, stack) {
      report(error, stack);
      return true;
    };
    ErrorWidget.builder = (details) {
      report(details.exception, details.stack);
      return fallbackWidget();
    };
  }

  /// Logs an error. Logs only the error type and message, never request bodies
  /// or user coordinates.
  static void report(Object error, StackTrace? stack) {
    developer.log(
      'Unhandled error: ${error.runtimeType}',
      name: 'ramadan_mobile',
      error: error,
      stackTrace: stack,
    );
  }

  /// The widget shown in place of a subtree that failed to build.
  /// It does not depend on Theme or Navigator, so it renders even when the
  /// failure happened above MaterialApp.
  static Widget fallbackWidget() {
    return Directionality(
      textDirection: TextDirection.ltr,
      child: const ColoredBox(
        color: Color(0xFFFFFFFF),
        child: Center(
          child: Padding(
            padding: EdgeInsets.all(24),
            child: Text(
              'Something went wrong. Please close and reopen the app.',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 16,
                color: Color(0xFF1F2937),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
