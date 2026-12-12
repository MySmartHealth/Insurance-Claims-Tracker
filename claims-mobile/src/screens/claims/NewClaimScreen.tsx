import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuthStore, primaryPolicy } from '../../store/useAuthStore';
import { searchHospitals, submitClaimIntimation, relationLabel, isOpdPolicy, policyKindLabel } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { ApiHospital, DashboardPolicy } from '../../types/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Icon from '../../components/Icon';
import { formatINR, formatDateShort, titleCase, todayISO } from '../../utils/format';

const STEPS = ['Policy', 'Details', 'Review'];
type Mode = 'Cashless' | 'Reimbursement';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function NewClaimScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dashboard = useAuthStore((s) => s.dashboard);
  const policies = useMemo(() => (dashboard?.policies ?? []).filter((p) => !/gpa|accident/i.test(p.policy.productName)), [dashboard]);
  const main = primaryPolicy(dashboard);

  const [step, setStep] = useState(0);
  const [policyNo, setPolicyNo] = useState<string | undefined>(route.params?.policyNumber ?? main?.policy.policyNumber);
  const policy: DashboardPolicy | undefined = policies.find((p) => p.policy.policyNumber === policyNo) ?? policies[0];
  const members = policy?.beneficiaries ?? [];
  const [memberId, setMemberId] = useState<number | undefined>();
  const member = members.find((m) => m.id === memberId) ?? members[0];

  const opd = policy ? isOpdPolicy(policy.policy.productName) : false;
  const [mode, setMode] = useState<Mode>('Cashless');
  const [hospital, setHospital] = useState('');
  const [hospitalId, setHospitalId] = useState('');
  const [suggestions, setSuggestions] = useState<ApiHospital[]>([]);
  const [illness, setIllness] = useState('');
  const [doa, setDoa] = useState(todayISO());
  const [dod, setDod] = useState('');
  const [amount, setAmount] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (opd) setMode('Reimbursement');
  }, [opd]);

  // Suggest network hospitals while typing (only when the text isn't a picked hospital)
  useEffect(() => {
    if (hospitalId || hospital.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      searchHospitals({ search: hospital.trim() })
        .then((d) => setSuggestions(d.results.slice(0, 5)))
        .catch(() => setSuggestions([]));
    }, 400);
    return () => clearTimeout(t);
  }, [hospital, hospitalId]);

  const detailsValid =
    hospital.trim().length > 2 &&
    illness.trim().length > 2 &&
    DATE_RE.test(doa) &&
    (!dod || (DATE_RE.test(dod) && dod >= doa)) &&
    (!amount || !isNaN(parseFloat(amount)));

  const canProceed = step === 0 ? !!policy && !!member : step === 1 ? detailsValid : true;

  const handleSubmit = async () => {
    if (!policy || !member) return;
    setSubmitting(true);
    try {
      const res = await submitClaimIntimation({
        DOA: doa,
        DOD: dod || null,
        HospitalName: hospital.trim(),
        HospitalId: hospitalId,
        ClaimAmount: amount ? parseFloat(amount) : null,
        Illness: illness.trim(),
        Remarks: [remarks.trim(), `Policy ${policy.policy.policyNumber} (${policy.policy.productName})`, `Member ${member.InsuredName} (${relationLabel(member.RELATIONTXT)}) UHID ${member.UHID}`]
          .filter(Boolean)
          .join(' | '),
        ClaimSubType: mode,
        PolicyNumber: policy.policy.policyNumber,
        CardNo: member.CardNo,
        InsuredName: member.InsuredName,
      });
      const ref = res?.id ? `INT-${res.id}` : 'received';
      Alert.alert(
        'Claim intimated',
        `Reference: ${ref}\n\nYour ${mode.toLowerCase()} intimation has been sent to the TPA. ${mode === 'Cashless' ? 'Show your e-card at the hospital insurance desk; the TPA will respond on pre-authorisation.' : 'Keep all original bills, prescriptions and reports for submission.'}`,
        [{ text: 'View Claims', onPress: () => navigation.navigate('Main', { screen: 'Claims' }) }]
      );
    } catch (error) {
      Alert.alert('Could not send intimation', apiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}><Text style={styles.closeBtnText}>✕</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Intimate Claim</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={styles.stepsRow}>
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, i < step && styles.stepCircleDone, i === step && styles.stepCircleActive]}>
                <Text style={[styles.stepNum, (i <= step) && styles.stepNumActive]}>{i < step ? '✓' : i + 1}</Text>
              </View>
              <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{s}</Text>
            </View>
            {i < STEPS.length - 1 && <View style={[styles.stepLine, i < step && styles.stepLineDone]} />}
          </React.Fragment>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {step === 0 && (
          <View>
            <Text style={styles.stepTitle}>Who is this claim for?</Text>
            <Text style={styles.stepSubtitle}>Choose the policy and the member who was treated.</Text>
            {!policies.length && <Text style={styles.warn}>No health policy to claim on. Contact your HR or broker.</Text>}

            <Text style={styles.fieldLabel}>POLICY</Text>
            {policies.map((p) => {
              const active = p.policy.policyNumber === policy?.policy.policyNumber;
              return (
                <TouchableOpacity key={p.policy.policyNumber} style={[styles.optionCard, active && styles.optionCardActive]} onPress={() => { setPolicyNo(p.policy.policyNumber); setMemberId(undefined); }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionTitle}>{p.policy.productName}</Text>
                    <Text style={styles.optionSub}>{policyKindLabel(p.policy.productName, p.policy.policyType)} · Balance {formatINR(p.coverage.balanceSumInsured)}</Text>
                  </View>
                  <View style={[styles.radio, active && styles.radioActive]}>{active && <View style={styles.radioDot} />}</View>
                </TouchableOpacity>
              );
            })}

            <Text style={[styles.fieldLabel, { marginTop: Spacing.base }]}>MEMBER</Text>
            <View style={styles.chipRow}>
              {members.map((m) => {
                const active = m.id === member?.id;
                return (
                  <TouchableOpacity key={m.id} style={[styles.chip, active && styles.chipActive]} onPress={() => setMemberId(m.id)}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{relationLabel(m.RELATIONTXT)} ({titleCase(m.InsuredName).split(' ')[0]})</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {step === 1 && (
          <View>
            <Text style={styles.stepTitle}>Claim Details</Text>
            <Text style={styles.stepSubtitle}>{opd ? 'OPD claims are reimbursed: you pay first, then claim the bills.' : 'Tell the TPA about the hospitalisation.'}</Text>

            <Text style={styles.fieldLabel}>CLAIM MODE</Text>
            <View style={styles.segment}>
              {(['Cashless', 'Reimbursement'] as Mode[]).map((m) => {
                const disabled = opd && m === 'Cashless';
                return (
                  <TouchableOpacity key={m} style={[styles.segmentBtn, mode === m && styles.segmentActive, disabled && { opacity: 0.4 }]} onPress={() => !disabled && setMode(m)}>
                    <Text style={[styles.segmentText, mode === m && styles.segmentTextActive]}>{m}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.modeHint}>{mode === 'Cashless' ? 'Pre-authorisation request to the TPA for a network hospital.' : 'You paid the bills and want to claim them back.'}</Text>

            <Input
              label="Hospital or clinic"
              value={hospital}
              onChangeText={(t) => { setHospital(t); setHospitalId(''); }}
              placeholder="Start typing to search the network"
              hint={hospitalId ? 'Network hospital selected' : mode === 'Cashless' ? 'Pick a network hospital for cashless treatment' : undefined}
            />
            {suggestions.length > 0 && (
              <View style={styles.suggestBox}>
                {suggestions.map((h) => (
                  <TouchableOpacity key={h.id} style={styles.suggestRow} onPress={() => { setHospital(titleCase(h.HospitalName)); setHospitalId(h.id); setSuggestions([]); }}>
                    <Icon name="hospital" size={16} color={Colors.accent} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.suggestName}>{titleCase(h.HospitalName)}</Text>
                      <Text style={styles.suggestMeta}>{h.City}{h.Pincode ? ` · ${h.Pincode}` : ''}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Input label={opd ? 'Illness / treatment' : 'Illness / diagnosis'} value={illness} onChangeText={setIllness} placeholder={opd ? 'e.g. Fever consultation and blood tests' : 'e.g. Dengue fever with hospitalisation'} />
            <Input label={opd ? 'Date of treatment' : 'Date of admission'} value={doa} onChangeText={setDoa} placeholder="YYYY-MM-DD" hint="Format: YYYY-MM-DD" />
            {!opd && <Input label="Date of discharge (optional)" value={dod} onChangeText={setDod} placeholder="YYYY-MM-DD" hint="Leave blank if still admitted" />}
            <Input label="Estimated amount (₹)" value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder={opd ? 'e.g. 3500' : 'e.g. 85000'} />
            <Text style={styles.fieldLabel}>REMARKS (OPTIONAL)</Text>
            <TextInput style={styles.textArea} value={remarks} onChangeText={setRemarks} multiline numberOfLines={4} textAlignVertical="top" placeholder="Doctor's name, room category, anything the TPA should know" placeholderTextColor={Colors.textTertiary} />
          </View>
        )}

        {step === 2 && policy && member && (
          <View>
            <Text style={styles.stepTitle}>Review & Submit</Text>
            <Text style={styles.stepSubtitle}>Confirm the details before sending to the TPA.</Text>
            <View style={styles.reviewCard}>
              <Row label="Policy" value={`${policy.policy.productName} · ${policy.policy.policyNumber}`} />
              <Row label="Member" value={`${titleCase(member.InsuredName)} (${relationLabel(member.RELATIONTXT)})`} />
              <Row label="Mode" value={mode} />
              <Row label="Hospital" value={hospital} />
              <Row label="Illness" value={illness} />
              <Row label={opd ? 'Treatment date' : 'Admission'} value={formatDateShort(doa)} />
              {!!dod && <Row label="Discharge" value={formatDateShort(dod)} />}
              <Row label="Est. amount" value={amount ? formatINR(parseFloat(amount)) : 'Not specified'} />
              {!!remarks && <Row label="Remarks" value={remarks} />}
            </View>
            <View style={styles.disclaimer}>
              <View style={styles.disclaimerDot} />
              <Text style={styles.disclaimerText}>By submitting, you confirm the information is accurate. Supporting bills and reports are submitted to the TPA after treatment.</Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {step > 0 && <Button label="Back" onPress={() => setStep((s) => s - 1)} variant="outline" style={styles.footerBack} />}
        {step < STEPS.length - 1 ? (
          <Button label="Continue →" onPress={() => setStep((s) => s + 1)} disabled={!canProceed} style={styles.footerNext} />
        ) : (
          <Button label="Submit Intimation" onPress={handleSubmit} loading={submitting} style={styles.footerNext} />
        )}
      </View>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, backgroundColor: Colors.white },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  closeBtnText: { fontSize: Typography.md, color: Colors.textPrimary },
  headerTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.textPrimary },
  stepsRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.base, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  stepItem: { alignItems: 'center', width: 70 },
  stepCircle: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white },
  stepCircleActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  stepCircleDone: { backgroundColor: Colors.success, borderColor: Colors.success },
  stepNum: { fontSize: Typography.xs, fontWeight: '700', color: Colors.textTertiary },
  stepNumActive: { color: Colors.white },
  stepLabel: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: 4, fontWeight: '500' },
  stepLabelActive: { color: Colors.primary, fontWeight: '700' },
  stepLine: { flex: 1, height: 1.5, backgroundColor: Colors.border, marginBottom: 18 },
  stepLineDone: { backgroundColor: Colors.success },
  scroll: { padding: Spacing.lg, paddingBottom: 40 },
  stepTitle: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  stepSubtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 4, marginBottom: Spacing.lg, lineHeight: 20 },
  warn: { color: Colors.error, marginBottom: Spacing.base },
  fieldLabel: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 },
  optionCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.sm, borderWidth: 1.5, borderColor: Colors.divider, ...Shadow.xs },
  optionCardActive: { borderColor: Colors.primary },
  optionTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  optionSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: Colors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.primary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: { paddingHorizontal: Spacing.base, paddingVertical: 10, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  chipText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  segment: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 4 },
  segmentBtn: { flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: Radius.sm },
  segmentActive: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  segmentText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textSecondary },
  segmentTextActive: { color: Colors.textPrimary },
  modeHint: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: Spacing.sm, marginBottom: Spacing.base },
  suggestBox: { backgroundColor: Colors.white, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, marginTop: -Spacing.sm, marginBottom: Spacing.base, overflow: 'hidden' },
  suggestRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  suggestName: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textPrimary },
  suggestMeta: { fontSize: Typography.xs, color: Colors.textTertiary },
  textArea: { backgroundColor: Colors.white, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border, padding: Spacing.md, minHeight: 100, fontSize: Typography.base, color: Colors.textPrimary },
  reviewCard: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider },
  reviewRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.base, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  reviewLabel: { fontSize: Typography.sm, color: Colors.textSecondary },
  reviewValue: { flex: 1, fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary, textAlign: 'right' },
  disclaimer: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.base, alignItems: 'flex-start' },
  disclaimerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.textTertiary, marginTop: 6 },
  disclaimerText: { flex: 1, fontSize: Typography.xs, color: Colors.textTertiary, lineHeight: 17 },
  footer: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.base, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.divider },
  footerBack: { flex: 1 },
  footerNext: { flex: 2 },
});
