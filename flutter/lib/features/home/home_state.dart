import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/format/dates.dart';
import '../../models/transaction.dart';
import '../../state/providers.dart';

enum TxFilter { all, expense, income }

class HomeFilter {
  const HomeFilter({this.type = TxFilter.all, this.hiddenCategories = const {}});

  final TxFilter type;
  final Set<String> hiddenCategories;

  bool get isCategoryFilterActive => hiddenCategories.isNotEmpty;

  HomeFilter copyWith({TxFilter? type, Set<String>? hiddenCategories}) => HomeFilter(
        type: type ?? this.type,
        hiddenCategories: hiddenCategories ?? this.hiddenCategories,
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
}

final homeFilterProvider = NotifierProvider<HomeFilterNotifier, HomeFilter>(HomeFilterNotifier.new);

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
  final completed = txs.where((tx) => tx.status == TransactionStatus.completed).toList()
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

  final filtered = txs.where((tx) {
    if (filter.hiddenCategories.contains(tx.categoryName)) return false;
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
      rows.add(TxRow(tx, runningBalance: running[tx.id], lastInGroup: i == group.length - 1));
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
      rows.add(DateRow(parsed == null ? (tx.date.isEmpty ? 'Unknown' : tx.date) : relativeDateHeader(parsed)));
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

class MoneyStats {
  const MoneyStats({
    required this.moneyIn,
    required this.moneyOut,
    required this.inMonth,
    required this.outMonth,
    required this.inSeries,
    required this.outSeries,
  });

  final double moneyIn;
  final double moneyOut;
  final double inMonth;
  final double outMonth;
  final List<double> inSeries;
  final List<double> outSeries;
}

final moneyStatsProvider = Provider<MoneyStats>((ref) {
  final txs = ref.watch(transactionsProvider).value ?? const <Transaction>[];
  final completed = txs.where((tx) => tx.status == TransactionStatus.completed);
  final monthAgo = DateTime.now().subtract(const Duration(days: 30));

  var income = 0.0;
  var expense = 0.0;
  var incomeMonth = 0.0;
  var expenseMonth = 0.0;
  final incomeList = <({DateTime time, double amount})>[];
  final expenseList = <({DateTime time, double amount})>[];

  for (final tx in completed) {
    final time = parseZenDate(tx.date) ?? DateTime(1970);
    if (tx.isIncome) {
      income += tx.amount;
      incomeList.add((time: time, amount: tx.amount));
      if (!time.isBefore(monthAgo)) incomeMonth += tx.amount;
    } else {
      expense += tx.amount;
      expenseList.add((time: time, amount: tx.amount));
      if (!time.isBefore(monthAgo)) expenseMonth += tx.amount;
    }
  }

  List<double> series(List<({DateTime time, double amount})> list) {
    final sorted = [...list]..sort((a, b) => a.time.compareTo(b.time));
    final last = sorted.length > 10 ? sorted.sublist(sorted.length - 10) : sorted;
    if (last.isEmpty) return const [0, 0];
    var running = 0.0;
    final values = [for (final item in last) running += item.amount];
    return values.length == 1 ? [0, values.first] : values;
  }

  return MoneyStats(
    moneyIn: income,
    moneyOut: expense,
    inMonth: incomeMonth,
    outMonth: expenseMonth,
    inSeries: series(incomeList),
    outSeries: series(expenseList),
  );
});
