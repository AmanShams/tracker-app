import 'package:flutter/material.dart';

import '../core/theme/tokens.dart';

/// Port of `components/category-glow.tsx`: a soft radial tint behind the icon.
/// A plain gradient, so it costs nothing to paint.
class CategoryGlow extends StatelessWidget {
  const CategoryGlow({super.key, required this.color, this.strength = 1});

  final String color;
  final double strength;

  @override
  Widget build(BuildContext context) {
    final base = hexColor(color);
    return IgnorePointer(
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: RadialGradient(
            center: const Alignment(0, -0.24),
            radius: 0.62,
            colors: [
              base.withValues(alpha: 0.10 * strength),
              base.withValues(alpha: 0.035 * strength),
              base.withValues(alpha: 0),
            ],
            stops: const [0, 0.55, 1],
          ),
        ),
        child: const SizedBox.expand(),
      ),
    );
  }
}
