import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../models/category.dart';
import '../../models/transaction.dart';
import '../../state/providers.dart';
import '../../widgets/action_popup.dart';
import '../../widgets/app_icon.dart';
import '../../widgets/category_card.dart';
import '../../widgets/category_icon.dart';
import '../../widgets/glass_icon_button.dart';
import '../../widgets/main_header.dart';
import '../../widgets/type_filter.dart';
import 'category_form.dart';

const _cardGap = 8.0;

/// Port of `app/(tabs)/categories.tsx`: pinned header, type filter, 3-column grid.
class CategoriesScreen extends ConsumerStatefulWidget {
  const CategoriesScreen({super.key});

  @override
  ConsumerState<CategoriesScreen> createState() => _CategoriesScreenState();
}

class _CategoriesScreenState extends ConsumerState<CategoriesScreen> {
  CategoryType _tab = CategoryType.expense;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    final categories =
        ref.watch(categoriesProvider).value ?? const <Category>[];
    final txs = ref.watch(transactionsProvider).value ?? const <Transaction>[];

    final counts = <String, int>{};
    for (final tx in txs) {
      counts[tx.categoryId] = (counts[tx.categoryId] ?? 0) + 1;
    }

    final visible =
        [
          for (final cat in categories)
            if (cat.type == _tab && !cat.isArchived) cat,
        ]..sort((a, b) {
          final aBrand = a.icon.startsWith('brand:') ? 1 : 0;
          final bBrand = b.icon.startsWith('brand:') ? 1 : 0;
          return aBrand.compareTo(bBrand);
        });

    return Container(
      color: colors.bg,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 15),
            child: Column(
              children: [
                const MainHeader(),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Categories',
                      style: ZType.headingLarge.copyWith(
                        fontSize: 28,
                        height: 34 / 28,
                        color: colors.text,
                      ),
                    ),
                    GlassIconButton(
                      name: AppIconName.plus,
                      onTap: () => pushCategoryForm(context),
                      accessibilityLabel: 'Create category',
                    ),
                  ],
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            decoration: BoxDecoration(
              border: Border(
                bottom: BorderSide(color: colors.separator, width: 0.5),
              ),
            ),
            child: TypeFilter(
              value: _tab,
              onChange: (next) => setState(() => _tab = next),
            ),
          ),
          Expanded(
            child: LayoutBuilder(
              builder: (context, constraints) {
                final cardWidth =
                    (constraints.maxWidth - 28 - _cardGap * 2) / 3;
                return ListView(
                  padding: const EdgeInsets.fromLTRB(14, 10, 14, 120),
                  children: [
                    Wrap(
                      spacing: _cardGap,
                      runSpacing: _cardGap,
                      children: [
                        for (final cat in visible)
                          CategoryCard(
                            key: ValueKey(cat.id),
                            category: cat,
                            width: cardWidth,
                            count: counts[cat.id] ?? 0,
                            onLongPress: () {
                              HapticFeedback.mediumImpact();
                              _openActions(context, cat);
                            },
                          ),
                      ],
                    ),
                    if (visible.isEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 40),
                        child: Center(
                          child: Text(
                            'No categories yet',
                            style: ZType.bodySmall.copyWith(
                              fontSize: 14,
                              color: colors.textTertiary,
                            ),
                          ),
                        ),
                      ),
                  ],
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  void _openActions(BuildContext context, Category category) {
    ActionPopup.show(
      context,
      icon: Container(
        width: 60,
        height: 60,
        decoration: BoxDecoration(
          color: categoryColor(category.color).withValues(alpha: 0.12),
          borderRadius: BorderRadius.circular(20),
        ),
        alignment: Alignment.center,
        child: CategoryIcon(
          name: category.icon,
          size: 30,
          color: categoryColor(category.color),
        ),
      ),
      title: category.name,
      subtitle: 'Edit or delete this category',
      onEdit: () => pushCategoryForm(context, editId: category.id),
      onDelete: () => ref.read(categoriesProvider.notifier).delete(category.id),
    );
  }
}
