import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../core/theme/tokens.dart';

/// Port of `components/ui/app-icon.tsx` (viewBox 16, same path data).
/// Stroke math matches the old code: `sw = strokeWidth * 16 / size`.
enum AppIconName {
  home,
  tag,
  history,
  chart,
  grid,
  graph,
  calendar,
  user,
  plus,
  close,
  filter,
  search,
  check,
  sun,
  moon,
  device,
}

const Set<AppIconName> _solidNames = {
  AppIconName.home,
  AppIconName.tag,
  AppIconName.history,
  AppIconName.chart,
  AppIconName.user,
};

class AppIcon extends StatelessWidget {
  const AppIcon({
    super.key,
    required this.name,
    this.size = 24,
    this.color = const Color(0xFF111111),
    this.strokeWidth = 1.5,
    this.filled = false,
  });

  final AppIconName name;
  final double size;
  final Color color;
  final double strokeWidth;
  final bool filled;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _AppIconPainter(
          name: name,
          color: color,
          strokeWidth: strokeWidth,
          filled: filled && _solidNames.contains(name),
        ),
      ),
    );
  }
}

class _AppIconPainter extends CustomPainter {
  _AppIconPainter({
    required this.name,
    required this.color,
    required this.strokeWidth,
    required this.filled,
  });

  final AppIconName name;
  final Color color;
  final double strokeWidth;
  final bool filled;

