import 'package:intl/intl.dart';

/// The old app stored dates as `YYYY-MM-DD` or `"Apr 19, '26"`.
/// Both must parse. Returns null when the value is not a date.
DateTime? parseZenDate(String? raw) {
  if (raw == null || raw.trim().isEmpty) return null;
  final value = raw.trim();

  final iso = DateTime.tryParse(value);
  if (iso != null) return DateTime(iso.year, iso.month, iso.day);

  // "Apr 19, '26"
  final short = RegExp(r"^([A-Za-z]{3,9})\s+(\d{1,2}),\s*'?(\d{2,4})$").firstMatch(value);
  if (short != null) {
    final monthName = short.group(1)!.substring(0, 3).toLowerCase();
    const months = {
      'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4, 'may': 5, 'jun': 6,
      'jul': 7, 'aug': 8, 'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12,
    };
    final month = months[monthName];
    if (month == null) return null;
    final day = int.parse(short.group(2)!);
    var year = int.parse(short.group(3)!);
    if (year < 100) year += 2000;
    return DateTime(year, month, day);
  }

  // "Apr 19, 2026"
  final long = RegExp(r'^([A-Za-z]{3,9})\s+(\d{1,2}),\s*(\d{4})$').firstMatch(value);
  if (long != null) return parseZenDate("${long.group(1)} ${long.group(2)}, '${long.group(3)!.substring(2)}");

  return null;
}

/// Format written into new transactions. The old app used both styles; we keep
/// the ISO form for new rows so sorting is stable.
String ymd(DateTime date) => DateFormat('yyyy-MM-dd').format(date);

/// "Apr 19, '26" — the style of `generateId.formatDateShort`.
String shortStoredDate(DateTime date) => DateFormat("MMM d, ''yy").format(date);

/// "Apr 19, 2026" — the style of `toLocaleDateString('en-US')`.
String longDate(DateTime date) => DateFormat('MMM d, yyyy').format(date);

/// "Apr 19" — chart and tooltip style.
String monthDay(DateTime date) => DateFormat('MMM d').format(date);

/// "08:30 pm" style time used in rows.
String clockTime(DateTime time) {
  final hour12 = time.hour % 12 == 0 ? 12 : time.hour % 12;
  final minute = time.minute.toString().padLeft(2, '0');
  final ampm = time.hour >= 12 ? 'pm' : 'am';
  return '$hour12:$minute $ampm';
}

/// "05 Jun 2026" — the detail sheet style (`en-GB` short date).
String formatDisplayDate(String raw) {
  final parsed = parseZenDate(raw);
  if (parsed == null) return raw;
  return DateFormat('dd MMM yyyy').format(parsed);
}

/// Days from today to [raw]. Null when the value is not a date.
int? daysUntil(String raw) {
  final target = parseZenDate(raw);
  if (target == null) return null;
  final now = DateTime.now();
  final today = DateTime(now.year, now.month, now.day);
  return target.difference(today).inDays;
}

/// "Today" / "Yesterday" / "Apr 19, 2026" for date group headers.
String relativeDateHeader(DateTime date) {
  final now = DateTime.now();
  final today = DateTime(now.year, now.month, now.day);
  final target = DateTime(date.year, date.month, date.day);
  final diff = today.difference(target).inDays;
  if (diff == 0) return 'Today';
  if (diff == 1) return 'Yesterday';
  return longDate(date);
}
