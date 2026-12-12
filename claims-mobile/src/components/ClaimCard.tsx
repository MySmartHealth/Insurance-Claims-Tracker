import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Claim } from '../types';
import { Colors, Spacing, Radius, Shadow, Typography, getStatusColor, getStatusLabel, getStatusBg, getClaimTypeLabel } from '../theme';
import Icon from './Icon';
import { formatINR } from '../data/policyDefaults';

interface Props {
  claim: Claim;
  onPress: () => void;
}

export default function ClaimCard({ claim, onPress }: Props) {
  const statusColor = getStatusColor(claim.status);
  const statusBg = getStatusBg(claim.status);
  const mode = claim.mode === 'cashless' ? 'Cashless' : claim.mode === 'reimbursement' ? 'Reimbursement' : getClaimTypeLabel(claim.type);
  const legacy = !claim.memberName;
  const member = claim.memberName || claim.title;
  const relation = legacy ? undefined : claim.memberRelation;
  const detail = legacy ? `${getClaimTypeLabel(claim.type)} Insurance` : claim.hospitalName || claim.title;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.75}>
      <View style={styles.topRow}>
        <Text style={styles.ref}>
          {claim.referenceNumber} <Text style={styles.dot}>•</Text> {mode}
        </Text>
        <View style={[styles.statusPill, { backgroundColor: statusBg }]}>
          <Text style={[styles.statusText, { color: statusColor }]}>{getStatusLabel(claim.status)}</Text>
        </View>
      </View>

      <Text style={styles.member} numberOfLines={1}>
        {member}
        {relation ? <Text style={styles.relation}> ({relation})</Text> : null}
      </Text>
      <Text style={styles.detail} numberOfLines={1}>
        {detail}
      </Text>

      <View style={styles.bottomRow}>
        <Text style={styles.claimed}>
          Claimed: <Text style={styles.amount}>{formatINR(claim.estimatedAmount)}</Text>
        </Text>
        <View style={styles.timeline}>
          <Text style={styles.timelineText}>Timeline</Text>
          <Icon name="chevron-right" size={16} color={Colors.textPrimary} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    padding: Spacing.base,
    ...Shadow.sm,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  ref: { fontSize: Typography.xs, fontWeight: '700', color: Colors.accent, fontFamily: 'monospace', letterSpacing: 0.3, flex: 1 },
  dot: { color: Colors.textTertiary },
  statusPill: { paddingHorizontal: Spacing.md, paddingVertical: 4, borderRadius: Radius.full },
  statusText: { fontSize: Typography.xs, fontWeight: '700' },
  member: { fontSize: Typography.md, fontWeight: '800', color: Colors.textPrimary },
  relation: { fontWeight: '500', color: Colors.textSecondary, fontSize: Typography.base },
  detail: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 4, marginBottom: Spacing.md },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  claimed: { fontSize: Typography.sm, color: Colors.textSecondary },
  amount: { fontWeight: '800', color: Colors.textPrimary, fontSize: Typography.base },
  timeline: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  timelineText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary },
});
