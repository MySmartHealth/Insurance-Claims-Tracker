import React, { useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/useAuthStore';
import { useClaimsStore } from '../../store/useClaimsStore';
import { getUserClaims } from '../../services/firebase';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon, { IconName } from '../../components/Icon';
import { formatINR, formatDateShort, withPolicyDefaults } from '../../data/policyDefaults';
import { HOSPITALS } from '../../data/hospitals';

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

export default function DashboardScreen() {
  const navigation = useNavigation<any>();
  const rawUser = useAuthStore((s) => s.user);
  const { claims, setClaims } = useClaimsStore();

  const user = useMemo(() => (rawUser ? withPolicyDefaults(rawUser) : null), [rawUser]);

  useEffect(() => {
    if (!user?.id) return;
    return getUserClaims(user.id, setClaims);
  }, [user?.id]);

  if (!user || !user.policy) return null;
  const policy = user.policy;
  const members = user.members ?? [];

  // Balance = sum insured minus what has already been approved or paid this policy year
  const utilised = claims
    .filter((c) => ['approved', 'paid'].includes(c.status))
    .reduce((sum, c) => sum + (c.estimatedAmount || 0), 0);
  const balance = Math.max(policy.sumInsured - utilised, 0);
  const balancePct = policy.sumInsured ? balance / policy.sumInsured : 1;
  const activeClaims = claims.filter((c) => !['paid', 'rejected', 'draft'].includes(c.status)).length;

  const services: { icon: IconName; title: string; subtitle: string; onPress: () => void }[] = [
    { icon: 'card', title: 'Download E-Card', subtitle: 'Digital TPA Health IDs', onPress: () => navigation.navigate('ECards') },
    { icon: 'hospital', title: 'Network Hospitals', subtitle: `${HOSPITALS.length}+ Cashless Centres`, onPress: () => navigation.navigate('Hospitals') },
    { icon: 'plus', title: 'Intimate Claim', subtitle: 'Cashless or Reimbursement', onPress: () => navigation.navigate('NewClaim') },
    { icon: 'pulse', title: 'Track Claims', subtitle: `${activeClaims} Active / ${claims.length - activeClaims} Past Claims`, onPress: () => navigation.navigate('Claims') },
  ];

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* ── Navy header with policy card ── */}
        <SafeAreaView edges={['top']} style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.corporate}>{user.corporate?.toUpperCase()}</Text>
              <Text style={styles.hello}>Hello, {user.name}</Text>
            </View>
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Notifications')}>
              <Icon name="bell" size={20} color={Colors.white} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatar} onPress={() => navigation.navigate('Profile')}>
              <Text style={styles.avatarText}>{initials(user.name)}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.policyCard}>
            <View style={styles.policyHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.policyLabel}>GROUP MEDICLAIM POLICY</Text>
                <Text style={styles.policyNumber}>{policy.number}</Text>
              </View>
              <View style={styles.activePill}>
                <Text style={styles.activeText}>Active</Text>
              </View>
            </View>
            <View style={styles.policyDivider} />
            <View style={styles.policyAmounts}>
              <View>
                <Text style={styles.amountLabel}>Base Sum Insured</Text>
                <Text style={styles.amountValue}>{formatINR(policy.sumInsured)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.amountLabel}>Balance Available</Text>
                <Text style={[styles.amountValue, { color: Colors.mint }]}>{formatINR(balance)}</Text>
              </View>
            </View>
            <View style={styles.track}>
              <View style={[styles.trackFill, { width: `${Math.round(balancePct * 100)}%` }]} />
            </View>
            <View style={styles.policyFoot}>
              <Text style={styles.policyFootText}>ID: {user.employeeId}</Text>
              <Text style={styles.policyFootText}>
                Valid: {formatDateShort(policy.validFrom)} – {formatDateShort(policy.validTo)}
              </Text>
            </View>
          </View>
        </SafeAreaView>

        {/* ── Quick services ── */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>QUICK SERVICES</Text>
          <Text style={styles.sectionMeta}>{members.length} Covered Member{members.length === 1 ? '' : 's'}</Text>
        </View>
        <View style={styles.grid}>
          {services.map((s) => (
            <TouchableOpacity key={s.title} style={styles.tile} onPress={s.onPress} activeOpacity={0.8}>
              <View style={styles.tileIcon}>
                <Icon name={s.icon} size={22} color={Colors.primary} />
              </View>
              <Text style={styles.tileTitle}>{s.title}</Text>
              <Text style={styles.tileSub}>{s.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Coverage row ── */}
        <TouchableOpacity style={styles.rowCard} onPress={() => navigation.navigate('Policy')} activeOpacity={0.8}>
          <View style={styles.rowIcon}>
            <Icon name="shield" size={22} color={Colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Policy Coverage & Sub-limits</Text>
            <Text style={styles.rowSub}>Room rent, maternity, daycare & co-pay rules</Text>
          </View>
          <Icon name="chevron-right" size={20} color={Colors.textTertiary} />
        </TouchableOpacity>

        {/* ── Family floater ── */}
        <View style={styles.familyCard}>
          <View style={styles.familyHead}>
            <Icon name="users" size={20} color={Colors.textPrimary} />
            <Text style={styles.familyTitle}>Covered Family Floater (1+{Math.max(members.length - 1, 0)})</Text>
            <TouchableOpacity onPress={() => navigation.navigate('ECards')}>
              <Text style={styles.link}>View Cards</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {members.map((m) => (
              <View key={m.id} style={styles.chip}>
                <Text style={styles.chipName}>{m.name.split(' ')[0]}</Text>
                <Text style={styles.chipMeta}>
                  {m.relation}
                  {m.age ? ` • ${m.age}y` : ''}
                </Text>
              </View>
            ))}
          </ScrollView>
          {members.length === 1 && (
            <Text style={styles.familyHint}>Dependants will appear here once HR enrolment is synced.</Text>
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Serviced by <Text style={styles.footerStrong}>{policy.broker}</Text>
          </Text>
          <Text style={styles.footerText}>TPA Partner: {policy.tpa}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 40 },

  hero: {
    backgroundColor: Colors.navy,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    borderBottomLeftRadius: Radius.xxl,
    borderBottomRightRadius: Radius.xxl,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', paddingTop: Spacing.md, marginBottom: Spacing.lg, gap: Spacing.sm },
  corporate: { color: Colors.mint, fontSize: Typography.xs, fontWeight: '700', letterSpacing: 1 },
  hello: { color: Colors.white, fontSize: Typography.xl, fontWeight: '800', marginTop: 2 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Colors.mint, fontWeight: '800', fontSize: Typography.sm },

  policyCard: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  policyHead: { flexDirection: 'row', alignItems: 'center' },
  policyLabel: { color: 'rgba(255,255,255,0.7)', fontSize: Typography.xs, fontWeight: '600', letterSpacing: 0.8 },
  policyNumber: { color: Colors.white, fontSize: Typography.base, fontWeight: '700', marginTop: 4, fontFamily: 'monospace', letterSpacing: 0.4 },
  activePill: { backgroundColor: 'rgba(60,201,176,0.18)', paddingHorizontal: Spacing.md, paddingVertical: 5, borderRadius: Radius.full },
  activeText: { color: Colors.mint, fontWeight: '700', fontSize: Typography.xs },
  policyDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: Spacing.base },
  policyAmounts: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  amountLabel: { color: 'rgba(255,255,255,0.75)', fontSize: Typography.sm, marginBottom: 4 },
  amountValue: { color: Colors.white, fontSize: Typography.xxl, fontWeight: '800', letterSpacing: -0.5 },
  track: { height: 6, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 3, marginTop: Spacing.base, overflow: 'hidden' },
  trackFill: { height: 6, backgroundColor: Colors.mint, borderRadius: 3 },
  policyFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.md },
  policyFootText: { color: 'rgba(255,255,255,0.7)', fontSize: Typography.xs },

  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, marginTop: Spacing.xl, marginBottom: Spacing.md },
  sectionTitle: { fontSize: Typography.sm, fontWeight: '800', color: Colors.textPrimary, letterSpacing: 1.2 },
  sectionMeta: { fontSize: Typography.sm, color: Colors.textSecondary, fontWeight: '500' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.lg, gap: Spacing.md },
  tile: {
    width: '47.5%',
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Colors.divider,
    ...Shadow.sm,
  },
  tileIcon: { width: 44, height: 44, borderRadius: Radius.md, backgroundColor: Colors.accentLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md },
  tileTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary, marginBottom: 2 },
  tileSub: { fontSize: Typography.xs, color: Colors.textSecondary, lineHeight: 16 },

  rowCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    marginHorizontal: Spacing.lg, marginTop: Spacing.base,
    backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm,
  },
  rowIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.accentLight, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  rowSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },

  familyCard: {
    marginHorizontal: Spacing.lg, marginTop: Spacing.base,
    backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base,
    borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm,
  },
  familyHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md },
  familyTitle: { flex: 1, fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  link: { color: Colors.accent, fontWeight: '700', fontSize: Typography.sm },
  chips: { gap: Spacing.sm },
  chip: { backgroundColor: Colors.surface, borderRadius: Radius.md, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, minWidth: 110 },
  chipName: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  chipMeta: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  familyHint: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: Spacing.md },

  footer: { alignItems: 'center', marginTop: Spacing.xl, paddingHorizontal: Spacing.lg },
  footerText: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center', marginBottom: 2 },
  footerStrong: { color: Colors.textSecondary, fontWeight: '700' },
});
