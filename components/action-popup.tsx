import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import React, { useRef } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useThemeStore } from '../store/themeStore';

interface ActionPopupProps {
  visible: boolean;
  onClose: () => void;
  /** Icon shown at the top of the card. */
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  onEdit: () => void;
  editLabel?: string;
  onDelete: () => void;
  deleteLabel?: string;
}

const HOLD_MS = 600;

/**
 * Blurred popup card with two actions. Edit fires on tap. Delete fires only
 * after a long hold, so no second confirmation is needed.
 */
export function ActionPopup({
  visible,
  onClose,
  icon,
  title,
  subtitle,
  onEdit,
  editLabel = 'Edit',
  onDelete,
  deleteLabel = 'Hold to delete',
}: ActionPopupProps) {
  const { isDark, colors } = useThemeStore();

  // Fills up while the user holds the delete button.
  const hold = useRef(new Animated.Value(0)).current;
  const holdFired = useRef(false);

  const startHold = () => {
    holdFired.current = false;
    hold.setValue(0);
    Animated.timing(hold, {
      toValue: 1,
      duration: HOLD_MS,
      useNativeDriver: false,
    }).start();
  };

  const cancelHold = () => {
    if (holdFired.current) return;
    Animated.timing(hold, {
      toValue: 0,
      duration: 160,
      useNativeDriver: false,
    }).start();
  };

  if (!visible) return null;

  const rim = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(17,17,17,0.08)';
  const glass = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(17,17,17,0.07)';

  return (
    <View style={s.overlay}>
      <TouchableOpacity activeOpacity={1} onPress={onClose} style={StyleSheet.absoluteFill}>
        <BlurView
          intensity={isDark ? 30 : 20}
          tint={isDark ? 'dark' : 'light'}
          blurReductionFactor={2}
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: isDark ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.25)' },
          ]}
        />
      </TouchableOpacity>

      <View
        style={[
          s.card,
          {
            borderColor: rim,
            backgroundColor: isDark ? 'rgba(28,28,30,0.94)' : 'rgba(255,255,255,0.94)',
          },
        ]}
      >
        <BlurView
          intensity={isDark ? 30 : 20}
          tint={isDark ? 'dark' : 'light'}
          blurReductionFactor={2}
          experimentalBlurMethod="dimezisBlurView"
          style={StyleSheet.absoluteFill}
        />

        {icon ? <View style={s.icon}>{icon}</View> : null}

        <Text style={[s.title, { color: colors.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[s.subtitle, { color: colors.textSecondary }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}

        <View style={s.actions}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onEdit}
            style={[s.btn, { backgroundColor: glass, borderColor: rim }]}
          >
            <Text style={[s.btnText, { color: colors.text }]}>{editLabel}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            delayLongPress={HOLD_MS}
            accessibilityHint="Press and hold to delete"
            onPressIn={startHold}
            onPressOut={cancelHold}
            onLongPress={() => {
              holdFired.current = true;
              hold.setValue(1);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => { });
              onDelete();
            }}
            style={[s.btn, { backgroundColor: colors.red + '1F', borderColor: 'transparent' }]}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                s.holdFill,
                {
                  backgroundColor: colors.red + '4D',
                  width: hold.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
            <Text style={[s.btnText, { color: colors.red }]}>{deleteLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  card: {
    width: '100%',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
  },
  icon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 22, width: '100%' },
  btn: {
    flex: 1,
    height: 50,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, letterSpacing: -0.2 },
  holdFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 999,
  },
});
