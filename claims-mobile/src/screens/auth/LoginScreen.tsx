import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image, useWindowDimensions } from 'react-native';
import KeyboardAware from '../../components/KeyboardAware';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useAuthStore } from '../../store/useAuthStore';
import { getDashboard } from '../../services/member';
import { loginWithPassword, requestEmailOtp, verifyEmailOtp, AuthResult } from '../../services/auth';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import OrgPicker from '../../components/OrgPicker';
import { HeroCare } from '../../components/Illustrations';
import GlassCard from '../../components/GlassCard';
import { BRAND } from '../../config/brand';

type Mode = 'password' | 'otp';
const EMP_ID_LIKE = /^[A-Z]{1,3}\d{3,}$/i; // e.g. V00396 — not accepted for login (§1.1)

export default function LoginScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [mode, setMode] = useState<Mode>('password');
  const [username, setUsername] = useState<string>(route.params?.username ?? '');
  const [password, setPassword] = useState('');
  const [entity, setEntity] = useState('');
  const [challenge, setChallenge] = useState<{ id: string; masked?: string; resendAt: number } | null>(null);
  const [otp, setOtp] = useState('');
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(false);
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated);
  const setDashboard = useAuthStore((s) => s.setDashboard);
  const setNeedsOnboarding = useAuthStore((s) => s.setNeedsOnboarding);

  useEffect(() => {
    if (route.params?.username) setUsername(route.params.username);
  }, [route.params?.username]);

  useEffect(() => {
    if (!challenge) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [challenge]);

  const finish = async (res: AuthResult) => {
    const onboarding = !!(res.must_change_password || res.must_verify_contact);
    setNeedsOnboarding(onboarding);
    if (!onboarding) setDashboard(await getDashboard());
    setAuthenticated(true);
  };

  const handleError = (error: any, fallback: string) => {
    const data = error?.response?.data;
    if (data?.entity_name && !entity) {
      Alert.alert('Select your organisation', 'This login exists in more than one company. Choose your employer and try again.');
      return;
    }
    Alert.alert('Sign in failed', apiErrorMessage(error, fallback));
  };

  const checkUsername = () => {
    if (!username.trim()) {
      Alert.alert('Required', 'Enter your Portal Login ID, email or mobile number.');
      return false;
    }
    if (EMP_ID_LIKE.test(username.trim()) && !/^\d{10}$/.test(username.trim())) {
      Alert.alert('Use your Portal Login ID', 'Employee ID is not accepted. Sign in with your 6-character Portal Login ID, registered email or mobile number. New here? Tap "Create account".');
      return false;
    }
    return true;
  };

  const handlePassword = async () => {
    if (!checkUsername()) return;
    if (!password) return Alert.alert('Required', 'Enter your password.');
    setLoading(true);
    try {
      await finish(await loginWithPassword(username, password, entity || undefined));
    } catch (error) {
      handleError(error, 'Incorrect login ID or password.');
    } finally {
      setLoading(false);
    }
  };

  const sendCode = async () => {
    if (!checkUsername()) return;
    if (/^\d{10}$/.test(username.trim())) return Alert.alert('Use email or Portal Login ID', 'Email codes are sent for your Portal Login ID or registered email, not a phone number.');
    setLoading(true);
    try {
      const res = await requestEmailOtp(username, entity || undefined);
      if (!res.sent || !res.challenge_id) {
        Alert.alert('Code not sent', res.message || 'If your account has a registered email, a code has been sent.');
        return;
      }
      setChallenge({ id: res.challenge_id, masked: res.masked_email, resendAt: Date.now() + (res.resend_after_seconds ?? 45) * 1000 });
      setOtp('');
    } catch (error) {
      handleError(error, 'Could not send the code.');
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async () => {
    if (!challenge) return;
    if (!/^\d{4,8}$/.test(otp.trim())) return Alert.alert('Enter the code', 'Type the 6-digit code from your email.');
    setLoading(true);
    try {
      await finish(await verifyEmailOtp(challenge.id, otp));
    } catch (error) {
      Alert.alert('Code not accepted', apiErrorMessage(error, 'The code is wrong or has expired. Request a new one.'));
    } finally {
      setLoading(false);
    }
  };

  const resendIn = challenge ? Math.max(0, Math.ceil((challenge.resendAt - now) / 1000)) : 0;
  // On most phones (under ~960dp tall) a smaller header keeps Sign In above the fold.
  const compact = useWindowDimensions().height < 960;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={[styles.blob, { top: -80, right: -60, backgroundColor: Colors.lavender }]} />
      <View style={[styles.blob, { top: 220, left: -90, backgroundColor: Colors.softRose }]} />
      <View style={[styles.blob, { bottom: -40, right: -40, width: 180, height: 180, backgroundColor: Colors.tealLight }]} />
      <KeyboardAware>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={[styles.brandSection, compact && { paddingTop: Spacing.sm, marginBottom: Spacing.base }]}>
            <Image source={require('../../../assets/logo-mark.png')} style={[styles.logoMark, compact && styles.logoMarkCompact]} resizeMode="contain" />
            <Text style={styles.appName}>{BRAND.appName}</Text>
            <Text style={styles.tagline}>Your corporate health benefits, one tap away.</Text>
            <HeroCare width={compact ? 200 : 250} height={compact ? 104 : 140} />
          </View>

          <GlassCard tone="light" intensity={40} style={styles.card} contentStyle={styles.cardInner}>
            <Text style={styles.cardTitle}>Employee sign in</Text>
            <Text style={styles.cardSubtitle}>Sign in with your Portal Login ID, email, or phone. Employee ID is not accepted.</Text>

            <View style={styles.segment}>
              {(['password', 'otp'] as Mode[]).map((m) => (
                <TouchableOpacity key={m} style={[styles.segmentBtn, mode === m && styles.segmentActive]} onPress={() => { setMode(m); setChallenge(null); }}>
                  <Text style={[styles.segmentText, mode === m && styles.segmentTextActive]}>{m === 'password' ? 'Password' : 'Email code'}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input
              label={mode === 'password' ? 'Portal Login ID, email or mobile' : 'Portal Login ID or email'}
              value={username}
              onChangeText={(v) => { setUsername(v); setChallenge(null); }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType={mode === 'otp' ? 'email-address' : 'default'}
              placeholder={mode === 'password' ? 'e.g. AB3CD4 or 9876543210' : 'e.g. AB3CD4 or you@company.com'}
            />
            <OrgPicker value={entity} onChange={setEntity} optional />

            {mode === 'password' ? (
              <>
                <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Enter your password" hint="First time? Your password may be your date of birth as DDMMYYYY." />
                <TouchableOpacity style={styles.forgotPassword} onPress={() => navigation.navigate('ForgotPassword', { username, entity })}>
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </TouchableOpacity>
                <Button label="Sign In" onPress={handlePassword} loading={loading} size="lg" />
              </>
            ) : challenge ? (
              <>
                <Text style={styles.sent}>We emailed a 6-digit code to {challenge.masked || 'your registered email'}. It's valid for 10 minutes.</Text>
                <Input label="Code" value={otp} onChangeText={setOtp} keyboardType="number-pad" maxLength={8} placeholder="123456" />
                <Button label="Verify & sign in" onPress={verifyCode} loading={loading} size="lg" />
                <TouchableOpacity style={styles.resend} onPress={sendCode} disabled={resendIn > 0 || loading}>
                  <Text style={[styles.forgotText, resendIn > 0 && { color: Colors.textTertiary }]}>{resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <Button label="Email me a code" onPress={sendCode} loading={loading} size="lg" />
            )}
          </GlassCard>

          <TouchableOpacity style={styles.signup} onPress={() => navigation.navigate('Signup')}>
            <Text style={styles.signupText}>New employee? <Text style={styles.signupLink}>Create account</Text></Text>
          </TouchableOpacity>
          <Text style={styles.helpText}>Your employer must have enrolled you with {BRAND.broker}. For help contact {BRAND.supportEmail}.</Text>
        </ScrollView>
      </KeyboardAware>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl },
  brandSection: { alignItems: 'center', paddingTop: Spacing.lg, marginBottom: Spacing.lg },
  logoMark: { width: 168, height: 72, marginBottom: Spacing.md },
  logoMarkCompact: { width: 140, height: 60, marginBottom: Spacing.sm },
  appName: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.teal, letterSpacing: -0.5, marginBottom: Spacing.xs },
  tagline: { fontSize: Typography.base, color: Colors.textSecondary },
  card: { borderRadius: Radius.xl, ...Shadow.lg },
  cardInner: { padding: Spacing.xl },
  blob: { position: 'absolute', width: 260, height: 260, borderRadius: 130, opacity: 0.9 },
  cardTitle: { fontSize: Typography.xl, fontWeight: '800', color: Colors.textPrimary },
  cardSubtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 4, marginBottom: Spacing.base, lineHeight: 19 },
  segment: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: Radius.md, padding: 4, marginBottom: Spacing.base },
  segmentBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: Radius.sm },
  segmentActive: { backgroundColor: Colors.white, ...Shadow.xs },
  segmentText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textSecondary },
  segmentTextActive: { color: Colors.primary },
  forgotPassword: { alignSelf: 'flex-end', marginBottom: Spacing.lg, marginTop: -Spacing.xs },
  forgotText: { color: Colors.accent, fontWeight: '700', fontSize: Typography.sm },
  sent: { fontSize: Typography.sm, color: Colors.textSecondary, marginBottom: Spacing.md, lineHeight: 19 },
  resend: { alignSelf: 'center', marginTop: Spacing.md },
  signup: { alignSelf: 'center', marginTop: Spacing.lg, padding: Spacing.sm },
  signupText: { fontSize: Typography.sm, color: Colors.textSecondary },
  signupLink: { color: Colors.rose, fontWeight: '800' },
  helpText: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing.sm, lineHeight: 18, paddingHorizontal: Spacing.md },
});
