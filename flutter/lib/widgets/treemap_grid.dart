import 'package:flutter/material.dart';

import '../core/theme/tokens.dart';
import '../core/theme/typography.dart';
import 'category_icon.dart';

/// One tile of the treemap.
class TreemapCell {
  const TreemapCell({
    required this.label,
    required this.value,
    required this.color,
    required this.icon,
    this.share = 0,
  });

  final String label;
  final double value;
  final Color color;
  final String icon;

  /// 0..1 part of the whole. Shown as a percentage inside the tile.
  final double share;
}

/// Squarified treemap, the same layout the SubGrid reference uses
/// (Bruls, Huizing and van Wijk). Cells are sorted by value already, so the
/// biggest one takes the top-left area.
class TreemapGrid extends StatelessWidget {
  const TreemapGrid({
    super.key,
    required this.cells,
    required this.height,
    this.gap = 4,
  });

  final List<TreemapCell> cells;
  final double height;
  final double gap;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    final total = cells.fold(0.0, (sum, cell) => sum + cell.value);
    if (cells.isEmpty || total <= 0) {
      return SizedBox(
        height: height,
        child: Center(
          child: Text(
            'Nothing here yet',
            style: ZType.txSubtitle.copyWith(color: colors.textTertiary),
          ),
        ),
      );
    }

    return SizedBox(
      height: height,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final rects = _squarify(
            areas: [for (final cell in cells) cell.value],
            width: constraints.maxWidth,
            height: height,
            gap: gap,
          );

          return Stack(
            children: [
              for (var i = 0; i < cells.length; i++)
                if (i < rects.length)
                  Positioned(
                    left: rects[i].left,
                    top: rects[i].top,
                    width: rects[i].width,
                    height: rects[i].height,
                    child: _Tile(
                      cell: cells[i],
                      isDark: isDark,
                      colors: colors,
                    ),
                  ),
            ],
          );
        },
      ),
    );
  }

  static List<Rect> _squarify({
    required List<double> areas,
    required double width,
    required double height,
    required double gap,
  }) {
    final total = areas.fold(0.0, (sum, area) => sum + area);
    if (total <= 0 || width <= 0 || height <= 0) return const [];

    final scaled = [for (final area in areas) area / total * width * height];
    final out = <Rect>[];
    _squarifyRows(scaled, const [], _Bounds(0, 0, width, height), out, gap);
    return out;
  }

  static void _squarifyRows(
    List<double> remaining,
    List<double> row,
    _Bounds bounds,
    List<Rect> out,
    double gap,
  ) {
    if (remaining.isEmpty) {
      _layoutRow(row, bounds, out, gap);
      return;
    }

    final next = remaining.first;
    final withNext = [...row, next];

    if (row.isEmpty ||
        _worstRatio(row, bounds) >= _worstRatio(withNext, bounds)) {
      _squarifyRows(remaining.sublist(1), withNext, bounds, out, gap);
    } else {
      final nextBounds = _layoutRow(row, bounds, out, gap);
      _squarifyRows(remaining, const [], nextBounds, out, gap);
    }
  }

  static double _worstRatio(List<double> row, _Bounds bounds) {
    if (row.isEmpty) return double.infinity;

    final areaSum = row.fold(0.0, (sum, area) => sum + area);
    final shortSide = bounds.w < bounds.h ? bounds.w : bounds.h;
    if (shortSide <= 0) return double.infinity;
    final thickness = areaSum / shortSide;

    var worst = 0.0;
    for (final area in row) {
      final length = area / thickness;
      final ratio = thickness > length
          ? thickness / length
          : length / thickness;
      if (ratio > worst) worst = ratio;
    }
    return worst;
  }

  static _Bounds _layoutRow(
    List<double> row,
    _Bounds bounds,
    List<Rect> out,
    double gap,
  ) {
    if (row.isEmpty) return bounds;

    final areaSum = row.fold(0.0, (sum, area) => sum + area);
    final horizontal = bounds.w >= bounds.h;
    final shortSide = horizontal ? bounds.h : bounds.w;
    if (shortSide <= 0) return bounds;

    final thickness = areaSum / shortSide;
    var offset = 0.0;

    for (final area in row) {
      final length = thickness == 0 ? 0.0 : area / thickness;
      final w = horizontal ? thickness - gap : length - gap;
      final h = horizontal ? length - gap : thickness - gap;
      final x = horizontal ? bounds.x + gap / 2 : bounds.x + offset + gap / 2;
      final y = horizontal ? bounds.y + offset + gap / 2 : bounds.y + gap / 2;
      out.add(Rect.fromLTWH(x, y, w > 0 ? w : 0, h > 0 ? h : 0));
      offset += length;
    }

    if (horizontal) {
      return _Bounds(
        bounds.x + thickness,
        bounds.y,
        bounds.w - thickness,
        bounds.h,
      );
    }
    return _Bounds(
      bounds.x,
      bounds.y + thickness,
      bounds.w,
      bounds.h - thickness,
    );
  }
}

