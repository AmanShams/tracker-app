import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core/theme/tokens.dart';
import 'app_icon.dart';

/// Port of `components/ui/glass-icon-button.tsx`.
class GlassIconButton extends StatelessWidget {
  const GlassIconButton({
    super.key,
    required this.name,
    required this.onTap,
    this.size = 40,
    this.iconSize = 20,
    this.active = false,
    this.accessibilityLabel,
  });

  final AppIconName name;
  final VoidCallback onTap;
  final double size;
  final double iconSize;
  final bool active;
  final String? accessibilityLabel;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final foreground = active ? colors.primary : (isDark ? Colors.white : const Color(0xFF111111));
    final rim = active
        ? colors.primary.withValues(alpha: 0.45)
        : (isDark ? const Color(0x29FFFFFF) : const Color(0x14111111));

    return Semantics(
      label: accessibilityLabel,
      button: true,
      child: GestureDetector(
        onTap: () {
          HapticFeedback.selectionClick();
          onTap();
        },
        child: Container(
          width: size,
          height: size,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: active
                ? colors.primary.withValues(alpha: isDark ? 0.28 : 0.14)
                : (isDark ? const Color(0x1FFFFFFF) : const Color(0x14111111)),
            border: Border.all(color: rim, width: 0.5),
          ),
          alignment: Alignment.center,
          child: AppIcon(
            name: name,
            size: iconSize,
            color: foreground,
            strokeWidth: 1.6,
          ),
        ),
      ),
    );
  }
}
