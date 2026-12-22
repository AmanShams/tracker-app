import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/dates.dart';
import '../../core/format/money.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../models/transaction.dart';
import '../../state/providers.dart';
import '../../widgets/animated_scale.dart';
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

  String get filterLabel => this == _Range.month
      ? '$label · ${_kFullMonths[DateTime.now().month - 1]}'
      : label;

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

enum _StatsTab { grid, graph, calendar }

extension on _StatsTab {
  AppIconName get icon => switch (this) {
    _StatsTab.grid => AppIconName.grid,
    _StatsTab.graph => AppIconName.graph,
    _StatsTab.calendar => AppIconName.calendar,
  };

  String get label => switch (this) {
    _StatsTab.grid => 'Grid view',
    _StatsTab.graph => 'Graph view',
    _StatsTab.calendar => 'Calendar view',
  };
}

class _StatsScreenState extends ConsumerState<StatsScreen> {
  _Range _range = _Range.month;
  _StatsTab _tab = _StatsTab.grid;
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
                    _StatsTabBar(
                      value: _tab,
                      colors: colors,
                      isDark: isDark,
                      onChanged: (tab) => setState(() => _tab = tab),
                    ),
                    if (_tab != _StatsTab.calendar)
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
                                _range.filterLabel,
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
                return switch (_tab) {
                  _StatsTab.grid => _buildGrid(
                    txs,
                    symbol: symbol,
                    colors: colors,
                  ),
                  _StatsTab.graph => _buildGraph(
                    txs,
                    symbol: symbol,
                    colors: colors,
                    isDark: isDark,
                  ),
                  _StatsTab.calendar => _CalendarPlaceholder(
                    colors: colors,
                    isDark: isDark,
                  ),
                };
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildGrid(
    List<Transaction> txs, {
    required String symbol,
    required ZenColors colors,
  }) {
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
            constraints.maxHeight - headerAndGap - bottomClearance;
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
  }

  Widget _buildGraph(
    List<Transaction> txs, {
    required String symbol,
    required ZenColors colors,
    required bool isDark,
  }) {
    if (txs.isEmpty) {
      return Center(
        child: Text(
          'No data for this range',
          style: ZType.body.copyWith(color: colors.textTertiary),
        ),
      );
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 2, 16, 120),
      children: [
        _TrendGraph(
          txs: txs,
          range: _range,
          symbol: symbol,
          colors: colors,
          isDark: isDark,
        ),
        const SizedBox(height: 18),
        _GraphCards(txs: txs, range: _range, colors: colors, isDark: isDark),
      ],
    );
  }
}

/// Three-icon switch that replaces the old "Stats" title.
class _StatsTabBar extends StatelessWidget {
  const _StatsTabBar({
    required this.value,
    required this.colors,
    required this.isDark,
    required this.onChanged,
  });

  final _StatsTab value;
  final ZenColors colors;
  final bool isDark;
  final ValueChanged<_StatsTab> onChanged;

