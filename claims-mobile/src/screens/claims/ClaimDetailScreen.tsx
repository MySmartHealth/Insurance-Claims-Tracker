import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import { statusStyle } from '../../components/ClaimCard';
import { intimationToRow, claimToRow, reimbursementToRow } from './ClaimsListScreen';
import { downloadReimbursementDocument, ReimbursementClaim, ReimbursementDocument } from '../../services/reimbursement';
import { apiErrorMessage } from '../../services/api';
import { viewFile } from '../../utils/files';
import { formatDateShort, formatINR, isZeroAmount, claimStatusText } from '../../utils/format';
import { insurerName } from '../../utils/policies';

const HIDDEN = /^(id|user|member|created_by|updated_by|raw|_)/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/;
const AMOUNT_KEY = /amount|amt|sum_?insured/i;

// Server keys are abbreviated (InsCo, EmpId…); give members readable labels.
const LABELS: Record<string, string> = {
  insco: 'Insurer',
  empid: 'Employee ID',
  cardno: 'Card number',
  policynumber: 'Policy number',
  insuredname: 'Insured name',
  validfrom: 'Valid from',
  validto: 'Valid to',
  claimamount: 'Claim amount',
  reference: 'Reference',
  statuslabel: 'Status',
  statusnote: 'Note from your broker',
  patientname: 'Patient',
  dateofadmission: 'Treatment / admission date',
  dateofdischarge: 'Discharge date',
  insurerclaimnumber: 'Insurer claim no.',
  createdat: 'Sent on',
  updatedat: 'Last updated',
  claimsubtype: 'Claim type',
  hospitalname: 'Hospital',
  illness: 'Illness / diagnosis',
};

const prettyValue = (k: string, v: unknown) => {
  const s = String(v).trim();
  if (ISO_DATE.test(s)) return formatDateShort(s);
  if (AMOUNT_KEY.test(k) && /^\d+(\.\d+)?$/.test(s)) return formatINR(s);
  if (/^(claim_?)?status(_?label)?$/i.test(k)) return claimStatusText(s);
  if (/^(insco|insurance_?co(mpany)?|insurer|payer)$/i.test(k)) return insurerName(s) || s;
  return s;
};

// Internal numeric ids the server leaves at 0 mean "not set": hide them.
const isEmptyValue = (k: string, v: unknown) =>
  v === null || v === undefined || String(v).trim() === '' || (/id$/i.test(k) && String(v).trim() === '0');

const prettyKey = (k: string) =>
  LABELS[k.replace(/[_\s]/g, '').toLowerCase()] ??
  k
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .replace(/\bDOA\b/i, 'Date of admission')
    .replace(/\bDOD\b/i, 'Date of discharge')
    .replace(/^\w/, (c) => c.toUpperCase());

