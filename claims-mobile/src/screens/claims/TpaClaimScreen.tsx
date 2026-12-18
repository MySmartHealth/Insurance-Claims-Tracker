import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import KeyboardAware from '../../components/KeyboardAware';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { getTpaClaim, getTpaStatus, submitPrepost, replyTpaQuery, stepLabel, TpaClaim } from '../../services/tpaClaims';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Icon from '../../components/Icon';
import { statusStyle } from '../../components/ClaimCard';
import { formatINR, formatDateShort, titleCase, claimStatusText } from '../../utils/format';

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;

// Steps 2–4 of a TPA claim: pre/post with bank details, documents, tracking and
// query reply. The record survives app restarts (record_id + CCN on the server).
export default function TpaClaimScreen() {
  const navigation = useNavigation<any>();
  const { recordId } = useRoute<any>().params as { recordId: number };
  const [claim, setClaim] = useState<TpaClaim | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<any>(null);
  const [checking, setChecking] = useState(false);
  const [bankOpen, setBankOpen] = useState(false);
  const [bank, setBank] = useState({ account_holder: '', account_no: '', ifsc_code: '', bank_name: '', bank_branch: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    getTpaClaim(recordId)
      .then((c) => {
        setClaim(c);
        setBank((b) => ({ ...b, account_holder: b.account_holder || titleCase(c.patient_name || '') }));
      })
      .catch((e) => setError(apiErrorMessage(e, 'Unable to load this claim.')));
  }, [recordId]);

  useFocusEffect(useCallback(() => load(), [load]));

  const step = Number(claim?.current_step) || 1;
  const reimbursement = /reimb/i.test(String(claim?.claim_type || ''));

  const checkStatus = async () => {
    if (!claim) return;
    setChecking(true);
    try {
      setStatus(await getTpaStatus({ provider_code: claim.provider_code, claim_number: claim.tpa_claim_number, policy_number: claim.policy_number }));
    } catch (e) {
      Alert.alert('Status unavailable', apiErrorMessage(e));
    } finally {
      setChecking(false);
    }
  };

  const saveBank = async () => {
    if (!claim) return;
    const ifsc = bank.ifsc_code.trim().toUpperCase();
    if (!bank.account_holder.trim() || !/^\d{6,18}$/.test(bank.account_no.trim())) return Alert.alert('Bank details', 'Enter the account holder and a valid account number.');
    if (!IFSC_RE.test(ifsc)) return Alert.alert('IFSC', 'Enter a valid 11-character IFSC, e.g. HDFC0001234.');
    if (!bank.bank_name.trim()) return Alert.alert('Bank details', 'Enter the bank name.');
    setSaving(true);
    try {
      const res = await submitPrepost({
        record_id: claim.id,
        parent_claim_number: claim.tpa_claim_number,
        provider_code: claim.provider_code,
        policy_number: claim.policy_number,
        member_id: claim.member_id,
        hospital_name: claim.hospital_name,
        patient_name: claim.patient_name,
        date_of_admission: claim.date_of_admission,
        claim_type: reimbursement ? 'reimbursement' : 'cashless',
        claim_amount: String(claim.claim_amount),
        account_no: bank.account_no.trim(),
        ifsc_code: ifsc,
        bank_name: bank.bank_name.trim(),
        bank_branch: bank.bank_branch.trim(),
        account_holder: bank.account_holder.trim(),
      });
      if (!res?.success) {
        Alert.alert('Not accepted by the TPA', 'The TPA did not accept the pre/post details. Check the bank details and try again.');
        return;
      }
      setBankOpen(false);
      Alert.alert('Saved', 'Bank details sent to the TPA. Next, upload your documents.');
      load();
    } catch (e) {
      Alert.alert('Could not save', apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const replyQuery = async () => {
    if (!claim) return;
    try {
      await replyTpaQuery({ claim_number: claim.tpa_claim_number, policy_number: claim.policy_number, member_id: claim.member_id, claim_amount: String(claim.claim_amount), claim_flag: 'Y', document_upload_flag: 'Y' });
      Alert.alert('Query reply sent', 'Upload any documents the TPA asked for using "Upload documents".');
    } catch (e) {
      Alert.alert('Could not send reply', apiErrorMessage(e));
    }
  };

  if (!claim) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
        <Header onBack={() => navigation.goBack()} title="Claim" />
        {error ? <Text style={styles.error}>{error}</Text> : <ActivityIndicator color={Colors.primary} style={{ marginTop: Spacing.xl }} />}
      </SafeAreaView>
    );
  }

  const s = statusStyle(claim.status || stepLabel(step));
  const statusText = status ? String(status?.data?.ClaimStatus || status?.data?.Status || status?.status || status?.ClaimStatus || '') : '';
  const isQuery = /query/i.test(String(claim.status) + statusText);

  const steps = [
    { title: 'Intimated with TPA', sub: `CCN ${claim.tpa_claim_number}`, done: true },
    ...(reimbursement ? [{ title: 'Bank & pre/post details', sub: step >= 2 ? 'Submitted' : 'Needed for reimbursement', done: step >= 2 }] : []),
    { title: 'Documents uploaded', sub: step >= 3 ? 'Submitted' : 'Bills, reports, prescriptions', done: step >= 3 },
    { title: 'Assessment & settlement', sub: claimStatusText(statusText || claim.status) || 'Pending', done: /settled|paid|approved/i.test(String(claim.status)) },
  ];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <Header onBack={() => navigation.goBack()} title={claim.tpa_claim_number} />
      <KeyboardAware>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <View style={[styles.pill, { backgroundColor: s.bg }]}><Text style={[styles.pillText, { color: s.color }]}>{claimStatusText(claim.status) || stepLabel(step)}</Text></View>
          <Text style={styles.title}>{titleCase(claim.patient_name)}</Text>
          <Text style={styles.subtitle}>{titleCase(claim.hospital_name)} · {formatDateShort(claim.date_of_admission)}</Text>
          <Text style={styles.amount}>{formatINR(claim.claim_amount)}</Text>
          <Text style={styles.amountLabel}>{reimbursement ? 'Reimbursement' : 'Cashless'} · {claim.policy_number}</Text>
        </View>

        <View style={styles.card}>
          {steps.map((st, i) => (
            <View key={st.title} style={styles.stepRow}>
              <View style={[styles.dot, st.done && styles.dotDone]}>{st.done && <Text style={styles.dotTick}>✓</Text>}</View>
              <View style={{ flex: 1 }}>
                <Text style={styles.stepTitle}>{st.title}</Text>
                <Text style={styles.stepSub}>{st.sub}</Text>
              </View>
              {i < steps.length - 1 && <View style={styles.connector} />}
            </View>
          ))}
        </View>

        {reimbursement && step < 2 && !bankOpen && <Button label="Add bank details" onPress={() => setBankOpen(true)} style={styles.action} />}
        {bankOpen && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Bank account for the payout</Text>
            <Input label="Account holder" value={bank.account_holder} onChangeText={(v) => setBank({ ...bank, account_holder: v })} />
            <Input label="Account number" value={bank.account_no} onChangeText={(v) => setBank({ ...bank, account_no: v })} keyboardType="number-pad" />
            <Input label="IFSC" value={bank.ifsc_code} onChangeText={(v) => setBank({ ...bank, ifsc_code: v.toUpperCase() })} autoCapitalize="characters" maxLength={11} />
            <Input label="Bank name" value={bank.bank_name} onChangeText={(v) => setBank({ ...bank, bank_name: v })} />
            <Input label="Branch" value={bank.bank_branch} onChangeText={(v) => setBank({ ...bank, bank_branch: v })} />
            <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
              <Button label="Cancel" variant="outline" onPress={() => setBankOpen(false)} style={{ flex: 1 }} />
              <Button label="Submit to TPA" onPress={saveBank} loading={saving} style={{ flex: 1.4 }} />
            </View>
          </View>
        )}

        <TouchableOpacity style={styles.rowCard} onPress={() => navigation.navigate('ClaimDocuments', { claim })} activeOpacity={0.85}>
          <View style={[styles.rowIcon, { backgroundColor: Colors.rose }]}><Icon name="download" size={20} color={Colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Upload documents</Text>
            <Text style={styles.rowSub}>Claim form, discharge summary, bills, reports, cheque</Text>
          </View>
          <Icon name="chevron-right" size={20} color={Colors.textTertiary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.rowCard} onPress={checkStatus} activeOpacity={0.85} disabled={checking}>
          <View style={[styles.rowIcon, { backgroundColor: Colors.sapphire }]}><Icon name="pulse" size={20} color={Colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Check live status with TPA</Text>
            <Text style={styles.rowSub}>{statusText ? `TPA says: ${statusText}` : 'Fetch the latest status from the insurer'}</Text>
          </View>
          {checking ? <ActivityIndicator color={Colors.primary} /> : <Icon name="chevron-right" size={20} color={Colors.textTertiary} />}
        </TouchableOpacity>

        {isQuery && <Button label="Reply to TPA query" variant="secondary" onPress={replyQuery} style={styles.action} />}
        <Text style={styles.note}>Keep the claim number (CCN) for any call with the TPA or your broker.</Text>
      </ScrollView>
      </KeyboardAware>
    </SafeAreaView>
  );
}

function Header({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={12}><Icon name="arrow-left" size={24} /></TouchableOpacity>
      <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
      <View style={{ width: 24 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.base, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  headerTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace' },
  scroll: { padding: Spacing.lg, paddingBottom: 60 },
  error: { color: Colors.error, padding: Spacing.lg },
  hero: { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.lg, alignItems: 'center', borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm, marginBottom: Spacing.base },
  pill: { paddingHorizontal: Spacing.md, paddingVertical: 5, borderRadius: Radius.full, marginBottom: Spacing.md },
  pillText: { fontSize: Typography.xs, fontWeight: '700' },
  title: { fontSize: Typography.lg, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 4, textAlign: 'center' },
  amount: { fontSize: Typography.xxxl, fontWeight: '800', color: Colors.textPrimary, marginTop: Spacing.md },
  amountLabel: { fontSize: Typography.xs, color: Colors.textTertiary },
  card: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider, marginBottom: Spacing.base, ...Shadow.sm },
  cardTitle: { fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.md },
  stepRow: { flexDirection: 'row', gap: Spacing.md, paddingVertical: Spacing.sm },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white },
  dotDone: { backgroundColor: Colors.success, borderColor: Colors.success },
  dotTick: { color: Colors.white, fontSize: 12, fontWeight: '800' },
  connector: { position: 'absolute', left: 11, top: 36, width: 2, height: 22, backgroundColor: Colors.divider },
  stepTitle: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary },
  stepSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 1 },
  action: { marginBottom: Spacing.base },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider, marginBottom: Spacing.md, ...Shadow.sm },
  rowIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  rowSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  note: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing.sm },
});
