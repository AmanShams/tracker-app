import 'package:flutter/material.dart';

import '../../core/format/dates.dart';
import '../../core/theme/tokens.dart';
import '../../core/theme/typography.dart';
import '../../models/transaction.dart';
import '../../widgets/category_icon.dart';

const List<String> _kMonths = [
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

const List<String> _kWeekdayLabels = [
  'MON',
  'TUE',
  'WED',
  'THU',
  'FRI',
  'SAT',
  'SUN',
];

/// Monthly calendar of income and expense activity.
///
/// The current month is shown first. Earlier months are generated lazily as
/// the list is scrolled, working back to the month of the oldest transaction.
class CalendarView extends StatefulWidget {
  const CalendarView({
    super.key,
    required this.txs,
    required this.colors,
    required this.isDark,
  });

  final List<Transaction> txs;
  final ZenColors colors;
  final bool isDark;

  @override
  State<CalendarView> createState() => _CalendarViewState();
}

class _CalendarViewState extends State<CalendarView> {
  final ScrollController _scroll = ScrollController();
  final List<_DatedTx> _dated = [];
  final List<_MonthCalendar> _months = [];
  DateTime? _earliestMonth;
  bool _loadingMore = false;
  int _epoch = 0;

  @override
  void initState() {
    super.initState();
    _resetData();
  }

  @override
  void didUpdateWidget(covariant CalendarView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!identical(oldWidget.txs, widget.txs)) {
      _loadingMore = false;
      _resetData();
    }
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  void _resetData() {
    _epoch++;
    _dated.clear();
    _months.clear();
    DateTime? earliest;
    for (final tx in widget.txs) {
      if (tx.isCancelled || tx.isScheduled) continue;
      final parsed = parseZenDate(tx.date);
      if (parsed == null) continue;
      final date = DateTime(parsed.year, parsed.month, parsed.day);
      _dated.add(_DatedTx(date, tx));
      final month = DateTime(date.year, date.month);
      if (earliest == null || month.isBefore(earliest)) earliest = month;
    }
    _earliestMonth = earliest;
    final now = DateTime.now();
    for (var i = 0; i < 3; i++) {
      _months.add(_buildMonth(DateTime(now.year, now.month - i)));
    }
  }

  _MonthCalendar _buildMonth(DateTime month) {
    final days = <int, List<_DatedTx>>{};
    for (final item in _dated) {
      if (item.date.year == month.year && item.date.month == month.month) {
        days.putIfAbsent(item.date.day, () => []).add(item);
      }
    }
    return _MonthCalendar(month: month, days: days);
  }

  bool get _hasMore {
    final earliest = _earliestMonth;
    if (earliest == null || _months.isEmpty) return false;
    final next = DateTime(
      _months.last.month.year,
      _months.last.month.month - 1,
    );
    return !next.isBefore(earliest);
  }

  Future<void> _loadMore() async {
    if (_loadingMore || !_hasMore) return;
    final epoch = _epoch;
    setState(() => _loadingMore = true);
    await Future<void>.delayed(const Duration(milliseconds: 120));
    if (!mounted || epoch != _epoch) return;
    final next = DateTime(
      _months.last.month.year,
      _months.last.month.month - 1,
    );
    setState(() {
      _months.add(_buildMonth(next));
      _loadingMore = false;
    });
  }

  bool _onScroll(ScrollNotification notification) {
    if (notification.metrics.axis != Axis.vertical) return false;
    if (notification is OverscrollNotification && notification.overscroll > 0) {
      _loadMore();
    } else if (notification is ScrollUpdateNotification) {
      final metrics = notification.metrics;
      if (metrics.pixels >= metrics.maxScrollExtent - 140) {
        _loadMore();
      }
    }
    return false;
  }

  @override
  Widget build(BuildContext context) {
    final colors = widget.colors;
    return NotificationListener<ScrollNotification>(
      onNotification: _onScroll,
      child: ListView.builder(
        controller: _scroll,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(16, 2, 16, 120),
        itemCount: _months.length,
        itemBuilder: (context, index) {
          return _MonthSection(
            calendar: _months[index],
            colors: colors,
            isDark: widget.isDark,
          );
        },
      ),
    );
  }
}

class _DatedTx {
  const _DatedTx(this.date, this.tx);

  final DateTime date;
  final Transaction tx;
}

class _MonthCalendar {
  const _MonthCalendar({required this.month, required this.days});

  final DateTime month;
  final Map<int, List<_DatedTx>> days;
}

class _MonthSection extends StatelessWidget {
  const _MonthSection({
    required this.calendar,
    required this.colors,
    required this.isDark,
  });

  final _MonthCalendar calendar;
  final ZenColors colors;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    final month = calendar.month;
    final firstWeekday = DateTime(month.year, month.month, 1).weekday;
    final leading = firstWeekday - DateTime.monday;
    final daysInMonth = DateTime(month.year, month.month + 1, 0).day;
    final totalCells = ((leading + daysInMonth + 6) ~/ 7) * 7;
    final rowCount = totalCells ~/ 7;
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);

    return Padding(
      padding: const EdgeInsets.only(bottom: 22),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(left: 2, bottom: 10),
            child: Text(
              '${_kMonths[month.month - 1]} ${month.year}',
              style: ZType.headingMedium.copyWith(color: colors.text),
            ),
          ),
          _WeekdayHeader(colors: colors, isDark: isDark),
          const SizedBox(height: 8),
          LayoutBuilder(
            builder: (context, constraints) {
              const gap = 4.0;
              final cellWidth = (constraints.maxWidth - gap * 6) / 7;
              final cellHeight = cellWidth * 1.22;
              return Column(
                children: [
                  for (var row = 0; row < rowCount; row++) ...[
                    if (row > 0) const SizedBox(height: gap),
                    Row(
                      children: [
                        for (var col = 0; col < 7; col++) ...[
                          if (col > 0) const SizedBox(width: gap),
                          Expanded(
                            child: SizedBox(
                              height: cellHeight,
                              child: _buildCell(
                                row: row,
                                col: col,
                                leading: leading,
                                daysInMonth: daysInMonth,
                                today: today,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ],
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _buildCell({
    required int row,
    required int col,
    required int leading,
    required int daysInMonth,
    required DateTime today,
  }) {
    final day = row * 7 + col - leading + 1;
    if (day < 1 || day > daysInMonth) {
      return _DayCell.empty(colors: colors, isDark: isDark);
    }
    final date = DateTime(calendar.month.year, calendar.month.month, day);
    return _DayCell(
      day: day,
      txs: calendar.days[day] ?? const [],
      isToday: date == today,
      colors: colors,
      isDark: isDark,
    );
  }
}

class _WeekdayHeader extends StatelessWidget {
  const _WeekdayHeader({required this.colors, required this.isDark});

  final ZenColors colors;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        for (var i = 0; i < _kWeekdayLabels.length; i++) ...[
          if (i > 0) const SizedBox(width: 4),
          Expanded(
            child: Container(
              height: 30,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: _calendarCellColor(colors, isDark),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                _kWeekdayLabels[i],
                style: ZType.caption.copyWith(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w600,
                  letterSpacing: 0.2,
                  color: colors.textSecondary,
                ),
              ),
            ),
          ),
        ],
      ],
    );
  }
}

class _DayCell extends StatelessWidget {
  const _DayCell({
    required this.day,
    required this.txs,
    required this.isToday,
    required this.colors,
    required this.isDark,
  });

  const _DayCell.empty({required this.colors, required this.isDark})
    : day = null,
      txs = const [],
      isToday = false;

  final int? day;
  final List<_DatedTx> txs;
  final bool isToday;
  final ZenColors colors;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    final base = _calendarCellColor(colors, isDark);
    final dayNumber = day;
    if (dayNumber == null) {
      return Container(
        decoration: BoxDecoration(
          color: base.withValues(alpha: isDark ? 0.45 : 0.55),
          borderRadius: BorderRadius.circular(14),
        ),
      );
    }

    _DatedTx? primary;
    var hasIncome = false;
    var hasExpense = false;
    for (final item in txs) {
      if (item.tx.isIncome) {
        hasIncome = true;
      } else {
        hasExpense = true;
      }
      if (primary == null || item.tx.amount > primary.tx.amount) {
        primary = item;
      }
    }
    final accent = primary == null
        ? colors.textSecondary
        : categoryColor(primary.tx.categoryColor);
    final borderColor = isToday
        ? (isDark ? const Color(0x33FFFFFF) : colors.border)
        : (isDark ? const Color(0x0DFFFFFF) : colors.border);
    final cellColor = isToday
        ? (isDark ? const Color(0xFF2D2D31) : colors.surface)
        : base;
    final hasMultiple = txs.length > 1;
    final hasMany = txs.length > 2;

    return Container(
      decoration: BoxDecoration(
        color: cellColor,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: borderColor, width: isToday ? 1 : 0.5),
      ),
      child: Stack(
        children: [
          Positioned(
            left: 6,
            bottom: 5,
            child: Text(
              '$dayNumber',
              style: ZType.caption.copyWith(
                fontSize: 10,
                fontWeight: isToday ? FontWeight.w700 : FontWeight.w500,
                color: isToday ? colors.text : colors.textSecondary,
              ),
            ),
          ),
          if (primary != null)
            Positioned.fill(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(3, 4, 3, 17),
                child: Center(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: hasMultiple
                        ? SizedBox(
                            width: 34,
                            height: 31,
                            child: Stack(
                              children: [
                                Positioned(
                                  left: 0,
                                  top: 0,
                                  child: CategoryIcon(
                                    name: primary.tx.categoryIcon,
                                    size: hasMany ? 23 : 25,
                                    color: accent,
                                  ),
                                ),
                                Positioned(
                                  right: 0,
                                  bottom: 0,
                                  child: Container(
                                    width: 22,
                                    height: 22,
                                    padding: const EdgeInsets.all(2),
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      color: isDark
                                          ? const Color(0xFF3A3A3F)
                                          : const Color(0xFFE3E3E7),
                                      border: Border.all(
                                        color: cellColor,
                                        width: 1.2,
                                      ),
                                    ),
                                    child: FittedBox(
                                      fit: BoxFit.scaleDown,
                                      child: Text(
                                        '+${txs.length - 1}',
                                        style: TextStyle(
                                          fontFamily: ZType.family,
                                          fontSize: 11,
                                          fontWeight: FontWeight.w700,
                                          height: 1,
                                          color: colors.text,
                                        ),
                                      ),
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          )
                        : CategoryIcon(
                            name: primary.tx.categoryIcon,
                            size: 27,
                            color: accent,
                          ),
                  ),
                ),
              ),
            ),
          if (hasIncome || hasExpense)
            Positioned(
              top: 5,
              right: 5,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  if (hasIncome) _IndicatorDot(color: colors.green),
                  if (hasIncome && hasExpense) const SizedBox(width: 2),
                  if (hasExpense) _IndicatorDot(color: colors.red),
                ],
              ),
            ),
        ],
      ),
    );
  }
}

class _IndicatorDot extends StatelessWidget {
  const _IndicatorDot({required this.color});

  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 4.5,
      height: 4.5,
      decoration: BoxDecoration(color: color, shape: BoxShape.circle),
    );
  }
}

Color _calendarCellColor(ZenColors colors, bool isDark) =>
    isDark ? const Color(0xFF252528) : colors.surface;
