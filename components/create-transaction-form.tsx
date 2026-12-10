import { Ionicons } from '@expo/vector-icons';
import { Github, Figma, Mail, Twitter } from '@thesvg/react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View
} from 'react-native';
import { AnimatedWobble } from './animated-wobble';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Category, useCategories } from '../store/categoryStore';
import { useThemeStore } from '../store/themeStore';
import { TransactionType, useTransactions } from '../store/transactionStore';
import { useWallets } from '../store/walletStore';
import { formatDateISO, formatTime } from '../utils/generateId';
import { playTransactionSound } from '../utils/playSound';
import { BottomSheet } from './ui/bottom-sheet';

const PRIMARY = '#fbbf24';

const TYPE_META: Record<TransactionType, { label: string }> = {
  expense: { label: 'Expense' },
  income: { label: 'Income' },
};

const GAP = 10;
const AMOUNT_VERTICAL_PADDING = 40;

type SuccessData = {
  name: string;
  amount: number;
  type: TransactionType;
  category: Category;
  pending: boolean;
};

function formatAmount(raw: string): string {
  if (!raw) return '0.00';
  const [intPart, decPart] = raw.split('.');
  const grouped = (intPart || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return raw.includes('.') ? `${grouped}.${decPart ?? ''}` : grouped;
}

export function CreateTransactionForm({ initialType }: { initialType?: TransactionType }) {
  const router = useRouter();
  const { categories } = useCategories();
  const { addTransaction } = useTransactions();
  const { activeWallets } = useWallets();
  const { colors, isDark } = useThemeStore();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [type, setType] = useState<TransactionType>(initialType || 'expense');
  const [raw, setRaw] = useState('');
  const [pending, setPending] = useState(false);
  const [stage, setStage] = useState<'entry' | 'category'>('entry');
  const [txDate, setTxDate] = useState(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [success, setSuccess] = useState<SuccessData | null>(null);
  const [creating, setCreating] = useState(false);

  const cursorOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(cursorOpacity, {
          toValue: 0,
          duration: 520,
          useNativeDriver: true,
        }),
        Animated.delay(480),
        Animated.timing(cursorOpacity, {
          toValue: 1,
          duration: 520,
          useNativeDriver: true,
        }),
        Animated.delay(480),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [cursorOpacity]);

  const keySize = Math.min(88, Math.floor((width - 32 - GAP * 3) / 4));
  const cardWidth = (width - 32 - GAP) / 2;

  const keypadHeight = keySize * 4 + GAP * 3;
  const amountRowHeight = 8 + 56 + AMOUNT_VERTICAL_PADDING * 2;
  const contentHeight = 6 + 48 + amountRowHeight + 20 + 60 + 12 + keypadHeight + 8;
  const sheetRatio = Math.min(
    0.94,
    (contentHeight + 18 + Math.max(insets.bottom, 12)) / height
  );

  const display = formatAmount(raw);
  const isEmpty = raw.length === 0;
  const numericAmount = parseFloat(raw) || 0;
  const canContinue = numericAmount > 0;

  const filteredCategories = categories.filter(
    c => c.type === type && c.name !== 'From Notifications'
  );

  const changeType = (next: TransactionType) => {
    if (next === type) return;
    setType(next);
    setStage('entry');
  };

  const appendDigit = (digit: string) => {
    setRaw(prev => {
      if (prev.includes('.')) {
        const dec = prev.split('.')[1] || '';
        if (dec.length >= 2) return prev;
      } else if (prev.replace('.', '').length >= 9) {
        return prev;
      }
      if (prev === '0') return digit;
      return prev + digit;
    });
  };

  const appendDecimal = () => {
    setRaw(prev => {
      if (prev.includes('.')) return prev;
      return prev ? `${prev}.` : '0.';
    });
  };

  const backspace = () => setRaw(prev => prev.slice(0, -1));

  const goToCategories = () => {
    if (!canContinue) return;
    Haptics.selectionAsync().catch(() => { });
    setStage('category');
  };

  const handleDateChange = (_event: DateTimePickerEvent, picked?: Date) => {
    setShowDatePicker(false);
    if (picked) setTxDate(picked);
  };

  const handleSelectCategory = (category: Category) => {
    if (creating) return;
    setCreating(true);
    const name = category.name;

    addTransaction({
      name,
      amount: numericAmount,
      categoryId: category.id,
      categoryName: category.name,
      categoryIcon: category.icon,
      categoryColor: category.color,
      walletId: activeWallets[0]?.id || '',
      type,
      status: pending ? 'pending' : 'completed',
      currency: 'INR',
      date: formatDateISO(txDate),
      scheduledDate: undefined,
      time: formatTime(),
      notes: '',
      tags: [],
      personId: undefined,
      originalTxId: undefined,
      executedAt: undefined,
      clearedDate: undefined,
    });

    if (!pending) playTransactionSound(type);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });

    setSuccess({ name, amount: numericAmount, type, category, pending });
  };

  const closeAll = () => router.back();

  const surface = isDark ? colors.bg : '#FFFFFF';
  const softKey = isDark ? '#2C2C2E' : '#F6F6F8';
  const keyText = isDark ? colors.text : '#111111';
  const amountTextColor = isEmpty ? colors.textTertiary : colors.text;

  const renderDigitKey = (digit: string) => (
    <AnimatedWobble
      key={digit}
      onPress={() => {
        Haptics.selectionAsync().catch(() => { });
        appendDigit(digit);
      }}
      wobbleDeg={22}
    >
      <TouchableOpacity
        activeOpacity={0.65}
        onPress={() => {
          Haptics.selectionAsync().catch(() => { });
          appendDigit(digit);
        }}
        style={[s.key, { width: keySize, height: keySize, backgroundColor: softKey }]}
      >
        <Text style={[s.keyText, { color: keyText }]}>{digit}</Text>
      </TouchableOpacity>
    </AnimatedWobble>
  );

  return (
    <>
      <BottomSheet onClose={closeAll} heightRatio={sheetRatio} backgroundColor={surface}>
        {stage === 'entry' ? (
          <View style={s.root}>
            <View style={s.typeRow}>
              {(['expense', 'income'] as TransactionType[]).map(t => {
                const meta = TYPE_META[t];
                const active = type === t;
                const typeColor = t === 'income' ? colors.green : colors.red;
                return (
                  <TouchableOpacity
                    key={t}
                    activeOpacity={0.8}
                    onPress={() => changeType(t)}
                    style={[
                      s.typePill,
                      {
                        backgroundColor: active ? PRIMARY : `${typeColor}${isDark ? '26' : '14'}`,
                        borderColor: active ? PRIMARY : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[s.typeText, { color: keyText }]}>{meta.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={s.amountRow}>
              <Text style={[s.currency, { color: colors.textTertiary }]}>$</Text>
              <Text
                numberOfLines={1}
                style={[
                  s.amountText,
                  {
                    color: amountTextColor,
                    fontSize: display.length > 9 ? 40 : 54,
                  },
                ]}
              >
                {display}
              </Text>
              <Animated.View
                style={[
                  s.cursor,
                  { backgroundColor: colors.text, opacity: cursorOpacity },
                ]}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              accessibilityRole="switch"
              accessibilityState={{ checked: pending }}
              accessibilityLabel="Pending transaction"
              onPress={() => {
                Haptics.selectionAsync().catch(() => { });
                setPending(value => !value);
              }}
              style={[
                s.pendingRow,
                {
                  backgroundColor: pending
                    ? isDark ? '#3A311B' : '#FFF0BC'
                    : isDark ? '#29292B' : '#FFF8E6',
                },
              ]}
            >
              <View style={s.pendingCopy}>
                <Text style={[s.pendingText, { color: colors.text }]}>Pending</Text>
                <Text style={[s.pendingHint, { color: colors.textSecondary }]}>
                  Not counted until it clears
                </Text>
              </View>
              <View
                style={[
                  s.pendingTrack,
                  {
                    backgroundColor: pending
                      ? PRIMARY
                      : isDark ? '#505054' : '#D9D9DE',
                  },
                ]}
              >
                <View
                  style={[
                    s.pendingKnob,
                    { alignSelf: pending ? 'flex-end' : 'flex-start' },
                  ]}
                />
              </View>
            </TouchableOpacity>

            <View style={[s.keypad, { marginTop: 12 }]}>
              <View style={{ width: keySize * 3 + GAP * 2 }}>
                {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']].map(row => (
                  <View key={row[0]} style={[s.keyRow, { marginBottom: GAP }]}>
                    {row.map(renderDigitKey)}
                  </View>
                ))}
                <View style={s.keyRow}>
                  <View
                    style={[
                      s.key,
                      {
                        width: keySize,
                        height: keySize,
                        backgroundColor: isDark ? '#4A3B14' : '#FDF3D0',
                      },
                    ]}
                  >
                    <Text style={[s.currencyKey, { color: keyText }]}>$</Text>
                  </View>
                  {renderDigitKey('0')}
                  <TouchableOpacity
                    activeOpacity={0.65}
                    onPress={() => {
                      Haptics.selectionAsync().catch(() => { });
                      appendDecimal();
                    }}
                    style={[
                      s.key,
                      { width: keySize, height: keySize, backgroundColor: softKey },
                    ]}
                  >
                    <Text style={[s.keyText, { color: keyText }]}>,</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={{ width: keySize }}>
                <AnimatedWobble
                  wobbleDeg={20}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => { });
                    backspace();
                  }}
                >
                <TouchableOpacity
                  activeOpacity={0.65}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => { });
                    backspace();
                  }}
                  style={[
                    s.key,
                    {
                      width: keySize,
                      height: keySize,
                      marginBottom: GAP,
                      backgroundColor: isDark ? '#5A2A22' : '#FDE4DC',
                    },
                  ]}
                >
                  <Ionicons name="backspace-outline" size={26} color={keyText} />
                </TouchableOpacity>
                </AnimatedWobble>

                <AnimatedWobble
                  wobbleDeg={20}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => { });
                    setShowDatePicker(true);
                  }}
                >
                <TouchableOpacity
                  activeOpacity={0.65}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => { });
                    setShowDatePicker(true);
                  }}
                  style={[
                    s.key,
                    {
                      width: keySize,
                      height: keySize,
                      marginBottom: GAP,
                      backgroundColor: isDark ? '#1E3A8A' : '#DCE9FE',
                    },
                  ]}
                >
                  <Ionicons name="calendar-outline" size={26} color={keyText} />
                </TouchableOpacity>
                </AnimatedWobble>

                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={!canContinue}
                  onPress={goToCategories}
                  style={[
                    s.key,
                    {
                      width: keySize,
                      height: keySize * 2 + GAP,
                      backgroundColor: canContinue
                        ? isDark
                          ? '#FFFFFF'
                          : '#000000'
                        : isDark
                          ? '#3A3A3C'
                          : '#D1D1D6',
                    },
                  ]}
                >
                  <Ionicons
                    name="checkmark"
                    size={34}
                    color={canContinue ? (isDark ? '#000000' : '#FFFFFF') : '#FFFFFF'}
                  />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          <View style={s.categoryRoot}>
            <View style={s.categoryHeader}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setStage('entry')}
                style={[s.backBtn, { backgroundColor: softKey }]}
              >
                <Ionicons name="chevron-back" size={22} color={colors.text} />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={[s.categoryTitle, { color: colors.text }]}>
                  Select category
                </Text>
                <Text style={[s.categorySub, { color: colors.textSecondary }]}>
                  {formatAmount(raw)} · {TYPE_META[type].label}
                </Text>
              </View>
            </View>

            <ScrollView
              contentContainerStyle={s.categoryGrid}
              showsVerticalScrollIndicator={false}
            >
              {filteredCategories.map(category => (
                <TouchableOpacity
                  key={category.id}
                  activeOpacity={0.75}
                  onPress={() => handleSelectCategory(category)}
                  style={[
                    s.categoryCard,
                    { width: cardWidth, backgroundColor: softKey },
                  ]}
                >
                  <View
                    style={[
                      s.categoryIcon,
                      { backgroundColor: `${category.color}1F` },
                    ]}
                  >
                    <View
                      style={[
                        { width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
                        { backgroundColor: category.color },
                      ]}
                    >
                      <Text
                        style={[
                          { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: category.color === '#FF3B30' ? '#FFFFFF' : '#111111' },
                        ]}
                      >
                        {category.name.substring(0, 2)}
                      </Text>
                    </View>
                    {/* theSVG icon placeholder - replace with specific icon import */}
                    {/* <Github size={20} color={category.color} /> */}
                  </View>
                  <Text
                    style={[s.categoryName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {category.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </BottomSheet>

      {success && (
        <BottomSheet
          overlay
          onClose={closeAll}
          heightRatio={0.46}
          backgroundColor={surface}
        >
          <View style={s.successRoot}>
            <View style={[s.successIcon, { backgroundColor: colors.green }]}>
              <Ionicons name="checkmark" size={42} color="#FFFFFF" />
            </View>
            <Text style={[s.successTitle, { color: colors.text }]}>
              Transaction added
            </Text>
            <Text
              style={[
                s.successAmount,
                { color: success.type === 'income' ? colors.green : colors.red },
              ]}
            >
              {success.type === 'income' ? '+' : '−'}Rs{' '}
              {success.amount.toLocaleString('en-IN')}
            </Text>
            <Text style={[s.successMeta, { color: colors.textSecondary }]}>
              {success.category.name} · {success.pending ? 'Pending' : 'Completed'}
            </Text>

            <AnimatedWobble
              wobbleDeg={22}
              onPress={closeAll}
            >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={closeAll}
              style={[s.doneBtn, { backgroundColor: colors.text }]}
            >
              <Text style={[s.doneText, { color: colors.bg }]}>Done</Text>
            </TouchableOpacity>
            </AnimatedWobble>
          </View>
        </BottomSheet>
      )}

      {showDatePicker && (
        <DateTimePicker
          value={txDate}
          mode="date"
          display="default"
          onChange={handleDateChange}
        />
      )}
    </>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 16, paddingTop: 6 },
  typeRow: { flexDirection: 'row', gap: GAP },
  typePill: {
    flex: 1,
    height: 48,
    borderRadius: 999,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, letterSpacing: -0.2 },

  amountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginTop: 8,
    paddingVertical: AMOUNT_VERTICAL_PADDING,
    minHeight: 56,
  },
  currency: {
    fontFamily: 'Inter_500Medium',
    fontSize: 26,
    marginRight: 2,
    marginBottom: 8,
  },
  amountText: {
    fontFamily: 'Inter_700Bold',
    letterSpacing: -2.4,
    lineHeight: 56,
  },
  cursor: {
    width: 3,
    height: 50,
    borderRadius: 1.5,
    marginLeft: 3,
    marginBottom: 5,
  },

  pendingRow: {
    minHeight: 60,
    marginTop: 20,
    borderRadius: 18,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pendingCopy: { gap: 3 },
  pendingText: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  pendingHint: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  pendingTrack: {
    width: 44,
    height: 26,
    borderRadius: 13,
    padding: 3,
    justifyContent: 'center',
  },
  pendingKnob: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },

  keypad: { flexDirection: 'row', gap: GAP, alignSelf: 'center' },
  keyRow: { flexDirection: 'row', gap: GAP },
  key: { borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontFamily: 'Inter_500Medium', fontSize: 30 },
  currencyKey: { fontFamily: 'Inter_600SemiBold', fontSize: 24 },

  categoryRoot: { flex: 1, paddingHorizontal: 16, paddingTop: 6 },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTitle: { fontFamily: 'Inter_700Bold', fontSize: 19, letterSpacing: -0.4 },
  categorySub: { fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 2 },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
    paddingBottom: 20,
  },
  categoryCard: {
    height: 56,
    borderRadius: 16,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  categoryIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryName: { fontFamily: 'Inter_600SemiBold', fontSize: 14, flex: 1 },

  successRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  successTitle: { fontFamily: 'Inter_700Bold', fontSize: 21, letterSpacing: -0.5 },
  successAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    letterSpacing: -0.8,
    marginTop: 8,
  },
  successMeta: { fontFamily: 'Inter_400Regular', fontSize: 14, marginTop: 4 },
  doneBtn: {
    marginTop: 28,
    width: '100%',
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
});