class _Bounds {
  const _Bounds(this.x, this.y, this.w, this.h);

  final double x;
  final double y;
  final double w;
  final double h;
}

class _Tile extends StatelessWidget {
  const _Tile({required this.cell, required this.isDark, required this.colors});

  final TreemapCell cell;
  final bool isDark;
  final ZenColors colors;

  @override
  Widget build(BuildContext context) {
    final showIcon = cell.value > 0;
    return LayoutBuilder(
      builder: (context, constraints) {
        final w = constraints.maxWidth;
        final h = constraints.maxHeight;
        final showLabel = w >= 52 && h >= 40;
        final showPercent = w >= 46 && h >= 56;
        final showValue = w >= 62 && h >= 74;
        final iconOnly = !showLabel && w >= 22 && h >= 22;

        return Container(
          decoration: BoxDecoration(
            gradient: categoryGradient(cell.color, isDark: isDark),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(
              color: isDark ? const Color(0x14FFFFFF) : const Color(0x0A111111),
              width: 0.5,
            ),
          ),
          padding: EdgeInsets.all(iconOnly ? 4 : 7),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              if (showIcon || iconOnly)
                CategoryIcon(
                  name: cell.icon,
                  size: iconOnly ? 16 : 17,
                  color: cell.color,
                ),
              if (showLabel)
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      cell.label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontFamily: ZType.family,
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                        letterSpacing: -0.2,
                        height: 1.2,
                        color: colors.text,
                      ),
                    ),
                    if (showPercent)
                      Text(
                        _percent(cell.share),
                        maxLines: 1,
                        style: TextStyle(
                          fontFamily: ZType.family,
                          fontSize: 10,
                          fontWeight: FontWeight.w500,
                          letterSpacing: -0.1,
                          height: 1.2,
                          color: colors.text,
                        ),
                      ),
                    if (showValue)
                      Text(
                        groupedShort(cell.value),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          fontFamily: ZType.family,
                          fontSize: 9.5,
                          fontWeight: FontWeight.w400,
                          letterSpacing: -0.1,
                          height: 1.2,
                          color: colors.textSecondary,
                        ),
                      ),
                  ],
                ),
            ],
          ),
        );
      },
    );
  }
}

String _percent(double share) {
  if (share <= 0) return '0%';
  final value = share * 100;
  if (value < 1) return '<1%';
  return '${value.round()}%';
}

/// `1234567` -> `12.3L`, `12345678` -> `1.2Cr` (short labels for small tiles).
String groupedShort(double value) {
  final abs = value.abs();
  final sign = value < 0 ? '-' : '';
  if (abs >= 10000000) return '$sign${(abs / 10000000).toStringAsFixed(1)}Cr';
  if (abs >= 100000) return '$sign${(abs / 100000).toStringAsFixed(1)}L';
  if (abs >= 1000) return '$sign${(abs / 1000).toStringAsFixed(1)}k';
  return '$sign${abs.toStringAsFixed(0)}';
}
