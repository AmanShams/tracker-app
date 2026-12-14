import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/money.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../models/transaction.dart';
import '../../state/providers.dart';
import '../../widgets/category_icon.dart';

/// Stats page.
/// - Time range chips filter by transaction date.
/// - Two donut charts: Expense and Income split by category.
/// - A breakdown list under each chart.
/// Only completed and pending transactions count. Cancelled/scheduled are ignored.
class StatsScreen extends ConsumerStatefulWidget {
  const StatsScreen({super.key});

  @override
  ConsumerState<StatsScreen> createState() => _StatsScreenState();
}

enum _Range { month, threeMonths, year, all }

extension on _Range {
  String get label => switch (this) {
        _Range.month => 'Month',
        _Range.threeMonths => '3M',
        _Range.year => 'Year',
        _Range.all => 'All',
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

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;
    final symbol = ref.watch(currencySymbolProvider);
    final txAsync = ref.watch(transactionsProvider);

    return ColoredBox(
      color: colors.bg,
      child: SafeArea(
        bottom: false,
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
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 150),
              children: [
                Row(
                  children: [
                    Text('Stats', style: ZType.headingLarge.copyWith(color: colors.text)),
                  ],
                ),
                const SizedBox(height: 12),
                _RangeChips(
                  selected: _range,
                  colors: colors,
                  isDark: isDark,
                  onChanged: (r) => setState(() => _range = r),
                ),
                const SizedBox(height: 16),
                _TotalRow(
                  income: income.fold(0.0, (s, t) => s + t.amount),
                  expense: expense.fold(0.0, (s, t) => s + t.amount),
                  symbol: symbol,
                  colors: colors,
                ),
                const SizedBox(height: 16),
                if (txs.isEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 40),
                    child: Center(
                      child: Text(
                        'No data for this range',
                        style: ZType.body.copyWith(color: colors.textTertiary),
                      ),
                    ),
                  )
                else ...[
                  _CategoryChartCard(
                    title: 'Expense',
                    txs: expense,
                    symbol: symbol,
                    colors: colors,
                    isDark: isDark,
                    accent: colors.red,
                  ),
                  const SizedBox(height: 14),
                  _CategoryChartCard(
                    title: 'Income',
                    txs: income,
                    symbol: symbol,
                    colors: colors,
                    isDark: isDark,
                    accent: colors.green,
                  ),
                ],
              ],
            );
          },
        ),
      ),
    );
  }
}

class _RangeChips extends StatelessWidget {
  const _RangeChips({
    required this.selected,
    required this.colors,
    required this.isDark,
    required this.onChanged,
  });

  final _Range selected;
  final ZenColors colors;
  final bool isDark;
  final ValueChanged<_Range> onChanged;

  @override
  Widget build(BuildContext context) {
    final activeBg = isDark ? const Color(0x38FFFFFF) : const Color(0x24111111);
    final rim = isDark ? const Color(0x29FFFFFF) : const Color(0x14111111);

    return Row(
      children: [
        for (final r in _Range.values) ...[
          GestureDetector(
            onTap: () => onChanged(r),
            child: Container(
              height: 38,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: selected == r
                    ? activeBg
                    : (isDark ? const Color(0x14FFFFFF) : const Color(0x0A111111)),
                borderRadius: BorderRadius.circular(100),
                border: Border.all(color: rim, width: 0.5),
              ),
              child: Text(
                r.label,
                style: (selected == r ? ZType.filterActive : ZType.filterInactive)
                    .copyWith(color: selected == r ? colors.text : colors.textSecondary),
              ),
            ),
          ),
          const SizedBox(width: 8),
        ],
      ],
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
          Text(label, style: ZType.statLabel.copyWith(color: colors.textSecondary)),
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

class _CategoryChartCard extends StatelessWidget {
  const _CategoryChartCard({
    required this.title,
    required this.txs,
    required this.symbol,
    required this.colors,
    required this.isDark,
    required this.accent,
  });

  final String title;
  final List<Transaction> txs;
  final String symbol;
  final ZenColors colors;
  final bool isDark;
  final Color accent;

  @override
  Widget build(BuildContext context) {
    final total = txs.fold(0.0, (s, t) => s + t.amount);

    // Group by category name.
    final groups = <String, _Group>{};
    for (final tx in txs) {
      final name = tx.categoryName.isEmpty ? 'Other' : tx.categoryName;
      final g = groups.putIfAbsent(name, () => _Group(name, tx.categoryIcon, tx.categoryColor));
      g.amount += tx.amount;
    }
    final sorted = groups.values.toList()..sort((a, b) => b.amount.compareTo(a.amount));

    return Container(
      padding: const EdgeInsets.all(16),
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
              Text(title, style: ZType.headingMedium.copyWith(color: colors.text)),
              Text(
                '$symbol ${grouped2(total)}',
                style: ZType.statAmount.copyWith(color: colors.text),
              ),
            ],
          ),
          const SizedBox(height: 14),
          if (sorted.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 24),
              child: Center(
                child: Text(
                  'Nothing here yet',
                  style: ZType.txSubtitle.copyWith(color: colors.textTertiary),
                ),
              ),
            )
          else ...[
            Center(
              child: SizedBox(
                width: 180,
                height: 180,
                child: CustomPaint(
                  painter: _DonutPainter(
                    groups: sorted,
                    total: total,
                    trackColor: isDark ? const Color(0x22FFFFFF) : const Color(0x0D111111),
                  ),
                  child: Center(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'Total',
                          style: ZType.caption.copyWith(color: colors.textSecondary),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          '$symbol ${grouped(total)}',
                          style: ZType.statAmount.copyWith(color: colors.text),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 16),
            for (final g in sorted) _BreakdownRow(group: g, total: total, symbol: symbol, colors: colors),
          ],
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
          CategoryIcon(name: group.icon, size: 20, color: categoryColor(group.color)),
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

class _DonutPainter extends CustomPainter {
  _DonutPainter({
    required this.groups,
    required this.total,
    required this.trackColor,
  });

  final List<_Group> groups;
  final double total;
  final Color trackColor;

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = math.min(size.width, size.height) / 2 - 8;
    final stroke = 22.0;
    final rect = Rect.fromCircle(center: center, radius: radius);

    final track = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..color = trackColor;
    canvas.drawCircle(center, radius, track);

    if (total <= 0) return;

    var start = -math.pi / 2;
    const gap = 0.03; // small gap between slices
    for (final g in groups) {
      final sweep = (g.amount / total) * math.pi * 2;
      if (sweep <= 0) continue;
      final paint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke
        ..strokeCap = StrokeCap.butt
        ..color = categoryColor(g.color);
      final drawSweep = sweeps(groups) ? (sweep - gap).clamp(0.0, math.pi * 2) : sweep;
      canvas.drawArc(rect, start + gap / 2, drawSweep, false, paint);
      start += sweep;
    }
  }

  bool sweeps(List<_Group> groups) => groups.length > 1;

  @override
  bool shouldRepaint(covariant _DonutPainter old) =>
      old.total != total || old.groups.length != groups.length || old.trackColor != trackColor;
}
