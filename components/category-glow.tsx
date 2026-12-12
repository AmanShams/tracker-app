import React, { useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

export function CategoryGlow({ color }: { color: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradientId = `glow-${uid}`;

  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
      <Defs>
        <RadialGradient id={gradientId} cx="50%" cy="38%" r="62%">
          <Stop offset="0" stopColor={color} stopOpacity="0.1" />
          <Stop offset="0.55" stopColor={color} stopOpacity="0.035" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradientId})`} />
    </Svg>
  );
}
