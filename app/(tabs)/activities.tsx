import { typography } from '@/constants/typography';
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
dayjs.extend(customParseFormat);

import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { PieChart } from 'react-native-gifted-charts';
import Svg, { Circle, Defs, LinearGradient, Path, Stop, Line as SvgLine, Text as SvgText } from 'react-native-svg';
import { MainHeader } from '../../components/main-header';
import { AppIcon } from '../../components/ui/app-icon';
import { GlassIconButton } from '../../components/ui/glass-icon-button';
import { useThemeStore } from '../../store/themeStore';
import { useTransactions } from '../../store/transactionStore';

// ─── Custom Bicolor Area Chart ────────────────────────────────────────────────
interface ChartPoint {
  value: number;
  label?: string;
  name?: string;
  date?: string;
  txType?: 'income' | 'expense';
  categoryName?: string;
  categoryColor?: string;
  amount?: number;
}

interface BicolorAreaChartProps {
  data: ChartPoint[];
  green: string;
  red: string;
  textColor: string;
  separatorColor: string;
  isDark: boolean;
  colors: any;
  zoomLevel: number;
  onZoomChange?: (z: number) => void;
}

function BicolorAreaChart({
  data,
  green,
  red,
  textColor,
  separatorColor,
  isDark,
  colors,
  zoomLevel = 1,
  onZoomChange,
}: BicolorAreaChartProps) {
  const [containerWidth, setContainerWidth] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [scrollX, setScrollX] = useState(0);
  const chartScrollRef = React.useRef<ScrollView>(null);

  const PAD_TOP = 12;
  const PAD_BOTTOM = 18;
  const HEIGHT = 190;
  const TIMELINE_H = 30;
  const chartH = HEIGHT - PAD_TOP - PAD_BOTTOM;

  // Expand chart width based on zoom level (each data point: 8px * zoomLevel minimum spacing)
  const BASE_SPACING = 8;
  const pointSpacing = BASE_SPACING * Math.max(zoomLevel, 0.3);
  const dataLen = Math.max(data.length, 2);
  const expandedW = Math.max(containerWidth, (dataLen - 1) * pointSpacing);

  const values = data.map(d => d.value);
  const maxPos = Math.max(...values, 0);
  const minNeg = Math.min(...values, 0);
  const absMax = Math.max(maxPos, Math.abs(minNeg), 1);

  const zeroY = PAD_TOP + (absMax / (absMax * 2)) * chartH;
  const pixPerUnit = chartH / (absMax * 2);

  const getX = (i: number) => (i / (dataLen - 1)) * expandedW;
  const getY = (v: number) => zeroY - v * pixPerUnit;

  type Pt = { x: number; y: number };
  type Seg = { pts: Pt[]; positive: boolean };
  const segments: Seg[] = [];
  let cur: Pt[] = [{ x: getX(0), y: getY(values[0]) }];
  let curPositive = values[0] >= 0;

  for (let i = 0; i < data.length - 1; i++) {
    const v1 = values[i], v2 = values[i + 1];
    const x1 = getX(i), x2 = getX(i + 1);

    if ((v1 >= 0 && v2 < 0) || (v1 < 0 && v2 >= 0)) {
      const t = v1 / (v1 - v2);
      const crossX = x1 + t * (x2 - x1);
      cur.push({ x: crossX, y: zeroY });
      segments.push({ pts: cur, positive: curPositive });
      curPositive = v2 >= 0;
      cur = [{ x: crossX, y: zeroY }, { x: x2, y: getY(v2) }];
    } else {
      cur.push({ x: x2, y: getY(v2) });
    }
  }
  segments.push({ pts: cur, positive: curPositive });

  const areaPath = (pts: Pt[]) => {
    if (pts.length < 2) return '';
    const start = pts[0], end = pts[pts.length - 1];
    let d = `M ${start.x} ${zeroY}`;
    pts.forEach(p => { d += ` L ${p.x} ${p.y}`; });
    d += ` L ${end.x} ${zeroY} Z`;
    return d;
  };

  const linePath = (pts: Pt[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  const step = Math.ceil(absMax / 4 / 10) * 10 || 10;
  const yRefs: { v: number; y: number }[] = [];
  for (let v = step; v <= absMax; v += step) {
    yRefs.push({ v, y: getY(v) });
    yRefs.push({ v: -v, y: getY(-v) });
  }

  const dismissTooltip = useCallback(() => setSelectedIdx(null), []);

  const selPt = selectedIdx !== null ? data[selectedIdx] : null;
  const selX = selectedIdx !== null ? getX(selectedIdx) : 0;
  const selY = selectedIdx !== null ? getY(data[selectedIdx].value) : 0;
  const tooltipAbove = selY > HEIGHT / 2;

  // Pinch-to-zoom via gesture handler
  const pinchGestureRef = useRef({ initialZoom: zoomLevel });
  const pinchGesture = useMemo(() => Gesture.Pinch()
    .onStart(() => {
      pinchGestureRef.current.initialZoom = zoomLevel;
    })
    .onUpdate((event) => {
      const z = Math.max(0.3, Math.min(2, Math.round(pinchGestureRef.current.initialZoom * event.scale * 10) / 10));
      onZoomChange?.(z);
    }), [onZoomChange]);

  return (
    <GestureDetector gesture={pinchGesture}>
      <View style={{ position: 'relative', width: '100%' }}>
        <View onLayout={e => setContainerWidth(e.nativeEvent.layout.width)} style={{ width: '100%' }}>
          {containerWidth > 0 && (
            <ScrollView
              ref={chartScrollRef}
              horizontal
              showsHorizontalScrollIndicator={true}
              onScroll={e => setScrollX(e.nativeEvent.contentOffset.x)}
              scrollEventThrottle={16}
              onContentSizeChange={(w) => {
                // Auto-scroll to end (latest data) on mount/range change
                if (w > containerWidth) {
                  chartScrollRef.current?.scrollToEnd({ animated: false });
                }
              }}
            >
              <Svg width={expandedW} height={HEIGHT}>
                <Defs>
                  <LinearGradient id="grad_pos" x1="0" y1={PAD_TOP} x2="0" y2={zeroY} gradientUnits="userSpaceOnUse">
                    <Stop offset="0" stopColor={green} stopOpacity="0.3" />
                    <Stop offset="1" stopColor={green} stopOpacity="0.02" />
                  </LinearGradient>
                  <LinearGradient id="grad_neg" x1="0" y1={zeroY} x2="0" y2={HEIGHT - PAD_BOTTOM} gradientUnits="userSpaceOnUse">
                    <Stop offset="0" stopColor={red} stopOpacity="0.02" />
                    <Stop offset="1" stopColor={red} stopOpacity="0.3" />
                  </LinearGradient>
                </Defs>

                {yRefs.map(({ v, y }) => (
                  <SvgLine key={`ref-${v}`} x1={0} y1={y} x2={expandedW} y2={y} stroke={separatorColor} strokeWidth={0.5} strokeDasharray="4,4" opacity={0.3} />
                ))}

                <SvgLine x1={0} y1={zeroY} x2={expandedW} y2={zeroY} stroke={separatorColor} strokeWidth={0.8} opacity={0.6} />

                {segments.map((seg, i) => (
                  <Path key={`area-${i}`} d={areaPath(seg.pts)} fill={`url(#${seg.positive ? 'grad_pos' : 'grad_neg'})`} stroke="none" />
                ))}

                {segments.map((seg, i) => (
                  <Path key={`line-${i}`} d={linePath(seg.pts)} fill="none" stroke={seg.positive ? green : red} strokeWidth={1.2} strokeLinecap="round" strokeLinejoin="round" />
                ))}

                {data.map((d, i) => (
                  <Circle key={`dot-${i}`} cx={getX(i)} cy={getY(d.value)} r={i === 0 ? 0 : 2} fill={d.value >= 0.002 ? green : (d.value < 0 ? red : textColor)} stroke={isDark ? '#1C1C1E' : '#FFFFFF'} strokeWidth={0.5} />
                ))}

                {/* Touchable hit areas for each data point */}
                {data.map((d, i) => (
                  <Circle
                    key={`hit-${i}`}
                    cx={getX(i)}
                    cy={getY(d.value)}
                    r={12}
                    fill="transparent"
                    onPress={() => {
                      if (d.txType || i === 0) {
                        setSelectedIdx(selectedIdx === i ? null : i);
                      }
                    }}
                  />
                ))}

                {/* Highlight ring on selected point */}
                {selectedIdx !== null && (
                  <Circle
                    cx={selX}
                    cy={selY}
                    r={5}
                    fill="none"
                    stroke={data[selectedIdx].value >= 0 ? green : red}
                    strokeWidth={2}
                    opacity={0.8}
                  />
                )}

                {/* X-axis date labels */}
                {data.length > 1 && (() => {
                  const labelCount = Math.min(6, data.length);
                  const step = Math.max(1, Math.floor((data.length - 1) / (labelCount - 1)));
                  const labelIndices: number[] = [];
                  for (let i = 0; i < data.length; i += step) {
                    labelIndices.push(i);
                  }
                  // Always include last index
                  if (labelIndices[labelIndices.length - 1] !== data.length - 1) {
                    labelIndices[labelIndices.length - 1] = data.length - 1;
                  }
                  return labelIndices.map((idx) => {
                    const pt = data[idx];
                    if (!pt || !pt.date) return null;
                    const parsed = dayjs(pt.date, ['MMM D, YYYY', 'YYYY-MM-DD', 'MMM DD, YYYY']);
                    const label = parsed.isValid() ? parsed.format('MMM D') : pt.date.slice(0, 6);
                    return (
                      <SvgText
                        key={`xlabel-${idx}`}
                        x={getX(idx)}
                        y={HEIGHT - 4}
                        fill={textColor}
                        fontSize={7}
                        fontFamily="Inter_400Regular"
                        textAnchor="middle"
                        opacity={0.45}
                      >
                        {label}
                      </SvgText>
                    );
                  });
                })()}
              </Svg>
            </ScrollView>
          )}
        </View>

        {/* Timeline overview bar */}
        {containerWidth > 0 && data.length > 1 && (
          <View style={{ marginTop: 4, height: TIMELINE_H }}>
            <Svg width={containerWidth} height={TIMELINE_H}>
              {/* Full data as a compressed line */}
              {(() => {
                const tVals = values;
                const tMin = Math.min(...tVals, 0);
                const tMax = Math.max(...tVals, 0);
                const tRange = Math.max(tMax - tMin, 1);
                const tX = (i: number) => (i / Math.max(tVals.length - 1, 1)) * containerWidth;
                const tY = (v: number) => TIMELINE_H - ((v - tMin) / tRange) * (TIMELINE_H - 4) - 2;
                const line = tVals.map((v, i) => `${i === 0 ? 'M' : 'L'} ${tX(i)} ${tY(v)}`).join(' ');
                return (
                  <>
                    {/* Fill area under the line */}
                    <Path
                      d={`M 0 ${tY(0)} ${line} L ${tX(tVals.length - 1)} ${TIMELINE_H - 2} L 0 ${TIMELINE_H - 2} Z`}
                      fill={green}
                      opacity={0.08}
                    />
                    <Path d={line} fill="none" stroke={separatorColor} strokeWidth={1} opacity={0.4} />
                  </>
                );
              })()}

              {/* Visible region highlight */}
              {(() => {
                const totalW = expandedW;
                if (totalW <= containerWidth) return null;
                const visRatio = containerWidth / totalW;
                const startRatio = scrollX / totalW;
                const regW = visRatio * containerWidth;
                const regX = startRatio * containerWidth;
                return (
                  <>
                    <Path
                      d={`M ${regX} 0 L ${regX + regW} 0 L ${regX + regW} ${TIMELINE_H} L ${regX} ${TIMELINE_H} Z`}
                      fill={isDark ? '#FFFFFF' : '#1C1C1E'}
                      opacity={0.08}
                    />
                    {/* Left/right dimmed regions */}
                    {regX > 0 && (
                      <Path
                        d={`M 0 0 L ${regX} 0 L ${regX} ${TIMELINE_H} L 0 ${TIMELINE_H} Z`}
                        fill="#000"
                        opacity={isDark ? 0.2 : 0.06}
                      />
                    )}
                    {regX + regW < containerWidth && (
                      <Path
                        d={`M ${regX + regW} 0 L ${containerWidth} 0 L ${containerWidth} ${TIMELINE_H} L ${regX + regW} ${TIMELINE_H} Z`}
                        fill="#000"
                        opacity={isDark ? 0.2 : 0.06}
                      />
                    )}
                    {/* Border on visible region */}
                    <Path
                      d={`M ${regX} 0 L ${regX} ${TIMELINE_H}`}
                      stroke={colors.textSecondary}
                      strokeWidth={1}
                      opacity={0.3}
                    />
                    <Path
                      d={`M ${regX + regW} 0 L ${regX + regW} ${TIMELINE_H}`}
                      stroke={colors.textSecondary}
                      strokeWidth={1}
                      opacity={0.3}
                    />
                  </>
                );
              })()}
            </Svg>
            {/* Draggable overlay for scrubbing — tap to jump, drag to scrub */}
            <View
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={(e) => {
                const locX = e.nativeEvent.locationX;
                const targetRatio = locX / containerWidth;
                const targetScroll = targetRatio * expandedW - containerWidth / 2;
                chartScrollRef.current?.scrollTo({ x: Math.max(0, Math.min(targetScroll, expandedW - containerWidth)), animated: false });
              }}
              onResponderMove={(e) => {
                const locX = e.nativeEvent.locationX;
                const targetRatio = locX / containerWidth;
                const targetScroll = targetRatio * expandedW - containerWidth / 2;
                chartScrollRef.current?.scrollTo({ x: Math.max(0, Math.min(targetScroll, expandedW - containerWidth)), animated: false });
              }}
            />
          </View>
        )}

        {/* Floating tooltip */}
        {selPt && selPt.txType && (
          <>
            {/* Full-screen backdrop — tap anywhere to dismiss */}
            <Pressable onPress={dismissTooltip} style={{ position: 'absolute', top: -1000, left: -1000, right: -1000, bottom: -1000, zIndex: 200 }} />
            {/* Tooltip card above backdrop */}
            <View pointerEvents="box-none" style={{ position: 'absolute', top: tooltipAbove ? selY - 106 : selY + 12, left: Math.max(4, Math.min(selX - scrollX - 80, containerWidth - 168)), zIndex: 201 }}>
              {/* Arrow: top when below point, bottom when above */}
              {!tooltipAbove && (
                <View
                  style={{
                    alignSelf: 'center',
                    width: 0, height: 0,
                    borderLeftWidth: 6, borderRightWidth: 6,
                    borderLeftColor: 'transparent', borderRightColor: 'transparent',
                    borderBottomWidth: 6,
                    borderBottomColor: isDark ? '#2C2C2E' : '#FFFFFF',
                  }}
                />
              )}
              <View style={[styles.tooltipCard, { width: 164, backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF' }]}>
                <Text style={[styles.tooltipDate, { color: colors.textSecondary }]}>
                  {selPt.date || ''}
                </Text>
                {selPt.name && (
                  <Text style={[typography.bodySmall, { color: colors.text, fontSize: 10, marginTop: 2 }]} numberOfLines={1}>
                    {selPt.name}
                  </Text>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
                  {selPt.categoryColor && (
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: selPt.categoryColor }} />
                  )}
                  <Text style={[typography.bodySmall, { color: colors.textSecondary, fontSize: 10 }]} numberOfLines={1}>
                    {selPt.categoryName || 'Starting balance'}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                  <Text
                    style={[
                      styles.tooltipAmount,
                      {
                        color: selPt.txType === 'income' ? colors.green : colors.red,
                      },
                    ]}
                  >
                    {selPt.txType === 'income' ? '+' : '-'}Rs {Math.abs(selPt.amount || 0).toLocaleString()}
                  </Text>
                  <Text style={[styles.tooltipBalance, { color: colors.textSecondary }]}>
                    Bal: Rs {selPt.value.toLocaleString()}
                  </Text>
                </View>
                <Pressable onPress={dismissTooltip} style={{ position: 'absolute', top: 4, right: 6 }}>
                  <Text style={[typography.caption, { color: colors.textTertiary, fontSize: 10 }]}>✕</Text>
                </Pressable>
              </View>
              {/* Arrow at bottom when tooltip sits above the point */}
              {tooltipAbove && (
                <View
                  style={{
                    alignSelf: 'center',
                    width: 0, height: 0,
                    borderLeftWidth: 6, borderRightWidth: 6,
                    borderLeftColor: 'transparent', borderRightColor: 'transparent',
                    borderTopWidth: 6,
                    borderTopColor: isDark ? '#2C2C2E' : '#FFFFFF',
                  }}
                />
              )}
            </View>
          </>
        )}
      </View>
    </GestureDetector>
  );
}

// ─── Spending Heatmap (GitHub Style) ──────────────────────────────────────────
function SpendingHeatmap({
  transactions,
  colors,
  isDark,
  activeRange
}: {
  transactions: any[];
  colors: any;
  isDark: boolean;
  activeRange: 'W' | 'M' | 'Y' | 'A';
}) {
  const scrollRef = React.useRef<ScrollView>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [selectedCell, setSelectedCell] = useState<{ date: string; income: number; expense: number; txs: any[] } | null>(null);

  const daysToShow = activeRange === 'W' ? 7 : (activeRange === 'M' ? 30 : (activeRange === 'Y' ? 364 : 364)); // 1 year max for heatmap
  const weeksToShow = Math.ceil(daysToShow / 7);
  const today = dayjs();
  const endDate = today.endOf('week');
  const startDate = endDate.subtract(weeksToShow * 7 - 1, 'day').startOf('week');

  const { dailyActivity, maxIncome, maxExpense } = useMemo(() => {
    const map: Record<string, { income: number; expense: number; txs: any[] }> = {};
    let maxI = 1, maxE = 1;
    transactions.forEach(tx => {
      if (tx.date) {
        const parsed = dayjs(tx.date, ['YYYY-MM-DD', 'MMM D, YYYY', 'MMM DD, YYYY'], true);
        if (parsed.isValid()) {
          const d = parsed.format('YYYY-MM-DD');
          if (!map[d]) map[d] = { income: 0, expense: 0, txs: [] };
          const amt = Number(tx.amount) || 0;
          map[d].txs.push(tx);
          if (tx.type === 'income') {
            map[d].income += amt;
            if (map[d].income > maxI) maxI = map[d].income;
          } else {
            map[d].expense += amt;
            if (map[d].expense > maxE) maxE = map[d].expense;
          }
        }
      }
    });
    return { dailyActivity: map, maxIncome: maxI, maxExpense: maxE };
  }, [transactions]);
  const grid = [];
  let monthLabels: { label: string; index: number }[] = [];
  let lastMonth = '';

  for (let w = 0; w < weeksToShow; w++) {
    const week = [];
    const weekStart = startDate.add(w, 'week');
    const mLabel = weekStart.format('MMM');
    if (mLabel !== lastMonth) {
      monthLabels.push({ label: mLabel, index: w });
      lastMonth = mLabel;
    }
    for (let d = 0; d < 7; d++) {
      const date = weekStart.add(d, 'day');
      if (date.isAfter(today)) week.push(null);
      else {
        const key = date.format('YYYY-MM-DD');
        week.push({ date: key, activity: dailyActivity[key] || { income: 0, expense: 0 } });
      }
    }
    grid.push(week);
  }

  const gap = 3;
  const cellSize = 12;
  const dismissCell = useCallback(() => setSelectedCell(null), []);

  return (
    <View
      style={{ marginTop: 12, paddingHorizontal: 5, width: '100%' }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <Text style={[typography.headingMedium, { color: colors.text, fontSize: 16 }]}>Financial Activity Heatmap</Text>
      </View>

      {/* Relative container for grid + floating tooltip */}
      <View style={{ position: 'relative' }}>
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={(w) => {
            // Auto-scroll to the end (today) on load or range change
            if (w > 0) scrollRef.current?.scrollTo({ x: w, animated: false });
          }}
        >
          <View style={{ flexDirection: 'row', gap }}>
            {grid.map((week, wIdx) => (
              <View key={wIdx} style={{ gap }}>
                {week.map((day, dIdx) => {
                  if (!day) return <View key={dIdx} style={{ width: cellSize, height: cellSize }} />;

                  const { income, expense } = day.activity;
                  const isIncome = income > 0;
                  const isExpense = expense > 0;

                  let color = isDark ? '#2C2C2E' : '#E5E5EA';
                  let ratio = 0;
                  if (isIncome) {
                    color = colors.green;
                    ratio = income / maxIncome;
                  } else if (isExpense) {
                    color = colors.red;
                    ratio = expense / maxExpense;
                  }

                  const opacity = (isIncome || isExpense)
                    ? 0.25 + (Math.min(ratio, 1) * 0.75)
                    : 1.0;

                  return (
                    <Pressable
                      key={dIdx}
                      onPress={() => {
                        if (selectedCell?.date === day.date) {
                          setSelectedCell(null);
                        } else if (isIncome || isExpense) {
                          setSelectedCell({ date: day.date, income, expense, txs: day.activity.txs });
                        } else {
                          setSelectedCell(null);
                        }
                      }}
                      style={{
                        width: cellSize,
                        height: cellSize,
                        borderRadius: 2,
                        backgroundColor: color,
                        opacity: selectedCell?.date === day.date ? 1 : opacity,
                        borderWidth: selectedCell?.date === day.date ? 1.5 : 0,
                        borderColor: isIncome ? colors.green : (isExpense ? colors.red : 'transparent'),
                      }}
                    />
                  );
                })}
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Floating tooltip over heatmap — full-screen backdrop + card */}
        {selectedCell && (
          <>
            <Pressable onPress={dismissCell} style={{ position: 'absolute', top: -1000, left: -1000, right: -1000, bottom: -1000, zIndex: 200 }} />
            <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', zIndex: 201 }}>
              <View style={[styles.tooltipCard, {
                width: 200,
                backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF',
              }]}>
                <Text style={[styles.tooltipDate, { color: colors.textSecondary, marginBottom: 4 }]}>
                  {dayjs(selectedCell.date).format('dddd, MMM D, YYYY')}
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 4 }}>
                  {selectedCell.income > 0 && (
                    <Text style={[styles.tooltipAmount, { color: colors.green, fontSize: 11 }]}>+Rs {selectedCell.income.toLocaleString()}</Text>
                  )}
                  {selectedCell.expense > 0 && (
                    <Text style={[styles.tooltipAmount, { color: colors.red, fontSize: 11 }]}>-Rs {selectedCell.expense.toLocaleString()}</Text>
                  )}
                </View>
                {selectedCell.txs && selectedCell.txs.length > 0 && (
                  <View style={{ borderTopWidth: 0.5, borderTopColor: colors.separator, paddingTop: 4 }}>
                    <ScrollView
                      style={{ maxHeight: 110 }}
                      showsVerticalScrollIndicator={true}
                      nestedScrollEnabled
                      contentContainerStyle={{ paddingRight: 6 }}
                    >
                      {selectedCell.txs.map((tx: any, i: number) => (
                        <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: i < selectedCell.txs.length - 1 ? 5 : 0 }}>
                          <Text style={[typography.bodySmall, { color: colors.text, fontSize: 10, flexShrink: 1, marginRight: 6 }]} numberOfLines={1}>
                            {tx.name}
                          </Text>
                          <Text style={[typography.caption, { color: tx.type === 'income' ? colors.green : colors.red, fontSize: 10, fontWeight: '600' }]}>
                            {tx.type === 'income' ? '+' : '-'}Rs {Number(tx.amount).toLocaleString()}
                          </Text>
                        </View>
                      ))}
                    </ScrollView>
                  </View>
                )}
                <Pressable onPress={dismissCell} style={{ position: 'absolute', top: 6, right: 8 }}>
                  <Text style={[typography.caption, { color: colors.textTertiary, fontSize: 11 }]}>✕</Text>
                </Pressable>
              </View>
            </View>
          </>
        )}
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, justifyContent: 'flex-end', gap: 6 }}>
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors.red, opacity: 0.8 }} />
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: colors.green, opacity: 0.8 }} />
      </View>
    </View>
  );
}