  @override
  void paint(Canvas canvas, Size size) {
    final scale = size.width / 16;
    canvas.scale(scale);

    final stroke = Paint()
      ..style = PaintingStyle.stroke
      ..color = color
      ..strokeWidth = (strokeWidth * 16) / size.width
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..isAntiAlias = true;

    final fill = Paint()..color = color;

    switch (name) {
      case AppIconName.home:
        final body = Path()
          ..moveTo(3.234, 6.15)
          ..lineTo(6.734, 3.286)
          ..cubicTo(7.47, 2.683, 8.53, 2.683, 9.266, 3.286)
          ..lineTo(12.766, 6.15)
          ..cubicTo(13.231, 6.53, 13.5, 7.098, 13.5, 7.698)
          ..lineTo(13.5, 11.5)
          ..cubicTo(13.5, 12.605, 12.605, 13.5, 11.5, 13.5)
          ..lineTo(4.5, 13.5)
          ..cubicTo(3.395, 13.5, 2.5, 12.605, 2.5, 11.5)
          ..lineTo(2.5, 7.698)
          ..cubicTo(2.5, 7.098, 2.769, 6.53, 3.234, 6.15)
          ..close();
        if (filled) {
          canvas.drawPath(body, fill);
        } else {
          canvas.drawPath(body, stroke);
          canvas.drawPath(
            Path()
              ..moveTo(6.25, 13.5)
              ..lineTo(6.25, 11.2)
              ..cubicTo(6.25, 10.537, 6.787, 10, 7.45, 10)
              ..lineTo(8.55, 10)
              ..cubicTo(9.213, 10, 9.75, 10.537, 9.75, 11.2)
              ..lineTo(9.75, 13.5),
            stroke,
          );
        }
      case AppIconName.tag:
        final tag = Path()
          ..moveTo(4.25, 2.25)
          ..lineTo(7.172, 2.25)
          ..cubicTo(7.702, 2.25, 8.211, 2.461, 8.586, 2.836)
          ..lineTo(12.336, 6.586)
          ..cubicTo(13.117, 7.367, 13.117, 8.633, 12.336, 9.414)
          ..lineTo(9.414, 12.336)
          ..cubicTo(8.633, 13.117, 7.367, 13.117, 6.586, 12.336)
          ..lineTo(2.836, 8.586)
          ..cubicTo(2.461, 8.211, 2.25, 7.702, 2.25, 7.172)
          ..lineTo(2.25, 4.25)
          ..cubicTo(2.25, 3.145, 3.145, 2.25, 4.25, 2.25)
          ..close();
        if (filled) {
          canvas.drawPath(tag, fill);
        } else {
          canvas.drawPath(tag, stroke);
          canvas.drawCircle(const Offset(5.5, 5.5), 0.55, fill);
        }
      case AppIconName.chart:
        if (filled) {
          canvas.drawRect(const Rect.fromLTRB(3, 8.5, 5.5, 13), fill);
          canvas.drawRect(const Rect.fromLTRB(6.75, 5.5, 9.25, 13), fill);
          canvas.drawRect(const Rect.fromLTRB(10.5, 2.5, 13, 13), fill);
        } else {
          canvas
            ..drawLine(
              const Offset(2.5, 13.5),
              const Offset(13.5, 13.5),
              stroke,
            )
            ..drawLine(const Offset(4.25, 12), const Offset(4.25, 8.5), stroke)
            ..drawLine(const Offset(8, 12), const Offset(8, 5.5), stroke)
            ..drawLine(const Offset(11.75, 12), const Offset(11.75, 3), stroke);
        }
      case AppIconName.grid:
        for (final left in const [2.5, 8.75]) {
          for (final top in const [2.5, 8.75]) {
            canvas.drawRRect(
              RRect.fromRectAndRadius(
                Rect.fromLTWH(left, top, 4.75, 4.75),
                const Radius.circular(1.4),
              ),
              stroke,
            );
          }
        }
      case AppIconName.graph:
        canvas
          ..drawLine(
            const Offset(2.75, 2.75),
            const Offset(2.75, 13.25),
            stroke,
          )
          ..drawLine(
            const Offset(2.75, 13.25),
            const Offset(13.25, 13.25),
            stroke,
          )
          ..drawPath(
            Path()
              ..moveTo(4.25, 10.75)
              ..lineTo(6.75, 7)
              ..lineTo(9, 9)
              ..lineTo(12.25, 4.5),
            stroke,
          );
      case AppIconName.calendar:
        canvas
          ..drawRRect(
            RRect.fromRectAndRadius(
              const Rect.fromLTWH(2.75, 4, 10.5, 9.5),
              const Radius.circular(2),
            ),
            stroke,
          )
          ..drawLine(
            const Offset(2.75, 6.75),
            const Offset(13.25, 6.75),
            stroke,
          )
          ..drawLine(const Offset(5.5, 2.75), const Offset(5.5, 5), stroke)
          ..drawLine(const Offset(10.5, 2.75), const Offset(10.5, 5), stroke);
        canvas
          ..drawCircle(const Offset(5.5, 9.25), 0.55, fill)
          ..drawCircle(const Offset(8, 9.25), 0.55, fill)
          ..drawCircle(const Offset(10.5, 9.25), 0.55, fill)
          ..drawCircle(const Offset(5.5, 11.25), 0.55, fill)
          ..drawCircle(const Offset(8, 11.25), 0.55, fill);
      case AppIconName.user:
        if (filled) {
          canvas.drawCircle(const Offset(8, 5), 2.75, fill);
          canvas.drawPath(
            Path()
              ..moveTo(2.75, 13.75)
              ..cubicTo(3.3, 11.15, 5.4, 9.5, 8, 9.5)
              ..cubicTo(10.6, 9.5, 12.7, 11.15, 13.25, 13.75)
              ..close(),
            fill,
          );
        } else {
          canvas.drawCircle(const Offset(8, 5), 2.75, stroke);
          canvas.drawPath(
            Path()
              ..moveTo(2.75, 13.75)
              ..cubicTo(3.3, 11.15, 5.4, 9.5, 8, 9.5)
              ..cubicTo(10.6, 9.5, 12.7, 11.15, 13.25, 13.75),
            stroke,
          );
        }
      case AppIconName.history:
        if (filled) {
          canvas.drawPath(
            Path()
              ..moveTo(3, 3.5)
              ..lineTo(13, 3.5)
              ..cubicTo(13.55, 3.5, 14, 3.95, 14, 4.5)
              ..lineTo(14, 11.5)
              ..cubicTo(14, 12.05, 13.55, 12.5, 13, 12.5)
              ..lineTo(3, 12.5)
              ..cubicTo(2.45, 12.5, 2, 12.05, 2, 11.5)
              ..lineTo(2, 4.5)
              ..cubicTo(2, 3.95, 2.45, 3.5, 3, 3.5)
              ..close(),
            fill,
          );
        } else {
          canvas.drawPath(
            Path()
              ..moveTo(2.25, 8)
              ..arcToPoint(
                const Offset(8, 2.25),
                radius: const Radius.circular(5.75),
                largeArc: true,
                clockwise: false,
              )
              ..cubicTo(6.4, 2.25, 4.9, 2.9, 3.75, 4)
              ..lineTo(2.25, 5.5),
            stroke,
          );
          canvas.drawPath(
            Path()
              ..moveTo(2.25, 2.25)
              ..lineTo(2.25, 5.5)
              ..lineTo(5.5, 5.5),
            stroke,
          );
          canvas.drawCircle(const Offset(7, 10), 1.5, stroke);
          canvas.drawPath(
            Path()
              ..moveTo(8.5, 10)
              ..lineTo(8.5, 6.366)
              ..cubicTo(8.5, 5.947, 8.918, 5.657, 9.311, 5.804)
              ..lineTo(10.5, 6.25),
            stroke,
          );
        }
      case AppIconName.plus:
        canvas
          ..drawLine(const Offset(8, 2.75), const Offset(8, 13.25), stroke)
          ..drawLine(const Offset(2.75, 8), const Offset(13.25, 8), stroke);
      case AppIconName.close:
        canvas
          ..drawLine(
            const Offset(4.25, 4.25),
            const Offset(11.75, 11.75),
            stroke,
          )
          ..drawLine(
            const Offset(11.75, 4.25),
            const Offset(4.25, 11.75),
            stroke,
          );
      case AppIconName.filter:
        canvas.drawPath(
          Path()
            ..moveTo(2.75, 3.5)
            ..lineTo(13.25, 3.5)
            ..lineTo(9.4, 8.4)
            ..lineTo(9.4, 12.1)
            ..lineTo(6.6, 13.5)
            ..lineTo(6.6, 8.4)
            ..close(),
          stroke,
        );
      case AppIconName.search:
        canvas
          ..drawCircle(const Offset(7.2, 7.2), 4.2, stroke)
          ..drawLine(
            const Offset(10.4, 10.4),
            const Offset(13.2, 13.2),
            stroke,
          );
      case AppIconName.check:
        canvas.drawPath(
          Path()
            ..moveTo(3.25, 8.5)
            ..lineTo(6.5, 11.75)
            ..lineTo(12.75, 4.5),
          stroke,
        );
      case AppIconName.sun:
        canvas.drawCircle(const Offset(8, 8), 3, stroke);
        for (var i = 0; i < 8; i++) {
          final angle = i * math.pi / 4;
          final cos = math.cos(angle);
          final sin = math.sin(angle);
          canvas.drawLine(
            Offset(8 + 5.1 * cos, 8 + 5.1 * sin),
            Offset(8 + 6.9 * cos, 8 + 6.9 * sin),
            stroke,
          );
        }
      case AppIconName.moon:
        // Crescent = big disc minus a smaller offset disc.
        canvas.drawPath(
          Path.combine(
            PathOperation.difference,
            Path()..addOval(
              Rect.fromCircle(center: const Offset(8.4, 8), radius: 5.9),
            ),
            Path()..addOval(
              Rect.fromCircle(center: const Offset(5.4, 6.1), radius: 5.3),
            ),
          ),
          fill,
        );
      case AppIconName.device:
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(4.6, 1.8, 6.8, 12.4),
            const Radius.circular(1.8),
          ),
          stroke,
        );
        canvas.drawLine(const Offset(7, 12), const Offset(9, 12), stroke);
    }
  }

  @override
  bool shouldRepaint(_AppIconPainter old) =>
      old.name != name ||
      old.color != color ||
      old.strokeWidth != strokeWidth ||
      old.filled != filled;
}

