import 'package:flutter/material.dart';

import '../core/theme/tokens.dart';
import '../core/theme/typography.dart';
import '../models/category.dart';
import 'category_glow.dart';
import 'category_icon.dart';

/// Port of `oneLineName` in `components/category-card.tsx`.
String oneLineName(String name) {
  if (name.length <= 11) return name;
  var out = '';
  for (final word in name.split(RegExp(r'\s+'))) {
    final next = out.isEmpty ? word : '$out $word';
    if (next.length > 11) break;
    out = next;
  }
  out = out.replaceFirst(RegExp(r'\s*&\s*$'), '').trim();
  if (out.isNotEmpty) return out;
  final cut = name.length <= 10 ? name : name.substring(0, 10).trimRight();
  return '$cut…';
}

/// Port of `components/category-card.tsx`: square grid tile with a glow,
/// the usage count and a one-line name.
class CategoryCard extends StatelessWidget {
  const CategoryCard({
    super.key,
    required this.category,
    required this.width,
    this.count = 0,
    this.onLongPress,
  });

  final Category category;
  final double width;
  final int count;
  final VoidCallback? onLongPress;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    return GestureDetector(
      onLongPress: onLongPress,
      child: Container(
        width: width,
        height: width,
        decoration: BoxDecoration(
          gradient: categoryGradient(
            categoryColor(category.color),
            isDark: isDark,
          ),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: isDark ? const Color(0x14FFFFFF) : const Color(0x0A111111),
            width: 0.5,
          ),
        ),
        clipBehavior: Clip.antiAlias,
        child: Stack(
          children: [
            Positioned.fill(child: CategoryGlow(color: category.color)),
            if (count > 0)
              Positioned(
                top: 7,
                right: 9,
                child: Text.rich(
                  TextSpan(
                    children: [
                      TextSpan(
                        text: '$count',
                        style: TextStyle(
                          fontFamily: ZType.family,
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          letterSpacing: -0.2,
                          color: colors.text,
                        ),
                      ),
                      TextSpan(
                        text: ' trx',
                        style: TextStyle(
                          fontFamily: ZType.family,
                          fontSize: 9.5,
                          fontWeight: FontWeight.w500,
                          letterSpacing: -0.1,
                          color: colors.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            Center(
              child: CategoryIcon(
                name: category.icon,
                size: 36,
                color: categoryColor(category.color),
              ),
            ),
            Positioned(
              left: 0,
              right: 0,
              bottom: 0,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(9, 2, 9, 8),
                child: Text(
                  oneLineName(category.name),
                  maxLines: 1,
                  textAlign: TextAlign.center,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontFamily: ZType.family,
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                    letterSpacing: -0.1,
                    height: 1.25,
                    color: colors.text,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
