import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { brandIconForName } from '../utils/brandIcons';
import { generateId, formatDateShort } from '../utils/generateId';

const STORAGE_KEY = 'categories_data';

export type CategoryType = 'income' | 'expense';

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
  parentId: string | null;       // For subcategories — null = top-level
  isSystem: boolean;             // Cannot be archived
  isArchived: boolean;           // Soft-delete
  sortOrder: number;
  createdAt: string;             // Stored consistently as "Mon D, 'YY"
}

interface CategoryContextType {
  categories: Category[];
  activeCategories: Category[];   // Non-archived
  incomeCategories: Category[];
  expenseCategories: Category[];
  addCategory: (category: Omit<Category, 'id' | 'createdAt' | 'parentId' | 'isSystem' | 'isArchived' | 'sortOrder'>) => void;
  deleteCategory: (id: string) => void;
  archiveCategory: (id: string) => void;
  updateCategory: (category: Category) => void;
  isLoaded: boolean;
}

const CategoryContext = createContext<CategoryContextType | undefined>(undefined);

const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: 'Salary', icon: 'cash-outline', color: '#10B981', type: 'income', parentId: null, isSystem: true, isArchived: false, sortOrder: 0, createdAt: "Apr 19, '26" },
  { id: '2', name: 'Freelance', icon: 'laptop-outline', color: '#4c8ef8', type: 'income', parentId: null, isSystem: true, isArchived: false, sortOrder: 1, createdAt: "Apr 19, '26" },
  { id: '3', name: 'Transport', icon: 'bus-outline', color: '#faa615', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 2, createdAt: "Apr 19, '26" },
  { id: '4', name: 'Rent', icon: 'home-outline', color: '#6366F1', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 3, createdAt: "Apr 19, '26" },
  { id: '5', name: 'Monthly Hygiene', icon: 'water-outline', color: '#976aff', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 4, createdAt: "Apr 19, '26" },
  { id: '6', name: 'Charity', icon: 'heart-outline', color: '#c665fe', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 5, createdAt: "Apr 19, '26" },
  { id: '7', name: 'Food & Dining', icon: 'fast-food-outline', color: '#faa615', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 6, createdAt: "Apr 19, '26" },
  { id: '8', name: 'Shopping', icon: 'cart-outline', color: '#7be0ad', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 7, createdAt: "Apr 19, '26" },
  { id: '9', name: 'Health', icon: 'medical-outline', color: '#ffd60a', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 8, createdAt: "Apr 19, '26" },
  { id: '10', name: 'Education', icon: 'school-outline', color: '#15d8fa', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 9, createdAt: "Apr 19, '26" },
  { id: '11', name: 'Entertainment', icon: 'game-controller-outline', color: '#c665fe', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 10, createdAt: "Apr 19, '26" },
  { id: '12', name: 'Bills', icon: 'receipt-outline', color: '#4c8ef8', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 11, createdAt: "Apr 19, '26" },
  { id: '13', name: 'Family & Gifts', icon: 'people-outline', color: '#F43F5E', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 12, createdAt: "Apr 19, '26" },
  { id: '14', name: 'Home', icon: 'home-outline', color: '#F59E0B', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 13, createdAt: "Apr 19, '26" },
  { id: '15', name: 'Transfers & Repayments', icon: 'swap-horizontal-outline', color: '#0D9488', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 14, createdAt: "Apr 19, '26" },
  { id: '16', name: 'My Self Specific', icon: 'sparkles-outline', color: '#EC4899', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 15, createdAt: "Apr 19, '26" },
  { id: '17', name: 'Electronics & Gadgets', icon: 'headset-outline', color: '#6B7280', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 16, createdAt: "Apr 19, '26" },
  { id: '18', name: 'Miscellaneous', icon: 'help-circle-outline', color: '#9CA3AF', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 17, createdAt: "Apr 19, '26" },
  { id: 'notification-fixed', name: 'From Notifications', icon: 'notifications-outline', color: '#6366F1', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 18, createdAt: "Apr 19, '26" },
  // Tech & subscriptions
  { id: 'tech-claude', name: 'Claude', icon: 'brand:claude', color: '#D97757', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 19, createdAt: "Apr 19, '26" },
  { id: 'tech-aws', name: 'AWS', icon: 'brand:aws', color: '#faa615', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 20, createdAt: "Apr 19, '26" },
  { id: 'tech-netflix', name: 'Netflix', icon: 'brand:netflix', color: '#E50914', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 21, createdAt: "Apr 19, '26" },
  { id: 'tech-deepseek', name: 'DeepSeek', icon: 'brand:deepseek', color: '#4D6BFE', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 22, createdAt: "Apr 19, '26" },
  { id: 'tech-chatgpt', name: 'ChatGPT', icon: 'brand:openai', color: '#10A37F', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 23, createdAt: "Apr 19, '26" },
  { id: 'tech-github', name: 'GitHub', icon: 'brand:github', color: '#6B7280', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 24, createdAt: "Apr 19, '26" },
  { id: 'tech-vercel', name: 'Vercel', icon: 'brand:vercel', color: '#111111', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 25, createdAt: "Apr 19, '26" },
  { id: 'tech-figma', name: 'Figma', icon: 'brand:figma', color: '#A259FF', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 26, createdAt: "Apr 19, '26" },
  { id: 'tech-spotify', name: 'Spotify', icon: 'brand:spotify', color: '#1DB954', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 27, createdAt: "Apr 19, '26" },
  { id: 'tech-youtube', name: 'YouTube Premium', icon: 'brand:youtube', color: '#FF0000', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 28, createdAt: "Apr 19, '26" },
  { id: 'tech-icloud', name: 'iCloud', icon: 'brand:apple', color: '#0A84FF', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 29, createdAt: "Apr 19, '26" },
  { id: 'tech-google-one', name: 'Google One', icon: 'brand:google', color: '#4285F4', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 30, createdAt: "Apr 19, '26" },
  { id: 'tech-notion', name: 'Notion', icon: 'brand:notion', color: '#9CA3AF', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 31, createdAt: "Apr 19, '26" },
  { id: 'tech-adobe', name: 'Adobe', icon: 'brand:adobe', color: '#FF3B30', type: 'expense', parentId: null, isSystem: true, isArchived: false, sortOrder: 32, createdAt: "Apr 19, '26" },
];

