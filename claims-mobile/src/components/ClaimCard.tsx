import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Spacing, Radius, Shadow, Typography } from '../theme';
import Icon from './Icon';
import { isZeroAmount } from '../utils/format';

export interface ClaimRow {
  key: string;
  reference: string;
  mode: string; // Cashless | Reimbursement | OPD ...
  status: string;
  title: string; // member name
  subtitle: string; // hospital / illness
  amount: string; // already formatted
  raw: any;
  kind: 'claim' | 'intimation' | 'tpa' | 'reimbursement';
}

const STATUS_STYLES: { match: RegExp; color: string; bg: string }[] = [
  { match: /settled|paid|approved|complete/i, color: Colors.success, bg: Colors.successLight },
  { match: /reject|denied|repudiat/i, color: Colors.error, bg: Colors.errorLight },
  { match: /query|pending|document|hold|info/i, color: Colors.warning, bg: Colors.warningLight },
];

export const statusStyle = (status: string) =>
  STATUS_STYLES.find((s) => s.match.test(status)) ?? { color: Colors.info, bg: Colors.infoLight };

export default function ClaimCard({ row, onPress }: { row: ClaimRow; onPress: () => void }) {
  const s = statusStyle(row.status);
  const edge = /cashless/i.test(row.mode) ? Colors.sapphire : /reimb/i.test(row.mode) ? Colors.rose : Colors.primary;
  return (
    <TouchableOpacity style={[styles.card, { borderLeftWidth: 5, borderLeftColor: edge }]} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.topRow}>
        <Text style={styles.ref} numberOfLines={1}>
          {row.reference} <Text style={styles.dot}>•</Text> {row.mode}
        </Text>
        <View style={[styles.statusPill, { backgroundColor: s.bg }]}>
          <Text style={[styles.statusText, { color: s.color }]}>{row.status}</Text>
        </View>
      </View>
      <Text style={styles.member} numberOfLines={1}>{row.title}</Text>
      {!!row.subtitle && <Text style={styles.detail} numberOfLines={2}>{row.subtitle}</Text>}
      <View style={styles.bottomRow}>
        <Text style={styles.claimed}>Claimed: <Text style={styles.amount}>{isZeroAmount(row.amount) ? 'Not given' : row.amount}</Text></Text>
        <View style={styles.timeline}>
          <Text style={styles.timelineText}>Details</Text>
          <Icon name="chevron-right" size={16} color={Colors.textPrimary} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.white, borderRadius: Radius.lg, marginHorizontal: Spacing.lg, marginBottom: Spacing.md, padding: Spacing.base, ...Shadow.sm, borderWidth: 1, borderColor: Colors.divider },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm, gap: Spacing.sm },
  ref: { fontSize: Typography.xs, fontWeight: '700', color: Colors.accent, fontFamily: 'monospace', letterSpacing: 0.3, flex: 1 },
  dot: { color: Colors.textTertiary },
  statusPill: { paddingHorizontal: Spacing.md, paddingVertical: 4, borderRadius: Radius.full },
  statusText: { fontSize: Typography.xs, fontWeight: '700' },
  member: { fontSize: Typography.md, fontWeight: '800', color: Colors.textPrimary },
  detail: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 4 },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: Spacing.md },
  claimed: { fontSize: Typography.sm, color: Colors.textSecondary },
  amount: { fontWeight: '800', color: Colors.textPrimary, fontSize: Typography.base },
  timeline: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  timelineText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary },
});
