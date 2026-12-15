import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import KeyboardAware from '../../components/KeyboardAware';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import useConfirmDiscard from '../../hooks/useConfirmDiscard';
import { submitDependantRequest, LifeEvent } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius } from '../../theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { todayISO } from '../../utils/format';

const EVENTS: { value: LifeEvent; label: string; hint: string }[] = [
  { value: 'marriage', label: 'Marriage', hint: 'Add your spouse' },
  { value: 'newborn', label: 'Newborn', hint: 'Add a child born recently' },
  { value: 'adoption', label: 'Adoption', hint: 'Add an adopted child' },
  { value: 'other', label: 'Other', hint: 'Parent or correction' },
];
const RELATIONS = ['SPOUSE', 'SON', 'DAUGHTER', 'FATHER', 'MOTHER', 'FATHER-IN-LAW', 'MOTHER-IN-LAW'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default function DependantRequestScreen() {
  const navigation = useNavigation<any>();
  const [event, setEvent] = useState<LifeEvent>('marriage');
  const [eventDate, setEventDate] = useState(todayISO());
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('SPOUSE');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE'>('FEMALE');
  const [saving, setSaving] = useState(false);
  const allowLeave = useConfirmDiscard(navigation, !!(name.trim() || dob), 'Discard this request?', "The dependant details you entered haven't been sent.");

  const today = todayISO();
  // First problem with the form, shown above the button so a disabled Submit is explained.
  const issue = name.trim().length <= 1
    ? "Enter the family member's name."
    : !DATE_RE.test(eventDate)
      ? 'Enter the date of the event as YYYY-MM-DD.'
      : eventDate > today
        ? 'The event date cannot be in the future.'
        : !DATE_RE.test(dob)
          ? 'Enter the date of birth as YYYY-MM-DD.'
          : dob > today
            ? 'The date of birth cannot be in the future.'
            : '';
  const valid = !issue && !!relation;

  const submit = async () => {
    setSaving(true);
    try {
      await submitDependantRequest({ event_type: event, event_date: eventDate, InsuredName: name.trim().toUpperCase(), RELATIONTXT: relation, DOB: dob, Gender: gender });
      allowLeave();
      Alert.alert('Sent to HR for approval', `${name.trim()} will appear on your policy once HR and the insurer approve the addition.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert('Could not submit', apiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={() => navigation.goBack()} style={styles.closeBtn}><Text style={styles.closeBtnText}>✕</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Add a family member</Text>
        <View style={{ width: 36 }} />
      </View>
      <KeyboardAware>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Request a dependant change</Text>
        <Text style={styles.subtitle}>Choose the life event, add the member's details and submit. HR reviews the request before the insurer updates your policy.</Text>

        <Text style={styles.fieldLabel}>LIFE EVENT</Text>
        <View style={styles.grid}>
          {EVENTS.map((e) => {
            const active = e.value === event;
            return (
              <TouchableOpacity key={e.value} style={[styles.eventCard, active && styles.eventCardActive]} onPress={() => setEvent(e.value)}>
                <Text style={[styles.eventLabel, active && { color: Colors.white }]}>{e.label}</Text>
                <Text style={[styles.eventHint, active && { color: 'rgba(255,255,255,0.8)' }]}>{e.hint}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Input label="Date of the event" value={eventDate} onChangeText={setEventDate} placeholder="YYYY-MM-DD" hint="Format: YYYY-MM-DD" />

        <Input label="Family member's name" value={name} onChangeText={setName} placeholder="As on Aadhaar / passport" autoCapitalize="words" />
        <Text style={styles.fieldLabel}>RELATIONSHIP</Text>
        <View style={styles.chipRow}>
          {RELATIONS.map((r) => {
            const active = r === relation;
            return (
              <TouchableOpacity key={r} style={[styles.chip, active && styles.chipActive]} onPress={() => setRelation(r)}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{r.charAt(0) + r.slice(1).toLowerCase()}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Input label="Date of birth" value={dob} onChangeText={setDob} placeholder="YYYY-MM-DD" />
        <Text style={styles.fieldLabel}>GENDER</Text>
        <View style={[styles.chipRow, { marginBottom: Spacing.lg }]}>
          {(['FEMALE', 'MALE'] as const).map((g) => {
            const active = g === gender;
            return (
              <TouchableOpacity key={g} style={[styles.chip, active && styles.chipActive]} onPress={() => setGender(g)}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{g === 'MALE' ? 'Male' : 'Female'}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Text style={styles.note}>Keep a scanned marriage or birth certificate ready; HR may ask for it before approving.</Text>
      </ScrollView>
      {!!issue && <Text style={styles.footerIssue}>{issue}</Text>}
      <View style={styles.footer}>
        <Button label="Submit for approval" onPress={submit} loading={saving} disabled={!valid} style={{ flex: 1 }} />
      </View>
      </KeyboardAware>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  closeBtnText: { fontSize: Typography.md, color: Colors.textPrimary },
  headerTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.textPrimary },
  scroll: { padding: Spacing.lg, paddingBottom: 40 },
  title: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 4, marginBottom: Spacing.lg, lineHeight: 20 },
  fieldLabel: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.base },
  eventCard: { width: '48%', backgroundColor: Colors.white, borderRadius: Radius.md, padding: Spacing.md, borderWidth: 1.5, borderColor: Colors.border },
  eventCardActive: { backgroundColor: Colors.rose, borderColor: Colors.rose },
  eventLabel: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  eventHint: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.base },
  chip: { paddingHorizontal: Spacing.base, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  chipText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  note: { fontSize: Typography.xs, color: Colors.textTertiary, lineHeight: 17 },
  footer: { flexDirection: 'row', padding: Spacing.base, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.divider },
  footerIssue: { backgroundColor: Colors.softRose, color: Colors.rose, fontSize: Typography.sm, fontWeight: '600', paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm, textAlign: 'center' },
});
