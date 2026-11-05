import { Ionicons } from '@expo/vector-icons';

import { useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Dimensions,
  Image,
  LayoutAnimation,
  LayoutChangeEvent,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from 'react-native';

import { typography } from '@/constants/typography';
import { BeltButton } from '../../components/belt-button';
import { MainHeader } from '../../components/main-header';
import { TransactionList } from '../../components/transaction-list';
import { Budget, useBudgets } from '../../store/budgetStore';
import { useThemeStore } from '../../store/themeStore';
import { useTransactions } from '../../store/transactionStore';

const SCREEN_H = Dimensions.get('window').height;

const FILTERS = ['All', 'Expense', 'Income'];

// ─── Balance Card (Wallet-Aware) ─────────────────────────────────────────

// Android LayoutAnimation setup
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function BalanceCard() {
  const { transactions, totalBalance, pendingExpenses, pendingIncome } = useTransactions();
  const { colors } = useThemeStore();
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleBreakdown = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(prev => !prev);
  }, []);

  const balanceStr = Math.abs(totalBalance).toFixed(2);
  const [intPartRaw, decPart] = balanceStr.split('.');
  const intPart = intPartRaw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  // Pending transactions for breakdown
  const pendingTxs = useMemo(() => transactions.filter(tx => tx.status === 'pending'), [transactions]);
  const pendingExpenseTxs = useMemo(() => pendingTxs.filter(tx => tx.type === 'expense'), [pendingTxs]);
  const pendingIncomeTxs = useMemo(() => pendingTxs.filter(tx => tx.type === 'income'), [pendingTxs]);

  // Scheduled transactions for display
  const scheduledTxs = useMemo(() => transactions.filter(tx => tx.status === 'scheduled'), [transactions]);
  const scheduledExpenseTxs = useMemo(() => scheduledTxs.filter(tx => tx.type === 'expense'), [scheduledTxs]);
  const scheduledIncomeTxs = useMemo(() => scheduledTxs.filter(tx => tx.type === 'income'), [scheduledTxs]);

  const canExpand = true;

  return (
    <Pressable
      onPress={toggleBreakdown}
      style={({ pressed }) => [
        pressed && canExpand && { opacity: 0.7 },
      ]}
    >
      <View style={[s.balanceBlock]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={[s.balanceLabelText, { color: colors.textSecondary, marginBottom: 2 }]}>
              Total Balance
              {/* {canExpand && (
                <Text style={{ fontSize: 10 }}>{isExpanded ? ' ▲' : ' ▼'}</Text>
              )} */}
            </Text>
            <View style={s.balanceAmountRow}>
              <Text
                style={[
                  s.balanceInteger,
                  { color: colors.text },
                  totalBalance < 0 && { color: colors.red },
                ]}
              >
                {totalBalance < 0 ? '-' : ''}{intPart}
              </Text>
              <Text
                style={[
                  s.balanceDecimal,
                  { color: colors.textSecondary },
                  totalBalance < 0 && { color: colors.red },
                ]}
              >
                .{decPart}
              </Text>
            </View>

            {/* Pending + Scheduled rows — one row with expense/income icons */}
            {(pendingExpenses > 0 || pendingIncome > 0 || scheduledExpenseTxs.length > 0 || scheduledIncomeTxs.length > 0) && (
              <View style={{ flexDirection: 'row', gap: 16, marginTop: 4, paddingBottom: 4 }}>
                {pendingExpenses > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Ionicons name="arrow-up-outline" size={11} color={colors.red} />
                    <Text style={[typography.caption, { fontSize: 13, color: colors.red, fontFamily: 'Inter_600SemiBold' }]}>
                      Rs {pendingExpenses.toLocaleString()}
                    </Text>
                  </View>
                )}
                {pendingIncome > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Ionicons name="arrow-down-outline" size={11} color={colors.green} />
                    <Text style={[typography.caption, { fontSize: 13, color: colors.green, fontFamily: 'Inter_600SemiBold' }]}>
                      Rs {pendingIncome.toLocaleString()}
                    </Text>
                  </View>
                )}
                {scheduledExpenseTxs.length > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Ionicons name="time-outline" size={11} color={colors.red} />
                    <Text style={[typography.caption, { fontSize: 13, color: colors.red, fontFamily: 'Inter_600SemiBold' }]}>
                      Rs {scheduledExpenseTxs.reduce((sum, tx) => sum + tx.amount, 0).toLocaleString()}
                    </Text>
                  </View>
                )}
                {scheduledIncomeTxs.length > 0 && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Ionicons name="time-outline" size={11} color={colors.green} />
                    <Text style={[typography.caption, { fontSize: 13, color: colors.green, fontFamily: 'Inter_600SemiBold' }]}>
                      Rs {scheduledIncomeTxs.reduce((sum, tx) => sum + tx.amount, 0).toLocaleString()}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          <Image
            source={require('../../assets/logo.png')}
            style={{ width: 72, height: 72, resizeMode: 'contain', opacity: 0.85 }}
          />
        </View>

        {/* ── Expanded Breakdown ── */}
        {isExpanded && (
          <View style={[s.breakdownList, { borderTopColor: colors.separator, backgroundColor: colors.bg }]}>
            {/* Income pending transactions */}
            {pendingIncomeTxs.map((tx, i) => (
              <View key={tx.id} style={[s.breakdownTxRow, i === 0 && { marginTop: 4 }]}>
                <View style={s.breakdownTxLeft}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tx.categoryColor }} />
                  <Text style={[s.breakdownTxName, { color: colors.text }]} numberOfLines={1}>
                    {tx.name}
                  </Text>
                </View>
                <Text style={[s.breakdownTxAmount, { color: colors.textSecondary, fontFamily: 'Inter_500Medium' }]}>
                  Rs {tx.amount.toLocaleString()}
                </Text>
              </View>
            ))}
            {/* Income total at bottom-right */}
            {pendingIncomeTxs.length > 0 && (
              <>
                <View style={[s.breakdownTotalBorder, { backgroundColor: colors.separator }]} />
                <View style={s.breakdownTotalRow}>
                  <Text style={[s.breakdownTotalValue, { color: colors.green }]}>+Rs {pendingIncome.toLocaleString()}</Text>
                </View>
              </>
            )}

            {/* Spacer between sections if both exist */}
            {pendingIncomeTxs.length > 0 && pendingExpenseTxs.length > 0 && <View style={{ height: 8 }} />}

            {/* Expense pending transactions */}
            {pendingExpenseTxs.map((tx, i) => (
              <View key={tx.id} style={[s.breakdownTxRow, i === 0 && { marginTop: 4 }]}>
                <View style={s.breakdownTxLeft}>
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tx.categoryColor }} />
                  <Text style={[s.breakdownTxName, { color: colors.text }]} numberOfLines={1}>
                    {tx.name}
                  </Text>
                </View>
                <Text style={[s.breakdownTxAmount, { color: colors.textSecondary, fontFamily: 'Inter_500Medium' }]}>
                  Rs {tx.amount.toLocaleString()}
                </Text>
              </View>
            ))}
            {/* Expense total at bottom-right */}
            {pendingExpenseTxs.length > 0 && (
              <>
                <View style={[s.breakdownTotalBorder, { backgroundColor: colors.separator }]} />
                <View style={s.breakdownTotalRow}>
                  <Text style={[s.breakdownTotalValue, { color: colors.red }]}>-Rs {pendingExpenses.toLocaleString()}</Text>
                </View>
              </>
            )}

            {/* ── Scheduled Section ── */}
            {(scheduledIncomeTxs.length > 0 || scheduledExpenseTxs.length > 0) && (
              <>
                {/* Section label */}
                <View style={{ marginTop: 10, marginBottom: 4 }}>
                  <Text style={[typography.caption, { color: colors.textTertiary, fontSize: 9, textTransform: 'uppercase', letterSpacing: 1 }]}>Scheduled</Text>
                </View>

                {/* Scheduled income */}
                {scheduledIncomeTxs.map((tx, i) => (
                  <View key={tx.id} style={[s.breakdownTxRow, i === 0 && { marginTop: 2 }]}>
                    <View style={s.breakdownTxLeft}>
                      <Ionicons name={tx.categoryIcon as any} size={11} color={tx.categoryColor} style={{ marginRight: 2 }} />
                      <Text style={[s.breakdownTxName, { color: colors.text }]} numberOfLines={1}>
                        {tx.name}
                      </Text>
                    </View>
                    <Text style={[s.breakdownTxAmount, { color: colors.green }]}>
                      +Rs {tx.amount.toLocaleString()}
                    </Text>
                  </View>
                ))}
                {scheduledIncomeTxs.length > 0 && (
                  <>
                    <View style={[s.breakdownTotalBorder, { backgroundColor: colors.separator }]} />
                    <View style={s.breakdownTotalRow}>
                      <Text style={[s.breakdownTotalValue, { color: colors.green }]}>+Rs {scheduledIncomeTxs.reduce((sum, tx) => sum + tx.amount, 0).toLocaleString()}</Text>
                    </View>
                  </>
                )}

                {scheduledIncomeTxs.length > 0 && scheduledExpenseTxs.length > 0 && <View style={{ height: 6 }} />}

                {/* Scheduled expense */}
                {scheduledExpenseTxs.map((tx, i) => (
                  <View key={tx.id} style={[s.breakdownTxRow, i === 0 && { marginTop: 2 }]}>
                    <View style={s.breakdownTxLeft}>
                      <Ionicons name={tx.categoryIcon as any} size={11} color={tx.categoryColor} style={{ marginRight: 2 }} />
                      <Text style={[s.breakdownTxName, { color: colors.text }]} numberOfLines={1}>
                        {tx.name}
                      </Text>
                    </View>
                    <Text style={[s.breakdownTxAmount, { color: colors.textSecondary }]}>
                      Rs {tx.amount.toLocaleString()}
                    </Text>
                  </View>
                ))}
                {scheduledExpenseTxs.length > 0 && (
                  <>
                    <View style={[s.breakdownTotalBorder, { backgroundColor: colors.separator }]} />
                    <View style={s.breakdownTotalRow}>
                      <Text style={[s.breakdownTotalValue, { color: colors.red }]}>-Rs {scheduledExpenseTxs.reduce((sum, tx) => sum + tx.amount, 0).toLocaleString()}</Text>
                    </View>
                  </>
                )}
              </>
            )}

            {/* Show 'All settled' if nothing pending or scheduled */}
            {pendingIncomeTxs.length === 0 && pendingExpenseTxs.length === 0 && scheduledIncomeTxs.length === 0 && scheduledExpenseTxs.length === 0 && (
              <Text style={[s.breakdownEmptyText, { color: colors.textTertiary }]}>All settled — no pending or scheduled transactions</Text>
            )}

            {/* Estimated value if all pending & scheduled settled */}
            {(pendingIncome > 0 || pendingExpenses > 0 || scheduledIncomeTxs.length > 0 || scheduledExpenseTxs.length > 0) && (
              <>
                <View style={[s.estimatedBorder, { backgroundColor: colors.separator }]} />
                <View style={s.estimatedRow}>
                  <Text style={[s.estimatedLabel, { color: colors.textTertiary }]}>If settled</Text>
                  <Text style={[s.estimatedValue, { color: colors.text }]}>
                    Rs {(totalBalance + pendingIncome - pendingExpenses + scheduledIncomeTxs.reduce((sum, tx) => sum + tx.amount, 0) - scheduledExpenseTxs.reduce((sum, tx) => sum + tx.amount, 0)).toLocaleString()}
                  </Text>
                </View>
              </>
            )}
          </View>
        )}
      </View>
    </Pressable>
  );
}

