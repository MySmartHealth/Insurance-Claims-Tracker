import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore, primaryPolicy } from '../../store/useAuthStore';
import { getDashboard, relationLabel, policyKindLabel } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon, { IconName } from '../../components/Icon';
import { formatINR, formatDateShort, initials, titleCase } from '../../utils/format';
import { BRAND } from '../../config/brand';

export default function DashboardScreen() {
  const navigation = useNavigation<any>();
  const dashboard = useAuthStore((s) => s.dashboard);
  const dashboardError = useAuthStore((s) => s.dashboardError);
  const setDashboard = useAuthStore((s) => s.setDashboard);
  const setDashboardError = useAuthStore((s) => s.setDashboardError);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      setDashboard(await getDashboard());
    } catch (error) {
      setDashboardError(apiErrorMessage(error));
    } finally {
      setRefreshing(false);
    }
  }, []);

  const member = dashboard?.member;
  const main = primaryPolicy(dashboard);
  const others = (dashboard?.policies ?? []).filter((p) => p !== main);
  const totalClaims = (dashboard?.policies ?? []).reduce((n, p) => n + (p.claimsSummary?.total ?? 0), 0);
  const paidClaims = (dashboard?.policies ?? []).reduce((n, p) => n + (p.claimsSummary?.paid ?? 0), 0);
  const family = main?.beneficiaries ?? [];
  const dependants = Math.max(family.length - 1, 0);
  const balancePct = main?.coverage?.sumInsured ? Math.max(0, Math.min(1, main.coverage.balanceSumInsured / main.coverage.sumInsured)) : 1;

  const services: { icon: IconName; title: string; subtitle: string; onPress: () => void; tint: string; color: string }[] = [
    { icon: 'card', title: 'Download E-Card', subtitle: 'Digital TPA Health IDs', onPress: () => navigation.navigate('ECards'), tint: Colors.lavender, color: Colors.primary },
    { icon: 'hospital', title: 'Network Hospitals', subtitle: '18,000+ Cashless Centres', onPress: () => navigation.navigate('Hospitals'), tint: '#EAF2FC', color: Colors.sapphire },
    { icon: 'plus', title: 'Intimate Claim', subtitle: 'Cashless or Reimbursement', onPress: () => navigation.navigate('NewClaim'), tint: Colors.softRose, color: Colors.rose },
    { icon: 'pulse', title: 'Track Claims', subtitle: `${totalClaims} Claims / ${paidClaims} Settled`, onPress: () => navigation.navigate('Claims'), tint: Colors.tealLight, color: Colors.teal },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.primary} />}
      >
        <SafeAreaView edges={['top']} style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.corporate} numberOfLines={1}>{member?.entityName?.toUpperCase() || BRAND.appName.toUpperCase()}</Text>
              <Text style={styles.hello}>Hello, {titleCase(member?.name || '')}</Text>
            </View>
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Escalation')}>
              <Icon name="bell" size={20} color={Colors.white} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatar} onPress={() => navigation.navigate('Profile')}>
              <Text style={styles.avatarText}>{initials(member?.name) || '?'}</Text>
            </TouchableOpacity>
          </View>

          {main ? (
            <View style={styles.policyCard}>
              <View style={styles.policyHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.policyLabel}>{main.policy.productName.toUpperCase()} · {policyKindLabel(main.policy.productName, main.policy.policyType).toUpperCase()}</Text>
                  <Text style={styles.policyNumber}>{main.policy.policyNumber}</Text>
                </View>
                <View style={[styles.activePill, main.policy.status !== 'Active' && styles.inactivePill]}>
                  <Text style={styles.activeText}>{main.policy.status || 'Active'}</Text>
                </View>
              </View>
              <View style={styles.policyDivider} />
              <View style={styles.policyAmounts}>
                <View>
                  <Text style={styles.amountLabel}>Base Sum Insured</Text>
                  <Text style={styles.amountValue}>{formatINR(main.coverage.sumInsured)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.amountLabel}>Balance Available</Text>
                  <Text style={[styles.amountValue, { color: Colors.mint }]}>{formatINR(main.coverage.balanceSumInsured)}</Text>
                </View>
              </View>
              <View style={styles.track}>
                <View style={[styles.trackFill, { width: `${Math.round(balancePct * 100)}%` }]} />
              </View>
              <View style={styles.policyFoot}>
                <Text style={styles.policyFootText}>ID: {member?.empId}</Text>
                <Text style={styles.policyFootText}>Valid: {formatDateShort(main.policy.effectiveFrom)} – {formatDateShort(main.policy.effectiveTo)}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.policyCard}>
              <Text style={styles.policyLabel}>{dashboardError ? 'COULD NOT LOAD YOUR POLICIES' : 'NO ACTIVE POLICIES YET'}</Text>
              <Text style={[styles.amountLabel, { marginTop: Spacing.sm }]}>
                {dashboardError || 'You can enrol in a health plan through your HR or broker.'}
              </Text>
            </View>
          )}
        </SafeAreaView>

        {others.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.otherRow} style={{ flexGrow: 0 }}>
            {others.map((p) => {
              const kind = policyKindLabel(p.policy.productName, p.policy.policyType);
              const bg = /OPD/.test(kind) ? Colors.rose : /Accident/.test(kind) ? Colors.sapphire : /Top-up/.test(kind) ? Colors.primary : Colors.navy;
              return (
              <TouchableOpacity key={p.policy.policyNumber} style={[styles.otherCard, { backgroundColor: bg, borderColor: bg }]} onPress={() => navigation.navigate('Policy')} activeOpacity={0.8}>
                <Text style={styles.otherKind}>{policyKindLabel(p.policy.productName, p.policy.policyType).toUpperCase()}</Text>
                <Text style={styles.otherName} numberOfLines={1}>{p.policy.productName}</Text>
                <Text style={styles.otherSum}>{formatINR(p.coverage.sumInsured)}</Text>
                <Text style={styles.otherMeta}>Balance {formatINR(p.coverage.balanceSumInsured)}</Text>
              </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>QUICK SERVICES</Text>
          <Text style={styles.sectionMeta}>{family.length} Covered Member{family.length === 1 ? '' : 's'}</Text>
        </View>
        <View style={styles.grid}>
          {services.map((s) => (
            <TouchableOpacity key={s.title} style={[styles.tile, { backgroundColor: s.tint, borderColor: s.tint }]} onPress={s.onPress} activeOpacity={0.8}>
              <View style={[styles.tileIcon, { backgroundColor: s.color }]}>
                <Icon name={s.icon} size={22} color={Colors.white} />
              </View>
              <Text style={styles.tileTitle}>{s.title}</Text>
              <Text style={styles.tileSub}>{s.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.rowCard} onPress={() => navigation.navigate('Policy')} activeOpacity={0.8}>
          <View style={[styles.rowIcon, { backgroundColor: Colors.primary }]}><Icon name="shield" size={22} color={Colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Policy Coverage & Sub-limits</Text>
            <Text style={styles.rowSub}>Sum insured, members, documents & terms</Text>
          </View>
          <Icon name="chevron-right" size={20} color={Colors.textTertiary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.rowCard} onPress={() => navigation.navigate('Escalation')} activeOpacity={0.8}>
          <View style={[styles.rowIcon, { backgroundColor: Colors.rose }]}><Icon name="users" size={22} color={Colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Communication & Escalation</Text>
            <Text style={styles.rowSub}>Your broker and TPA contacts for each policy</Text>
          </View>
          <Icon name="chevron-right" size={20} color={Colors.textTertiary} />
        </TouchableOpacity>

        <View style={styles.familyCard}>
          <View style={styles.familyHead}>
            <Icon name="users" size={20} color={Colors.textPrimary} />
            <Text style={styles.familyTitle}>Covered Family Floater (1+{dependants})</Text>
            <TouchableOpacity onPress={() => navigation.navigate('ECards')}>
              <Text style={styles.link}>View Cards</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {family.map((m) => (
              <View key={m.id} style={styles.chip}>
                <Text style={styles.chipName}>{titleCase(m.InsuredName).split(' ')[0]}</Text>
                <Text style={styles.chipMeta}>{relationLabel(m.RELATIONTXT)}{m.Age ? ` • ${m.Age}y` : ''}</Text>
              </View>
            ))}
          </ScrollView>
          {family.length <= 1 && <Text style={styles.familyHint}>Dependants appear here once HR enrolment is complete.</Text>}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Serviced by <Text style={styles.footerStrong}>{BRAND.broker}</Text></Text>
          {main?.policy.payer ? <Text style={styles.footerText}>Insurer: {main.policy.payer}</Text> : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 40 },
  hero: { backgroundColor: Colors.navy, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl, borderBottomLeftRadius: Radius.xxl, borderBottomRightRadius: Radius.xxl },
  heroTop: { flexDirection: 'row', alignItems: 'center', paddingTop: Spacing.md, marginBottom: Spacing.lg, gap: Spacing.sm },
  corporate: { color: Colors.gold, fontSize: Typography.xs, fontWeight: '700', letterSpacing: 1 },
  hello: { color: Colors.white, fontSize: Typography.xl, fontWeight: '800', marginTop: 2 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Colors.gold, fontWeight: '800', fontSize: Typography.sm },
  policyCard: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: Radius.xl, padding: Spacing.lg, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  policyHead: { flexDirection: 'row', alignItems: 'center' },
  policyLabel: { color: 'rgba(255,255,255,0.7)', fontSize: Typography.xs, fontWeight: '600', letterSpacing: 0.8 },
  policyNumber: { color: Colors.white, fontSize: Typography.base, fontWeight: '700', marginTop: 4, fontFamily: 'monospace', letterSpacing: 0.4 },
  activePill: { backgroundColor: 'rgba(194,161,89,0.22)', paddingHorizontal: Spacing.md, paddingVertical: 5, borderRadius: Radius.full },
  inactivePill: { backgroundColor: 'rgba(255,255,255,0.12)' },
  activeText: { color: Colors.gold, fontWeight: '700', fontSize: Typography.xs },
  policyDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.12)', marginVertical: Spacing.base },
  policyAmounts: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  amountLabel: { color: 'rgba(255,255,255,0.75)', fontSize: Typography.sm, marginBottom: 4 },
  amountValue: { color: Colors.white, fontSize: Typography.xxl, fontWeight: '800', letterSpacing: -0.5 },
  track: { height: 6, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 3, marginTop: Spacing.base, overflow: 'hidden' },
  trackFill: { height: 6, backgroundColor: Colors.mint, borderRadius: 3 },
  policyFoot: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.md },
  policyFootText: { color: 'rgba(255,255,255,0.7)', fontSize: Typography.xs },
  otherRow: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.base, gap: Spacing.md },
  otherCard: { width: 170, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  otherKind: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.8)', letterSpacing: 0.8 },
  otherName: { fontSize: Typography.sm, fontWeight: '700', color: Colors.white, marginTop: 4 },
  otherSum: { fontSize: Typography.lg, fontWeight: '800', color: Colors.white, marginTop: Spacing.sm },
  otherMeta: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, marginTop: Spacing.xl, marginBottom: Spacing.md },
  sectionTitle: { fontSize: Typography.sm, fontWeight: '800', color: Colors.textPrimary, letterSpacing: 1.2 },
  sectionMeta: { fontSize: Typography.xs, color: Colors.rose, fontWeight: '700', backgroundColor: Colors.softRose, paddingHorizontal: Spacing.md, paddingVertical: 5, borderRadius: Radius.full, overflow: 'hidden' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.lg, gap: Spacing.md },
  tile: { width: '47.5%', backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  tileIcon: { width: 44, height: 44, borderRadius: Radius.md, backgroundColor: Colors.accentLight, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md },
  tileTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary, marginBottom: 2 },
  tileSub: { fontSize: Typography.xs, color: Colors.textSecondary, lineHeight: 16 },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginHorizontal: Spacing.lg, marginTop: Spacing.base, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  rowIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.accentLight, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  rowSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  familyCard: { marginHorizontal: Spacing.lg, marginTop: Spacing.base, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  familyHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md },
  familyTitle: { flex: 1, fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  link: { color: Colors.accent, fontWeight: '700', fontSize: Typography.sm },
  chips: { gap: Spacing.sm },
  chip: { backgroundColor: Colors.lavender, borderRadius: Radius.md, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, minWidth: 110 },
  chipName: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  chipMeta: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  familyHint: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: Spacing.md },
  footer: { alignItems: 'center', marginTop: Spacing.xl, paddingHorizontal: Spacing.lg },
  footerText: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center', marginBottom: 2 },
  footerStrong: { color: Colors.textSecondary, fontWeight: '700' },
});
