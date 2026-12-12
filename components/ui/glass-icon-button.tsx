import * as Haptics from 'expo-haptics';
import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useThemeStore } from '../../store/themeStore';
import { AppIcon, AppIconName } from './app-icon';

interface GlassIconButtonProps {
  name: AppIconName;
  onPress: () => void;
  size?: number;
  iconSize?: number;
  active?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function GlassIconButton({
  name,
  onPress,
  size = 40,
  iconSize = 20,
  active = false,
  accessibilityLabel,
  style,
}: GlassIconButtonProps) {
  const { isDark } = useThemeStore();
  const foreground = active ? '#7C6EEA' : isDark ? '#FFFFFF' : '#111111';
  const rim = active
    ? 'rgba(124,110,234,0.45)'
    : isDark
      ? 'rgba(255,255,255,0.16)'
      : 'rgba(17,17,17,0.08)';
  const radius = size / 2;

  return (
    <View
      style={[
        styles.root,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: active
            ? isDark
              ? 'rgba(124,110,234,0.28)'
              : 'rgba(124,110,234,0.14)'
            : isDark
              ? 'rgba(255,255,255,0.12)'
              : 'rgba(17,17,17,0.08)',
          borderColor: rim,
        },
        style,
      ]}
    >
      <Pressable
        accessibilityLabel={accessibilityLabel}
        onPress={() => {
          Haptics.selectionAsync().catch(() => { });
          onPress();
        }}
        style={[StyleSheet.absoluteFill, styles.press, { borderRadius: radius }]}
      >
        <AppIcon name={name} size={iconSize} color={foreground} strokeWidth={1.6} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  press: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
