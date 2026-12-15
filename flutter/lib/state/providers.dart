import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:sqflite_common/sqlite_api.dart' show Database;

import '../core/db/app_database.dart';
import '../data/daos.dart';
import '../data/demo_transactions.dart';
import '../models/category.dart';
import '../models/transaction.dart';
import '../models/wallet.dart';

/// True when the app runs with `--dart-define=DEMO_DATA=true`. It only fills an
/// empty database, so real data always wins and nothing is written back.
const bool kDemoData = bool.fromEnvironment('DEMO_DATA');

/// Overridden in `main()` before the app starts.
final prefsProvider = Provider<SharedPreferences>((ref) {
  throw UnimplementedError('prefsProvider must be overridden in main()');
});

/// Currency code -> symbol. These are the codes the Profile menu offers.
const Map<String, String> kCurrencySymbols = {
  'INR': 'Rs',
  'USD': r'$',
  'EUR': '€',
  'GBP': '£',
  'JPY': '¥',
  'CNY': '¥',
  'KRW': '₩',
  'TWD': r'NT$',
  'HKD': r'HK$',
  'SGD': r'S$',
  'AUD': r'A$',
  'NZD': r'NZ$',
  'CAD': r'C$',
  'CHF': 'CHF',
  'SEK': 'kr',
  'NOK': 'kr',
  'DKK': 'kr',
  'ISK': 'kr',
  'PLN': 'zł',
  'CZK': 'Kč',
  'HUF': 'Ft',
  'RON': 'lei',
  'BGN': 'лв',
  'TRY': '₺',
  'RUB': '₽',
  'UAH': '₴',
  'KZT': '₸',
  'UZS': 'soʻm',
  'AED': 'د.إ',
  'SAR': '﷼',
  'QAR': 'ر.ق',
  'KWD': 'د.ك',
  'BHD': 'ب.د',
  'OMR': 'ر.ع.',
  'JOD': 'د.ا',
  'ILS': '₪',
  'LBP': 'ل.ل',
  'IQD': 'ع.د',
  'IRR': '﷼',
  'AFN': '؋',
  'EGP': 'E£',
  'ZAR': 'R',
  'NGN': '₦',
  'KES': 'KSh',
  'GHS': '₵',
  'MAD': 'د.م.',
  'TND': 'د.ت',
  'BRL': r'R$',
  'MXN': r'MX$',
  'ARS': r'AR$',
  'CLP': r'CL$',
  'COP': r'COL$',
  'PEN': 'S/',
  'THB': '฿',
  'VND': '₫',
  'IDR': 'Rp',
  'MYR': 'RM',
  'PHP': '₱',
  'PKR': '₨',
  'BDT': '৳',
  'LKR': 'Rs',
  'NPR': 'रू',
};

/// Currency code picked in Profile, saved in prefs under 'currency'.
class CurrencyCodeNotifier extends Notifier<String> {
  static const _key = 'currency';

  @override
  String build() => ref.watch(prefsProvider).getString(_key) ?? 'INR';

  void set(String code) {
    state = code;
    ref.read(prefsProvider).setString(_key, code);
  }
}

final currencyCodeProvider = NotifierProvider<CurrencyCodeNotifier, String>(
  CurrencyCodeNotifier.new,
);

/// Currency symbol that matches [currencyCodeProvider].
final currencySymbolProvider = Provider<String>((ref) {
  final code = ref.watch(currencyCodeProvider);
  return kCurrencySymbols[code] ?? 'Rs';
});

final databaseProvider = FutureProvider<Database>((ref) async {
  final db = await AppDatabase.open();
  final importer = LegacyImporter(db, ref.watch(prefsProvider));
  await importer.runIfNeeded();
  await importer.seedDefaultsIfEmpty();
  return db;
});

// ─── Theme ───────────────────────────────────────────────────────────────

class ThemeModeNotifier extends Notifier<ThemeMode> {
  static const _key = 'flutter_theme_mode';

  @override
  ThemeMode build() {
    final raw = ref.watch(prefsProvider).getString(_key);
    return switch (raw) {
      'dark' => ThemeMode.dark,
      'light' => ThemeMode.light,
      _ => ThemeMode.system,
    };
  }

  void set(ThemeMode mode) {
    state = mode;
    ref.read(prefsProvider).setString(_key, switch (mode) {
      ThemeMode.dark => 'dark',
      ThemeMode.light => 'light',
      ThemeMode.system => 'system',
    });
  }

  void toggle() =>
      set(state == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark);
}

final themeModeProvider = NotifierProvider<ThemeModeNotifier, ThemeMode>(
  ThemeModeNotifier.new,
);

// ─── Transactions ────────────────────────────────────────────────────────

class TransactionsNotifier extends AsyncNotifier<List<Transaction>> {
  TransactionDao get _dao =>
      TransactionDao(ref.read(databaseProvider).requireValue);

  @override
  Future<List<Transaction>> build() async {
    final db = await ref.watch(databaseProvider.future);
    final dao = TransactionDao(db);
    if (await dao.count() == 0 && kDemoData) return kDemoTransactions;
    return dao.listAll();
  }

