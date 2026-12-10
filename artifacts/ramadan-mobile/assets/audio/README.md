# Adhan Notification Sounds

This directory contains audio files for prayer notifications.

## Expected Files

The following audio files are needed for custom adhan sounds:

- `makkah.caf` - Makkah adhan (iOS format, .caf, under 30 seconds)
- `madinah.caf` - Madinah adhan (iOS format, .caf, under 30 seconds)
- `mishary.caf` - Mishary recitation (iOS format, .caf, under 30 seconds)
- `abdulbasit.caf` - Abdul Basit recitation (iOS format, .caf, under 30 seconds)

For Android, the same files can be provided in common formats (.mp3, .wav, .ogg) if needed, or the .caf files will be used.

## Fallback Behavior

Until these audio files are supplied, the alarm scheduler will use the system's default notification sound.

## File Requirements (iOS)

- Format: .caf (Core Audio Format) or .aiff
- Duration: Under 30 seconds
- The files must be registered in pubspec.yaml under the flutter assets section
