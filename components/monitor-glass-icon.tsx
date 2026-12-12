import React, { useId } from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import Svg, { Defs, G, LinearGradient, Mask, Path, Rect, Stop } from 'react-native-svg';

interface MonitorGlassIconProps {
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export function MonitorGlassIcon({ size = 24, color = '#111111', style }: MonitorGlassIconProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const g = `${uid}-g`;
  const ge = `${uid}-ge`;
  const gr = `${uid}-gr`;
  const gs = `${uid}-gs`;
  const gm = `${uid}-gm`;
  const gp = `${uid}-gp`;

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
      <Defs>
        <LinearGradient id={g} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="24">
          <Stop offset="0" stopColor={color} stopOpacity={0.78} />
          <Stop offset="1" stopColor={color} stopOpacity={0.36} />
        </LinearGradient>
        <LinearGradient id={ge} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="24">
          <Stop offset="0" stopColor={color} stopOpacity={1} />
          <Stop offset="1" stopColor={color} stopOpacity={0.12} />
        </LinearGradient>
        <LinearGradient id={gr} gradientUnits="userSpaceOnUse" x1="3" y1="4" x2="21" y2="16">
          <Stop offset="0.25" stopColor="#ffffff" />
          <Stop offset="1" stopColor="#9d9d9d" />
        </LinearGradient>
        <Mask id={gs} maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28">
          <Rect x="-2" y="-2" width="28" height="28" fill={`url(#${gr})`} />
        </Mask>
        <Mask id={gm} maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28">
          <Path
            d="M6.6 4L17.4 4A3.6 3.6 0 0 1 21 7.6L21 12.4A3.6 3.6 0 0 1 17.4 16L6.6 16A3.6 3.6 0 0 1 3 12.4L3 7.6A3.6 3.6 0 0 1 6.6 4Z"
            fill="none"
            stroke="#ffffff"
            strokeWidth={0.9}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Mask>
        <Mask id={gp} maskUnits="userSpaceOnUse" x="-2" y="-2" width="28" height="28">
          <Rect x="-2" y="-2" width="28" height="28" fill="#ffffff" />
        </Mask>
      </Defs>

      <G mask={`url(#${gp})`}>
        <G mask={`url(#${gs})`}>
          <Path
            d="M6.6 4L17.4 4A3.6 3.6 0 0 1 21 7.6L21 12.4A3.6 3.6 0 0 1 17.4 16L6.6 16A3.6 3.6 0 0 1 3 12.4L3 7.6A3.6 3.6 0 0 1 6.6 4Z"
            fill={`url(#${g})`}
          />
        </G>
      </G>

      <Path
        d="M12 16L12 20"
        fill="none"
        stroke={color}
        strokeOpacity={0.8}
        strokeWidth={1.44}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M8 20L16 20"
        fill="none"
        stroke={color}
        strokeOpacity={0.8}
        strokeWidth={1.44}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Rect
        x="-2"
        y="-2"
        width="28"
        height="28"
        fill={`url(#${ge})`}
        mask={`url(#${gm})`}
      />
    </Svg>
  );
}
