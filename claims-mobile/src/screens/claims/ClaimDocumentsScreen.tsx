import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { listTpaClaims, uploadTpaDocuments, TPA_DOCUMENTS, TpaDocKey, TpaClaim } from '../../services/tpaClaims';
import { apiErrorMessage } from '../../services/api';
import { readablePhotoName, permissionDeniedAlert, shrinkPhoto } from '../../utils/files';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Button from '../../components/Button';
import Icon from '../../components/Icon';
import Spot from '../../components/Spots';
import { formatINR, formatDateShort, titleCase } from '../../utils/format';

interface PickedFile {
  id: string;
  uri: string;
  name: string;
  mimeType: string;
  size: number;
}

const LIMITS = { maxFileMb: 10, maxTotalMb: 25 };

// Step 3 of a TPA claim (§6.4 B): mandatory documents, sent as base64 with the
// web stepper's keys. Files are read from app-private cache only.
export default function ClaimDocumentsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [claim, setClaim] = useState<TpaClaim | null>(route.params?.claim ?? null);
  const [choices, setChoices] = useState<TpaClaim[] | null>(null);
  const [files, setFiles] = useState<Record<string, PickedFile[]>>({});
  const [active, setActive] = useState<TpaDocKey | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (claim) return;
    listTpaClaims()
      .then((d) => setChoices(d.results))
      .catch(() => setChoices([]));
  }, [claim]);

  const all = Object.values(files).flat();
  const totalMb = all.reduce((n, f) => n + f.size, 0) / (1024 * 1024);
  const missing = TPA_DOCUMENTS.filter((d) => !(files[d.key] ?? []).length);

  const add = (key: TpaDocKey, picked: Omit<PickedFile, 'id'>[]) => {
    const ok = picked.filter((p) => {
      if (p.size > LIMITS.maxFileMb * 1024 * 1024) {
        Alert.alert('File too large', `${p.name} is over ${LIMITS.maxFileMb} MB.`);
        return false;
      }
      return true;
    });
    setFiles((prev) => ({ ...prev, [key]: [...(prev[key] ?? []), ...ok.map((p, i) => ({ ...p, id: `${Date.now()}-${i}` }))] }));
    setActive(null);
  };

  const pick = async (key: TpaDocKey, source: 'camera' | 'gallery' | 'file') => {
    if (source === 'file') {
      const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'], multiple: true, copyToCacheDirectory: true });
      if (!res.canceled) add(key, res.assets.map((a) => ({ uri: a.uri, name: a.name, mimeType: a.mimeType || 'application/pdf', size: a.size || 0 })));
      return;
    }
    const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return permissionDeniedAlert(perm.canAskAgain, source === 'camera' ? 'camera' : 'photos', source === 'camera' ? 'photograph documents' : 'attach documents');
    const res = source === 'camera' ? await ImagePicker.launchCameraAsync({ quality: 0.7 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: true });
    if (!res.canceled) add(key, (await Promise.all(res.assets.map(shrinkPhoto))).map((a, i) => ({ uri: a.uri, name: readablePhotoName(a.fileName, a.mimeType || 'image/jpeg', source, i), mimeType: a.mimeType || 'image/jpeg', size: a.fileSize || 0 })));
  };

  const submit = async () => {
    if (!claim) return;
    if (missing.length) {
      const go = await new Promise<boolean>((resolve) =>
        Alert.alert('Some documents missing', `Not attached: ${missing.map((m) => m.label.split(' (')[0]).join(', ')}.\n\nThe TPA may raise a query. Submit anyway?`, [
          { text: 'Add more', style: 'cancel', onPress: () => resolve(false) },
          { text: 'Submit', onPress: () => resolve(true) },
        ])
      );
      if (!go) return;
    }
    if (totalMb > LIMITS.maxTotalMb) return Alert.alert('Too large', `Total size is ${totalMb.toFixed(1)} MB; the limit is ${LIMITS.maxTotalMb} MB. Remove some files or use smaller photos.`);
    setSubmitting(true);
    try {
      const documents = [];
      for (const [key, list] of Object.entries(files)) {
        for (const f of list) {
          const base64 = await FileSystem.readAsStringAsync(f.uri, { encoding: FileSystem.EncodingType.Base64 });
          documents.push({ doc_key: key as TpaDocKey, file_name: f.name, base64 });
        }
      }
      const res = await uploadTpaDocuments({ provider_code: claim.provider_code, record_id: claim.id, claim_number: claim.tpa_claim_number, documents });
      if (res && res.success === false) {
        Alert.alert('Not accepted by the TPA', 'The TPA did not accept the upload. Try again, or contact your broker.');
        return;
      }
      // remove temporary copies (§13)
      await Promise.all(all.map((f) => FileSystem.deleteAsync(f.uri, { idempotent: true }).catch(() => {})));
      Alert.alert('Documents submitted', `${documents.length} file${documents.length === 1 ? '' : 's'} sent to the TPA for claim ${claim.tpa_claim_number}.`, [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert('Upload failed', apiErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={() => navigation.goBack()} style={styles.closeBtn}><Text style={styles.closeBtnText}>✕</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Claim documents</Text>
        <View style={{ width: 36 }} />
      </View>

      {!claim ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={{ alignItems: 'center' }}><Spot name="upload" size={120} /></View>
          <Text style={styles.h1}>Which claim are these for?</Text>
          <Text style={styles.sub}>Documents are attached to a claim registered with the TPA.</Text>
          {!choices && <ActivityIndicator color={Colors.primary} />}
          {choices?.map((c) => (
            <TouchableOpacity key={c.id} style={styles.choice} onPress={() => setClaim(c)}>
              <View style={{ flex: 1 }}>
                <Text style={styles.choiceRef}>{c.tpa_claim_number}</Text>
                <Text style={styles.choiceName}>{titleCase(c.patient_name)} · {titleCase(c.hospital_name)}</Text>
                <Text style={styles.choiceMeta}>{formatDateShort(c.date_of_admission)} · {formatINR(c.claim_amount)}</Text>
              </View>
              <Icon name="chevron-right" size={20} color={Colors.textTertiary} />
            </TouchableOpacity>
          ))}
          {choices && !choices.length && (
            <>
              <Text style={styles.sub}>You have no claims registered with the TPA. To claim bills you paid yourself, send them to Way2Wealth.</Text>
              <Button label="Claim reimbursement" onPress={() => navigation.replace('ReimbursementClaim')} />
            </>
          )}
        </ScrollView>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.claimBar}>
              <Text style={styles.choiceRef}>{claim.tpa_claim_number}</Text>
              <Text style={styles.choiceName}>{titleCase(claim.patient_name)} · {formatINR(claim.claim_amount)}</Text>
            </View>
            <Text style={styles.sub}>Attach each document. PDF, JPG or PNG, up to {LIMITS.maxFileMb} MB each, {LIMITS.maxTotalMb} MB in total.</Text>
            {TPA_DOCUMENTS.map((d) => {
              const list = files[d.key] ?? [];
              return (
                <View key={d.key} style={[styles.docCard, list.length > 0 && styles.docCardDone]}>
                  <View style={styles.docHead}>
                    <View style={[styles.check, list.length > 0 && styles.checkDone]}>{list.length > 0 && <Text style={styles.checkMark}>✓</Text>}</View>
                    <Text style={styles.docLabel}>{d.label}</Text>
                    <TouchableOpacity onPress={() => setActive(active === d.key ? null : d.key)}><Text style={styles.link}>{list.length ? 'Add more' : 'Attach'}</Text></TouchableOpacity>
                  </View>
                  {active === d.key && (
                    <View style={styles.sources}>
                      {([['camera', 'Camera'], ['gallery', 'Gallery'], ['file', 'PDF / file']] as const).map(([k, label]) => (
                        <TouchableOpacity key={k} style={styles.source} onPress={() => pick(d.key, k)}>
                          <Text style={styles.sourceText}>{label}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                  {list.map((f) => (
                    <View key={f.id} style={styles.fileRow}>
                      {f.mimeType.startsWith('image/') ? <Image source={{ uri: f.uri }} style={styles.thumb} /> : <View style={[styles.thumb, styles.pdf]}><Text style={styles.pdfText}>PDF</Text></View>}
                      <Text style={styles.fileName} numberOfLines={1}>{f.name}</Text>
                      <TouchableOpacity onPress={() => setFiles((p) => ({ ...p, [d.key]: (p[d.key] ?? []).filter((x) => x.id !== f.id) }))} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Remove ${f.name}`}><Text style={styles.remove}>✕</Text></TouchableOpacity>
                    </View>
                  ))}
                </View>
              );
            })}
          </ScrollView>
          <View style={styles.footer}>
            <Text style={styles.footerMeta}>{all.length} file{all.length === 1 ? '' : 's'} · {totalMb.toFixed(1)} MB</Text>
            <Button label="Submit to TPA" onPress={submit} loading={submitting} disabled={!all.length} style={{ flex: 1 }} />
          </View>
        </>
      )}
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
  h1: { fontSize: Typography.xl, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  sub: { fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 20, marginVertical: Spacing.md },
  choice: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.divider, borderLeftWidth: 5, borderLeftColor: Colors.rose, ...Shadow.sm },
  choiceRef: { fontSize: Typography.xs, fontWeight: '700', color: Colors.accent, fontFamily: 'monospace' },
  choiceName: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary, marginTop: 2 },
  choiceMeta: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  claimBar: { backgroundColor: Colors.lavender, borderRadius: Radius.md, padding: Spacing.md },
  docCard: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.divider, ...Shadow.xs },
  docCardDone: { borderColor: Colors.success },
  docHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  checkDone: { backgroundColor: Colors.success, borderColor: Colors.success },
  checkMark: { color: Colors.white, fontSize: 11, fontWeight: '800' },
  docLabel: { flex: 1, fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary },
  link: { color: Colors.rose, fontWeight: '800', fontSize: Typography.sm },
  sources: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  source: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: Radius.md, backgroundColor: Colors.lavender },
  sourceText: { fontSize: Typography.xs, fontWeight: '700', color: Colors.primary },
  fileRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginTop: Spacing.sm },
  thumb: { width: 36, height: 36, borderRadius: Radius.sm, backgroundColor: Colors.surface },
  pdf: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.softRose },
  pdfText: { fontSize: 10, fontWeight: '800', color: Colors.rose },
  fileName: { flex: 1, fontSize: Typography.xs, color: Colors.textSecondary },
  remove: { color: Colors.textTertiary, fontSize: Typography.base },
  footer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.base, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.divider },
  footerMeta: { fontSize: Typography.xs, color: Colors.textTertiary },
});
