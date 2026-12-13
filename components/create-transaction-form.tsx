import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedWobble } from './animated-wobble';
import { CategoryGlow } from './category-glow';
import { CategoryIcon } from './category-icon';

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
const CATEGORY_GAP = 8;
const AMOUNT_VERTICAL_PADDING = 30;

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

export function CreateTransactionForm({
  initialType,
  editId,
  onClose,
}: {
  initialType?: TransactionType;
  editId?: string;
  /** Called instead of router.back() when the form is shown as an overlay. */
  onClose?: () => void;
}) {
  const router = useRouter();
  const { categories } = useCategories();
  const { transactions, addTransaction, updateTransaction } = useTransactions();
  const { activeWallets } = useWallets();
  const { colors, isDark } = useThemeStore();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const editingTx = useMemo(
    () => (editId ? transactions.find(tx => tx.id === editId) : undefined),
    [editId, transactions]
  );
  const isEditMode = !!editingTx;

  const [type, setType] = useState<TransactionType>(initialType || 'expense');
  const [raw, setRaw] = useState('');
  const [pending, setPending] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const titleEdited = useRef(false);
  const [success, setSuccess] = useState<SuccessData | null>(null);
  const [creating, setCreating] = useState(false);

  // Fill the form with the transaction that is being edited.
  const hydrated = useRef(false);
  useEffect(() => {
    if (!editingTx || hydrated.current) return;
    hydrated.current = true;
    setType(editingTx.type);
    setRaw(editingTx.amount ? String(editingTx.amount) : '');
    setPending(editingTx.status === 'pending');
    setSelectedCategoryId(editingTx.categoryId || null);
    setTitle(editingTx.name || '');
    setNotes(editingTx.notes || '');
    titleEdited.current = true;
  }, [editingTx]);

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
  const stripSize = Math.floor((width - 32 - CATEGORY_GAP * 4) / 5);

  const keypadHeight = keySize * 4 + GAP * 3;
  const amountRowHeight = 8 + 56 + AMOUNT_VERTICAL_PADDING * 2;
  const contentHeight =
    6 + 48 + amountRowHeight + 10 + 44 + 10 + stripSize + 12 + 52 + 12 + keypadHeight + 8;
  const sheetRatio = Math.min(
    0.94,
    (contentHeight + 18 + Math.max(insets.bottom, 12)) / height
  );

  const display = formatAmount(raw);
  const isEmpty = raw.length === 0;
  const numericAmount = parseFloat(raw) || 0;
  const canContinue = numericAmount > 0;

  const filteredCategories = useMemo(
    () => categories.filter(c => c.type === type && c.name !== 'From Notifications'),
    [categories, type]
  );

  const txCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      map[tx.categoryId] = (map[tx.categoryId] || 0) + 1;
    }
    return map;
  }, [transactions]);

  const rankedCategories = useMemo(
    () =>
      [...filteredCategories].sort(
        (a, b) => (txCounts[b.id] || 0) - (txCounts[a.id] || 0)
      ),
    [filteredCategories, txCounts]
  );

  const selectedCategory =
    rankedCategories.find(c => c.id === selectedCategoryId) || null;
  const canSubmit = canContinue && selectedCategory !== null;

  const changeType = (next: TransactionType) => {
    if (next === type) return;
    setType(next);
    setSelectedCategoryId(null);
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

  const appendDoubleZero = () => {
    setRaw(prev => {
      if (!prev || prev === '0') return prev;
      if (prev.includes('.')) {
        const [intPart, decPart = ''] = prev.split('.');
        if (decPart.length >= 2) return prev;
        return `${intPart}.${(decPart + '00').slice(0, 2)}`;
      }
      const room = 9 - prev.length;
      if (room <= 0) return prev;
      return prev + '0'.repeat(Math.min(2, room));
    });
  };

  const backspace = () => setRaw(prev => prev.slice(0, -1));

  const handleConfirm = () => {
    if (!canSubmit || !selectedCategory) return;
    Haptics.selectionAsync().catch(() => { });
    handleSelectCategory(selectedCategory);
  };

  const handleSelectCategory = (category: Category) => {
    if (creating) return;
    setCreating(true);
    const name = title.trim() || category.name;

    if (editingTx) {
      updateTransaction({
        ...editingTx,
        name,
        amount: numericAmount,
        categoryId: category.id,
        categoryName: category.name,
        categoryIcon: category.icon,
        categoryColor: category.color,
        type,
        status: pending ? 'pending' : 'completed',
        notes: notes.trim(),
      });
    } else {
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
        date: formatDateISO(new Date()),
        scheduledDate: undefined,
        time: formatTime(),
        notes: notes.trim(),
        tags: [],
        personId: undefined,
        originalTxId: undefined,
        executedAt: undefined,
        clearedDate: undefined,
      });
    }

    if (!pending && !editingTx) playTransactionSound(type);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });

    setSuccess({ name, amount: numericAmount, type, category, pending });
  };

  const closeAll = () => (onClose ? onClose() : router.back());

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
                  <Text style={[s.typeText, { color: active ? '#111111' : keyText }]}>{meta.label}</Text>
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

          <View style={s.detailRow}>
            <TextInput
              value={title}
              onChangeText={value => {
                titleEdited.current = true;
                setTitle(value);
              }}
              placeholder={selectedCategory?.name || 'Title'}
              placeholderTextColor={colors.textTertiary}
              maxLength={60}
              returnKeyType="next"
              style={[
                s.detailInput,
                s.titleInput,
                { color: colors.text, backgroundColor: isDark ? '#232326' : '#F7F7FA' },
              ]}
            />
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
                s.pendingPill,
                {
                  backgroundColor: pending
                    ? isDark ? 'rgba(251,191,36,0.18)' : '#FFF0BC'
                    : colors.surface,
                  borderColor: pending ? PRIMARY : colors.border,
                },
              ]}
            >
              <Text style={[s.pendingText, { color: colors.text }]}>Pending</Text>
              <View
                style={[
                  s.pendingTrack,
                  { backgroundColor: pending ? PRIMARY : colors.border },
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
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.categoryStrip}
            style={s.categoryStripScroll}
          >
            {rankedCategories.map(category => {
              const active = category.id === selectedCategoryId;
              return (
                <TouchableOpacity
                  key={category.id}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={category.name}
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => { });
                    setSelectedCategoryId(category.id);
                    if (!titleEdited.current) setTitle(category.name);
                  }}
                  style={[
                    s.categoryBubble,
                    {
                      width: stripSize,
                      height: stripSize,
                      backgroundColor: isDark ? '#232326' : '#F7F7FA',
                      borderColor: active
                        ? PRIMARY
                        : isDark
                          ? 'rgba(255,255,255,0.05)'
                          : 'rgba(17,17,17,0.04)',
                      borderWidth: active ? 2 : StyleSheet.hairlineWidth,
                    },
                  ]}
                >
                  <CategoryGlow color={category.color} />
                  <CategoryIcon
                    name={category.icon}
                    size={Math.round(stripSize * 0.64)}
                    color={category.color}
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Description"
            placeholderTextColor={colors.textTertiary}
            maxLength={120}
            returnKeyType="done"
            style={[
              s.detailInput,
              s.notesInput,
              {
                color: colors.text,
                backgroundColor: isDark ? '#232326' : '#F7F7FA',
                marginTop: 12,
              },
            ]}
          />

          <View style={[s.keypad, { marginTop: 12 }]}>
            <View style={{ width: keySize * 3 + GAP * 2 }}>
              {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9']].map(row => (
                <View key={row[0]} style={[s.keyRow, { marginBottom: GAP }]}>
                  {row.map(renderDigitKey)}
                </View>
              ))}
              <View style={s.keyRow}>
                <TouchableOpacity
                  activeOpacity={0.65}
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => { });
                    appendDoubleZero();
                  }}
                  style={[
                    s.key,
                    { width: keySize, height: keySize, backgroundColor: softKey },
                  ]}
                >
                  <Text style={[s.keyText, { color: keyText }]}>00</Text>
                </TouchableOpacity>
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
                  <Text style={[s.keyText, { color: keyText }]}>.</Text>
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

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={!canSubmit}
                onPress={handleConfirm}
                style={[
                  s.key,
                  {
                    width: keySize,
                    height: keySize * 3 + GAP * 2,
                    backgroundColor: canSubmit
                      ? isDark
                        ? PRIMARY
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
                  color={canSubmit ? (isDark ? '#111111' : '#FFFFFF') : '#FFFFFF'}
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
              {isEditMode ? 'Transaction updated' : 'Transaction added'}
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

  pendingPill: {
    height: 44,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 6,
  },
  pendingText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  pendingTrack: {
    width: 38,
    height: 22,
    borderRadius: 11,
    padding: 2,
    justifyContent: 'center',
  },
  pendingKnob: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
  },

  keypad: { flexDirection: 'row', gap: GAP, alignSelf: 'center' },
  keyRow: { flexDirection: 'row', gap: GAP },
  key: { borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontFamily: 'Inter_500Medium', fontSize: 30 },

  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
  detailInput: {
    height: 44,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
  },
  titleInput: { flex: 1, minWidth: 0 },
  notesInput: { height: 52 },

  categoryStripScroll: { marginTop: 10, marginHorizontal: -16 },
  categoryStrip: {
    flexDirection: 'row',
    gap: CATEGORY_GAP,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  categoryBubble: {
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },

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
