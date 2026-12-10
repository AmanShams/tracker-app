import React, { useRef } from 'react';
import {
  Animated,
  Easing,
  StyleProp,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';

interface AnimatedWobbleProps {
  children: React.ReactNode;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  wobbleDeg?: number;
  duration?: number;
}

export function AnimatedWobble({
  children,
  onPress,
  onPressIn,
  onPressOut,
  style,
  containerStyle,
  wobbleDeg = 25,
  duration = 180,
}: AnimatedWobbleProps) {
  const scale = useRef(new Animated.Value(1)).current;
  const rotation = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 0.94,
        useNativeDriver: true,
        speed: 50,
        bounciness: 0,
      }),
      Animated.timing(rotation, {
        toValue: wobbleDeg,
        duration,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.quad),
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
      Animated.timing(rotation, {
        toValue: 0,
        duration,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.quad),
      }),
    ]).start();
    onPressOut?.();
  };

  const rotate = rotation.interpolate({
    inputRange: [-wobbleDeg, 0, wobbleDeg],
    outputRange: ['-3deg', '0deg', '3deg'],
  });

  return (
    <Animated.View
      style={[
        { transform: [{ scale }, { rotate: rotate }], },
        style,
        containerStyle,
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessibilityRole="button"
      >
        {children}
      </TouchableOpacity>
    </Animated.View>
  );
}