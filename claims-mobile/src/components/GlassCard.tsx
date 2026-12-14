import React, { useId } from 'react';
import { View, StyleSheet, ViewStyle, StyleProp, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { Radius } from '../theme';

interface Props {
  children?: React.ReactNode;
  tone?: 'light' | 'dark';
  intensity?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

// Frosted-glass card: real blur of whatever is behind it, a translucent fill,
// a hairline highlight border and a soft top sheen, like iOS material panels.
export default function GlassCard({ children, tone = 'dark', intensity = 28, radius = Radius.xl, style, contentStyle }: Props) {
  const dark = tone === 'dark';
  const gid = `sheen${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  // Android has no live blur here and draws the elevation shadow under the card, which
  // shows through a see-through fill as grey edges: light cards are near-opaque there.
  const fill = dark ? 'rgba(255,255,255,0.12)' : Platform.OS === 'android' ? 'rgba(255,255,255,0.97)' : 'rgba(255,255,255,0.78)';
  return (
    <View style={[styles.wrap, { borderRadius: radius }, style]}>
      {/* Native blur on iOS; Android renders the translucent material below (true blur there needs a per-surface blurTarget). */}
      <BlurView
        intensity={intensity}
        tint={dark ? 'dark' : 'light'}
        blurMethod={Platform.OS === 'android' ? 'none' : 'dimezisBlurView'}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
      {/* Top sheen that fades out, rather than a flat band ending in a hard line. */}
      <Svg style={styles.sheen} width="100%" height="100%" pointerEvents="none">
        <Defs>
          <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity={dark ? 0.1 : 0.55} />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gid})`} />
      </Svg>
      <View style={[styles.border, { borderRadius: radius, borderColor: dark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.9)' }]} pointerEvents="none" />
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  sheen: { position: 'absolute', left: 0, right: 0, top: 0, height: '55%' },
  border: { ...StyleSheet.absoluteFillObject, borderWidth: 1 },
});
