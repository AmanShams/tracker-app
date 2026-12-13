import 'package:flutter/material.dart';

import 'tokens.dart';
import 'typography.dart';

/// App-wide ThemeData. The app paints its own surfaces, so the material theme
/// only supplies fonts, text colors and the page background.
ThemeData zenThemeData(ZenColors c) {
  final isDark = identical(c, ZenTheme.dark);
  final scheme = ColorScheme.fromSeed(
    seedColor: c.accent,
    brightness: isDark ? Brightness.dark : Brightness.light,
  ).copyWith(
    surface: c.bg,
    primary: c.accent,
    error: c.red,
  );

  final base = ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    fontFamily: ZType.family,
    scaffoldBackgroundColor: c.bg,
  );

  return base.copyWith(
    textTheme: base.textTheme.apply(
      bodyColor: c.text,
      displayColor: c.text,
    ),
    splashFactory: NoSplash.splashFactory,
    highlightColor: Colors.transparent,
    dividerColor: c.separator,
  );
}
