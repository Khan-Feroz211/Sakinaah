/// Number of surahs in the Quran.
const int surahCount = 114;

/// Returns true only when [n] is an integer from 1 to 114 inclusive.
bool isValidSurahNumber(int n) => n >= 1 && n <= surahCount;

/// Returns [n] unchanged when it is a valid surah number.
///
/// Throws an [ArgumentError] when [n] is outside 1 to 114. Call this before
/// sending a surah request so that invalid numbers never reach the API.
int requireSurahNumber(int n) {
  if (!isValidSurahNumber(n)) {
    throw ArgumentError.value(
      n,
      'n',
      'Surah number must be an integer from 1 to $surahCount',
    );
  }
  return n;
}
