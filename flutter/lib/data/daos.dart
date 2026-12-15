import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';
import 'package:sqflite_common/sqlite_api.dart' show Database, ConflictAlgorithm;

import '../core/format/dates.dart';
import '../core/storage/keys.dart';
import '../models/category.dart';
import '../models/transaction.dart';
import '../models/wallet.dart';
import 'seed_categories.dart';

int? _firstIntValue(List<Map<String, Object?>> rows) {
  if (rows.isEmpty) return null;
  final value = rows.first.values.first;
  return value is int ? value : (value as num?)?.toInt();
}

/// All SQL for transactions. Column names are snake_case; the JSON keys stay
/// camelCase so export stays compatible with the old app.
class TransactionDao {
  TransactionDao(this._db);

  final Database _db;

  static String _status(TransactionStatus s) => s.name;

  static Transaction _fromRow(Map<String, Object?> row) {
    final tags = row['tags'];
    return Transaction.fromJson({
      'id': row['id'],
      'walletId': row['wallet_id'],
      'type': row['type'],
      'status': row['status'],
      'amount': row['amount'],
      'currency': row['currency'],
      'name': row['name'],
      'notes': row['notes'],
      'tags': tags is String && tags.isNotEmpty ? (jsonDecode(tags) as List) : const [],
      'categoryId': row['category_id'],
      'categoryName': row['category_name'],
      'categoryIcon': row['category_icon'],
      'categoryColor': row['category_color'],
      'personId': row['person_id'],
      'originalTxId': row['original_tx_id'],
      'date': row['date'],
      'time': row['time'],
      'executedAt': row['executed_at'],
      'scheduledDate': row['scheduled_date'],
      'clearedDate': row['cleared_date'],
      'isManual': row['is_manual'],
      'createdAt': row['created_at'],
      'updatedAt': row['updated_at'],
    });
  }

  static Map<String, Object?> _toRow(Transaction tx) => {
        'id': tx.id,
        'wallet_id': tx.walletId,
        'type': tx.type.name,
        'status': _status(tx.status),
        'amount': tx.amount,
        'currency': tx.currency,
        'name': tx.name,
        'notes': tx.notes,
        'tags': jsonEncode(tx.tags),
        'category_id': tx.categoryId,
        'category_name': tx.categoryName,
        'category_icon': tx.categoryIcon,
        'category_color': tx.categoryColor,
        'person_id': tx.personId,
        'original_tx_id': tx.originalTxId,
        'date': tx.date,
        'time': tx.time,
        'executed_at': tx.executedAt,
        'scheduled_date': tx.scheduledDate,
        'cleared_date': tx.clearedDate,
        'is_manual': tx.isManual ? 1 : 0,
        'created_at': tx.createdAt,
        'updated_at': tx.updatedAt,
      };

  /// Newest first. `date` sorts lexically for ISO strings; mixed legacy formats
  /// are re-sorted in Dart on read.
  Future<List<Transaction>> listAll() async {
    final rows = await _db.query('transactions', orderBy: 'date DESC, created_at DESC');
    final list = rows.map(_fromRow).toList();
    list.sort((a, b) {
      final da = parseZenDate(a.date);
      final db = parseZenDate(b.date);
      if (da != null && db != null && da != db) return db.compareTo(da);
      return b.createdAt.compareTo(a.createdAt);
    });
    return list;
  }

  Future<void> upsert(Transaction tx) =>
      _db.insert('transactions', _toRow(tx), conflictAlgorithm: ConflictAlgorithm.replace);

  Future<void> upsertAll(List<Transaction> txs) async {
    final batch = _db.batch();
    for (final tx in txs) {
      batch.insert('transactions', _toRow(tx), conflictAlgorithm: ConflictAlgorithm.replace);
    }
    await batch.commit(noResult: true);
  }

  Future<void> delete(String id) =>
      _db.delete('transactions', where: 'id = ?', whereArgs: [id]);

  Future<int> count() async =>
      _firstIntValue(await _db.rawQuery('SELECT COUNT(*) FROM transactions')) ?? 0;
}

class CategoryDao {
  CategoryDao(this._db);

  final Database _db;

  static Category _fromRow(Map<String, Object?> row) => Category.fromJson({
        'id': row['id'],
        'name': row['name'],
        'icon': row['icon'],
        'color': row['color'],
        'type': row['type'],
        'parentId': row['parent_id'],
        'isSystem': row['is_system'] == 1,
        'isArchived': row['is_archived'] == 1,
        'sortOrder': row['sort_order'],
        'createdAt': row['created_at'],
      });

  static Map<String, Object?> _toRow(Category c) => {
        'id': c.id,
        'name': c.name,
        'icon': c.icon,
        'color': c.color,
        'type': c.type.name,
        'parent_id': c.parentId,
        'is_system': c.isSystem ? 1 : 0,
        'is_archived': c.isArchived ? 1 : 0,
        'sort_order': c.sortOrder,
        'created_at': c.createdAt,
      };

  Future<List<Category>> listAll() async {
    final rows = await _db.query('categories', orderBy: 'sort_order ASC');
    return rows.map(_fromRow).toList();
  }

