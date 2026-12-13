import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity, Alert, Image, Modal, FlatList, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/useAuthStore';
import { login, getDashboard, requestPasswordReset, listCorporates } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Icon from '../../components/Icon';
import { HeroCare } from '../../components/Illustrations';
import GlassCard from '../../components/GlassCard';
import { BRAND } from '../../config/brand';

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [entity, setEntity] = useState('');
  const [needsEntity, setNeedsEntity] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [corporates, setCorporates] = useState<{ id: string; name: string }[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated);
  const setDashboard = useAuthStore((s) => s.setDashboard);

  const openPicker = async () => {
    setPickerOpen(true);
    if (!corporates.length) {
      try {
        setCorporates(await listCorporates());
      } catch (error) {
        Alert.alert('Could not load organisations', apiErrorMessage(error));
      }
    }
  };

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      Alert.alert('Required', 'Enter your mobile number or Portal Login ID and your password.');
      return;
    }
    if (needsEntity && !entity) {
      Alert.alert('Select organisation', 'Choose your employer to continue.');
      return;
    }
    setLoading(true);
    try {
      await login(username, password, needsEntity ? entity : undefined);
      setDashboard(await getDashboard());
      setAuthenticated(true);
    } catch (error: any) {
      const data = error?.response?.data;
      if (data?.entity_name) {
        // This login ID exists in more than one organisation
        setNeedsEntity(true);
        Alert.alert('Select your organisation', 'This account needs you to choose your employer before signing in.');
        openPicker();
      } else {
        Alert.alert('Sign in failed', apiErrorMessage(error, 'Incorrect login ID or password.'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    if (!username.trim()) {
      Alert.alert('Enter your login ID', 'Type your registered email or Portal Login ID above, then tap Forgot password.');
      return;
    }
    try {
      await requestPasswordReset(username);
      Alert.alert('Check your inbox', 'If the account exists, a password reset link has been sent to the registered email.');
    } catch (error) {
      Alert.alert('Could not send reset link', apiErrorMessage(error));
    }
  };

  const visibleCorporates = corporates.filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={[styles.blob, { top: -80, right: -60, backgroundColor: Colors.lavender }]} />
      <View style={[styles.blob, { top: 220, left: -90, backgroundColor: Colors.softRose }]} />
      <View style={[styles.blob, { bottom: -40, right: -40, width: 180, height: 180, backgroundColor: Colors.tealLight }]} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.brandSection}>
            <Image source={require('../../../assets/logo-mark.png')} style={styles.logoMark} resizeMode="contain" />
            <Text style={styles.appName}>{BRAND.appName}</Text>
            <Text style={styles.tagline}>Your corporate health benefits, one tap away.</Text>
            <HeroCare width={250} height={140} />
          </View>

          <GlassCard tone="light" intensity={40} style={styles.card} contentStyle={styles.cardInner}>
            <Text style={styles.cardTitle}>Employee sign in</Text>
            <Text style={styles.cardSubtitle}>Use the login details shared by your HR or broker</Text>

            <Input
              label="Mobile number or Portal Login ID"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="characters"
              autoCorrect={false}
              placeholder="e.g. 9876543210 or AB12CD"
            />
            <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Enter your password" />

            {needsEntity && (
              <View style={styles.pickerField}>
                <Text style={styles.pickerLabel}>ORGANISATION</Text>
                <TouchableOpacity style={styles.pickerBtn} onPress={openPicker}>
                  <Text style={[styles.pickerText, !entity && { color: Colors.textTertiary }]} numberOfLines={1}>
                    {entity || 'Select your employer'}
                  </Text>
                  <Icon name="chevron-down" size={18} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            <TouchableOpacity style={styles.forgotPassword} onPress={handleForgot}>
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            <Button label="Sign In" onPress={handleLogin} loading={loading} size="lg" />
          </GlassCard>

          <Text style={styles.helpText}>
            New employee? Your HR team enrols you and shares a Portal Login ID. For help contact {BRAND.supportEmail}.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={pickerOpen} animationType="slide" onRequestClose={() => setPickerOpen(false)}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHead}>
            <Text style={styles.modalTitle}>Select organisation</Text>
            <TouchableOpacity onPress={() => setPickerOpen(false)} hitSlop={12}>
              <Text style={styles.modalClose}>Close</Text>
            </TouchableOpacity>
          </View>
          <TextInput style={styles.search} placeholder="Search company name" placeholderTextColor={Colors.textTertiary} value={filter} onChangeText={setFilter} autoFocus />
          <FlatList
            data={visibleCorporates}
            keyExtractor={(c) => c.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.row}
                onPress={() => {
                  setEntity(item.name);
                  setPickerOpen(false);
                }}
              >
                <Text style={styles.rowText}>{item.name}</Text>
              </TouchableOpacity>
            )}
            ListEmptyComponent={<Text style={styles.empty}>{corporates.length ? 'No matches' : 'Loading…'}</Text>}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl },
  brandSection: { alignItems: 'center', paddingTop: Spacing.lg, marginBottom: Spacing.lg },
  logoMark: { width: 168, height: 72, marginBottom: Spacing.md },
  appName: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.teal, letterSpacing: -0.5, marginBottom: Spacing.xs },
  tagline: { fontSize: Typography.base, color: Colors.textSecondary },
  card: { borderRadius: Radius.xl, ...Shadow.lg },
  cardInner: { padding: Spacing.xl },
  blob: { position: 'absolute', width: 260, height: 260, borderRadius: 130, opacity: 0.9 },
  cardTitle: { fontSize: Typography.xl, fontWeight: '800', color: Colors.textPrimary },
  cardSubtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 4, marginBottom: Spacing.lg },
  pickerField: { marginBottom: Spacing.base },
  pickerLabel: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm, letterSpacing: 0.6 },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 14, backgroundColor: Colors.white },
  pickerText: { flex: 1, fontSize: Typography.base, color: Colors.textPrimary, marginRight: Spacing.sm },
  forgotPassword: { alignSelf: 'flex-end', marginBottom: Spacing.lg, marginTop: -Spacing.xs },
  forgotText: { color: Colors.accent, fontWeight: '700', fontSize: Typography.sm },
  helpText: { fontSize: Typography.xs, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing.xl, lineHeight: 18, paddingHorizontal: Spacing.md },
  modal: { flex: 1, backgroundColor: Colors.background },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg },
  modalTitle: { fontSize: Typography.lg, fontWeight: '800', color: Colors.textPrimary },
  modalClose: { color: Colors.accent, fontWeight: '700' },
  search: { marginHorizontal: Spacing.lg, marginBottom: Spacing.sm, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 12, fontSize: Typography.base, color: Colors.textPrimary },
  row: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.base, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  rowText: { fontSize: Typography.base, color: Colors.textPrimary },
  empty: { textAlign: 'center', color: Colors.textTertiary, padding: Spacing.xl },
});
