import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Circle, Path, Rect, Ellipse, G } from 'react-native-svg';
import Icon, { IconName } from './Icon';
import { Colors } from '../theme';

// Flat vector illustrations drawn in code, so the app ships no bitmap artwork.
// Palette: royal indigo, violet, sapphire, rose, blush, logo teal & gold.

const INDIGO = '#24205C';
const VIOLET = '#5547B8';
const SAPPHIRE = '#3978C8';
const ROSE = '#D85C91';
const BLUSH = '#F09DBD';
const TEAL = '#1F6E68';
const GOLD = '#C2A159';
const MINT = '#3CC9B0';

// ── Hero: family under a shield with a heart ───────────────
export function HeroFamilyShield({ size = 180 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs>
        <LinearGradient id="shield" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={VIOLET} />
          <Stop offset="1" stopColor={SAPPHIRE} />
        </LinearGradient>
        <LinearGradient id="heart" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={BLUSH} />
          <Stop offset="1" stopColor={ROSE} />
        </LinearGradient>
        <LinearGradient id="glow" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.18" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.02" />
        </LinearGradient>
      </Defs>
      {/* soft background blobs */}
      <Circle cx="150" cy="48" r="34" fill={ROSE} opacity="0.22" />
      <Circle cx="38" cy="150" r="26" fill={MINT} opacity="0.18" />
      <Circle cx="168" cy="150" r="10" fill={GOLD} opacity="0.7" />
      <Circle cx="30" cy="40" r="6" fill={BLUSH} opacity="0.9" />
      {/* shield */}
      <Path d="M100 22 L152 42 V96 C152 134 128 160 100 176 C72 160 48 134 48 96 V42 Z" fill="url(#shield)" />
      <Path d="M100 30 L144 47 V96 C144 128 124 151 100 165 C76 151 56 128 56 96 V47 Z" fill="url(#glow)" />
      {/* family: parent, parent, child */}
      <G>
        <Circle cx="80" cy="84" r="11" fill="#FFFFFF" />
        <Path d="M62 122 C62 104 70 98 80 98 C90 98 98 104 98 122 Z" fill="#FFFFFF" />
        <Circle cx="120" cy="84" r="11" fill="#FFFFFF" opacity="0.95" />
        <Path d="M102 122 C102 104 110 98 120 98 C130 98 138 104 138 122 Z" fill="#FFFFFF" opacity="0.95" />
        <Circle cx="100" cy="104" r="8" fill={GOLD} />
        <Path d="M87 130 C87 118 93 113 100 113 C107 113 113 118 113 130 Z" fill={GOLD} />
      </G>
      {/* heart badge */}
      <Circle cx="146" cy="128" r="20" fill="#FFFFFF" />
      <Path d="M146 139 C136 131 131 126 131 120 C131 115 135 112 139 112 C142 112 144 114 146 116 C148 114 150 112 153 112 C157 112 161 115 161 120 C161 126 156 131 146 139 Z" fill="url(#heart)" />
    </Svg>
  );
}

// ── Login hero: doctor cross + pulse line on a card ────────
export function HeroCare({ width = 260, height = 150 }: { width?: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 260 150">
      <Defs>
        <LinearGradient id="card" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={INDIGO} />
          <Stop offset="1" stopColor={VIOLET} />
        </LinearGradient>
        <LinearGradient id="pill" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={BLUSH} />
          <Stop offset="1" stopColor={ROSE} />
        </LinearGradient>
      </Defs>
      <Circle cx="222" cy="36" r="30" fill={BLUSH} opacity="0.35" />
      <Circle cx="36" cy="120" r="22" fill={MINT} opacity="0.25" />
      <Rect x="40" y="30" width="180" height="104" rx="18" fill="url(#card)" />
      <Rect x="40" y="30" width="180" height="104" rx="18" fill="#FFFFFF" opacity="0.06" />
      {/* cross */}
      <Rect x="68" y="56" width="16" height="48" rx="5" fill="#FFFFFF" />
      <Rect x="52" y="72" width="48" height="16" rx="5" fill="#FFFFFF" />
      {/* pulse */}
      <Path d="M112 84 h18 l8 -20 l12 40 l10 -28 l8 8 h26" stroke={MINT} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* card lines */}
      <Rect x="112" y="108" width="60" height="6" rx="3" fill="#FFFFFF" opacity="0.5" />
      <Rect x="112" y="118" width="38" height="6" rx="3" fill={GOLD} />
      {/* floating pill */}
      <Rect x="186" y="110" width="52" height="22" rx="11" fill="url(#pill)" transform="rotate(-20 212 121)" />
      <Rect x="186" y="110" width="26" height="22" rx="11" fill="#FFFFFF" opacity="0.35" transform="rotate(-20 212 121)" />
    </Svg>
  );
}

