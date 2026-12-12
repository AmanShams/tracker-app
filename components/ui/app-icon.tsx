import React from 'react';
import Svg, { Circle, Line, Path } from 'react-native-svg';

export type AppIconName = 'home' | 'tag' | 'history' | 'chart' | 'user' | 'plus' | 'close' | 'filter' | 'check';

interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  filled?: boolean;
}

const VIEW_BOX = 16;

const SOLID_NAMES: AppIconName[] = ['home', 'tag', 'history', 'chart', 'user'];

export function AppIcon({
  name,
  size = 24,
  color = '#000',
  strokeWidth = 1.5,
  filled = false,
}: AppIconProps) {
  const sw = (strokeWidth * VIEW_BOX) / size;
  const stroke = {
    stroke: color,
    strokeWidth: sw,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  if (filled && SOLID_NAMES.includes(name)) {
    return (
      <Svg width={size} height={size} viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`} fill="none">
        {name === 'home' && (
          <Path
            d="M3.234 6.15 L6.734 3.286 C7.47 2.683 8.53 2.683 9.266 3.286 L12.766 6.15 C13.231 6.53 13.5 7.098 13.5 7.698 L13.5 11.5 C13.5 12.605 12.605 13.5 11.5 13.5 L4.5 13.5 C3.395 13.5 2.5 12.605 2.5 11.5 L2.5 7.698 C2.5 7.098 2.769 6.53 3.234 6.15 Z"
            fill={color}
          />
        )}

        {name === 'tag' && (
          <Path
            d="M4.25 2.25 L7.172 2.25 C7.702 2.25 8.211 2.461 8.586 2.836 L12.336 6.586 C13.117 7.367 13.117 8.633 12.336 9.414 L9.414 12.336 C8.633 13.117 7.367 13.117 6.586 12.336 L2.836 8.586 C2.461 8.211 2.25 7.702 2.25 7.172 L2.25 4.25 C2.25 3.145 3.145 2.25 4.25 2.25 Z"
            fill={color}
          />
        )}

        {name === 'user' && (
          <>
            <Circle cx="8" cy="5" r="2.75" fill={color} />
            <Path
              d="M2.75 13.75 C3.3 11.15 5.4 9.5 8 9.5 C10.6 9.5 12.7 11.15 13.25 13.75 Z"
              fill={color}
            />
          </>
        )}

        {name === 'history' && (
          <Path
            d="M3 3.5 L13 3.5 C13.55 3.5 14 3.95 14 4.5 L14 11.5 C14 12.05 13.55 12.5 13 12.5 L3 12.5 C2.45 12.5 2 12.05 2 11.5 L2 4.5 C2 3.95 2.45 3.5 3 3.5 Z M4.5 6 L11.5 6 L11.5 6.9 L4.5 6.9 Z M4.5 9 L9 9 L9 9.9 L4.5 9.9 Z"
            fill={color}
            fillRule="evenodd"
          />
        )}

        {name === 'chart' && (
          <Path
            d="M3 8.5 H5.5 V13 H3 Z M6.75 5.5 H9.25 V13 H6.75 Z M10.5 2.5 H13 V13 H10.5 Z"
            fill={color}
          />
        )}
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${VIEW_BOX} ${VIEW_BOX}`} fill="none">
      {name === 'home' && (
        <>
          <Path
            d="M3.234 6.15 L6.734 3.286 C7.47 2.683 8.53 2.683 9.266 3.286 L12.766 6.15 C13.231 6.53 13.5 7.098 13.5 7.698 L13.5 11.5 C13.5 12.605 12.605 13.5 11.5 13.5 L4.5 13.5 C3.395 13.5 2.5 12.605 2.5 11.5 L2.5 7.698 C2.5 7.098 2.769 6.53 3.234 6.15 Z"
            {...stroke}
          />
          <Path
            d="M6.25 13.5 L6.25 11.2 C6.25 10.537 6.787 10 7.45 10 L8.55 10 C9.213 10 9.75 10.537 9.75 11.2 L9.75 13.5"
            {...stroke}
          />
        </>
      )}

      {name === 'tag' && (
        <>
          <Path
            d="M4.25 2.25 L7.172 2.25 C7.702 2.25 8.211 2.461 8.586 2.836 L12.336 6.586 C13.117 7.367 13.117 8.633 12.336 9.414 L9.414 12.336 C8.633 13.117 7.367 13.117 6.586 12.336 L2.836 8.586 C2.461 8.211 2.25 7.702 2.25 7.172 L2.25 4.25 C2.25 3.145 3.145 2.25 4.25 2.25 Z"
            {...stroke}
          />
          <Circle cx="5.5" cy="5.5" r="0.55" fill={color} />
        </>
      )}

      {name === 'history' && (
        <>
          <Path
            d="M2.25 8 A5.75 5.75 0 1 0 8 2.25 C6.4 2.25 4.9 2.9 3.75 4 L2.25 5.5"
            {...stroke}
          />
          <Path d="M2.25 2.25 L2.25 5.5 L5.5 5.5" {...stroke} />
          <Circle cx="7" cy="10" r="1.5" fill="none" {...stroke} />
          <Path
            d="M8.5 10 L8.5 6.366 C8.5 5.947 8.918 5.657 9.311 5.804 L10.5 6.25"
            {...stroke}
          />
        </>
      )}

      {name === 'chart' && (
        <Path
          d="M2.5 13.5 H13.5 M4.25 12 V8.5 M8 12 V5.5 M11.75 12 V3"
          {...stroke}
        />
      )}

      {name === 'user' && (
        <>
          <Circle cx="8" cy="5" r="2.75" fill="none" {...stroke} />
          <Path
            d="M2.75 13.75 C3.3 11.15 5.4 9.5 8 9.5 C10.6 9.5 12.7 11.15 13.25 13.75"
            {...stroke}
          />
        </>
      )}

      {name === 'plus' && (
        <>
          <Line x1="8" y1="2.75" x2="8" y2="13.25" {...stroke} />
          <Line x1="2.75" y1="8" x2="13.25" y2="8" {...stroke} />
        </>
      )}

      {name === 'close' && (
        <>
          <Line x1="4.25" y1="4.25" x2="11.75" y2="11.75" {...stroke} />
          <Line x1="11.75" y1="4.25" x2="4.25" y2="11.75" {...stroke} />
        </>
      )}

      {name === 'filter' && (
        <Path
          d="M2.75 3.5 L13.25 3.5 L9.4 8.4 L9.4 12.1 L6.6 13.5 L6.6 8.4 Z"
          {...stroke}
        />
      )}

      {name === 'check' && (
        <Path d="M3.25 8.5 L6.5 11.75 L12.75 4.5" {...stroke} />
      )}
    </Svg>
  );
}
