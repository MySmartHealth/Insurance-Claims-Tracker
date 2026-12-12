import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useAuthStore, primaryPolicy } from '../../store/useAuthStore';
import { submitClaimPacket, DOCUMENT_TYPES, DocumentType, UPLOAD_LIMITS, relationLabel } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Icon from '../../components/Icon';
import { formatINR, titleCase, todayISO } from '../../utils/format';

interface PickedFile {
  id: string;
  uri: string;
  name: string;
  mimeType: string;
  size: number;
  type: DocumentType;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const nextType = (used: DocumentType[]): DocumentType => DOCUMENT_TYPES.find((t) => !used.includes(t.value))?.value ?? 'other';

// Reimbursement packet: bills and documents for a claim, sent to the TPA.
export default function ClaimDocumentsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const seed = route.params?.claim ?? {};
  const dashboard = useAuthStore((s) => s.dashboard);
  const policies = useMemo(() => (dashboard?.policies ?? []).filter((p) => !/gpa|accident/i.test(p.policy.productName)), [dashboard]);
  const main = primaryPolicy(dashboard);

  const [policyNo, setPolicyNo] = useState<string | undefined>(route.params?.policyNumber ?? seed.PolicyNumber ?? main?.policy.policyNumber);
  const policy = policies.find((p) => p.policy.policyNumber === policyNo) ?? policies[0];
  const members = policy?.beneficiaries ?? [];
  const [memberId, setMemberId] = useState<number | undefined>();
  const member = members.find((m) => m.id === memberId) ?? members.find((m) => m.InsuredName === seed.InsuredName) ?? members[0];

  const [hospital, setHospital] = useState<string>(seed.HospitalName ?? '');
  const [diagnosis, setDiagnosis] = useState<string>(seed.Illness ?? '');
  const [doa, setDoa] = useState<string>(seed.DOA ?? todayISO());
  const [dod, setDod] = useState<string>(seed.DOD ?? '');
  const [amount, setAmount] = useState<string>(seed.ClaimAmount ? String(seed.ClaimAmount) : '');
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const totalMb = files.reduce((n, f) => n + f.size, 0) / (1024 * 1024);
  const hasBill = files.some((f) => f.type === 'hospital_bills' || f.type === 'pharmacy_bills');
  const valid = !!policy && !!member && hospital.trim().length > 2 && diagnosis.trim().length > 2 && DATE_RE.test(doa) && (!dod || DATE_RE.test(dod)) && parseFloat(amount) > 0 && files.length > 0 && hasBill && totalMb <= UPLOAD_LIMITS.maxTotalMb;

  const addFiles = (picked: { uri: string; name: string; mimeType: string; size: number }[]) => {
    setFiles((prev) => {
      const next = [...prev];
      for (const p of picked) {
        if (next.length >= UPLOAD_LIMITS.maxFiles) break;
        if (p.size > UPLOAD_LIMITS.maxFileMb * 1024 * 1024) {
          Alert.alert('File too large', `${p.name} is over ${UPLOAD_LIMITS.maxFileMb} MB.`);
          continue;
        }
        next.push({ id: `${Date.now()}-${next.length}`, ...p, type: nextType(next.map((f) => f.type)) });
      }
      return next;
    });
  };