// ── Empty claims: clipboard with tick ──────────────────────
export function EmptyClaims({ size = 140 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 140 140">
      <Circle cx="70" cy="74" r="56" fill={Colors.lavender} />
      <Circle cx="112" cy="36" r="10" fill={BLUSH} opacity="0.8" />
      <Circle cx="26" cy="104" r="6" fill={MINT} opacity="0.8" />
      <Rect x="42" y="32" width="56" height="78" rx="10" fill="#FFFFFF" stroke={VIOLET} strokeWidth="3" />
      <Rect x="56" y="24" width="28" height="16" rx="6" fill={VIOLET} />
      <Rect x="54" y="58" width="32" height="6" rx="3" fill={Colors.lavender} />
      <Rect x="54" y="72" width="24" height="6" rx="3" fill={Colors.lavender} />
      <Circle cx="92" cy="98" r="16" fill={ROSE} />
      <Path d="M84 98 l6 6 l11 -12" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

// ── Empty hospitals: building with location pin ────────────
export function EmptyHospitals({ size = 140 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 140 140">
      <Circle cx="70" cy="74" r="56" fill="#EAF2FC" />
      <Rect x="36" y="56" width="68" height="56" rx="8" fill="#FFFFFF" stroke={SAPPHIRE} strokeWidth="3" />
      <Rect x="60" y="40" width="20" height="20" rx="4" fill={SAPPHIRE} />
      <Rect x="68" y="44" width="4" height="12" rx="2" fill="#FFFFFF" />
      <Rect x="64" y="48" width="12" height="4" rx="2" fill="#FFFFFF" />
      {[46, 60, 82, 96].map((x) => (
        <Rect key={x} x={x - 4} y="68" width="10" height="10" rx="2" fill="#EAF2FC" stroke={SAPPHIRE} strokeWidth="2" />
      ))}
      <Rect x="62" y="90" width="16" height="22" rx="3" fill={SAPPHIRE} />
      <Path d="M108 44 c-9 0 -16 7 -16 16 c0 12 16 26 16 26 s16 -14 16 -26 c0 -9 -7 -16 -16 -16 z" fill={ROSE} />
      <Circle cx="108" cy="60" r="6" fill="#FFFFFF" />
    </Svg>
  );
}

// ── Gradient icon badge ────────────────────────────────────
const GRADIENTS: Record<string, [string, string]> = {
  violet: [VIOLET, '#7B6FE0'],
  sapphire: [SAPPHIRE, '#6FA3E8'],
  rose: [ROSE, BLUSH],
  teal: [TEAL, MINT],
  indigo: [INDIGO, VIOLET],
  gold: ['#A8873F', GOLD],
};

export type BadgeTone = keyof typeof GRADIENTS;

export function IconBadge({ icon, tone = 'violet', size = 48, iconSize = 22, style }: { icon: IconName; tone?: BadgeTone; size?: number; iconSize?: number; style?: ViewStyle }) {
  const [from, to] = GRADIENTS[tone];
  const id = `badge-${tone}`;
  return (
    <View style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 48 48" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="48" height="48" rx="15" fill={`url(#${id})`} />
        <Ellipse cx="16" cy="12" rx="14" ry="8" fill="#FFFFFF" opacity="0.16" />
      </Svg>
      <View style={styles.center}>
        <Icon name={icon} size={iconSize} color="#FFFFFF" strokeWidth={2} />
      </View>
    </View>
  );
}

// ── Decorative background blobs for hero sections ──────────
export function HeroBlobs({ width = 400, height = 260 }: { width?: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 400 260" style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id="blobA" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={VIOLET} stopOpacity="0.55" />
          <Stop offset="1" stopColor={ROSE} stopOpacity="0.15" />
        </LinearGradient>
      </Defs>
      <Circle cx="340" cy="30" r="120" fill="url(#blobA)" />
      <Circle cx="40" cy="250" r="90" fill={SAPPHIRE} opacity="0.25" />
      <Circle cx="300" cy="230" r="40" fill={GOLD} opacity="0.12" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
});
