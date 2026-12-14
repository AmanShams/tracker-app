import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/money.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../models/transaction.dart';
import '../../state/providers.dart';
import '../../widgets/app_icon.dart';
import '../../widgets/category_icon.dart';
import '../../widgets/glass_icon_button.dart';
import '../../widgets/main_header.dart';
import '../../widgets/treemap_grid.dart';

/// Stats page.
/// - Header like the Categories tab, with a glass range dropdown on the right.
/// - Two SubGrid-style treemaps: where the expense goes, and where the income
///   comes from. The biggest category takes the top-left area.
/// - A breakdown list under each treemap.
/// Only completed and pending transactions count. Cancelled/scheduled are
/// ignored.
class StatsScreen extends ConsumerStatefulWidget {
  const StatsScreen({super.key});

  @override
  ConsumerState<StatsScreen> createState() => _StatsScreenState();
}

enum _Range { month, threeMonths, year, all }

extension on _Range {
  String get label => switch (this) {
    _Range.month => 'This month',
    _Range.threeMonths => 'Last 3 months',
    _Range.year => 'This year',
    _Range.all => 'All time',
  };

  DateTime? get cutoff {
    final now = DateTime.now();
    return switch (this) {
      _Range.month => DateTime(now.year, now.month, 1),
      _Range.threeMonths => DateTime(now.year, now.month - 2, 1),
      _Range.year => DateTime(now.year, 1, 1),
      _Range.all => null,
    };
  }
}

class _StatsScreenState extends ConsumerState<StatsScreen> {
  _Range _range = _Range.month;
  final GlobalKey _rangeKey = GlobalKey();

  DateTime? _parseDate(String raw) {
    if (raw.isEmpty) return null;
    final iso = DateTime.tryParse(raw);
    if (iso != null) return iso;
    try {
      return DateTime.parse(raw);
    } catch (_) {
      return null;
    }
  }

  List<Transaction> _inRange(List<Transaction> all) {
    final cutoff = _range.cutoff;
    return all.where((tx) {
      if (tx.isCancelled || tx.isScheduled) return false;
      if (cutoff == null) return true;
      final date = _parseDate(tx.date);
      return date == null || !date.isBefore(cutoff);
    }).toList();
  }

