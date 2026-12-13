import 'package:intl/intl.dart';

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
String signedAmount(double amount, {required bool isIncome}) {
  final sign = isIncome ? '+' : '−';
  return '$sign Rs ${grouped(amount.abs())}';
}

/// Amount without a sign, for detail rows and breakdowns.
String plainAmount(double amount) => 'Rs ${grouped(amount)}';
