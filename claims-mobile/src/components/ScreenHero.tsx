import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect, Circle } from 'react-native-svg';
import { Colors, Spacing, Typography, Radius, Shadow } from '../theme';
import Icon from './Icon';
import Spot, { SpotName } from './Spots';

type Tone = 'indigo' | 'violet' | 'sapphire' | 'rose' | 'teal' | 'gold';

const TONES: Record<Tone, [string, string]> = {
  indigo: ['#24205C', '#5547B8'],
  violet: ['#5547B8', '#7B6FE0'],
  sapphire: ['#2C64B3', '#5A9AE6'],
  rose: ['#C84C82', '#F09DBD'],
  teal: ['#1F6E68', '#3CC9B0'],
  gold: ['#A8873F', '#E1C27A'],
};

interface Props {
  title: string;
  subtitle?: string;
  spot: SpotName;
  tone?: Tone;
  onBack?: () => void;
  right?: React.ReactNode;
  style?: ViewStyle;
  compact?: boolean;
}

// Branded header banner: gradient card with soft blobs, title, subtitle and a
// spot illustration on the right. Used at the top of list screens.
export default function ScreenHero({ title, subtitle, spot, tone = 'indigo', onBack, right, style, compact }: Props) {
  const [from, to] = TONES[tone];
  return (
    <View style={[styles.wrap, compact && styles.wrapCompact, style]}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={`hero-${tone}`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="200" fill={`url(#hero-${tone})`} />
        <Circle cx="340" cy="20" r="90" fill="#FFFFFF" opacity="0.10" />
        <Circle cx="30" cy="190" r="70" fill="#FFFFFF" opacity="0.08" />
        <Circle cx="300" cy="180" r="30" fill={Colors.gold} opacity="0.25" />
      </Svg>
      <View style={styles.row}>
        {onBack && (
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={12} style={styles.back}>
            <Icon name="arrow-left" size={22} color={Colors.white} />
          </TouchableOpacity>
        )}
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, compact && { fontSize: Typography.lg }]} numberOfLines={2}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle} numberOfLines={3}>{subtitle}</Text>}
          {right}
        </View>
        <Spot name={spot} size={compact ? 80 : 104} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginHorizontal: Spacing.lg, marginTop: Spacing.sm, marginBottom: Spacing.base, borderRadius: Radius.xl, overflow: 'hidden', ...Shadow.md },
  wrapCompact: { marginBottom: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.lg, paddingRight: Spacing.md },
  back: { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', marginRight: 2 },
  title: { color: Colors.white, fontSize: Typography.xl, fontWeight: '800', letterSpacing: -0.3, lineHeight: 28 },
  subtitle: { color: 'rgba(255,255,255,0.85)', fontSize: Typography.sm, marginTop: 4, lineHeight: 19 },
});
