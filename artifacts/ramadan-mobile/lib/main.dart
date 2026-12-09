import 'package:flutter/widgets.dart';

import 'app/app.dart';
import 'core/error_boundary.dart';

void main() {
  ErrorBoundary.run(() => runApp(const RamadanApp()));
}
