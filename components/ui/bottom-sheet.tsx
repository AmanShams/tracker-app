import { BlurView } from 'expo-blur';
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useThemeStore } from '../../store/themeStore';

interface BottomSheetProps {
  children: React.ReactNode;
  onClose: () => void;
  /** Height of the sheet as a fraction of the screen (0–1). */
  heightRatio?: number;
  /** Custom sheet surface color. Defaults to the theme background. */
  backgroundColor?: string;
  /** Render above other sheets (absolute fill). */
  overlay?: boolean;
}

const DISMISS_DISTANCE = 120;
const DISMISS_VELOCITY = 0.8;

export function BottomSheet({
  children,
  onClose,
  heightRatio = 0.86,
  backgroundColor,
  overlay = false,
}: BottomSheetProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useThemeStore();

  const sheetHeight = Math.min(height * heightRatio, height - insets.top - 16);

  const translateY = useRef(new Animated.Value(height)).current;
  const backdrop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 22,
        stiffness: 180,
        mass: 0.9,
      }),
      Animated.timing(backdrop, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }),
    ]).start();
  }, [backdrop, translateY]);

  const animateOut = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: sheetHeight,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(backdrop, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) onClose();
    });
  }, [backdrop, onClose, sheetHeight, translateY]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4,
        onPanResponderGrant: () => {
          translateY.stopAnimation();
          backdrop.stopAnimation();
        },
        onPanResponderMove: (_, gesture) => {
          const dy = Math.max(0, gesture.dy);
          translateY.setValue(dy);
          backdrop.setValue(Math.max(0.15, 1 - dy / (sheetHeight || 1)));
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > DISMISS_DISTANCE || gesture.vy > DISMISS_VELOCITY) {
            animateOut();
            return;
          }
          Animated.parallel([
            Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: true,
              damping: 22,
              stiffness: 220,
              mass: 0.8,
            }),
            Animated.timing(backdrop, {
              toValue: 1,
              duration: 160,
              useNativeDriver: true,
            }),
          ]).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            damping: 22,
            stiffness: 220,
          }).start();
        },
      }),
    [animateOut, backdrop, sheetHeight, translateY]
  );

  return (
    <View style={[styles.root, overlay && styles.overlay]}>
      {/* Blur stays at full opacity: animating it hides the blur on Android. */}
      <BlurView
        pointerEvents="none"
        intensity={isDark ? 45 : 35}
        blurReductionFactor={2}
        tint={isDark ? 'dark' : 'light'}
        experimentalBlurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { opacity: backdrop, backgroundColor: isDark ? 'rgba(0,0,0,0.12)' : 'transparent' },
        ]}
      />

      <Pressable style={StyleSheet.absoluteFill} onPress={animateOut} />

      <Animated.View
        style={[
          styles.sheet,
          {
            height: sheetHeight,
            backgroundColor: backgroundColor ?? colors.bg,
            borderColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 12),
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={styles.handleArea} {...panResponder.panHandlers}>
          <View
            style={[
              styles.handle,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.32)' : 'rgba(0,0,0,0.2)' },
            ]}
          />
        </View>
        <KeyboardAvoidingView
          style={styles.content}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {children}
        </KeyboardAvoidingView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 24,
  },
  handleArea: { alignItems: 'center', paddingTop: 8, paddingBottom: 6 },
  handle: { width: 40, height: 4, borderRadius: 2 },
  content: { flex: 1 },
});
