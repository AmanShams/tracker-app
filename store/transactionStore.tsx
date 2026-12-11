import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { brandIconForName } from '../utils/brandIcons';
import { generateId } from '../utils/generateId';

const STORAGE_KEY = 'transactions_data';
const CHART_CACHE_KEY = 'chart_cache_data';

// ─── Enums ───────────────────────────────────────────────────────────────

export type TransactionType = 'income' | 'expense';

export type TransactionStatus =
  | 'completed'   // Settled, balance applied
  | 'pending'     // Authorized but not cleared
  | 'scheduled'   // Future-dated, not yet active
  | 'cancelled';  // Voided, no balance impact

// ─── Interfaces ──────────────────────────────────────────────────────────

export interface Transaction {
  id: string;

  // Wallet
  walletId: string;

  // Type & Status
  type: TransactionType;
  status: TransactionStatus;

  // Financial
  amount: number; // Always positive in domain
  currency: string;

  // Description
  name: string;
  notes: string;
  tags: string[];

  // Category (denormalized snapshots — survives category deletion)
  categoryId: string;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;

  // Links
  personId?: string;
  originalTxId?: string; // For refunds / partial payments (future)

  // Temporal
  date: string;
  time: string;
  executedAt?: string; // When pending → completed
  scheduledDate?: string; // For scheduled transactions
  clearedDate?: string; // For pending — estimated settlement

  // Metadata
  isManual: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Lightweight subset for charts — keeps rendering fast */
export interface ChartTransaction {
  id: string;
  name: string;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  date: string;
  categoryName: string;
  categoryColor: string;
}

// ─── Context Type ────────────────────────────────────────────────────────

interface TransactionContextType {
  transactions: Transaction[];
  chartTransactions: ChartTransaction[];
  walletBalances: Record<string, number>; // walletId → balance
  totalBalance: number;
  pendingExpenses: number;
  pendingIncome: number;
  upcomingAmount: number;
  
  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'isManual'>) => string;
  updateTransaction: (tx: Transaction) => void;
  deleteTransaction: (id: string) => void;
  importTransactions: (newTxs: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'isManual'>[]) => void;
  
  // Status transitions
  markAsCompleted: (id: string) => void;
  markAsCancelled: (id: string) => void;
  executeScheduled: (id: string) => void; // scheduled → completed
  
  // Queries
  getTransactionsByWallet: (walletId: string) => Transaction[];
  getTransactionsByStatus: (status: TransactionStatus) => Transaction[];
  recalculateAllBalances: () => void;
  
  refreshTransactions: () => Promise<void>;
  isLoaded: boolean;
  isFullLoaded: boolean;
}

const TransactionContext = createContext<TransactionContextType | undefined>(undefined);

// ─── Helpers ─────────────────────────────────────────────────────────────

function toChartTx(tx: Transaction): ChartTransaction {
  return {
    id: tx.id,
    name: tx.name,
    amount: tx.amount,
    type: tx.type,
    status: tx.status,
    date: tx.date,
    categoryName: tx.categoryName,
    categoryColor: tx.categoryColor,
  };
}

function toChartTxs(txs: Transaction[]): ChartTransaction[] {
  return txs.map(toChartTx);
}

/**
 * Calculate wallet balances from a set of transactions.
 * Only completed transactions count toward balance.
 */
function calculateWalletBalances(txs: Transaction[]): Record<string, number> {
  const balances: Record<string, number> = {};

  for (const tx of txs) {
    // Transactions with no status (old data before migration) are treated as completed
    if (tx.status && tx.status !== 'completed') continue;

    if (tx.type === 'income') {
      balances[tx.walletId] = (balances[tx.walletId] || 0) + tx.amount;
    } else if (tx.type === 'expense') {
      balances[tx.walletId] = (balances[tx.walletId] || 0) - tx.amount;
    }
  }

  return balances;
}

function calculateTotalBalance(walletBalances: Record<string, number>): number {
  return Object.values(walletBalances).reduce((sum, b) => sum + b, 0);
}

