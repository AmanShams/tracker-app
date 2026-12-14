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
import '../../widgets/main_header.dart';
import '../../widgets/treemap_grid.dart';

/// Stats page.
/// - Header like the Categories tab, with a glass range dropdown on the right.
/// - Two SubGrid-style treemaps, full width: where the expense goes, and where
///   the income comes from. Each tile shows name, percentage and short amount.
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
    const width = 184.0;
    final maxLeft = overlay.size.width - width - 8;
    final left = (origin.dx + box.size.width - width).clamp(
      8.0,
      maxLeft < 8 ? 8.0 : maxLeft,
    );

    await showGeneralDialog(
      context: context,
      barrierDismissible: true,
      barrierLabel: 'Close',
      barrierColor: Colors.transparent,
      transitionDuration: const Duration(milliseconds: 140),
      pageBuilder: (context, _, _) => _RangeMenu(
        top: top,
        left: left,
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
                    GestureDetector(
                      onTap: _openRangeMenu,
                      child: Container(
                        key: _rangeKey,
                        height: 34,
                        padding: const EdgeInsets.only(left: 12, right: 6),
                        decoration: BoxDecoration(
                          color: isDark
                              ? const Color(0x14FFFFFF)
                              : const Color(0x0A111111),
                          borderRadius: BorderRadius.circular(100),
                          border: Border.all(
                            color: isDark
                                ? const Color(0x29FFFFFF)
                                : const Color(0x14111111),
                            width: 0.5,
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              _range.label,
                              style: ZType.filterInactive.copyWith(
                                fontSize: 12,
                                color: colors.text,
                              ),
                            ),
                            const SizedBox(width: 2),
                            Icon(
                              Icons.keyboard_arrow_down_rounded,
                              size: 16,
                              color: colors.textSecondary,
                            ),
                          ],
                        ),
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

                if (txs.isEmpty) {
                  return Center(
                    child: Text(
                      'No data for this range',
                      style: ZType.body.copyWith(color: colors.textTertiary),
                    ),
                  );
                }

                return LayoutBuilder(
                  builder: (context, constraints) {
                    const headerAndGap = 32.0 * 2 + 20;
                    const bottomClearance = 90.0;
                    final mapsTotal =
                        constraints.maxHeight -
                        headerAndGap -
                        bottomClearance;
                    if (mapsTotal < 220) {
                      return ListView(
                        padding: const EdgeInsets.only(bottom: 90),
                        children: [
                          _TreemapSection(
                            title: 'Expense',
                            txs: expense,
                            symbol: symbol,
                            colors: colors,
                            mapHeight: 320,
                          ),
                          const SizedBox(height: 20),
                          _TreemapSection(
                            title: 'Income',
                            txs: income,
                            symbol: symbol,
                            colors: colors,
                            mapHeight: 240,
                          ),
                        ],
                      );
                    }
                    return Column(
                      children: [
                        _TreemapSection(
                          title: 'Expense',
                          txs: expense,
                          symbol: symbol,
                          colors: colors,
                          mapHeight: mapsTotal * 4 / 7,
                        ),
                        const SizedBox(height: 20),
                        _TreemapSection(
                          title: 'Income',
                          txs: income,
                          symbol: symbol,
                          colors: colors,
                          mapHeight: mapsTotal * 3 / 7,
                        ),
                      ],
                    );
                  },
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
    required this.left,
    required this.selected,
    required this.onPick,
  });

  final double top;
  final double left;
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
                left: left,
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

/// Title row plus a full-width treemap. No card, no side padding.
class _TreemapSection extends StatelessWidget {
  const _TreemapSection({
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

    if (sorted.isEmpty) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              title,
              style: ZType.headingMedium.copyWith(color: colors.text),
            ),
            const SizedBox(height: 24),
            Center(
              child: Text(
                'No $title this range',
                style: ZType.txSubtitle.copyWith(color: colors.textTertiary),
              ),
            ),
            const SizedBox(height: 24),
          ],
        ),
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
          child: Row(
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
        ),
        // Same 16 px side space as the title row.
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: TreemapGrid(
            height: mapHeight,
            gap: 4,
            cells: [
              for (final group in sorted)
                TreemapCell(
                  label: group.name,
                  value: group.amount,
                  share: total <= 0 ? 0 : group.amount / total,
                  color: categoryColor(group.color),
                  icon: group.icon,
                ),
            ],
          ),
        ),
      ],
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
