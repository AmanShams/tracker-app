// Generated from rent.svg. Run `node scripts/build-icons.mjs` to regenerate.
import React, { useId, useMemo } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

const XML = `<svg xmlns="http://www.w3.org/2000/svg" x="0px" y="0px" width="100" height="100" viewBox="0 0 24 24">
    <linearGradient id="6rjAKx2K6Q-ovEzNxSCRAa_CPGPPC5os8xP_gr1" x1="12" x2="12" y1="2.002" y2="21" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#b6f261"></stop><stop offset="1" stop-color="#1abd1d"></stop></linearGradient><path fill="url(#6rjAKx2K6Q-ovEzNxSCRAa_CPGPPC5os8xP_gr1)" d="M21.04,12C20.47,12.02,20,12.41,20,12.97V20c0,0.55-0.45,1-1,1H5c-0.55,0-1-0.45-1-1v-7.03	c0-0.56-0.47-0.95-1.04-0.97c-0.9-0.03-1.35-1.06-0.7-1.67l8.4-7.81c0.74-0.69,1.94-0.69,2.68,0l2.82,2.63	C16.48,5.45,17,5.23,17,4.79V3.75C17,3.34,17.34,3,17.75,3h0.5C18.66,3,19,3.34,19,3.75v3.2c0,0.55,0.23,1.08,0.63,1.46l2.11,1.92	C22.39,10.94,21.94,11.97,21.04,12z"></path><linearGradient id="6rjAKx2K6Q-ovEzNxSCRAb_CPGPPC5os8xP_gr2" x1="12.149" x2="12.149" y1="2.886" y2="21.164" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"></stop><stop offset="1" stop-color="#d8ff8b"></stop></linearGradient><path fill="url(#6rjAKx2K6Q-ovEzNxSCRAb_CPGPPC5os8xP_gr2)" d="M14.99,14.5c0,0.6-0.2,1.08-0.6,1.47c-0.29,0.27-0.65,0.49-1.07,0.62	c-0.27,0.09-0.5,0.27-0.5,0.46v0.32c0,0.17-0.06,0.33-0.17,0.45C12.53,17.94,12.38,18,12.2,18s-0.32-0.06-0.45-0.18	c-0.12-0.12-0.18-0.28-0.18-0.45c0,0,0-0.14,0-0.3c0-0.18-0.22-0.33-0.5-0.38c-0.21-0.03-0.39-0.07-0.57-0.13	c-0.31-0.1-0.57-0.2-0.8-0.33c-0.19-0.09-0.31-0.23-0.36-0.4c-0.05-0.19-0.04-0.36,0.03-0.52c0.06-0.16,0.17-0.28,0.33-0.36	c0.16-0.07,0.35-0.06,0.56,0.06c0.17,0.09,0.41,0.18,0.7,0.27c0.31,0.09,0.67,0.14,1.11,0.14c0.48,0,0.82-0.08,1.02-0.23	c0.21-0.15,0.31-0.35,0.31-0.58c0-0.18-0.07-0.35-0.21-0.47c-0.14-0.13-0.39-0.23-0.76-0.3l-1.15-0.26	c-1.27-0.27-1.91-0.95-1.91-2.03c0-0.59,0.2-1.08,0.6-1.49c0.29-0.3,0.67-0.52,1.1-0.65c0.28-0.09,0.5-0.26,0.5-0.45V8.63	c0-0.17,0.06-0.32,0.18-0.45C11.88,8.06,12.02,8,12.2,8s0.33,0.06,0.45,0.18c0.11,0.13,0.17,0.28,0.17,0.45c0,0,0,0.14,0,0.31	c0,0.18,0.18,0.35,0.41,0.4c0.13,0.03,0.26,0.07,0.39,0.11c0.29,0.09,0.53,0.21,0.73,0.36c0.18,0.1,0.28,0.24,0.32,0.4	c0.03,0.17,0.02,0.32-0.05,0.47c-0.07,0.14-0.19,0.25-0.35,0.3c-0.15,0.07-0.34,0.05-0.57-0.07c-0.18-0.09-0.39-0.17-0.62-0.23	c-0.22-0.06-0.49-0.09-0.83-0.09c-0.39,0-0.72,0.08-0.95,0.24c-0.23,0.18-0.35,0.39-0.35,0.65c0,0.2,0.07,0.35,0.21,0.47	c0.14,0.12,0.37,0.22,0.72,0.3l1.16,0.26c0.66,0.14,1.16,0.38,1.48,0.71C14.83,13.55,14.99,13.98,14.99,14.5z"></path>
</svg>`;

const IDS: readonly string[] = ["6rjAKx2K6Q-ovEzNxSCRAa_CPGPPC5os8xP_gr1","6rjAKx2K6Q-ovEzNxSCRAb_CPGPPC5os8xP_gr2"];

export interface RentIconProps {
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

export function RentIcon({ size = 24, style }: RentIconProps) {
  const rawId = useId();
  const xml = useMemo(() => {
    const prefix = `svg${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}_`;
    let out = XML;
    for (const id of IDS) {
      out = out.split(id).join(prefix + id);
    }
    return out;
  }, [rawId]);

  return <SvgXml xml={xml} width={size} height={size} style={style} />;
}