// ─── Stat Cards ───────────────────────────────────────────────────────────

function StatCards() {
  const { budgets } = useBudgets();
  const { isDark, colors } = useThemeStore();
  const router = useRouter();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={s.statScroll}
      decelerationRate="fast"
    >
      {budgets.length === 0 ? (
        <TouchableOpacity
          activeOpacity={0.7}
          style={[
            s.statCard,
            {
              borderStyle: 'dashed',
              borderColor: colors.textTertiary,
              backgroundColor: colors.surface,
            },
          ]}
          onPress={() => router.push('/set-budget')}
        >
          <View
            style={[
              s.statCardInner,
              {
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                s.statIconBox,
                { backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7', width: 32, height: 32, borderRadius: 10 },
              ]}
            >
              <Ionicons name="add" size={20} color={colors.textSecondary} />
            </View>
            <Text style={[s.statCardTitle, { color: colors.textSecondary, marginTop: 8 }]}>Set Budget</Text>
          </View>
        </TouchableOpacity>
      ) : (
        budgets.map((budget: Budget) => {
          const remaining = Math.max(0, budget.amount - budget.spent);
          const progress = Math.min((remaining / budget.amount) * 100, 100);

          return (
            <TouchableOpacity
              key={budget.id}
              style={[
                s.statCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: isDark ? '#2C2C2E' : '#f2f2f2',
                },
              ]}
              activeOpacity={0.8}
              onPress={() =>
                router.push({
                  pathname: '/add-transaction',
                  params: { budgetId: budget.id },
                })
              }
            >
              <View
                style={[
                  s.statCardInner,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isDark ? '#1C1C1E' : '#eaeaeb',
                  },
                ]}
              >
                <View style={s.statCardTop}>
                  <View
                    style={[
                      s.statIconBox,
                      {
                        backgroundColor: isDark ? '#1C1C1E' : '#F5F5F7',
                        borderColor: isDark ? '#2C2C2E' : '#E8E8ED',
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <Ionicons name={budget.icon as any} size={14} color={budget.color} />
                  </View>
                  <Ionicons name="chevron-forward" size={10} color={colors.textTertiary} />
                </View>

                <View style={s.statContent}>
                  <Text style={[s.statCardTitle, { color: colors.text }]} numberOfLines={1}>
                    {budget.name}
                  </Text>
                  <Text style={[s.statCardSubtitle, { color: colors.textSecondary }]} numberOfLines={1}>
                    {budget.linkedCategoryName}
                  </Text>
                </View>

                <View style={s.statProgressSection}>
                  <View style={[s.progressTrack, { backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7' }]}>
                    <View
                      style={[s.progressFill, { width: `${progress}%`, backgroundColor: budget.color }]}
                    />
                  </View>

                  <View style={s.statAmountRow}>
                    <Text style={[s.statRemainingText, { color: colors.text }]}>
                      Rs {remaining.toLocaleString()}
                    </Text>
                    <Text style={[s.statPercentText, { color: colors.textSecondary }]}>
                      {Math.round(progress)}%
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

// ─── Action Belt ─────────────────────────────────────────────────────────

function ActionBelt() {
  const router = useRouter();
  const { colors } = useThemeStore();
  const actions = [
    {
      label: 'Spend',
      icon: <Ionicons name="remove-outline" size={18} color={colors.beltText} />,
      route: '/add-transaction',
      type: 'expense',
    },
    {
      label: 'Receive',
      icon: <Ionicons name="arrow-down-outline" size={15} color={colors.beltText} />,
      route: '/add-transaction',
      type: 'income',
    },
    {
      label: 'Add Budget',
      icon: <Ionicons name="add-outline" size={18} color={colors.beltText} />,
      route: '/set-budget',
    },
  ];

  return (
    <View style={s.beltOuter}>
      <View style={s.beltRow}>
        {actions.map(a => (
          <BeltButton
            key={a.label}
            label={a.label}
            icon={a.icon}
            onPress={() => {
              if (a.route) {
                router.push({ pathname: a.route as any, params: a.type ? { type: a.type } : {} });
              }
            }}
          />
        ))}
      </View>
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────

export default function HomeScreen() {
  const router = useRouter();
  const { transactions, isFullLoaded } = useTransactions();
  const { isDark, colors } = useThemeStore();
  const [pinnedHeaderH, setPinnedHeaderH] = useState(180);
  const [activeFilter, setActiveFilter] = useState('All');
  const [hiddenCategories, setHiddenCategories] = useState<Set<string>>(new Set());
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);

  const onPinnedLayout = useCallback((event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height > 0) setPinnedHeaderH(height);
  }, []);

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

  const toggleCategoryFilter = useCallback((name: string) => {
    setHiddenCategories(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }, []);

  const filteredTransactions = useMemo(() => {
    let result = transactions;
    if (hiddenCategories.size > 0) {
      result = result.filter(tx => !hiddenCategories.has(tx.categoryName));
    }
    if (activeFilter !== 'All') {
      result = result.filter(tx => tx.type === activeFilter.toLowerCase());
    }
    return result;
  }, [transactions, hiddenCategories, activeFilter]);

  return (
    <View style={[s.root, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={[s.pinnedHeader, { backgroundColor: colors.bg }]} onLayout={onPinnedLayout}>
        <SafeAreaView>
          <View style={s.headerContentPadded}>
            <MainHeader
              actions={[{ icon: 'stats-chart-outline' }, { icon: 'card-outline' }]}
            />
            <BalanceCard />
          </View>
        </SafeAreaView>
      </View>

      <ScrollView
        style={[s.scroll, { marginTop: pinnedHeaderH }]}
        showsVerticalScrollIndicator={false}
        bounces
        contentContainerStyle={s.scrollContent}
        scrollEventThrottle={16}
        stickyHeaderIndices={[1]}
      >
        <View
          style={{
            zIndex: 1,
            marginHorizontal: 10,
            borderRadius: 20,
            overflow: 'hidden',
            paddingTop: 2,
            paddingBottom: 0,
            marginBottom: 0,
            marginTop: 0,
          }}
        >
          <StatCards />
        </View>

        <View style={[s.stickyBumper, { backgroundColor: colors.bg }]}>
          <View style={s.shadowWrapper}>
            <View style={[s.invertedCorner, { left: 0 }]}>
              <View style={[s.invertedCornerInner, { left: -24, borderColor: colors.beltBg }]} />
            </View>
            <View style={[s.invertedCorner, { right: 0 }]}>
              <View style={[s.invertedCornerInner, { left: -48, borderColor: colors.beltBg }]} />
            </View>

            <View style={[s.overlapSheet, { backgroundColor: colors.beltBg }]}>
              <ActionBelt />
            </View>
          </View>

          <View style={{ backgroundColor: colors.beltBg }}>
            <View style={[s.txSectionHeaderSticky, { backgroundColor: colors.bg }]}>
              <View style={s.txHeaderMain}>
                <Text style={[typography.headingLarge, { fontSize: 24, color: colors.text }]}>
                  Transactions
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                {FILTERS.map(f => {
                  const isActive = f === activeFilter;
                  return (
                    <TouchableOpacity
                      key={f}
                      onPress={() => setActiveFilter(f)}
                      activeOpacity={0.7}
                      style={[
                        s.filterPill,
                        { backgroundColor: colors.bg, borderColor: colors.border, borderWidth: 1 },
                        isActive && {
                          backgroundColor: colors.bg,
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

                {allCategoryNames.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setCategoryDropdownOpen(o => !o)}
                    activeOpacity={0.7}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 12,
                      backgroundColor: hiddenCategories.size > 0 ? colors.accent + '20' : colors.bg,
                      borderColor: hiddenCategories.size > 0 ? colors.accent : colors.border,
                      borderWidth: 1,
                    }}
                  >
                    <Ionicons
                      name="funnel-outline"
                      size={13}
                      color={hiddenCategories.size > 0 ? colors.accent : colors.textSecondary}
                    />
                    <Text
                      style={[
                        typography.caption,
                        {
                          color: hiddenCategories.size > 0 ? colors.accent : colors.textSecondary,
                          fontSize: 11,
                          fontFamily: hiddenCategories.size > 0 ? 'Inter_600SemiBold' : 'Inter_400Regular',
                        },
                      ]}
                    >
                      {hiddenCategories.size > 0
                        ? `${allCategoryNames.length - hiddenCategories.size}/${allCategoryNames.length}`
                        : 'Category'}
                    </Text>
                    <Ionicons
                      name={categoryDropdownOpen ? 'chevron-up' : 'chevron-down'}
                      size={10}
                      color={hiddenCategories.size > 0 ? colors.accent : colors.textTertiary}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </View>

        {/* Category filter dropdown */}
        {categoryDropdownOpen && allCategoryNames.length > 0 && (
          <View style={{ position: 'relative', height: 0, zIndex: 50 }}>
            <Pressable onPress={() => setCategoryDropdownOpen(false)} style={{ position: 'absolute', top: -1000, left: -1000, right: -1000, bottom: -1000 }} />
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
                  const hidden = hiddenCategories.has(name);
                  return (
                    <Pressable
                      key={name}
                      onPress={() => toggleCategoryFilter(name)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        opacity: hidden ? 0.5 : 1,
                      }}
                    >
                      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: categoryColors[name] || colors.text }} />
                      <Text
                        style={[
                          typography.caption,
                          {
                            flex: 1,
                            color: hidden ? colors.textTertiary : colors.text,
                            fontSize: 12,
                            fontFamily: hidden ? 'Inter_400Regular' : 'Inter_500Medium',
                            textDecorationLine: hidden ? 'line-through' : 'none',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {name}
                      </Text>
                      <Ionicons
                        name={hidden ? 'eye-off-outline' : 'eye-outline'}
                        size={14}
                        color={hidden ? colors.textTertiary : colors.textSecondary}
                      />
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        )}

        <View style={[s.txListBody, { backgroundColor: colors.bg }]}>
          {!isFullLoaded ? (
            <View style={{ paddingTop: 20, alignItems: 'center' }}>
              <Text style={[typography.caption, { color: colors.textTertiary, fontSize: 12 }]}>
                Loading transactions…
              </Text>
            </View>
          ) : (
            <TransactionList transactions={filteredTransactions} limit={20} showFilter={false} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1, zIndex: 10 },
  scrollContent: { paddingBottom: 40 },
  pinnedHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5 },
  headerContentPadded: { paddingHorizontal: 16, paddingBottom: 0, paddingTop: Platform.OS === 'web' ? 10 : 0 },
  balanceBlock: { marginBottom: 0, marginTop: 10 },
  balanceLabelText: { fontFamily: 'Inter_400Regular', fontSize: 16, letterSpacing: -1.2 },
  balanceAmountRow: { flexDirection: 'row', alignItems: 'baseline' },
  balanceInteger: { fontFamily: 'Inter_700Bold', fontSize: 48, fontWeight: '700', letterSpacing: -2, lineHeight: 56 },
  balanceDecimal: { fontFamily: 'Inter_400Regular', fontSize: 24, letterSpacing: -0.3, lineHeight: 56, marginLeft: 1 },
  miniBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  walletDot: { width: 8, height: 8, borderRadius: 4 },
  breakdownList: { marginTop: 8, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 6 },
  breakdownTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 3,
    paddingLeft: 4,
  },
  breakdownTxLeft: { flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 },
  breakdownTxName: { fontFamily: 'Inter_400Regular', fontSize: 12, flex: 1 },
  breakdownTxAmount: { fontFamily: 'Inter_500Medium', fontSize: 11, marginLeft: 8 },
  breakdownTotalBorder: { height: StyleSheet.hairlineWidth, marginVertical: 3 },
  breakdownTotalRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingVertical: 2 },
  breakdownTotalValue: { fontFamily: 'Inter_700Bold', fontSize: 13, letterSpacing: -0.3 },
  breakdownEmptyText: { fontFamily: 'Inter_400Regular', fontSize: 11, textAlign: 'center', paddingVertical: 6, opacity: 0.7 },
  estimatedBorder: { height: StyleSheet.hairlineWidth, marginTop: 4, marginBottom: 3 },
  estimatedRow: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 6, paddingVertical: 10 },
  estimatedLabel: { fontFamily: 'Inter_400Regular', fontSize: 11 },
  estimatedValue: { fontFamily: 'Inter_700Bold', fontSize: 13, letterSpacing: -0.3 },

  statScroll: { gap: 6, paddingHorizontal: 0, paddingBottom: 0, paddingTop: 12 },
  statCard: { width: 130, height: 130, borderRadius: 18, borderWidth: 0.07, padding: 0.7 },
  statCardInner: { flex: 1, borderRadius: 18, borderWidth: 1, padding: 10, justifyContent: 'space-between' },
  statCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statIconBox: { width: 30, height: 30, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  statContent: { marginTop: 0 },
  statCardTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 13, letterSpacing: -0.3 },
  statCardSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 0 },
  statProgressSection: { marginTop: 2 },
  progressTrack: { width: '100%', height: 4, borderRadius: 2, overflow: 'hidden', marginBottom: 5 },
  progressFill: { height: '100%', borderRadius: 2 },
  statAmountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statRemainingText: { fontFamily: 'Inter_600SemiBold', fontSize: 11, letterSpacing: -0.8 },
  statPercentText: { fontFamily: 'Inter_700Bold', fontSize: 11 },

  stickyBumper: { backgroundColor: 'transparent', overflow: 'visible', zIndex: 20, paddingTop: 24 },
  shadowWrapper: { backgroundColor: 'transparent', overflow: 'visible' },
  invertedCorner: { position: 'absolute', top: -24, width: 24, height: 24, backgroundColor: 'transparent', overflow: 'hidden' },
  invertedCornerInner: { position: 'absolute', top: -48, width: 96, height: 96, borderRadius: 48, borderWidth: 24, backgroundColor: 'transparent' },
  overlapSheet: { overflow: 'hidden' },
  beltOuter: { paddingVertical: 5 },
  beltRow: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center', paddingHorizontal: 14 },

  txSectionHeaderSticky: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 14, paddingTop: 20 },
  txHeaderMain: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  txListBody: { paddingHorizontal: 14, paddingBottom: 40, zIndex: 5 },
  filterPill: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 100 },
});
