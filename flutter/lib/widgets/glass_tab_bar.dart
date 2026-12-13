import 'dart:ui';

import 'package:flutter/material.dart';

import 'app_icon.dart';
import 'animated_scale.dart';

/// Floating glass tab bar from `app/(tabs)/_layout.tsx`:
/// 240×60 pill, radius 34, four 56 px slots, plus a 58 px round add button.
class GlassTabBar extends StatelessWidget {
  const GlassTabBar({
    super.key,
    required this.currentIndex,
    required this.onSelect,
    required this.onAdd,
  });

  final int currentIndex;
  final ValueChanged<int> onSelect;
  final VoidCallback onAdd;

  static const _tabs = [
    (AppIconName.home, 'Home'),
    (AppIconName.tag, 'Categories'),
    (AppIconName.chart, 'Stats'),
    (AppIconName.user, 'Profile'),
  ];

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final foreground = isDark ? Colors.white : const Color(0xFF111111);
    final rim = isDark ? const Color(0x29FFFFFF) : const Color(0x14111111);
    final bottomInset = MediaQuery.paddingOf(context).bottom;

    return Padding(
      padding: EdgeInsets.only(
        left: 16,
        right: 16,
        top: 8,
        bottom: bottomInset > 0 ? 14 : 14,
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(34),
            child: SizedBox(
              width: 240,
              height: 60,
              child: Stack(
                children: [
                  Positioned.fill(
                    child: BackdropFilter(
                      filter: ImageFilter.blur(
                        sigmaX: isDark ? 18 : 12,
                        sigmaY: isDark ? 18 : 12,
                      ),
                      child: ColoredBox(
                        color: isDark ? const Color(0x33000000) : const Color(0x33FFFFFF),
                      ),
                    ),
                  ),
                  Positioned.fill(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(34),
                        border: Border.all(color: rim, width: 0.5),
                      ),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 2),
                    child: Row(
                      children: [
                        for (var i = 0; i < _tabs.length; i++)
                          Expanded(
                            child: AnimatedScaleTap(
                              haptic: true,
                              onTap: () => onSelect(i),
                              child: Container(
                                width: 56,
                                height: 56,
                                margin: const EdgeInsets.symmetric(horizontal: 2),
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  color: i == currentIndex
                                      ? (isDark ? const Color(0x1FFFFFFF) : const Color(0x14111111))
                                      : Colors.transparent,
                                ),
                                alignment: Alignment.center,
                                child: AppIcon(
                                  name: _tabs[i].$1,
                                  size: 23,
                                  filled: i == currentIndex,
                                  color: foreground,
                                  strokeWidth: i == currentIndex ? 1.5 : 0.8,
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 12),
          AnimatedScaleTap(
            haptic: true,
            onTap: onAdd,
            child: Container(
              width: 58,
              height: 58,
              decoration: BoxDecoration(
                color: foreground,
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.24),
                    blurRadius: 16,
                    offset: const Offset(0, 10),
                  ),
                ],
              ),
              alignment: Alignment.center,
              child: AppIcon(
                name: AppIconName.plus,
                size: 35,
                color: isDark ? const Color(0xFF111111) : Colors.white,
                strokeWidth: 2,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
