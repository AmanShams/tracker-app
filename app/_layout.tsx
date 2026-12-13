import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { View, Platform, AppState } from 'react-native';
import Constants from 'expo-constants';
import 'react-native-reanimated';
import { migrateIfNeeded } from '../storage/migrate';
import { CategoryProvider, useCategories } from '../store/categoryStore';
import { TransactionProvider, useTransactions } from '../store/transactionStore';
import { WalletProvider, useWallets } from '../store/walletStore';
import { ReminderProvider, useReminders } from '../store/reminderStore';
import { PersonProvider } from '../store/personStore';
import { LoanProvider } from '../store/loanStore';
import { ReservationProvider } from '../store/reservationStore';
import { RecurringProvider } from '../store/recurringStore';
import { useThemeStore } from '../store/themeStore';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { scheduleWeeklySummary } from '../notifications/scheduleWeeklySummary';

SplashScreen.preventAutoHideAsync();

export const unstable_settings = {
  anchor: '(tabs)',
};

function HydrationHandler({ children, fontsLoaded }: { children: React.ReactNode, fontsLoaded: boolean }) {
  const { isLoaded: remindersLoaded } = useReminders();
  const { isLoaded: categoriesLoaded } = useCategories();
  const { isLoaded: walletsLoaded } = useWallets();
  const { isLoaded: transactionsLoaded, refreshTransactions } = useTransactions();

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        refreshTransactions();
      }
    });
    return () => subscription.remove();
  }, [refreshTransactions]);

  const allLoaded =
    fontsLoaded &&
    remindersLoaded &&
    categoriesLoaded &&
    walletsLoaded &&
    transactionsLoaded;

  useEffect(() => {
    if (allLoaded) {
      SplashScreen.hideAsync();

      // Schedule daily reminder for 8:00 PM (Native only, non-Expo Go)
      const isNative = Platform.OS !== 'web';
      const isExpoGo = Constants.appOwnership === 'expo';

      if (isNative && !isExpoGo) {
        try {
          const notifee = require('@notifee/react-native').default;
          const { handleExpenseReply } = require('../notifications/notificationReplyHandler');

          // Handle foreground events
          const unsubscribe = notifee.onForegroundEvent(async (event: any) => {
            await handleExpenseReply(event);
            await refreshTransactions();
          });
          return () => unsubscribe();
        } catch (e) {
          console.warn('Notifee foreground events skipped.');
        }
      }
    }
  }, [allLoaded]);

  if (!allLoaded) {
    return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />;
  }

  return <>{children}</>;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const { isDark, colors } = useThemeStore();

  const theme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.accent,
        background: colors.bg,
        card: colors.surface,
        text: colors.text,
        border: colors.separator,
        notification: colors.accent,
      },
    };
  }, [isDark, colors]);

  // Run schema migration on first mount — block providers until done
  const [migrationDone, setMigrationDone] = useState(false);
  useEffect(() => {
    migrateIfNeeded()
      .then(() => setMigrationDone(true))
      .catch(e => {
        console.error('[RootLayout] Migration failed:', e);
        setMigrationDone(true); // Continue even if migration fails
      });
  }, []);

  if (!migrationDone) {
    return <View style={{ flex: 1, backgroundColor: '#FFFFFF' }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <WalletProvider>
        <ReminderProvider>
          <CategoryProvider>
            <TransactionProvider>
              <PersonProvider>
                <LoanProvider>
                  <ReservationProvider>
                    <RecurringProvider>
                      <HydrationHandler fontsLoaded={fontsLoaded}>
                        <ThemeProvider value={theme}>
                          <Stack screenOptions={{ animation: 'fade' }}>
                            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                            <Stack.Screen name="modal" options={{ title: 'Modal' }} />
                            <Stack.Screen name="create-category" options={{ headerShown: false }} />
                            <Stack.Screen
                              name="add-transaction"
                              options={{
                                headerShown: false,
                                presentation: 'transparentModal',
                                animation: 'fade',
                                contentStyle: { backgroundColor: 'transparent' },
                              }}
                            />
                            <Stack.Screen
                              name="transaction"
                              options={{
                                headerShown: false,
                                presentation: 'transparentModal',
                                animation: 'fade',
                                contentStyle: { backgroundColor: 'transparent' },
                              }}
                            />
                            <Stack.Screen name="reminders" options={{ title: 'Reminders' }} />
                            <Stack.Screen name="edit-reminder" options={{ title: 'Set Reminder' }} />
                            <Stack.Screen name="import-json" options={{ headerShown: false }} />
                            <Stack.Screen name="export-json" options={{ headerShown: false }} />
                          </Stack>

                          <StatusBar style={isDark ? 'light' : 'dark'} />
                        </ThemeProvider>
                      </HydrationHandler>
                    </RecurringProvider>
                  </ReservationProvider>
                </LoanProvider>
              </PersonProvider>
            </TransactionProvider>
          </CategoryProvider>
        </ReminderProvider>
      </WalletProvider>
    </GestureHandlerRootView>
  );
}
