import 'package:flutter/painting.dart';

/// All 18 color tokens from the React Native `store/themeStore.ts`.
/// The values are copied 1:1. Do not invent new colors.
class ZenColors {
  const ZenColors({
    required this.bg,
    required this.surface,
    required this.text,
    required this.textSecondary,
    required this.textTertiary,
    required this.border,
    required this.cardBorder,
    required this.primary,
    required this.separator,
    required this.accent,
    required this.green,
    required this.red,
    required this.navBg,
    required this.navActive,
    required this.navInactive,
    required this.beltBg,
    required this.beltInnerBg,
    required this.beltText,
    required this.beltIconBg,
    required this.beltBorder,
  });

  final Color bg;
  final Color surface;
  final Color text;
  final Color textSecondary;
  final Color textTertiary;
  final Color border;
  final Color cardBorder;
  final Color primary;
  final Color separator;
  final Color accent;
  final Color green;
  final Color red;
  final Color navBg;
  final Color navActive;
  final Color navInactive;
  final Color beltBg;
  final Color beltInnerBg;
  final Color beltText;
  final Color beltIconBg;
  final Color beltBorder;
}

/// Light and dark token sets. Light values are the source of truth for the
/// current UI. `greens`/`reds` differ between modes on purpose (iOS palettes).
class ZenTheme {
  const ZenTheme._();

  static const ZenColors light = ZenColors(
    bg: Color(0xFFF2F2F7),
    surface: Color(0xFFFFFFFF),
    text: Color(0xFF111111),
    textSecondary: Color(0xFF8E8E93),
    textTertiary: Color(0xFFC7C7CC),
    border: Color(0xFFE8E8ED),
    cardBorder: Color(0xFFF8F8F8),
    primary: Color(0xFFFBBF24),
    separator: Color(0xFFF0F0F3),
    accent: Color(0xFF7C6EEA),
    green: Color(0xFF16A34A),
    red: Color(0xFFFF3B30),
    navBg: Color(0xFFFFFFFF),
    navActive: Color(0xFF111111),
    navInactive: Color(0x66111111),
    beltBg: Color(0xFFFFFFFF),
    beltInnerBg: Color(0xFFFFFFFF),
    beltText: Color(0xFF111111),
    beltIconBg: Color(0xFFF2F2F7),
    beltBorder: Color(0x1A111111),
  );

  static const ZenColors dark = ZenColors(
    bg: Color(0xFF1C1C1E),
    surface: Color(0xFF2C2C2E),
    text: Color(0xFFFFFFFF),
    textSecondary: Color(0xFFA1A1A1),
    textTertiary: Color(0xFF48484A),
    border: Color(0xFF3A3A3C),
    cardBorder: Color(0xFF3A3A3C),
    primary: Color(0xFFFFFFFF),
    separator: Color(0xFF3A3A3C),
    accent: Color(0xFF7C6EEA),
    green: Color(0xFF16A34A),
    red: Color(0xFFFF453A),
    navBg: Color(0xFF000000),
    navActive: Color(0xFFFFFFFF),
    navInactive: Color(0x66FFFFFF),
    beltBg: Color(0xFF000000),
    beltInnerBg: Color(0xFF000000),
    beltText: Color(0xFFFFFFFF),
    beltIconBg: Color(0xFF1C1C1E),
    beltBorder: Color(0x1FFFFFFF),
  );
}

/// `#RRGGBB` (or `#AARRGGBB`) to [Color]. Falls back to [fallback].
Color hexColor(String? hex, {Color fallback = const Color(0xFF9CA3AF)}) {
  if (hex == null) return fallback;
  var value = hex.trim();
  if (value.startsWith('#')) value = value.substring(1);
  if (value.length == 6) value = 'FF$value';
  final parsed = int.tryParse(value, radix: 16);
  return parsed == null ? fallback : Color(parsed);
}

/// Old code built translucent colors with string suffixes (`${color}1F`).
Color withOpacityHex(String? hex, double opacity) =>
    hexColor(hex).withValues(alpha: opacity);

/// Diagonal tint gradient behind a category card. Style taken from the
/// SubGrid reference: a pale tint at the top-left, a deeper tint at the
/// bottom-right.
LinearGradient categoryGradient(Color base, {bool isDark = false}) {
  // Opaque tints. Light theme: near-white base. Dark theme: a slightly dark
  // grey base, so the tile sits a little darker than the page but not black.
  final canvas = isDark ? const Color(0xFF2C2C2E) : const Color(0xFFF7F7FA);
  return LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [
      Color.lerp(canvas, base, isDark ? 0.22 : 0.10)!,
      Color.lerp(canvas, base, isDark ? 0.45 : 0.26)!,
    ],
  );
}

/// Ink for text drawn on top of [categoryGradient].
Color tileInk(bool isDark) =>
    isDark ? const Color(0xFFF2F2F7) : const Color(0xFF111111);

Color tileInkSoft(bool isDark) =>
    isDark ? const Color(0xFFA1A1A1) : const Color(0xFF6B6B70);

/// Swatch gradient for the color picker: pale version of the color down to the
/// color itself.
LinearGradient swatchGradient(Color base) {
  return LinearGradient(
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
    colors: [Color.lerp(const Color(0xFFFFFFFF), base, 0.45)!, base],
  );
}
