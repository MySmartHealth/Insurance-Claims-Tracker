import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { openDocument } from '../../utils/links';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuthStore, primaryPolicy } from '../../store/useAuthStore';
import { relationLabel, getPolicyTerms, downloadPolicyDocument, POLICY_DOCUMENTS, PolicyTerms, getPortfolio, modularOptionNumeral, PortfolioPolicy } from '../../services/member';
import { shareFile, viewFile } from '../../utils/files';
import { policyDisplayName, kindOfDashboardPolicy, insurerName, coverTypeText } from '../../utils/policies';
import { KIND_SUMMARY, isPlaceholderTerm, cleanTermsText, tidyTerm } from '../../data/policySummaries';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import ScreenHero from '../../components/ScreenHero';
import { formatINR, formatDateShort, titleCase, policyStatusLabel } from '../../utils/format';
import { MODULAR_OPTIONS, MODULAR_BENEFITS } from '../../data/modularOptions';

export default function PolicyScreen() {
  const navigation = useNavigation<any>();
  const dashboard = useAuthStore((s) => s.dashboard);
  const policies = dashboard?.policies ?? [];
  const main = primaryPolicy(dashboard);
  const route = useRoute<any>();
  const [selected, setSelected] = useState<string | undefined>(route.params?.policyNumber ?? main?.policy.policyNumber);
  // A policy card on Home opens its own tab here (client UAT row 77).
  useEffect(() => {
    if (route.params?.policyNumber) setSelected(route.params.policyNumber);
  }, [route.params?.policyNumber, route.params?.at]);
  const p = policies.find((x) => x.policy.policyNumber === selected) ?? main;
  const [terms, setTerms] = useState<PolicyTerms | null>(null);
  const [termsOpen, setTermsOpen] = useState(false);
  const [busyDoc, setBusyDoc] = useState<string | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioPolicy[]>([]);

  useEffect(() => {
    getPortfolio().then((d) => setPortfolio(d.policies ?? [])).catch(() => setPortfolio([]));
  }, []);
  const mine = portfolio.find((x) => x.policy?.policyNumber === p?.policy.policyNumber);
  const myOption = mine?.modularOption ?? null;
  const myNumeral = modularOptionNumeral(myOption?.id);

  useEffect(() => {
    setTerms(null);
    setTermsOpen(false);
    if (p?.policy.policyNumber) getPolicyTerms(p.policy.policyNumber).then(setTerms).catch(() => setTerms(null));
  }, [p?.policy.policyNumber]);

  // Tap opens the document in the phone's viewer; the share icon sends it on.
  const openDoc = async (key: string, label: string, share = false) => {
    if (!p) return;
    setBusyDoc(key);
    try {
      const file = await downloadPolicyDocument(p.policy.policyNumber, key);
      await (share ? shareFile : viewFile)(file, `${label}-${p.policy.policyNumber}`);
    } catch (e: any) {
      Alert.alert(label, e?.response?.status === 404 ? 'This document has not been uploaded for your policy yet.' : e?.message || 'Unable to open this document.');
    } finally {
      setBusyDoc(null);
    }
  };

  if (!p) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
        <View style={{ padding: Spacing.lg }}>
          <Text style={styles.title}>Policy Coverage</Text>
          <Text style={styles.subtitle}>Policy details are not available yet.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const utilisedPct = p.coverage.sumInsured ? Math.min(1, p.coverage.utilised / p.coverage.sumInsured) : 0;
  const kind = kindOfDashboardPolicy(p);
  const squash = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
  const productAdds = !!p.policy.productName && !squash(policyDisplayName(p.policy)).includes(squash(p.policy.productName));
  // The server lists policy_copy again as "Policy Terms & Conditions": show each document once.
  const docKeys = new Set<string>(POLICY_DOCUMENTS.map((d) => d.key));
  const serverName = (key: string) => (p.documents ?? []).find((d) => d.key === key || d.id === key)?.name as string | undefined;
  const docs = (p.documents ?? []).filter((d) => !docKeys.has(String(d.key ?? d.id ?? '')));
  const uploadedDocs = POLICY_DOCUMENTS.filter((d) => !!serverName(d.key) || (p.documents ?? []).some((x) => x.key === d.key || x.id === d.key));
  // Per-type summary where the server only has hospitalisation text (OPD, top-up, Modular).
  const ownSummary = KIND_SUMMARY[kind];
  const highlights = ownSummary ?? (terms?.highlights ?? []).filter((h) => !isPlaceholderTerm(h)).map(tidyTerm);
  const sections = ownSummary ? [] : (terms?.sections ?? []).map((s) => ({ ...s, content: cleanTermsText(s.content) })).filter((s) => s.content);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ScreenHero title="Policy Coverage" subtitle={`Your corporate benefits at ${titleCase(p.policy.corporate)}`} spot="policy" tone="indigo" compact style={{ marginHorizontal: 0, marginTop: 0 }} />

        {policies.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={styles.tabsWrap}>
            {policies.map((x) => {
              const active = x.policy.policyNumber === p.policy.policyNumber;
              return (
                <TouchableOpacity key={x.policy.policyNumber} style={[styles.tab, active && styles.tabActive]} onPress={() => setSelected(x.policy.policyNumber)}>
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>{policyDisplayName(x.policy)}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.hero}>
          <HeroRow label="Cover" value={policyDisplayName(p.policy)} />
          {/* Not when it only repeats the cover name ("OPD" / "OPD"). */}
          {productAdds ? <HeroRow label="Product" value={p.policy.productName} /> : null}
          <HeroRow label="Policy No." value={p.policy.policyNumber} mono />
          {coverTypeText(p.policy.policyType) ? <HeroRow label="Cover Type" value={coverTypeText(p.policy.policyType)} /> : null}
          <HeroRow label="Insurer" value={insurerName(p.policy.payer)} />
          <HeroRow label="Policy Period" value={`${formatDateShort(p.policy.effectiveFrom)} – ${formatDateShort(p.policy.effectiveTo)}`} />
          <HeroRow label="Status" value={policyStatusLabel(p.policy.status)} />
          {p.policy.enrollmentId?.enrollment_id ? <HeroRow label="Enrolment ID" value={p.policy.enrollmentId.enrollment_id} mono /> : null}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={[styles.sectionIcon, { backgroundColor: Colors.sapphire }]}><Icon name="pulse" size={20} color={Colors.white} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Coverage Utilisation</Text>
              <Text style={styles.sectionSummary}>Sum insured {formatINR(p.coverage.sumInsured)} · Balance {formatINR(p.coverage.balanceSumInsured)}</Text>
            </View>
          </View>
          <View style={styles.sectionBody}>
            <View style={styles.track}><View style={[styles.trackFill, { width: `${Math.round(utilisedPct * 100)}%` }]} /></View>
            <View style={styles.statsRow}>
              <Stat label="UTILISED" value={formatINR(p.coverage.utilised)} />
              <Stat label="CLAIMS" value={String(p.claimsSummary?.total ?? 0)} />
              <Stat label="SETTLED" value={formatINR(p.claimsSummary?.totalPaidAmount ?? 0)} />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={[styles.sectionIcon, { backgroundColor: Colors.rose }]}><Icon name="users" size={20} color={Colors.white} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Insured Members</Text>
              <Text style={styles.sectionSummary}>{p.beneficiaries.length} covered · {/non-floater/i.test(p.policy.policyType) ? 'individual sum insured' : 'family floater'}</Text>
            </View>
          </View>
          <View style={styles.sectionBody}>
            {p.beneficiaries.map((b) => (
              <View key={b.id} style={styles.memberRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.memberName}>{titleCase(b.InsuredName)}</Text>
                  <Text style={styles.memberMeta}>{relationLabel(b.RELATIONTXT)}{b.Age ? ` • ${b.Age}y` : ''}{b.UHID ? ` • UHID ${b.UHID}` : ''}</Text>
                </View>
                <Text style={styles.memberSum}>{formatINR(b.BalanceSumInsured || b.Suminsured)}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <View style={[styles.sectionIcon, { backgroundColor: Colors.teal }]}><Icon name="file" size={20} color={Colors.white} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>Policy Terms & Documents</Text>
              <Text style={styles.sectionSummary}>{highlights.length ? 'What this policy covers, and its documents' : 'Policy copy, claim form and benefit note'}</Text>
            </View>
          </View>
          <View style={styles.sectionBody}>
            {highlights.length > 0 && (
              <>
                {highlights.slice(0, termsOpen || ownSummary ? undefined : 3).map((h) => (
                  <View key={h} style={styles.bullet}>
                    <View style={styles.bulletDot} />
                    <Text style={styles.bulletText}>{h}</Text>
                  </View>
                ))}
                {termsOpen && sections.map((sec) => (
                  <View key={sec.title} style={{ marginTop: Spacing.sm }}>
                    <Text style={styles.termsTitle}>{sec.title}</Text>
                    <Text style={styles.termsText}>{sec.content}</Text>
                  </View>
                ))}
                {(sections.length > 0 || (!ownSummary && highlights.length > 3)) && (
                  <TouchableOpacity onPress={() => setTermsOpen((v) => !v)} style={{ marginVertical: Spacing.sm }}>
                    <Text style={styles.docName}>{termsOpen ? 'Show less' : 'Read full terms'}</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
            {/* Only documents uploaded for this policy (client UAT row 46): the rest would say "not uploaded". */}
            {uploadedDocs.length === 0 && docs.length === 0 && (
              <Text style={styles.noDocs}>No documents have been uploaded for this policy yet. Your HR or broker adds them here.</Text>
            )}
            {uploadedDocs.map((d) => {
              const label = d.key === 'policy_copy' && serverName(d.key) ? `${d.label} (${serverName(d.key)})` : d.label;
              return (
                <View key={d.key} style={styles.docRow}>
                  <TouchableOpacity style={styles.docOpen} onPress={() => openDoc(d.key, d.label)} disabled={!!busyDoc} accessibilityRole="button" accessibilityLabel={`Open ${label}`}>
                    {busyDoc === d.key ? <ActivityIndicator size="small" color={Colors.accent} /> : <Icon name="file" size={18} color={Colors.accent} />}
                    <Text style={styles.docName}>{label}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => openDoc(d.key, d.label, true)} disabled={!!busyDoc} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Share ${label}`}>
                    <Icon name="download" size={18} color={Colors.textTertiary} />
                  </TouchableOpacity>
                </View>
              );
            })}
            {docs.map((d, i) => {
              const url = String(d.url || d.file || '');
              if (!url) return null;
              return (
                <TouchableOpacity key={String(d.id ?? i)} style={styles.docRow} onPress={() => openDocument(url)}>
                  <Icon name="download" size={18} color={Colors.accent} />
                  <Text style={styles.docName}>{String(d.title || d.name || `Document ${i + 1}`)}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {kind === 'modular' && (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <View style={[styles.sectionIcon, { backgroundColor: Colors.gold }]}><Icon name="card" size={20} color={Colors.white} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Modular benefit options</Text>
                <Text style={styles.sectionSummary}>{myOption ? 'Your option and its cover, then every option for comparison' : 'Sum insured per benefit under Options I–IX · your HR confirms your option'}</Text>
              </View>
            </View>
            {!!myOption && (
              <View style={styles.sectionBody}>
                <Text style={styles.myOptionLabel}>YOUR OPTION</Text>
                <Text style={styles.myOptionName}>{[myNumeral && `Option ${myNumeral}`, myOption.name].filter(Boolean).join(' · ')}</Text>
                {(mine?.modules ?? []).map((m) => (
                  <View key={m.id} style={styles.moduleRow}>
                    <Text style={styles.moduleName}>{m.name}</Text>
                    <View style={styles.moduleFigures}>
                      <Text style={styles.moduleFigure}>Cover <Text style={styles.moduleValue}>{formatINR(m.sumInsured)}</Text></Text>
                      <Text style={styles.moduleFigure}>Used <Text style={styles.moduleValue}>{formatINR(m.used)}</Text></Text>
                      <Text style={styles.moduleFigure}>Left <Text style={[styles.moduleValue, { color: Colors.success }]}>{formatINR(m.remaining)}</Text></Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sectionBody}>
              <View>
                <View style={styles.tableRow}>
                  <Text style={[styles.tableHead, styles.tableFirst]}>Benefit</Text>
                  {MODULAR_OPTIONS.map((o) => (
                    <Text key={o} style={[styles.tableHead, styles.tableCell, o === myNumeral && styles.tableMine]}>{o === myNumeral ? 'Yours · ' : ''}Option {o}</Text>
                  ))}
                </View>
                {MODULAR_BENEFITS.map((b, i) => (
                  <View key={b.benefit} style={[styles.tableRow, i % 2 === 0 && styles.tableRowAlt]}>
                    <View style={styles.tableFirst}>
                      <Text style={styles.tableBenefit}>{b.benefit}</Text>
                      {!!b.note && <Text style={styles.tableNote}>{b.note}</Text>}
                    </View>
                    {/* Benefits not in an option show as 0, not "Nil" (client UAT). */}
                    {b.values.map((v, j) => (
                      <Text key={j} style={[styles.tableCell, styles.tableValue, MODULAR_OPTIONS[j] === myNumeral && styles.tableMine, v === 'Nil' && { color: Colors.textTertiary }, v === '—' && { color: Colors.border }]}>{v === 'Nil' ? '0' : v}</Text>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        <TouchableOpacity style={styles.escalation} onPress={() => navigation.navigate('Escalation')} activeOpacity={0.8}>
          <View style={styles.sectionIcon}><Icon name="shield" size={20} color={Colors.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sectionTitle}>Need help with this policy?</Text>
            <Text style={styles.sectionSummary}>See who to contact at your broker</Text>
          </View>
          <Icon name="chevron-right" size={20} color={Colors.textTertiary} />
        </TouchableOpacity>

        <Text style={styles.disclaimer}>Benefits, sub-limits and exclusions are governed by the policy wording issued by {insurerName(p.policy.payer) || 'the insurer'}.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function HeroRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <View style={styles.heroRow}>
      <Text style={styles.heroLabel}>{label}</Text>
      <Text style={[styles.heroValue, mono && { fontFamily: 'monospace' }]}>{value}</Text>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: 110 },
  title: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2, marginBottom: Spacing.base },
  // The chip row runs edge to edge (like E-Cards) so it is clear it scrolls.
  tabsWrap: { flexGrow: 0, marginHorizontal: -Spacing.lg },
  tabs: { gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.base },
  tab: { paddingHorizontal: Spacing.base, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  tabActive: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  tabText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  tabTextActive: { color: Colors.white },
  hero: { backgroundColor: Colors.navyDark, borderRadius: Radius.xl, padding: Spacing.lg, marginBottom: Spacing.base, ...Shadow.md },
  heroRow: { flexDirection: 'row', gap: Spacing.base, marginBottom: Spacing.md },
  heroLabel: { width: 110, color: Colors.gold, fontSize: Typography.sm, fontWeight: '600', lineHeight: 20 },
  heroValue: { flex: 1, color: Colors.white, fontSize: Typography.sm, fontWeight: '700', lineHeight: 20 },
  section: { backgroundColor: Colors.white, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.divider, marginBottom: Spacing.md, ...Shadow.sm, overflow: 'hidden' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.base },
  sectionIcon: { width: 40, height: 40, borderRadius: Radius.md, backgroundColor: Colors.accentLight, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  sectionSummary: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2 },
  sectionBody: { borderTopWidth: 1, borderTopColor: Colors.divider, padding: Spacing.base, backgroundColor: Colors.background },
  track: { height: 8, backgroundColor: Colors.divider, borderRadius: 4, overflow: 'hidden', marginBottom: Spacing.base },
  trackFill: { height: 8, backgroundColor: Colors.rose, borderRadius: 4 },
  statsRow: { flexDirection: 'row', gap: Spacing.md },
  statLabel: { fontSize: 10.5, fontWeight: '700', color: Colors.textTertiary, letterSpacing: 0.8 },
  statValue: { fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary, marginTop: 2 },
  memberRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  memberName: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  memberMeta: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  memberSum: { fontSize: Typography.sm, fontWeight: '800', color: Colors.textPrimary },
  bullet: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start', marginBottom: 6 },
  bulletDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.rose, marginTop: 7 },
  bulletText: { flex: 1, fontSize: Typography.sm, color: Colors.textPrimary, lineHeight: 20 },
  termsTitle: { fontSize: Typography.sm, fontWeight: '800', color: Colors.textPrimary, marginBottom: 2 },
  termsText: { fontSize: Typography.xs, color: Colors.textSecondary, lineHeight: 18 },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm },
  noDocs: { fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 20, paddingVertical: Spacing.sm },
  docOpen: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  docName: { fontSize: Typography.sm, fontWeight: '600', color: Colors.accent },
  escalation: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  tableRow: { flexDirection: 'row', alignItems: 'stretch', borderBottomWidth: 1, borderBottomColor: Colors.divider },
  tableRowAlt: { backgroundColor: Colors.white },
  tableMine: { backgroundColor: Colors.lavender, color: Colors.primary },
  myOptionLabel: { fontSize: 10.5, fontWeight: '800', color: Colors.textTertiary, letterSpacing: 0.6 },
  myOptionName: { fontSize: Typography.lg, fontWeight: '800', color: Colors.textPrimary, marginTop: 2, marginBottom: Spacing.sm },
  moduleRow: { backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, marginTop: Spacing.xs, borderWidth: 1, borderColor: Colors.divider },
  moduleName: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary },
  moduleFigures: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.base, marginTop: 4 },
  moduleFigure: { fontSize: Typography.xs, color: Colors.textSecondary },
  moduleValue: { fontWeight: '800', color: Colors.textPrimary },
  tableFirst: { width: 150, paddingVertical: Spacing.sm, paddingRight: Spacing.sm },
  tableCell: { width: 118, paddingVertical: Spacing.sm, paddingHorizontal: Spacing.xs },
  tableHead: { fontSize: 10.5, fontWeight: '800', color: Colors.textTertiary, letterSpacing: 0.6, textTransform: 'uppercase' },
  tableBenefit: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary },
  tableNote: { fontSize: 10.5, color: Colors.textTertiary, marginTop: 2, lineHeight: 14 },
  tableValue: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textPrimary, lineHeight: 16 },
  disclaimer: { fontSize: Typography.xs, color: Colors.textTertiary, lineHeight: 17, marginTop: Spacing.base, textAlign: 'center' },
});
