import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateId } from '../utils/generateId';

const SCHEMA_VERSION_KEY = 'schema_version';
const CURRENT_SCHEMA = 2;

// Backup keys — used for rollback safety
const BACKUP_PREFIX = '_backup_v';

/**
 * Run all pending migrations to bring the store up to CURRENT_SCHEMA.
 * Safe to call on every app start — no-ops if already at current version.
 */
export async function migrateIfNeeded(): Promise<void> {
  await cleanupRemovedFeatures();

  const versionStr = await AsyncStorage.getItem(SCHEMA_VERSION_KEY);
  const version = versionStr ? parseInt(versionStr, 10) : 0;

  if (version >= CURRENT_SCHEMA) return; // Already up to date

  // Sequential migrations
  if (version < 1) {
    await migrateToV1(); // Fresh install — no migration needed
  } else if (version < 2) {
    // Only run V1→V2 if there was actually data (version >= 1)
    await migrateV1toV2(); // Single wallet → multi-wallet
  }
  // Future: if (version < 3) { await migrateV2toV3() }

  await AsyncStorage.setItem(SCHEMA_VERSION_KEY, CURRENT_SCHEMA.toString());
}

// ─── Migration: v0 → v1 (fresh install) ─────────────────────────────────

async function migrateToV1(): Promise<void> {
  // Fresh install — no migration needed, just mark as current
  // The providers will initialize defaults on their own
}

// ─── One-time cleanup for removed features (budgets, savings goals) ─────

async function cleanupRemovedFeatures(): Promise<void> {
  try {
    // Budgets feature removed — drop its persisted data
    await AsyncStorage.removeItem('budgets_data');
    await AsyncStorage.removeItem('savings_data');

    // Strip any leftover budgetId from stored transactions
    const raw = await AsyncStorage.getItem('transactions_data');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.some((tx: any) => tx && 'budgetId' in tx)) {
        const stripped = parsed.map((tx: any) => {
          if (!tx || !('budgetId' in tx)) return tx;
          const copy = { ...tx };
          delete copy.budgetId;
          return copy;
        });
        await AsyncStorage.setItem('transactions_data', JSON.stringify(stripped));
      }
    }
  } catch (error) {
    console.warn('[Migration] cleanup of removed features failed:', error);
  }
}

// ─── Migration: v1 → v2 (single wallet → multi-wallet + status + type) ──

async function migrateV1toV2(): Promise<void> {
  try {
    // 1. Backup old data
    const oldTransactions = await AsyncStorage.getItem('transactions_data');
    const oldCategories = await AsyncStorage.getItem('categories_data');
    const oldReminders = await AsyncStorage.getItem('reminders_data_v2');
    const oldBalance = await AsyncStorage.getItem('balance_data');

    await AsyncStorage.setItem(BACKUP_PREFIX + '1_transactions', oldTransactions || '[]');
    await AsyncStorage.setItem(BACKUP_PREFIX + '1_categories', oldCategories || '[]');
    await AsyncStorage.setItem(BACKUP_PREFIX + '1_reminders', oldReminders || '[]');
    if (oldBalance) {
      await AsyncStorage.setItem(BACKUP_PREFIX + '1_balance', oldBalance);
    }

    // 2. Create default wallet
    const currentBalance = oldBalance ? parseFloat(oldBalance) : 0;
    const defaultWallet: WalletData = {
      id: generateId('wallet'),
      name: 'Main Account',
      type: 'cash',
      icon: 'wallet-outline',
      color: '#6366F1',
      balance: isNaN(currentBalance) ? 0 : currentBalance,
      currency: 'INR',
      isDefault: true,
      sortOrder: 0,
      isArchived: false,
      createdAt: new Date().toISOString(),
    };

    await AsyncStorage.setItem(
      'wallets_data',
      JSON.stringify([defaultWallet])
    );

    // 3. Migrate transactions: add walletId, status, type, currency, updatedAt
    if (oldTransactions) {
      const parsed = JSON.parse(oldTransactions);
      const migrated = parsed.map((tx: any) => ({
        id: tx.id || generateId('tx'),
        walletId: defaultWallet.id,
        type: tx.type || 'expense',
        status: 'completed' as const,
        amount: Number(tx.amount) || 0,
        currency: 'INR',
        name: tx.name || '',
        notes: tx.notes || '',
        tags: [],
        categoryId: '',
        categoryName: tx.categoryName || 'Uncategorized',
        categoryIcon: tx.categoryIcon || 'help-circle-outline',
        categoryColor: tx.categoryColor || '#9CA3AF',
        personId: undefined,
        originalTxId: undefined,
        toWalletId: undefined,
        transferFee: 0,
        date: tx.date || '',
        time: tx.time || '12:00 AM',
        executedAt: undefined,
        scheduledDate: undefined,
        clearedDate: undefined,
        isManual: true,
        createdAt: tx.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
      await AsyncStorage.setItem('transactions_data', JSON.stringify(migrated));
    }

    // 4. Migrate categories: add parentId, isSystem, isArchived, sortOrder
    if (oldCategories) {
      const parsed = JSON.parse(oldCategories);
      const migrated = parsed.map((c: any, idx: number) => ({
        id: c.id || generateId('cat'),
        name: c.name || '',
        icon: c.icon || 'help-circle-outline',
        color: c.color || '#9CA3AF',
        parentId: null,
        type: c.type || 'expense',
        isSystem: true,
        isArchived: false,
        sortOrder: idx,
        createdAt: c.createdAt || new Date().toISOString(),
      }));
      await AsyncStorage.setItem('categories_data', JSON.stringify(migrated));
    }

    // 5. Clean up old balance key
    await AsyncStorage.removeItem('balance_data');
    await AsyncStorage.removeItem('transactions_chart'); // Replaced by chart cache

    console.log('[Migration] v1 → v2 completed successfully');
  } catch (error) {
    console.error('[Migration] v1 → v2 FAILED:', error);
    throw error; // App will show error and retry on next launch
  }
}

// ─── Types used in migration ────────────────────────────────────────────

interface WalletData {
  id: string;
  name: string;
  type: string;
  icon: string;
  color: string;
  balance: number;
  currency: string;
  isDefault: boolean;
  sortOrder: number;
  isArchived: boolean;
  createdAt: string;
}
