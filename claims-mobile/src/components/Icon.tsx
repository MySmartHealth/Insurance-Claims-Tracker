import React from 'react';
import Svg, { Path, Rect, Circle, Line } from 'react-native-svg';

export type IconName =
  | 'home'
  | 'card'
  | 'file'
  | 'hospital'
  | 'shield'
  | 'bell'
  | 'help'
  | 'user'
  | 'users'
  | 'plus'
  | 'pulse'
  | 'search'
  | 'pin'
  | 'phone'
  | 'chevron-right'
  | 'chevron-down'
  | 'chevron-up'
  | 'bed'
  | 'download'
  | 'arrow-left'
  | 'qr'
  | 'eye'
  | 'eye-off';

interface Props {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}

// Simple line icons (24x24 grid) so the app needs no icon font.
export default function Icon({ name, size = 22, color = '#24205C', strokeWidth = 1.8 }: Props) {
  const p = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {(name === 'eye' || name === 'eye-off') && (
        <>
          <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" {...p} />
          <Circle cx="12" cy="12" r="3" {...p} />
          {name === 'eye-off' && <Line x1="4" y1="4" x2="20" y2="20" {...p} />}
        </>
      )}
      {name === 'home' && (
        <>
          <Path d="M3 11.5 12 4l9 7.5" {...p} />
          <Path d="M5 10.5V20h14v-9.5" {...p} />
          <Path d="M10 20v-5h4v5" {...p} />
        </>
      )}
      {name === 'card' && (
        <>
          <Rect x="3" y="6" width="18" height="12" rx="2.5" {...p} />
          <Line x1="3" y1="10.5" x2="21" y2="10.5" {...p} />
          <Line x1="7" y1="15" x2="11" y2="15" {...p} />
        </>
      )}
      {name === 'file' && (
        <>
          <Path d="M7 3h7l5 5v13H7z" {...p} />
          <Path d="M14 3v5h5" {...p} />
          <Line x1="10" y1="13" x2="16" y2="13" {...p} />
          <Line x1="10" y1="17" x2="16" y2="17" {...p} />
        </>
      )}
      {name === 'hospital' && (
        <>
          <Rect x="4" y="3" width="16" height="18" rx="1.5" {...p} />
          <Path d="M12 7v6M9 10h6" {...p} />
          <Path d="M9 21v-4h6v4" {...p} />
        </>
      )}
      {name === 'shield' && (
        <>
          <Path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" {...p} />
          <Path d="m9 12 2 2 4-4" {...p} />
        </>
      )}
      {name === 'bell' && (
        <>
          <Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" {...p} />
          <Path d="M10 20a2 2 0 0 0 4 0" {...p} />
        </>
      )}
      {name === 'help' && (
        <>
          <Circle cx="12" cy="12" r="9" {...p} />
          <Path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6" {...p} />
          <Circle cx="12" cy="17" r="0.6" fill={color} stroke={color} />
        </>
      )}
      {name === 'user' && (
        <>
          <Circle cx="12" cy="8" r="4" {...p} />
          <Path d="M4 21a8 8 0 0 1 16 0" {...p} />
        </>
      )}
      {name === 'users' && (
        <>
          <Circle cx="9" cy="8" r="3.5" {...p} />
          <Path d="M2.5 20a6.5 6.5 0 0 1 13 0" {...p} />
          <Path d="M16 4.5a3.5 3.5 0 0 1 0 7" {...p} />
          <Path d="M17.5 14a6 6 0 0 1 4 6" {...p} />
        </>
      )}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...p} />}
      {name === 'pulse' && <Path d="M3 12h4l2-6 4 12 2-6h6" {...p} />}
      {name === 'search' && (
        <>
          <Circle cx="11" cy="11" r="6.5" {...p} />
          <Path d="m20 20-4.2-4.2" {...p} />
        </>
      )}
      {name === 'pin' && (
        <>
          <Path d="M12 21s6-6 6-11a6 6 0 0 0-12 0c0 5 6 11 6 11z" {...p} />
          <Circle cx="12" cy="10" r="2.2" {...p} />
        </>
      )}
      {name === 'phone' && <Path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" {...p} />}
      {name === 'chevron-right' && <Path d="m9 5 7 7-7 7" {...p} />}
      {name === 'chevron-down' && <Path d="m5 9 7 7 7-7" {...p} />}
      {name === 'chevron-up' && <Path d="m5 15 7-7 7 7" {...p} />}
      {name === 'bed' && (
        <>
          <Path d="M3 18v-8h18v8" {...p} />
          <Path d="M3 14h18" {...p} />
          <Path d="M6 10V7h5v3" {...p} />
        </>
      )}
      {name === 'download' && (
        <>
          <Path d="M12 4v11" {...p} />
          <Path d="m8 11 4 4 4-4" {...p} />
          <Path d="M4 19h16" {...p} />
        </>
      )}
      {name === 'arrow-left' && <Path d="M19 12H5m6-6-6 6 6 6" {...p} />}
      {name === 'qr' && (
        <>
          <Rect x="3" y="3" width="7" height="7" rx="1" {...p} />
          <Rect x="14" y="3" width="7" height="7" rx="1" {...p} />
          <Rect x="3" y="14" width="7" height="7" rx="1" {...p} />
          <Path d="M14 14h3v3h-3zM19 14h2M14 19h2M19 19h2v2" {...p} />
        </>
      )}
    </Svg>
  );
}
