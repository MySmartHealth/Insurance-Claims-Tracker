import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import KeyboardAware from '../../components/KeyboardAware';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore, primaryPolicy } from '../../store/useAuthStore';
import { validateEnrollment, submitEnrollment, totalPremium, EnrollmentValidation, PolicyOption, DependantDraft } from '../../services/enrollment';
import { relationLabel } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { IconBadge } from '../../components/Illustrations';
import Spot from '../../components/Spots';
import { formatINR, formatDateShort, titleCase } from '../../utils/format';

const STEPS = ['Family', 'Add-ons', 'Review'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function EnrollmentScreen() {
  const navigation = useNavigation<any>();
  const dashboard = useAuthStore((s) => s.dashboard);
  const member = dashboard?.member;
  const main = primaryPolicy(dashboard);
  const existing = main?.beneficiaries ?? [];

  const [data, setData] = useState<EnrollmentValidation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [dependants, setDependants] = useState<DependantDraft[]>([]);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<DependantDraft>({ name: '', relation: 'Spouse', dob: '', gender: 'FEMALE' });
  const [instalments, setInstalments] = useState<number | undefined>();
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!member?.enrollmentId?.code || !member.empId) {
      setError('No enrolment code is linked to your profile yet. Contact your HR team.');
      return;
    }
    validateEnrollment(member.enrollmentId.code, member.empId, member.dob)
      .then((d) => {
        setData(d);
        const ui = d.enrollment_ui;
        if (ui) {
          setSelected(ui.policy_options.filter((o) => o.selected_by_default).map((o) => o.id));
          setInstalments(ui.salary_deduction?.instalments);
        }
      })
      .catch((e) => setError(apiErrorMessage(e, 'Your enrolment could not be opened right now. Try again later.')));
  }, [member?.enrollmentId?.code]);

  const ui = data?.enrollment_ui ?? null;
  const open = !!data?.window_open && !!ui;
  const groups = useMemo(() => {
    const map = new Map<string, PolicyOption[]>();
    for (const o of ui?.policy_options ?? []) {
      const key = o.selectionGroup || o.id;
      map.set(key, [...(map.get(key) ?? []), o]);
    }
    return Array.from(map.entries());
  }, [ui]);
  const premium = ui ? totalPremium(ui.policy_options, selected) : 0;
  const eligibility = ui?.family_eligibility ?? data?.family_eligibility;
  const relationOptions = eligibility?.relation_options ?? [];

  const toggle = (o: PolicyOption) =>
    setSelected((prev) => {
      const group = o.selectionGroup;
      const without = group ? prev.filter((id) => !(ui?.policy_options.find((x) => x.id === id)?.selectionGroup === group)) : prev.filter((id) => id !== o.id);
      return prev.includes(o.id) ? without : [...without, o.id];
    });

  const addDependant = () => {
    if (draft.name.trim().length < 2 || !DATE_RE.test(draft.dob)) {
      Alert.alert('Please fill all family member details.');
      return;
    }
    setDependants((d) => [...d, { ...draft, name: draft.name.trim() }]);
    setDraft({ name: '', relation: 'Spouse', dob: '', gender: 'FEMALE' });
    setAdding(false);
  };

  const submit = async () => {
    if (!member?.enrollmentId?.code) return;
    setSubmitting(true);
    try {
      await submitEnrollment({
        code: member.enrollmentId.code,
        emp_id: member.empId,
        policy_no: data?.policy_no || data?.window?.policy_no,
        plan: ui?.plans?.[0]?.id,
        selected_policy_options: selected,
        dependents: dependants,
        optional_premium_total: premium,
        payment_mode: ui?.payment_modes?.[0],
        instalments,
      });
      Alert.alert('Enrolment submitted', premium > 0 ? `Your choices are recorded. ${formatINR(premium)} will be deducted from salary${instalments ? ` in ${instalments} instalments` : ''}.` : 'Your choices are recorded. HR will confirm the enrolment.', [
        { text: 'Done', onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      if (e?.response?.data?.session_revalidate_required) setError('Your enrolment session expired. Reopen enrolment to continue.');
      else if (e?.response?.status === 402) Alert.alert('Payment pending', 'Your optional-cover premium must be paid before the enrolment can be submitted. Complete the payment and submit again.');
      else Alert.alert('Could not submit', apiErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  // ── Closed / loading states ──
  if (error || !data || !open) {
    const last = data?.window ?? data?.window_last;
    return (
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
        <Header onBack={() => navigation.goBack()} title="Online Enrolment" subtitle={data?.corporate_name ? titleCase(data.corporate_name) : 'Family & optional covers'} />
        <ScrollView contentContainerStyle={styles.scroll}>
          {!data && !error && <ActivityIndicator color={Colors.primary} style={{ marginTop: Spacing.xl }} />}
          {(error || data) && (
            <View style={styles.closedCard}>
              <Spot name="enrol" size={120} />
              <Text style={styles.closedTitle}>{error ? 'Enrolment unavailable' : data?.window_status === 'upcoming' ? 'Enrolment opens soon' : 'Enrolment window is closed'}</Text>
              <Text style={styles.closedBody}>{error || (data?.window_message || '').replace(/\b\d{4}-\d{2}-\d{2}\b/g, (d) => formatDateShort(d)) || 'There is no open enrolment window for you right now.'}</Text>
              {last && (
                <View style={styles.lastWindow}>
                  <Text style={styles.lastLabel}>LAST WINDOW</Text>
                  <Text style={styles.lastValue}>{formatDateShort(last.start_date)} – {formatDateShort(last.end_date)}</Text>
                  <Text style={styles.lastMeta}>{last.policy_no}</Text>
                </View>
              )}
              <Text style={styles.closedHint}>Family members can be added only during Online enrolment. Outside the enrolment window, contact your HR team.</Text>
            </View>
          )}
          {ui && !open && (
            <>
              <Text style={styles.previewTitle}>{ui.addons_title || 'Optional covers'}</Text>
              <Text style={styles.previewSub}>Preview of the add-ons offered in the last window {ui.premium_note}</Text>
              {ui.policy_options.map((o) => (
                <OptionCard key={o.id} option={o} selected={false} disabled />
              ))}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Open window: wizard ──
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <Header onBack={() => navigation.goBack()} title={ui!.title} subtitle={`Open until ${formatDateShort(data.window?.end_date)} · ${ui!.welcome_subtitle || ''}`} />
      <View style={styles.stepsRow}>
        {STEPS.map((s, i) => (
          <View key={s} style={styles.stepItem}>
            <View style={[styles.stepDot, i <= step && styles.stepDotActive]} />
            <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{s}</Text>
          </View>
        ))}
      </View>

      <KeyboardAware>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {step === 0 && (
          <View>
            <Text style={styles.h1}>Confirm your family</Text>
            <Text style={styles.sub}>{eligibility?.summary?.join(' · ') || ui!.description}</Text>
            <View style={styles.card}>
              {existing.map((b) => (
                <View key={b.id} style={styles.memberRow}>
                  <View style={styles.memberAvatar}><Text style={styles.memberAvatarText}>{titleCase(b.InsuredName).slice(0, 1)}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{titleCase(b.InsuredName)}</Text>
                    <Text style={styles.memberMeta}>{relationLabel(b.RELATIONTXT)}{b.Age ? ` • ${b.Age}y` : ''} · already enrolled</Text>
                  </View>
                  <Icon name="shield" size={18} color={Colors.success} />
                </View>
              ))}
              {dependants.map((d, i) => (
                <View key={`${d.name}-${i}`} style={styles.memberRow}>
                  <View style={[styles.memberAvatar, { backgroundColor: Colors.rose }]}><Text style={styles.memberAvatarText}>{d.name.slice(0, 1).toUpperCase()}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{d.name}</Text>
                    <Text style={styles.memberMeta}>{d.relation} · {formatDateShort(d.dob)} · new</Text>
                  </View>
                  <TouchableOpacity onPress={() => setDependants((x) => x.filter((_, j) => j !== i))} hitSlop={10} accessibilityRole="button" accessibilityLabel="Remove dependant"><Text style={styles.remove}>✕</Text></TouchableOpacity>
                </View>
              ))}
              {eligibility?.dependents_allowed && !adding && (
                <TouchableOpacity style={styles.addRow} onPress={() => setAdding(true)}>
                  <IconBadge icon="plus" tone="rose" size={34} iconSize={16} />
                  <Text style={styles.addText}>Add a family member</Text>
                </TouchableOpacity>
              )}
              {adding && (
                <View style={styles.addForm}>
                  <Input label="Name" value={draft.name} onChangeText={(v) => setDraft({ ...draft, name: v })} placeholder="As on Aadhaar / passport" />
                  <Text style={styles.fieldLabel}>RELATIONSHIP</Text>
                  <View style={styles.chipRow}>
                    {relationOptions.map((r) => (
                      <TouchableOpacity key={r.value} style={[styles.chip, draft.relation === r.value && styles.chipActive]} onPress={() => setDraft({ ...draft, relation: r.value })}>
                        <Text style={[styles.chipText, draft.relation === r.value && styles.chipTextActive]}>{r.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Input label="Date of birth" value={draft.dob} onChangeText={(v) => setDraft({ ...draft, dob: v })} placeholder="YYYY-MM-DD" />
                  <View style={styles.chipRow}>
                    {(['FEMALE', 'MALE'] as const).map((g) => (
                      <TouchableOpacity key={g} style={[styles.chip, draft.gender === g && styles.chipActive]} onPress={() => setDraft({ ...draft, gender: g })}>
                        <Text style={[styles.chipText, draft.gender === g && styles.chipTextActive]}>{g === 'MALE' ? 'Male' : 'Female'}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                    <Button label="Cancel" variant="outline" onPress={() => setAdding(false)} style={{ flex: 1 }} />
                    <Button label="Add member" onPress={addDependant} style={{ flex: 1 }} />
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {step === 1 && (
          <View>
            <Text style={styles.h1}>{ui!.addons_title || 'Optional covers'}</Text>
            <Text style={styles.sub}>{ui!.description} {ui!.premium_note}</Text>
            {groups.map(([key, opts]) => (
              <View key={key} style={{ marginBottom: Spacing.base }}>
                <Text style={styles.groupTitle}>{opts[0].selectionGroupName || opts[0].name}{opts.length > 1 ? ' · choose one' : ''}</Text>
                {opts[0].participationThresholdPct ? <Text style={styles.groupNote}>Issued only if {opts[0].participationThresholdPct}% of eligible employees opt in.</Text> : null}
                {opts.map((o) => (
                  <OptionCard key={o.id} option={o} selected={selected.includes(o.id)} onPress={() => toggle(o)} />
                ))}
              </View>
            ))}
          </View>
        )}

        {step === 2 && (
          <View>
            <Text style={styles.h1}>Review & submit</Text>
            <Text style={styles.sub}>Check your family and add-ons before submitting to HR.</Text>
            <View style={styles.card}>
              <Row label="Base plan" value={ui!.plans?.[0]?.name || data.policy_no} />
              <Row label="Family" value={`${existing.length} enrolled${dependants.length ? ` + ${dependants.length} new` : ''}`} />
              {selected.length ? ui!.policy_options.filter((o) => selected.includes(o.id)).map((o) => <Row key={o.id} label={o.name} value={formatINR(o.premium)} />) : <Row label="Add-ons" value="None selected" />}
              <Row label="Total premium" value={formatINR(premium)} strong />
              {premium > 0 && ui!.payment_modes?.includes('payroll') && (
                <>
                  <Text style={[styles.fieldLabel, { marginTop: Spacing.md }]}>SALARY DEDUCTION</Text>
                  <View style={styles.chipRow}>
                    {(ui!.salary_deduction?.instalment_options ?? [1]).map((n) => (
                      <TouchableOpacity key={n} style={[styles.chip, instalments === n && styles.chipActive]} onPress={() => setInstalments(n)}>
                        <Text style={[styles.chipText, instalments === n && styles.chipTextActive]}>{n === 1 ? 'One-time' : `${n} instalments`}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text style={styles.groupNote}>Deductions start {ui!.salary_deduction?.start_month}. {instalments && instalments > 1 ? `${formatINR(premium / instalments)} per month.` : ''}</Text>
                </>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <View style={{ flex: 1 }}>
          <Text style={styles.footerLabel}>Total premium</Text>
          <Text style={styles.footerValue}>{formatINR(premium)}</Text>
        </View>
        {step > 0 && <Button label="Back" variant="outline" onPress={() => setStep((s) => s - 1)} />}
        {step < STEPS.length - 1 ? <Button label="Continue →" onPress={() => setStep((s) => s + 1)} /> : <Button label="Submit enrolment" onPress={submit} loading={submitting} />}
      </View>
      </KeyboardAware>
    </SafeAreaView>
  );
}

function Header({ title, subtitle, onBack }: { title: string; subtitle?: string; onBack: () => void }) {
  return (
    <View style={styles.header}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={12}><Icon name="arrow-left" size={24} /></TouchableOpacity>
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        {!!subtitle && <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text>}
      </View>
    </View>
  );
}

function OptionCard({ option, selected, onPress, disabled }: { option: PolicyOption; selected: boolean; onPress?: () => void; disabled?: boolean }) {
  const benefits = (option.benefits ?? []).filter((b) => b.limit > 0);
  return (
    <TouchableOpacity style={[styles.option, selected && styles.optionSelected]} onPress={onPress} disabled={disabled} activeOpacity={0.85}>
      <View style={styles.optionHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.optionName}>{option.name}</Text>
          {!!option.description && <Text style={styles.optionDesc} numberOfLines={3}>{option.description}</Text>}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.optionPremium}>{formatINR(option.premium)}</Text>
          <Text style={styles.optionPer}>per year</Text>
        </View>
      </View>
      {benefits.length > 0 && (
        <View style={styles.benefitRow}>
          {benefits.map((b) => (
            <View key={b.code} style={styles.benefitPill}>
              <Text style={styles.benefitText}>{b.label.split(' (')[0]} {formatINR(b.limit)}</Text>
            </View>
          ))}
        </View>
      )}
      {!disabled && (
        <View style={[styles.radio, selected && styles.radioActive]}>{selected && <View style={styles.radioDot} />}</View>
      )}
    </TouchableOpacity>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, strong && { fontWeight: '800', color: Colors.textPrimary }]}>{label}</Text>
      <Text style={[styles.rowValue, strong && { fontSize: Typography.md }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.base },
  title: { fontSize: Typography.lg, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: 40 },
  closedCard: { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: Colors.divider, ...Shadow.md, marginTop: Spacing.sm },
  closedTitle: { fontSize: Typography.xl, fontWeight: '800', color: Colors.textPrimary, marginTop: Spacing.base, textAlign: 'center' },
  closedBody: { fontSize: Typography.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 21, marginTop: Spacing.sm },
  lastWindow: { marginTop: Spacing.lg, backgroundColor: Colors.lavender, borderRadius: Radius.md, padding: Spacing.base, alignSelf: 'stretch', alignItems: 'center' },
  lastLabel: { fontSize: 10.5, fontWeight: '800', color: Colors.primary, letterSpacing: 0.8 },
  lastValue: { fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary, marginTop: 4 },
  lastMeta: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2, fontFamily: 'monospace' },
  closedHint: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center', lineHeight: 17, marginTop: Spacing.base },
  previewTitle: { fontSize: Typography.md, fontWeight: '800', color: Colors.textPrimary, marginTop: Spacing.xl },
  previewSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginBottom: Spacing.md },
  stepsRow: { flexDirection: 'row', paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md, gap: Spacing.sm },
  stepItem: { flex: 1, alignItems: 'center', gap: 6 },
  stepDot: { height: 4, alignSelf: 'stretch', borderRadius: 2, backgroundColor: Colors.border },
  stepDotActive: { backgroundColor: Colors.primary },
  stepLabel: { fontSize: Typography.xs, color: Colors.textTertiary, fontWeight: '600' },
  stepLabelActive: { color: Colors.primary, fontWeight: '800' },
  h1: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  sub: { fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 20, marginTop: 4, marginBottom: Spacing.base },
  card: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  memberAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.navy, alignItems: 'center', justifyContent: 'center' },
  memberAvatarText: { color: Colors.gold, fontWeight: '800' },
  memberName: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  memberMeta: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  remove: { color: Colors.textTertiary, fontSize: Typography.md },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingTop: Spacing.md },
  addText: { fontSize: Typography.base, fontWeight: '700', color: Colors.rose },
  addForm: { marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: 1, borderTopColor: Colors.divider },
  fieldLabel: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm, letterSpacing: 0.6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.base },
  chip: { paddingHorizontal: Spacing.base, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  chipText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  groupTitle: { fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary, marginBottom: 2 },
  groupNote: { fontSize: Typography.xs, color: Colors.textTertiary, marginBottom: Spacing.sm },
  option: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1.5, borderColor: Colors.divider, marginBottom: Spacing.sm, ...Shadow.xs },
  optionSelected: { borderColor: Colors.primary, backgroundColor: Colors.lavender },
  optionHead: { flexDirection: 'row', gap: Spacing.md, paddingRight: 30 },
  optionName: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  optionDesc: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2, lineHeight: 16 },
  optionPremium: { fontSize: Typography.md, fontWeight: '800', color: Colors.textPrimary },
  optionPer: { fontSize: 10, color: Colors.textTertiary },
  benefitRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: Spacing.sm },
  benefitPill: { backgroundColor: Colors.softRose, borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3 },
  benefitText: { fontSize: 10.5, fontWeight: '700', color: Colors.rose },
  radio: { position: 'absolute', right: Spacing.base, top: Spacing.base, width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white },
  radioActive: { borderColor: Colors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.primary },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.base, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  rowLabel: { fontSize: Typography.sm, color: Colors.textSecondary, flex: 1 },
  rowValue: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary },
  footer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.base, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.divider },
  footerLabel: { fontSize: Typography.xs, color: Colors.textTertiary },
  footerValue: { fontSize: Typography.lg, fontWeight: '800', color: Colors.textPrimary },
});
