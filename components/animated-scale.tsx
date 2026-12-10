import React, { useRef } from 'react';
import {
  Animated,
  StyleProp,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';

interface AnimatedScaleProps {
  children: React.ReactNode;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  disabled?: boolean;
  activeOpacity?: number;
  accessibilityLabel?: string;
}

export function AnimatedScale({
  children,
  onPress,
  onPressIn,
  onPressOut,
  style,
  containerStyle,
  scaleTo = 0.9,
  disabled,
  activeOpacity = 0.9,
  accessibilityLabel,
}: AnimatedScaleProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const tilt = useRef(new Animated.Value(0)).current;

  const rotate = tilt.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-3deg', '3deg'],
  });

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: scaleTo,
        useNativeDriver: true,
        speed: 50,
        bounciness: 0,
      }),
      Animated.spring(tilt, {
        toValue: 1,
        useNativeDriver: true,
        speed: 50,
        bounciness: 0,
      }),
    ]).start();
    onPressIn?.();
  };

  const handlePressOut = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        speed: 16,
        bounciness: 18,
      }),
      Animated.spring(tilt, {
        toValue: 0,
        useNativeDriver: true,
        speed: 15,
        bounciness: 24,
      }),
    ]).start();
    onPressOut?.();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }, { rotate }] }, containerStyle]}>
      <TouchableOpacity
        activeOpacity={activeOpacity}
        disabled={disabled}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={style}
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
}