// ─── Time Range Dropdown ───────────────────────────────────────────────
const RANGE_OPTIONS: { key: 'W' | 'M' | 'Y' | 'A'; label: string }[] = [
  { key: 'W', label: '7 Days' },
  { key: 'M', label: '30 Days' },
  { key: 'Y', label: '1 Year' },
  { key: 'A', label: 'All' },
];

// ─── Zoom Slider ───────────────────────────────────────────────────────────
function ZoomSlider({ zoomLevel, setZoomLevel, isDark, colors }: { zoomLevel: number; setZoomLevel: (z: number) => void; isDark: boolean; colors: any }) {
  const trackW = useRef(0);
  const ZOOM_MIN = 0.3;
  const ZOOM_MAX = 2;

  const ratio = (zoomLevel - ZOOM_MIN) / (ZOOM_MAX - ZOOM_MIN);

  const zoomFromTouch = useCallback((locX: number) => {
    if (trackW.current <= 0) return zoomLevel;
    const r = Math.max(0, Math.min(1, locX / trackW.current));
    return Math.round((ZOOM_MIN + r * (ZOOM_MAX - ZOOM_MIN)) * 10) / 10;
  }, [zoomLevel]);

  return (
    <View style={{ width: 100, height: 24, flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 2 }}>
      {/* Track and thumb — fills remaining space */}
      <View style={{ flex: 1, height: 24, justifyContent: 'center' }}
        onLayout={(e) => { trackW.current = e.nativeEvent.layout.width; }}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => setZoomLevel(zoomFromTouch(e.nativeEvent.locationX))}
        onResponderMove={(e) => setZoomLevel(zoomFromTouch(e.nativeEvent.locationX))}
      >
        {/* Track bg */}
        <View style={{ height: 2, borderRadius: 1, backgroundColor: isDark ? '#3A3A3C' : '#C7C7CC', overflow: 'hidden' }}>
          {/* Track fill */}
          <View style={{ width: `${ratio * 100}%` as any, height: 2, borderRadius: 1, backgroundColor: colors.textSecondary }} />
        </View>
        {/* Thumb */}
        <View pointerEvents="none" style={{
          position: 'absolute',
          left: `${ratio * 100}%` as any,
          width: 12, height: 12, borderRadius: 6,
          backgroundColor: isDark ? '#FFFFFF' : '#1C1C1E',
          marginLeft: -6,
          top: 6,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.2,
          shadowRadius: 2,
          elevation: 2,
        }} />
      </View>
      {/* Label — in flex flow */}
      <Text style={[typography.caption, { color: colors.textTertiary, fontSize: 9, width: 24, textAlign: 'right' }]}>
        {zoomLevel.toFixed(1)}x
      </Text>
    </View>
  );
}


