import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:ramadan_mobile/data/api_client.dart';
import 'package:ramadan_mobile/data/api_failure.dart';
import 'package:ramadan_mobile/domain/validation.dart';

class MockDio extends Mock implements Dio {}

void main() {
  late MockDio mockDio;
  late ApiClient client;

  setUp(() {
    mockDio = MockDio();
    client = ApiClient(dio: mockDio, baseUrl: 'https://test.example.com');
  });

  group('ApiClient error mapping', () {
    group('network errors map to NetworkFailure', () {
      test('connection error maps to NetworkFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.connectionError,
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const NetworkFailure());
      });

      test('bad certificate maps to NetworkFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.badCertificate,
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const NetworkFailure());
      });

      test('cancel maps to NetworkFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.cancel,
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const NetworkFailure());
      });

      test('unknown error maps to NetworkFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.unknown,
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const NetworkFailure());
      });
    });

    group('timeout errors map to TimeoutFailure', () {
      test('connection timeout maps to TimeoutFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.connectionTimeout,
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const TimeoutFailure());
      });

      test('send timeout maps to TimeoutFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.sendTimeout,
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const TimeoutFailure());
      });

      test('receive timeout maps to TimeoutFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.receiveTimeout,
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const TimeoutFailure());
      });

      test('transform timeout maps to TimeoutFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.transformTimeout,
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const TimeoutFailure());
      });
    });

    group('server errors map to ServerFailure with status code', () {
      test('400 Bad Request maps to ServerFailure(400)', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs/999'),
          type: DioExceptionType.badResponse,
          response: Response(
            requestOptions: RequestOptions(path: '/quran/surahs/999'),
            statusCode: 400,
          ),
        ));

        final result = await client.getSurah(50);

        expect(result, isA<ApiFailed<dynamic>>());
        expect((result as ApiFailed).failure, const ServerFailure(400));
      });

      test('404 Not Found maps to ServerFailure(404)', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs/200'),
          type: DioExceptionType.badResponse,
          response: Response(
            requestOptions: RequestOptions(path: '/quran/surahs/200'),
            statusCode: 404,
          ),
        ));

        final result = await client.getSurah(50);

        expect(result, isA<ApiFailed<dynamic>>());
        expect((result as ApiFailed).failure, const ServerFailure(404));
      });

      test('500 Internal Server Error maps to ServerFailure(500)', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/geo/resolve'),
          type: DioExceptionType.badResponse,
          response: Response(
            requestOptions: RequestOptions(path: '/geo/resolve'),
            statusCode: 500,
          ),
        ));

        final result = await client.resolveGeo(21.4225, 39.8262);

        expect(result, isA<ApiFailed<dynamic>>());
        expect((result as ApiFailed).failure, const ServerFailure(500));
      });

      test('502 Bad Gateway maps to ServerFailure(502)', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/places/iftar-nearby'),
          type: DioExceptionType.badResponse,
          response: Response(
            requestOptions: RequestOptions(path: '/places/iftar-nearby'),
            statusCode: 502,
          ),
        ));

        final result = await client.getIftarNearby(21.4225, 39.8262);

        expect(result, isA<ApiFailed<dynamic>>());
        expect((result as ApiFailed).failure, const ServerFailure(502));
      });

      test('503 Service Unavailable maps to ServerFailure(503)', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.badResponse,
          response: Response(
            requestOptions: RequestOptions(path: '/quran/surahs'),
            statusCode: 503,
          ),
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const ServerFailure(503));
      });

      test('badResponse without status code maps to NetworkFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.badResponse,
          response: null,
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const NetworkFailure());
      });
    });

    group('parse errors map to ParseFailure', () {
      test('malformed JSON in 2xx response maps to ParseFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenAnswer((_) async => Response(
              requestOptions: RequestOptions(path: '/quran/surahs'),
              statusCode: 200,
              data: {'surahs': 'not-a-list'}, // Wrong type, will cause parse error
            ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const ParseFailure());
      });

      test('missing required field in 2xx response maps to ParseFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenAnswer((_) async => Response(
              requestOptions: RequestOptions(path: '/quran/surahs'),
              statusCode: 200,
              data: {'wrongKey': []}, // Missing 'surahs' key
            ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const ParseFailure());
      });

      test('JSON decoding error wrapped in DioException maps to ParseFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(DioException(
          requestOptions: RequestOptions(path: '/quran/surahs'),
          type: DioExceptionType.unknown,
          error: const FormatException('Invalid JSON'),
        ));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const ParseFailure());
      });

      test('FormatException thrown directly maps to ParseFailure', () async {
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenThrow(const FormatException('Bad format'));

        final result = await client.getSurahs();

        expect(result, isA<ApiFailed<List<dynamic>>>());
        expect((result as ApiFailed).failure, const ParseFailure());
      });
    });

    group('invalid input validation throws synchronously', () {
      test('invalid surah number throws ArgumentError before request', () {
        expect(() => client.getSurah(0), throwsArgumentError);
        expect(() => client.getSurah(-1), throwsArgumentError);
        expect(() => client.getSurah(115), throwsArgumentError);
        expect(() => client.getSurah(999), throwsArgumentError);

        // Verify no network request was made
        verifyNever(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')));
      });

      test('valid surah numbers do not throw', () {
        // Setup mock to avoid actual network call
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenAnswer((_) async => Response(
              requestOptions: RequestOptions(path: '/quran/surahs/1'),
              statusCode: 200,
              data: {
                'number': 1,
                'arabicName': 'الفاتحة',
                'englishName': 'Al-Fatihah',
                'englishTranslation': 'The Opening',
                'revelationType': 'Meccan',
                'numberOfAyahs': 7,
                'ayahs': [],
              },
            ));

        expect(() => client.getSurah(1), returnsNormally);
        expect(() => client.getSurah(114), returnsNormally);
      });

      test('invalid coordinates throw InvalidCoordinatesException before request', () {
        expect(() => client.resolveGeo(-91.0, 0.0), throwsA(isA<InvalidCoordinatesException>()));
        expect(() => client.resolveGeo(91.0, 0.0), throwsA(isA<InvalidCoordinatesException>()));
        expect(() => client.resolveGeo(0.0, -181.0), throwsA(isA<InvalidCoordinatesException>()));
        expect(() => client.resolveGeo(0.0, 181.0), throwsA(isA<InvalidCoordinatesException>()));
        expect(() => client.resolveGeo(double.nan, 0.0), throwsA(isA<InvalidCoordinatesException>()));
        expect(() => client.resolveGeo(0.0, double.infinity), throwsA(isA<InvalidCoordinatesException>()));

        expect(() => client.getIftarNearby(-95.0, 0.0), throwsA(isA<InvalidCoordinatesException>()));
        expect(() => client.getIftarNearby(0.0, 200.0), throwsA(isA<InvalidCoordinatesException>()));

        // Verify no network request was made
        verifyNever(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')));
      });

      test('valid coordinates do not throw', () {
        // Setup mock to avoid actual network call
        when(() => mockDio.get<Object?>(any(), queryParameters: any(named: 'queryParameters')))
            .thenAnswer((_) async => Response(
              requestOptions: RequestOptions(path: '/geo/resolve'),
              statusCode: 200,
              data: {
                'city': 'Makkah',
                'region': 'Makkah Province',
                'country': 'Saudi Arabia',
                'displayName': 'Makkah, Saudi Arabia',
                'lat': 21.4225,
                'lng': 39.8262,
                'source': 'gps',
              },
            ));

        expect(() => client.resolveGeo(21.4225, 39.8262), returnsNormally);
        expect(() => client.resolveGeo(-90.0, -180.0), returnsNormally);
        expect(() => client.resolveGeo(90.0, 180.0), returnsNormally);
        expect(() => client.resolveGeo(0.0, 0.0), returnsNormally);

        expect(() => client.getIftarNearby(21.4225, 39.8262), returnsNormally);
      });
    });

    group('mapDioException direct tests', () {
      test('connection timeout', () {
        final exception = DioException(
          requestOptions: RequestOptions(path: '/test'),
          type: DioExceptionType.connectionTimeout,
        );
        expect(mapDioException(exception), const TimeoutFailure());
      });

      test('send timeout', () {
        final exception = DioException(
          requestOptions: RequestOptions(path: '/test'),
          type: DioExceptionType.sendTimeout,
        );
        expect(mapDioException(exception), const TimeoutFailure());
      });

      test('receive timeout', () {
        final exception = DioException(
          requestOptions: RequestOptions(path: '/test'),
          type: DioExceptionType.receiveTimeout,
        );
        expect(mapDioException(exception), const TimeoutFailure());
      });

      test('connection error', () {
        final exception = DioException(
          requestOptions: RequestOptions(path: '/test'),
          type: DioExceptionType.connectionError,
        );
        expect(mapDioException(exception), const NetworkFailure());
      });

      test('bad response with 404', () {
        final exception = DioException(
          requestOptions: RequestOptions(path: '/test'),
          type: DioExceptionType.badResponse,
          response: Response(
            requestOptions: RequestOptions(path: '/test'),
            statusCode: 404,
          ),
        );
        expect(mapDioException(exception), const ServerFailure(404));
      });

      test('unknown error with FormatException', () {
        final exception = DioException(
          requestOptions: RequestOptions(path: '/test'),
          type: DioExceptionType.unknown,
          error: const FormatException('Bad JSON'),
        );
        expect(mapDioException(exception), const ParseFailure());
      });

      test('unknown error without FormatException', () {
        final exception = DioException(
          requestOptions: RequestOptions(path: '/test'),
          type: DioExceptionType.unknown,
        );
        expect(mapDioException(exception), const NetworkFailure());
      });
    });
  });
}
