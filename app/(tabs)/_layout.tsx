import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { Tabs, useRouter } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { AnimatedScale } from '../../components/animated-scale';
import { AppIcon, AppIconName } from '../../components/ui/app-icon';
import { useThemeStore } from '../../store/themeStore';

const TABS: { name: string; icon: AppIconName; label: string }[] = [
  { name: 'index', icon: 'home', label: 'Home' },
  { name: 'categories', icon: 'tag', label: 'Categories' },
  { name: 'profile', icon: 'user', label: 'Profile' },
];

// ─── Custom Floating Glass Tab Bar ──────────────────────────────────────────
function CustomTabBar({ state, navigation }: any) {
  const colors = useThemeStore(s => s.colors);
  const isDark = useThemeStore(s => s.isDark);
  const router = useRouter();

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

  const rim = isDark ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.18)';

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { backgroundColor: "transparent" }]}>
      <View style={styles.pill}>
        <BlurView
          intensity={isDark ? 55 : 70}
          tint={isDark ? 'light' : 'dark'}
          experimentalBlurMethod="dimezisBlurView"
          style={[StyleSheet.absoluteFill, styles.glassClip]}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.glassClip,
            // { backgroundColor: `${colors.text}AA` },
          ]}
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
              containerStyle={[
                styles.tabSlot,
                isFocused && styles.tabSlotActive,
              ]}
              style={[
                styles.tabItem,
                isFocused && { backgroundColor: `${colors.bg}26` },
              ]}
            >
              <AppIcon
                name={tab.icon}
                size={25}
                filled={isFocused}
                color={colors.bg}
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
          router.push('/add-transaction');
        }}
        style={[styles.fab, { backgroundColor: colors.text }]}
      >
        <AppIcon name="plus" size={30} color={colors.bg} strokeWidth={2} />
      </AnimatedScale>
    </View>
  );
}

export default function TabLayout() {
  return (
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
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="activities" options={{ href: null }} />
    </Tabs>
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
    width: 240, // ← fixed width keeps it compact & centered
    flexDirection: 'row',
    alignItems: 'center',
    height: 68,
    borderRadius: 34,
    paddingHorizontal: 2,
    paddingVertical: 2,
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
  },
  tabSlotActive: {
    flex: 1.4,
  },
  tabItem: {
    height: 67,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    width: 66,
    height: 66,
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