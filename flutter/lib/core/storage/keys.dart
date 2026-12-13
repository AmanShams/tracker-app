/// Storage keys from the old app. They must not change: old data and exported
/// JSON must import without a mapping step.
class StorageKeys {
  const StorageKeys._();

  static const transactions = 'transactions_data';
  static const chartCache = 'chart_cache_data';
  static const categories = 'categories_data';
  static const wallets = 'wallets_data';
  static const loans = 'loans_data';
  static const persons = 'persons_data';
  static const recurringTemplates = 'recurring_templates_data';
  static const reservations = 'reservations_data';
  static const reminders = 'reminders_data_v2';

  static const schemaVersion = 'schema_version';
  static const backupPrefix = 'backup_1_';

  /// Old zustand key for the theme. Kept for a one-time import.
  static const themeLegacy = 'theme-storage-vfinal-5';
}
