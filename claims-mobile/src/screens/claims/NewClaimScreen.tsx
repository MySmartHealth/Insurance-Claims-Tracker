import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import KeyboardAware from '../../components/KeyboardAware';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import useConfirmDiscard from '../../hooks/useConfirmDiscard';
import { useAuthStore, primaryPolicy } from '../../store/useAuthStore';
import { searchHospitals, relationLabel, isOpdPolicy, policyKindLabel } from '../../services/member';
import { intimateTpaClaim, COVER_CODES } from '../../services/tpaClaims';
import { apiErrorMessage } from '../../services/api';
import { ApiHospital, Beneficiary, DashboardPolicy } from '../../types/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Icon from '../../components/Icon';
import { formatINR, formatDateShort, titleCase, todayISO, isPolicyEnded } from '../../utils/format';

const STEPS = ['Patient', 'Details', 'Review'];
type Mode = 'cashless' | 'reimbursement';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const ROOMS = ['General Ward', 'Semi-Private Room', 'Private Room', 'ICU'];

// TPA claim intimation — step 1 of the canonical flow (§6.4 B). Registers the
// claim with the insurer/TPA and returns the CCN + record_id used by later steps.
export default function NewClaimScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dashboard = useAuthStore((s) => s.dashboard);
  const policies = useMemo(() => (dashboard?.policies ?? []).filter((p) => !/gpa|accident/i.test(p.policy.productName)), [dashboard]);
  const main = primaryPolicy(dashboard);

  const [step, setStep] = useState(0);
  // The blocking issue shows as a quiet hint until the member presses Continue.
  const [tried, setTried] = useState(false);
  const [policyNo, setPolicyNo] = useState<string | undefined>(route.params?.policyNumber ?? main?.policy.policyNumber);
  const policy: DashboardPolicy | undefined = policies.find((p) => p.policy.policyNumber === policyNo) ?? policies[0];
  const members = policy?.beneficiaries ?? [];
  const [memberId, setMemberId] = useState<number | undefined>();
  const member: Beneficiary | undefined = members.find((m) => m.id === memberId) ?? members[0];

  const opd = policy ? isOpdPolicy(policy.policy.productName) : false;
  const [mode, setMode] = useState<Mode>('cashless');
  const [cover, setCover] = useState('IPTT');
  const [hospital, setHospital] = useState<ApiHospital | null>(null);
  const [hospitalQuery, setHospitalQuery] = useState('');
  const [suggestions, setSuggestions] = useState<ApiHospital[]>([]);
  const [diagnosis, setDiagnosis] = useState('');
  const [doa, setDoa] = useState(todayISO());
  const [toa, setToa] = useState('10:00');
  const [dod, setDod] = useState('');
  const [tod, setTod] = useState('');
  const [amount, setAmount] = useState('');
  const [doctor, setDoctor] = useState('');
  const [room, setRoom] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const allowLeave = useConfirmDiscard(
    navigation,
    step > 0 || !!(hospital || hospitalQuery.trim() || diagnosis.trim() || amount || doctor.trim() || room || dod),
    'Discard this claim?',
    "The claim details you entered haven't been sent."
  );

  useEffect(() => {
    if (opd) {
      setMode('reimbursement');
      setCover('OPTT');
    }
  }, [opd]);

  useEffect(() => {
    if (hospital || hospitalQuery.trim().length < 3) {
      setSuggestions([]);
      return;
    }
    const t = setTimeout(() => {
      searchHospitals({ search: hospitalQuery.trim() })
        .then((d) => setSuggestions(d.results.slice(0, 6)))
        .catch(() => setSuggestions([]));
    }, 400);
    return () => clearTimeout(t);
  }, [hospitalQuery, hospital]);

  const from = policy?.policy.effectiveFrom?.slice(0, 10);
  const to = policy?.policy.effectiveTo?.slice(0, 10);
  // First thing stopping the member from continuing, shown above the footer so a
  // disabled button is never left unexplained.
  const detailsIssue = !hospital
    ? 'Pick the hospital from the network list.'
    : diagnosis.trim().length <= 2
      ? `Enter the ${opd ? 'illness or treatment' : 'diagnosis'}.`
      : !DATE_RE.test(doa)
        ? `Enter the ${opd ? 'treatment' : 'admission'} date as YYYY-MM-DD.`
        : (from && doa < from) || (to && doa > to)
          ? `The ${opd ? 'treatment' : 'admission'} date must fall within the policy period (${formatDateShort(from)} – ${formatDateShort(to)}).`
          : toa && !TIME_RE.test(toa)
            ? 'Enter the time as HH:MM (24-hour).'
            : dod && !DATE_RE.test(dod)
              ? 'Enter the discharge date as YYYY-MM-DD, or leave it blank.'
              : dod && dod < doa
                ? 'The discharge date cannot be before the admission date.'
                : tod && !TIME_RE.test(tod)
                  ? 'Enter the discharge time as HH:MM (24-hour).'
                  : !(parseFloat(amount) > 0)
                    ? 'Enter the claim amount.'
                    : '';
  const detailsValid = !detailsIssue;

  const canProceed = step === 0 ? !!policy && !!member && !!policy.policy.providerCode : step === 1 ? detailsValid : true;

  const submit = async () => {
    if (!policy || !member || !hospital) return;
    setSubmitting(true);
    try {
      const m = member as any;
      const res = await intimateTpaClaim({
        provider_code: policy.policy.providerCode,
        policy_number: policy.policy.policyNumber,
        member_id: m.MemberID || m.Member_ID || member.CardNo || member.UHID,
        family_id: member.FamilyMemberID || m.PT_Code || member.CardNo,
        hospital_id: hospital.id,
        hospital_name: titleCase(hospital.HospitalName),
        patient_name: member.InsuredName,
        date_of_admission: doa,
        date_of_discharge: dod || undefined,
        time_of_admission: toa || undefined,
        time_of_discharge: tod || undefined,
        claim_type: mode,
        claim_amount: String(parseFloat(amount)),
        diagnosis: diagnosis.trim(),
        cover_code: cover,
        cover_name: COVER_CODES.find((c) => c.code === cover)?.name,
        doctor_name: doctor.trim() || undefined,
        room_type: room || undefined,
      });
      if (!res?.success || !res.tpa_claim_number) {
        Alert.alert('Not confirmed by the insurer', res?.error || "The insurer didn't confirm this intimation. Please try again or call the helpline.");
        return;
      }
      allowLeave();
      Alert.alert(
        'Claim registered with the TPA',
        `Claim number (CCN): ${res.tpa_claim_number}\n\n${mode === 'cashless' ? 'Show your e-card at the hospital insurance desk; the TPA will respond on pre-authorisation.' : 'Next, add your bank details and upload the bills and documents.'}`,
        [{ text: mode === 'cashless' ? 'View claim' : 'Continue', onPress: () => navigation.replace('TpaClaim', { recordId: res.record_id }) }]
      );
    } catch (error) {
      Alert.alert('Could not register claim', apiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={() => navigation.goBack()} style={styles.closeBtn}><Text style={styles.closeBtnText}>✕</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Intimate Claim</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={styles.stepsRow}>
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, i < step && styles.stepCircleDone, i === step && styles.stepCircleActive]}>
                <Text style={[styles.stepNum, i <= step && styles.stepNumActive]}>{i < step ? '✓' : i + 1}</Text>
              </View>
              <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{s}</Text>
            </View>
            {i < STEPS.length - 1 && <View style={[styles.stepLine, i < step && styles.stepLineDone]} />}
          </React.Fragment>
        ))}
      </View>

      <KeyboardAware>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {step === 0 && (
          <View>
            <Text style={styles.stepTitle}>Who was treated?</Text>
            <Text style={styles.stepSubtitle}>Choose the policy and the patient. The claim is registered directly with the insurer's TPA.</Text>
            {!policies.length && <Text style={styles.warn}>No health policy to claim on. Contact your HR or broker.</Text>}

            <Text style={styles.fieldLabel}>POLICY</Text>
            {policies.map((p) => {
              const active = p.policy.policyNumber === policy?.policy.policyNumber;
              return (
                <TouchableOpacity key={p.policy.policyNumber} style={[styles.optionCard, active && styles.optionCardActive]} onPress={() => { setPolicyNo(p.policy.policyNumber); setMemberId(undefined); }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.optionTitle}>{p.policy.productName}</Text>
                    <Text style={styles.optionSub}>{policyKindLabel(p.policy.productName, p.policy.policyType)} · Balance {formatINR(p.coverage.balanceSumInsured)}{isPolicyEnded(p.policy.effectiveTo) ? ` · Ended ${formatDateShort(p.policy.effectiveTo)}` : ""}</Text>
                  </View>
                  <View style={[styles.radio, active && styles.radioActive]}>{active && <View style={styles.radioDot} />}</View>
                </TouchableOpacity>
              );
            })}
            {policy && !policy.policy.providerCode && <Text style={styles.warn}>This policy isn't connected to an insurer for online claims yet. Contact your broker.</Text>}

            <Text style={[styles.fieldLabel, { marginTop: Spacing.base }]}>PATIENT</Text>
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
            <Text style={styles.stepTitle}>Treatment details</Text>
            <Text style={styles.stepSubtitle}>{opd ? 'OPD claims are reimbursed: you pay first, then claim the bills.' : 'Tell the TPA about the hospitalisation.'}</Text>

            <Text style={styles.fieldLabel}>CLAIM TYPE</Text>
            <View style={styles.segment}>
              {(['cashless', 'reimbursement'] as Mode[]).map((m) => {
                const disabled = opd && m === 'cashless';
                return (
                  <TouchableOpacity key={m} style={[styles.segmentBtn, mode === m && styles.segmentActive, disabled && { opacity: 0.4 }]} onPress={() => !disabled && setMode(m)}>
                    <Text style={[styles.segmentText, mode === m && styles.segmentTextActive]}>{m === 'cashless' ? 'Cashless' : 'Reimbursement'}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={styles.modeHint}>{mode === 'cashless' ? 'Pre-authorisation at a network hospital: the insurer pays the hospital.' : 'You paid the hospital and claim the amount back.'}</Text>

            <Text style={styles.fieldLabel}>COVER</Text>
            <View style={styles.chipRow}>
              {COVER_CODES.map((c) => (
                <TouchableOpacity key={c.code} style={[styles.chip, cover === c.code && styles.chipActiveRose]} onPress={() => setCover(c.code)}>
                  <Text style={[styles.chipText, cover === c.code && styles.chipTextActive]}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {hospital ? (
              <View style={styles.pickedHospital}>
                <Icon name="hospital" size={18} color={Colors.sapphire} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickedName}>{titleCase(hospital.HospitalName)}</Text>
                  <Text style={styles.pickedMeta}>{hospital.City}{hospital.Pincode ? ` · ${hospital.Pincode}` : ''} · ID {hospital.id}</Text>
                </View>
                <TouchableOpacity onPress={() => { setHospital(null); setHospitalQuery(''); }}><Text style={styles.link}>Change</Text></TouchableOpacity>
              </View>
            ) : (
              <>
                <Input label="Hospital" value={hospitalQuery} onChangeText={setHospitalQuery} placeholder="Search the insurer's hospital network" hint="Pick the hospital from the list" />
                {suggestions.length > 0 && (
                  <View style={styles.suggestBox}>
                    {suggestions.map((h) => (
                      <TouchableOpacity key={h.id} style={styles.suggestRow} onPress={() => { setHospital(h); setSuggestions([]); }}>
                        <Icon name="hospital" size={16} color={Colors.accent} />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.suggestName}>{titleCase(h.HospitalName)}</Text>
                          <Text style={styles.suggestMeta}>{h.City}{h.Pincode ? ` · ${h.Pincode}` : ''}</Text>
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </>
            )}

            <Input label={opd ? 'Illness / treatment' : 'Diagnosis'} value={diagnosis} onChangeText={setDiagnosis} placeholder={opd ? 'e.g. Fever consultation and blood tests' : 'e.g. Appendicitis'} />
            <View style={styles.row2}>
              <View style={{ flex: 1.4 }}><Input label={opd ? 'Treatment date' : 'Admission date'} value={doa} onChangeText={setDoa} placeholder="YYYY-MM-DD" /></View>
              <View style={{ flex: 1 }}><Input label="Time" value={toa} onChangeText={setToa} placeholder="HH:MM" /></View>
            </View>
            {!opd && (
              <View style={styles.row2}>
                <View style={{ flex: 1.4 }}><Input label="Discharge date" value={dod} onChangeText={setDod} placeholder="YYYY-MM-DD" hint="Blank if still admitted" /></View>
                <View style={{ flex: 1 }}><Input label="Time" value={tod} onChangeText={setTod} placeholder="HH:MM" /></View>
              </View>
            )}
            <Input label="Claim amount (₹)" value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder={opd ? 'e.g. 3500' : 'e.g. 50000'} />
            <Input label="Treating doctor (optional)" value={doctor} onChangeText={setDoctor} placeholder="e.g. Dr. Sharma" />
            {!opd && (
              <>
                <Text style={styles.fieldLabel}>ROOM TYPE (OPTIONAL)</Text>
                <View style={styles.chipRow}>
                  {ROOMS.map((r) => (
                    <TouchableOpacity key={r} style={[styles.chip, room === r && styles.chipActive]} onPress={() => setRoom(room === r ? '' : r)}>
                      <Text style={[styles.chipText, room === r && styles.chipTextActive]}>{r}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}
          </View>
        )}

        {step === 2 && policy && member && hospital && (
          <View>
            <Text style={styles.stepTitle}>Review & submit</Text>
            <Text style={styles.stepSubtitle}>This registers the claim with {(policy.policy.payer || 'the insurer').replace(/\.+$/, '')}.</Text>
            <View style={styles.reviewCard}>
              <Row label="Policy" value={`${policy.policy.productName} · ${policy.policy.policyNumber}`} />
              <Row label="Patient" value={`${titleCase(member.InsuredName)} (${relationLabel(member.RELATIONTXT)})`} />
              <Row label="Type" value={`${mode === 'cashless' ? 'Cashless' : 'Reimbursement'} · ${COVER_CODES.find((c) => c.code === cover)?.name}`} />
              <Row label="Hospital" value={titleCase(hospital.HospitalName)} />
              <Row label="Diagnosis" value={diagnosis} />
              <Row label={opd ? 'Treatment' : 'Admission'} value={`${formatDateShort(doa)}${toa ? ` ${toa}` : ''}`} />
              {!!dod && <Row label="Discharge" value={`${formatDateShort(dod)}${tod ? ` ${tod}` : ''}`} />}
              <Row label="Amount" value={formatINR(parseFloat(amount))} />
              {!!doctor && <Row label="Doctor" value={doctor} />}
              {!!room && <Row label="Room" value={room} />}
            </View>
            <View style={styles.disclaimer}>
              <View style={styles.disclaimerDot} />
              <Text style={styles.disclaimerText}>By submitting, you confirm the information is accurate. {mode === 'reimbursement' ? 'You will add bank details and upload documents next.' : 'Keep your e-card and photo ID ready at the hospital.'}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {step === 1 && !!detailsIssue && <Text style={[styles.footerHint, tried && styles.footerIssue]} accessibilityLiveRegion={tried ? 'polite' : 'none'}>{detailsIssue}</Text>}
      <View style={styles.footer}>
        {step > 0 && <Button label="Back" onPress={() => { setTried(false); setStep((s) => s - 1); }} variant="outline" style={styles.footerBack} />}
        {step < STEPS.length - 1 ? (
          <Button label="Continue →" onPress={() => { if (step === 1 && !detailsValid) { setTried(true); return; } setTried(false); setStep((s) => s + 1); }} disabled={step === 1 ? false : !canProceed} style={step === 1 && !detailsValid ? { ...styles.footerNext, opacity: 0.6 } : styles.footerNext} />
        ) : (
          <Button label="Submit to TPA" onPress={submit} loading={submitting} style={styles.footerNext} />
        )}
      </View>
      </KeyboardAware>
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
  warn: { color: Colors.error, marginBottom: Spacing.base, fontSize: Typography.sm },
  fieldLabel: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 },
  optionCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.sm, borderWidth: 1.5, borderColor: Colors.divider, ...Shadow.xs },
  optionCardActive: { borderColor: Colors.primary },
  optionTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  optionSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: Colors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.primary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.base },
  chip: { paddingHorizontal: Spacing.base, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  chipActiveRose: { backgroundColor: Colors.rose, borderColor: Colors.rose },
  chipText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  segment: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 4 },
  segmentBtn: { flex: 1, alignItems: 'center', paddingVertical: 11, borderRadius: Radius.sm },
  segmentActive: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  segmentText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textSecondary },
  segmentTextActive: { color: Colors.textPrimary },
  modeHint: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: Spacing.sm, marginBottom: Spacing.base },
  pickedHospital: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: '#EAF2FC', borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.base },
  pickedName: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary },
  pickedMeta: { fontSize: Typography.xs, color: Colors.textSecondary },
  link: { color: Colors.accent, fontWeight: '700', fontSize: Typography.sm },
  suggestBox: { backgroundColor: Colors.white, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.border, marginTop: -Spacing.sm, marginBottom: Spacing.base, overflow: 'hidden' },
  suggestRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  suggestName: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textPrimary },
  suggestMeta: { fontSize: Typography.xs, color: Colors.textTertiary },
  row2: { flexDirection: 'row', gap: Spacing.sm },
  reviewCard: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider },
  reviewRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.base, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  reviewLabel: { fontSize: Typography.sm, color: Colors.textSecondary },
  reviewValue: { flex: 1, fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary, textAlign: 'right' },
  disclaimer: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.base, alignItems: 'flex-start' },
  disclaimerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.textTertiary, marginTop: 6 },
  disclaimerText: { flex: 1, fontSize: Typography.xs, color: Colors.textTertiary, lineHeight: 17 },
  footer: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.base, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.divider },
  footerBack: { flex: 1 },
  footerHint: { backgroundColor: Colors.surface, color: Colors.textSecondary, fontSize: Typography.sm, fontWeight: '600', paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm, textAlign: 'center' },
  footerIssue: { backgroundColor: Colors.softRose, color: Colors.rose, fontSize: Typography.sm, fontWeight: '600', paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm, textAlign: 'center' },
  footerNext: { flex: 2 },
});