export default function ActivitiesScreen() {
  const { chartTransactions: transactions } = useTransactions();
  const { isDark, colors } = useThemeStore();
  // Duration range: 7D, 30D, 1Y, or All
  const [activeRange, setActiveRange] = useState<'W' | 'M' | 'Y' | 'A'>('M');
  const [pinnedHeaderH, setPinnedHeaderH] = useState(130);
  const [selectedCatType, setSelectedCatType] = useState<'income' | 'expense' | null>(null);
  const [selectedCatName, setSelectedCatName] = useState<string | null>(null);
  const [hiddenCategories, setHiddenCategories] = useState<Set<string>>(new Set());
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  // Time range dropdown
  const [rangeOpen, setRangeOpen] = useState(false);
  const [rangeAnchor, setRangeAnchor] = useState<{ top: number; right: number } | null>(null);
  const rangeBtnRef = useRef<View>(null);
  const glassRim = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,17,0.08)';
  const glassBg = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(17,17,17,0.07)';
  const rangeLabel = RANGE_OPTIONS.find(opt => opt.key === activeRange)?.label ?? '30 Days';

  const openRangeDropdown = useCallback(() => {
    const node = rangeBtnRef.current;
    if (!node) {
      setRangeOpen(true);
      return;
    }
    node.measureInWindow((x, y, width, height) => {
      setRangeAnchor({
        top: y + height + 8,
        right: Math.max(12, Dimensions.get('window').width - (x + width)),
      });
      setRangeOpen(true);
    });
  }, []);

  const onPinnedLayout = React.useCallback((event: any) => {
    const { height } = event.nativeEvent.layout;
    if (height > 0) setPinnedHeaderH(height);
  }, []);

  // All unique category names + colors for the filter bar
  const allCategoryNames = useMemo(() => {
    const names = new Set<string>();
    transactions.forEach((tx: any) => {
      if (tx.categoryName && tx.categoryName !== 'From Notifications') {
        names.add(tx.categoryName);
      }
    });
    return Array.from(names).sort();
  }, [transactions]);

  const categoryColors = useMemo(() => {
    const map: Record<string, string> = {};
    transactions.forEach((tx: any) => {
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

  const chartData = useMemo(() => {
    const now = dayjs();

    const withIdx = transactions.map((tx, index) => ({ tx, index }));

    const filtered = withIdx.filter(item => {
      const tx = item.tx;
      if (!tx.date || isNaN(Number(tx.amount))) return false;

      // Exclude hidden categories
      if (hiddenCategories.size > 0 && hiddenCategories.has(tx.categoryName)) return false;

      const parsed = dayjs(tx.date, ['YYYY-MM-DD', 'MMM D, YYYY', 'MMM DD, YYYY'], true);
      if (!parsed.isValid()) return false;

      if (activeRange === 'W') return parsed.isAfter(now.subtract(7, 'day'));
      if (activeRange === 'M') return parsed.isAfter(now.subtract(30, 'day'));
      if (activeRange === 'Y') return parsed.isAfter(now.subtract(1, 'year'));
      return true;
    });

    const sorted = filtered.sort((a, b) => {
      const d_a = dayjs(a.tx.date, ['YYYY-MM-DD', 'MMM D, YYYY', 'MMM DD, YYYY']).valueOf();
      const d_b = dayjs(b.tx.date, ['YYYY-MM-DD', 'MMM D, YYYY', 'MMM DD, YYYY']).valueOf();
      if (d_a !== d_b) return d_a - d_b;
      return b.index - a.index;
    }).map(i => i.tx);

    const balancePoints: ChartPoint[] = [{ value: 0, label: 'Start', date: sorted[0]?.date || '', txType: undefined, categoryName: 'Starting Balance', amount: 0 }];
    let running = 0;
    sorted.forEach((tx) => {
      const val = Number(tx.amount) || 0;
      running += tx.type === 'income' ? val : -val;
      const parsed = dayjs(tx.date, ['YYYY-MM-DD', 'MMM D, YYYY', 'MMM DD, YYYY']);
      balancePoints.push({
        value: running,
        name: tx.name,
        date: parsed.isValid() ? parsed.format('MMM D, YYYY') : tx.date,
        txType: tx.type,
        categoryName: tx.categoryName === 'From Notifications' ? 'Uncategorized' : tx.categoryName,
        categoryColor: tx.categoryColor,
        amount: val,
      });
    });

    return { balancePoints, filteredTransactions: filtered.map(i => i.tx) };
  }, [transactions, activeRange, hiddenCategories]);

  const categorizedData = useMemo(() => {
    const expenses: Record<string, { value: number; color: string }> = {};
    const incomes: Record<string, { value: number; color: string }> = {};
    let totalExpense = 0;
    let totalIncome = 0;

    chartData.filteredTransactions.forEach(tx => {
      const displayName = tx.categoryName === 'From Notifications' ? 'Uncategorized' : tx.categoryName;
      const displayColor = tx.categoryName === 'From Notifications' ? '#FACC15' : (tx.categoryColor || (tx.type === 'expense' ? colors.red : colors.green));

      if (tx.type === 'expense') {
        if (!expenses[displayName]) expenses[displayName] = { value: 0, color: displayColor };
        expenses[displayName].value += tx.amount;
        totalExpense += tx.amount;
      } else {
        if (!incomes[displayName]) incomes[displayName] = { value: 0, color: displayColor };
        incomes[displayName].value += tx.amount;
        totalIncome += tx.amount;
      }
    });


    const formatData = (map: typeof expenses, total: number) => {
      const items = Object.entries(map).map(([name, data]) => ({
        value: data.value,
        label: name,
        color: data.color,
        percentage: total > 0 ? ((data.value / total) * 100).toFixed(0) : '0',
      })).sort((a, b) => b.value - a.value);

      const donutData = items.map(item => ({ value: item.value, color: item.color, text: `${item.percentage}%` }));
      return { items, donutData, total };
    };

    return { expense: formatData(expenses, totalExpense), income: formatData(incomes, totalIncome) };
  }, [chartData.filteredTransactions, colors.red, colors.green]);

  // Filtered transactions for selected pie chart category
  const selectedCatTransactions = useMemo(() => {
    if (!selectedCatName || !selectedCatType || !chartData.filteredTransactions) return [];
    return chartData.filteredTransactions.filter((tx: any) => {
      const displayName = tx.categoryName === 'From Notifications' ? 'Uncategorized' : tx.categoryName;
      return displayName === selectedCatName && tx.type === selectedCatType;
    }).sort((a: any, b: any) => {
      const da = dayjs(a.date, ['YYYY-MM-DD', 'MMM D, YYYY', 'MMM DD, YYYY']);
      const db = dayjs(b.date, ['YYYY-MM-DD', 'MMM D, YYYY', 'MMM DD, YYYY']);
      return db.valueOf() - da.valueOf();
    });
  }, [selectedCatName, selectedCatType, chartData.filteredTransactions]);

  const selectedCatColor = useMemo(() => {
    if (!selectedCatName || !selectedCatType) return colors.text;
    const items = selectedCatType === 'income' ? categorizedData.income.items : categorizedData.expense.items;
    const found = items.find((i: any) => i.label === selectedCatName);
    return found?.color || colors.text;
  }, [selectedCatName, selectedCatType, categorizedData]);

  const CategoryChartBlock = ({ data, type, style }: { data: any; type: 'income' | 'expense'; style?: any }) => {
    if (data.items.length === 0) return <View style={[styles.chartCard, style]}><View style={styles.emptyContainerSmall}><Text style={[typography.body, { color: colors.textSecondary, fontSize: 12 }]}>No {type}s.</Text></View></View>;
    return (
      <View style={[styles.chartCard, style]}>
        <View style={{ alignItems: 'center' }}>
          <PieChart
            donut
            showGradient
            isAnimated={false}
            radius={60}
            innerRadius={48}
            innerCircleColor={colors.bg}
            data={data.donutData}
            onPress={(item: any, idx: number) => {
              setSelectedCatType(selectedCatType === type && selectedCatName === item.label ? null : type);
              setSelectedCatName(selectedCatType === type && selectedCatName === item.label ? null : item.label);
            }}
            centerLabelComponent={() => (
              <View style={{ alignItems: 'center' }}>
                <Text style={[typography.bodySmall, { color: colors.textSecondary, fontSize: 9 }]}>{type === 'income' ? 'Earned' : 'Spent'}</Text>
                <Text style={[typography.statAmount, { color: colors.text, fontSize: 12 }]}>Rs {data.total.toFixed(0)}</Text>
              </View>
            )}
          />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 4, gap: 2 }} style={{ marginTop: 5 }}>
          {data.items.map((item: any, index: number) => (
            <Pressable
              key={index}
              onPress={() => {
                setSelectedCatType(selectedCatType === type && selectedCatName === item.label ? null : type);
                setSelectedCatName(selectedCatType === type && selectedCatName === item.label ? null : item.label);
              }}
              style={{
                flexDirection: 'row', alignItems: 'center', backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7',
                paddingHorizontal: 6, paddingVertical: 5, borderRadius: 16,
                borderWidth: selectedCatName === item.label && selectedCatType === type ? 1.5 : 0,
                borderColor: item.color,
              }}
            >
              <View style={{ backgroundColor: item.color, width: 6, height: 6, borderRadius: 3, marginRight: 4 }} />
              <Text style={[typography.caption, { color: colors.text, fontSize: 10, marginRight: 4 }]} numberOfLines={1}>{item.label}</Text>
              <Text style={[typography.caption, { color: colors.textSecondary, fontSize: 10, fontWeight: 'bold' }]}>{item.percentage}%</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <View style={[styles.pinnedHeader, { backgroundColor: colors.bg }]} onLayout={onPinnedLayout}>
        <SafeAreaView>
          <View style={styles.headerContentPadded}>
            <MainHeader />
            <View style={styles.titleRow}>
              <Text style={[typography.headingLarge, { fontSize: 28, lineHeight: 34, color: colors.text }]}>
                Stats
              </Text>

              <View style={styles.titleActions}>
                <View ref={rangeBtnRef} collapsable={false}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    accessibilityLabel="Time range"
                    onPress={openRangeDropdown}
                    style={[
                      styles.dropdownBtn,
                      { backgroundColor: glassBg, borderColor: glassRim },
                    ]}
                  >
                    <Text style={[styles.dropdownBtnText, { color: colors.text }]}>
                      {rangeLabel}
                    </Text>
                    <Ionicons name="chevron-down" size={14} color={colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                {allCategoryNames.length > 0 && (
                  <GlassIconButton
                    name="filter"
                    size={40}
                    iconSize={18}
                    active={hiddenCategories.size > 0}
                    accessibilityLabel="Filter categories"
                    onPress={() => setCategoryDropdownOpen(o => !o)}
                  />
                )}
              </View>
            </View>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: pinnedHeaderH }]}
        showsVerticalScrollIndicator={false}
      >

        {/* Category filter dropdown overlay */}
        {categoryDropdownOpen && allCategoryNames.length > 0 && (
          <View style={{ position: 'relative', height: 0, zIndex: 50 }}>
            <Pressable onPress={() => setCategoryDropdownOpen(false)} style={{ position: 'absolute', top: -1000, left: -1000, right: -1000, bottom: -1000 }} />
            <View style={{
              position: 'absolute', top: 0, right: 0,
              width: 218,
              backgroundColor: isDark ? 'rgba(28,28,30,0.94)' : 'rgba(255,255,255,0.94)',
              borderRadius: 26,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: glassRim,
              paddingVertical: 8,
              overflow: 'hidden',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: 0.18,
              shadowRadius: 24,
              elevation: 12,
            }}>
              <BlurView
                pointerEvents="none"
                intensity={isDark ? 45 : 35}
                tint={isDark ? 'dark' : 'light'}
                blurReductionFactor={2}
                experimentalBlurMethod="dimezisBlurView"
                style={StyleSheet.absoluteFill}
              />
              <ScrollView style={{ maxHeight: 300 }} nestedScrollEnabled showsVerticalScrollIndicator={false}>
                {allCategoryNames.map(name => {
                  const hidden = hiddenCategories.has(name);
                  return (
                    <Pressable
                      key={name}
                      onPress={() => toggleCategoryFilter(name)}
                      style={{
                        flexDirection: 'row', alignItems: 'center', gap: 9,
                        paddingHorizontal: 12, paddingVertical: 9,
                      }}
                    >
                      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: categoryColors[name] || colors.text }} />
                      <Text style={{
                        flex: 1,
                        fontFamily: 'Inter_400Regular',
                        fontSize: 14,
                        letterSpacing: -0.1,
                        lineHeight: 18,
                        color: hidden ? colors.textTertiary : colors.text,
                        textDecorationLine: hidden ? 'line-through' : 'none',
                      }} numberOfLines={1}>
                        {name}
                      </Text>
                      {!hidden && (
                        <AppIcon name="check" size={24} color={colors.text} strokeWidth={1} />
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        )}

        {/* Pie charts with floating tooltip */}
        <View style={{ position: 'relative' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
            <CategoryChartBlock style={{ flex: 1, padding: 4 }} data={categorizedData.income} type="income" />
            <CategoryChartBlock style={{ flex: 1, padding: 4 }} data={categorizedData.expense} type="expense" />
          </View>

          {/* Floating tooltip over pie charts — full-screen backdrop + card */}
          {selectedCatName && selectedCatTransactions.length > 0 && (
            <>
              <Pressable onPress={() => { setSelectedCatName(null); setSelectedCatType(null); }} style={{ position: 'absolute', top: -1000, left: -1000, right: -1000, bottom: -1000, zIndex: 200 }} />
              <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', zIndex: 9999999999 }}>
                <View style={[styles.tooltipCard, {
                  width: 220,
                  backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF',
                }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: selectedCatColor }} />
                    <Text style={[typography.headingMedium, { color: colors.text, fontSize: 14, flex: 1 }]} numberOfLines={1}>
                      {selectedCatName}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textSecondary, fontSize: 10 }]}>
                      {selectedCatTransactions.length} txns
                    </Text>
                    <Pressable onPress={() => { setSelectedCatName(null); setSelectedCatType(null); }}>
                      <Text style={[typography.caption, { color: colors.textTertiary, fontSize: 12 }]}>✕</Text>
                    </Pressable>
                  </View>
                  <Text style={[styles.tooltipAmount, { color: selectedCatType === 'income' ? colors.green : colors.red, fontSize: 12, marginBottom: 4 }]}>
                    {selectedCatType === 'income' ? '+' : '-'}Rs {selectedCatTransactions.reduce((s: number, tx: any) => s + Number(tx.amount), 0).toLocaleString()}
                  </Text>
                  <View style={{ borderTopWidth: 0.5, borderTopColor: colors.separator, paddingTop: 4 }}>
                    <ScrollView
                      style={{ maxHeight: 100 }}
                      showsVerticalScrollIndicator={true}
                      nestedScrollEnabled
                      contentContainerStyle={{ paddingRight: 6 }}
                    >
                      {selectedCatTransactions.map((tx: any, i: number) => {
                        const parsed = dayjs(tx.date, ['YYYY-MM-DD', 'MMM D, YYYY', 'MMM DD, YYYY']);
                        const displayDate = parsed.isValid() ? parsed.format('MMM D') : tx.date;
                        return (
                          <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: i < selectedCatTransactions.length - 1 ? 5 : 0 }}>
                            <View style={{ flex: 1, marginRight: 8 }}>
                              <Text style={[typography.bodySmall, { color: colors.text, fontSize: 10 }]} numberOfLines={1}>
                                {tx.name || 'Untitled'}
                              </Text>
                              <Text style={[typography.caption, { color: colors.textSecondary, fontSize: 8 }]}>
                                {displayDate}
                              </Text>
                            </View>
                            <Text style={[typography.caption, { color: tx.type === 'income' ? colors.green : colors.red, fontSize: 10, fontWeight: '600' }]}>
                              {tx.type === 'income' ? '+' : '-'}Rs {Number(tx.amount).toLocaleString()}
                            </Text>
                          </View>
                        );
                      })}
                    </ScrollView>
                  </View>
                </View>
              </View>
            </>
          )}
        </View>


        <View style={{ marginTop: 10, paddingHorizontal: 5 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[typography.headingMedium, { color: colors.text, fontSize: 16 }]}>Cash Flow</Text>
              {chartData.balancePoints.length > 1 && (() => {
                const firstVal = chartData.balancePoints[0].value;
                const lastVal = chartData.balancePoints[chartData.balancePoints.length - 1].value;
                const net = lastVal - firstVal;
                const isPositive = net >= 0;
                return (
                  <Text style={[typography.caption, {
                    color: isPositive ? colors.green : colors.red,
                    fontSize: 11,
                    fontFamily: 'Inter_600SemiBold',
                    backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7',
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                    borderRadius: 6,
                    overflow: 'hidden',
                  }]}>
                    {isPositive ? '+' : '-'}Rs {Math.abs(net).toLocaleString()}
                  </Text>
                );
              })()}
            </View>
            <ZoomSlider zoomLevel={zoomLevel} setZoomLevel={setZoomLevel} isDark={isDark} colors={colors} />
          </View>

          {chartData.balancePoints.length > 1 ? (
            <BicolorAreaChart data={chartData.balancePoints} green={colors.green} red={colors.red} textColor={colors.textSecondary} separatorColor={colors.separator} isDark={isDark} colors={colors} zoomLevel={zoomLevel} onZoomChange={setZoomLevel} />
          ) : (
            <View style={[styles.emptyContainer, { height: 100 }]}><Text style={[typography.body, { color: colors.textSecondary, fontSize: 12 }]}>No transactions found for this period.</Text></View>
          )}
        </View>

        <View style={{ marginTop: -8 }}>
          <SpendingHeatmap transactions={chartData.filteredTransactions} colors={colors} isDark={isDark} activeRange={activeRange} />
        </View>
      </ScrollView>

      {rangeOpen && (
        <Modal
          transparent
          visible
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setRangeOpen(false)}
        >
          <Pressable style={styles.modalBackdrop} onPress={() => setRangeOpen(false)}>
            <Pressable
              onPress={event => event.stopPropagation()}
              style={[
                styles.rangePanel,
                { top: rangeAnchor?.top ?? 140, right: rangeAnchor?.right ?? 16 },
              ]}
            >
              <BlurView
                intensity={isDark ? 45 : 35}
                tint={isDark ? 'dark' : 'light'}
                blurReductionFactor={2}
                experimentalBlurMethod="dimezisBlurView"
                style={[StyleSheet.absoluteFill, styles.rangeGlass]}
              />
              <View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, styles.rangeRim, { borderColor: glassRim }]}
              />

              <View style={{ zIndex: 1 }}>
                {RANGE_OPTIONS.map(opt => {
                  const isActive = opt.key === activeRange;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => {
                        setActiveRange(opt.key);
                        setRangeOpen(false);
                      }}
                      style={styles.rangeItem}
                    >
                      <Text
                        style={[
                          styles.rangeItemText,
                          {
                            color: isActive ? colors.text : colors.textSecondary,
                            fontFamily: isActive ? 'Inter_600SemiBold' : 'Inter_400Regular',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                      {isActive && (
                        <AppIcon name="check" size={24} color={colors.text} strokeWidth={1} />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </Pressable>
          </Pressable>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titleActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dropdownBtn: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 100,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dropdownBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 14, letterSpacing: -0.2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.12)' },
  rangePanel: {
    position: 'absolute',
    width: 218,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
    overflow: 'hidden',
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 12,
  },
  rangeGlass: { borderRadius: 26, overflow: 'hidden' },
  rangeRim: { borderRadius: 26, borderWidth: StyleSheet.hairlineWidth },
  rangeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  rangeItemText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    letterSpacing: -0.1,
    lineHeight: 18,
  },
  scrollContent: { paddingHorizontal: 12, paddingTop: 4 },
  header: { marginBottom: 4 },
  chartCard: { padding: 16, marginBottom: 4 },
  emptyContainer: { height: 100, justifyContent: 'center', alignItems: 'center', width: '100%' },
  emptyContainerSmall: { height: 80, justifyContent: 'center', alignItems: 'center', width: '100%' },

  pinnedHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100 },
  headerContentPadded: { paddingHorizontal: 16, paddingBottom: 15, paddingTop: Platform.OS === 'web' ? 10 : 0 },

  // Floating tooltip
  tooltipCard: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 8,
    width: '100%',
  },
  tooltipDate: {
    fontSize: 9,
    fontFamily: 'Inter_400Regular',
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  tooltipCategory: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    flexShrink: 1,
  },
  tooltipAmount: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    letterSpacing: -0.3,
  },
  tooltipBalance: {
    fontSize: 10,
    fontFamily: 'Inter_500Medium',
    letterSpacing: -0.2,
  },
});
