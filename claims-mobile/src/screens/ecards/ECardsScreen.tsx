import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Share, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { useAuthStore, primaryPolicy } from '../../store/useAuthStore';
import { downloadEcard, relationLabel, policyNameWithKind } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import Button from '../../components/Button';
import ScreenHero from '../../components/ScreenHero';
import { CardPattern } from '../../components/Spots';
import { formatDateShort, titleCase, isPolicyEnded } from '../../utils/format';
import { shareFile } from '../../utils/files';

export default function ECardsScreen() {
  const dashboard = useAuthStore((s) => s.dashboard);
  const policies = dashboard?.policies ?? [];
  const main = primaryPolicy(dashboard);
  const [policyNo, setPolicyNo] = useState<string | undefined>(main?.policy.policyNumber);
  const policy = policies.find((p) => p.policy.policyNumber === policyNo) ?? main;
  const members = policy?.beneficiaries ?? [];
  const [memberId, setMemberId] = useState<number | undefined>();
  const member = members.find((m) => m.id === memberId) ?? members[0];
  const [downloading, setDownloading] = useState(false);

  const ended = !!policy && !!member && isPolicyEnded(member.ValidTo || policy.policy.effectiveTo);

  const qrValue = useMemo(
    () => (member && policy ? JSON.stringify({ card: member.CardNo, uhid: member.UHID, policy: policy.policy.policyNumber, name: member.InsuredName }) : ''),
    [member, policy]
  );

  if (!policy || !member) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>E-Cards</Text>
          <Text style={styles.subtitle}>E-card not available for this member yet.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const shareText = () =>
    Share.share({
      title: 'Health E-Card',
      message:
        `${titleCase(member.InsuredName)} (${relationLabel(member.RELATIONTXT)})\n` +
        `UHID: ${member.UHID}\nCard No: ${member.CardNo}\n` +
        `Policy: ${policy.policy.policyNumber} (${policy.policy.productName})\n` +
        `Insurer: ${member.InsuranceCo || policy.policy.payer}\n` +
        `Valid: ${formatDateShort(member.ValidFrom)} – ${formatDateShort(member.ValidTo)}`,
    });

  const downloadPdf = async () => {
    setDownloading(true);
    try {
      const m = member as any;
      const file = await downloadEcard(policy.policy.policyNumber, m.MemberID || member.UHID || member.CardNo, member.CardNo || policy.policy.policyNumber);
      await shareFile(file, `ecard-${member.UHID || member.id}`);
    } catch (error: any) {
      Alert.alert(
        'E-card PDF unavailable',
        (error?.response ? apiErrorMessage(error) : error?.message || 'Could not download the e-card.') + '\n\nYou can share the card details as text instead.',
        [{ text: 'Share details', onPress: shareText }, { text: 'OK' }]
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScreenHero title="E-Cards" subtitle="Digital TPA health IDs for every covered member" spot="card" tone="violet" compact />

      {policies.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={styles.tabsWrap}>
          {policies.map((p) => {
            const active = p.policy.policyNumber === policy.policy.policyNumber;
            return (
              <TouchableOpacity key={p.policy.policyNumber} style={[styles.tabSmall, active && styles.tabSmallActive]} onPress={() => { setPolicyNo(p.policy.policyNumber); setMemberId(undefined); }}>
                <Text style={[styles.tabSmallText, active && styles.tabSmallTextActive]}>{p.policy.productName}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} style={styles.tabsWrap}>
        {members.map((m) => {
          const active = m.id === member.id;
          return (
            <TouchableOpacity key={m.id} style={[styles.tab, active && styles.tabActive]} onPress={() => setMemberId(m.id)}>
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{relationLabel(m.RELATIONTXT)} ({titleCase(m.InsuredName).split(' ')[0]})</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {ended && (
          <View style={styles.expired} accessibilityRole="alert">
            <Icon name="shield" size={16} color={Colors.rose} />
            <Text style={styles.expiredText}>This cover has ended. Hospitals won't accept this card for cashless treatment; ask HR for your current policy.</Text>
          </View>
        )}
        <View style={[styles.card, ended && styles.cardEnded]}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none"><CardPattern /></View>
          <View style={styles.cardTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.insurer}>{(member.InsuranceCo || policy.policy.payer).toUpperCase()}</Text>
              <Text style={styles.tpa}>{policyNameWithKind(policy.policy.productName, policy.policy.policyType)}</Text>
            </View>
            <View style={styles.qr}>
              <QRCode value={qrValue || ' '} size={58} backgroundColor="#FFFFFF" color={Colors.navyDark} />
            </View>
          </View>
          <View style={styles.cardDivider} />
          <Field label="BENEFICIARY NAME" value={titleCase(member.InsuredName)} big />
          <View style={styles.row}>
            <Field label="UHID / TPA HEALTH ID" value={member.UHID || '—'} mono mint />
            <Field label="RELATION / AGE" value={`${relationLabel(member.RELATIONTXT)}${member.Age ? ` • ${member.Age} Yrs` : ''}${member.Gender ? ` (${member.Gender[0]})` : ''}`} />
          </View>
          <View style={styles.cardDivider} />
          <View style={styles.row}>
            <Field label="CORPORATE" value={titleCase(policy.policy.corporate)} />
            <Field label="EMPLOYEE ID" value={member.EmpId || dashboard?.member.empId || '—'} mono />
          </View>
          <View style={styles.cardDivider} />
          <View style={styles.row}>
            <Field label="CARD / POLICY NO." value={member.CardNo || policy.policy.policyNumber} mono small />
            <Field label={ended ? "EXPIRED ON" : "VALID TILL"} value={formatDateShort(member.ValidTo || policy.policy.effectiveTo)} />
          </View>
        </View>

        <Button label="Download E-Card (PDF)" onPress={downloadPdf} loading={downloading} style={{ marginTop: Spacing.lg }} />
        <Button label="Share card details" onPress={shareText} variant="outline" style={{ marginTop: Spacing.sm }} />
        <View style={styles.note}>
          <Icon name="hospital" size={16} color={Colors.textTertiary} />
          <Text style={styles.noteText}>Show this card (or the QR) with a photo ID at the hospital's insurance desk for cashless admission.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, value, big, mono, mint, small }: { label: string; value: string; big?: boolean; mono?: boolean; mint?: boolean; small?: boolean }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={[styles.fieldValue, big && styles.fieldValueBig, mono && styles.mono, mint && { color: Colors.mint }, small && { fontSize: Typography.sm }]} numberOfLines={mono ? 1 : 2} adjustsFontSizeToFit={mono} minimumFontScale={0.7}>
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
  tabs: { paddingHorizontal: Spacing.lg, gap: Spacing.sm, paddingBottom: Spacing.md, alignItems: 'flex-start' },
  tab: { paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm, minHeight: 40, justifyContent: 'center', borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  tabActive: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  tabText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  tabTextActive: { color: Colors.white },
  // Same border on every chip, so selecting one doesn't shrink its text box.
  tabSmall: { paddingHorizontal: Spacing.md, paddingVertical: 6, minHeight: 34, justifyContent: 'center', borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: 'transparent' },
  tabSmallActive: { backgroundColor: Colors.goldLight, borderColor: Colors.gold },
  tabSmallText: { fontSize: Typography.xs, fontWeight: '700', color: Colors.textSecondary },
  tabSmallTextActive: { color: '#8A6D2A' },
  body: { paddingHorizontal: Spacing.lg, paddingBottom: 110 },
  expired: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start', backgroundColor: Colors.softRose, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.md },
  expiredText: { flex: 1, color: Colors.rose, fontSize: Typography.sm, fontWeight: '600', lineHeight: 19 },
  cardEnded: { opacity: 0.72 },
  card: { backgroundColor: Colors.navy, borderRadius: Radius.xl, padding: Spacing.lg, overflow: 'hidden', ...Shadow.lg },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  insurer: { color: Colors.gold, fontSize: Typography.xs, fontWeight: '700', letterSpacing: 1 },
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
