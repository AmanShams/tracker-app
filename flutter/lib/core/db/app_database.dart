import 'package:path/path.dart' as p;
import 'package:sqflite_common/sqlite_api.dart';

import 'db_factory.dart';

/// Local SQLite database. Fully offline, one file.
/// WAL mode is not set here to avoid platform-specific issues.
class AppDatabase {
  const AppDatabase._();

  static const _fileName = 'tracker.db';
  static const _version = 1;

  static Database? _db;

  static Future<Database> open() async {
    if (_db != null) return _db!;
    final factory = dbFactory;
    final dir = await factory.getDatabasesPath();
    final path = p.join(dir, _fileName);
    _db = await factory.openDatabase(
      path,
      options: OpenDatabaseOptions(
        version: _version,
        onConfigure: (db) => db.execute('PRAGMA foreign_keys = ON'),
        onCreate: (db, version) async {
          await _createV1(db);
        },
        onUpgrade: (db, oldVersion, newVersion) async {
          // v1 is the first schema. Future upgrades go here, one block per step.
        },
      ),
    );
    return _db!;
  }

  static Future<void> _createV1(Database db) async {
    await db.execute('''\n      CREATE TABLE transactions (\n        id             TEXT PRIMARY KEY,\n        wallet_id      TEXT NOT NULL DEFAULT '',\n        type           TEXT NOT NULL,\n        status         TEXT NOT NULL,\n        amount         REAL NOT NULL,\n        currency       TEXT NOT NULL DEFAULT 'INR',\n        name           TEXT NOT NULL,\n        notes          TEXT NOT NULL DEFAULT '',\n        tags           TEXT NOT NULL DEFAULT '[]',\n        category_id    TEXT NOT NULL DEFAULT '',\n        category_name  TEXT NOT NULL DEFAULT '',\n        category_icon  TEXT NOT NULL DEFAULT 'tag-outline',\n        category_color TEXT NOT NULL DEFAULT '#9CA3AF',\n        person_id      TEXT,\n        original_tx_id TEXT,\n        date           TEXT NOT NULL,\n        time           TEXT NOT NULL,\n        executed_at    TEXT,\n        scheduled_date TEXT,\n        cleared_date   TEXT,\n        is_manual      INTEGER NOT NULL DEFAULT 1,\n        created_at     TEXT NOT NULL,\n        updated_at     TEXT NOT NULL\n      )\n    ''');
    await db.execute('CREATE INDEX idx_tx_date ON transactions(date DESC)');
    await db.execute('CREATE INDEX idx_tx_status ON transactions(status)');
    await db.execute('CREATE INDEX idx_tx_category ON transactions(category_id)');
    await db.execute('CREATE INDEX idx_tx_wallet ON transactions(wallet_id)');

    await db.execute('''\n      CREATE TABLE categories (\n        id          TEXT PRIMARY KEY,\n        name        TEXT NOT NULL,\n        icon        TEXT NOT NULL,\n        color       TEXT NOT NULL,\n        type        TEXT NOT NULL,\n        parent_id   TEXT,\n        is_system   INTEGER NOT NULL DEFAULT 0,\n        is_archived INTEGER NOT NULL DEFAULT 0,\n        sort_order  INTEGER NOT NULL DEFAULT 0,\n        created_at  TEXT NOT NULL\n      )\n    ''');
    await db.execute('CREATE INDEX idx_cat_type ON categories(type, sort_order)');

    await db.execute('''\n      CREATE TABLE wallets (\n        id          TEXT PRIMARY KEY,\n        name        TEXT NOT NULL,\n        type        TEXT NOT NULL,\n        icon        TEXT NOT NULL,\n        color       TEXT NOT NULL,\n        balance     REAL NOT NULL DEFAULT 0,\n        currency    TEXT NOT NULL DEFAULT 'INR',\n        is_default  INTEGER NOT NULL DEFAULT 0,\n        sort_order  INTEGER NOT NULL DEFAULT 0,\n        is_archived INTEGER NOT NULL DEFAULT 0,\n        created_at  TEXT NOT NULL,\n        archived_at TEXT\n      )\n    ''');

    await db.execute('''\n      CREATE TABLE meta (\n        key   TEXT PRIMARY KEY,\n        value TEXT NOT NULL\n      )\n    ''');
  }

  static Future<void> close() async {
    await _db?.close();
    _db = null;
  }
}
