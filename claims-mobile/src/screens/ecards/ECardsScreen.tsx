import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { useAuthStore } from '../../store/useAuthStore';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import Button from '../../components/Button';
import { formatDateShort, withPolicyDefaults } from '../../data/policyDefaults';

export default function ECardsScreen() {
  const rawUser = useAuthStore((s) => s.user);
  const user = useMemo(() => (rawUser ? withPolicyDefaults(rawUser) : null), [rawUser]);
  const members = user?.members ?? [];
  const [selectedId, setSelectedId] = useState(members[0]?.id);
  const member = members.find((m) => m.id === selectedId) ?? members[0];

  if (!user || !user.policy || !member) return null;
  const policy = user.policy;

  const qrValue = JSON.stringify({
    tpaId: member.tpaHealthId,
    policy: policy.number,
    name: member.name,
    corporate: user.corporate,
  });

  const share = () =>
    Share.share({
      title: 'W2W Health E-Card',
      message:
        `${member.name} (${member.relation})\n` +
        `TPA Health ID: ${member.tpaHealthId}\n` +
        `Policy: ${policy.number}\n` +
        `Insurer: ${policy.insurer}\nTPA: ${policy.tpa}\n` +
        `Valid: ${formatDateShort(policy.validFrom)} – ${formatDateShort(policy.validTo)}`,
    });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>E-Cards</Text>
        <Text style={styles.subtitle}>Digital TPA health IDs for every covered member</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={styles.tabsWrap}>
        {members.map((m) => {
          const active = m.id === member.id;
          return (
            <TouchableOpacity key={m.id} style={[styles.tab, active && styles.tabActive]} onPress={() => setSelectedId(m.id)}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {m.relation} ({m.name.split(' ')[0]})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.insurer}>{policy.insurer.toUpperCase()}</Text>
              <Text style={styles.tpa}>{policy.tpa}</Text>
            </View>
            <View style={styles.qr}>
              <QRCode value={qrValue} size={58} backgroundColor="#FFFFFF" color={Colors.navyDark} />
            </View>
          </View>
          <View style={styles.cardDivider} />

          <Field label="BENEFICIARY NAME" value={member.name} big />
          <View style={styles.row}>
            <Field label="TPA HEALTH ID" value={member.tpaHealthId} mono mint />
            <Field label="RELATION / AGE" value={`${member.relation}${member.age ? ` • ${member.age} Yrs` : ''}${member.gender ? ` (${member.gender})` : ''}`} />
          </View>
          <View style={styles.cardDivider} />
          <View style={styles.row}>
            <Field label="CORPORATE" value={user.corporate ?? ''} />
            <Field label="EMPLOYEE ID" value={user.employeeId ?? ''} mono />
          </View>
          <View style={styles.cardDivider} />
          <View style={styles.row}>
            <Field label="POLICY NO." value={policy.number} mono small />
            <Field label="VALID TILL" value={formatDateShort(policy.validTo)} />
          </View>
        </View>

        <Button label="Share / Download E-Card" onPress={share} style={{ marginTop: Spacing.lg }} />
        <View style={styles.note}>
          <Icon name="hospital" size={16} color={Colors.textTertiary} />
          <Text style={styles.noteText}>
            Show this card (or the QR) at the hospital's insurance desk for cashless admission.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, value, big, mono, mint, small }: { label: string; value: string; big?: boolean; mono?: boolean; mint?: boolean; small?: boolean }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text
        style={[
          styles.fieldValue,
          big && styles.fieldValueBig,
          mono && styles.mono,
          mint && { color: Colors.mint },
          small && { fontSize: Typography.sm },
        ]}
        numberOfLines={2}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.md },
  title: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2 },
  tabsWrap: { flexGrow: 0 },
  tabs: { paddingHorizontal: Spacing.lg, gap: Spacing.sm, paddingBottom: Spacing.md },
  tab: { paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  tabActive: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  tabText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  tabTextActive: { color: Colors.white },
  body: { paddingHorizontal: Spacing.lg, paddingBottom: 40 },

  card: { backgroundColor: Colors.navy, borderRadius: Radius.xl, padding: Spacing.lg, ...Shadow.lg },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  insurer: { color: Colors.mint, fontSize: Typography.xs, fontWeight: '700', letterSpacing: 1 },
  tpa: { color: Colors.white, fontSize: Typography.base, fontWeight: '700', marginTop: 2 },
  qr: { backgroundColor: Colors.white, padding: 6, borderRadius: Radius.sm },
  cardDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.14)', marginVertical: Spacing.base },
  row: { flexDirection: 'row', gap: Spacing.base },
  field: { flex: 1 },
  fieldLabel: { color: 'rgba(255,255,255,0.65)', fontSize: 10.5, fontWeight: '600', letterSpacing: 0.8, marginBottom: 4 },
  fieldValue: { color: Colors.white, fontSize: Typography.base, fontWeight: '700' },
  fieldValueBig: { fontSize: Typography.xl, fontWeight: '800' },
  mono: { fontFamily: 'monospace', letterSpacing: 0.3 },

  note: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start', marginTop: Spacing.base, paddingHorizontal: Spacing.xs },
  noteText: { flex: 1, fontSize: Typography.xs, color: Colors.textTertiary, lineHeight: 17 },
});
