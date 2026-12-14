import 'package:sqflite_common_ffi_web/sqflite_ffi_web.dart';
import 'package:sqflite_common/sqlite_api.dart';

/// Web: SQLite via sql.js/wasm. The wasm and worker files are placed in web/
/// by `dart run sqflite_common_ffi_web:setup`.
DatabaseFactory get dbFactory => databaseFactoryFfiWeb;
