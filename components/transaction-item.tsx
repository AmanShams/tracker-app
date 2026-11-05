import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { typography } from '../constants/typography';
import { useThemeStore } from '../store/themeStore';
import { Transaction, TransactionStatus, useTransactions } from '../store/transactionStore';
import { playTransactionSound } from '../utils/playSound';

interface TransactionItemProps {
  item: Transaction;
  last?: boolean;
  budgetName?: string;
  runningBalance?: number;
}

/** Map non-pending/scheduled statuses to badge config (pending & scheduled use circle indicators instead) */
function statusBadge(status: TransactionStatus, colors: any): { icon: string; label: string; color: string; bg: string } | null {
  switch (status) {
    case 'cancelled':
      return { icon: 'close-circle-outline', label: 'Cancelled', color: colors.textTertiary, bg: 'transparent' };
    case 'completed':
    case 'pending':
    case 'scheduled':
    default:
      return null;
  }
}

export function TransactionItem({ item, last, budgetName, runningBalance }: TransactionItemProps) {
  const isIncome = item.type === 'income';
  const { isDark, colors } = useThemeStore();
  const router = useRouter();
  const { markAsCompleted } = useTransactions();

  const isFromNotification = item.categoryName === 'From Notifications';
  const badge = statusBadge(item.status, colors);
  const isDimmed = item.status === 'cancelled';
  const isPending = item.status === 'pending';
  const isScheduled = item.status === 'scheduled';

  // ── Confirmation state — briefly shows checkmark after tapping ──
  const [confirmed, setConfirmed] = useState(false);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMarkAsCompleted = () => {
    markAsCompleted(item.id);
    playTransactionSound(item.type);
    setConfirmed(true);
    if (confirmTimer.current) clearTimeout(confirmTimer.current);
    confirmTimer.current = setTimeout(() => setConfirmed(false), 1200);
  };

  const amountLabel = `${isIncome ? '+' : '−'}Rs ${(Number(item.amount) || 0).toLocaleString()}`;
  const amountColor = isIncome ? colors.green : colors.red;

  return (
    <View>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() =>
          router.push({
            pathname: '/add-transaction',
            params: { editId: item.id },
          })
        }
      >
        <View style={[s.txRow, isDimmed && { opacity: 0.5 }]}>
          <View
            style={[
              s.txIconOuter,
              {
                backgroundColor: isPending
                  ? (isIncome ? colors.green : colors.red) + '15'
                  : colors.surface,
                borderColor: isPending
                  ? (isIncome ? colors.green : colors.red)
                  : (isDark ? '#1C1C1E' : '#f8f8f8'),
              },
            ]}
          >
            <View style={[s.txIconBox, {
              backgroundColor: isDark ? '#1C1C1E' : '#F5F5F7',
              borderColor: isDark ? '#2C2C2E' : '#E8E8ED',
            }]}>
              <Ionicons
                name={item.categoryIcon as any}
                size={15}
                color={isFromNotification ? '#F59E0B' : item.categoryColor}
              />
            </View>
          </View>

          <View style={s.txText}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text
                style={[typography.txTitle, { color: isDimmed ? colors.textTertiary : colors.text }]}
                numberOfLines={1}
              >
                {item.name}
              </Text>
              {badge && (
                <View style={[s.badge, { backgroundColor: badge.bg, borderColor: badge.color }]}>
                  <Ionicons name={badge.icon as any} size={9} color={badge.color} />
                  <Text style={[s.badgeText, { color: badge.color }]}>{badge.label}</Text>
                </View>
              )}
            </View>

            <View style={s.subRow}>
              {isFromNotification && (
                <Ionicons name="alert-circle" size={12} color="#F59E0B" style={{ marginRight: -2 }} />
              )}
              <Text
                style={[
                  typography.txSubtitle,
                  {
                    color: isDimmed ? colors.textTertiary : colors.textSecondary,
                    fontFamily: isFromNotification ? 'Inter_600SemiBold' : 'Inter_400Regular',
                  },
                ]}
                numberOfLines={1}
              >
                {isFromNotification
                  ? 'Uncategorized · ' + item.time
                  : `${item.categoryName} · ${item.time}`}
              </Text>

              {budgetName && (
                <View style={[s.budgetBadge, { backgroundColor: isDark ? '#1C1C1E' : '#F2F2F7' }]}>
                  <Ionicons name="wallet-outline" size={10} color={colors.textSecondary} />
                  <Text style={[s.budgetText, { color: colors.textSecondary }]}>{budgetName}</Text>
                </View>
              )}
            </View>
          </View>

          <View style={s.txAmountCol}>
            {runningBalance !== undefined && (
              <Text style={[s.runningBalanceText, { color: colors.textTertiary }]}>
                Rs {runningBalance.toLocaleString()}
              </Text>
            )}
            <Text
              style={[
                isIncome ? typography.amountPositive : typography.amountNegative,
                { color: isDimmed ? colors.textTertiary : amountColor },
              ]}
            >
              {amountLabel}
            </Text>
          </View>

          {/* Spacer for pending/scheduled circles so layout doesn't shift */}
          {(isPending || isScheduled) && <View style={{ width: 48 }} />}
        </View>
        {!last && <View style={[s.txSeparator, { backgroundColor: colors.separator }]} />}
      </TouchableOpacity>

      {/* Pending circle button — positioned absolutely */}
      {isPending && (
        <View
          style={[
            s.pendingCircle,
            s.pendingCircleAbsolute,
            {
              backgroundColor: confirmed
                ? (isIncome ? colors.green : colors.red)
                : (isIncome ? colors.green : colors.red) + '18',
              borderColor: isIncome ? colors.green : colors.red,
            },
          ]}
        >
          <TouchableOpacity
            onPress={handleMarkAsCompleted}
            activeOpacity={0.7}
            style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}
          >
            <Ionicons
              name={confirmed ? 'checkmark' : (isIncome ? 'arrow-down-outline' : 'checkmark-outline')}
              size={18}
              color={confirmed ? '#FFF' : (isIncome ? colors.green : colors.red)}
            />
          </TouchableOpacity>
        </View>
      )}

      {/* Scheduled decorative circle — same position, not clickable, clock icon */}
      {isScheduled && (
        <View
          style={[
            s.pendingCircle,
            s.pendingCircleAbsolute,
            {
              backgroundColor: (isIncome ? colors.green : colors.red) + '18',
              borderColor: isIncome ? colors.green : colors.red,
              justifyContent: 'center',
              alignItems: 'center',
            },
          ]}
          pointerEvents="none"
        >
          <Ionicons
            name="time-outline"
            size={18}
            color={isIncome ? colors.green : colors.red}
          />
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  txIconOuter: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    padding: 1,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1.3,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  txText: { flex: 1, marginRight: 8 },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 0.5,
  },
  badgeText: { fontSize: 9, fontFamily: 'Inter_600SemiBold' },
  budgetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  budgetText: { fontFamily: 'Inter_500Medium', fontSize: 10 },
  txAmountCol: { alignItems: 'flex-end' },
  txSeparator: { height: StyleSheet.hairlineWidth, marginLeft: 40 + 10 },
  runningBalanceText: { fontFamily: 'Inter_400Regular', fontSize: 10, marginBottom: 1, letterSpacing: -0.2 },
  pendingCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pendingCircleAbsolute: {
    position: 'absolute',
    right: 0,
    top: 6,
  },
});
