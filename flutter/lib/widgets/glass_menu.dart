import 'dart:math' as math;
import 'dart:ui';

import 'package:flutter/material.dart';

import '../core/theme/tokens.dart';
import '../core/theme/typography.dart';
import 'app_icon.dart';

/// One row in a glass menu.
class GlassMenuItem {
  const GlassMenuItem({
    required this.value,
    required this.label,
    this.trailing,
  });

  final String value;
  final String label;
  final String? trailing;
}

/// Glass panel under a button, same look as the Home category filter dropdown.
/// The list scrolls when it is taller than [maxHeight].
Future<void> showGlassMenu(
  BuildContext context, {
  required GlobalKey anchorKey,
  required List<GlassMenuItem> items,
  required String selected,
  required ValueChanged<String> onPick,
  double width = 190,
  double maxHeight = 360,
}) async {
  final box = anchorKey.currentContext?.findRenderObject() as RenderBox?;
  final overlay = Overlay.of(context).context.findRenderObject() as RenderBox?;
  if (box == null || overlay == null) return;

  final origin = box.localToGlobal(Offset.zero, ancestor: overlay);
  final anchorTop = origin.dy + box.size.height + 8;
  final spaceBelow = overlay.size.height - anchorTop - 16;
  final height = math.min<double>(maxHeight, math.max<double>(spaceBelow, 120));

  // Right edge of the panel under the button, kept inside the screen.
  final maxLeft = math.max(8.0, overlay.size.width - width - 8);
  final left = (origin.dx + box.size.width - width).clamp(8.0, maxLeft).toDouble();

  await showGeneralDialog(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Close',
    barrierColor: Colors.transparent,
    transitionDuration: const Duration(milliseconds: 140),
    pageBuilder: (context, _, _) => _GlassMenuOverlay(
      anchorTop: anchorTop,
      left: left,
      width: width,
      height: height,
      items: items,
      selected: selected,
      onPick: (value) {
        Navigator.of(context).pop();
        onPick(value);
      },
    ),
    transitionBuilder: (context, animation, _, child) =>
        FadeTransition(opacity: animation, child: child),
  );
}

class _GlassMenuOverlay extends StatelessWidget {
  const _GlassMenuOverlay({
    required this.anchorTop,
    required this.left,
    required this.width,
    required this.height,
    required this.items,
    required this.selected,
    required this.onPick,
  });

  final double anchorTop;
  final double left;
  final double width;
  final double height;
  final List<GlassMenuItem> items;
  final String selected;
  final ValueChanged<String> onPick;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final rim = isDark ? const Color(0x29FFFFFF) : const Color(0x14111111);

    return Material(
      type: MaterialType.transparency,
      child: GestureDetector(
        onTap: () => Navigator.of(context).maybePop(),
        child: ColoredBox(
          color: const Color(0x1F000000),
          child: Stack(
            children: [
              Positioned(
                top: anchorTop,
                left: left,
                child: GestureDetector(
                  onTap: () {},
                  child: Container(
                    width: width,
                    constraints: BoxConstraints(maxHeight: height),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(color: rim, width: 0.5),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.18),
                          blurRadius: 24,
                          offset: const Offset(0, 12),
                        ),
                      ],
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(24),
                      child: BackdropFilter(
                        filter: ImageFilter.blur(
                          sigmaX: isDark ? 18 : 12,
                          sigmaY: isDark ? 18 : 12,
                        ),
                        child: ColoredBox(
                          color: isDark
                              ? const Color(0x33000000)
                              : const Color(0x33FFFFFF),
                          child: ListView.builder(
                            shrinkWrap: true,
                            padding: const EdgeInsets.symmetric(vertical: 6),
                            itemCount: items.length,
                            itemBuilder: (context, index) {
                              final item = items[index];
                              final active = item.value == selected;
                              return GestureDetector(
                                behavior: HitTestBehavior.opaque,
                                onTap: () => onPick(item.value),
                                child: Padding(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                    vertical: 9,
                                  ),
                                  child: Row(
                                    children: [
                                      Expanded(
                                        child: Text(
                                          item.label,
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: TextStyle(
                                            fontFamily: ZType.family,
                                            fontSize: 14,
                                            fontWeight: active
                                                ? FontWeight.w600
                                                : FontWeight.w400,
                                            letterSpacing: -0.2,
                                            height: 18 / 14,
                                            color: colors.text,
                                          ),
                                        ),
                                      ),
                                      if (item.trailing != null) ...[
                                        const SizedBox(width: 8),
                                        Text(
                                          item.trailing!,
                                          style: ZType.caption.copyWith(
                                            color: colors.textTertiary,
                                          ),
                                        ),
                                      ],
                                      if (active) ...[
                                        const SizedBox(width: 8),
                                        AppIcon(
                                          name: AppIconName.check,
                                          size: 18,
                                          color: colors.text,
                                          strokeWidth: 1.2,
                                        ),
                                      ],
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
