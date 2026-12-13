import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

/// Local SQLite database. Fully offline, one file, WAL enabled.
///
/// Why SQLite here: the dataset is small (thousands of rows) but the home
/// screen filters and sorts on every change. Indexed queries and a single
/// write path are faster and safer than rewriting one big JSON blob.
class AppDatabase {
  const AppDatabase._();

  static const _fileName = 'tracker.db';
  static const _version = 1;

  static Database? _db;

  static Future<Database> open() async {
    if (_db != null) return _db!;
    final dir = await getDatabasesPath();
    final path = p.join(dir, _fileName);
    _db = await openDatabase(
      path,
      version: _version,
      onConfigure: (db) => db.execute('PRAGMA foreign_keys = ON'),
      onCreate: (db, version) async {
        await db.execute('PRAGMA journal_mode = WAL');
        await _createV1(db);
      },
      onUpgrade: (db, oldVersion, newVersion) async {
        // v1 is the first schema. Future upgrades go here, one block per step.
      },
    );
    return _db!;
  }

  static Future<void> _createV1(Database db) async {
    await db.execute('''
      CREATE TABLE transactions (
        id             TEXT PRIMARY KEY,
        wallet_id      TEXT NOT NULL DEFAULT '',
        type           TEXT NOT NULL,
        status         TEXT NOT NULL,
        amount         REAL NOT NULL,
        currency       TEXT NOT NULL DEFAULT 'INR',
        name           TEXT NOT NULL,
        notes          TEXT NOT NULL DEFAULT '',
        tags           TEXT NOT NULL DEFAULT '[]',
        category_id    TEXT NOT NULL DEFAULT '',
        category_name  TEXT NOT NULL DEFAULT '',
        category_icon  TEXT NOT NULL DEFAULT 'tag-outline',
        category_color TEXT NOT NULL DEFAULT '#9CA3AF',
        person_id      TEXT,
        original_tx_id TEXT,
        date           TEXT NOT NULL,
        time           TEXT NOT NULL,
        executed_at    TEXT,
        scheduled_date TEXT,
        cleared_date   TEXT,
        is_manual      INTEGER NOT NULL DEFAULT 1,
        created_at     TEXT NOT NULL,
        updated_at     TEXT NOT NULL
      )
    ''');
    await db.execute('CREATE INDEX idx_tx_date ON transactions(date DESC)');
    await db.execute('CREATE INDEX idx_tx_status ON transactions(status)');
    await db.execute('CREATE INDEX idx_tx_category ON transactions(category_id)');
    await db.execute('CREATE INDEX idx_tx_wallet ON transactions(wallet_id)');

    await db.execute('''
      CREATE TABLE categories (
        id          TEXT PRIMARY KEY,
        name        TEXT NOT NULL,
        icon        TEXT NOT NULL,
        color       TEXT NOT NULL,
        type        TEXT NOT NULL,
        parent_id   TEXT,
        is_system   INTEGER NOT NULL DEFAULT 0,
        is_archived INTEGER NOT NULL DEFAULT 0,
        sort_order  INTEGER NOT NULL DEFAULT 0,
        created_at  TEXT NOT NULL
      )
    ''');
    await db.execute('CREATE INDEX idx_cat_type ON categories(type, sort_order)');

    await db.execute('''
      CREATE TABLE wallets (
        id          TEXT PRIMARY KEY,
        name        TEXT NOT NULL,
        type        TEXT NOT NULL,
        icon        TEXT NOT NULL,
        color       TEXT NOT NULL,
        balance     REAL NOT NULL DEFAULT 0,
        currency    TEXT NOT NULL DEFAULT 'INR',
        is_default  INTEGER NOT NULL DEFAULT 0,
        sort_order  INTEGER NOT NULL DEFAULT 0,
        is_archived INTEGER NOT NULL DEFAULT 0,
        created_at  TEXT NOT NULL,
        archived_at TEXT
      )
    ''');

    await db.execute('''
      CREATE TABLE meta (
        key   TEXT PRIMARY KEY,
        value TEXT NOT NULL
      )
    ''');
  }

  static Future<void> close() async {
    await _db?.close();
    _db = null;
  }
}
