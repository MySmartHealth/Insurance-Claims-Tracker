import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/useAuthStore';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon, { IconName } from '../../components/Icon';
import { formatINR, formatDateShort, withPolicyDefaults } from '../../data/policyDefaults';

const SECTION_ICON: Record<string, IconName> = {
  room: 'bed',
  maternity: 'users',
  ped: 'pulse',
  prepost: 'file',
  daycare: 'hospital',
  copay: 'card',
  ambulance: 'plus',
};

export default function PolicyScreen() {
  const rawUser = useAuthStore((s) => s.user);
  const user = useMemo(() => (rawUser ? withPolicyDefaults(rawUser) : null), [rawUser]);
  const [open, setOpen] = useState<string | null>('room');

  if (!user?.policy) return null;
  const policy = user.policy;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Policy Coverage & Limits</Text>
        <Text style={styles.subtitle}>Tailored Corporate GMC Schedule of Benefits</Text>

        <View style={styles.hero}>
          <HeroRow label="Family Definition" value={policy.familyDefinition} />
          <HeroRow label="Day 1 Coverage" value={policy.day1Coverage} />
          <HeroRow label="Corporate Buffer" value={policy.corporateBuffer} />
          <View style={styles.heroDivider} />
          <HeroRow label="Sum Insured" value={`${formatINR(policy.sumInsured)} per family`} />
          <HeroRow label="Policy Period" value={`${formatDateShort(policy.validFrom)} – ${formatDateShort(policy.validTo)}`} />
          <HeroRow label="Insurer / TPA" value={`${policy.insurer} / ${policy.tpa}`} />
        </View>

        {policy.coverage.map((section) => {
          const expanded = open === section.id;
          return (
            <View key={section.id} style={styles.section}>
              <TouchableOpacity style={styles.sectionHead} onPress={() => setOpen(expanded ? null : section.id)} activeOpacity={0.8}>
                <View style={styles.sectionIcon}>
                  <Icon name={SECTION_ICON[section.id] ?? 'shield'} size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sectionTitle}>{section.title}</Text>
                  <Text style={styles.sectionSummary}>{section.summary}</Text>
                </View>
                <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={Colors.textTertiary} />
              </TouchableOpacity>
              {expanded && (
                <View style={styles.sectionBody}>
                  {section.items.map((item) => (
                    <View key={item.label} style={styles.item}>
                      <Text style={styles.itemLabel}>{item.label.toUpperCase()}</Text>
                      <Text style={styles.itemValue}>{item.value}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })}

        <Text style={styles.disclaimer}>
          This summary is for guidance. The policy wording issued by {policy.insurer} prevails in case of any difference.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function HeroRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.heroRow}>
      <Text style={styles.heroLabel}>{label}</Text>
      <Text style={styles.heroValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: 40 },
  title: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2, marginBottom: Spacing.base },

  hero: { backgroundColor: Colors.navyDark, borderRadius: Radius.xl, padding: Spacing.lg, marginBottom: Spacing.base, ...Shadow.md },
  heroRow: { flexDirection: 'row', gap: Spacing.base, marginBottom: Spacing.md },
  heroLabel: { width: 120, color: Colors.mint, fontSize: Typography.sm, fontWeight: '600', lineHeight: 20 },
  heroValue: { flex: 1, color: Colors.white, fontSize: Typography.sm, fontWeight: '700', lineHeight: 20 },
  heroDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginBottom: Spacing.md, marginTop: 2 },

  section: { backgroundColor: Colors.white, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.divider, marginBottom: Spacing.md, ...Shadow.sm, overflow: 'hidden' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.base },
  sectionIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.accentLight, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  sectionSummary: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2 },
  sectionBody: { borderTopWidth: 1, borderTopColor: Colors.divider, padding: Spacing.base, paddingTop: Spacing.md, backgroundColor: Colors.background },
  item: { marginBottom: Spacing.md },
  itemLabel: { fontSize: 10.5, fontWeight: '700', color: Colors.textTertiary, letterSpacing: 0.8, marginBottom: 3 },
  itemValue: { fontSize: Typography.base, fontWeight: '600', color: Colors.textPrimary, lineHeight: 21 },

  disclaimer: { fontSize: Typography.xs, color: Colors.textTertiary, lineHeight: 17, marginTop: Spacing.sm, textAlign: 'center' },
});
