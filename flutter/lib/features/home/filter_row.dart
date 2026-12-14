import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../widgets/app_icon.dart';
import '../../widgets/category_icon.dart';
import '../../widgets/glass_icon_button.dart';
import 'home_state.dart';

const _filters = [TxFilter.all, TxFilter.expense, TxFilter.income];
const _labels = {
  TxFilter.all: 'All',
  TxFilter.expense: 'Expense',
  TxFilter.income: 'Income',
};

/// Pills row. Watches only the filter state, never the transaction list.
class FilterRow extends ConsumerWidget {
  const FilterRow({super.key, required this.anchorKey});

  final GlobalKey anchorKey;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final filter = ref.watch(homeFilterProvider);
    final names = ref.watch(homeCategoryNamesProvider);

    final activeBg = isDark ? const Color(0x38FFFFFF) : const Color(0x24111111);
    final rim = isDark ? const Color(0x29FFFFFF) : const Color(0x14111111);

    return Row(
      children: [
        for (final type in _filters) ...[
          GestureDetector(
            onTap: () {
              HapticFeedback.selectionClick();
              ref.read(homeFilterProvider.notifier).setType(type);
            },
            child: Container(
              height: 40,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              decoration: BoxDecoration(
                color: isDark
                    ? const Color(0x14FFFFFF)
                    : const Color(0x0A111111),
                borderRadius: BorderRadius.circular(100),
                border: Border.all(color: rim, width: 0.5),
              ),
              alignment: Alignment.center,
              child: Stack(
                children: [
                  if (filter.type == type)
                    Positioned.fill(
                      child: DecoratedBox(
                        decoration: BoxDecoration(
                          color: activeBg,
                          borderRadius: BorderRadius.circular(100),
                        ),
                      ),
                    ),
                  Text(
                    _labels[type]!,
                    style:
                        (filter.type == type
                                ? ZType.filterActive
                                : ZType.filterInactive)
                            .copyWith(
                              color: filter.type == type
                                  ? colors.text
                                  : colors.textSecondary,
                            ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 8),
        ],
        if (names.isNotEmpty)
          Expanded(
            child: Align(
              alignment: Alignment.centerRight,
              child: SizedBox(
                key: anchorKey,
                width: 40,
                height: 40,
                child: GlassIconButton(
                  name: AppIconName.filter,
                  size: 40,
                  iconSize: 18,
                  active: filter.isCategoryFilterActive,
                  accessibilityLabel: 'Filter categories',
                  onTap: () => showCategoryFilter(context, ref, anchorKey),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/// Glass panel anchored under the filter button. Same width, radius and rows
/// as the old dropdown.
Future<void> showCategoryFilter(
  BuildContext context,
  WidgetRef ref,
  GlobalKey anchorKey,
) async {
  final box = anchorKey.currentContext?.findRenderObject() as RenderBox?;
  final overlay = Overlay.of(context).context.findRenderObject() as RenderBox?;
  if (box == null || overlay == null) return;
  final origin = box.localToGlobal(Offset.zero, ancestor: overlay);

  await showGeneralDialog(
    context: context,
    barrierDismissible: true,
    barrierLabel: 'Close',
    barrierColor: Colors.transparent,
    transitionDuration: const Duration(milliseconds: 140),
    pageBuilder: (context, _, _) {
      return _CategoryFilterOverlay(
        anchorTop: origin.dy + box.size.height + 8,
        anchorRight: overlay.size.width - (origin.dx + box.size.width),
      );
    },
    transitionBuilder: (context, animation, _, child) =>
        FadeTransition(opacity: animation, child: child),
  );
}

class _CategoryFilterOverlay extends ConsumerWidget {
  const _CategoryFilterOverlay({
    required this.anchorTop,
    required this.anchorRight,
  });

  final double anchorTop;
  final double anchorRight;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final rim = isDark ? const Color(0x29FFFFFF) : const Color(0x14111111);

    final filter = ref.watch(homeFilterProvider);
    final names = ref.watch(homeCategoryNamesProvider);
    final meta = ref.watch(homeCategoryMetaProvider);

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
                right: anchorRight < 12 ? 12 : anchorRight,
                child: GestureDetector(
                  onTap: () {},
                  child: Container(
                    width: 218,
                    constraints: const BoxConstraints(maxHeight: 300 + 60),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(26),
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
                      borderRadius: BorderRadius.circular(26),
                      // Same glass as the floating tab bar.
                      child: BackdropFilter(
                        filter: ImageFilter.blur(
                          sigmaX: isDark ? 18 : 12,
                          sigmaY: isDark ? 18 : 12,
                        ),
                        child: ColoredBox(
                          color: isDark
                              ? const Color(0x33000000)
                              : const Color(0x33FFFFFF),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              if (filter.isCategoryFilterActive)
                                Align(
                                  alignment: Alignment.centerRight,
                                  child: Padding(
                                    padding: const EdgeInsets.fromLTRB(
                                      12,
                                      8,
                                      12,
                                      2,
                                    ),
                                    child: GestureDetector(
                                      onTap: () => ref
                                          .read(homeFilterProvider.notifier)
                                          .clearCategories(),
                                      // No `alignment` here: it would make the
                                      // pill grow to the panel width.
                                      child: Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 12,
                                          vertical: 4,
                                        ),
                                        decoration: BoxDecoration(
                                          color: isDark
                                              ? const Color(0x14FFFFFF)
                                              : const Color(0x0A111111),
                                          borderRadius: BorderRadius.circular(
                                            100,
                                          ),
                                          border: Border.all(
                                            color: rim,
                                            width: 0.5,
                                          ),
                                        ),
                                        child: Text(
                                          'Show all',
                                          style: ZType.link.copyWith(
                                            fontSize: 12,
                                            fontWeight: FontWeight.w500,
                                            color: isDark
                                                ? colors.primary
                                                : colors.text,
                                            decoration: TextDecoration.none,
                                          ),
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              Flexible(
                                child: ListView.builder(
                                  shrinkWrap: true,
                                  padding: const EdgeInsets.symmetric(
                                    vertical: 8,
                                  ),
                                  itemCount: names.length,
                                  itemBuilder: (context, index) {
                                    final name = names[index];
                                    final tx = meta[name];
                                    final hidden = filter.hiddenCategories
                                        .contains(name);
                                    return GestureDetector(
                                      behavior: HitTestBehavior.opaque,
                                      onTap: () => ref
                                          .read(homeFilterProvider.notifier)
                                          .toggleCategory(name),
                                      child: Padding(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 12,
                                          vertical: 9,
                                        ),
                                        child: Row(
                                          children: [
                                            CategoryIcon(
                                              name: tx?.categoryIcon,
                                              size: 23,
                                              color: hidden
                                                  ? colors.textTertiary
                                                  : categoryColor(
                                                      tx?.categoryColor,
                                                    ),
                                            ),
                                            const SizedBox(width: 9),
                                            Expanded(
                                              child: Text(
                                                name,
                                                maxLines: 1,
                                                overflow: TextOverflow.ellipsis,
                                                style: TextStyle(
                                                  fontFamily: ZType.family,
                                                  fontSize: 14,
                                                  fontWeight: FontWeight.w400,
                                                  letterSpacing: -0.1,
                                                  height: 18 / 14,
                                                  color: hidden
                                                      ? colors.textTertiary
                                                      : colors.text,
                                                  decoration: hidden
                                                      ? TextDecoration
                                                            .lineThrough
                                                      : TextDecoration.none,
                                                  decorationColor:
                                                      colors.textTertiary,
                                                ),
                                              ),
                                            ),
                                            if (!hidden)
                                              AppIcon(
                                                name: AppIconName.check,
                                                size: 24,
                                                color: colors.text,
                                                strokeWidth: 1,
                                              ),
                                          ],
                                        ),
                                      ),
                                    );
                                  },
                                ),
                              ),
                            ],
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
