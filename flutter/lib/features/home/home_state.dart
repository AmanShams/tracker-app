import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/dates.dart';
import '../../models/transaction.dart';
import '../../state/providers.dart';

enum TxFilter { all, expense, income }

class HomeFilter {
  const HomeFilter({
    this.type = TxFilter.all,
    this.hiddenCategories = const {},
    this.query = '',
  });

  final TxFilter type;
  final Set<String> hiddenCategories;

  /// Search text from the Home search bar.
  final String query;

  bool get isCategoryFilterActive => hiddenCategories.isNotEmpty;
  bool get isSearchActive => query.trim().isNotEmpty;

  HomeFilter copyWith({
    TxFilter? type,
    Set<String>? hiddenCategories,
    String? query,
  }) => HomeFilter(
    type: type ?? this.type,
    hiddenCategories: hiddenCategories ?? this.hiddenCategories,
    query: query ?? this.query,
  );
}

class HomeFilterNotifier extends Notifier<HomeFilter> {
  @override
  HomeFilter build() => const HomeFilter();

  void setType(TxFilter type) => state = state.copyWith(type: type);

  void toggleCategory(String name) {
    final next = Set<String>.from(state.hiddenCategories);
    if (!next.add(name)) next.remove(name);
    state = state.copyWith(hiddenCategories: next);
  }

  void clearCategories() => state = state.copyWith(hiddenCategories: const {});

  void setQuery(String query) => state = state.copyWith(query: query);
}

final homeFilterProvider = NotifierProvider<HomeFilterNotifier, HomeFilter>(
  HomeFilterNotifier.new,
);

/// A flat row list: date headers and items. The list widget only watches this,
/// so a filter change does not rebuild the balance card.
sealed class HomeRow {
  const HomeRow();
}

class DateRow extends HomeRow {
  const DateRow(this.label);
  final String label;
}

class TxRow extends HomeRow {
  const TxRow(this.tx, {this.runningBalance, this.lastInGroup = false});
  final Transaction tx;
  final double? runningBalance;
  final bool lastInGroup;
}

/// Category names used by the dropdown, sorted like the old screen.
final homeCategoryNamesProvider = Provider<List<String>>((ref) {
  final txs = ref.watch(transactionsProvider).value ?? const <Transaction>[];
  final names = <String>{};
  for (final tx in txs) {
    if (tx.categoryName.isNotEmpty && tx.categoryName != 'From Notifications') {
      names.add(tx.categoryName);
    }
  }
  final list = names.toList()..sort();
  return list;
});

final homeCategoryMetaProvider = Provider<Map<String, Transaction>>((ref) {
  final txs = ref.watch(transactionsProvider).value ?? const <Transaction>[];
  final meta = <String, Transaction>{};
  for (final tx in txs) {
    if (tx.categoryName.isNotEmpty) meta.putIfAbsent(tx.categoryName, () => tx);
  }
  return meta;
});

/// Running balance for completed transactions (old `runningBalanceMap`).
final runningBalanceProvider = Provider<Map<String, double>>((ref) {
  final txs = ref.watch(transactionsProvider).value ?? const <Transaction>[];
  final completed =
      txs.where((tx) => tx.status == TransactionStatus.completed).toList()
        ..sort((a, b) {
          final da = parseZenDate(a.date);
          final db = parseZenDate(b.date);
          if (da == null || db == null) return a.date.compareTo(b.date);
          return da.compareTo(db);
        });

  final map = <String, double>{};
  var balance = 0.0;
  for (final tx in completed) {
    balance += tx.isIncome ? tx.amount : -tx.amount;
    map[tx.id] = balance;
  }
  return map;
});