  @override
  Widget build(BuildContext context) {
    final rim = isDark ? const Color(0x29FFFFFF) : const Color(0x14111111);
    final selectedBg = isDark ? Colors.white : const Color(0xFF111111);
    final selectedFg = isDark ? const Color(0xFF111111) : Colors.white;

    return Container(
      height: 34,
      padding: const EdgeInsets.all(2),
      decoration: BoxDecoration(
        color: isDark ? const Color(0x14FFFFFF) : const Color(0x0A111111),
        borderRadius: BorderRadius.circular(100),
        border: Border.all(color: rim, width: 0.5),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final tab in _StatsTab.values) ...[
            if (tab != _StatsTab.values.first) const SizedBox(width: 2),
            Semantics(
              button: true,
              selected: tab == value,
              label: tab.label,
              child: AnimatedScaleTap(
                haptic: true,
                onTap: () {
                  if (tab != value) onChanged(tab);
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  curve: Curves.easeOut,
                  width: 40,
                  height: 28,
                  decoration: BoxDecoration(
                    color: tab == value ? selectedBg : Colors.transparent,
                    borderRadius: BorderRadius.circular(100),
                  ),
                  alignment: Alignment.center,
                  child: AppIcon(
                    name: tab.icon,
                    size: 18,
                    color: tab == value ? selectedFg : colors.textSecondary,
                    strokeWidth: tab == value ? 1.5 : 1.3,
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _CalendarPlaceholder extends StatelessWidget {
  const _CalendarPlaceholder({required this.colors, required this.isDark});

  final ZenColors colors;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 68,
            height: 68,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: softSurface(isDark),
              shape: BoxShape.circle,
              border: Border.all(color: softBorder(isDark), width: 0.5),
            ),
            child: AppIcon(
              name: AppIconName.calendar,
              size: 30,
              color: colors.textSecondary,
              strokeWidth: 1.4,
            ),
          ),
          const SizedBox(height: 16),
          Text(
            'Calendar view',
            style: ZType.headingMedium.copyWith(color: colors.text),
          ),
          const SizedBox(height: 4),
          Text(
            'Coming next',
            style: ZType.txSubtitle.copyWith(color: colors.textSecondary),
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
                        filter: ui.ImageFilter.blur(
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

enum _GraphBucket { day, week, month }

_GraphBucket _bucketFor(_Range range) => switch (range) {
  _Range.month => _GraphBucket.day,
  _Range.threeMonths => _GraphBucket.week,
  _Range.year || _Range.all => _GraphBucket.month,
};

const List<String> _kFullMonths = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const List<String> _kShortMonths = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

String _twoDigitYear(DateTime date) =>
    (date.year % 100).toString().padLeft(2, '0');

String _pointTitle(DateTime date, _GraphBucket bucket) {
  final month = _kShortMonths[date.month - 1];
  return bucket == _GraphBucket.month
      ? '$month ${date.year}'
      : '$month ${date.day}';
}

String _pointTickLabel(
  DateTime date,
  _GraphBucket bucket, {
  required bool first,
}) {
  final month = _kShortMonths[date.month - 1];
  if (bucket == _GraphBucket.month) {
    if (date.month == 1 || (first && date.year != DateTime.now().year)) {
      return "$month '${_twoDigitYear(date)}";
    }
    return month;
  }
  return '$month ${date.day}';
}

String _graphMoney(double value, String symbol) {
  final abs = grouped(value.abs());
  return value < 0 ? '−$symbol $abs' : '$symbol $abs';
}

class _TrendPoint {
  const _TrendPoint({
    required this.date,
    required this.income,
    required this.expense,
  });

  final DateTime date;
  final double income;
  final double expense;

  double get net => income - expense;
}

class _TrendSeries {
  const _TrendSeries({
    required this.label,
    required this.color,
    required this.value,
  });

  final String label;
  final Color color;
  final double Function(_TrendPoint point) value;
}

List<_TrendPoint> _buildTrendPoints(List<Transaction> txs, _Range range) {
  final now = DateTime.now();
  final today = DateTime(now.year, now.month, now.day);
  final dated = <(DateTime, Transaction)>[];
  for (final tx in txs) {
    final parsed = parseZenDate(tx.date);
    if (parsed == null) continue;
    dated.add((DateTime(parsed.year, parsed.month, parsed.day), tx));
  }

  final bucket = _bucketFor(range);
  late DateTime start;
  switch (range) {
    case _Range.month:
      start = DateTime(now.year, now.month, 1);
    case _Range.threeMonths:
      start = DateTime(now.year, now.month - 2, 1);
    case _Range.year:
      start = DateTime(now.year, 1, 1);
    case _Range.all:
      if (dated.isEmpty) {
        start = DateTime(now.year, now.month, 1);
      } else {
        var earliest = dated.first.$1;
        for (final item in dated.skip(1)) {
          if (item.$1.isBefore(earliest)) earliest = item.$1;
        }
        start = DateTime(earliest.year, earliest.month, 1);
      }
  }

  final bucketStarts = <DateTime>[];
  if (bucket == _GraphBucket.day) {
    for (
      var date = start;
      !date.isAfter(today);
      date = DateTime(date.year, date.month, date.day + 1)
    ) {
      bucketStarts.add(date);
    }
  } else if (bucket == _GraphBucket.week) {
    for (
      var date = start;
      !date.isAfter(today);
      date = DateTime(date.year, date.month, date.day + 7)
    ) {
      bucketStarts.add(date);
    }
  } else {
    final endMonth = DateTime(today.year, today.month, 1);
    for (
      var date = start;
      !date.isAfter(endMonth);
      date = DateTime(date.year, date.month + 1, 1)
    ) {
      bucketStarts.add(date);
    }
  }
  if (bucketStarts.isEmpty) bucketStarts.add(start);

  final income = List<double>.filled(bucketStarts.length, 0);
  final expense = List<double>.filled(bucketStarts.length, 0);
  for (final (date, tx) in dated) {
    final index = switch (bucket) {
      _GraphBucket.day => date.difference(start).inDays,
      _GraphBucket.week => date.difference(start).inDays ~/ 7,
      _GraphBucket.month =>
        (date.year - start.year) * 12 + (date.month - start.month),
    };
    if (index < 0 || index >= bucketStarts.length) continue;
    if (tx.isIncome) {
      income[index] += tx.amount;
    } else {
      expense[index] += tx.amount;
    }
  }

  return [
    for (var i = 0; i < bucketStarts.length; i++)
      _TrendPoint(
        date: bucketStarts[i],
        income: income[i],
        expense: expense[i],
      ),
  ];
}

class _TrendGraph extends StatefulWidget {
  const _TrendGraph({
    required this.txs,
    required this.range,
    required this.symbol,
    required this.colors,
    required this.isDark,
  });

  final List<Transaction> txs;
  final _Range range;
  final String symbol;
  final ZenColors colors;
  final bool isDark;

  @override
  State<_TrendGraph> createState() => _TrendGraphState();
}

class _TrendGraphState extends State<_TrendGraph> {
  late List<_TrendPoint> _points;
  int? _selected;

  @override
  void initState() {
    super.initState();
    _points = _buildTrendPoints(widget.txs, widget.range);
  }

  @override
  void didUpdateWidget(covariant _TrendGraph oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.range != widget.range || oldWidget.txs != widget.txs) {
      _points = _buildTrendPoints(widget.txs, widget.range);
      _selected = null;
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = widget.colors;
    final isDark = widget.isDark;
    final points = _points;
    final selectedIndex = (_selected ?? points.length - 1)
        .clamp(0, points.length - 1)
        .toInt();
    final selectedPoint = points[selectedIndex];
    final bucket = _bucketFor(widget.range);
    final series = <_TrendSeries>[
      _TrendSeries(
        label: 'Income',
        color: colors.green,
        value: (point) => point.income,
      ),
      _TrendSeries(
        label: 'Expense',
        color: colors.red,
        value: (point) => point.expense,
      ),
      _TrendSeries(
        label: 'Net',
        color: colors.accent,
        value: (point) => point.net,
      ),
    ];
    final metricSeries = [series[0], series[2], series[1]];
    var totalIncome = 0.0;
    var totalExpense = 0.0;
    for (final point in points) {
      totalIncome += point.income;
      totalExpense += point.expense;
    }
    final metricValues = [
      totalIncome,
      totalIncome - totalExpense,
      totalExpense,
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          height: 252,
          child: LayoutBuilder(
            builder: (context, constraints) {
              final size = Size(constraints.maxWidth, 252);
              final geometry = _TrendGeometry(size: size, points: points);
              void selectAt(Offset local) {
                final index = geometry.nearestIndex(local.dx);
                if (_selected != index) {
                  setState(() => _selected = index);
                }
              }

              final selectedDot = Offset(
                geometry.xAt(selectedIndex),
                geometry.yAt(series.last.value(selectedPoint)),
              );

              return Stack(
                clipBehavior: Clip.none,
                children: [
                  Positioned.fill(
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTapDown: (details) => selectAt(details.localPosition),
                      onPanDown: (details) => selectAt(details.localPosition),
                      onPanUpdate: (details) => selectAt(details.localPosition),
                      child: CustomPaint(
                        size: size,
                        painter: _TrendChartPainter(
                          geometry: geometry,
                          selected: selectedIndex,
                          series: series,
                          bucket: bucket,
                          gridColor: colors.border.withValues(
                            alpha: isDark ? 0.6 : 0.9,
                          ),
                          labelColor: colors.textSecondary,
                          backgroundColor: colors.bg,
                          isDark: isDark,
                        ),
                      ),
                    ),
                  ),
                  Positioned.fill(
                    child: IgnorePointer(
                      child: CustomSingleChildLayout(
                        delegate: _ChartPillLayout(dot: selectedDot),
                        child: _ChartPill(
                          point: selectedPoint,
                          bucket: bucket,
                          symbol: widget.symbol,
                          isDark: isDark,
                        ),
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
        const SizedBox(height: 10),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 2),
          child: Row(
            children: [
              for (var i = 0; i < 3; i++)
                Expanded(
                  child: Align(
                    alignment: switch (i) {
                      0 => Alignment.centerLeft,
                      1 => Alignment.center,
                      _ => Alignment.centerRight,
                    },
                    child: _GraphMetric(
                      label: metricSeries[i].label,
                      value: metricValues[i],
                      color: metricSeries[i].color,
                      crossAxisAlignment: switch (i) {
                        0 => CrossAxisAlignment.start,
                        1 => CrossAxisAlignment.center,
                        _ => CrossAxisAlignment.end,
                      },
                      textAlign: switch (i) {
                        0 => TextAlign.left,
                        1 => TextAlign.center,
                        _ => TextAlign.right,
                      },
                      symbol: widget.symbol,
                      colors: colors,
                    ),
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class _GraphMetric extends StatelessWidget {
  const _GraphMetric({
    required this.label,
    required this.value,
    required this.color,
    required this.symbol,
    required this.colors,
    required this.crossAxisAlignment,
    required this.textAlign,
  });

  final String label;
  final double value;
  final Color color;
  final String symbol;
  final ZenColors colors;
  final CrossAxisAlignment crossAxisAlignment;
  final TextAlign textAlign;

  @override
  Widget build(BuildContext context) {
    final boxAlignment = switch (crossAxisAlignment) {
      CrossAxisAlignment.start => Alignment.centerLeft,
      CrossAxisAlignment.end => Alignment.centerRight,
      _ => Alignment.center,
    };
    return Column(
      crossAxisAlignment: crossAxisAlignment,
      children: [
        Text(
          label,
          textAlign: textAlign,
          style: ZType.caption.copyWith(color: colors.textSecondary),
        ),
        const SizedBox(height: 2),
        FittedBox(
          fit: BoxFit.scaleDown,
          alignment: boxAlignment,
          child: Text(
            _graphMoney(value, symbol),
            textAlign: textAlign,
            style: ZType.filterActive.copyWith(fontSize: 13, color: color),
          ),
        ),
      ],
    );
  }
}

class _ChartPillLayout extends SingleChildLayoutDelegate {
  const _ChartPillLayout({required this.dot});

  final Offset dot;

  @override
  BoxConstraints getConstraintsForChild(BoxConstraints constraints) {
    return BoxConstraints(maxWidth: math.max(0, constraints.maxWidth - 16));
  }

  @override
  Offset getPositionForChild(Size size, Size childSize) {
    final maxLeft = math.max(8.0, size.width - childSize.width - 8);
    final dx = (dot.dx - childSize.width / 2).clamp(8.0, maxLeft).toDouble();
    return Offset(dx, 4);
  }

  @override
  bool shouldRelayout(covariant _ChartPillLayout oldDelegate) =>
      oldDelegate.dot != dot;
}

class _ChartPill extends StatelessWidget {
  const _ChartPill({
    required this.point,
    required this.bucket,
    required this.symbol,
    required this.isDark,
  });

  final _TrendPoint point;
  final _GraphBucket bucket;
  final String symbol;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    final colors = isDark ? ZenTheme.dark : ZenTheme.light;

    Widget stat(double value, Color color) {
      return Text(
        _graphMoney(value, symbol),
        style: ZType.caption.copyWith(
          fontSize: 10,
          fontWeight: FontWeight.w600,
          color: color,
        ),
      );
    }

    return FittedBox(
      fit: BoxFit.scaleDown,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          _GlassPill(
            isDark: isDark,
            child: Text(
              _pointTitle(point.date, bucket),
              style: ZType.caption.copyWith(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: colors.text,
              ),
            ),
          ),
          const SizedBox(width: 8),
          _GlassPill(
            isDark: isDark,
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                stat(point.income, colors.green),
                const SizedBox(width: 10),
                stat(point.net, colors.accent),
                const SizedBox(width: 10),
                stat(point.expense, colors.red),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _GlassPill extends StatelessWidget {
  const _GlassPill({required this.isDark, required this.child});

  final bool isDark;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final radius = BorderRadius.circular(100);
    return DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: radius,
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: isDark ? 0.3 : 0.1),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: radius,
        child: BackdropFilter(
          filter: ui.ImageFilter.blur(sigmaX: 12, sigmaY: 12),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xB31C1C1E) : const Color(0xB3FFFFFF),
              borderRadius: radius,
              border: Border.all(
                color: isDark
                    ? const Color(0x29FFFFFF)
                    : const Color(0x1A111111),
                width: 0.5,
              ),
            ),
            child: child,
          ),
        ),
      ),
    );
  }
}

class _TrendGeometry {
  _TrendGeometry({required this.size, required this.points}) {
    plot = Rect.fromLTRB(0, 40, size.width, size.height - 24);
    var minValue = 0.0;
    var maxValue = 0.0;
    for (final point in points) {
      for (final value in [point.income, point.expense, point.net]) {
        if (value < minValue) minValue = value;
        if (value > maxValue) maxValue = value;
      }
    }
    if (maxValue - minValue < 1) {
      minValue = 0;
      maxValue = 1;
    }
    final padding = (maxValue - minValue) * 0.12;
    _min = minValue - padding;
    _max = maxValue + padding;
  }

  final Size size;
  final List<_TrendPoint> points;
  late final Rect plot;
  late final double _min;
  late final double _max;

  double get minValue => _min;

  double xAt(int index) => points.length <= 1
      ? plot.center.dx
      : plot.left + plot.width * index / (points.length - 1);

  double yAt(double value) =>
      plot.bottom - ((value - _min) / (_max - _min)) * plot.height;

  int nearestIndex(double dx) {
    var best = 0;
    var bestDistance = double.infinity;
    for (var i = 0; i < points.length; i++) {
      final distance = (xAt(i) - dx).abs();
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    }
    return best;
  }
}

List<int> _tickIndices(int count) {
  if (count <= 1) return const [0];
  const target = 5;
  if (count <= target) return [for (var i = 0; i < count; i++) i];
  final result = <int>{};
  for (var i = 0; i < target; i++) {
    result.add(((count - 1) * i / (target - 1)).round());
  }
  return result.toList()..sort();
}

List<Offset> _smoothOffsets(List<Offset> base, {int samples = 14}) {
  if (base.isEmpty) return const [];
  if (base.length == 1) return [base.first];
  final offsets = <Offset>[base.first];
  for (var i = 0; i < base.length - 1; i++) {
    final p0 = i > 0 ? base[i - 1] : base[i];
    final p1 = base[i];
    final p2 = base[i + 1];
    final p3 = i + 2 < base.length ? base[i + 2] : p2;
    for (var s = 1; s <= samples; s++) {
      final t = s / samples;
      final t2 = t * t;
      final t3 = t2 * t;
      offsets.add(
        Offset(
          0.5 *
              (2 * p1.dx +
                  (-p0.dx + p2.dx) * t +
                  (2 * p0.dx - 5 * p1.dx + 4 * p2.dx - p3.dx) * t2 +
                  (-p0.dx + 3 * p1.dx - 3 * p2.dx + p3.dx) * t3),
          0.5 *
              (2 * p1.dy +
                  (-p0.dy + p2.dy) * t +
                  (2 * p0.dy - 5 * p1.dy + 4 * p2.dy - p3.dy) * t2 +
                  (-p0.dy + 3 * p1.dy - 3 * p2.dy + p3.dy) * t3),
        ),
      );
    }
  }
  return offsets;
}

Path _linePath(List<Offset> points) {
  final path = Path();
  if (points.isEmpty) return path;
  path.moveTo(points.first.dx, points.first.dy);
  for (final p in points.skip(1)) {
    path.lineTo(p.dx, p.dy);
  }
  return path;
}

void _drawNeedleLine(
  Canvas canvas,
  List<Offset> points,
  Rect plot,
  Color color,
  double maxHalf,
) {
  if (points.length < 2) return;
  final taper = math.min(26.0, plot.width * 0.28);
  final top = <Offset>[];
  final bottom = <Offset>[];
  for (var i = 0; i < points.length; i++) {
    final edge = math.min(
      points[i].dx - plot.left,
      math.max(plot.right - points[i].dx, 0.0),
    );
    final ramp = (edge / taper).clamp(0.0, 1.0).toDouble();
    final half = maxHalf * math.pow(ramp, 1.3).toDouble();
    final prev = i > 0 ? points[i - 1] : points[i];
    final next = i + 1 < points.length ? points[i + 1] : points[i];
    final dx = next.dx - prev.dx;
    final dy = next.dy - prev.dy;
    final len = math.sqrt(dx * dx + dy * dy);
    final safe = len == 0 ? 1.0 : len;
    final nx = -dy / safe;
    final ny = dx / safe;
    top.add(Offset(points[i].dx + nx * half, points[i].dy + ny * half));
    bottom.add(Offset(points[i].dx - nx * half, points[i].dy - ny * half));
  }
  final last = points.length - 1;
  for (var i = 0; i < last; i++) {
    final mid = (points[i].dx + points[i + 1].dx) / 2;
    final edge = math.min(mid - plot.left, math.max(plot.right - mid, 0.0));
    final ramp = (edge / taper).clamp(0.0, 1.0).toDouble();
    final alpha = 0.04 + 0.96 * math.pow(ramp, 1.2).toDouble();
    final quad = Path()
      ..moveTo(top[i].dx, top[i].dy)
      ..lineTo(top[i + 1].dx, top[i + 1].dy)
      ..lineTo(bottom[i + 1].dx, bottom[i + 1].dy)
      ..lineTo(bottom[i].dx, bottom[i].dy)
      ..close();
    canvas.drawPath(
      quad,
      Paint()
        ..color = color.withValues(alpha: alpha)
        ..isAntiAlias = true,
    );
  }
}

class _TrendChartPainter extends CustomPainter {
  const _TrendChartPainter({
    required this.geometry,
    required this.selected,
    required this.series,
    required this.bucket,
    required this.gridColor,
    required this.labelColor,
    required this.backgroundColor,
    required this.isDark,
  });

  final _TrendGeometry geometry;
  final int selected;
  final List<_TrendSeries> series;
  final _GraphBucket bucket;
  final Color gridColor;
  final Color labelColor;
  final Color backgroundColor;
  final bool isDark;

  @override
  void paint(Canvas canvas, Size size) {
    final plot = geometry.plot;
    final points = geometry.points;
    final ticks = _tickIndices(points.length);

    final gridPaint = Paint()
      ..color = gridColor
      ..strokeWidth = 0.5
      ..style = PaintingStyle.stroke;
    for (var i = 0; i <= 4; i++) {
      final y = plot.top + plot.height * i / 4;
      canvas.drawLine(Offset(plot.left, y), Offset(plot.right, y), gridPaint);
    }
    for (final index in ticks) {
      final x = geometry.xAt(index);
      canvas.drawLine(Offset(x, plot.top), Offset(x, plot.bottom), gridPaint);
    }
    if (geometry.minValue < 0) {
      final zeroY = geometry.yAt(0);
      canvas.drawLine(
        Offset(plot.left, zeroY),
        Offset(plot.right, zeroY),
        Paint()
          ..color = labelColor.withValues(alpha: 0.35)
          ..strokeWidth = 0.7,
      );
    }

    canvas.save();
    canvas.clipRect(plot);
    for (final item in series) {
      _drawSeries(canvas, item);
    }
    canvas.restore();

    final selectedPoint = points[selected];
    final selectedX = geometry.xAt(selected);
    canvas.drawLine(
      Offset(selectedX, plot.top),
      Offset(selectedX, plot.bottom),
      Paint()
        ..color = labelColor.withValues(alpha: isDark ? 0.55 : 0.45)
        ..strokeWidth = 0.8,
    );

    for (var i = 0; i < series.length - 1; i++) {
      final dot = Offset(
        selectedX,
        geometry.yAt(series[i].value(selectedPoint)),
      );
      canvas.drawCircle(dot, 3.3, Paint()..color = backgroundColor);
      canvas.drawCircle(dot, 2.1, Paint()..color = series[i].color);
    }

    final primary = series.last;
    final primaryDot = Offset(
      selectedX,
      geometry.yAt(primary.value(selectedPoint)),
    );
    canvas.drawCircle(
      primaryDot,
      12,
      Paint()
        ..color = primary.color.withValues(alpha: isDark ? 0.30 : 0.22)
        ..maskFilter = ui.MaskFilter.blur(ui.BlurStyle.normal, 5),
    );
    canvas.drawCircle(primaryDot, 5.4, Paint()..color = backgroundColor);
    canvas.drawCircle(
      primaryDot,
      5.4,
      Paint()
        ..color = primary.color
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );
    canvas.drawCircle(primaryDot, 2, Paint()..color = primary.color);

    final labelStyle = TextStyle(
      fontFamily: ZType.family,
      fontSize: 10,
      fontWeight: FontWeight.w500,
      letterSpacing: -0.1,
      height: 12 / 10,
      color: labelColor,
    );
    for (final index in ticks) {
      final label = _pointTickLabel(
        points[index].date,
        bucket,
        first: index == ticks.first,
      );
      final painter = TextPainter(
        text: TextSpan(text: label, style: labelStyle),
        textDirection: TextDirection.ltr,
        maxLines: 1,
      )..layout();
      final x = geometry.xAt(index);
      final left = (x - painter.width / 2)
          .clamp(2.0, math.max(2.0, size.width - painter.width - 2))
          .toDouble();
      painter.paint(canvas, Offset(left, plot.bottom + 7));
    }
  }

  void _drawSeries(Canvas canvas, _TrendSeries item) {
    final points = geometry.points;
    final offsets = <Offset>[
      for (var i = 0; i < points.length; i++)
        Offset(geometry.xAt(i), geometry.yAt(item.value(points[i]))),
    ];
    if (offsets.isEmpty) return;

    if (offsets.length == 1) {
      canvas.drawCircle(offsets.first, 3.6, Paint()..color = item.color);
      return;
    }

    final lineOffsets = _smoothOffsets(offsets);
    final line = _linePath(lineOffsets);
    final plot = geometry.plot;
    final area = Path.from(line)
      ..lineTo(plot.right, plot.bottom)
      ..lineTo(plot.left, plot.bottom)
      ..close();
    canvas.drawPath(
      area,
      Paint()
        ..shader = ui.Gradient.linear(
          Offset(0, plot.top),
          Offset(0, plot.bottom),
          [
            item.color.withValues(alpha: isDark ? 0.20 : 0.14),
            item.color.withValues(alpha: 0),
          ],
        ),
    );
    _drawNeedleLine(canvas, lineOffsets, plot, item.color, 1.15);
  }

  @override
  bool shouldRepaint(covariant _TrendChartPainter old) =>
      old.selected != selected ||
      old.geometry.points != geometry.points ||
      old.geometry.plot != geometry.plot ||
      old.series != series ||
      old.gridColor != gridColor ||
      old.labelColor != labelColor ||
      old.backgroundColor != backgroundColor ||
      old.isDark != isDark ||
      old.bucket != bucket;
}

class _GraphCards extends StatelessWidget {
  const _GraphCards({
    required this.txs,
    required this.range,
    required this.colors,
    required this.isDark,
  });

  final List<Transaction> txs;
  final _Range range;
  final ZenColors colors;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    final points = _buildTrendPoints(txs, range);
    final bucket = _bucketFor(range);
    var expensePeakIndex = -1;
    var expensePeakValue = 0.0;
    var incomePeakIndex = -1;
    var incomePeakValue = 0.0;
    for (var i = 0; i < points.length; i++) {
      if (points[i].expense > expensePeakValue) {
        expensePeakValue = points[i].expense;
        expensePeakIndex = i;
      }
      if (points[i].income > incomePeakValue) {
        incomePeakValue = points[i].income;
        incomePeakIndex = i;
      }
    }
    final expensePace = <double>[];
    final incomePace = <double>[];
    var runningExpense = 0.0;
    var runningIncome = 0.0;
    for (final point in points) {
      runningExpense += point.expense;
      runningIncome += point.income;
      expensePace.add(runningExpense);
      incomePace.add(runningIncome);
    }
    final startLabel = _pointTickLabel(points.first.date, bucket, first: true);
    final endLabel = _pointTickLabel(points.last.date, bucket, first: false);
    final trailingStyle = ZType.caption.copyWith(
      fontSize: 10,
      fontWeight: FontWeight.w600,
      color: colors.textSecondary,
    );
    final footerStyle = ZType.caption.copyWith(
      fontSize: 9,
      color: colors.textSecondary,
    );
    final track = isDark ? const Color(0x1FFFFFFF) : const Color(0x0F111111);

    Widget paceCard(List<double> values, Color color) {
      return _MiniCard(
        colors: colors,
        isDark: isDark,
        footer: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(startLabel, style: footerStyle),
            Text(endLabel, style: footerStyle),
          ],
        ),
        child: SizedBox.expand(
          child: CustomPaint(
            painter: _PacePainter(
              values: values,
              color: color,
              gridColor: isDark
                  ? const Color(0x14FFFFFF)
                  : const Color(0x0F111111),
              isDark: isDark,
            ),
          ),
        ),
      );
    }

    Widget heatmapCard({
      required List<double> values,
      required Color color,
      required int peakIndex,
    }) {
      return _MiniCard(
        colors: colors,
        isDark: isDark,
        footer: Container(
          width: double.infinity,
          height: 4,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(100),
            gradient: LinearGradient(
              colors: [
                color.withValues(alpha: isDark ? 0.22 : 0.16),
                color,
              ],
            ),
          ),
        ),
        child: SizedBox.expand(
          child: CustomPaint(
            painter: _HeatmapPainter(
              values: values,
              color: color,
              track: track,
              isDark: isDark,
              peakLabel: peakIndex >= 0
                  ? 'Peak ${_shortPointLabel(points[peakIndex].date, bucket)}'
                  : null,
              peakStyle: trailingStyle,
            ),
          ),
        ),
      );
    }

    return Column(
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(child: paceCard(incomePace, colors.green)),
            const SizedBox(width: 10),
            Expanded(child: paceCard(expensePace, colors.red)),
          ],
        ),
        const SizedBox(height: 10),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: heatmapCard(
                values: [for (final point in points) point.income],
                color: colors.green,
                peakIndex: incomePeakIndex,
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: heatmapCard(
                values: [for (final point in points) point.expense],
                color: colors.red,
                peakIndex: expensePeakIndex,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _MiniCard extends StatelessWidget {
  const _MiniCard({
    required this.child,
    required this.colors,
    required this.isDark,
    this.footer,
  });

  final Widget child;
  final ZenColors colors;
  final bool isDark;
  final Widget? footer;

  @override
  Widget build(BuildContext context) {
    final rim = isDark ? const Color(0x14FFFFFF) : const Color(0x0D111111);
    return Container(
      height: 176,
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF252528) : colors.surface,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: rim, width: 0.5),
        boxShadow: isDark
            ? null
            : [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.04),
                  blurRadius: 16,
                  offset: const Offset(0, 5),
                ),
              ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(child: child),
          if (footer != null) ...[const SizedBox(height: 5), footer!],
        ],
      ),
    );
  }
}

class _PacePainter extends CustomPainter {
  const _PacePainter({
    required this.values,
    required this.color,
    required this.gridColor,
    required this.isDark,
  });

  final List<double> values;
  final Color color;
  final Color gridColor;
  final bool isDark;

  @override
  void paint(Canvas canvas, Size size) {
    if (values.isEmpty) return;
    final plot = Rect.fromLTRB(2, 5, size.width - 2, size.height - 3);
    final gridPaint = Paint()
      ..color = gridColor
      ..strokeWidth = 0.5
      ..style = PaintingStyle.stroke;
    for (var i = 0; i < 3; i++) {
      final y = plot.top + plot.height * i / 2;
      canvas.drawLine(Offset(plot.left, y), Offset(plot.right, y), gridPaint);
    }
    var maxValue = 0.0;
    for (final value in values) {
      if (value > maxValue) maxValue = value;
    }
    if (maxValue <= 0) maxValue = 1;
    final maxY = maxValue * 1.08;
    final offsets = <Offset>[
      for (var i = 0; i < values.length; i++)
        Offset(
          values.length <= 1
              ? plot.center.dx
              : plot.left + plot.width * i / (values.length - 1),
          plot.bottom - (values[i] / maxY) * plot.height,
        ),
    ];
    canvas.save();
    canvas.clipRect(plot);
    if (offsets.length == 1) {
      canvas.drawCircle(offsets.first, 3, Paint()..color = color);
    } else {
      final lineOffsets = _smoothOffsets(offsets);
      final line = _linePath(lineOffsets);
      final area = Path.from(line)
        ..lineTo(plot.right, plot.bottom)
        ..lineTo(plot.left, plot.bottom)
        ..close();
      canvas.drawPath(
        area,
        Paint()
          ..shader = ui.Gradient.linear(
            Offset(0, plot.top),
            Offset(0, plot.bottom),
            [
              color.withValues(alpha: isDark ? 0.36 : 0.22),
              color.withValues(alpha: 0),
            ],
          ),
      );
      _drawNeedleLine(canvas, lineOffsets, plot, color, 1.05);
    }
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _PacePainter oldDelegate) =>
      oldDelegate.values != values ||
      oldDelegate.color != color ||
      oldDelegate.gridColor != gridColor ||
      oldDelegate.isDark != isDark;
}

String _shortPointLabel(DateTime date, _GraphBucket bucket) {
  final month = _kShortMonths[date.month - 1];
  return bucket == _GraphBucket.month ? month : '$month ${date.day}';
}

class _HeatmapPainter extends CustomPainter {
  const _HeatmapPainter({
    required this.values,
    required this.color,
    required this.track,
    required this.isDark,
    required this.peakLabel,
    required this.peakStyle,
  });

  final List<double> values;
  final Color color;
  final Color track;
  final bool isDark;
  final String? peakLabel;
  final TextStyle peakStyle;

  @override
  void paint(Canvas canvas, Size size) {
    if (values.isEmpty) return;
    var maxValue = 0.0;
    for (final value in values) {
      if (value > maxValue) maxValue = value;
    }
    final count = values.length;
    const gap = 6.0;
    final cols = math.max(2, math.sqrt(count).ceil());
    var rows = (count / cols).ceil();
    if (count % cols == 0) rows++;
    final rawWidth = (size.width - gap * (cols - 1)) / cols;
    final rawHeight = (size.height - gap * (rows - 1)) / rows;
    final cell = math.min(rawWidth, rawHeight).clamp(4.0, 34.0).toDouble();
    final gridWidth = cols * cell + gap * (cols - 1);
    final gridHeight = rows * cell + gap * (rows - 1);
    final left = (size.width - gridWidth) / 2;
    final availableHeight = math.max(0.0, size.height - gridHeight);
    final top = left <= availableHeight ? left : availableHeight / 2;
    final paint = Paint();
    for (var i = 0; i < count; i++) {
      final col = i % cols;
      final row = i ~/ cols;
      final rect = Rect.fromLTWH(
        left + col * (cell + gap),
        top + row * (cell + gap),
        cell,
        cell,
      );
      final value = values[i];
      if (value <= 0 || maxValue <= 0) {
        paint.color = track;
      } else {
        final t = math.pow(value / maxValue, 0.55).toDouble();
        final alpha = isDark ? 0.26 + 0.74 * t : 0.18 + 0.82 * t;
        paint.color = color.withValues(alpha: alpha);
      }
      canvas.drawRRect(
        RRect.fromRectAndRadius(rect, Radius.circular(cell * 0.26)),
        paint,
      );
    }

    final label = peakLabel;
    if (label == null || label.isEmpty) return;
    final lastRowCount = count - (rows - 1) * cols;
    final gridRight = left + gridWidth;
    final areaLeft = left + lastRowCount * (cell + gap);
    final areaWidth = gridRight - areaLeft;
    if (areaWidth <= 0) return;
    final textPainter = TextPainter(
      text: TextSpan(text: label, style: peakStyle),
      textDirection: TextDirection.ltr,
      maxLines: 1,
    )..layout();
    final scale = math.min(1.0, areaWidth / math.max(textPainter.width, 1));
    final textWidth = textPainter.width * scale;
    final textHeight = textPainter.height * scale;
    final lastRowTop = top + (rows - 1) * (cell + gap);
    final dx = areaLeft + (areaWidth - textWidth) / 2;
    final dy = lastRowTop + (cell - textHeight) / 2;
    canvas.save();
    canvas.translate(dx, dy);
    canvas.scale(scale);
    textPainter.paint(canvas, Offset.zero);
    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant _HeatmapPainter oldDelegate) =>
      oldDelegate.values != values ||
      oldDelegate.color != color ||
      oldDelegate.track != track ||
      oldDelegate.isDark != isDark ||
      oldDelegate.peakLabel != peakLabel ||
      oldDelegate.peakStyle != peakStyle;
}
