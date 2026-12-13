import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { requestPasswordReset, confirmPasswordReset } from '../../services/auth';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import OrgPicker from '../../components/OrgPicker';
import ScreenHero from '../../components/ScreenHero';

// Reset by OTP (§5.4): request sends a 6-digit code to the registered email
// (mobile as fallback); confirm sets the new password.
export default function ForgotPasswordScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [username, setUsername] = useState<string>(route.params?.username ?? '');
  const [entity, setEntity] = useState<string>(route.params?.entity ?? '');
  const [sent, setSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [loading, setLoading] = useState(false);

  const request = async () => {
    if (!username.trim()) return Alert.alert('Required', 'Enter your registered email, mobile or Portal Login ID.');
    setLoading(true);
    try {
      await requestPasswordReset(username, entity || undefined);
      setSent(true);
    } catch (e) {
      Alert.alert('Could not send code', apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const confirm = async () => {
    if (!/^\d{4,8}$/.test(otp.trim())) return Alert.alert('Code', 'Enter the 6-digit code you received.');
    if (pw.length < 8) return Alert.alert('Password', 'Use at least 8 characters.');
    if (pw !== pw2) return Alert.alert('Password', 'The passwords do not match.');
    setLoading(true);
    try {
      const res = await confirmPasswordReset(username, otp, pw, entity || undefined);
      Alert.alert('Password changed', res?.message || 'You can now sign in with your new password.', [{ text: 'Sign in', onPress: () => navigation.navigate('Auth', { username }) }]);
    } catch (e) {
      Alert.alert('Could not reset', apiErrorMessage(e, 'The code is wrong or has expired.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <ScreenHero title="Reset password" subtitle="We'll send a one-time code to your registered email" spot="support" tone="sapphire" compact onBack={() => navigation.goBack()} style={{ marginHorizontal: 0 }} />
          <View style={styles.card}>
            <Input label="Email, mobile or Portal Login ID" value={username} onChangeText={(v) => { setUsername(v); setSent(false); }} autoCapitalize="none" autoCorrect={false} hint="Email is the most reliable option" />
            <OrgPicker value={entity} onChange={setEntity} optional />
            {!sent ? (
              <Button label="Send reset code" onPress={request} loading={loading} size="lg" />
            ) : (
              <>
                <Text style={styles.sent}>If the account exists, a 6-digit code has been sent to its registered email (or mobile). It's valid for 10 minutes.</Text>
                <Input label="Code" value={otp} onChangeText={setOtp} keyboardType="number-pad" maxLength={8} placeholder="123456" />
                <Input label="New password" value={pw} onChangeText={setPw} secureTextEntry hint="At least 8 characters" />
                <Input label="Confirm new password" value={pw2} onChangeText={setPw2} secureTextEntry />
                <Button label="Set new password" onPress={confirm} loading={loading} size="lg" />
                <Button label="Send a new code" variant="ghost" onPress={request} style={{ marginTop: Spacing.sm }} />
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl },
  card: { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.lg, borderWidth: 1, borderColor: Colors.divider, ...Shadow.md },
  sent: { fontSize: Typography.sm, color: Colors.textSecondary, marginBottom: Spacing.md, lineHeight: 19 },
});
