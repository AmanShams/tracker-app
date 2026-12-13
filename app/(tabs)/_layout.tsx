import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { AnimatedScale } from '../../components/animated-scale';
import { CreateTransactionForm } from '../../components/create-transaction-form';
import { useTxFormStore } from '../../store/txFormStore';
import { AppIcon, AppIconName } from '../../components/ui/app-icon';
import { useThemeStore } from '../../store/themeStore';

const TABS: { name: string; icon: AppIconName; label: string }[] = [
  { name: 'index', icon: 'home', label: 'Home' },
  { name: 'categories', icon: 'tag', label: 'Categories' },
  { name: 'activities', icon: 'chart', label: 'Stats' },
  { name: 'profile', icon: 'user', label: 'Profile' },
];

// ─── Custom Floating Glass Tab Bar ──────────────────────────────────────────
function CustomTabBar({ state, navigation }: any) {
  const isDark = useThemeStore(s => s.isDark);
  const foreground = isDark ? '#FFFFFF' : '#111111';

  const handleTabPress = (routeName: string) => {
    const route = state.routes.find((r: any) => r.name === routeName);
    if (!route) return;

    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });

    const isFocused = state.routes[state.index]?.name === routeName;
    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(routeName);
    }
  };

  const rim = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,17,0.08)';

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { backgroundColor: "transparent" }]}>
      <View style={styles.pill}>
        <BlurView
          intensity={isDark ? 30 : 20}
          tint={isDark ? 'dark' : 'light'}
          blurReductionFactor={2}
          experimentalBlurMethod="dimezisBlurView"
          style={[StyleSheet.absoluteFill, styles.glassClip]}
        />
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.glassRim, { borderColor: rim }]}
        />

        {TABS.map(tab => {
          const isFocused = state.routes[state.index]?.name === tab.name;
          return (
            <AnimatedScale
              key={tab.name}
              accessibilityLabel={tab.label}
              scaleTo={0.88}
              onPress={() => {
                Haptics.selectionAsync().catch(() => { });
                handleTabPress(tab.name);
              }}
              containerStyle={styles.tabSlot}
              style={[
                styles.tabItem,
                isFocused && {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.12)'
                    : 'rgba(17,17,17,0.08)',
                },
              ]}
            >
              <AppIcon
                name={tab.icon}
                size={23}
                filled={isFocused}
                color={foreground}
                strokeWidth={isFocused ? 1.5 : 0.8}
              />
            </AnimatedScale>
          );
        })}
      </View>

      <AnimatedScale
        accessibilityLabel="Add transaction"
        scaleTo={0.88}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
          useTxFormStore.getState().open();
        }}
        style={[styles.fab, { backgroundColor: foreground }]}
      >
        <AppIcon
          name="plus"
          size={35}
          color={isDark ? '#111111' : '#FFFFFF'}
          strokeWidth={2}
        />
      </AnimatedScale>
    </View>
  );
}

export default function TabLayout() {
  const formVisible = useTxFormStore(s => s.visible);
  const formEditId = useTxFormStore(s => s.editId);
  const closeForm = useTxFormStore(s => s.close);

  return (
    <>
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        animation: 'fade',
      }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="categories" />
      <Tabs.Screen name="activities" />
      <Tabs.Screen name="profile" />
    </Tabs>

    {formVisible && (
      <View style={StyleSheet.absoluteFill}>
        <CreateTransactionForm key={formEditId ?? 'new'} editId={formEditId} onClose={closeForm} />
      </View>
    )}
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center', // ← centers pill + FAB group horizontally
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: Platform.OS === 'ios' ? 28 : 14,
  },
  pill: {
    width: 240,
    flexDirection: 'row',
    alignItems: 'center',
    height: 60,
    borderRadius: 34,
    paddingHorizontal: 2,
    paddingVertical: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 8,
  },
  glassClip: {
    borderRadius: 34,
    overflow: 'hidden',
  },
  glassRim: {
    borderRadius: 34,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tabSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItem: {
    width: 56,
    height: 56,
    borderRadius: 999,
    alignSelf: 'center',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: 58,
    height: 58,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.24,
    shadowRadius: 16,
    elevation: 14,
  },
});