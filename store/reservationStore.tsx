import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { generateId } from '../utils/generateId';

const STORAGE_KEY = 'reservations_data';

export interface Reservation {
  id: string;
  name: string;
  amount: number;
  walletId: string;
  categoryId?: string;
  icon: string;
  color: string;
  isRecurring: boolean;
  frequency?: 'weekly' | 'monthly' | 'yearly';
  dayOfMonth?: number;
  dayOfWeek?: number;
  expiresAt?: string;
  isActive: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface ReservationContextType {
  reservations: Reservation[];
  activeReservations: Reservation[];
  totalReserved: number;
  addReservation: (input: Omit<Reservation, 'id' | 'createdAt' | 'updatedAt' | 'isActive'>) => string;
  updateReservation: (reservation: Reservation) => void;
  toggleActive: (id: string) => void;
  deleteReservation: (id: string) => void;
  isLoaded: boolean;
}

const ReservationContext = createContext<ReservationContextType | undefined>(undefined);

export function ReservationProvider({ children }: { children: React.ReactNode }) {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const activeReservations = reservations.filter(r => r.isActive);
  const totalReserved = activeReservations.reduce((sum, r) => sum + r.amount, 0);

  // Load
  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setReservations(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to load reservations:', e);
      } finally {
        setIsLoaded(true);
      }
    };
    load();
  }, []);

  // Save
  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(reservations)).catch(e =>
        console.error('Failed to save reservations:', e)
      );
    }
  }, [reservations, isLoaded]);

  const addReservation = (
    input: Omit<Reservation, 'id' | 'createdAt' | 'updatedAt' | 'isActive'>
  ): string => {
    const now = new Date().toISOString();
    const reservation: Reservation = {
      ...input,
      id: generateId('resv'),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    setReservations(prev => [...prev, reservation]);
    return reservation.id;
  };

  const updateReservation = (updated: Reservation) => {
    setReservations(prev =>
      prev.map(r =>
        r.id === updated.id
          ? { ...updated, updatedAt: new Date().toISOString() }
          : r
      )
    );
  };

  const toggleActive = (id: string) => {
    setReservations(prev =>
      prev.map(r =>
        r.id === id ? { ...r, isActive: !r.isActive, updatedAt: new Date().toISOString() } : r
      )
    );
  };

  const deleteReservation = (id: string) => {
    setReservations(prev => prev.filter(r => r.id !== id));
  };

  return (
    <ReservationContext.Provider
      value={{
        reservations,
        activeReservations,
        totalReserved,
        addReservation,
        updateReservation,
        toggleActive,
        deleteReservation,
        isLoaded,
      }}
    >
      {children}
    </ReservationContext.Provider>
  );
}

export function useReservations() {
  const context = useContext(ReservationContext);
  if (!context) throw new Error('useReservations must be used within a ReservationProvider');
  return context;
}
