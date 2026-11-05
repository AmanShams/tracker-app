import { typography } from '@/constants/typography';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
dayjs.extend(customParseFormat);

import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  StatusBar,
  LayoutChangeEvent,
  Platform,
  TextInput,
  TouchableOpacity,
  Pressable,
} from 'react-native';
import { Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MainHeader } from '../../components/main-header';
import { TransactionList } from '../../components/transaction-list';
import { useTransactions, TransactionStatus } from '../../store/transactionStore';
import { useWallets } from '../../store/walletStore';
import { useThemeStore } from '../../store/themeStore';

const STATUS_FILTERS: { value: string; label: string; icon: string }[] = [
  { value: 'all', label: 'All', icon: 'list-outline' },
  { value: 'completed', label: 'Completed', icon: 'checkmark-circle' },
  { value: 'pending', label: 'Pending', icon: 'time-outline' },
  { value: 'scheduled', label: 'Scheduled', icon: 'calendar-outline' },
];

export default function HistoryScreen() {
  const { transactions } = useTransactions();
  const { activeWallets } = useWallets();
  const { isDark, colors } = useThemeStore();
  const [pinnedHeaderH, setPinnedHeaderH] = useState(130);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all');
  const [walletFilter, setWalletFilter] = useState<string | null>(null);
  const [displayLimit, setDisplayLimit] = useState(50);

  // Debounce search
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);
  const handleSearchChange = useCallback((text: string) => {
    setSearchQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(text);
      setDisplayLimit(50);
    }, 200);
  }, []);

  // ── Category filter state ──
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);

  // ── Date range filter state ──
  const [dateRange, setDateRange] = useState<'all' | 'week' | 'month' | '3months' | 'year'>('all');
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false);

  // ── Status filter dropdown ──
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);

  // ── Wallet filter dropdown ──
  const [walletDropdownOpen, setWalletDropdownOpen] = useState(false);

  const allCategoryNames = useMemo(() => {
    const names = new Set<string>();
    transactions.forEach(tx => {
      if (tx.categoryName && tx.categoryName !== 'From Notifications') {
        names.add(tx.categoryName);
      }
    });
    return Array.from(names).sort();
  }, [transactions]);

  const categoryColors = useMemo(() => {
    const map: Record<string, string> = {};
    transactions.forEach(tx => {
      if (tx.categoryName && tx.categoryColor && !map[tx.categoryName]) {
        map[tx.categoryName] = tx.categoryColor;
      }
    });
    return map;
  }, [transactions]);

  const toggleSelectedCategory = useCallback((name: string) => {
    setSelectedCategories(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
    setDisplayLimit(50);
  }, []);

  const onPinnedLayout = useCallback((event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height > 0) setPinnedHeaderH(height);
  }, []);

  const clearAllFilters = useCallback(() => {
    setActiveFilter('All');
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedCategories(new Set());
    setDateRange('all');
    setStatusFilter('all');
    setWalletFilter(null);
    setDisplayLimit(50);
    setCategoryDropdownOpen(false);
    setDateDropdownOpen(false);
    setStatusDropdownOpen(false);
    setWalletDropdownOpen(false);
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (activeFilter !== 'All') count++;
    if (debouncedQuery.trim().length > 0) count++;
    if (selectedCategories.size > 0) count++;
    if (dateRange !== 'all') count++;
    if (statusFilter !== 'all') count++;
    if (walletFilter !== null) count++;
    return count;
  }, [activeFilter, debouncedQuery, selectedCategories.size, dateRange, statusFilter, walletFilter]);

  const filteredCategoriesStr = useMemo(
    () => Array.from(selectedCategories).sort().join(','),
    [selectedCategories]
  );

  const filteredTransactions = useMemo(() => {
    return transactions.filter(tx => {
      // Type filter
      if (activeFilter !== 'All' && tx.type.toLowerCase() !== activeFilter.toLowerCase()) return false;

      // Search filter
      if (debouncedQuery.trim().length > 0) {
        const query = debouncedQuery.toLowerCase();
        const matchesName = tx.name?.toLowerCase().includes(query);
        const matchesCategory = tx.categoryName?.toLowerCase().includes(query);
        const matchesNotes = tx.notes?.toLowerCase().includes(query);
        if (!(matchesName || matchesCategory || matchesNotes)) return false;
      }

      // Category filter
      if (selectedCategories.size > 0 && !selectedCategories.has(tx.categoryName)) return false;

      // Status filter
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;

      // Wallet filter
      if (walletFilter !== null && tx.walletId !== walletFilter) return false;

      // Date range filter
      if (dateRange !== 'all' && tx.date) {
        const parsed = dayjs(tx.date, ['YYYY-MM-DD', 'MMM D, YYYY', 'MMM DD, YYYY']);
        if (parsed.isValid()) {
          const now = dayjs();
          if (dateRange === 'week' && !parsed.isAfter(now.subtract(7, 'day'))) return false;
          if (dateRange === 'month' && !parsed.isAfter(now.subtract(30, 'day'))) return false;
          if (dateRange === '3months' && !parsed.isAfter(now.subtract(90, 'day'))) return false;
          if (dateRange === 'year' && !parsed.isAfter(now.subtract(1, 'year'))) return false;
        }
      }

      return true;
    });
  }, [transactions, activeFilter, debouncedQuery, filteredCategoriesStr, statusFilter, walletFilter, dateRange]);

  const displayedTransactions = useMemo(() => {
    return filteredTransactions.slice(0, displayLimit);
  }, [filteredTransactions, displayLimit]);

  const hasMore = filteredTransactions.length > displayLimit;

  return (
    <View style={[s.root, { backgroundColor: colors.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {/* 1. Header (FIXED) */}
      <View style={[s.pinnedHeader, { backgroundColor: colors.bg }]} onLayout={onPinnedLayout}>
        <SafeAreaView>
          <View style={s.headerContentPadded}>
            <MainHeader />
            <Text
              style={[
                typography.headingLarge,
                { fontSize: 28, lineHeight: 34, color: colors.text, marginBottom: 4 },
              ]}
            >
              Transactions
            </Text>

            {/* Premium Search Bar */}
            <View
              style={[
                s.searchContainer,
                {
                  backgroundColor: isDark ? '#1C1C1E' : '#F5F5F7',
                  borderColor: isDark ? '#2C2C2E' : '#E8E8ED',
                },
              ]}
            >
              <Ionicons
                name="search-outline"
                size={18}
                color={colors.textSecondary}
                style={{ marginRight: 8 }}
              />
              <TextInput
                style={[s.searchInput, { color: colors.text }]}
                placeholder="Search transactions..."
                placeholderTextColor={colors.textSecondary}
                value={searchQuery}
                onChangeText={handleSearchChange}
                autoCapitalize="none"
                autoCorrect={false}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => { setSearchQuery(''); setDebouncedQuery(''); setDisplayLimit(50); }}
                  style={{ padding: 4 }}
                >
                  <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>

            {/* Filter Pills Row */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.filterRow}
              style={{ marginTop: 12 }}
            >
              {['All', 'Expense', 'Income'].map(f => {
                const isActive = f === activeFilter;
                return (
                  <TouchableOpacity
                    key={f}
                    onPress={() => { setActiveFilter(f); setDisplayLimit(50); }}
                    activeOpacity={0.7}
                    style={[
                      s.filterPill,
                      { backgroundColor: colors.bg, borderColor: colors.border },
                      isActive && {
                        backgroundColor: colors.accent + '20',
                        borderColor: colors.accent,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        isActive ? typography.filterActive : typography.filterInactive,
                        { color: isActive ? colors.accent : colors.textSecondary },
                      ]}
                    >
                      {f}
                    </Text>
                  </TouchableOpacity>
                );
              })}

              {/* Status filter */}
              <TouchableOpacity
                onPress={() => setStatusDropdownOpen(o => !o)}
                activeOpacity={0.7}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: statusFilter !== 'all' ? colors.accent + '30' : colors.bg,
                  borderColor: statusFilter !== 'all' ? colors.accent : colors.border,
                  borderWidth: 1,
                }}
              >
                <Ionicons
                  name="layers-outline"
                  size={13}
                  color={statusFilter !== 'all' ? colors.accent : colors.textSecondary}
                />
              </TouchableOpacity>

              {/* Category filter */}
              {allCategoryNames.length > 0 && (
                <TouchableOpacity
                  onPress={() => setCategoryDropdownOpen(o => !o)}
                  activeOpacity={0.7}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: selectedCategories.size > 0 ? colors.accent + '30' : colors.bg,
                    borderColor: selectedCategories.size > 0 ? colors.accent : colors.border,
                    borderWidth: 1,
                  }}
                >
                  <Ionicons
                    name="funnel-outline"
                    size={13}
                    color={selectedCategories.size > 0 ? colors.accent : colors.textSecondary}
                  />
                </TouchableOpacity>
              )}

              {/* Wallet filter */}
              {activeWallets.length > 1 && (
                <TouchableOpacity
                  onPress={() => setWalletDropdownOpen(o => !o)}
                  activeOpacity={0.7}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: walletFilter !== null ? colors.accent + '30' : colors.bg,
                    borderColor: walletFilter !== null ? colors.accent : colors.border,
                    borderWidth: 1,
                  }}
                >
                  <Ionicons
                    name="wallet-outline"
                    size={13}
                    color={walletFilter !== null ? colors.accent : colors.textSecondary}
                  />
                </TouchableOpacity>
              )}

              {/* Date range filter */}
              <TouchableOpacity
                onPress={() => setDateDropdownOpen(o => !o)}
                activeOpacity={0.7}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: dateRange !== 'all' ? colors.accent + '30' : colors.bg,
                  borderColor: dateRange !== 'all' ? colors.accent : colors.border,
                  borderWidth: 1,
                }}
              >
                <Ionicons
                  name="calendar-outline"
                  size={13}
                  color={dateRange !== 'all' ? colors.accent : colors.textSecondary}
                />
              </TouchableOpacity>
            </ScrollView>

            {/* Active filters indicator */}
            {activeFilterCount > 0 && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 8,
                  paddingHorizontal: 2,
                }}
              >
                <Text
                  style={[
                    typography.caption,
                    {
                      color: colors.textSecondary,
                      fontSize: 10,
                      flex: 1,
                    },
                  ]}
                >
                  {activeFilterCount} active filter{activeFilterCount > 1 ? 's' : ''} ·{' '}
                  {filteredTransactions.length} result{filteredTransactions.length !== 1 ? 's' : ''}
                </Text>
                <TouchableOpacity
                  onPress={clearAllFilters}
                  activeOpacity={0.7}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 8,
                    backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7',
                  }}
                >
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: colors.accent,
                        fontSize: 10,
                        fontFamily: 'Inter_500Medium',
                      },
                    ]}
                  >
                    Clear all
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </SafeAreaView>

        {/* Header-area backdrop */}
        {(categoryDropdownOpen ||
          dateDropdownOpen ||
          statusDropdownOpen ||
          walletDropdownOpen) && (
          <Pressable
            onPress={() => {
              setCategoryDropdownOpen(false);
              setDateDropdownOpen(false);
              setStatusDropdownOpen(false);
              setWalletDropdownOpen(false);
            }}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          />
        )}
      </View>

      {/* 2. Scrolling Content */}
      <ScrollView
        style={[s.scroll, { marginTop: pinnedHeaderH }]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
      >
        {/* Dropdown overlays */}
        {(categoryDropdownOpen ||
          dateDropdownOpen ||
          statusDropdownOpen ||
          walletDropdownOpen) && (
          <View style={{ position: 'relative', height: 0, zIndex: 50 }}>
            <Pressable
              onPress={() => {
                setCategoryDropdownOpen(false);
                setDateDropdownOpen(false);
                setStatusDropdownOpen(false);
                setWalletDropdownOpen(false);
              }}
              style={{ position: 'absolute', top: -1000, left: -1000, right: -1000, bottom: -1000 }}
            />

            {/* Status filter dropdown */}
            {statusDropdownOpen && (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 84,
                  backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
                  borderRadius: 12,
                  borderWidth: 0.5,
                  borderColor: colors.separator,
                  paddingVertical: 4,
                  minWidth: 140,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: isDark ? 0.3 : 0.15,
                  shadowRadius: 12,
                  elevation: 10,
                }}
              >
                {STATUS_FILTERS.map(item => {
                  const active = statusFilter === item.value;
                  return (
                    <Pressable
                      key={item.value}
                      onPress={() => { setStatusFilter(item.value); setStatusDropdownOpen(false); setDisplayLimit(50); }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                      }}
                    >
                      <Ionicons
                        name={item.icon as any}
                        size={14}
                        color={active ? colors.accent : colors.textSecondary}
                      />
                      <Text
                        style={[
                          typography.caption,
                          {
                            flex: 1,
                            color: active ? colors.accent : colors.text,
                            fontSize: 12,
                            fontFamily: active ? 'Inter_600SemiBold' : 'Inter_400Regular',
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                      {active && (
                        <Ionicons name="checkmark" size={14} color={colors.accent} />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* Category dropdown */}
            {categoryDropdownOpen && allCategoryNames.length > 0 && (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 50,
                  backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
                  borderRadius: 12,
                  borderWidth: 0.5,
                  borderColor: colors.separator,
                  paddingVertical: 4,
                  minWidth: 170,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: isDark ? 0.3 : 0.15,
                  shadowRadius: 12,
                  elevation: 10,
                }}
              >
                <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                  {allCategoryNames.map(name => {
                    const isSelected = selectedCategories.has(name);
                    return (
                      <Pressable
                        key={name}
                        onPress={() => toggleSelectedCategory(name)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 8,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                          backgroundColor: isSelected
                            ? isDark
                              ? '#2C2C2E'
                              : '#F2F2F7'
                            : 'transparent',
                          borderRadius: 6,
                          marginHorizontal: 4,
                        }}
                      >
                        <Ionicons
                          name={isSelected ? 'checkbox' : 'square-outline'}
                          size={16}
                          color={isSelected ? colors.accent : colors.textSecondary}
                        />
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: categoryColors[name] || colors.text,
                          }}
                        />
                        <Text
                          style={[
                            typography.caption,
                            {
                              flex: 1,
                              color: isSelected ? colors.accent : colors.text,
                              fontSize: 12,
                              fontFamily: isSelected ? 'Inter_600SemiBold' : 'Inter_400Regular',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Wallet dropdown */}
            {walletDropdownOpen && activeWallets.length > 1 && (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 32,
                  backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
                  borderRadius: 12,
                  borderWidth: 0.5,
                  borderColor: colors.separator,
                  paddingVertical: 4,
                  minWidth: 140,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: isDark ? 0.3 : 0.15,
                  shadowRadius: 12,
                  elevation: 10,
                }}
              >
                <Pressable
                  onPress={() => { setWalletFilter(null); setWalletDropdownOpen(false); setDisplayLimit(50); }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                  }}
                >
                  <Ionicons
                    name={walletFilter === null ? 'radio-button-on' : 'radio-button-off'}
                    size={14}
                    color={walletFilter === null ? colors.accent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: walletFilter === null ? colors.accent : colors.text,
                        fontSize: 12,
                        fontFamily: walletFilter === null ? 'Inter_600SemiBold' : 'Inter_400Regular',
                      },
                    ]}
                  >
                    All Wallets
                  </Text>
                </Pressable>
                {activeWallets.map(w => {
                  const active = walletFilter === w.id;
                  return (
                    <Pressable
                      key={w.id}
                      onPress={() => { setWalletFilter(w.id); setWalletDropdownOpen(false); setDisplayLimit(50); }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                      }}
                    >
                      <Ionicons
                        name={active ? 'radio-button-on' : 'radio-button-off'}
                        size={14}
                        color={active ? colors.accent : colors.textSecondary}
                      />
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: w.color }} />
                      <Text
                        style={[
                          typography.caption,
                          {
                            color: active ? colors.accent : colors.text,
                            fontSize: 12,
                            fontFamily: active ? 'Inter_600SemiBold' : 'Inter_400Regular',
                          },
                        ]}
                      >
                        {w.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {/* Date range dropdown */}
            {dateDropdownOpen && (
              <View
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 14,
                  backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
                  borderRadius: 12,
                  borderWidth: 0.5,
                  borderColor: colors.separator,
                  paddingVertical: 4,
                  minWidth: 140,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: isDark ? 0.3 : 0.15,
                  shadowRadius: 12,
                  elevation: 10,
                }}
              >
                {[
                  { key: 'all', label: 'All time' },
                  { key: 'week', label: 'Last 7 days' },
                  { key: 'month', label: 'Last 30 days' },
                  { key: '3months', label: 'Last 3 months' },
                  { key: 'year', label: 'This year' },
                ].map(item => {
                  const active = dateRange === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => { setDateRange(item.key as any); setDateDropdownOpen(false); setDisplayLimit(50); }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                      }}
                    >
                      <Ionicons
                        name={active ? 'radio-button-on' : 'radio-button-off'}
                        size={14}
                        color={active ? colors.accent : colors.textSecondary}
                      />
                      <Text
                        style={[
                          typography.caption,
                          {
                            flex: 1,
                            color: active ? colors.accent : colors.text,
                            fontSize: 12,
                            fontFamily: active ? 'Inter_600SemiBold' : 'Inter_400Regular',
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        )}

        <TransactionList transactions={displayedTransactions} showFilter={false} />
        {hasMore && (
          <TouchableOpacity
            onPress={() => setDisplayLimit(prev => prev + 50)}
            activeOpacity={0.7}
            style={{
              alignItems: 'center',
              paddingVertical: 12,
              marginTop: 4,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: isDark ? '#2C2C2E' : '#F2F2F7',
                paddingHorizontal: 20,
                paddingVertical: 10,
                borderRadius: 100,
              }}
            >
              <Text
                style={[
                  typography.caption,
                  {
                    color: colors.textSecondary,
                    fontSize: 13,
                    fontFamily: 'Inter_500Medium',
                  },
                ]}
              >
                Load more ({filteredTransactions.length - displayLimit} remaining)
              </Text>
              <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1, zIndex: 10 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 20 },
  pinnedHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100 },
  headerContentPadded: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    paddingTop: Platform.OS === 'web' ? 10 : 0,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    paddingVertical: 8,
  },
  filterRow: {
    gap: 8,
    alignItems: 'center',
    paddingBottom: 4,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
});
