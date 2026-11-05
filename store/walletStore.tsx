import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { generateId } from '../utils/generateId';

const STORAGE_KEY = 'wallets_data';

export type WalletType = 'cash' | 'bank' | 'digital' | 'savings';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  icon: string;
  color: string;
  balance: number; // Denormalized — recalculated from transactions on load
  currency: string;
  isDefault: boolean;
  sortOrder: number;
  isArchived: boolean;
  createdAt: string;
  archivedAt?: string;
}

interface WalletContextType {
  wallets: Wallet[];
  defaultWallet: Wallet | null;
  activeWallets: Wallet[]; // Non-archived
  addWallet: (wallet: Omit<Wallet, 'id' | 'balance' | 'createdAt' | 'isDefault' | 'sortOrder' | 'isArchived'>) => void;
  updateWallet: (wallet: Wallet) => void;
  archiveWallet: (id: string) => void;
  setWalletBalance: (id: string, balance: number) => void;
  recalculateBalances: (walletBalances: Record<string, number>) => void;
  isLoaded: boolean;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

const WALLET_ICONS: Record<WalletType, string> = {
  cash: 'cash-outline',
  bank: 'business-outline',
  digital: 'phone-portrait-outline',
  savings: 'piggy-bank-outline',
};

const WALLET_COLORS: Record<WalletType, string> = {
  cash: '#16A34A',
  bank: '#3B82F6',
  digital: '#F59E0B',
  savings: '#8B5CF6',
};

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const defaultWallet = wallets.find(w => w.isDefault) || wallets[0] || null;
  const activeWallets = wallets.filter(w => !w.isArchived);

  // Load from AsyncStorage
  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed: Wallet[] = JSON.parse(stored);
          setWallets(parsed.map(w => ({
            ...w,
            balance: Number(w.balance) || 0,
          })));
        } else {
          // First launch — create a default wallet
          setWallets([createDefaultWallet()]);
        }
      } catch (e) {
        console.error('Failed to load wallets:', e);
        setWallets([createDefaultWallet()]);
      } finally {
        setIsLoaded(true);
      }
    };
    load();
  }, []);

  // Save to AsyncStorage
  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(wallets)).catch(e =>
        console.error('Failed to save wallets:', e)
      );
    }
  }, [wallets, isLoaded]);

  const addWallet = (input: Omit<Wallet, 'id' | 'balance' | 'createdAt' | 'isDefault' | 'sortOrder' | 'isArchived'>) => {
    const wallet: Wallet = {
      ...input,
      id: generateId('wallet'),
      balance: 0,
      isDefault: wallets.length === 0,
      sortOrder: wallets.length,
      isArchived: false,
      createdAt: new Date().toISOString(),
    };
    setWallets(prev => [...prev, wallet]);
  };

  const updateWallet = (updated: Wallet) => {
    setWallets(prev => prev.map(w => w.id === updated.id ? updated : w));
  };

  const archiveWallet = (id: string) => {
    // Prevent archiving the last active wallet
    setWallets(prev => {
      const active = prev.filter(w => !w.isArchived);
      if (active.length <= 1 && prev.find(w => w.id === id && !w.isArchived)) {
        console.warn('Cannot archive the last active wallet');
        return prev;
      }
      return prev.map(w =>
        w.id === id
          ? { ...w, isArchived: true, archivedAt: new Date().toISOString() }
          : w
      );
    });
  };

  const setWalletBalance = (id: string, balance: number) => {
    setWallets(prev =>
      prev.map(w => w.id === id ? { ...w, balance } : w)
    );
  };

  const recalculateBalances = (walletBalances: Record<string, number>) => {
    setWallets(prev =>
      prev.map(w => ({
        ...w,
        balance: walletBalances[w.id] ?? w.balance,
      }))
    );
  };

  return (
    <WalletContext.Provider
      value={{
        wallets,
        defaultWallet,
        activeWallets,
        addWallet,
        updateWallet,
        archiveWallet,
        setWalletBalance,
        recalculateBalances,
        isLoaded,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallets() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallets must be used within a WalletProvider');
  }
  return context;
}

function createDefaultWallet(): Wallet {
  return {
    id: generateId('wallet'),
    name: 'Main Account',
    type: 'cash',
    icon: WALLET_ICONS.cash,
    color: WALLET_COLORS.cash,
    balance: 0,
    currency: 'INR',
    isDefault: true,
    sortOrder: 0,
    isArchived: false,
    createdAt: new Date().toISOString(),
  };
}