  Future<void> _openRangeMenu() async {
    final box = _rangeKey.currentContext?.findRenderObject() as RenderBox?;
    final overlay =
        Overlay.of(context).context.findRenderObject() as RenderBox?;
    if (box == null || overlay == null) return;
    final origin = box.localToGlobal(Offset.zero, ancestor: overlay);
    final top = origin.dy + box.size.height + 8;
    final right = overlay.size.width - (origin.dx + box.size.width);

    await showGeneralDialog(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Close',
      barrierColor: Colors.transparent,
      transitionDuration: const Duration(milliseconds: 140),
      pageBuilder: (context, _, _) => _RangeMenu(
        top: top,
        right: right < 12 ? 12 : right,
        selected: _range,
        onPick: (range) {
          Navigator.of(context).pop();
          setState(() => _range = range);
        },
      ),
      transitionBuilder: (context, animation, _, child) =>
          FadeTransition(opacity: animation, child: child),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final symbol = ref.watch(currencySymbolProvider);
    final txAsync = ref.watch(transactionsProvider);

    return Container(
      color: colors.bg,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            child: Column(
              children: [
                const MainHeader(),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Stats',
                      style: ZType.headingLarge.copyWith(
                        fontSize: 28,
                        height: 34 / 28,
                        color: colors.text,
                      ),
                    ),
                    SizedBox(
                      key: _rangeKey,
                      width: 40,
                      height: 40,
                      child: GlassIconButton(
                        name: AppIconName.filter,
                        size: 40,
                        iconSize: 18,
                        active: _range != _Range.month,
                        accessibilityLabel: 'Time range',
                        onTap: _openRangeMenu,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: txAsync.when(
              loading: () => Center(
                child: Text(
                  'Loading…',
                  style: ZType.caption.copyWith(color: colors.textTertiary),
                ),
              ),
              error: (e, _) => Center(
                child: Text(
                  'Could not load stats',
                  style: ZType.body.copyWith(color: colors.textSecondary),
                ),
              ),
              data: (all) {
                final txs = _inRange(all);
                final income = txs.where((t) => t.isIncome).toList();
                final expense = txs.where((t) => !t.isIncome).toList();

                return ListView(
                  padding: const EdgeInsets.fromLTRB(14, 4, 14, 150),
                  children: [
                    _TotalRow(
                      income: income.fold(0.0, (s, t) => s + t.amount),
                      expense: expense.fold(0.0, (s, t) => s + t.amount),
                      symbol: symbol,
                      colors: colors,
                    ),
                    const SizedBox(height: 14),
                    if (txs.isEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 40),
                        child: Center(
                          child: Text(
                            'No data for this range',
                            style: ZType.body.copyWith(
                              color: colors.textTertiary,
                            ),
                          ),
                        ),
                      )
                    else ...[
                      _CategoryTreemapCard(
                        title: 'Expense',
                        txs: expense,
                        symbol: symbol,
                        colors: colors,
                        mapHeight: 210,
                      ),
                      const SizedBox(height: 14),
                      _CategoryTreemapCard(
                        title: 'Income',
                        txs: income,
                        symbol: symbol,
                        colors: colors,
                        mapHeight: 170,
                      ),
                    ],
                  ],
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

/// Glass dropdown under the header button, same design as the Home category
/// filter panel.
class _RangeMenu extends StatelessWidget {
  const _RangeMenu({
    required this.top,
    required this.right,
    required this.selected,
    required this.onPick,
  });

  final double top;
  final double right;
  final _Range selected;
  final ValueChanged<_Range> onPick;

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
                top: top,
                right: right,
                child: GestureDetector(
                  onTap: () {},
                  child: Container(
                    width: 184,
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
                          child: Padding(
                            padding: const EdgeInsets.symmetric(vertical: 6),
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                for (final range in _Range.values)
                                  GestureDetector(
                                    behavior: HitTestBehavior.opaque,
                                    onTap: () => onPick(range),
                                    child: Padding(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 12,
                                        vertical: 10,
                                      ),
                                      child: Row(
                                        children: [
                                          Expanded(
                                            child: Text(
                                              range.label,
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                              style: TextStyle(
                                                fontFamily: ZType.family,
                                                fontSize: 14,
                                                fontWeight: range == selected
                                                    ? FontWeight.w600
                                                    : FontWeight.w400,
                                                letterSpacing: -0.2,
                                                height: 18 / 14,
                                                color: colors.text,
                                              ),
                                            ),
                                          ),
                                          if (range == selected)
                                            AppIcon(
                                              name: AppIconName.check,
                                              size: 18,
                                              color: colors.text,
                                              strokeWidth: 1.2,
                                            ),
                                        ],
                                      ),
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
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _TotalRow extends StatelessWidget {
  const _TotalRow({
    required this.income,
    required this.expense,
    required this.symbol,
    required this.colors,
  });

  final double income;
  final double expense;
  final String symbol;
  final ZenColors colors;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: _TotalTile(
            label: 'Income',
            value: income,
            color: colors.green,
            symbol: symbol,
            colors: colors,
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _TotalTile(
            label: 'Expense',
            value: expense,
            color: colors.red,
            symbol: symbol,
            colors: colors,
          ),
        ),
      ],
    );
  }
}

class _TotalTile extends StatelessWidget {
  const _TotalTile({
    required this.label,
    required this.value,
    required this.color,
    required this.symbol,
    required this.colors,
  });

  final String label;
  final double value;
  final Color color;
  final String symbol;
  final ZenColors colors;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: colors.cardBorder, width: 0.5),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: ZType.statLabel.copyWith(color: colors.textSecondary),
          ),
          const SizedBox(height: 6),
          Text(
            '$symbol ${grouped2(value)}',
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: ZType.statAmount.copyWith(color: color),
          ),
        ],
      ),
    );
  }
}

class _CategoryTreemapCard extends StatelessWidget {
  const _CategoryTreemapCard({
    required this.title,
    required this.txs,
    required this.symbol,
    required this.colors,
    required this.mapHeight,
  });

  final String title;
  final List<Transaction> txs;
  final String symbol;
  final ZenColors colors;
  final double mapHeight;

  @override
  Widget build(BuildContext context) {
    final total = txs.fold(0.0, (sum, tx) => sum + tx.amount);

    final groups = <String, _Group>{};
    for (final tx in txs) {
      final name = tx.categoryName.isEmpty ? 'Other' : tx.categoryName;
      final group = groups.putIfAbsent(
        name,
        () => _Group(name, tx.categoryIcon, tx.categoryColor),
      );
      group.amount += tx.amount;
    }
    final sorted = groups.values.toList()
      ..sort((a, b) => b.amount.compareTo(a.amount));

    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: colors.cardBorder, width: 0.5),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                title,
                style: ZType.headingMedium.copyWith(color: colors.text),
              ),
              Text(
                '$symbol ${grouped2(total)}',
                style: ZType.statAmount.copyWith(color: colors.text),
              ),
            ],
          ),
          const SizedBox(height: 12),
          TreemapGrid(
            height: mapHeight,
            cells: [
              for (final group in sorted)
                TreemapCell(
                  label: group.name,
                  value: group.amount,
                  color: categoryColor(group.color),
                  icon: group.icon,
                ),
            ],
          ),
          if (sorted.isNotEmpty) const SizedBox(height: 12),
          for (final group in sorted)
            _BreakdownRow(
              group: group,
              total: total,
              symbol: symbol,
              colors: colors,
            ),
        ],
      ),
    );
  }
}

class _Group {
  _Group(this.name, this.icon, this.color);

  final String name;
  final String icon;
  final String color;
  double amount = 0;
}

class _BreakdownRow extends StatelessWidget {
  const _BreakdownRow({
    required this.group,
    required this.total,
    required this.symbol,
    required this.colors,
  });

  final _Group group;
  final double total;
  final String symbol;
  final ZenColors colors;

  @override
  Widget build(BuildContext context) {
    final share = total <= 0 ? 0.0 : group.amount / total;
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 5),
      child: Row(
        children: [
          CategoryIcon(
            name: group.icon,
            size: 20,
            color: categoryColor(group.color),
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              group.name,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: ZType.breakdownName.copyWith(color: colors.text),
            ),
          ),
          const SizedBox(width: 8),
          Text(
            '${(share * 100).round()}%',
            style: ZType.breakdownAmount.copyWith(color: colors.textSecondary),
          ),
          const SizedBox(width: 12),
          SizedBox(
            width: 92,
            child: Text(
              '$symbol ${grouped(group.amount)}',
              textAlign: TextAlign.right,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: ZType.breakdownAmount.copyWith(color: colors.text),
            ),
          ),
        ],
      ),
    );
  }
}
