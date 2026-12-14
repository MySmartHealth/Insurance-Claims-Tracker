import React from 'react';
import Svg, { Defs, LinearGradient, Stop, Circle, Path, Rect, Ellipse, G, Line } from 'react-native-svg';

// Spot illustrations (120x120 grid) used in screen heroes, tiles and empty
// states. Flat, friendly, brand palette; no bitmaps.

const INDIGO = '#24205C';
const VIOLET = '#5547B8';
const SAPPHIRE = '#3978C8';
const ROSE = '#D85C91';
const BLUSH = '#F09DBD';
const TEAL = '#1F6E68';
const MINT = '#3CC9B0';
const GOLD = '#C2A159';
const CREAM = '#FFF6E5';
const WHITE = '#FFFFFF';

export type SpotName = 'card' | 'hospital' | 'claims' | 'policy' | 'family' | 'support' | 'upload' | 'wellness' | 'enrol' | 'profile' | 'search' | 'calendar';

interface Props {
  name: SpotName;
  size?: number;
}

export default function Spot({ name, size = 120 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <LinearGradient id="sp-violet" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={VIOLET} />
          <Stop offset="1" stopColor={SAPPHIRE} />
        </LinearGradient>
        <LinearGradient id="sp-rose" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={BLUSH} />
          <Stop offset="1" stopColor={ROSE} />
        </LinearGradient>
        <LinearGradient id="sp-teal" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={MINT} />
          <Stop offset="1" stopColor={TEAL} />
        </LinearGradient>
        <LinearGradient id="sp-gold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#E7CF8F" />
          <Stop offset="1" stopColor={GOLD} />
        </LinearGradient>
      </Defs>
      {name === 'card' && (
        <G>
          <Circle cx="92" cy="28" r="16" fill={BLUSH} opacity="0.5" />
          <Rect x="14" y="34" width="84" height="56" rx="10" fill="url(#sp-violet)" transform="rotate(-8 56 62)" />
          <Rect x="14" y="48" width="84" height="10" fill={INDIGO} opacity="0.35" transform="rotate(-8 56 62)" />
          <Rect x="24" y="68" width="30" height="6" rx="3" fill={WHITE} opacity="0.9" transform="rotate(-8 56 62)" />
          <Rect x="24" y="78" width="18" height="5" rx="2.5" fill={GOLD} transform="rotate(-8 56 62)" />
          <Rect x="74" y="66" width="16" height="16" rx="3" fill={WHITE} transform="rotate(-8 56 62)" />
          <Path d="M78 70h3v3h-3zM83 70h3v3h-3zM78 75h3v3h-3zM84 76h2v2h-2z" fill={VIOLET} transform="rotate(-8 56 62)" />
          <Circle cx="22" cy="98" r="6" fill={MINT} opacity="0.8" />
        </G>
      )}
      {name === 'hospital' && (
        <G>
          <Circle cx="60" cy="66" r="46" fill="#EAF2FC" />
          <Rect x="26" y="52" width="68" height="46" rx="6" fill={WHITE} stroke={SAPPHIRE} strokeWidth="3" />
          <Rect x="48" y="34" width="24" height="22" rx="4" fill="url(#sp-violet)" />
          <Rect x="58" y="38" width="4" height="14" rx="2" fill={WHITE} />
          <Rect x="53" y="43" width="14" height="4" rx="2" fill={WHITE} />
          {[34, 48, 72, 86].map((x) => (
            <Rect key={x} x={x - 4} y="62" width="9" height="9" rx="2" fill="#EAF2FC" stroke={SAPPHIRE} strokeWidth="2" />
          ))}
          <Rect x="53" y="80" width="14" height="18" rx="3" fill={SAPPHIRE} />
          <Path d="M98 30c-7 0-12 5-12 12 0 9 12 20 12 20s12-11 12-20c0-7-5-12-12-12z" fill="url(#sp-rose)" />
          <Circle cx="98" cy="42" r="4.5" fill={WHITE} />
        </G>
      )}
      {name === 'claims' && (
        <G>
          <Circle cx="60" cy="64" r="46" fill="#EDE9FF" />
          <Rect x="34" y="28" width="52" height="70" rx="8" fill={WHITE} stroke={VIOLET} strokeWidth="3" />
          <Rect x="47" y="21" width="26" height="14" rx="5" fill={VIOLET} />
          <Rect x="44" y="50" width="30" height="5" rx="2.5" fill="#EDE9FF" />
          <Rect x="44" y="62" width="22" height="5" rx="2.5" fill="#EDE9FF" />
          <Rect x="44" y="74" width="26" height="5" rx="2.5" fill="#EDE9FF" />
          <Circle cx="84" cy="88" r="15" fill="url(#sp-rose)" />
          <Path d="M77 88l5 5 10-11" stroke={WHITE} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Circle cx="22" cy="40" r="5" fill={GOLD} />
        </G>
      )}
      {name === 'policy' && (
        <G>
          <Circle cx="92" cy="30" r="14" fill={BLUSH} opacity="0.5" />
          <Path d="M60 16l34 12v30c0 22-14 38-34 48-20-10-34-26-34-48V28z" fill="url(#sp-violet)" />
          <Path d="M60 24l26 9v25c0 18-11 31-26 39-15-8-26-21-26-39V33z" fill={WHITE} opacity="0.14" />
          <Rect x="44" y="46" width="32" height="34" rx="4" fill={WHITE} />
          <Rect x="50" y="54" width="20" height="3.5" rx="1.75" fill={VIOLET} />
          <Rect x="50" y="62" width="14" height="3.5" rx="1.75" fill="#D9D4F5" />
          <Rect x="50" y="70" width="18" height="3.5" rx="1.75" fill="#D9D4F5" />
          <Circle cx="84" cy="84" r="12" fill={GOLD} />
          <Path d="M79 84l4 4 7-8" stroke={WHITE} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>
      )}
      {name === 'family' && (
        <G>
          <Circle cx="60" cy="66" r="46" fill="#FFF0F5" />
          <Circle cx="42" cy="52" r="11" fill="url(#sp-violet)" />
          <Path d="M22 92c0-16 9-24 20-24s20 8 20 24z" fill="url(#sp-violet)" />
          <Circle cx="78" cy="52" r="11" fill="url(#sp-rose)" />
          <Path d="M58 92c0-16 9-24 20-24s20 8 20 24z" fill="url(#sp-rose)" />
          <Circle cx="60" cy="70" r="8" fill={GOLD} />
          <Path d="M46 96c0-11 6-16 14-16s14 5 14 16z" fill={GOLD} />
          <Path d="M96 28c-6-5-13 1-11 7 1 4 11 11 11 11s10-7 11-11c2-6-5-12-11-7z" fill={ROSE} />
        </G>
      )}
      {name === 'support' && (
        <G>
          <Circle cx="60" cy="64" r="46" fill="#EAF2FC" />
          <Path d="M28 60a32 32 0 0 1 64 0" stroke={INDIGO} strokeWidth="6" strokeLinecap="round" fill="none" />
          <Rect x="22" y="58" width="16" height="24" rx="6" fill="url(#sp-violet)" />
          <Rect x="82" y="58" width="16" height="24" rx="6" fill="url(#sp-violet)" />
          <Path d="M90 82c0 10-10 14-22 14" stroke={INDIGO} strokeWidth="4" strokeLinecap="round" fill="none" />
          <Circle cx="66" cy="96" r="5" fill={ROSE} />
          <Rect x="40" y="36" width="40" height="26" rx="10" fill={WHITE} />
          <Circle cx="52" cy="49" r="3" fill={SAPPHIRE} />
          <Circle cx="60" cy="49" r="3" fill={SAPPHIRE} />
          <Circle cx="68" cy="49" r="3" fill={SAPPHIRE} />
        </G>
      )}
      {name === 'upload' && (
        <G>
          <Circle cx="60" cy="66" r="46" fill="#FFF0F5" />
          <Path d="M30 86V44a6 6 0 0 1 6-6h18l6 8h30a6 6 0 0 1 6 6v34a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6z" fill="url(#sp-gold)" />
          <Rect x="30" y="56" width="66" height="36" rx="6" fill="#F3DFA6" />
          <Rect x="52" y="22" width="30" height="38" rx="4" fill={WHITE} stroke={VIOLET} strokeWidth="2.5" transform="rotate(8 67 41)" />
          <Rect x="58" y="32" width="18" height="3" rx="1.5" fill="#D9D4F5" transform="rotate(8 67 41)" />
          <Rect x="58" y="39" width="14" height="3" rx="1.5" fill="#D9D4F5" transform="rotate(8 67 41)" />
          <Circle cx="88" cy="86" r="14" fill="url(#sp-rose)" />
          <Path d="M88 93V79M82 85l6-6 6 6" stroke={WHITE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>
      )}
      {name === 'wellness' && (
        <G>
          <Circle cx="60" cy="64" r="46" fill="#E6F2F0" />
          <Path d="M60 98C40 84 26 72 26 54c0-12 9-20 19-20 7 0 12 4 15 9 3-5 8-9 15-9 10 0 19 8 19 20 0 18-14 30-34 44z" fill="url(#sp-rose)" />
          <Path d="M30 62h14l6-14 8 28 8-20 5 8h19" stroke={WHITE} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M96 28c-10 0-16 8-14 18 10 2 18-6 14-18z" fill="url(#sp-teal)" />
          <Circle cx="22" cy="92" r="5" fill={GOLD} />
        </G>
      )}
      {name === 'enrol' && (
        <G>
          <Circle cx="60" cy="66" r="46" fill="#EDE9FF" />
          <Rect x="28" y="30" width="64" height="64" rx="10" fill={WHITE} stroke={VIOLET} strokeWidth="3" />
          <Rect x="28" y="30" width="64" height="16" rx="8" fill="url(#sp-violet)" />
          <Rect x="40" y="24" width="6" height="12" rx="3" fill={INDIGO} />
          <Rect x="74" y="24" width="6" height="12" rx="3" fill={INDIGO} />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <Rect key={`${r}-${c}`} x={38 + c * 12} y={54 + r * 12} width="8" height="8" rx="2" fill={r === 1 && c === 2 ? ROSE : '#EDE9FF'} />
            ))
          )}
          <Circle cx="90" cy="92" r="13" fill={GOLD} />
          <Path d="M85 92l4 4 7-8" stroke={WHITE} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>
      )}
      {name === 'profile' && (
        <G>
          <Circle cx="60" cy="64" r="46" fill="#EDE9FF" />
          <Circle cx="60" cy="50" r="16" fill="url(#sp-violet)" />
          <Path d="M28 100c0-20 14-30 32-30s32 10 32 30z" fill="url(#sp-violet)" />
          <Circle cx="88" cy="34" r="10" fill={GOLD} />
          <Path d="M84 34l3 3 5-6" stroke={WHITE} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Circle cx="26" cy="36" r="5" fill={BLUSH} />
        </G>
      )}
      {name === 'search' && (
        <G>
          <Circle cx="60" cy="64" r="46" fill="#EAF2FC" />
          <Circle cx="54" cy="56" r="22" fill={WHITE} stroke={SAPPHIRE} strokeWidth="5" />
          <Line x1="70" y1="72" x2="92" y2="94" stroke={INDIGO} strokeWidth="8" strokeLinecap="round" />
          <Path d="M44 56h20M54 46v20" stroke={ROSE} strokeWidth="4" strokeLinecap="round" />
          <Circle cx="24" cy="30" r="5" fill={GOLD} />
        </G>
      )}
      {name === 'calendar' && (
        <G>
          <Circle cx="60" cy="64" r="46" fill="#FFF6E5" />
          <Rect x="28" y="34" width="64" height="60" rx="10" fill={WHITE} stroke={GOLD} strokeWidth="3" />
          <Rect x="28" y="34" width="64" height="16" rx="8" fill="url(#sp-gold)" />
          <Circle cx="48" cy="66" r="5" fill={ROSE} />
          <Circle cx="64" cy="66" r="5" fill="#EDE9FF" />
          <Circle cx="80" cy="66" r="5" fill="#EDE9FF" />
          <Circle cx="48" cy="82" r="5" fill="#EDE9FF" />
          <Circle cx="64" cy="82" r="5" fill={VIOLET} />
        </G>
      )}
    </Svg>
  );
}

