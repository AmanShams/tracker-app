import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryIcon } from '../components/category-icon';
import { BottomSheet } from '../components/ui/bottom-sheet';
import { useThemeStore } from '../store/themeStore';
import { TransactionStatus, useTransactions } from '../store/transactionStore';
import { useWallets } from '../store/walletStore';
import { playTransactionSound } from '../utils/playSound';

function formatDisplayDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function daysUntil(iso: string) {
  const target = new Date(`${iso}T00:00:00`).getTime();
  if (Number.isNaN(target)) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today.getTime()) / 86400000);
}

function Row({
  label,
  value,
  valueColor,
  colors,
}: {
  label: string;
  value: string;
  valueColor?: string;
  colors: any;
}) {
  return (
    <View style={s.row}>
      <Text style={[s.rowLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text
        style={[s.rowValue, { color: valueColor ?? colors.text }]}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}

function Divider({ colors }: { colors: any }) {
  return <View style={[s.divider, { backgroundColor: colors.separator }]} />;
}

export default function TransactionDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { transactions, markAsCompleted } = useTransactions();
  const { wallets } = useWallets();
  const { colors, isDark } = useThemeStore();
  const { height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [contentHeight, setContentHeight] = useState(0);

  const tx = useMemo(() => transactions.find(t => t.id === id), [transactions, id]);
  const wallet = useMemo(
    () => wallets.find(w => w.id === tx?.walletId),
    [wallets, tx?.walletId]
  );

  if (!tx) {
    return (
      <BottomSheet onClose={() => router.back()} heightRatio={0.38}>
        <View style={s.missing}>
          <Text style={[s.missingText, { color: colors.text }]}>
            Transaction not found
          </Text>
          <Text style={[s.missingSub, { color: colors.textSecondary }]}>
            It may have been deleted.
          </Text>
        </View>
      </BottomSheet>
    );
  }

  const isIncome = tx.type === 'income';
  const statusColors: Record<TransactionStatus, string> = {
    completed: colors.green,
    pending: '#F59E0B',
    scheduled: '#3B82F6',
    cancelled: colors.textTertiary,
  };
  const statusLabels: Record<TransactionStatus, string> = {
    completed: 'Completed',
    pending: 'Pending',
    scheduled: 'Scheduled',
    cancelled: 'Cancelled',
  };
  const statusColor = statusColors[tx.status];
  const statusLabel = statusLabels[tx.status];
  const canComplete = tx.status === 'pending' || tx.status === 'scheduled';

  const amount = `${isIncome ? '+' : '−'}Rs ${tx.amount.toLocaleString()}`;
  const iconColor = tx.categoryColor || colors.accent;

  const dateSource = tx.status === 'scheduled' ? tx.scheduledDate || tx.date : tx.date;
  const days = tx.status === 'scheduled' ? daysUntil(dateSource) : null;
  const dateValue = `${formatDisplayDate(dateSource)} · ${tx.time}${
    days !== null && days >= 0 ? ` (in ${days} ${days === 1 ? 'day' : 'days'})` : ''
  }`;

  // Fit the sheet to the content instead of a fixed height.
  const sheetRatio = contentHeight
    ? Math.min(0.94, (contentHeight + 18 + Math.max(insets.bottom, 12)) / screenHeight)
    : 0.84;
  const rim = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,17,0.08)';

  return (
    <BottomSheet onClose={() => router.back()} heightRatio={sheetRatio}>
      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={(_w, h) => setContentHeight(h)}
        bounces
      >
        <View style={s.topRow}>
          <TouchableOpacity
            activeOpacity={canComplete ? 0.8 : 1}
            disabled={!canComplete}
            onPress={() => {
              markAsCompleted(tx.id);
              playTransactionSound(tx.type);
            }}
            style={[s.statusPill, { backgroundColor: statusColor + '1F' }]}
          >
            <View style={[s.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[s.statusText, { color: statusColor }]}>{statusLabel}</Text>
            {canComplete && (
              <Ionicons name="chevron-down" size={12} color={statusColor} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() =>
              router.replace({
                pathname: '/add-transaction',
                params: { editId: tx.id },
              })
            }
            style={[s.editPill, { borderColor: rim }]}
          >
            <BlurView
              intensity={isDark ? 30 : 20}
              tint={isDark ? 'dark' : 'light'}
              experimentalBlurMethod="dimezisBlurView"
              style={StyleSheet.absoluteFill}
            />
            <View
              pointerEvents="none"
              style={[StyleSheet.absoluteFill, s.editRim, { borderColor: rim }]}
            />
            <Text style={[s.editText, { color: colors.text }]}>Edit</Text>
          </TouchableOpacity>
        </View>

        <View style={s.hero}>
          <View style={[s.heroIcon, { backgroundColor: iconColor + '1F' }]}>
            <CategoryIcon name={tx.categoryIcon} size={40} color={iconColor} />
          </View>
          <Text style={[s.title, { color: colors.text }]} numberOfLines={2}>
            {tx.name}
          </Text>
          <Text style={[s.subtitle, { color: colors.textSecondary }]} numberOfLines={1}>
            {tx.categoryName}
          </Text>
        </View>

        <View style={[s.group, { backgroundColor: colors.surface }]}>
          <Row
            label="Amount"
            value={amount}
            valueColor={isIncome ? colors.green : colors.red}
            colors={colors}
          />
          <Divider colors={colors} />
          <Row label="Date" value={dateValue} colors={colors} />
          <Divider colors={colors} />
          <Row label="Type" value={isIncome ? 'Income' : 'Expense'} colors={colors} />
          {tx.notes ? (
            <>
              <Divider colors={colors} />
              <Row label="Notes" value={tx.notes} colors={colors} />
            </>
          ) : null}
        </View>

        <View
          style={[
            s.pillRow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[s.pillLabel, { color: colors.textSecondary }]}>Category</Text>
          <View style={s.pillValueGroup}>
            <Ionicons name="pricetag-outline" size={14} color={colors.textTertiary} />
            <View style={[s.dot, { backgroundColor: iconColor }]} />
            <Text style={[s.pillValue, { color: colors.text }]} numberOfLines={1}>
              {tx.categoryName}
            </Text>
          </View>
        </View>

        <View
          style={[
            s.pillRow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[s.pillLabel, { color: colors.textSecondary }]}>Wallet</Text>
          <View style={s.pillValueGroup}>
            <Ionicons
              name={(wallet?.icon || 'wallet-outline') as any}
              size={14}
              color={colors.textTertiary}
            />
            <Text style={[s.pillValue, { color: colors.text }]} numberOfLines={1}>
              {wallet?.name || 'Main Account'}
            </Text>
          </View>
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

const s = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 14 },

  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, letterSpacing: -0.1 },
  editPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  editRim: { borderRadius: 999, borderWidth: StyleSheet.hairlineWidth },
  editText: { fontFamily: 'Inter_600SemiBold', fontSize: 13, letterSpacing: -0.2 },

  hero: { alignItems: 'center', marginTop: 10 },
  heroIcon: {
    width: 86,
    height: 86,
    borderRadius: 43,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    letterSpacing: -0.8,
    marginTop: 14,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    letterSpacing: -0.2,
    marginTop: 3,
    textAlign: 'center',
  },

  group: { marginTop: 16, borderRadius: 18, paddingHorizontal: 16 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 16,
  },
  rowLabel: { fontFamily: 'Inter_400Regular', fontSize: 13, letterSpacing: -0.1 },
  rowValue: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    letterSpacing: -0.3,
    flexShrink: 1,
    textAlign: 'right',
  },
  divider: { height: StyleSheet.hairlineWidth },

  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    height: 54,
  },
  pillLabel: { fontFamily: 'Inter_400Regular', fontSize: 13 },
  pillValueGroup: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1 },
  pillValue: { fontFamily: 'Inter_500Medium', fontSize: 14, letterSpacing: -0.2 },
  dot: { width: 7, height: 7, borderRadius: 4 },

  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 20 },
  missingText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  missingSub: { fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 4 },
});
