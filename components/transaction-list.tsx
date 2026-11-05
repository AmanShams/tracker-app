import { useIsFocused } from '@react-navigation/native';
import React, { useState, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { typography } from '../constants/typography';
import { useBudgets } from '../store/budgetStore';
import { useThemeStore } from '../store/themeStore';
import { Transaction, useTransactions } from '../store/transactionStore';
import { TransactionItem } from './transaction-item';

const FILTERS = ['All', 'Expense', 'Income'];

interface TransactionListProps {
  transactions: Transaction[];
  showFilter?: boolean;
  limit?: number;
}

export function TransactionList({ transactions, showFilter = true, limit }: TransactionListProps) {
  const { colors } = useThemeStore();
  const { budgets } = useBudgets();
  const isFocused = useIsFocused();
  const [activeFilter, setActiveFilter] = useState('All');

  // ── Running balance calculation (uses ALL transactions for accuracy) ──
  const allTransactions = useTransactions().transactions;
  const runningBalanceMap = useMemo(() => {
    const completed = allTransactions.filter(tx => !tx.status || tx.status === 'completed');
    const sorted = [...completed].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const map: Record<string, number> = {};
    let balance = 0;
    for (const tx of sorted) {
      if (tx.type === 'income') balance += tx.amount;
      else balance -= tx.amount;
      map[tx.id] = balance;
    }
    return map;
  }, [allTransactions]);

  const filtered = useMemo(() => {
    return transactions.filter(tx => {
      if (activeFilter === 'All') return true;
      return tx.type === activeFilter.toLowerCase();
    });
  }, [transactions, activeFilter]);

  const displayList = limit ? filtered.slice(0, limit) : filtered;

  // Group by date
  const grouped: { [key: string]: Transaction[] } = {};
  displayList.forEach(tx => {
    if (!grouped[tx.date]) grouped[tx.date] = [];
    grouped[tx.date].push(tx);
  });

  const sortedDates = Object.keys(grouped).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime()
  );

  const getRelativeDate = (dateStr: string) => {
    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const yesterday = new Date(Date.now() - 86400000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    if (dateStr === today) return 'Today';
    if (dateStr === yesterday) return 'Yesterday';
    return dateStr;
  };

  let globalIndex = 0;

  return (
    <View style={s.container}>
      {showFilter && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.filterRow}
        >
          {FILTERS.map(f => {
            const isActive = f === activeFilter;
            return (
              <TouchableOpacity
                key={f}
                onPress={() => setActiveFilter(f)}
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
        </ScrollView>
      )}

      <View style={s.list}>
        {sortedDates.map(date => {
          const headerIndex = globalIndex++;
          return (
            <View key={date} style={s.dateGroup}>
              <View style={s.dateHeader}>
                <Text style={[s.dateHeaderText, { color: colors.textSecondary }]}>
                  {getRelativeDate(date)}
                </Text>
                <View style={[s.headerLine, { backgroundColor: colors.separator }]} />
              </View>
              {grouped[date].map((item, i) => {
                const itemIndex = globalIndex++;
                return (
                  <TransactionItem
                    key={item.id}
                    item={item}
                    last={i === grouped[date].length - 1}
                    runningBalance={runningBalanceMap[item.id]}
                    budgetName={
                      item.budgetId
                        ? budgets.find(b => b.id === item.budgetId)?.name
                        : undefined
                    }
                  />
                );
              })}
            </View>
          );
        })}

        {displayList.length === 0 && (
          <View style={{ paddingTop: 40, alignItems: 'center' }}>
            <Text style={{ fontFamily: 'Inter_400Regular', color: colors.textTertiary, fontSize: 14 }}>
              No transactions found
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  filterRow: { gap: 8, marginBottom: 16, alignItems: 'center', paddingHorizontal: 0 },
  filterPill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
  list: {},
  dateGroup: { marginBottom: 0 },
  dateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    marginTop: 4,
  },
  headerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    marginLeft: 12,
  },
  dateHeaderText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    letterSpacing: -0.3,
  },
});
