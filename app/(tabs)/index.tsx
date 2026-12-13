import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  LayoutAnimation,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View
} from 'react-native';

import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { typography } from '@/constants/typography';
import { ActionPopup } from '../../components/action-popup';
import { useTxFormStore } from '../../store/txFormStore';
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

// ─── Minimal sparkline for the money cards ────────────────────────────────
function MiniSparkline({
  values,
  color,
  width = 150,
  height = 58,
}: {
  values: number[];
  color: string;
  width?: number;
  height?: number;
}) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(max - min, 1);
  const stepX = width / Math.max(values.length - 1, 1);
  const basePoints = values.map((value, i) => ({
    x: i * stepX,
    // The line always starts at the very bottom of the chart area.
    y: i === 0 ? height - 1 : height - ((value - min) / range) * (height - 8) - 4,
  }));

  // Smooth the line with a Catmull-Rom curve, sampled into many points.
  const points: { x: number; y: number }[] = [];
  const SAMPLES = 10;
  for (let i = 0; i < basePoints.length - 1; i++) {
    const p0 = basePoints[i - 1] || basePoints[i];
    const p1 = basePoints[i];
    const p2 = basePoints[i + 1];
    const p3 = basePoints[i + 2] || p2;
    for (let s = 0; s < SAMPLES; s++) {
      const t = s / SAMPLES;
      const t2 = t * t;
      const t3 = t2 * t;
      points.push({
        x:
          0.5 *
          (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y:
          0.5 *
          (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  points.push(basePoints[basePoints.length - 1]);

  const line = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;
  const gradientId = `spark-${color.replace(/[^a-zA-Z0-9]/g, '')}`;

  // Tapered ribbon: needle thin at both ends, thick in the middle.
  const maxHalf = 1.1;
  const edges = points.map((point, i) => {
    const t = points.length > 1 ? i / (points.length - 1) : 0.5;
    const half = maxHalf * Math.sin(Math.PI * t);
    const prev = points[i - 1] || point;
    const next = points[i + 1] || point;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    return { point, half, nx: -dy / len, ny: dx / len };
  });
  const topEdge = edges.map(
    e => `${(e.point.x + e.nx * e.half).toFixed(1)} ${(e.point.y + e.ny * e.half).toFixed(1)}`
  );
  const bottomEdge = edges
    .slice()
    .reverse()
    .map(e => `${(e.point.x - e.nx * e.half).toFixed(1)} ${(e.point.y - e.ny * e.half).toFixed(1)}`);
  const ribbon = `M ${topEdge[0]} L ${topEdge.slice(1).join(' L ')} L ${bottomEdge.join(' L ')} Z`;

  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.16" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d={area} fill={`url(#${gradientId})`} />
      <Path d={ribbon} fill={color} opacity={0.55} />
    </Svg>
  );
}

function BalanceCard() {
  const { transactions, totalBalance, pendingExpenses, pendingIncome, isFullLoaded } = useTransactions();
  const { colors, isDark } = useThemeStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [sparkWidth, setSparkWidth] = useState(0);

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

  // Totals and real-data series for the two inner cards.
  const { moneyIn, moneyOut, inSeries, outSeries, inMonth, outMonth } = useMemo(() => {
    const completed = transactions.filter(tx => !tx.status || tx.status === 'completed');
    const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

    let income = 0;
    let expense = 0;
    let incomeMonth = 0;
    let expenseMonth = 0;
    const incomeList: { time: number; amount: number }[] = [];
    const expenseList: { time: number; amount: number }[] = [];

    for (const tx of completed) {
      const amount = Number(tx.amount) || 0;
      const parsed = new Date(String(tx.date || ''));
      const time = Number.isNaN(parsed.getTime()) ? 0 : parsed.getTime();

      if (tx.type === 'income') {
        income += amount;
        incomeList.push({ time, amount });
        if (time >= monthAgo) incomeMonth += amount;
      } else {
        expense += amount;
        expenseList.push({ time, amount });
        if (time >= monthAgo) expenseMonth += amount;
      }
    }

    // Running total of the last 10 real transactions of each type.
    const toSeries = (list: { time: number; amount: number }[]) => {
      const sorted = [...list].sort((a, b) => a.time - b.time).slice(-10);
      if (sorted.length === 0) return [0, 0];
      let running = 0;
      const series = sorted.map(item => (running += item.amount));
      return series.length === 1 ? [0, series[0]] : series;
    };

    return {
      moneyIn: income,
      moneyOut: expense,
      inSeries: toSeries(incomeList),
      outSeries: toSeries(expenseList),
      inMonth: incomeMonth,
      outMonth: expenseMonth,
    };
  }, [transactions]);

  const money = (value: number) => Math.round(value).toLocaleString('en-IN');

  const innerCardColor = isDark ? '#232326' : '#F7F7FA';
  const innerCardBorder = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(17,17,17,0.04)';

  return (
    <View style={s.balanceBlock}>
      <Pressable
        onPress={toggleBreakdown}
        style={({ pressed }) => [
          s.balanceCard,
          // { backgroundColor: cardColor },
          pressed && canExpand && { opacity: 0.92 },
        ]}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start' }}>
          <View style={{ alignItems: 'center' }}>
            <Text
              style={[
                s.balanceCardLabel,
                { color: colors.textSecondary, textAlign: 'center' },
              ]}
            >
              Total Balance
            </Text>
            {isFullLoaded ? (
              <View style={[s.balanceCardAmountRow, { justifyContent: 'center' }]}>
                <Text style={[s.balanceCardCurrency, { color: colors.textSecondary }]}>Rs :</Text>
                <Text
                  style={[
                    s.balanceCardInteger,
                    { color: colors.text },
                    totalBalance < 0 && { color: colors.red },
                  ]}
                >
                  {totalBalance < 0 ? '-' : ''}{intPart}
                </Text>
                <Text
                  style={[
                    s.balanceCardDecimal,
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
              <View
                style={{
                  flexDirection: 'row',
                  gap: 16,
                  marginTop: 6,
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                }}
              >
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
        </View>

        {
          <View
            style={[s.moneyRow, { marginTop: 16 }]}
            onLayout={event =>
              setSparkWidth(Math.max(0, (event.nativeEvent.layout.width - 10) / 2))
            }
          >
              <View
                style={[
                  s.moneyCard,
                  { backgroundColor: innerCardColor, borderColor: innerCardBorder },
                ]}
              >
                <Text style={[s.moneyTitle, { color: colors.textSecondary }]}>Money In</Text>
                <View style={s.moneySpark}>
                  <MiniSparkline
                    values={inSeries}
                    color={colors.green}
                    width={sparkWidth ? sparkWidth * 0.35 : 52}
                  />
                </View>
                <Text
                  style={[s.moneyValue, { color: colors.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {money(moneyIn)}
                </Text>
                <Text style={[s.moneyDelta, { color: colors.green }]} numberOfLines={1}>
                  +{money(inMonth)}
                </Text>
              </View>

              <View
                style={[
                  s.moneyCard,
                  { backgroundColor: innerCardColor, borderColor: innerCardBorder },
                ]}
              >
                <Text style={[s.moneyTitle, { color: colors.textSecondary }]}>Money Out</Text>
                <View style={s.moneySpark}>
                  <MiniSparkline
                    values={outSeries}
                    color={colors.red}
                    width={sparkWidth ? sparkWidth * 0.35 : 52}
                  />
                </View>
                <Text
                  style={[s.moneyValue, { color: colors.text }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {money(moneyOut)}
                </Text>
                <Text style={[s.moneyDelta, { color: colors.red }]} numberOfLines={1}>
                  -{money(outMonth)}
                </Text>
              </View>
            </View>
        }
      </Pressable>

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
  );
}

// ─── Filter row (used in the list and in the pinned header) ──────────────

function FilterRow({
  activeFilter,
  onSelect,
  onOpenFilters,
  categoryCount,
  filterActive,
  buttonRef,
}: {
  activeFilter: string;
  onSelect: (value: string) => void;
  onOpenFilters: () => void;
  categoryCount: number;
  filterActive: boolean;
  buttonRef: React.RefObject<View | null>;
}) {
  const { isDark, colors } = useThemeStore();
  const activeBg = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(17,17,17,0.14)';
  const rim = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,17,0.08)';

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {FILTERS.map(f => {
        const isActive = f === activeFilter;
        return (
          <TouchableOpacity
            key={f}
            onPress={() => onSelect(f)}
            activeOpacity={0.85}
            style={[
              s.filterPill,
              {
                borderColor: rim,
                backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(17,17,17,0.04)',
              },
            ]}
          >
            {isActive && (
              <View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, s.filterActiveFill, { backgroundColor: activeBg }]}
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

      {categoryCount > 0 && (
        <View ref={buttonRef} collapsable={false} style={s.categoryPill}>
          <GlassIconButton
            name="filter"
            active={filterActive}
            size={40}
            iconSize={18}
            accessibilityLabel="Filter categories"
            onPress={onOpenFilters}
          />
        </View>
      )}
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────

export default function HomeScreen() {
  const { transactions, totalBalance, isFullLoaded, deleteTransaction } = useTransactions();
  const totalAbs = Math.abs(totalBalance).toFixed(2);
  const [totalIntRaw, totalDec] = totalAbs.split('.');
  const totalInt = totalIntRaw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const { isDark, colors } = useThemeStore();
  const insets = useSafeAreaInsets();
  const [menuTx, setMenuTx] = useState<Transaction | null>(null);
  const scrollY = useRef(new Animated.Value(0)).current;
  // Collapse is a one-shot animation, not a scroll-driven value. A value that
  // follows the scroll makes the shrinking header fight the scroll (shaking).
  const collapseProgress = useRef(new Animated.Value(0)).current;
  const isCollapsedRef = useRef(false);
  const glassRim = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,17,0.08)';
  const [activeFilter, setActiveFilter] = useState('All');
  const [hiddenCategories, setHiddenCategories] = useState<Set<string>>(new Set());
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [dropdownAnchor, setDropdownAnchor] = useState<{ top: number; right: number } | null>(null);
  const filterBtnRef = useRef<View>(null);
  const compactFilterBtnRef = useRef<View>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const visibleCountRef = useRef(visibleCount);
  const lastLoadAtRef = useRef(0);
  visibleCountRef.current = visibleCount;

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

  const openCategoryDropdown = useCallback((target?: React.RefObject<View | null>) => {
    const node = (target ?? filterBtnRef).current;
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

      // Snap the header: collapse after 50 px, open again near the top.
      const y = contentOffset.y;
      if (!isCollapsedRef.current && y > 50) {
        isCollapsedRef.current = true;
        setCollapsed(true);
        Animated.timing(collapseProgress, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }).start();
      } else if (isCollapsedRef.current && y < 12) {
        isCollapsedRef.current = false;
        setCollapsed(false);
        Animated.timing(collapseProgress, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }).start();
      }

      if (distanceFromBottom > 480) return;
      if (visibleCountRef.current >= filteredTransactions.length) return;

      const now = Date.now();
      if (now - lastLoadAtRef.current < 320) return;
      lastLoadAtRef.current = now;

      setVisibleCount(count =>
        Math.min(count + PAGE_SIZE, filteredTransactions.length)
      );
    },
    [collapseProgress, filteredTransactions.length]
  );

  return (
    <View style={[s.root, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <Animated.ScrollView
        style={[s.scroll, { marginTop: insets.top }]}
        showsVerticalScrollIndicator={false}
        bounces
        contentContainerStyle={s.scrollContent}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false, listener: handleScroll }
        )}
        removeClippedSubviews={Platform.OS === 'android'}
      >
        {/* Title, balance and filters scroll with the list. */}
        <View style={[s.scrollHeader, { backgroundColor: colors.bg }]}>
          <View style={s.headerContentPadded}>
            <MainHeader />
          </View>
        </View>

        <View style={[s.stickyHeaderBlock, { backgroundColor: colors.bg }]}>
          <View style={s.headerContentPadded}>
            <BalanceCard />
          </View>
          <View style={s.txSectionHeaderSticky}>
            <FilterRow
              activeFilter={activeFilter}
              onSelect={setActiveFilter}
              onOpenFilters={() => openCategoryDropdown(filterBtnRef)}
              categoryCount={allCategoryNames.length}
              filterActive={hiddenCategories.size > 0}
              buttonRef={filterBtnRef}
            />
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
      </Animated.ScrollView>

      {/* Pinned header: total on the left + filters. Fades in once you scroll. */}
      <Animated.View
        pointerEvents={collapsed ? 'box-none' : 'none'}
        style={[
          s.compactHeader,
          {
            backgroundColor: colors.bg,
            paddingTop: insets.top,
            opacity: collapseProgress,
            transform: [
              {
                translateY: collapseProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-12, 0],
                }),
              },
            ],
          },
        ]}
      >
        <View style={[s.headerContentPadded, s.compactTotal, { paddingHorizontal: 14 }]}>
          <Text style={[s.balanceCardCurrency, { color: colors.textSecondary }]}>Rs :</Text>
          <Text style={[s.balanceCardInteger, { color: colors.text }]}>
            {totalBalance < 0 ? '-' : ''}{totalInt}
          </Text>
          <Text style={[s.balanceCardDecimal, { color: colors.textSecondary }]}>.{totalDec}</Text>
        </View>
        <View style={[s.txSectionHeaderSticky, { paddingTop: 2 }]}>
          <FilterRow
            activeFilter={activeFilter}
            onSelect={setActiveFilter}
            onOpenFilters={() => openCategoryDropdown(compactFilterBtnRef)}
            categoryCount={allCategoryNames.length}
            filterActive={hiddenCategories.size > 0}
            buttonRef={compactFilterBtnRef}
          />
        </View>
      </Animated.View>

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
                intensity={isDark ? 45 : 35}
                tint={isDark ? 'dark' : 'light'}
                blurReductionFactor={2}
                experimentalBlurMethod="dimezisBlurView"
                style={[StyleSheet.absoluteFill, s.dropdownGlass]}
              />
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.dropdownRim, { borderColor: glassRim }]} />

              {hiddenCategories.size > 0 && (
                <Pressable onPress={() => setHiddenCategories(new Set())} hitSlop={8} style={s.dropdownShowAll}>
                  <Text style={{ color: colors.primary, fontSize: 12, fontFamily: 'Inter_600SemiBold' }}>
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
          useTxFormStore.getState().open(id);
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
  scrollHeader: {},
  stickyHeaderBlock: { zIndex: 10 },
  compactHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20, paddingBottom: 4 },
  compactTotal: { flexDirection: 'row', alignItems: 'baseline', gap: 4, paddingBottom: 6, paddingTop: 4 },
  pinnedHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5 },
  headerContentPadded: { paddingHorizontal: 16, paddingBottom: 0, paddingTop: Platform.OS === 'web' ? 10 : 0 },
  balanceBlock: { marginBottom: 0, marginTop: 10 },
  balanceCard: {
    borderRadius: 28,
  },
  balanceCardLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  balanceCardAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    marginTop: 2,
  },
  balanceCardInteger: {
    fontFamily: 'Inter_700Bold',
    fontSize: 40,
    letterSpacing: -1.6,
    lineHeight: 48,
  },
  balanceCardDecimal: {
    fontFamily: 'Inter_400Regular',
    fontSize: 22,
    letterSpacing: -0.4,
    lineHeight: 48,
    marginLeft: 1,
  },
  balanceCardCurrency: {
    fontFamily: 'Inter_500Medium',
    fontSize: 20,
    letterSpacing: -0.4,
    lineHeight: 48,
    marginRight: 4,
  },
  moneyRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  moneyCard: {
    flex: 1,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
  },
  moneyTitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    letterSpacing: -0.1,
  },
  moneySpark: { position: 'absolute', right: 0, bottom: 14 },
  moneyValue: {
    fontFamily: 'Inter_400Regular',
    fontSize: 21,
    letterSpacing: -0.8,
    marginTop: 10,
  },
  moneyDelta: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    letterSpacing: -0.1,
    marginTop: 2,
  },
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

  txSectionHeaderSticky: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 4 },
  txHeaderMain: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  txListBody: { paddingHorizontal: 14, paddingBottom: 40 },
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
