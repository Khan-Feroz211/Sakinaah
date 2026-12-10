/// User-visible informational banners for cached data and permission fallbacks.
///
/// These banners alert users when the app displays saved data due to network
/// failures or falls back to saved location when GPS permission is denied.
library;

import 'package:material_ui/material_ui.dart';

/// A banner displayed at the top of a screen to inform the user about data
/// freshness or permission issues.
///
/// Use [InfoBanner.savedData] when showing cached data after a network failure.
/// Use [InfoBanner.locationDenied] when GPS permission is denied and a saved
/// location is used instead.
class InfoBanner extends StatelessWidget {
  const InfoBanner._({
    required this.message,
    required this.icon,
    this.action,
  });

  /// Creates a banner that informs the user saved data is being shown.
  ///
  /// Displays when an API request fails and cached data is available. The
  /// banner uses an informational style to indicate the data may be stale.
  factory InfoBanner.savedData() {
    return const InfoBanner._(
      message: 'Showing saved data',
      icon: Icons.cloud_off,
    );
  }

  /// Creates a banner that informs the user location permission was denied.
  ///
  /// Displays when GPS access is unavailable and a fallback location is used.
  /// Includes an optional action button to open system settings.
  factory InfoBanner.locationDenied({VoidCallback? onOpenSettings}) {
    return InfoBanner._(
      message: 'Location permission denied. Using saved location.',
      icon: Icons.location_off,
      action: onOpenSettings != null
          ? _BannerAction(
              label: 'Settings',
              onPressed: onOpenSettings,
            )
          : null,
    );
  }

  /// The message displayed in the banner.
  final String message;

  /// The icon displayed at the start of the banner.
  final IconData icon;

  /// An optional action button displayed at the end of the banner.
  final _BannerAction? action;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      color: colorScheme.secondaryContainer,
      child: Row(
        children: [
          Icon(
            icon,
            size: 20,
            color: colorScheme.onSecondaryContainer,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              message,
              style: TextStyle(
                fontSize: 14,
                color: colorScheme.onSecondaryContainer,
              ),
            ),
          ),
          if (action != null) ...[
            const SizedBox(width: 8),
            TextButton(
              onPressed: action!.onPressed,
              child: Text(
                action!.label,
                style: TextStyle(
                  fontSize: 14,
                  color: colorScheme.primary,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// An action button displayed in an [InfoBanner].
class _BannerAction {
  const _BannerAction({
    required this.label,
    required this.onPressed,
  });

  /// The text displayed on the button.
  final String label;

  /// Called when the button is pressed.
  final VoidCallback onPressed;
}
