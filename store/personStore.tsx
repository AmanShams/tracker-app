import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { generateId } from '../utils/generateId';

const STORAGE_KEY = 'persons_data';

export interface Person {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface PersonContextType {
  persons: Person[];
  addPerson: (input: Omit<Person, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updatePerson: (person: Person) => void;
  deletePerson: (id: string) => void;
  isLoaded: boolean;
}

const PersonContext = createContext<PersonContextType | undefined>(undefined);

export function PersonProvider({ children }: { children: React.ReactNode }) {
  const [persons, setPersons] = useState<Person[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setPersons(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to load persons:', e);
      } finally {
        setIsLoaded(true);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(persons)).catch(e =>
        console.error('Failed to save persons:', e)
      );
    }
  }, [persons, isLoaded]);

  const addPerson = (input: Omit<Person, 'id' | 'createdAt' | 'updatedAt'>): string => {
    const now = new Date().toISOString();
    const person: Person = {
      ...input,
      id: generateId('person'),
      createdAt: now,
      updatedAt: now,
    };
    setPersons(prev => [...prev, person]);
    return person.id;
  };

  const updatePerson = (updated: Person) => {
    setPersons(prev =>
      prev.map(p =>
        p.id === updated.id
          ? { ...updated, updatedAt: new Date().toISOString() }
          : p
      )
    );
  };

  const deletePerson = (id: string) => {
    setPersons(prev => prev.filter(p => p.id !== id));
  };

  return (
    <PersonContext.Provider
      value={{ persons, addPerson, updatePerson, deletePerson, isLoaded }}
    >
      {children}
    </PersonContext.Provider>
  );
}

export function usePersons() {
  const context = useContext(PersonContext);
  if (!context) throw new Error('usePersons must be used within a PersonProvider');
  return context;
}