  Future<void> upsert(Category category) => _db.insert(
        'categories',
        _toRow(category),
        conflictAlgorithm: ConflictAlgorithm.replace,
      );

  Future<void> upsertAll(List<Category> categories) async {
    final batch = _db.batch();
    for (final c in categories) {
      batch.insert('categories', _toRow(c), conflictAlgorithm: ConflictAlgorithm.replace);
    }
    await batch.commit(noResult: true);
  }

  Future<void> delete(String id) =>
      _db.delete('categories', where: 'id = ?', whereArgs: [id]);

  Future<int> count() async =>
      _firstIntValue(await _db.rawQuery('SELECT COUNT(*) FROM categories')) ?? 0;
}

class WalletDao {
  WalletDao(this._db);

  final Database _db;

  Future<List<Wallet>> listAll() async {
    final rows = await _db.query('wallets', orderBy: 'sort_order ASC');
    return rows
        .map((row) => Wallet.fromJson({
              'id': row['id'],
              'name': row['name'],
              'type': row['type'],
              'icon': row['icon'],
              'color': row['color'],
              'balance': row['balance'],
              'currency': row['currency'],
              'isDefault': row['is_default'] == 1,
              'sortOrder': row['sort_order'],
              'isArchived': row['is_archived'] == 1,
              'createdAt': row['created_at'],
              'archivedAt': row['archived_at'],
            }))
        .toList();
  }

  Future<void> upsert(Wallet wallet) => _db.insert(
        'wallets',
        {
          'id': wallet.id,
          'name': wallet.name,
          'type': wallet.type,
          'icon': wallet.icon,
          'color': wallet.color,
          'balance': wallet.balance,
          'currency': wallet.currency,
          'is_default': wallet.isDefault ? 1 : 0,
          'sort_order': wallet.sortOrder,
          'is_archived': wallet.isArchived ? 1 : 0,
          'created_at': wallet.createdAt,
          'archived_at': wallet.archivedAt,
        },
        conflictAlgorithm: ConflictAlgorithm.replace,
      );

  Future<Wallet> ensureDefault() async {
    final all = await listAll();
    if (all.isNotEmpty) {
      return all.firstWhere((w) => w.isDefault, orElse: () => all.first);
    }
    final wallet = Wallet(
      id: 'wallet-main',
      name: 'Main Account',
      type: 'bank',
      icon: 'business-outline',
      color: '#3B82F6',
      isDefault: true,
      createdAt: DateTime.now().toIso8601String(),
    );
    await upsert(wallet);
    return wallet;
  }
}

/// One-time import of data written by the React Native app. The old app used
/// AsyncStorage, which on Android is a SQLite file the new app cannot read, so
/// the practical path is the JSON export. Until that exists, we still check the
/// shared_preferences mirror (iOS/web/dev builds).
class LegacyImporter {
  LegacyImporter(this._db, this._prefs);

  final Database _db;
  final SharedPreferences _prefs;

  static const _flagKey = 'legacy_import_done';

  Future<void> runIfNeeded() async {
    final row = await _db.query('meta', where: 'key = ?', whereArgs: [_flagKey], limit: 1);
    if (row.isNotEmpty) return;

    final txRows = _prefs.getString(StorageKeys.transactions);
    if (txRows != null && txRows.isNotEmpty) {
      final decoded = jsonDecode(txRows);
      if (decoded is List) {
        final txs = decoded
            .whereType<Map>()
            .map((e) => Transaction.fromJson(Map<String, dynamic>.from(e)))
            .where((tx) => tx.id.isNotEmpty)
            .toList();
        if (txs.isNotEmpty) await TransactionDao(_db).upsertAll(txs);
      }
    }

    final catRows = _prefs.getString(StorageKeys.categories);
    if (catRows != null && catRows.isNotEmpty) {
      final decoded = jsonDecode(catRows);
      if (decoded is List) {
        final cats = decoded
            .whereType<Map>()
            .map((e) => Category.fromJson(Map<String, dynamic>.from(e)))
            .where((c) => c.id.isNotEmpty)
            .toList();
        if (cats.isNotEmpty) await CategoryDao(_db).upsertAll(cats);
      }
    }

    final walletRows = _prefs.getString(StorageKeys.wallets);
    if (walletRows != null && walletRows.isNotEmpty) {
      final decoded = jsonDecode(walletRows);
      if (decoded is List) {
        for (final raw in decoded.whereType<Map>()) {
          await WalletDao(_db).upsert(Wallet.fromJson(Map<String, dynamic>.from(raw)));
        }
      }
    }

    await _db.insert(
      'meta',
      {'key': _flagKey, 'value': DateTime.now().toIso8601String()},
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  /// Seeds the 34 default categories on a fresh install.
  Future<void> seedDefaultsIfEmpty() async {
    final count = await CategoryDao(_db).count();
    if (count == 0) await CategoryDao(_db).upsertAll(kSeedCategories);
    await _db.update(
      'categories',
      {'name': 'Hygiene'},
      where: 'id = ? AND name = ?',
      whereArgs: ['5', 'Monthly Hygiene'],
    );
    await _db.update(
      'transactions',
      {'category_name': 'Hygiene'},
      where: 'category_name = ?',
      whereArgs: ['Monthly Hygiene'],
    );
  }
}
