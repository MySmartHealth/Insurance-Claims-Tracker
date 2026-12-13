import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { employeeSignup } from '../../services/auth';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import OrgPicker from '../../components/OrgPicker';
import ScreenHero from '../../components/ScreenHero';

const DOB_RE = /^(\d{2})(\d{2})(\d{4})$/;

// Self-signup for roster employees without a portal account (§4.2b). The server
// matches EmpId + company + name + DOB + gender and issues a Portal Login ID.
export default function SignupScreen() {
  const navigation = useNavigation<any>();
  const [form, setForm] = useState({ name: '', emp_id: '', dob: '', email: '', phone: '', password: '', confirm_password: '' });
  const [company, setCompany] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [saving, setSaving] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    const dob = form.dob.replace(/\D/g, '');
    if (!form.name.trim() || !form.emp_id.trim() || !company) return Alert.alert('Missing details', 'Enter your name, Employee ID and company.');
    if (!DOB_RE.test(dob)) return Alert.alert('Date of birth', 'Enter your date of birth as DDMMYYYY, e.g. 15061990.');
    if (!/\S+@\S+\.\S+/.test(form.email)) return Alert.alert('Email', 'Enter a valid email address.');
    if (!/^(\+?91)?\d{10}$/.test(form.phone.replace(/\s/g, ''))) return Alert.alert('Mobile', 'Enter a 10-digit mobile number.');
    if (form.password.length < 8) return Alert.alert('Password', 'Use at least 8 characters.');
    if (form.password !== form.confirm_password) return Alert.alert('Password', 'The passwords do not match.');
    setSaving(true);
    try {
      const res = await employeeSignup({ ...form, name: form.name.trim(), emp_id: form.emp_id.trim(), dob, company, gender, phone: form.phone.replace(/\s/g, '') });
      Alert.alert(
        'Account created',
        `Your Portal Login ID is ${res.portal_login_id}.${res.email_sent ? ` We've also emailed it to ${res.email}.` : ''}\n\nUse it to sign in from now on.`,
        [{ text: 'Sign in', onPress: () => navigation.navigate('Auth', { username: res.portal_login_id }) }]
      );
    } catch (error: any) {
      const status = error?.response?.status;
      if (status === 404) Alert.alert('Not found on the roster', 'We could not match your Employee ID, company, name, date of birth and gender. Check them against your HR records, or contact HR.');
      else if (status === 409) Alert.alert('Already registered', apiErrorMessage(error, 'An account already exists for these details. Sign in or use Forgot password.'));
      else Alert.alert('Could not create account', apiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <ScreenHero title="Create account" subtitle="Get your Portal Login ID using your HR details" spot="profile" tone="violet" compact onBack={() => navigation.goBack()} style={{ marginHorizontal: 0 }} />
          <View style={styles.card}>
            <Input label="Full name (as with HR)" value={form.name} onChangeText={set('name')} autoCapitalize="words" />
            <Input label="Employee ID" value={form.emp_id} onChangeText={set('emp_id')} autoCapitalize="characters" placeholder="e.g. V00396" hint="Used only to find you on the roster" />
            <OrgPicker value={company} onChange={setCompany} label="COMPANY" />
            <Input label="Date of birth" value={form.dob} onChangeText={set('dob')} keyboardType="number-pad" maxLength={8} placeholder="DDMMYYYY" />
            <Text style={styles.label}>GENDER</Text>
            <View style={styles.chipRow}>
              {(['Male', 'Female'] as const).map((g) => (
                <TouchableOpacity key={g} style={[styles.chip, gender === g && styles.chipActive]} onPress={() => setGender(g)}>
                  <Text style={[styles.chipText, gender === g && styles.chipTextActive]}>{g}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Input label="Work email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
            <Input label="Mobile" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="10-digit mobile" />
            <Input label="Password" value={form.password} onChangeText={set('password')} secureTextEntry hint="At least 8 characters" />
            <Input label="Confirm password" value={form.confirm_password} onChangeText={set('confirm_password')} secureTextEntry />
            <Button label="Create account" onPress={submit} loading={saving} size="lg" />
          </View>
          <Text style={styles.note}>Your email and mobile are verified with this signup and can be used to sign in later.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl },
  card: { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.divider, ...Shadow.md },
  label: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm, letterSpacing: 0.6 },
  chipRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.base },
  chip: { paddingHorizontal: Spacing.base, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  chipText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  note: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing.base, lineHeight: 17 },
});
