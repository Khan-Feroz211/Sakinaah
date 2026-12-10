/// Typed errors returned by [ApiClient] when a request does not produce data.
///
/// This file is pure Dart. Each subtype carries only what a caller needs to
/// choose a UI response. None of them carries a response body or a token.
library;

/// The typed reason an API request failed.
sealed class ApiFailure {
  const ApiFailure();
}

/// The device could not reach the API server (no connection, DNS failure,
/// refused connection, or a TLS error).
final class NetworkFailure extends ApiFailure {
  const NetworkFailure();

  @override
  bool operator ==(Object other) => other is NetworkFailure;

  @override
  int get hashCode => 1;

  @override
  String toString() => 'NetworkFailure';
}

/// The connection, send, or receive phase exceeded its timeout.
final class TimeoutFailure extends ApiFailure {
  const TimeoutFailure();

  @override
  bool operator ==(Object other) => other is TimeoutFailure;

  @override
  int get hashCode => 2;

  @override
  String toString() => 'TimeoutFailure';
}

/// The API server answered with a non-2xx HTTP status code.
final class ServerFailure extends ApiFailure {
  const ServerFailure(this.statusCode);

  /// The HTTP status code returned by the server, for example 400 or 502.
  final int statusCode;

  @override
  bool operator ==(Object other) =>
      other is ServerFailure && other.statusCode == statusCode;

  @override
  int get hashCode => Object.hash(3, statusCode);

  @override
  String toString() => 'ServerFailure($statusCode)';
}

/// The server answered, but the body did not match the expected shape.
final class ParseFailure extends ApiFailure {
  const ParseFailure();

  @override
  bool operator ==(Object other) => other is ParseFailure;

  @override
  int get hashCode => 4;

  @override
  String toString() => 'ParseFailure';
}
