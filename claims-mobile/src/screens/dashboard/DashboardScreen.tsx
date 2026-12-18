import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useAuthStore, primaryPolicy } from '../../store/useAuthStore';
import { getDashboard, relationLabel, getEnrollmentStatus } from '../../services/member';
import { policyDisplayName, kindOfDashboardPolicy, insurerName } from '../../utils/policies';
import type { DashboardPolicy } from '../../types/api';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon, { IconName } from '../../components/Icon';
import { HeroFamilyShield, HeroBlobs, IconBadge, BadgeTone } from '../../components/Illustrations';
import GlassCard from '../../components/GlassCard';
import { TileArt } from '../../components/Spots';
import { formatINR, formatINRShort, formatDateShort, initials, titleCase, policyStatusLabel } from '../../utils/format';
import { BRAND } from '../../config/brand';
import { openWellnessApp } from '../wellness/WellnessScreen';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

export default function DashboardScreen() {
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const dashboard = useAuthStore((s) => s.dashboard);
  const dashboardError = useAuthStore((s) => s.dashboardError);
  const setDashboard = useAuthStore((s) => s.setDashboard);
  const setDashboardError = useAuthStore((s) => s.setDashboardError);
  const [refreshing, setRefreshing] = useState(false);
  const [enrolStatus, setEnrolStatus] = useState<{ is_open: boolean; start_date?: string; end_date?: string } | null>(null);
  const enrolOpen = enrolStatus?.is_open ? enrolStatus : null;
  const features = useAuthStore((s) => s.features);

  useEffect(() => {
    if (features.enrollment === false) return;
    getEnrollmentStatus().then(setEnrolStatus).catch(() => {});
  }, [features.enrollment]);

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
  // Full name, the same as on the e-card (client UAT).
  const fullName = titleCase(member?.name || '');
  const mainStatus = main ? policyStatusLabel(main.policy.status) : 'Active';
  const allPolicies = dashboard?.policies ?? [];
  // Policy cards open their own tab on the Policy page (client UAT row 77); `at` makes a
  // second tap on the same card select it again.
  const openPolicy = (p?: DashboardPolicy) => navigation.navigate('Policy', { policyNumber: p?.policy.policyNumber, at: Date.now() });
  // OPD and its extra OPD policy (OPD-Restore / OPD Top-up) show as one OPD card, with
  // the combined cover, as on the web portal Home (client UAT row 75).
  const otherCards: DashboardPolicy[][] = [];
  for (const p of others) {
    const group = kindOfDashboardPolicy(p) === 'opd' ? otherCards.find((g) => kindOfDashboardPolicy(g[0]) === 'opd') : undefined;
    if (group) group.push(p);
    else otherCards.push([p]);
  }
  const enrolWhen = enrolStatus?.start_date && enrolStatus?.end_date ? ` (${formatDateShort(enrolStatus.start_date)} – ${formatDateShort(enrolStatus.end_date)})` : '';
  const policyCountText = `${allPolicies.length} active polic${allPolicies.length === 1 ? 'y' : 'ies'}`;

  const services: { icon: IconName; tone: BadgeTone; title: string; subtitle: string; onPress: () => void; tint: string; art: 'card' | 'hospital' | 'claim' | 'track' }[] = [
    { icon: 'card', tone: 'violet', title: 'Download E-Card', subtitle: 'Show it at the hospital for cashless', onPress: () => navigation.navigate('ECards'), tint: Colors.lavender, art: 'card' },
    { icon: 'hospital', tone: 'sapphire', title: 'Network Hospitals', subtitle: '18,000+ Cashless Centres', onPress: () => navigation.navigate('Hospitals'), tint: '#EAF2FC', art: 'hospital' },
    // Claims go to Way2Wealth first, as on the web portal; cashless needs no claim in the app.
    { icon: 'plus', tone: 'rose', title: 'Make a Claim', subtitle: 'Paid yourself? Send bills to Way2Wealth', onPress: () => navigation.navigate('ReimbursementClaim'), tint: Colors.softRose, art: 'claim' },
    { icon: 'pulse', tone: 'teal', title: 'Track Claims', subtitle: totalClaims ? `${totalClaims} insurer claim${totalClaims === 1 ? '' : 's'} · ${paidClaims} settled` : 'Status of every claim', onPress: () => navigation.navigate('Claims'), tint: Colors.tealLight, art: 'track' },
  ];

  const more: { icon: IconName; tone: BadgeTone; title: string; subtitle: string; onPress: () => void }[] = [
    // Always listed (client UAT rows 7, 49): while the window is closed it says so, and the
    // enrolment page shows the last window and a preview of the options.
    ...(features.enrollment === false
      ? []
      : [{ icon: 'users' as IconName, tone: 'indigo' as BadgeTone, title: 'Online enrolment', subtitle: enrolOpen ? 'Confirm family, choose add-ons & top-ups' : `Enrolment window is closed${enrolWhen}. Contact your HR.`, onPress: () => navigation.navigate('Enrollment') }]),
    { icon: 'shield', tone: 'violet', title: 'Policy coverage & documents', subtitle: 'Sum insured, members, terms and policy copy', onPress: () => navigation.navigate('Policy') },
    { icon: 'pulse', tone: 'teal', title: 'Wellness & OPD benefits', subtitle: 'Doctor consults, lab tests, pharmacy', onPress: openWellnessApp },
    { icon: 'users', tone: 'sapphire', title: 'Communication & Escalation', subtitle: 'Who to contact at your broker', onPress: () => navigation.navigate('Escalation') },
    { icon: 'file', tone: 'gold', title: 'Downloads & forms', subtitle: 'Policy guides and reimbursement forms', onPress: () => navigation.navigate('Downloads') },
    { icon: 'search', tone: 'gold', title: 'Help & FAQ', subtitle: 'Quick answers and the Care Concierge', onPress: () => navigation.navigate('Help') },
  ];

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={Colors.primary} />}>
        {/* ── Hero ── */}
        <SafeAreaView edges={['top']} style={styles.hero}>
          {/* Light icons over the navy hero while Home is showing; the app-wide bar is dark. */}
          {focused && <StatusBar style="light" />}
          <HeroBlobs />
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.corporate} numberOfLines={1}>{member?.entityName?.toUpperCase() || BRAND.appName.toUpperCase()}</Text>
              <Text style={styles.greeting}>{greeting()},</Text>
              <Text style={styles.hello} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>{fullName || 'there'}</Text>
            </View>
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('Help')} accessibilityLabel="Help and support">
              <Icon name="help" size={20} color={Colors.white} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatar} onPress={() => navigation.navigate('Profile')}>
              <Text style={styles.avatarText}>{initials(member?.name) || '?'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.heroRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>Your family's health cover, in one place.</Text>
              <Text style={styles.heroSub}>{family.length} covered member{family.length === 1 ? '' : 's'} · {policyCountText}</Text>
            </View>
            <HeroFamilyShield size={132} />
          </View>

          {main ? (
            <TouchableOpacity activeOpacity={0.9} onPress={() => openPolicy(main)} accessibilityRole="button" accessibilityLabel={`Open ${policyDisplayName(main.policy)} policy`}>
            <GlassCard tone="dark" style={styles.policyCard} contentStyle={styles.policyInner}>
              <View style={styles.policyHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.policyLabel}>{policyDisplayName(main.policy).toUpperCase()}</Text>
                  <Text style={styles.policyNumber}>{main.policy.policyNumber}</Text>
                </View>
                <View style={[styles.activePill, mainStatus !== 'Active' && styles.inactivePill]}>
                  <Text style={styles.activeText}>{mainStatus}</Text>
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
            </GlassCard>
            </TouchableOpacity>
          ) : (
            <GlassCard tone="dark" style={styles.policyCard} contentStyle={styles.policyInner}>
              <Text style={styles.policyLabel}>{dashboardError ? 'COULD NOT LOAD YOUR POLICIES' : 'NO ACTIVE POLICIES YET'}</Text>
              <Text style={[styles.amountLabel, { marginTop: Spacing.sm }]}>{dashboardError || 'You can enrol in a health plan through your HR or broker.'}</Text>
            </GlassCard>
          )}
        </SafeAreaView>

        {/* ── Other policies ── */}
        {otherCards.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.otherRow} style={{ flexGrow: 0 }}>
            {otherCards.map((group) => {
              const p = group[0];
              const k = kindOfDashboardPolicy(p);
              const bg = k === 'opd' ? Colors.rose : k === 'topup' ? Colors.sapphire : k === 'modular' ? Colors.primary : Colors.navy;
              const sum = group.reduce((n, x) => n + (Number(x.coverage.sumInsured) || 0), 0);
              const balance = group.reduce((n, x) => n + (Number(x.coverage.balanceSumInsured) || 0), 0);
              return (
                <TouchableOpacity key={p.policy.policyNumber} style={[styles.otherCard, { backgroundColor: bg }]} onPress={() => openPolicy(p)} activeOpacity={0.85}>
                  <View style={styles.otherGlow} />
                  <Text style={styles.otherKind}>{policyDisplayName(p.policy).toUpperCase()}</Text>
                  <Text style={styles.otherName} numberOfLines={1}>{insurerName(p.policy.payer) || p.policy.productName}</Text>
                  <Text style={styles.otherSum}>{formatINR(sum)}</Text>
                  {group.length > 1 && (
                    <Text style={styles.otherMeta} numberOfLines={2}>
                      {group.map((x) => `${policyDisplayName(x.policy)} ${formatINRShort(x.coverage.sumInsured)}`).join(' + ')}
                    </Text>
                  )}
                  <Text style={styles.otherMeta}>Balance {formatINR(balance)}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {enrolOpen && (
          <TouchableOpacity style={styles.enrolBanner} onPress={() => navigation.navigate('Enrollment')} activeOpacity={0.9}>
            <IconBadge icon="users" tone="gold" size={42} iconSize={20} />
            <View style={{ flex: 1 }}>
              <Text style={styles.enrolTitle}>Open enrolment is live</Text>
              <Text style={styles.enrolSub}>{enrolOpen.end_date ? `Complete by ${formatDateShort(enrolOpen.end_date)}: ` : ''}confirm family and choose add-ons</Text>
            </View>
            <Icon name="chevron-right" size={20} color={Colors.white} />
          </TouchableOpacity>
        )}

        {/* ── Quick services ── */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>QUICK SERVICES</Text>
          <Text style={styles.sectionMeta}>{family.length} Covered Member{family.length === 1 ? '' : 's'}</Text>
        </View>
        <View style={styles.grid}>
          {services.map((s) => (
            <TouchableOpacity key={s.title} style={[styles.tile, { backgroundColor: s.tint }]} onPress={s.onPress} activeOpacity={0.85}>
              <View style={styles.tileArt} pointerEvents="none"><TileArt kind={s.art} size={84} /></View>
              <IconBadge icon={s.icon} tone={s.tone} size={46} style={{ marginBottom: Spacing.md }} />
              <Text style={styles.tileTitle}>{s.title}</Text>
              <Text style={styles.tileSub}>{s.subtitle}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Family floater ── */}
        <View style={styles.familyCard}>
          <View style={styles.familyHead}>
            <IconBadge icon="users" tone="indigo" size={36} iconSize={18} />
            <Text style={styles.familyTitle}>Covered Family Floater (1+{dependants})</Text>
            <TouchableOpacity onPress={() => navigation.navigate('ECards')}>
              <Text style={styles.link}>View Cards</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {family.map((m, i) => (
              <View key={m.id} style={[styles.chip, { backgroundColor: [Colors.lavender, Colors.softRose, '#EAF2FC', Colors.tealLight][i % 4] }]}>
                <View style={styles.chipAvatar}><Text style={styles.chipAvatarText}>{initials(m.InsuredName)}</Text></View>
                <Text style={styles.chipName} numberOfLines={1}>{titleCase(m.InsuredName)}</Text>
                <Text style={styles.chipMeta}>{relationLabel(m.RELATIONTXT)}{m.Age ? ` • ${m.Age}y` : ''}</Text>
              </View>
            ))}
          </ScrollView>
          <Text style={styles.familyNote}>{enrolOpen ? 'To add family, complete Online enrolment before it closes.' : 'Family can be added during Online enrolment. Outside the enrolment window, contact your HR.'}</Text>
        </View>

        {/* ── More ── */}
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>USE YOUR BENEFITS</Text>
        </View>
        <View style={styles.moreCard}>
          {more.map((m, i) => (
            <TouchableOpacity key={m.title} style={[styles.moreRow, i < more.length - 1 && styles.moreRowBorder]} onPress={m.onPress} activeOpacity={0.8}>
              <IconBadge icon={m.icon} tone={m.tone} size={42} iconSize={20} />
              <View style={{ flex: 1 }}>
                <Text style={styles.moreTitle}>{m.title}</Text>
                <Text style={styles.moreSub}>{m.subtitle}</Text>
              </View>
              <Icon name="chevron-right" size={20} color={Colors.textTertiary} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Serviced by <Text style={styles.footerStrong}>{BRAND.broker}</Text></Text>
          {main?.policy.payer ? <Text style={styles.footerText}>Insurer: {insurerName(main.policy.payer)}</Text> : null}
        </View>
      </ScrollView>
      {/* Keeps the light status-bar icons readable once the navy hero scrolls away. */}
      <View pointerEvents="none" style={[styles.statusBackdrop, { height: insets.top }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingBottom: 110 },
  statusBackdrop: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: Colors.navy },
  hero: { backgroundColor: Colors.navy, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl, borderBottomLeftRadius: 28, borderBottomRightRadius: 28, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'center', paddingTop: Spacing.md, gap: Spacing.sm },
  corporate: { color: Colors.gold, fontSize: Typography.xs, fontWeight: '700', letterSpacing: 1.2 },
  greeting: { color: 'rgba(255,255,255,0.7)', fontSize: Typography.sm, marginTop: 6 },
  hello: { color: Colors.white, fontSize: Typography.xxl, fontWeight: '800', letterSpacing: -0.5 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Colors.gold, fontWeight: '800', fontSize: Typography.sm },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.sm, marginBottom: Spacing.xs },
  heroTitle: { color: Colors.white, fontSize: Typography.lg, fontWeight: '800', lineHeight: 26, letterSpacing: -0.3 },
  heroSub: { color: Colors.blush, fontSize: Typography.sm, fontWeight: '600', marginTop: Spacing.sm },
  policyCard: { borderRadius: Radius.xl, ...Shadow.lg },
  policyInner: { padding: Spacing.lg },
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
  otherCard: { width: 170, borderRadius: Radius.lg, padding: Spacing.base, overflow: 'hidden', ...Shadow.md },
  otherGlow: { position: 'absolute', right: -30, top: -30, width: 100, height: 100, borderRadius: 50, backgroundColor: 'rgba(255,255,255,0.14)' },
  otherKind: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.8)', letterSpacing: 0.8 },
  otherName: { fontSize: Typography.sm, fontWeight: '700', color: Colors.white, marginTop: 4 },
  otherSum: { fontSize: Typography.lg, fontWeight: '800', color: Colors.white, marginTop: Spacing.sm },
  otherMeta: { fontSize: Typography.xs, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  enrolBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginHorizontal: Spacing.lg, marginTop: Spacing.base, padding: Spacing.base, borderRadius: Radius.lg, backgroundColor: Colors.rose, ...Shadow.md },
  enrolTitle: { color: Colors.white, fontSize: Typography.base, fontWeight: '800' },
  enrolSub: { color: 'rgba(255,255,255,0.9)', fontSize: Typography.xs, marginTop: 2 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.lg, marginTop: Spacing.xl, marginBottom: Spacing.md },
  sectionTitle: { fontSize: Typography.sm, fontWeight: '800', color: Colors.textPrimary, letterSpacing: 1.2 },
  sectionMeta: { fontSize: Typography.xs, color: Colors.rose, fontWeight: '700', backgroundColor: Colors.softRose, paddingHorizontal: Spacing.md, paddingVertical: 5, borderRadius: Radius.full, overflow: 'hidden' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: Spacing.lg, gap: Spacing.md },
  tile: { width: '47.5%', borderRadius: Radius.lg, padding: Spacing.base, overflow: 'hidden', ...Shadow.sm },
  tileArt: { position: 'absolute', right: -4, top: 6 },
  tileTitle: { fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary, marginBottom: 2 },
  tileSub: { fontSize: Typography.xs, color: Colors.textSecondary, lineHeight: 16 },
  familyCard: { marginHorizontal: Spacing.lg, marginTop: Spacing.base, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  familyHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md },
  familyNote: { fontSize: Typography.xs, color: Colors.textSecondary, lineHeight: 17, marginTop: Spacing.sm },
  familyTitle: { flex: 1, fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary },
  link: { color: Colors.accent, fontWeight: '700', fontSize: Typography.sm },
  chips: { gap: Spacing.sm },
  chip: { borderRadius: Radius.md, paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, minWidth: 112, maxWidth: 220, alignItems: 'flex-start' },
  chipAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.navy, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.sm },
  chipAvatarText: { color: Colors.gold, fontSize: 11, fontWeight: '800' },
  chipName: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  chipMeta: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  moreCard: { marginHorizontal: Spacing.lg, backgroundColor: Colors.white, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm, overflow: 'hidden' },
  moreRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.base },
  moreRowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.divider },
  moreTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  moreSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  footer: { alignItems: 'center', marginTop: Spacing.xl, paddingHorizontal: Spacing.lg },
  footerText: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center', marginBottom: 2 },
  footerStrong: { color: Colors.textSecondary, fontWeight: '700' },
});