final homeRowsProvider = Provider<List<HomeRow>>((ref) {
  final txs = ref.watch(transactionsProvider).value ?? const <Transaction>[];
  final filter = ref.watch(homeFilterProvider);
  final running = ref.watch(runningBalanceProvider);

  final query = filter.query.trim().toLowerCase();

  final filtered = txs.where((tx) {
    if (filter.hiddenCategories.contains(tx.categoryName)) return false;
    if (query.isNotEmpty) {
      final hay = '${tx.name} ${tx.notes} ${tx.categoryName}'.toLowerCase();
      if (!hay.contains(query)) return false;
    }
    switch (filter.type) {
      case TxFilter.all:
        return true;
      case TxFilter.expense:
        return !tx.isIncome;
      case TxFilter.income:
        return tx.isIncome;
    }
  }).toList();

  final rows = <HomeRow>[];
  String? currentDate;
  var group = <Transaction>[];

  void flush() {
    for (var i = 0; i < group.length; i++) {
      final tx = group[i];
      rows.add(
        TxRow(
          tx,
          runningBalance: running[tx.id],
          lastInGroup: i == group.length - 1,
        ),
      );
    }
    group = <Transaction>[];
  }

  for (final tx in filtered) {
    final groupKey = tx.date.isEmpty ? 'Unknown' : tx.date;
    if (currentDate != null && groupKey != currentDate) {
      flush();
      rows.add(const SizedBoxRow());
    }
    if (currentDate != groupKey) {
      final parsed = parseZenDate(tx.date);
      rows.add(
        DateRow(
          parsed == null
              ? (tx.date.isEmpty ? 'Unknown' : tx.date)
              : relativeDateHeader(parsed),
        ),
      );
      currentDate = groupKey;
    }
    group.add(tx);
  }
  flush();

  return rows;
});

/// Vertical spacer between date groups (kept as a row so the sliver stays one
/// flat list and the builder is trivial).
class SizedBoxRow extends HomeRow {
  const SizedBoxRow();
}

/// The two small cards on Home show the **current calendar month** income and
/// expense, plus the change against the month before.
/// Not `const`: a const class cannot change its fields between hot reloads.
class MoneyStats {
  MoneyStats({
    required this.income,
    required this.expense,
    required this.incomeDelta,
    required this.expenseDelta,
    required this.incomeMonths,
    required this.expenseMonths,
    required this.monthLabels,
  });

  /// Completed income of the current month.
  final double income;

  /// Completed expense of the current month.
  final double expense;

  /// `+12%`, `-8%`, `New` or `—` against last month.
  final String incomeDelta;
  final String expenseDelta;

  /// Six monthly totals, oldest first, last item is the current month.
  final List<double> incomeMonths;
  final List<double> expenseMonths;
  final List<String> monthLabels;
}

final moneyStatsProvider = Provider<MoneyStats>((ref) {
  final txs = ref.watch(transactionsProvider).value ?? const <Transaction>[];
  final completed = txs.where((tx) => tx.status == TransactionStatus.completed);

  final now = DateTime.now();

  // Six calendar months, oldest first. Index 5 is the current month.
  final months = [
    for (var i = 5; i >= 0; i--) DateTime(now.year, now.month - i, 1),
  ];

  final incomeMonths = List<double>.filled(6, 0);
  final expenseMonths = List<double>.filled(6, 0);

  for (final tx in completed) {
    final time = parseZenDate(tx.date) ?? DateTime(1970);
    final slot = months.indexWhere(
      (m) => time.year == m.year && time.month == m.month,
    );
    if (slot < 0) continue;
    if (tx.isIncome) {
      incomeMonths[slot] += tx.amount;
    } else {
      expenseMonths[slot] += tx.amount;
    }
  }

  final incomeNow = incomeMonths[5];
  final expenseNow = expenseMonths[5];
  final incomePrev = incomeMonths[4];
  final expensePrev = expenseMonths[4];

  return MoneyStats(
    income: incomeNow,
    expense: expenseNow,
    incomeDelta: _monthDelta(incomeNow, incomePrev),
    expenseDelta: _monthDelta(expenseNow, expensePrev),
    incomeMonths: incomeMonths,
    expenseMonths: expenseMonths,
    monthLabels: [for (final m in months) kMonthShort[m.month - 1]],
  );
});

const List<String> kMonthShort = [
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

String _monthDelta(double current, double previous) {
  if (previous <= 0) return current <= 0 ? '—' : 'New';
  final change = ((current - previous) / previous) * 100;
  final rounded = change.round();
  return '${rounded >= 0 ? '+' : ''}$rounded%';
}
