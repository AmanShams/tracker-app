import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

/// Port of the old `MiniSparkline` (SVG): Catmull-Rom smoothed line, tapered
/// ribbon and a vertical gradient area fill.
class Sparkline extends StatelessWidget {
  const Sparkline({
    super.key,
    required this.values,
    required this.color,
    this.width = 52,
    this.height = 58,
  });

  final List<double> values;
  final Color color;
  final double width;
  final double height;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: width,
      height: height,
      child: CustomPaint(
        painter: _SparklinePainter(values: values, color: color, height: height),
      ),
    );
  }
}

class _SparklinePainter extends CustomPainter {
  _SparklinePainter({required this.values, required this.color, required this.height});

  final List<double> values;
  final Color color;
  final double height;

  @override
  void paint(Canvas canvas, Size size) {
    if (values.length < 2) return;

    final max = math.max(values.reduce(math.max), 1).toDouble();
    final min = math.min(values.reduce(math.min), 0).toDouble();
    final range = math.max(max - min, 1).toDouble();
    final stepX = size.width / math.max(values.length - 1, 1);

    final base = <Offset>[
      for (var i = 0; i < values.length; i++)
        Offset(
          i * stepX,
          i == 0 ? size.height - 1 : size.height - ((values[i] - min) / range) * (size.height - 8) - 4,
        ),
    ];

    // Catmull-Rom, 10 samples per segment (same as the old code).
    final points = <Offset>[];
    const samples = 10;
    for (var i = 0; i < base.length - 1; i++) {
      final p0 = i > 0 ? base[i - 1] : base[i];
      final p1 = base[i];
      final p2 = base[i + 1];
      final p3 = i + 2 < base.length ? base[i + 2] : p2;
      for (var s = 0; s < samples; s++) {
        final t = s / samples;
        final t2 = t * t;
        final t3 = t2 * t;
        points.add(
          Offset(
            0.5 * (2 * p1.dx + (-p0.dx + p2.dx) * t + (2 * p0.dx - 5 * p1.dx + 4 * p2.dx - p3.dx) * t2 + (-p0.dx + 3 * p1.dx - 3 * p2.dx + p3.dx) * t3),
            0.5 * (2 * p1.dy + (-p0.dy + p2.dy) * t + (2 * p0.dy - 5 * p1.dy + 4 * p2.dy - p3.dy) * t2 + (-p0.dy + 3 * p1.dy - 3 * p2.dy + p3.dy) * t3),
          ),
        );
      }
    }
    points.add(base.last);

    final line = Path()..moveTo(points.first.dx, points.first.dy);
    for (final p in points.skip(1)) {
      line.lineTo(p.dx, p.dy);
    }

    final area = Path.from(line)
      ..lineTo(size.width, size.height)
      ..lineTo(0, size.height)
      ..close();

    canvas.drawPath(
      area,
      Paint()
        ..shader = ui.Gradient.linear(
          Offset(0, 0),
          Offset(0, size.height),
          [color.withValues(alpha: 0.16), color.withValues(alpha: 0)],
        ),
    );

    // Tapered ribbon: needle thin at both ends, thick in the middle.
    const maxHalf = 1.1;
    final top = <Offset>[];
    final bottom = <Offset>[];
    for (var i = 0; i < points.length; i++) {
      final t = points.length > 1 ? i / (points.length - 1) : 0.5;
      final half = maxHalf * math.sin(math.pi * t);
      final prev = i > 0 ? points[i - 1] : points[i];
      final next = i + 1 < points.length ? points[i + 1] : points[i];
      final dx = next.dx - prev.dx;
      final dy = next.dy - prev.dy;
      final len = math.sqrt(dx * dx + dy * dy);
      final safe = len == 0 ? 1.0 : len;
      final nx = -dy / safe;
      final ny = dx / safe;
      top.add(Offset(points[i].dx + nx * half, points[i].dy + ny * half));
      bottom.add(Offset(points[i].dx - nx * half, points[i].dy - ny * half));
    }

    final ribbon = Path()..moveTo(top.first.dx, top.first.dy);
    for (final p in top.skip(1)) {
      ribbon.lineTo(p.dx, p.dy);
    }
    for (final p in bottom.reversed) {
      ribbon.lineTo(p.dx, p.dy);
    }
    ribbon.close();

    canvas.drawPath(ribbon, Paint()..color = color.withValues(alpha: 0.55));
  }

  @override
  bool shouldRepaint(_SparklinePainter old) =>
      old.color != color || old.height != height || !_sameValues(old.values, values);

  static bool _sameValues(List<double> a, List<double> b) {
    if (a.length != b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i] != b[i]) return false;
    }
    return true;
  }
}