export function CategoryProvider({ children }: { children: React.ReactNode }) {
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [isLoaded, setIsLoaded] = useState(false);

  const activeCategories = categories.filter(c => !c.isArchived);
  const incomeCategories = activeCategories.filter(c => c.type === 'income');
  const expenseCategories = activeCategories.filter(c => c.type === 'expense');

  // Load categories from AsyncStorage
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const storedCategories = await AsyncStorage.getItem(STORAGE_KEY);
        if (storedCategories) {
          const parsed: Category[] = JSON.parse(storedCategories);
          const normalized = parsed.map(c => {
            const brandIcon = brandIconForName(c.name);
            return brandIcon && c.icon !== brandIcon ? { ...c, icon: brandIcon } : c;
          });
          // Merge to ensure new defaults exist
          const merged = [...normalized];
          DEFAULT_CATEGORIES.forEach(def => {
            if (!merged.some(c => c.name === def.name || c.id === def.id)) {
              merged.push(def);
            }
          });
          setCategories(merged);
        }
      } catch (error) {
        console.error('Failed to load categories:', error);
      } finally {
        setIsLoaded(true);
      }
    };
    loadCategories();
  }, []);

  // Save categories to AsyncStorage
  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(categories)).catch(e =>
        console.error('Failed to save categories:', e)
      );
    }
  }, [categories, isLoaded]);

  const addCategory = (newCat: Omit<Category, 'id' | 'createdAt' | 'parentId' | 'isSystem' | 'isArchived' | 'sortOrder'>) => {
    const category: Category = {
      ...newCat,
      id: generateId('cat'),
      parentId: null,
      isSystem: false,
      isArchived: false,
      sortOrder: 0,
      createdAt: formatDateShort(),
    };
    setCategories(prev => [category, ...prev]);
  };

  const deleteCategory = (id: string) => {
    // Hard-delete only for non-system categories
    if (id === 'notification-fixed') return;
    setCategories(prev => prev.filter(c => c.id !== id));
  };

  const archiveCategory = (id: string) => {
    // Soft-delete — system categories cannot be archived
    const cat = categories.find(c => c.id === id);
    if (!cat || cat.isSystem) return;
    setCategories(prev =>
      prev.map(c => (c.id === id ? { ...c, isArchived: true } : c))
    );
  };

  const updateCategory = (updatedCat: Category) => {
    // Preserve original createdAt when updating
    setCategories(prev =>
      prev.map(c =>
        c.id === updatedCat.id
          ? { ...updatedCat, createdAt: c.createdAt } // Keep original date!
          : c
      )
    );
  };

  return (
    <CategoryContext.Provider
      value={{
        categories,
        activeCategories,
        incomeCategories,
        expenseCategories,
        addCategory,
        deleteCategory,
        archiveCategory,
        updateCategory,
        isLoaded,
      }}
    >
      {children}
    </CategoryContext.Provider>
  );
}

export function useCategories() {
  const context = useContext(CategoryContext);
  if (!context) {
    throw new Error('useCategories must be used within a CategoryProvider');
  }
  return context;
}
