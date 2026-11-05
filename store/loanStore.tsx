import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { generateId } from '../utils/generateId';

const STORAGE_KEY = 'loans_data';

export type LoanDirection = 'given' | 'received';
export type LoanStatus = 'active' | 'overdue' | 'closed' | 'defaulted';
export type InterestType = 'none' | 'simple' | 'compound';

export interface Loan {
  id: string;
  personId: string;
  direction: LoanDirection;
  originalAmount: number;
  remainingAmount: number;
  interestRate: number; // Annual percentage, 0 = none
  interestType: InterestType;
  dueDate?: string;
  description?: string;
  status: LoanStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface LoanContextType {
  loans: Loan[];
  activeLoans: Loan[];    // active + overdue
  givenLoans: Loan[];     // money I lent out
  receivedLoans: Loan[];  // money I borrowed
  givenOutstanding: number;
  receivedOutstanding: number;
  addLoan: (input: Omit<Loan, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => string;
  updateLoan: (loan: Loan) => void;
  recordRepayment: (loanId: string, amount: number) => void;
  closeLoan: (loanId: string) => void;
  markOverdue: (loanId: string) => void;
  deleteLoan: (id: string) => void;
  isLoaded: boolean;
}

const LoanContext = createContext<LoanContextType | undefined>(undefined);

export function LoanProvider({ children }: { children: React.ReactNode }) {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Derived state
  const activeLoans = loans.filter(l => l.status === 'active' || l.status === 'overdue');
  const givenLoans = loans.filter(l => l.direction === 'given');
  const receivedLoans = loans.filter(l => l.direction === 'received');
  const givenOutstanding = givenLoans
    .filter(l => l.status !== 'closed')
    .reduce((sum, l) => sum + l.remainingAmount, 0);
  const receivedOutstanding = receivedLoans
    .filter(l => l.status !== 'closed')
    .reduce((sum, l) => sum + l.remainingAmount, 0);

  // Load
  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setLoans(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to load loans:', e);
      } finally {
        setIsLoaded(true);
      }
    };
    load();
  }, []);

  // Save
  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(loans)).catch(e =>
        console.error('Failed to save loans:', e)
      );
    }
  }, [loans, isLoaded]);

  const addLoan = (input: Omit<Loan, 'id' | 'createdAt' | 'updatedAt' | 'status'>): string => {
    const now = new Date().toISOString();
    const loan: Loan = {
      ...input,
      id: generateId('loan'),
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
    setLoans(prev => [loan, ...prev]);
    return loan.id;
  };

  const updateLoan = (updated: Loan) => {
    setLoans(prev =>
      prev.map(l =>
        l.id === updated.id
          ? { ...updated, updatedAt: new Date().toISOString() }
          : l
      )
    );
  };

  const recordRepayment = (loanId: string, amount: number) => {
    setLoans(prev =>
      prev.map(l => {
        if (l.id !== loanId) return l;

        const newRemaining = Math.max(0, l.remainingAmount - amount);
        return {
          ...l,
          remainingAmount: newRemaining,
          status: newRemaining <= 0 ? 'closed' : l.status,
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const closeLoan = (loanId: string) => {
    setLoans(prev =>
      prev.map(l =>
        l.id === loanId
          ? { ...l, status: 'closed', remainingAmount: 0, updatedAt: new Date().toISOString() }
          : l
      )
    );
  };

  const markOverdue = (loanId: string) => {
    setLoans(prev =>
      prev.map(l =>
        l.id === loanId && l.status === 'active'
          ? { ...l, status: 'overdue', updatedAt: new Date().toISOString() }
          : l
      )
    );
  };

  const deleteLoan = (id: string) => {
    setLoans(prev => prev.filter(l => l.id !== id));
  };

  return (
    <LoanContext.Provider
      value={{
        loans,
        activeLoans,
        givenLoans,
        receivedLoans,
        givenOutstanding,
        receivedOutstanding,
        addLoan,
        updateLoan,
        recordRepayment,
        closeLoan,
        markOverdue,
        deleteLoan,
        isLoaded,
      }}
    >
      {children}
    </LoanContext.Provider>
  );
}

export function useLoans() {
  const context = useContext(LoanContext);
  if (!context) throw new Error('useLoans must be used within a LoanProvider');
  return context;
}
