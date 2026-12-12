import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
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
  return (
    <View style={[styles.wrap, { borderRadius: radius }, style]}>
      {/* Native blur on iOS; Android renders the translucent material below (true blur there needs a per-surface blurTarget). */}
      <BlurView
        intensity={intensity}
        tint={dark ? 'dark' : 'light'}
        blurMethod={Platform.OS === 'android' ? 'none' : 'dimezisBlurView'}
        style={StyleSheet.absoluteFill}
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: dark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.78)' }]} />
      <View style={[styles.sheen, { backgroundColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.65)' }]} />
      <View style={[styles.border, { borderRadius: radius, borderColor: dark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.9)' }]} pointerEvents="none" />
      <View style={contentStyle}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  sheen: { position: 'absolute', left: 0, right: 0, top: 0, height: '45%', opacity: 0.6 },
  border: { ...StyleSheet.absoluteFillObject, borderWidth: 1 },
});
