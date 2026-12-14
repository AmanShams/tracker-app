import 'dart:convert';

import 'package:sqflite_common/sqlite_api.dart' show Database;

import '../core/format/dates.dart';
import '../core/utils/ids.dart';
import '../models/category.dart';
import '../models/transaction.dart';
import 'daos.dart';

/// JSON transfer between this app and the old React Native app.
/// The key set matches `app/export-json.tsx` and `app/import-json.tsx`, so a
/// file goes both ways.
String exportTransactionsJson(List<Transaction> txs) {
  final list = [
    for (final tx in txs)
      {
        'id': tx.id,
        'name': tx.name,
        'amount': tx.amount,
        'type': tx.type.name,
        'status': tx.status.name,
        'currency': tx.currency,
        'walletId': tx.walletId,
        'categoryId': tx.categoryId,
        'categoryName': tx.categoryName,
        'categoryIcon': tx.categoryIcon,
        'categoryColor': tx.categoryColor,
        'personId': tx.personId,
        'originalTxId': tx.originalTxId,
        'date': tx.date,
        'time': tx.time,
        'scheduledDate': tx.scheduledDate,
        'executedAt': tx.executedAt,
        'clearedDate': tx.clearedDate,
        'notes': tx.notes,
        'tags': tx.tags,
        'createdAt': tx.createdAt,
      },
  ];
  return const JsonEncoder.withIndent('  ').convert(list);
}

class ImportResult {
  const ImportResult({this.imported = 0, this.newCategories = 0, this.error});

  final int imported;
  final int newCategories;
  final String? error;

  bool get ok => error == null;
}

/// Reads a JSON list (old app export) and writes the rows to SQLite.
/// A category that does not exist yet is created, so imported rows keep their
/// name, icon and colour.
Future<ImportResult> importTransactionsJson(Database db, String raw) async {
  dynamic parsed;
  try {
    parsed = jsonDecode(raw);
  } on FormatException {
    return const ImportResult(error: 'This is not valid JSON.');
  }
  if (parsed is! List) {
    return const ImportResult(error: 'The JSON root must be a list of transactions.');
  }

  final wallet = await WalletDao(db).ensureDefault();
  final known = await CategoryDao(db).listAll();
  final byKey = <String, Category>{
    for (final cat in known) '${cat.type.name}|${cat.name.toLowerCase()}': cat,
  };

  final created = <Category>[];
  final rows = <Transaction>[];
  final now = DateTime.now();
  final stamp = now.toIso8601String();

  for (var i = 0; i < parsed.length; i++) {
    final item = parsed[i];
    if (item is! Map) {
      return ImportResult(error: 'Item $i is not an object.');
    }
    final amount = item['amount'];
    if (amount is! num) {
      return ImportResult(error: 'Item $i needs a number "amount".');
    }
    final name = '${item['name'] ?? ''}'.trim();
    if (name.isEmpty) {
      return ImportResult(error: 'Item $i needs a "name".');
    }

    final isIncome = item['type'] == 'income';
    final catType = isIncome ? CategoryType.income : CategoryType.expense;
    final txType = isIncome ? TransactionType.income : TransactionType.expense;
    final categoryName = '${item['categoryName'] ?? 'Imported'}';
    final icon = '${item['categoryIcon'] ?? 'receipt-outline'}';
    final color = '${item['categoryColor'] ?? '#9CA3AF'}';
    final key = '${catType.name}|${categoryName.toLowerCase()}';

    var category = byKey[key];
    if (category == null) {
      category = Category(
        id: generateId('cat'),
        name: categoryName,
        icon: icon,
        color: color,
        type: catType,
        createdAt: shortStoredDate(now),
      );
      byKey[key] = category;
      created.add(category);
    }

    final status = switch ('${item['status']}') {
      'pending' => TransactionStatus.pending,
      'scheduled' => TransactionStatus.scheduled,
      'cancelled' => TransactionStatus.cancelled,
      _ => TransactionStatus.completed,
    };

    rows.add(Transaction(
      id: '${item['id'] ?? generateId('tx')}',
      walletId: '${item['walletId'] ?? ''}'.isEmpty ? wallet.id : '${item['walletId']}',
      type: txType,
      status: status,
      amount: amount.toDouble(),
      currency: '${item['currency'] ?? 'INR'}',
      name: name,
      notes: '${item['notes'] ?? ''}',
      tags: [
        for (final tag in (item['tags'] is List ? item['tags'] as List : const []))
          '$tag',
      ],
      categoryId: category.id,
      categoryName: categoryName,
      categoryIcon: icon,
      categoryColor: color,
      personId: item['personId'] as String?,
      originalTxId: item['originalTxId'] as String?,
      date: '${item['date'] ?? ymd(now)}',
      time: '${item['time'] ?? clockTime(now)}',
      scheduledDate: item['scheduledDate'] as String?,
      executedAt: item['executedAt'] as String?,
      clearedDate: item['clearedDate'] as String?,
      isManual: true,
      createdAt: '${item['createdAt'] ?? stamp}',
      updatedAt: stamp,
    ));
  }

  if (created.isNotEmpty) await CategoryDao(db).upsertAll(created);
  await TransactionDao(db).upsertAll(rows);

  return ImportResult(imported: rows.length, newCategories: created.length);
}