/// Placeholder for the brand logos (the old app used @thesvg). The exact SVGs
/// are on the pending list; these glyphs keep the colors and the layout right.
class BrandGlyph extends StatelessWidget {
  const BrandGlyph({
    super.key,
    required this.name,
    this.size = 20,
    required this.color,
  });

  final String name;
  final double size;
  final Color color;

  static const Map<String, IconData> _icons = {
    'brand:apple': Icons.phone_iphone_rounded,
    'brand:google': Icons.g_mobiledata_rounded,
    'brand:notion': Icons.article_outlined,
    'brand:adobe': Icons.brush_outlined,
    'brand:netflix': Icons.movie_outlined,
    'brand:spotify': Icons.music_note_rounded,
    'brand:youtube': Icons.play_circle_outline,
    'brand:github': Icons.code_rounded,
    'brand:figma': Icons.design_services_outlined,
    'brand:openai': Icons.auto_awesome_outlined,
    'brand:claude': Icons.chat_bubble_outline,
    'brand:aws': Icons.cloud_outlined,
    'brand:deepseek': Icons.search_rounded,
  };

  @override
  Widget build(BuildContext context) {
    return Icon(_icons[name] ?? Icons.tag, size: size, color: color);
  }
}

/// Small helper for translucent chrome used across the home screen.
Color glassRim(bool isDark) =>
    isDark ? const Color(0x29FFFFFF) : const Color(0x14111111);

Color glassFill(bool isDark) =>
    isDark ? const Color(0x1FFFFFFF) : const Color(0x14111111);

Color softSurface(bool isDark) =>
    isDark ? const Color(0xFF232326) : const Color(0xFFF7F7FA);

Color softBorder(bool isDark) =>
    isDark ? const Color(0x0DFFFFFF) : const Color(0x0A111111);

/// `hex + '1F'` in the old code: a 12% tint of the given color.
Color tint(String? hex, double alpha) => hexColor(hex).withValues(alpha: alpha);