export default function ClaimDetailScreen() {
  const navigation = useNavigation<any>();
  const { claim, kind } = useRoute<any>().params as { claim: any; kind: 'claim' | 'intimation' | 'reimbursement' };
  const row = kind === 'intimation' ? intimationToRow(claim, 0) : kind === 'reimbursement' ? reimbursementToRow(claim) : claimToRow(claim, 0);
  const s = statusStyle(row.status);
  // Reimbursement claims: the status code, note and documents are shown on their own.
  const skip = kind === 'reimbursement' ? /^(status|status_note|documents|patient_id)$/ : /^$/;
  const entries = Object.entries(claim ?? {}).filter(([k, v]) => !HIDDEN.test(k) && !skip.test(k) && !isEmptyValue(k, v) && typeof v !== 'object');
  const docs: ReimbursementDocument[] = kind === 'reimbursement' && Array.isArray(claim?.documents) ? claim.documents : [];
  const [downloading, setDownloading] = useState<string | null>(null);

  const download = async (d: ReimbursementDocument) => {
    setDownloading(String(d.id));
    try {
      const file = await downloadReimbursementDocument((claim as ReimbursementClaim).id, d.id);
      await viewFile(file, (d.file_name || d.label || `document-${d.id}`).replace(/\.[a-z0-9]+$/i, ''));
    } catch (e) {
      Alert.alert('Could not download this document', apiErrorMessage(e, 'Please try again.'));
    } finally {
      setDownloading(null);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Back" onPress={() => navigation.goBack()} hitSlop={12}><Icon name="arrow-left" size={24} /></TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{row.reference}</Text>
        <View style={{ width: 24 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={[styles.statusPill, { backgroundColor: s.bg }]}><Text style={[styles.statusText, { color: s.color }]}>{row.status}</Text></View>
          <Text style={styles.title}>{row.title}</Text>
          {!!row.subtitle && <Text style={styles.subtitle}>{row.subtitle}</Text>}
          {isZeroAmount(row.amount) ? <Text style={styles.amountNone}>Amount not given</Text> : <Text style={styles.amount}>{row.amount}</Text>}
          <Text style={styles.amountLabel}>{kind === 'intimation' ? `${row.mode} intimation` : 'Claimed amount'}</Text>
        </View>

        {kind === 'reimbursement' && !!claim?.status_note && (
          <View style={[styles.noteCard, { borderLeftColor: s.color }]}>
            <Text style={styles.noteLabel}>Note from your broker</Text>
            <Text style={styles.noteText}>{String(claim.status_note)}</Text>
          </View>
        )}

        <Text style={styles.sectionTitle}>Claim information</Text>
        <View style={styles.card}>
          {entries.map(([k, v]) => (
            <View key={k} style={styles.row}>
              <Text style={styles.rowLabel}>{prettyKey(k)}</Text>
              <Text style={styles.rowValue}>{prettyValue(k, v)}</Text>
            </View>
          ))}
          {!entries.length && <Text style={styles.rowLabel}>No further details available.</Text>}
        </View>

        {kind === 'reimbursement' && (
          <>
            <Text style={styles.sectionTitle}>Documents sent</Text>
            <View style={styles.card}>
              {docs.map((d) => (
                <TouchableOpacity key={String(d.id)} style={styles.row} onPress={() => download(d)} disabled={!!downloading}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.docName} numberOfLines={1}>{d.file_name || d.label || 'Document'}</Text>
                    {!!d.label && !!d.file_name && <Text style={styles.docType}>{d.label}</Text>}
                  </View>
                  {downloading === String(d.id) ? <ActivityIndicator color={Colors.primary} /> : <Icon name="download" size={18} color={Colors.accent} />}
                </TouchableOpacity>
              ))}
              {!docs.length && <Text style={styles.rowLabel}>No documents on this claim.</Text>}
            </View>
            <Text style={styles.note}>Your broker files this claim with the insurer and updates its status here. If the insurer needs anything else, they may email you.</Text>
          </>
        )}

        {kind === 'intimation' && (
          <>
            <TouchableOpacity style={styles.uploadCard} onPress={() => navigation.navigate('ReimbursementClaim')} activeOpacity={0.85}>
              <View style={styles.uploadIcon}><Icon name="plus" size={20} color={Colors.white} /></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.uploadTitle}>Paid the bills yourself?</Text>
                <Text style={styles.uploadSub}>Send the bills and documents to Way2Wealth to claim them back.</Text>
              </View>
              <Icon name="chevron-right" size={20} color={Colors.textTertiary} />
            </TouchableOpacity>
            <Text style={styles.note}>Way2Wealth has this notification. For urgent help use Communication & Escalation.</Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.base, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  headerTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace' },
  scroll: { padding: Spacing.lg, paddingBottom: 72 },
  hero: { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.lg, alignItems: 'center', borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  statusPill: { paddingHorizontal: Spacing.md, paddingVertical: 5, borderRadius: Radius.full, marginBottom: Spacing.md },
  statusText: { fontSize: Typography.xs, fontWeight: '700' },
  title: { fontSize: Typography.lg, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, textAlign: 'center', marginTop: 4 },
  amount: { fontSize: Typography.xxxl, fontWeight: '800', color: Colors.textPrimary, marginTop: Spacing.md },
  amountNone: { fontSize: Typography.lg, fontWeight: '700', color: Colors.textSecondary, marginTop: Spacing.md },
  amountLabel: { fontSize: Typography.xs, color: Colors.textTertiary },
  sectionTitle: { fontSize: Typography.md, fontWeight: '800', color: Colors.textPrimary, marginTop: Spacing.xl, marginBottom: Spacing.sm },
  card: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.base, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  rowLabel: { fontSize: Typography.sm, color: Colors.textSecondary, flex: 1 },
  rowValue: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textPrimary, flex: 1.4, textAlign: 'right' },
  note: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: Spacing.base, lineHeight: 17, textAlign: 'center' },
  noteCard: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginTop: Spacing.base, borderWidth: 1, borderColor: Colors.divider, borderLeftWidth: 5 },
  noteLabel: { fontSize: Typography.xs, fontWeight: '700', color: Colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  noteText: { fontSize: Typography.sm, color: Colors.textPrimary, marginTop: 4, lineHeight: 20 },
  docName: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textPrimary },
  docType: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: 2 },
  uploadCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginTop: Spacing.lg, borderWidth: 1, borderColor: Colors.divider, borderLeftWidth: 5, borderLeftColor: Colors.rose, ...Shadow.sm },
  uploadIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.rose, alignItems: 'center', justifyContent: 'center' },
  uploadTitle: { fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary },
  uploadSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
});
