import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Image,
  LayoutAnimation,
  LayoutChangeEvent,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View
} from 'react-native';

import { typography } from '@/constants/typography';
import { useRouter } from 'expo-router';
import { ActionPopup } from '../../components/action-popup';
import { CategoryIcon } from '../../components/category-icon';
import { MainHeader } from '../../components/main-header';
import { TransactionList } from '../../components/transaction-list';
import { AppIcon } from '../../components/ui/app-icon';
import { GlassIconButton } from '../../components/ui/glass-icon-button';
import { useThemeStore } from '../../store/themeStore';
import { Transaction, useTransactions } from '../../store/transactionStore';

const SCREEN_W = Dimensions.get('window').width;

const FILTERS = ['All', 'Expense', 'Income'];
const PAGE_SIZE = 30;

// ─── Balance Card (Wallet-Aware) ─────────────────────────────────────────

// Android LayoutAnimation setup
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

function BalanceCard() {
  const { transactions, totalBalance, pendingExpenses, pendingIncome, isFullLoaded } = useTransactions();
  const { colors } = useThemeStore();
  const [isExpanded, setIsExpanded] = useState(false);

  const toggleBreakdown = useCallback(() => {
    if (!isFullLoaded) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(prev => !prev);
  }, [isFullLoaded]);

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

  const canExpand = isFullLoaded;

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
            {isFullLoaded ? (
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
            ) : (
              <View style={[s.balanceSkeleton, { backgroundColor: colors.border }]} />
            )}

            {/* Pending + Scheduled rows — one row with expense/income icons */}
            {isFullLoaded && (pendingExpenses > 0 || pendingIncome > 0 || scheduledExpenseTxs.length > 0 || scheduledIncomeTxs.length > 0) && (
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
        {isFullLoaded && isExpanded && (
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
                      <CategoryIcon name={tx.categoryIcon} size={11} color={tx.categoryColor} style={{ marginRight: 2 }} />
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
                      <CategoryIcon name={tx.categoryIcon} size={11} color={tx.categoryColor} style={{ marginRight: 2 }} />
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

// ─── Main Screen ─────────────────────────────────────────────────────────

export default function HomeScreen() {
  const { transactions, isFullLoaded, deleteTransaction } = useTransactions();
  const { isDark, colors } = useThemeStore();
  const router = useRouter();
  const [menuTx, setMenuTx] = useState<Transaction | null>(null);
  const glassActiveBg = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(17,17,17,0.14)';
  const glassRim = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,17,0.08)';
  const [pinnedHeaderH, setPinnedHeaderH] = useState(180);
  const [activeFilter, setActiveFilter] = useState('All');
  const [hiddenCategories, setHiddenCategories] = useState<Set<string>>(new Set());
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [dropdownAnchor, setDropdownAnchor] = useState<{ top: number; right: number } | null>(null);
  const filterBtnRef = useRef<View>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visibleCountRef = useRef(visibleCount);
  const lastLoadAtRef = useRef(0);
  visibleCountRef.current = visibleCount;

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

  const categoryIcons = useMemo(() => {
    const map: Record<string, string> = {};
    transactions.forEach(tx => {
      if (tx.categoryName && tx.categoryIcon && !map[tx.categoryName]) {
        map[tx.categoryName] = tx.categoryIcon;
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

  const openCategoryDropdown = useCallback(() => {
    const node = filterBtnRef.current;
    if (!node) {
      setCategoryDropdownOpen(true);
      return;
    }
    node.measureInWindow((x, y, width, height) => {
      setDropdownAnchor({
        top: y + height + 8,
        right: Math.max(12, SCREEN_W - (x + width)),
      });
      setCategoryDropdownOpen(true);
    });
  }, []);

  const closeCategoryDropdown = useCallback(() => {
    setCategoryDropdownOpen(false);
    setDropdownAnchor(null);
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

  const visibleTransactions = useMemo(
    () => filteredTransactions.slice(0, visibleCount),
    [filteredTransactions, visibleCount]
  );

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    lastLoadAtRef.current = 0;
  }, [activeFilter, hiddenCategories]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
      const distanceFromBottom =
        contentSize.height - (layoutMeasurement.height + contentOffset.y);

      if (distanceFromBottom > 480) return;
      if (visibleCountRef.current >= filteredTransactions.length) return;

      const now = Date.now();
      if (now - lastLoadAtRef.current < 320) return;
      lastLoadAtRef.current = now;

      setVisibleCount(count =>
        Math.min(count + PAGE_SIZE, filteredTransactions.length)
      );
    },
    [filteredTransactions.length]
  );

  return (
    <View style={[s.root, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={[s.pinnedHeader, { backgroundColor: colors.bg }]} onLayout={onPinnedLayout}>
        <SafeAreaView>
          <View style={s.headerContentPadded}>
            <MainHeader />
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
        onScroll={handleScroll}
        removeClippedSubviews={Platform.OS === 'android'}
        stickyHeaderIndices={[0]}
      >
        <View style={[s.txSectionHeaderSticky, { backgroundColor: 'transparent' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            {FILTERS.map(f => {
              const isActive = f === activeFilter;
              return (
                <TouchableOpacity
                  key={f}
                  onPress={() => setActiveFilter(f)}
                  activeOpacity={0.85}
                  style={[s.filterPill, { borderColor: glassRim }]}
                >
                  <BlurView
                    intensity={isDark ? 30 : 20}
                    tint={isDark ? 'dark' : 'light'}
                    blurReductionFactor={2}
                    experimentalBlurMethod="dimezisBlurView"
                    style={[StyleSheet.absoluteFill, s.filterGlass]}
                  />
                  {isActive && (
                    <View
                      pointerEvents="none"
                      style={[
                        StyleSheet.absoluteFill,
                        s.filterActiveFill,
                        { backgroundColor: glassActiveBg },
                      ]}
                    />
                  )}
                  <Text
                    style={[
                      isActive ? typography.filterActive : typography.filterInactive,
                      { color: isActive ? colors.text : colors.textSecondary, fontSize: 14 },
                    ]}
                  >
                    {f}
                  </Text>
                </TouchableOpacity>
              );
            })}

            {allCategoryNames.length > 0 && (

              <View ref={filterBtnRef} collapsable={false} style={s.categoryPill}>
                <BlurView
                  intensity={isDark ? 30 : 20}
                  tint={isDark ? 'dark' : 'light'}
                  blurReductionFactor={2}
                  experimentalBlurMethod="dimezisBlurView"
                  style={[StyleSheet.absoluteFill, s.filterGlass]}
                />
                <GlassIconButton
                  name="filter"
                  active={hiddenCategories.size > 0}
                  size={40}
                  iconSize={18}
                  accessibilityLabel="Filter categories"
                  onPress={openCategoryDropdown}
                />
              </View>
            )}
          </View>
        </View>

        <View style={[s.txListBody, { backgroundColor: colors.bg }]}>
          {!isFullLoaded ? (
            <View style={{ paddingTop: 20, alignItems: 'center' }}>
              <Text style={[typography.caption, { color: colors.textTertiary, fontSize: 12 }]}>
                Loading transactions…
              </Text>
            </View>
          ) : (
            <TransactionList
              transactions={visibleTransactions}
              showFilter={false}
              onLongPressItem={item => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
                setMenuTx(item);
              }}
            />
          )}

          {isFullLoaded && filteredTransactions.length > visibleCount && (
            <View style={{ paddingTop: 16, paddingBottom: 8, alignItems: 'center' }}>
              <Text style={[typography.caption, { color: colors.textTertiary, fontSize: 12 }]}>
                Loading more…
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {categoryDropdownOpen && allCategoryNames.length > 0 && (
        <Modal
          transparent
          visible
          animationType="fade"
          statusBarTranslucent
          onRequestClose={closeCategoryDropdown}
        >
          <Pressable style={s.dropdownBackdrop} onPress={closeCategoryDropdown}>
            <Pressable
              onPress={event => event.stopPropagation()}
              style={[
                s.dropdownPanel,
                {
                  top: dropdownAnchor?.top ?? 140,
                  right: dropdownAnchor?.right ?? 16,
                  borderColor: glassRim,
                },
              ]}
            >
              <BlurView
                pointerEvents="none"
                intensity={isDark ? 30 : 20}
                tint={isDark ? 'dark' : 'light'}
                blurReductionFactor={2}
                experimentalBlurMethod="dimezisBlurView"
                style={[StyleSheet.absoluteFill, s.dropdownGlass]}
              />
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.dropdownRim, { borderColor: glassRim }]} />

              {hiddenCategories.size > 0 && (
                <Pressable onPress={() => setHiddenCategories(new Set())} hitSlop={8} style={s.dropdownShowAll}>
                  <Text style={{ color: colors.accent, fontSize: 12, fontFamily: 'Inter_600SemiBold' }}>
                    Show all
                  </Text>
                </Pressable>
              )}

              <ScrollView style={[s.dropdownList, { zIndex: 1 }]} showsVerticalScrollIndicator={false}>
                {allCategoryNames.map(name => {
                  const hidden = hiddenCategories.has(name);
                  return (
                    <Pressable
                      key={name}
                      onPress={() => toggleCategoryFilter(name)}
                      style={s.dropdownRow}
                    >
                      <CategoryIcon
                        name={categoryIcons[name] || 'tag-outline'}
                        size={23}
                        color={categoryColors[name] || colors.text}
                      />
                      <Text
                        style={[
                          {
                            flex: 1,
                            fontFamily: 'Inter_400Regular',
                            fontSize: 14,
                            letterSpacing: -0.1,
                            lineHeight: 18,
                            color: hidden ? colors.textTertiary : colors.text,
                            textDecorationLine: hidden ? 'line-through' : 'none',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {name}
                      </Text>
                      {!hidden && (
                        <AppIcon name="check" size={24} color={colors.text} strokeWidth={1} />
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>
      )}

      <ActionPopup
        visible={!!menuTx}
        onClose={() => setMenuTx(null)}
        icon={
          menuTx ? (
            <View
              style={[
                s.txMenuIcon,
                { backgroundColor: `${menuTx.categoryColor || colors.accent}1F` },
              ]}
            >
              <CategoryIcon
                name={menuTx.categoryIcon}
                size={30}
                color={menuTx.categoryColor || colors.accent}
              />
            </View>
          ) : null
        }
        title={menuTx?.name || ''}
        subtitle={menuTx ? `${menuTx.categoryName} · ${menuTx.time}` : undefined}
        onEdit={() => {
          if (!menuTx) return;
          const id = menuTx.id;
          setMenuTx(null);
          router.push({ pathname: '/add-transaction', params: { editId: id } });
        }}
        onDelete={() => {
          if (!menuTx) return;
          const id = menuTx.id;
          setMenuTx(null);
          deleteTransaction(id);
        }}
      />
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: { flex: 1 },
  txMenuIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1, zIndex: 10 },
  scrollContent: { paddingBottom: 120 },
  pinnedHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5 },
  headerContentPadded: { paddingHorizontal: 16, paddingBottom: 0, paddingTop: Platform.OS === 'web' ? 10 : 0 },
  balanceBlock: { marginBottom: 0, marginTop: 10 },
  balanceLabelText: { fontFamily: 'Inter_400Regular', fontSize: 16, letterSpacing: -1.2 },
  balanceAmountRow: { flexDirection: 'row', alignItems: 'baseline' },
  balanceSkeleton: { width: 170, height: 46, borderRadius: 12, marginTop: 6, marginBottom: 8, opacity: 0.7 },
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
  filterGlass: { borderRadius: 100, overflow: 'hidden' },
  filterActiveFill: { borderRadius: 100 },
  filterPill: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 100,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryPill: { marginLeft: 'auto' },
  dropdownBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.12)' },
  dropdownPanel: {
    position: 'absolute',
    width: 218,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 12,
  },
  dropdownGlass: { borderRadius: 26, overflow: 'hidden' },
  dropdownRim: { borderRadius: 26, borderWidth: StyleSheet.hairlineWidth },
  dropdownShowAll: { alignItems: 'flex-end', paddingHorizontal: 14, paddingBottom: 4 },
  dropdownList: { maxHeight: 300 },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
});
