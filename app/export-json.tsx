import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Stack } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FormHeader } from '../components/form-header';
import { useThemeStore } from '../store/themeStore';
import { useTransactions } from '../store/transactionStore';

const NativeAlert =
  Platform.OS === 'web'
    ? ({ alert: (t: string, m: string) => alert(`${t}: ${m}`) } as any)
    : Alert;

export default function ExportJsonScreen() {
  const { transactions } = useTransactions();
  const { isDark, colors } = useThemeStore();
  const [copied, setCopied] = useState(false);

  const exported = useMemo(
    () =>
      transactions.map(tx => ({
        name: tx.name,
        amount: tx.amount,
        type: tx.type,
        status: tx.status,
        currency: tx.currency,
        walletId: tx.walletId,
        categoryId: tx.categoryId,
        categoryName: tx.categoryName,
        categoryIcon: tx.categoryIcon,
        categoryColor: tx.categoryColor,
        personId: tx.personId,
        originalTxId: tx.originalTxId,
        date: tx.date,
        time: tx.time,
        scheduledDate: tx.scheduledDate,
        executedAt: tx.executedAt,
        clearedDate: tx.clearedDate,
        notes: tx.notes,
        tags: tx.tags,
      })),
    [transactions],
  );

  const json = useMemo(() => JSON.stringify(exported, null, 2), [exported]);

  const handleCopy = async () => {
    if (exported.length === 0) {
      NativeAlert.alert('Nothing to export', 'There are no transactions yet.');
      return;
    }
    try {
      await Clipboard.setStringAsync(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      NativeAlert.alert('Copy failed', 'Select the text and copy it by hand.');
    }
  };

  const handleShare = async () => {
    if (exported.length === 0) {
      NativeAlert.alert('Nothing to export', 'There are no transactions yet.');
      return;
    }
    try {
      if (Platform.OS === 'web') {
        await handleCopy();
        return;
      }
      await Share.share({ message: json });
    } catch {
      NativeAlert.alert('Share failed', 'Try the copy button instead.');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.bg }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <FormHeader title="Export JSON" />

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.form}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {exported.length} transaction{exported.length === 1 ? '' : 's'}
          </Text>
          <Text style={[styles.hint, { color: colors.textTertiary }]}>
            This is the same format as Import JSON. Copy it and keep it as a backup.
          </Text>

          <TextInput
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.surface,
                borderColor: isDark ? '#3A3A3C' : '#E8E8ED',
              },
            ]}
            multiline
            editable={false}
            selectTextOnFocus
            value={json || '[]'}
          />

          <View style={styles.btnRow}>
            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              activeOpacity={0.8}
              onPress={handleCopy}
            >
              <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={18} color={colors.text} />
              <Text style={[styles.saveBtnText, { color: colors.text }]}>
                {copied ? 'Copied' : 'Copy'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
              activeOpacity={0.8}
              onPress={handleShare}
            >
              <Ionicons name="share-outline" size={18} color={isDark ? '#000' : '#FFF'} />
              <Text style={[styles.saveBtnText, { color: isDark ? '#000' : '#FFF' }]}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 60 },
  form: { gap: 12 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
  hint: { fontFamily: 'Inter_400Regular', fontSize: 12, marginBottom: 8, lineHeight: 18 },
  input: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 13,
    minHeight: 250,
    maxHeight: 400,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    textAlignVertical: 'top',
  },
  btnRow: { flexDirection: 'row', gap: 12, marginTop: 15 },
  saveBtn: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 16 },
});
