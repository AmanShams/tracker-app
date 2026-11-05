import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FormHeader } from '../components/form-header';

import { Category, useCategories } from '../store/categoryStore';
import { useTransactions, TransactionStatus, TransactionType } from '../store/transactionStore';
import { useWallets, Wallet } from '../store/walletStore';
import { useBudgets, Budget } from '../store/budgetStore';
import { useThemeStore } from '../store/themeStore';
import { formatDateISO, formatTime } from '../utils/generateId';
import { playTransactionSound } from '../utils/playSound';

const SPACE = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 };

// ─── Status Badge Options ──────────────────────────────────────────────────

const STATUS_OPTIONS: { value: TransactionStatus; label: string; icon: string }[] = [
  { value: 'completed', label: 'Completed', icon: 'checkmark-circle' },
  { value: 'pending', label: 'Pending', icon: 'time-outline' },
  { value: 'scheduled', label: 'Scheduled', icon: 'calendar-outline' },
];

export default function AddTransactionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    type?: 'income' | 'expense';
    category?: string;
    budgetId?: string;
    editId?: string;
  }>();

  const { categories } = useCategories();
  const { addTransaction, updateTransaction, deleteTransaction, transactions, walletBalances, totalBalance } =
    useTransactions();
  const { activeWallets } = useWallets();
  const { budgets, updateBudgetSpent } = useBudgets();
  const { isDark, colors } = useThemeStore();

  // ── Determined Transaction Mode ──

  const isEditMode = !!params.editId;
  const editingTx = isEditMode
    ? transactions.find(t => t.id === params.editId)
    : undefined;

  // Type: if editing, use original. If param type, use that. Otherwise default to expense.
  const determinedType: TransactionType = editingTx
    ? editingTx.type
    : (params.budgetId ? 'expense' : (params.type || 'expense'));

  // ── Form State ──

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedWallet, setSelectedWallet] = useState<Wallet | null>(null);
  const [status, setStatus] = useState<TransactionStatus>('completed');
  const [scheduledDate, setScheduledDate] = useState('');
  const [isBudgetLinked, setIsBudgetLinked] = useState(false);
  const [selectedBudgetId, setSelectedBudgetId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(() => formatDateISO());
  const [time, setTime] = useState(() => formatTime());
  const [dateObj, setDateObj] = useState(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showScheduledPicker, setShowScheduledPicker] = useState(false);
  const numAmount = parseFloat(amount.replace(/[\s,]/g, '') || '0');
  const isSpent = determinedType === 'expense' || (selectedCategory?.type === 'expense');
  const isOverBalance =
    isSpent && !isNaN(numAmount) && amount !== '' && numAmount > (walletBalances[selectedWallet?.id || ''] || 0);

  // ── Load editing data ──

  useEffect(() => {
    if (editingTx) {
      setName(editingTx.name);
      setAmount(editingTx.amount.toString());
      setNotes(editingTx.notes || '');
      setDate(editingTx.date);
      setTime(editingTx.time);
      setStatus(editingTx.status);
      setScheduledDate(editingTx.scheduledDate || '');

      // Sync dateObj from editing date string
      const parsed = parseDateFromISO(editingTx.date);
      if (parsed) setDateObj(parsed);

      const cat = categories.find(c => c.name === editingTx.categoryName);
      if (cat) setSelectedCategory(cat);

      const wallet = activeWallets.find(w => w.id === editingTx.walletId);
      if (wallet) setSelectedWallet(wallet);

      if (editingTx.budgetId) {
        setIsBudgetLinked(true);
        setSelectedBudgetId(editingTx.budgetId);
      }
    } else if (params.budgetId) {
      const budget = budgets.find(b => b.id === params.budgetId);
      if (budget) {
        setIsBudgetLinked(true);
        setSelectedBudgetId(budget.id);
        const cat = categories.find(c => c.name === budget.linkedCategoryName);
        if (cat) setSelectedCategory(cat);
      }
    } else if (params.category) {
      const cat = categories.find(c => c.name === params.category);
      if (cat) setSelectedCategory(cat);
    }

    // Set default wallet
    if (!selectedWallet && activeWallets.length > 0) {
      setSelectedWallet(activeWallets[0]);
    }
  }, [editingTx, params.budgetId, params.category, categories, budgets, transactions]);

  // ── Date/Time picker helpers ──

  const parseDateFromISO = useCallback((isoStr: string): Date | null => {
    const parts = isoStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }, []);

  const formatDateToISO = useCallback((d: Date): string => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }, []);

  const onDateChange = useCallback((_event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setDateObj(selectedDate);
      setDate(formatDateToISO(selectedDate));
    }
  }, [formatDateToISO]);

  const onTimeChange = useCallback((_event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowTimePicker(false);
    if (selectedDate) {
      setDateObj(prev => {
        const updated = new Date(prev);
        updated.setHours(selectedDate.getHours(), selectedDate.getMinutes(), 0, 0);
        setTime(updated.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        }).toLowerCase());
        return updated;
      });
    }
  }, []);

  const onScheduledDateChange = useCallback((_event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowScheduledPicker(false);
    if (selectedDate) {
      setScheduledDate(formatDateToISO(selectedDate));
    }
  }, [formatDateToISO]);

  // ── Filtered Data ──

  const filteredCategories = useMemo(() => {
    if (editingTx) return categories.filter(c => c.type === editingTx.type);
    const type = params.type || 'expense';
    return categories.filter(c => c.type === type);
  }, [categories, params.type, editingTx]);

  const availableBudgets = useMemo(() => {
    if (!selectedCategory) return [];
    return budgets.filter(b => b.linkedCategoryName === selectedCategory.name);
  }, [selectedCategory, budgets]);

  const showLinkSection = selectedCategory && availableBudgets.length > 0;

  // Auto-select budget
  useEffect(() => {
    if (isBudgetLinked && availableBudgets.length > 0 && !selectedBudgetId) {
      setSelectedBudgetId(availableBudgets[0].id);
    }
  }, [isBudgetLinked, availableBudgets, selectedBudgetId]);

  // ── Save Handler ──

  const handleSave = () => {
    if (!name || !amount) return;
    if (!selectedCategory) return;

    const numAmountValue = parseFloat(amount.replace(/[\s,]/g, ''));

    if (isEditMode && editingTx) {
      updateTransaction({
        ...editingTx,
        name,
        amount: numAmountValue,
        categoryId: selectedCategory?.id || '',
        categoryName: selectedCategory?.name || '',
        categoryIcon: selectedCategory?.icon || 'help-circle-outline',
        categoryColor: selectedCategory?.color || colors.accent,
        walletId: selectedWallet?.id || activeWallets[0]?.id || '',
        type: determinedType,
        status,
        date: status === 'scheduled' ? scheduledDate || date : date,
        scheduledDate: status === 'scheduled' ? scheduledDate || date : undefined,
        time,
        notes,
        budgetId: isBudgetLinked ? selectedBudgetId || undefined : undefined,
      });

      // Adjust budget spent
      if (editingTx.budgetId) {
        updateBudgetSpent(editingTx.budgetId, -editingTx.amount);
      }
      if (isBudgetLinked && selectedBudgetId) {
        updateBudgetSpent(selectedBudgetId, numAmountValue);
      }
    } else {
      addTransaction({
        name,
        amount: numAmountValue,
        categoryId: selectedCategory?.id || '',
        categoryName: selectedCategory?.name || '',
        categoryIcon: selectedCategory?.icon || 'help-circle-outline',
        categoryColor: selectedCategory?.color || colors.accent,
        walletId: selectedWallet?.id || activeWallets[0]?.id || '',
        type: determinedType,
        status,
        currency: 'INR',
        date: status === 'scheduled' ? scheduledDate || date : date,
        scheduledDate: status === 'scheduled' ? scheduledDate || date : undefined,
        time,
        notes,
        tags: [],
        budgetId: isBudgetLinked ? selectedBudgetId || undefined : undefined,
        personId: undefined,
        originalTxId: undefined,
        executedAt: undefined,
        clearedDate: undefined,
      });

      if (isBudgetLinked && selectedBudgetId) {
        updateBudgetSpent(selectedBudgetId, numAmountValue);
      }
    }
    // Only ring on new completed transactions (balance-affecting)
    if (!isEditMode && status === 'completed') {
      playTransactionSound(determinedType);
    }
    router.back();
  };

  const title = isEditMode
    ? 'Edit Transaction'
    : params.type === 'income'
    ? 'Add Income'
    : 'Add Expense';

  return (
    <SafeAreaView style={[s.safeArea, { backgroundColor: colors.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <FormHeader title={title} />

      <ScrollView
        contentContainerStyle={s.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Transaction Type Tabs (only if NOT editing) ── */}
        {!isEditMode && (
          <View style={s.typeRow}>
            {(['expense', 'income'] as TransactionType[]).map(t => {
              const active = determinedType === t;
              const icons: Record<string, string> = {
                expense: 'arrow-up-outline',
                income: 'arrow-down-outline',
              };
              return (
                <TouchableOpacity
                  key={t}
                  onPress={() => {
                    setSelectedCategory(null);
                    setSelectedBudgetId(null);
                    setIsBudgetLinked(false);
                    router.setParams({ type: t as any });
                  }}
                  activeOpacity={0.7}
                  style={[
                    s.typePill,
                    { backgroundColor: colors.bg, borderColor: colors.border },
                    active && { backgroundColor: colors.accent + '20', borderColor: colors.accent },
                  ]}
                >
                  <Ionicons
                    name={icons[t] as any}
                    size={14}
                    color={active ? colors.accent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      s.typePillText,
                      { color: active ? colors.accent : colors.textSecondary },
                    ]}
                  >
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* ── From Notification Banner ── */}
        {selectedCategory?.name === 'From Notifications' && (
          <View
            style={[
              s.infoBox,
              { backgroundColor: colors.accent + '15', borderColor: colors.accent + '30' },
            ]}
          >
            <Ionicons name="information-circle-outline" size={18} color={colors.accent} />
            <Text style={[s.infoText, { color: colors.text }]}>
              This transaction was added via notification. Please select a proper category below.
            </Text>
          </View>
        )}

        {/* ── Wallet Picker ── */}
        {!isEditMode && (
          <View style={[s.field, { borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6' }]}>
            <Text style={[s.label, { color: colors.textSecondary }]}>Wallet</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipScroll}>
              {activeWallets.map(w => {
                const isActive = selectedWallet?.id === w.id;
                return (
                  <TouchableOpacity
                    key={w.id}
                    onPress={() => setSelectedWallet(w)}
                    activeOpacity={0.7}
                    style={[
                      s.chip,
                      { backgroundColor: isDark ? colors.bg : '#F2F2F7' },
                      isActive && {
                        backgroundColor: w.color + '20',
                        borderColor: w.color,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <Ionicons name={w.icon as any} size={14} color={w.color} />
                    <Text
                      style={[
                        s.chipText,
                        { color: isActive ? w.color : colors.textSecondary },
                        isActive && { fontFamily: 'Inter_600SemiBold' },
                      ]}
                    >
                      {w.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* ── Name ── */}
        <View style={[s.field, { borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6' }]}>
          <Text style={[s.label, { color: colors.textSecondary }]}>Name</Text>
          <TextInput
            style={[s.input, { color: colors.text }]}
            value={name}
            onChangeText={setName}
            placeholder={'Spending details'}
            placeholderTextColor={colors.textSecondary}
          />
        </View>

        {/* ── Amount ── */}
        <View style={[s.field, { borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6' }]}>
          <Text style={[s.label, { color: colors.textSecondary }]}>Amount</Text>
          <TextInput
            style={[s.amountInput, { color: colors.text }]}
            value={amount}
            onChangeText={setAmount}
            placeholder="Rs 0.00"
            placeholderTextColor={colors.textSecondary}
            keyboardType="numeric"
            autoFocus={!!params.budgetId}
          />
          {isOverBalance && (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
              <Ionicons name="warning-outline" size={14} color={colors.red} style={{ marginRight: 4 }} />
              <Text style={{ fontFamily: 'Inter_600SemiBold', fontSize: 12, color: colors.red }}>
                Exceeds wallet balance (Rs {(walletBalances[selectedWallet?.id || ''] || 0).toLocaleString()})
              </Text>
            </View>
          )}
        </View>

        {/* ── Category Selection ── */}
        <View style={[s.field, { borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6' }]}>
            <Text style={[s.label, { color: colors.textSecondary }]}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipScroll}>
              {filteredCategories.map(cat => {
                const isActive = selectedCategory?.id === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => {
                      setSelectedCategory(cat);
                      setIsBudgetLinked(false);
                      setSelectedBudgetId(null);
                    }}
                    activeOpacity={0.7}
                    style={[
                      s.chip,
                      { backgroundColor: isDark ? colors.bg : '#F2F2F7' },
                      isActive && {
                        backgroundColor: (cat.color || colors.primary) + '15',
                        borderColor: cat.color,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <View style={[s.catIcon, { backgroundColor: cat.color }]}>
                      <Ionicons name={cat.icon as any} size={12} color="#FFF" />
                    </View>
                    <Text
                      style={[
                        s.chipText,
                        { color: isActive ? cat.color : colors.textSecondary },
                        isActive && { fontFamily: 'Inter_600SemiBold' },
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

        {/* ── Status Picker ── */}
        <View style={[s.field, { borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6' }]}>
          <Text style={[s.label, { color: colors.textSecondary }]}>Status</Text>
          <View style={s.statusRow}>
            {STATUS_OPTIONS.map(opt => {
              const isActive = status === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => setStatus(opt.value)}
                  activeOpacity={0.7}
                  style={[
                    s.statusPill,
                    { backgroundColor: colors.bg, borderColor: colors.border },
                    isActive && { backgroundColor: colors.accent + '20', borderColor: colors.accent },
                  ]}
                >
                  <Ionicons
                    name={opt.icon as any}
                    size={12}
                    color={isActive ? colors.accent : colors.textSecondary}
                  />
                  <Text
                    style={[s.statusPillText, { color: isActive ? colors.accent : colors.textSecondary }]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ── Scheduled Date (conditional) ── */}
        {status === 'scheduled' && (
          <View style={[s.field, { borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6' }]}>
            <Text style={[s.label, { color: colors.textSecondary }]}>Scheduled Date</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setShowScheduledPicker(true)}
              style={[s.pickerButton, { borderColor: colors.border }]}
            >
              <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} style={{ marginRight: 8 }} />
              <Text style={[s.pickerText, { color: scheduledDate ? colors.text : colors.textSecondary }]}>
                {scheduledDate || 'Pick a date'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Link to Budget (non-transfer expenses only) ── */}
        {showLinkSection && (
          <View
            style={[
              s.linkSection,
              {
                backgroundColor: isDark ? '#1C1C1E' : '#F9F9FB',
                borderColor: isDark ? '#2C2C2E' : '#EDEEF2',
              },
            ]}
          >
            <View style={s.linkHeader}>
              <View style={s.linkTextCol}>
                <Text style={[s.linkTitle, { color: colors.text }]}>Link to Budget</Text>
                <Text style={[s.linkSubtitle, { color: colors.textSecondary }]}>Deduct from allocated budget</Text>
              </View>
              <Switch
                value={isBudgetLinked}
                onValueChange={setIsBudgetLinked}
                trackColor={{ false: isDark ? '#2C2C2E' : '#ECECEF', true: colors.accent }}
                thumbColor={'#FFFFFF'}
              />
            </View>

            {isBudgetLinked && availableBudgets.length > 0 && (
              <View style={[s.budgetPicker, { borderTopColor: colors.separator }]}>
                <Text style={[s.miniLabel, { color: colors.textSecondary }]}>Linked Budget</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chipScroll}>
                  {availableBudgets.map(b => {
                    const isActive = selectedBudgetId === b.id;
                    return (
                      <TouchableOpacity
                        key={b.id}
                        onPress={() => setSelectedBudgetId(b.id)}
                        activeOpacity={0.7}
                        style={[
                          s.chip,
                          { backgroundColor: isDark ? '#111' : '#FFF', borderColor: colors.separator },
                          isActive && {
                            backgroundColor: colors.bg,
                            borderColor: colors.text,
                          },
                        ]}
                      >
                        <View style={[s.budIcon, { backgroundColor: b.color }]}>
                          <Ionicons name={b.icon as any} size={10} color="#FFF" />
                        </View>
                        <Text
                          style={[
                            s.chipText,
                            { color: isActive ? colors.text : colors.textSecondary },
                            isActive && { fontFamily: 'Inter_600SemiBold' },
                          ]}
                        >
                          {b.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </View>
        )}

        {/* ── Date & Time (Native Pickers) ── */}
        <View style={s.row}>
          <View
            style={[
              s.field,
              {
                flex: 1,
                marginRight: SPACE.sm,
                borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6',
              },
            ]}
          >
            <Text style={[s.label, { color: colors.textSecondary }]}>Date</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setShowDatePicker(true)}
              style={[s.pickerButton, { borderColor: colors.border }]}
            >
              <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} style={{ marginRight: 8 }} />
              <Text style={[s.pickerText, { color: colors.text }]}>{date}</Text>
            </TouchableOpacity>
          </View>
          <View
            style={[
              s.field,
              {
                flex: 1,
                marginLeft: SPACE.sm,
                borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6',
              },
            ]}
          >
            <Text style={[s.label, { color: colors.textSecondary }]}>Time</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setShowTimePicker(true)}
              style={[s.pickerButton, { borderColor: colors.border }]}
            >
              <Ionicons name="time-outline" size={16} color={colors.textSecondary} style={{ marginRight: 8 }} />
              <Text style={[s.pickerText, { color: colors.text }]}>{time}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Notes ── */}
        <View
          style={[
            s.field,
            { borderBottomColor: isDark ? '#3A3A3C' : '#D1D1D6' },
          ]}
        >
          <Text style={[s.label, { color: colors.textSecondary }]}>Notes</Text>
          <TextInput
            style={[s.textArea, { color: colors.text }]}
            value={notes}
            onChangeText={setNotes}
            placeholder="Additional details..."
            placeholderTextColor={colors.textSecondary}
            multiline
          />
        </View>

        {/* ── Delete Button (edit mode only) ── */}          {isEditMode && editingTx && (
          <TouchableOpacity
            style={[s.deleteBtn, { borderColor: colors.red }]}
            onPress={() => {
              if (editingTx?.budgetId) {
                updateBudgetSpent(editingTx.budgetId, -editingTx.amount);
              }
              deleteTransaction(editingTx.id);
              router.back();
            }}
          >
            <Ionicons name="trash-outline" size={18} color={colors.red} style={{ marginRight: 6 }} />
            <Text style={[s.deleteBtnText, { color: colors.red }]}>Delete Transaction</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* ── Native Date/Time Pickers (rendered at root level for Android dialog) ── */}
      {showDatePicker && (
        <DateTimePicker
          key="date-picker"
          value={dateObj}
          mode="date"
          display="default"
          onChange={onDateChange}
        />
      )}
      {showTimePicker && (
        <DateTimePicker
          key="time-picker"
          value={dateObj}
          mode="time"
          display="default"
          is24Hour={false}
          onChange={onTimeChange}
        />
      )}
      {showScheduledPicker && (
        <DateTimePicker
          key="scheduled-picker"
          value={parseDateFromISO(scheduledDate) || new Date()}
          mode="date"
          display="default"
          onChange={onScheduledDateChange}
        />
      )}

      {/* ── Save Button ── */}
      <View style={s.bottomContainer}>
        <TouchableOpacity
          activeOpacity={0.8}
          style={[
            s.saveBtn,
            { backgroundColor: colors.primary },
            (!name || !amount || !selectedCategory) && { opacity: 0.5 },
          ]}
          onPress={handleSave}
          disabled={!name || !amount || !selectedCategory}
        >
          <Text style={[s.saveBtnText, { color: isDark ? '#000' : '#FFF' }]}>
            {isEditMode ? 'Update Transaction' : 'Save Transaction'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingBottom: 120, paddingTop: 0 },
  field: { marginBottom: 8, borderBottomWidth: 1.2, paddingBottom: 4 },
  label: { fontFamily: 'Inter_500Medium', fontSize: 13, marginBottom: 4 },
  input: { fontFamily: 'Inter_600SemiBold', fontSize: 16, paddingVertical: 8, letterSpacing: -0.2 },
  amountInput: { fontFamily: 'Inter_700Bold', fontSize: 32, paddingVertical: 10, letterSpacing: -1 },
  textArea: { fontFamily: 'Inter_400Regular', fontSize: 15, minHeight: 60, paddingVertical: 8 },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    gap: 10,
  },
  infoText: { fontFamily: 'Inter_500Medium', fontSize: 12, flex: 1, lineHeight: 16 },

  typeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  typePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  typePillText: { fontFamily: 'Inter_600SemiBold', fontSize: 13 },

  chipScroll: { paddingVertical: 4, gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipText: { fontFamily: 'Inter_400Regular', fontSize: 14 },
  catIcon: { width: 22, height: 22, borderRadius: 7, justifyContent: 'center', alignItems: 'center', marginRight: 4 },

  statusRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusPillText: { fontFamily: 'Inter_500Medium', fontSize: 12 },

  linkSection: { borderRadius: 16, padding: 12, marginVertical: 6, borderWidth: 1 },
  linkHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  linkTextCol: { flex: 1, paddingRight: 10 },
  linkTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
  linkSubtitle: { fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 },
  budgetPicker: { marginTop: 10, borderTopWidth: 1, paddingTop: 10 },
  miniLabel: { fontFamily: 'Inter_500Medium', fontSize: 11, textTransform: 'uppercase', marginBottom: 6 },
  budIcon: { width: 18, height: 18, borderRadius: 5, justifyContent: 'center', alignItems: 'center', marginRight: 4 },

  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  pickerText: { fontFamily: 'Inter_600SemiBold', fontSize: 16, letterSpacing: -0.2 },
  row: { flexDirection: 'row', marginBottom: 8 },
  bottomContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'android' ? 20 : 30,
    left: 20,
    right: 20,
  },
  saveBtn: { borderRadius: 18, paddingVertical: 18, alignItems: 'center' },
  saveBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 40,
  },
  deleteBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 15 },
});
