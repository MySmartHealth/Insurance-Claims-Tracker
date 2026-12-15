import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import KeyboardAware from '../../components/KeyboardAware';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/useAuthStore';
import { getProfile, updateProfile, relationLabel } from '../../services/member';
import { logoutSession } from '../../services/auth';
import { unregisterPush } from '../../services/notifications';
import { apiErrorMessage } from '../../services/api';
import { MemberProfile } from '../../types/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Icon from '../../components/Icon';
import ScreenHero from '../../components/ScreenHero';
import { formatDateShort, initials, titleCase } from '../../utils/format';
import { getPushToken } from '../../services/notifications';
import { isHiddenPolicyName, policyDisplayName, sortPolicies } from '../../utils/policies';

export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const reset = useAuthStore((s) => s.reset);
  const dashboard = useAuthStore((s) => s.dashboard);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ EmailId: '', MobileNumber: '', Address: '', Pincode: '' });
  const [pushToken, setPushToken] = useState<string | null>(null);

  useEffect(() => {
    getPushToken().then(setPushToken).catch(() => {});
    getProfile()
      .then((p) => {
        setProfile(p);
        setForm({ EmailId: p.EmailId || '', MobileNumber: p.MobileNumber || '', Address: p.Address || '', Pincode: p.Pincode || '' });
      })
      .catch((e) => setError(apiErrorMessage(e, 'Unable to load member profile.')));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await updateProfile(form);
      setProfile(updated);
      setEditing(false);
      Alert.alert('Profile updated', 'Your contact details have been saved.');
    } catch (e) {
      Alert.alert('Could not save', apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () =>
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => { await unregisterPush(); await logoutSession(); reset(); } },
    ]);

  const name = profile?.Name || dashboard?.member.name || '';
  // One row per unique person across policies
  const people = Object.values(
    (profile?.dependents ?? []).reduce<Record<string, { name: string; relation: string; age: string; policies: string[] }>>((acc, d) => {
      const key = `${d.InsuredName}|${d.RELATIONTXT}`;
      acc[key] = acc[key] ?? { name: d.InsuredName, relation: d.RELATIONTXT, age: d.Age, policies: [] };
      const policy = d.PolicyCategory || d.PolicyTypeName;
      if (!isHiddenPolicyName(policy)) acc[key].policies.push(policyDisplayName({ productName: policy }));
      return acc;
    }, {})
  ).map((p) => ({ ...p, policies: sortPolicies([...new Set(p.policies)], (n) => ({ productName: n })) }));

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScreenHero title="My Profile" subtitle="Personal details, contact & enrolled members" spot="profile" tone="indigo" compact onBack={() => navigation.goBack()} />
      <KeyboardAware>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{initials(name) || '?'}</Text></View>
          <Text style={styles.name}>{titleCase(name)}</Text>
          <Text style={styles.email}>{titleCase(profile?.EntityName || dashboard?.member.entityName || '')}</Text>
        </View>

        {!profile && !error && <ActivityIndicator color={Colors.primary} />}
        {error && <Text style={styles.error}>{error}</Text>}

        {profile && (
          <>
            <View style={styles.infoCard}>
              {[
                { label: 'Employee ID', value: profile.EmpId },
                { label: 'UHID', value: profile.uhid },
                { label: 'Date of birth', value: formatDateShort(profile.DOB) },
                { label: 'Gender', value: titleCase(profile.Gender) },
                { label: 'Enrolment ID', value: profile.enrollmentId?.enrollment_id },
              ].map(({ label, value }) => (
                <View key={label} style={styles.infoRow}>
                  <Text style={styles.infoLabel}>{label}</Text>
                  <Text style={styles.infoValue}>{value || 'Not set'}</Text>
                </View>
              ))}
            </View>

            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Contact details</Text>
              {!editing && <TouchableOpacity onPress={() => setEditing(true)}><Text style={styles.link}>Edit</Text></TouchableOpacity>}
            </View>
            <View style={styles.infoCard}>
              {editing ? (
                <>
                  <Input label="Email" value={form.EmailId} onChangeText={(v) => setForm({ ...form, EmailId: v })} keyboardType="email-address" autoCapitalize="none" />
                  <Input label="Mobile" value={form.MobileNumber} onChangeText={(v) => setForm({ ...form, MobileNumber: v })} keyboardType="phone-pad" />
                  <Input label="Address" value={form.Address} onChangeText={(v) => setForm({ ...form, Address: v })} multiline />
                  <Input label="Pincode" value={form.Pincode} onChangeText={(v) => setForm({ ...form, Pincode: v })} keyboardType="number-pad" />
                  <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
                    <Button label="Cancel" variant="outline" onPress={() => setEditing(false)} style={{ flex: 1 }} />
                    <Button label="Save" onPress={save} loading={saving} style={{ flex: 1 }} />
                  </View>
                </>
              ) : (
                [
                  { label: 'Email', value: profile.EmailId },
                  { label: 'Mobile', value: profile.MobileNumber },
                  { label: 'Address', value: [profile.Address, profile.State, profile.Pincode].filter(Boolean).join(', ') },
                ].map(({ label, value }) => (
                  <View key={label} style={styles.infoRow}>
                    <Text style={styles.infoLabel}>{label}</Text>
                    <Text style={styles.infoValue}>{value || 'Not set'}</Text>
                  </View>
                ))
              )}
            </View>

            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Family & enrolled members</Text>
            </View>
            <View style={styles.infoCard}>
              {people.map((p) => (
                <View key={`${p.name}-${p.relation}`} style={styles.infoRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.memberName}>{titleCase(p.name)}</Text>
                    <Text style={styles.memberMeta}>{relationLabel(p.relation)}{p.age ? ` • ${p.age}y` : ''} · {Array.from(new Set(p.policies)).join(', ')}</Text>
                  </View>
                </View>
              ))}
              {!people.length && <Text style={styles.memberMeta}>No family members added yet.</Text>}
              <Text style={styles.hint}>Family members can be added only during Online enrolment. Outside the enrolment window, contact your HR team.</Text>
            </View>

            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Help & notifications</Text>
            </View>
            <View style={styles.infoCard}>
              <TouchableOpacity style={styles.infoRow} onPress={() => navigation.navigate('Help')}>
                <Text style={styles.infoLabel}>Help & FAQ</Text>
                <Icon name="chevron-right" size={18} color={Colors.textTertiary} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.infoRow} onPress={() => navigation.navigate('Escalation')}>
                <Text style={styles.infoLabel}>Communication & Escalation</Text>
                <Icon name="chevron-right" size={18} color={Colors.textTertiary} />
              </TouchableOpacity>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Claim status alerts</Text>
                <Text style={styles.infoValue}>{pushToken ? 'Push enabled' : 'In-app alerts'}</Text>
              </View>
            </View>
          </>
        )}

        <Button label="Sign Out" onPress={handleLogout} variant="danger" style={styles.logoutBtn} />
      </ScrollView>
      </KeyboardAware>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.base },
  title: { fontSize: Typography.xl, fontWeight: '800', color: Colors.textPrimary },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: 40 },
  avatarContainer: { alignItems: 'center', marginBottom: Spacing.lg },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: Colors.navy, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md, ...Shadow.md },
  avatarText: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.gold },
  name: { fontSize: Typography.xl, fontWeight: '800', color: Colors.textPrimary },
  email: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2 },
  error: { color: Colors.error, textAlign: 'center', marginBottom: Spacing.base },
  infoCard: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider, marginBottom: Spacing.base, ...Shadow.sm },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.base, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  infoLabel: { fontSize: Typography.sm, color: Colors.textSecondary },
  infoValue: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary, flex: 1, textAlign: 'right' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm, marginTop: Spacing.sm },
  sectionTitle: { fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary },
  link: { color: Colors.accent, fontWeight: '700', fontSize: Typography.sm },
  memberName: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  memberMeta: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  hint: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: Spacing.md, lineHeight: 17 },
  logoutBtn: { marginTop: Spacing.lg },
});
