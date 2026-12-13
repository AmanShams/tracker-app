import 'package:intl/intl.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

final sharedPreferencesProvider = Provider<dynamic>((ref) {
  throw UnimplementedError('sharedPreferencesProvider must be overridden in main()');
});

/// Provider that returns the currency symbol selected by the user (saved in
/// shared prefs under the key 'currency'). Falls back to 'Rs' if nothing
/// is set.
final currencySymbolProvider = Provider<String>((ref) {
  final prefs = ref.watch(sharedPreferencesProvider);
  return prefs.getString('currency') ?? 'Rs';
});

/// Grouping used by the old screens. Amounts and the balance use 3-digit
/// groups; the two money cards used `en-IN` (lakh grouping).
final NumberFormat _thousands = NumberFormat('#,##0', 'en_US');
final NumberFormat _indian = NumberFormat('#,##,##0', 'en_IN');
final NumberFormat _twoDecimals = NumberFormat('#,##0.00', 'en_US');

/// `1234567` -> `1,234,567`
String grouped(num value) => _thousands.format(value);

/// `1234567` -> `12,34,567` (old `en-IN` money cards)
String groupedIndian(num value) => _indian.format(value);

/// `1234.5` -> `1,234.50`
String grouped2(num value) => _twoDecimals.format(value);

/// `12` -> `12.00`
String toFixed2(num value) => value.toStringAsFixed(2);

/// Signed amount text used in lists: `+Rs 1,200` or `−Rs 1,200`.
/// The currency symbol comes from the provider so it can be changed by the user.
String signedAmount(double amount, {required bool isIncome, String? symbol}) {
  final sign = isIncome ? '+' : '−';
  final sym = symbol ?? 'Rs';
  return '$sign $sym ${grouped(amount.abs())}';
}

/// Amount without a sign, for detail rows and breakdowns.
/// The currency symbol comes from the provider so it can be changed by the user.
String plainAmount(double amount, {String? symbol}) {
  final sym = symbol ?? 'Rs';
  return '$sym ${grouped(amount)}';
}