  const pickFromGallery = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert('Permission needed', 'Allow photo access to attach bills.');
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true, selectionLimit: UPLOAD_LIMITS.maxFiles });
    if (!res.canceled) addFiles(res.assets.map((a, i) => ({ uri: a.uri, name: a.fileName || `photo-${Date.now()}-${i}.jpg`, mimeType: a.mimeType || 'image/jpeg', size: a.fileSize || 0 })));
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return Alert.alert('Permission needed', 'Allow camera access to photograph bills.');
    const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!res.canceled) addFiles(res.assets.map((a) => ({ uri: a.uri, name: a.fileName || `photo-${Date.now()}.jpg`, mimeType: a.mimeType || 'image/jpeg', size: a.fileSize || 0 })));
  };

  const pickPdf = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], multiple: true, copyToCacheDirectory: true });
    if (!res.canceled) addFiles(res.assets.map((a) => ({ uri: a.uri, name: a.name, mimeType: a.mimeType || 'application/pdf', size: a.size || 0 })));
  };

  const cycleType = (id: string) =>
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, type: DOCUMENT_TYPES[(DOCUMENT_TYPES.findIndex((t) => t.value === f.type) + 1) % DOCUMENT_TYPES.length].value } : f)));

  const submit = async () => {
    if (!policy || !member) return;
    setSubmitting(true);
    try {
      const res = await submitClaimPacket({
        policyNumber: policy.policy.policyNumber,
        patientId: member.id,
        hospitalName: hospital,
        admissionDate: doa,
        dischargeDate: dod || undefined,
        diagnosis,
        amount: parseFloat(amount),
        files: files.map((f) => ({ uri: f.uri, name: f.name, mimeType: f.mimeType, type: f.type })),
      });
      const ref = res?.claim?.claim_number || res?.claim?.id || res?.id;
      Alert.alert('Documents submitted', `${files.length} file${files.length === 1 ? '' : 's'} sent to the TPA${ref ? ` (ref ${ref})` : ''}. You can track the claim under Claims.`, [
        { text: 'View Claims', onPress: () => navigation.navigate('Main', { screen: 'Claims' }) },
      ]);
    } catch (error: any) {
      if (error?.response?.status === 409) Alert.alert('Already submitted', 'A claim with these details already exists. Check Claims for its status.');
      else Alert.alert('Could not submit', apiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}><Text style={styles.closeBtnText}>✕</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Submit Claim Documents</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={styles.stepTitle}>Reimbursement packet</Text>
        <Text style={styles.stepSubtitle}>Add your bills and documents. PDF, JPG or PNG, up to {UPLOAD_LIMITS.maxFileMb} MB each and {UPLOAD_LIMITS.maxFiles} files.</Text>

        <Text style={styles.fieldLabel}>POLICY & MEMBER</Text>
        <View style={styles.chipRow}>
          {policies.map((p) => {
            const active = p.policy.policyNumber === policy?.policy.policyNumber;
            return (
              <TouchableOpacity key={p.policy.policyNumber} style={[styles.chip, active && styles.chipActive]} onPress={() => { setPolicyNo(p.policy.policyNumber); setMemberId(undefined); }}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{p.policy.productName}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <View style={[styles.chipRow, { marginBottom: Spacing.lg }]}>
          {members.map((m) => {
            const active = m.id === member?.id;
            return (
              <TouchableOpacity key={m.id} style={[styles.chip, active && styles.chipActiveRose]} onPress={() => setMemberId(m.id)}>
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{relationLabel(m.RELATIONTXT)} ({titleCase(m.InsuredName).split(' ')[0]})</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Input label="Hospital or clinic" value={hospital} onChangeText={setHospital} placeholder="Where were you treated?" />
        <Input label="Illness / diagnosis" value={diagnosis} onChangeText={setDiagnosis} placeholder="e.g. Dengue fever" />
        <Input label="Date of admission / treatment" value={doa} onChangeText={setDoa} placeholder="YYYY-MM-DD" />
        <Input label="Date of discharge (optional)" value={dod} onChangeText={setDod} placeholder="YYYY-MM-DD" hint="Leave blank for OPD" />
        <Input label="Amount claimed (₹)" value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="Total of the bills attached" />

        <Text style={styles.fieldLabel}>DOCUMENTS</Text>
        <View style={styles.uploadRow}>
          {[
            { label: 'Camera', icon: 'plus' as const, onPress: takePhoto },
            { label: 'Gallery', icon: 'card' as const, onPress: pickFromGallery },
            { label: 'PDF / files', icon: 'file' as const, onPress: pickPdf },
          ].map((b) => (
            <TouchableOpacity key={b.label} style={styles.uploadBtn} onPress={b.onPress}>
              <View style={styles.uploadIcon}><Icon name={b.icon} size={20} color={Colors.white} /></View>
              <Text style={styles.uploadLabel}>{b.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {files.length > 0 ? (
          <View style={styles.docList}>
            <Text style={styles.docListTitle}>{files.length} file{files.length === 1 ? '' : 's'} · {totalMb.toFixed(1)} MB · tap a label to change the document type</Text>
            {files.map((f) => {
              const t = DOCUMENT_TYPES.find((d) => d.value === f.type)!;
              return (
                <View key={f.id} style={styles.docRow}>
                  {f.mimeType.startsWith('image/') ? <Image source={{ uri: f.uri }} style={styles.thumb} /> : <View style={[styles.thumb, styles.pdfThumb]}><Text style={styles.pdfText}>PDF</Text></View>}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.docName} numberOfLines={1}>{f.name}</Text>
                    <TouchableOpacity onPress={() => cycleType(f.id)} style={styles.typePill}>
                      <Text style={styles.typeText}>{t.label}</Text>
                      <Icon name="chevron-down" size={14} color={Colors.primary} />
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity onPress={() => setFiles((p) => p.filter((x) => x.id !== f.id))} hitSlop={10}><Text style={styles.remove}>✕</Text></TouchableOpacity>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={styles.hint}>Add at least one bill (hospital bill or pharmacy bill).</Text>
        )}

        <View style={styles.checklist}>
          <Text style={styles.checklistTitle}>Document checklist</Text>
          {DOCUMENT_TYPES.filter((d) => d.value !== 'other').map((d) => {
            const have = files.some((f) => f.type === d.value);
            return (
              <View key={d.value} style={styles.checkRow}>
                <View style={[styles.checkDot, have && styles.checkDotDone]}>{have && <Text style={styles.checkMark}>✓</Text>}</View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.checkLabel, have && { color: Colors.textTertiary }]}>{d.label}</Text>
                  <Text style={styles.checkHint}>{d.hint}</Text>
                </View>
              </View>
            );
          })}
        </View>
        {!!amount && parseFloat(amount) > 0 && <Text style={styles.total}>Claiming {formatINR(parseFloat(amount))}</Text>}
      </ScrollView>

      <View style={styles.footer}>
        <Button label="Submit to TPA" onPress={submit} loading={submitting} disabled={!valid} style={{ flex: 1 }} />
      </View>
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
  stepTitle: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  stepSubtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 4, marginBottom: Spacing.lg, lineHeight: 20 },
  fieldLabel: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.sm },
  chip: { paddingHorizontal: Spacing.base, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  chipActiveRose: { backgroundColor: Colors.rose, borderColor: Colors.rose },
  chipText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  uploadRow: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.base },
  uploadBtn: { flex: 1, alignItems: 'center', backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md, borderWidth: 1, borderColor: Colors.divider, ...Shadow.xs },
  uploadIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  uploadLabel: { fontSize: Typography.xs, fontWeight: '700', color: Colors.textPrimary },
  docList: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md, borderWidth: 1, borderColor: Colors.divider, marginBottom: Spacing.base },
  docListTitle: { fontSize: Typography.xs, color: Colors.textTertiary, marginBottom: Spacing.sm },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.divider },
  thumb: { width: 44, height: 44, borderRadius: Radius.sm, backgroundColor: Colors.surface },
  pdfThumb: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.softRose },
  pdfText: { fontSize: 11, fontWeight: '800', color: Colors.rose },
  docName: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textPrimary },
  typePill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: Colors.lavender, borderRadius: Radius.full, paddingHorizontal: Spacing.sm, paddingVertical: 3, marginTop: 4 },
  typeText: { fontSize: Typography.xs, fontWeight: '700', color: Colors.primary },
  remove: { color: Colors.textTertiary, fontSize: Typography.md, paddingHorizontal: 4 },
  hint: { fontSize: Typography.xs, color: Colors.rose, marginBottom: Spacing.base },
  checklist: { backgroundColor: Colors.lavender, borderRadius: Radius.lg, padding: Spacing.base },
  checklistTitle: { fontSize: Typography.sm, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.sm },
  checkRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start', marginBottom: Spacing.sm },
  checkDot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: Colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkDotDone: { backgroundColor: Colors.primary },
  checkMark: { color: Colors.white, fontSize: 11, fontWeight: '800' },
  checkLabel: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textPrimary },
  checkHint: { fontSize: Typography.xs, color: Colors.textSecondary },
  total: { marginTop: Spacing.base, fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  footer: { flexDirection: 'row', padding: Spacing.base, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.divider },
});