function calculatePendingExpenses(txs: Transaction[]): number {
  return txs
    .filter(tx => tx.status === 'pending' && tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

function calculatePendingIncome(txs: Transaction[]): number {
  return txs
    .filter(tx => tx.status === 'pending' && tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

function calculateUpcomingAmount(txs: Transaction[]): number {
  return txs
    .filter(tx => tx.status === 'scheduled' && tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
}

// ─── Provider ────────────────────────────────────────────────────────────

export function TransactionProvider({ children }: { children: React.ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [chartTransactions, setChartTransactions] = useState<ChartTransaction[]>([]);
  const [walletBalances, setWalletBalances] = useState<Record<string, number>>({});
  const [totalBalance, setTotalBalance] = useState(0);
  const [pendingExpenses, setPendingExpenses] = useState(0);
  const [pendingIncome, setPendingIncome] = useState(0);
  const [upcomingAmount, setUpcomingAmount] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFullLoaded, setIsFullLoaded] = useState(false);

  // ── Derived state calculations ──

  const recalculateAllBalances = useCallback(() => {
    const balances = calculateWalletBalances(transactions);
    setWalletBalances(balances);
    setTotalBalance(calculateTotalBalance(balances));
    setPendingExpenses(calculatePendingExpenses(transactions));
    setPendingIncome(calculatePendingIncome(transactions));
    setUpcomingAmount(calculateUpcomingAmount(transactions));
  }, [transactions]);

  // Recalculate whenever transactions change
  useEffect(() => {
    if (isLoaded) {
      recalculateAllBalances();
    }
  }, [transactions, isLoaded, recalculateAllBalances]);

  // ── Persistence ──

  const persistAll = useCallback(async (txs: Transaction[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(txs));
      await AsyncStorage.setItem(CHART_CACHE_KEY, JSON.stringify(toChartTxs(txs)));
    } catch (e) {
      console.error('Failed to persist transactions', e);
    }
  }, []);

  // Save whenever transactions change (after initial load)
  useEffect(() => {
    if (isFullLoaded) {
      persistAll(transactions);
    }
  }, [transactions, isFullLoaded, persistAll]);

  // ── Load from storage ──

  const refreshTransactions = useCallback(async () => {
    try {
      // Load chart cache first for instant UI
      const storedChart = await AsyncStorage.getItem(CHART_CACHE_KEY);
      if (storedChart) {
        const parsed: ChartTransaction[] = JSON.parse(storedChart).map((tx: any) => ({
          ...tx,
          amount: Number(tx.amount) || 0,
          date: String(tx.date || ''),
        }));
        setChartTransactions(parsed);
      }

      // Load full data first
      const storedFull = await AsyncStorage.getItem(STORAGE_KEY);
      if (storedFull) {
        const raw = JSON.parse(storedFull);
        const parsed: Transaction[] = raw.map((tx: any) => ({
          ...tx,
          amount: Number(tx.amount) || 0,
          date: String(tx.date || ''),
          tags: Array.isArray(tx.tags) ? tx.tags : [],
          notes: tx.notes || '',
          categoryIcon: brandIconForName(tx.categoryName) || tx.categoryIcon,
        }));

        setTransactions(prev => (prev.length === 0 ? parsed : prev));
      }

      // Signal UI is ready AFTER data is loaded
      setIsLoaded(true);
      setIsFullLoaded(true);
    } catch (e) {
      console.error('Failed to load transactions', e);
      if (!isLoaded) setIsLoaded(true);
      if (!isFullLoaded) setIsFullLoaded(true);
    }
  }, []);

  // Load on mount
  useEffect(() => {
    refreshTransactions();
  }, []);

  // ── CRUD Operations ──

  const addTransaction = useCallback((input: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'isManual'>): string => {
    const now = new Date().toISOString();
    const tx: Transaction = {
      ...input,
      id: generateId('tx'),
      isManual: true,
      createdAt: now,
      updatedAt: now,
    };

    setTransactions(prev => [tx, ...prev]);
    setChartTransactions(prev => [toChartTx(tx), ...prev]);
    return tx.id;
  }, []);

  const updateTransaction = useCallback((updatedTx: Transaction) => {
    setTransactions(prev =>
      prev.map(t =>
        t.id === updatedTx.id
          ? { ...updatedTx, updatedAt: new Date().toISOString() }
          : t
      )
    );
    setChartTransactions(prev =>
      prev.map(t => (t.id === updatedTx.id ? toChartTx(updatedTx) : t))
    );
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
    setChartTransactions(prev => prev.filter(t => t.id !== id));
  }, []);

  const importTransactions = useCallback((newTxs: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt' | 'isManual'>[]) => {
    const now = new Date().toISOString();
    const txs: Transaction[] = newTxs.map(input => ({
      ...input,
      id: generateId('tx'),
      isManual: true,
      createdAt: now,
      updatedAt: now,
    }));

    setTransactions(prev => [...txs, ...prev]);
    setChartTransactions(prev => [...txs.map(toChartTx), ...prev]);
  }, []);

  // ── Status Transitions ──

  const markAsCompleted = useCallback((id: string) => {
    setTransactions(prev =>
      prev.map(tx =>
        tx.id === id && tx.status === 'pending'
          ? { ...tx, status: 'completed', executedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
          : tx
      )
    );
  }, []);

  const markAsCancelled = useCallback((id: string) => {
    setTransactions(prev =>
      prev.map(tx =>
        tx.id === id && (tx.status === 'pending' || tx.status === 'scheduled')
          ? { ...tx, status: 'cancelled', updatedAt: new Date().toISOString() }
          : tx
      )
    );
  }, []);

  const executeScheduled = useCallback((id: string) => {
    setTransactions(prev =>
      prev.map(tx =>
        tx.id === id && tx.status === 'scheduled'
          ? { ...tx, status: 'completed', date: tx.scheduledDate || tx.date, executedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
          : tx
      )
    );
  }, []);

  // ── Queries ──

  const getTransactionsByWallet = useCallback(
    (walletId: string) => transactions.filter(tx => tx.walletId === walletId),
    [transactions]
  );

  const getTransactionsByStatus = useCallback(
    (status: TransactionStatus) => transactions.filter(tx => tx.status === status),
    [transactions]
  );

  const value = useMemo<TransactionContextType>(
    () => ({
      transactions,
      chartTransactions,
      walletBalances,
      totalBalance,
      pendingExpenses,
      pendingIncome,
      upcomingAmount,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      importTransactions,
      markAsCompleted,
      markAsCancelled,
      executeScheduled,
      getTransactionsByWallet,
      getTransactionsByStatus,
      recalculateAllBalances,
      refreshTransactions,
      isLoaded,
      isFullLoaded,
    }),
    [
      transactions,
      chartTransactions,
      walletBalances,
      totalBalance,
      pendingExpenses,
      pendingIncome,
      upcomingAmount,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      importTransactions,
      markAsCompleted,
      markAsCancelled,
      executeScheduled,
      getTransactionsByWallet,
      getTransactionsByStatus,
      recalculateAllBalances,
      refreshTransactions,
      isLoaded,
      isFullLoaded,
    ]
  );

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions() {
  const context = useContext(TransactionContext);
  if (!context) {
    throw new Error('useTransactions must be used within a TransactionProvider');
  }
  return context;
}
