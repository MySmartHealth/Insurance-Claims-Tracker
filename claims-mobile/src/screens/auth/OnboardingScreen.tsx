import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/useAuthStore';
import { getOnboardingStatus, sendOnboardingEmailOtp, completeOnboarding, logoutSession } from '../../services/auth';
import { getDashboard } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import ScreenHero from '../../components/ScreenHero';

// First-login onboarding (§5.3): set a permanent password and confirm email /
// phone. A changed email needs the emailed code; an unchanged one does not.
export default function OnboardingScreen() {
  const setNeedsOnboarding = useAuthStore((s) => s.setNeedsOnboarding);
  const setDashboard = useAuthStore((s) => s.setDashboard);
  const reset = useAuthStore((s) => s.reset);
  const [loaded, setLoaded] = useState(false);
  const [originalEmail, setOriginalEmail] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getOnboardingStatus()
      .then((s: any) => {
        const e = s?.email || s?.registered_email || s?.contact?.email || '';
        const p = s?.phone || s?.registered_phone || s?.contact?.phone || '';
        setOriginalEmail(e);
        setEmail(e);
        setPhone(p);
        if (s && s.must_change_password === false && s.must_verify_contact === false) finish();
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const emailChanged = email.trim().toLowerCase() !== originalEmail.trim().toLowerCase();

  const finish = async () => {
    try {
      setDashboard(await getDashboard());
    } catch {}
    setNeedsOnboarding(false);
  };

  const sendCode = async () => {
    try {
      await sendOnboardingEmailOtp(email, phone);
      setOtpSent(true);
    } catch (e) {
      Alert.alert('Could not send code', apiErrorMessage(e));
    }
  };

  const submit = async () => {
    if (pw.length < 8) return Alert.alert('Password', 'Use at least 8 characters.');
    if (pw !== pw2) return Alert.alert('Password', 'The passwords do not match.');
    if (!/\S+@\S+\.\S+/.test(email)) return Alert.alert('Email', 'Enter a valid email address.');
    if (!/^(\+?91)?\d{10}$/.test(phone.replace(/\s/g, ''))) return Alert.alert('Mobile', 'Enter a 10-digit mobile number.');
    if (emailChanged && !otp.trim()) return Alert.alert('Verify email', 'Tap "Send code" and enter the code sent to your new email.');
    setSaving(true);
    try {
      await completeOnboarding({ new_password: pw, confirm_password: pw2, email, phone: phone.replace(/\s/g, ''), otp: emailChanged ? otp : undefined });
      await finish();
    } catch (e) {
      Alert.alert('Could not finish setup', apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <ScreenHero title="Finish setting up" subtitle="Choose a password and confirm your contact details" spot="profile" tone="indigo" compact style={{ marginHorizontal: 0 }} />
          {!loaded ? (
            <ActivityIndicator color={Colors.primary} style={{ marginTop: Spacing.xl }} />
          ) : (
            <View style={styles.card}>
              <Input label="New password" value={pw} onChangeText={setPw} secureTextEntry hint="At least 8 characters" />
              <Input label="Confirm password" value={pw2} onChangeText={setPw2} secureTextEntry />
              <Input label="Email" value={email} onChangeText={(v) => { setEmail(v); setOtpSent(false); setOtp(''); }} keyboardType="email-address" autoCapitalize="none" />
              <Input label="Mobile" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              {emailChanged && (
                <>
                  <Text style={styles.note}>You changed your email, so we need to verify it.</Text>
                  {otpSent && <Input label="Code from email" value={otp} onChangeText={setOtp} keyboardType="number-pad" maxLength={8} />}
                  <Button label={otpSent ? 'Send a new code' : 'Send code'} variant="secondary" onPress={sendCode} style={{ marginBottom: Spacing.base }} />
                </>
              )}
              <Button label="Save and continue" onPress={submit} loading={saving} size="lg" />
              <Button label="Sign out" variant="ghost" onPress={async () => { await logoutSession(); reset(); }} style={{ marginTop: Spacing.sm }} />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl },
  card: { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.divider, ...Shadow.md },
  note: { fontSize: Typography.xs, color: Colors.textSecondary, marginBottom: Spacing.sm },
});