  Future<void> reload() async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => build());
  }

  Future<void> add(Transaction tx) async {
    await _dao.upsert(tx);
    final next = [tx, ...(state.value ?? const <Transaction>[])];
    state = AsyncValue.data(next);
  }

  Future<void> replaceTx(Transaction tx) async {
    await _dao.upsert(tx);
    final next = [
      for (final item in state.value ?? const <Transaction>[])
        item.id == tx.id ? tx : item,
    ];
    state = AsyncValue.data(next);
  }

  Future<void> delete(String id) async {
    await _dao.delete(id);
    final next = (state.value ?? const <Transaction>[])
        .where((item) => item.id != id)
        .toList();
    state = AsyncValue.data(next);
  }

  Future<void> markCompleted(String id) async {
    final current = state.value ?? const <Transaction>[];
    final now = DateTime.now().toIso8601String();
    final updated = [
      for (final item in current)
        item.id == id
            ? item.copyWith(
                status: TransactionStatus.completed,
                executedAt: now,
                updatedAt: now,
              )
            : item,
    ];
    state = AsyncValue.data(updated);
    final changed = updated.firstWhere((item) => item.id == id);
    await _dao.upsert(changed);
  }

  Future<void> setStatus(String id, TransactionStatus status) async {
    final current = state.value ?? const <Transaction>[];
    final now = DateTime.now().toIso8601String();
    final updated = [
      for (final item in current)
        item.id == id
            ? item.copyWith(
                status: status,
                executedAt: status == TransactionStatus.completed
                    ? now
                    : item.executedAt,
                updatedAt: now,
              )
            : item,
    ];
    state = AsyncValue.data(updated);
    final changed = updated.firstWhere((item) => item.id == id);
    await _dao.upsert(changed);
  }
}

final transactionsProvider =
    AsyncNotifierProvider<TransactionsNotifier, List<Transaction>>(
      TransactionsNotifier.new,
    );

// ─── Categories ──────────────────────────────────────────────────────────

class CategoriesNotifier extends AsyncNotifier<List<Category>> {
  CategoryDao get _dao => CategoryDao(ref.read(databaseProvider).requireValue);

  @override
  Future<List<Category>> build() async {
    final db = await ref.watch(databaseProvider.future);
    return CategoryDao(db).listAll();
  }

  Future<void> add(Category category) async {
    await _dao.upsert(category);
    final next = [...(state.value ?? const <Category>[]), category];
    next.sort((a, b) => a.sortOrder.compareTo(b.sortOrder));
    state = AsyncValue.data(next);
  }

  Future<void> replaceCategory(Category category) async {
    await _dao.upsert(category);
    state = AsyncValue.data([
      for (final item in state.value ?? const <Category>[])
        item.id == category.id ? category : item,
    ]);
  }

  Future<void> delete(String id) async {
    await _dao.delete(id);
    state = AsyncValue.data(
      (state.value ?? const <Category>[]).where((c) => c.id != id).toList(),
    );
  }

  Future<void> archive(String id) async {
    final current = state.value ?? const <Category>[];
    final target = current.firstWhere((c) => c.id == id);
    final next = target.copyWith(isArchived: true);
    await _dao.upsert(next);
    state = AsyncValue.data([
      for (final item in current) item.id == id ? next : item,
    ]);
  }
}

final categoriesProvider =
    AsyncNotifierProvider<CategoriesNotifier, List<Category>>(
      CategoriesNotifier.new,
    );

// ─── Wallets ─────────────────────────────────────────────────────────────

/// The form and the detail sheet need a wallet. Management screens are LATER.
class WalletsNotifier extends AsyncNotifier<List<Wallet>> {
  @override
  Future<List<Wallet>> build() async {
    final db = await ref.watch(databaseProvider.future);
    final dao = WalletDao(db);
    await dao.ensureDefault();
    return dao.listAll();
  }
}

final walletsProvider = AsyncNotifierProvider<WalletsNotifier, List<Wallet>>(
  WalletsNotifier.new,
);

final defaultWalletProvider = Provider<Wallet?>((ref) {
  final wallets = ref.watch(walletsProvider).value;
  if (wallets == null || wallets.isEmpty) return null;
  return wallets.firstWhere((w) => w.isDefault, orElse: () => wallets.first);
});

// ─── Derived balances (same math as transactionStore.ts) ──────────────────

class BalanceSummary {
  const BalanceSummary({
    required this.walletBalances,
    required this.totalBalance,
    required this.pendingExpenses,
    required this.pendingIncome,
    required this.upcomingAmount,
  });

  final Map<String, double> walletBalances;
  final double totalBalance;
  final double pendingExpenses;
  final double pendingIncome;
  final double upcomingAmount;

  /// Old home screen row: "If settled".
  double get projectedIfSettled =>
      totalBalance + pendingIncome - pendingExpenses;

  static BalanceSummary fromTransactions(List<Transaction> txs) {
    final wallets = <String, double>{};
    var pendingOut = 0.0;
    var pendingIn = 0.0;
    var upcoming = 0.0;

    for (final tx in txs) {
      if (tx.status == TransactionStatus.completed) {
        wallets[tx.walletId] =
            (wallets[tx.walletId] ?? 0) +
            (tx.isIncome ? tx.amount : -tx.amount);
      } else if (tx.status == TransactionStatus.pending) {
        if (tx.isIncome) {
          pendingIn += tx.amount;
        } else {
          pendingOut += tx.amount;
        }
      } else if (tx.status == TransactionStatus.scheduled && !tx.isIncome) {
        upcoming += tx.amount;
      }
    }

    return BalanceSummary(
      walletBalances: wallets,
      totalBalance: wallets.values.fold(0.0, (sum, v) => sum + v),
      pendingExpenses: pendingOut,
      pendingIncome: pendingIn,
      upcomingAmount: upcoming,
    );
  }
}

/// Null while transactions load, so the skeleton shows.
final balanceSummaryProvider = Provider<BalanceSummary?>((ref) {
  final tx = ref.watch(transactionsProvider);
  return tx.maybeWhen(
    data: BalanceSummary.fromTransactions,
    orElse: () => null,
  );
});