// Decorative art placed in the corner of quick-service tiles
export function TileArt({ kind, size = 64 }: { kind: 'card' | 'hospital' | 'claim' | 'track'; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {kind === 'card' && (
        <G opacity="0.9">
          <Rect x="14" y="18" width="46" height="30" rx="6" fill={VIOLET} opacity="0.18" transform="rotate(-10 37 33)" />
          <Rect x="14" y="26" width="46" height="6" fill={VIOLET} opacity="0.25" transform="rotate(-10 37 33)" />
          <Circle cx="52" cy="14" r="6" fill={BLUSH} opacity="0.7" />
        </G>
      )}
      {kind === 'hospital' && (
        <G opacity="0.9">
          <Rect x="18" y="26" width="34" height="28" rx="4" fill={SAPPHIRE} opacity="0.16" />
          <Rect x="28" y="16" width="14" height="12" rx="3" fill={SAPPHIRE} opacity="0.3" />
          <Path d="M35 19v6M32 22h6" stroke={WHITE} strokeWidth="2" strokeLinecap="round" />
          <Circle cx="54" cy="14" r="5" fill={ROSE} opacity="0.6" />
        </G>
      )}
      {kind === 'claim' && (
        <G opacity="0.9">
          <Rect x="20" y="14" width="28" height="38" rx="5" fill={ROSE} opacity="0.16" />
          <Rect x="27" y="26" width="14" height="3" rx="1.5" fill={ROSE} opacity="0.4" />
          <Rect x="27" y="34" width="10" height="3" rx="1.5" fill={ROSE} opacity="0.4" />
          <Circle cx="48" cy="48" r="8" fill={ROSE} opacity="0.5" />
          <Path d="M44 48l3 3 5-6" stroke={WHITE} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </G>
      )}
      {kind === 'track' && (
        <G opacity="0.9">
          <Circle cx="34" cy="34" r="20" fill={TEAL} opacity="0.14" />
          <Path d="M14 36h10l4-10 6 20 6-16 4 6h10" stroke={TEAL} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.7" />
          <Circle cx="54" cy="14" r="5" fill={GOLD} opacity="0.7" />
        </G>
      )}
    </Svg>
  );
}

// Subtle geometric pattern for the e-card face
// Fills its container by default; the slice aspect keeps the shapes anchored bottom-right.
export function CardPattern({ width = '100%', height = '100%' }: { width?: number | string; height?: number | string }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 340 260" preserveAspectRatio="xMaxYMax slice">
      <Defs>
        <LinearGradient id="cp" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={WHITE} stopOpacity="0.16" />
          <Stop offset="1" stopColor={WHITE} stopOpacity="0.02" />
        </LinearGradient>
      </Defs>
      <Circle cx="300" cy="40" r="110" fill="url(#cp)" />
      <Circle cx="60" cy="250" r="90" fill={VIOLET} opacity="0.35" />
      <Circle cx="290" cy="230" r="46" fill={ROSE} opacity="0.22" />
      <Path d="M0 190c60-30 120-30 180 0s120 30 160 0" stroke={WHITE} strokeWidth="1.5" opacity="0.18" fill="none" />
      <Path d="M0 210c60-30 120-30 180 0s120 30 160 0" stroke={WHITE} strokeWidth="1.5" opacity="0.12" fill="none" />
      <Ellipse cx="270" cy="70" rx="26" ry="26" fill={GOLD} opacity="0.12" />
    </Svg>
  );
}
