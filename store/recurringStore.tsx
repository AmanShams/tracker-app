import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { generateId } from '../utils/generateId';

const STORAGE_KEY = 'recurring_templates_data';

export type RecurringFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly';

export interface RecurringTemplate {
  id: string;
  name: string;
  type: 'income' | 'expense';
  amount: number;
  categoryId: string;
  walletId: string;
  frequency: RecurringFrequency;
  intervalCount: number;       // Every N weeks/months
  dayOfWeek?: number;          // 0-6 for weekly
  dayOfMonth?: number;         // 1-31 for monthly
  monthOfYear?: number;        // 1-12 for yearly
  startDate: string;
  endDate?: string;            // Null = indefinite
  maxOccurrences?: number;     // Null = indefinite
  occurrencesGenerated: number;
  autoGenerate: boolean;       // Auto-create transactions or just remind
  isActive: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface RecurringContextType {
  templates: RecurringTemplate[];
  activeTemplates: RecurringTemplate[];
  addTemplate: (input: Omit<RecurringTemplate, 'id' | 'createdAt' | 'updatedAt' | 'occurrencesGenerated' | 'isActive'>) => string;
  updateTemplate: (template: RecurringTemplate) => void;
  toggleActive: (id: string) => void;
  incrementOccurrence: (id: string) => void;
  deleteTemplate: (id: string) => void;
  isLoaded: boolean;
}

const RecurringContext = createContext<RecurringContextType | undefined>(undefined);

export function RecurringProvider({ children }: { children: React.ReactNode }) {
  const [templates, setTemplates] = useState<RecurringTemplate[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  const activeTemplates = templates.filter(t => t.isActive);

  // Load
  useEffect(() => {
    const load = async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored) setTemplates(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to load recurring templates:', e);
      } finally {
        setIsLoaded(true);
      }
    };
    load();
  }, []);

  // Save
  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(templates)).catch(e =>
        console.error('Failed to save recurring templates:', e)
      );
    }
  }, [templates, isLoaded]);

  const addTemplate = (
    input: Omit<RecurringTemplate, 'id' | 'createdAt' | 'updatedAt' | 'occurrencesGenerated' | 'isActive'>
  ): string => {
    const now = new Date().toISOString();
    const template: RecurringTemplate = {
      ...input,
      id: generateId('recur'),
      occurrencesGenerated: 0,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    setTemplates(prev => [...prev, template]);
    return template.id;
  };

  const updateTemplate = (updated: RecurringTemplate) => {
    setTemplates(prev =>
      prev.map(t =>
        t.id === updated.id
          ? { ...updated, updatedAt: new Date().toISOString() }
          : t
      )
    );
  };

  const toggleActive = (id: string) => {
    setTemplates(prev =>
      prev.map(t =>
        t.id === id ? { ...t, isActive: !t.isActive, updatedAt: new Date().toISOString() } : t
      )
    );
  };

  const incrementOccurrence = (id: string) => {
    setTemplates(prev =>
      prev.map(t =>
        t.id === id
          ? { ...t, occurrencesGenerated: t.occurrencesGenerated + 1, updatedAt: new Date().toISOString() }
          : t
      )
    );
  };

  const deleteTemplate = (id: string) => {
    setTemplates(prev => prev.filter(t => t.id !== id));
  };

  return (
    <RecurringContext.Provider
      value={{
        templates,
        activeTemplates,
        addTemplate,
        updateTemplate,
        toggleActive,
        incrementOccurrence,
        deleteTemplate,
        isLoaded,
      }}
    >
      {children}
    </RecurringContext.Provider>
  );
}

export function useRecurring() {
  const context = useContext(RecurringContext);
  if (!context) throw new Error('useRecurring must be used within a RecurringProvider');
  return context;
}
