# Adhan Audio Setup Guide

## Current Status

The AlarmScheduler is configured to support custom adhan notification sounds, but currently uses the **default system notification sound** as a fallback because audio files have not been supplied yet.

## Implementation Details

### Code Changes Made (Task 4.4)

1. **AlarmScheduler Enhanced** (`lib/features/alarms/alarm_scheduler.dart`):
   - Added `_getSoundFileName()` method that maps reciter IDs to sound file names
   - Updated `_scheduleAlarm()` to configure platform-specific notification sounds
   - Configured Android to use `RawResourceAndroidNotificationSound` when audio files are available
   - Configured iOS to use `.caf` format sound files when available
   - Both platforms fall back to default notification sound (by passing `null`) when files are not found

2. **Assets Directory Created**:
   - Created `assets/audio/` directory for notification sound files
   - Added README documenting expected file formats and requirements

3. **pubspec.yaml Updated**:
   - Registered `assets/audio/` directory in the Flutter assets section

### Supported Reciter IDs

The following reciter IDs are configured in the code:

- `makkah` - Maps to `makkah.caf` (iOS) / `makkah` resource (Android)
- `madinah` - Maps to `madinah.caf` (iOS) / `madinah` resource (Android)
- `mishary` - Maps to `mishary.caf` (iOS) / `mishary` resource (Android)
- `abdulbasit` - Maps to `abdulbasit.caf` (iOS) / `abdulbasit` resource (Android)

Unknown reciter IDs automatically fall back to default system sound.

## How to Add Audio Files (Future Work)

### Step 1: Prepare Audio Files

#### For iOS
- Format: `.caf` (Core Audio Format) or `.aiff`
- Duration: **Must be under 30 seconds** (iOS limitation)
- Naming convention: `{reciterId}.caf` (e.g., `makkah.caf`)
- Place files in: `assets/audio/`

#### For Android
- Format: Android supports `.mp3`, `.wav`, `.ogg`, or `.caf`
- For simplicity, the same `.caf` files from iOS can be used
- Alternatively, convert to Android-optimized formats if needed
- Place files in: `assets/audio/`

### Step 2: Convert Audio to .caf Format (iOS)

If you have audio files in other formats, convert them to `.caf` using `afconvert` on macOS:

```bash
# Convert mp3/wav to caf
afconvert -f caff -d LEI16 input.mp3 output.caf

# Or for better compression (IMA4)
afconvert -f caff -d ima4 input.mp3 output.caf
```

Ensure the output is under 30 seconds.

### Step 3: Add Files to Assets

Place the prepared audio files in:
```
artifacts/ramadan-mobile/assets/audio/
├── makkah.caf
├── madinah.caf
├── mishary.caf
└── abdulbasit.caf
```

### Step 4: Update AlarmScheduler (Enable Sound Files)

In `lib/features/alarms/alarm_scheduler.dart`, modify the `_getSoundFileName()` method:

```dart
String? _getSoundFileName(String reciterId) {
  // Map reciter IDs to sound file names
  final soundFile = switch (reciterId) {
    'makkah' => 'makkah',
    'madinah' => 'madinah',
    'mishary' => 'mishary',
    'abdulbasit' => 'abdulbasit',
    _ => null, // Unknown reciter IDs use default sound
  };

  // CHANGE THIS LINE: Return the sound file name instead of null
  return soundFile; // Previously: return null;
}
```

### Step 5: Android-Specific Setup (Optional for Custom Android Sounds)

If using different audio formats for Android or if `.caf` files don't work on Android:

1. Place Android-specific audio files in `android/app/src/main/res/raw/`
2. Files must be named without extensions: `makkah`, `madinah`, etc.
3. The `RawResourceAndroidNotificationSound` class will automatically find them

### Step 6: Test on Both Platforms

1. **iOS Testing** (requires Mac with Xcode):
   ```bash
   cd artifacts/ramadan-mobile
   flutter run -d <ios-device>
   ```
   - Set an alarm for 1-2 minutes in the future
   - Close the app completely
   - Wait for the notification to fire and verify custom sound plays

2. **Android Testing**:
   ```bash
   cd artifacts/ramadan-mobile
   flutter run -d <android-device>
   ```
   - Set an alarm for 1-2 minutes in the future
   - Close the app completely
   - Wait for the notification to fire and verify custom sound plays

### Step 7: Verify Assets are Bundled

After adding files, rebuild the app:
```bash
flutter clean
flutter pub get
flutter build apk        # For Android
flutter build ios        # For iOS (on Mac)
```

## Current Fallback Behavior

Until audio files are supplied and Step 4 is completed:

- ✅ All alarms work correctly
- ✅ Notifications fire at the scheduled times
- ✅ The system's default notification sound plays
- ✅ All other notification features work (vibration, badge, alert)
- ⏳ Custom adhan sounds will play once audio files are added

## Testing the Implementation

The test suite includes:
- `test/features/alarms/alarm_scheduler_test.dart` - Verifies that the scheduler correctly uses default sounds when audio files are not available
- Tests confirm that notification details have `sound: null` (which triggers default sound)
- Tests verify all other notification settings are correct

Run tests:
```bash
cd artifacts/ramadan-mobile
flutter test test/features/alarms/alarm_scheduler_test.dart
```

## Troubleshooting

### iOS: Sound Not Playing
1. Verify file is under 30 seconds
2. Ensure file format is `.caf` or `.aiff`
3. Check file is listed in pubspec.yaml assets
4. Verify app has notification permissions
5. Check iOS notification settings allow sounds for the app

### Android: Sound Not Playing
1. Verify files exist in `assets/audio/` or `android/app/src/main/res/raw/`
2. Check app has POST_NOTIFICATIONS permission (Android 13+)
3. Verify notification channel settings allow sound
4. Try using different audio format (.mp3, .wav, .ogg)

### Sound File Not Found at Runtime
1. Run `flutter clean` and `flutter pub get`
2. Rebuild the app completely
3. Verify the file name matches exactly (case-sensitive)
4. Check the file is included in the app bundle using device inspection tools

## References

- [Flutter Local Notifications - Sounds](https://pub.dev/packages/flutter_local_notifications#-sounds)
- [iOS Notification Sounds](https://developer.apple.com/documentation/usernotifications/unnotificationsound)
- [Android Notification Sounds](https://developer.android.com/develop/ui/views/notifications/build-notification#sound)
- [Core Audio Format Specification](https://developer.apple.com/library/archive/documentation/MusicAudio/Reference/CAFSpec/CAF_intro/CAF_intro.html)
