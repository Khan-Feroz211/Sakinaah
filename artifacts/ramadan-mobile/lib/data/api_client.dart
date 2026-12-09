/// HTTP client for the API server, built on dio.
///
/// Every method returns an [ApiResult]. Network, timeout, server, and parse
/// failures come back as [ApiFailed] with a typed [ApiFailure]. They are not
/// thrown.
///
/// Input is validated before any request is sent. An invalid surah number
/// throws an [ArgumentError] and an invalid coordinate pair throws an
/// [InvalidCoordinatesException]. Both throw synchronously, so the network is
/// never touched.
///
/// Response bodies, request query values, and tokens are never logged.
library;

import 'package:dio/dio.dart';

import '../core/config.dart';
import '../domain/validation.dart';
import 'api_failure.dart';
import 'api_models.dart';
import 'surah_validator.dart';

/// The outcome of an API call: either data or a typed failure.
sealed class ApiResult<T> {
  const ApiResult();
}

/// The request succeeded and [data] holds the parsed response.
final class ApiSuccess<T> extends ApiResult<T> {
  const ApiSuccess(this.data);

  /// The parsed response body.
  final T data;
}

/// The request did not produce data. [failure] says why.
final class ApiFailed<T> extends ApiResult<T> {
  const ApiFailed(this.failure);

  /// The typed reason for the failure.
  final ApiFailure failure;
}

/// Calls the API server endpoints that the app uses.
class ApiClient {
  /// Creates a client. [baseUrl] defaults to [AppConfig.apiBaseUrl], and
  /// [dio] can be supplied for tests.
  ApiClient({Dio? dio, String? baseUrl})
    : _dio = dio ?? _buildDio(baseUrl ?? AppConfig.apiBaseUrl);

  /// Maximum time to open a connection.
  static const Duration connectTimeout = Duration(seconds: 10);

  /// Maximum time to send a request body.
  static const Duration sendTimeout = Duration(seconds: 10);

  /// Maximum time to wait for a response. The server itself can take up to
  /// about 12 seconds when it calls upstream data sources.
  static const Duration receiveTimeout = Duration(seconds: 20);

  final Dio _dio;

  static Dio _buildDio(String baseUrl) {
    return Dio(
      BaseOptions(
        baseUrl: baseUrl,
        connectTimeout: connectTimeout,
        sendTimeout: sendTimeout,
        receiveTimeout: receiveTimeout,
        responseType: ResponseType.json,
        headers: const {'Accept': 'application/json'},
      ),
    );
  }

  /// Calls `GET /quran/surahs` and returns all 114 surah summaries.
  Future<ApiResult<List<SurahSummary>>> getSurahs() {
    return _get('/quran/surahs', parseSurahList);
  }

  /// Calls `GET /quran/surahs/:number`.
  ///
  /// Throws [ArgumentError] when [number] is not an integer from 1 to 114.
  Future<ApiResult<Surah>> getSurah(int number) {
    requireSurahNumber(number);
    return _get('/quran/surahs/$number', parseSurah);
  }

  /// Calls `GET /geo/resolve` with [lat] and [lng].
  ///
  /// Throws [InvalidCoordinatesException] when the coordinates are out of
  /// range or not finite.
  Future<ApiResult<GeoResult>> resolveGeo(double lat, double lng) {
    requireValidCoordinates(lat, lng);
    return _get(
      '/geo/resolve',
      parseGeoResult,
      query: {'lat': lat, 'lng': lng},
    );
  }

  /// Calls `GET /places/iftar-nearby` with [lat] and [lng].
  ///
  /// Throws [InvalidCoordinatesException] when the coordinates are out of
  /// range or not finite.
  Future<ApiResult<IftarNearby>> getIftarNearby(double lat, double lng) {
    requireValidCoordinates(lat, lng);
    return _get(
      '/places/iftar-nearby',
      parseIftarNearby,
      query: {'lat': lat, 'lng': lng},
    );
  }

  Future<ApiResult<T>> _get<T>(
    String path,
    T Function(Object? json) parse, {
    Map<String, Object?>? query,
  }) async {
    try {
      final response = await _dio.get<Object?>(path, queryParameters: query);
      return ApiSuccess(parse(response.data));
    } on DioException catch (error) {
      return ApiFailed<T>(mapDioException(error));
    } on FormatException {
      return ApiFailed<T>(const ParseFailure());
    }
  }
}

/// Maps a [DioException] to the matching [ApiFailure].
///
/// Exposed so error mapping can be tested directly.
ApiFailure mapDioException(DioException error) {
  // dio wraps JSON decoding errors in a DioException of type `unknown`. A
  // response that is not valid JSON is a parse failure, not a network one.
  if (error.type == DioExceptionType.unknown && error.error is FormatException) {
    return const ParseFailure();
  }

  return switch (error.type) {
    DioExceptionType.connectionTimeout ||
    DioExceptionType.sendTimeout ||
    DioExceptionType.receiveTimeout ||
    DioExceptionType.transformTimeout => const TimeoutFailure(),
    DioExceptionType.badResponse => switch (error.response?.statusCode) {
      final int code => ServerFailure(code),
      null => const NetworkFailure(),
    },
    DioExceptionType.connectionError ||
    DioExceptionType.badCertificate ||
    DioExceptionType.cancel ||
    DioExceptionType.unknown => const NetworkFailure(),
  };
}
