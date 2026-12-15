import React, { useCallback, useState } from 'react';
import { View, StyleSheet, FlatList, Text, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { getClaims, getClaimIntimations } from '../../services/member';
import { listTpaClaims, stepLabel, TpaClaim } from '../../services/tpaClaims';
import { listReimbursementClaims, reimbursementStatusText, ReimbursementClaim, peekReimbursementDraft, reimbursementDraftOwner } from '../../services/reimbursement';
import { useAuthStore } from '../../store/useAuthStore';
import { apiErrorMessage } from '../../services/api';
import { notifyStatusChanges } from '../../services/notifications';
import { ApiClaim, ClaimIntimation } from '../../types/api';
import ClaimCard, { ClaimRow } from '../../components/ClaimCard';
import Icon from '../../components/Icon';
import ScreenHero from '../../components/ScreenHero';
import { EmptyClaims } from '../../components/Illustrations';
import { Colors, Spacing, Typography, Radius, Glass, Shadow } from '../../theme';
import { formatINR, formatDateShort, titleCase } from '../../utils/format';

const pick = (obj: any, keys: string[], fallback = '') => {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v);
  }
  return fallback;
};

export const tpaToRow = (c: TpaClaim): ClaimRow => ({
  key: `tpa-${c.id}`,
  reference: c.tpa_claim_number || `Record ${c.id}`,
  mode: /reimb/i.test(String(c.claim_type)) ? 'Reimbursement' : 'Cashless',
  status: c.status || stepLabel(c.current_step),
  title: titleCase(c.patient_name || 'Claim'),
  subtitle: [titleCase(c.hospital_name || ''), c.date_of_admission].filter(Boolean).join(' · '),
  amount: formatINR(c.claim_amount ?? 0),
  raw: c,
  kind: 'tpa',
});

export const reimbursementToRow = (c: ReimbursementClaim): ClaimRow => ({
  key: `rc-${c.id}`,
  reference: c.reference || `Claim ${c.id}`,
  mode: 'Reimbursement',
  status: reimbursementStatusText(c),
  title: titleCase(c.patient_name || 'Reimbursement claim'),
  subtitle: [titleCase(c.hospital_name || ''), c.date_of_admission ? formatDateShort(c.date_of_admission) : ''].filter(Boolean).join(' · '),
  amount: formatINR(c.claim_amount ?? 0),
  raw: c,
  kind: 'reimbursement',
});

export const intimationToRow = (c: ClaimIntimation, i: number): ClaimRow => ({
  key: `int-${c.id ?? i}`,
  reference: c.id ? `INT-${c.id}` : `Intimation ${i + 1}`,
  mode: 'Broker notification',
  status: pick(c, ['status', 'Status'], 'Intimated'),
  title: titleCase(pick(c, ['InsuredName', 'insured_name', 'member_name'], 'Claim intimation')),
  subtitle: [pick(c, ['HospitalName']), pick(c, ['Illness'])].filter(Boolean).join(' · '),
  amount: formatINR(c.ClaimAmount ?? 0),
  raw: c,
  kind: 'intimation',
});

export const claimToRow = (c: ApiClaim, i: number): ClaimRow => ({
  key: `clm-${c.id ?? pick(c, ['ClaimNo', 'claimNo', 'claim_number'], String(i))}`,
  reference: pick(c, ['ClaimNo', 'claimNo', 'claim_number', 'ClaimNumber'], `Claim ${i + 1}`),
  mode: pick(c, ['ClaimType', 'claimType', 'claim_type'], 'Claim'),
  status: pick(c, ['ClaimStatus', 'Status', 'status'], 'In process'),
  title: titleCase(pick(c, ['InsuredName', 'PatientName', 'patient_name', 'member_name'], 'Claim')),
  subtitle: [pick(c, ['HospitalName', 'hospitalName', 'hospital_name']), pick(c, ['Diagnosis', 'Illness', 'diagnosis'])].filter(Boolean).join(' · '),
  amount: formatINR(pick(c, ['ClaimedAmount', 'ClaimAmount', 'claimed_amount', 'ApprovedAmount'], '0')),
  raw: c,
  kind: 'claim',
});

export default function ClaimsListScreen() {
  const navigation = useNavigation<any>();
  const [rows, setRows] = useState<ClaimRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [partial, setPartial] = useState(false);
  const [draft, setDraft] = useState<{ hospital: string; files: number } | null>(null);
  const owner = reimbursementDraftOwner(useAuthStore((st) => st.dashboard?.member));

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Each source can fail on its own. A 403/404 means the tenant doesn't use it; anything
      // else (offline, 5xx) is a real gap, so say the list may be incomplete instead of hiding it.
      let failed = 0;
      let lastError: unknown = null;
      const soft = <T,>(p: Promise<{ results: T[] }>) =>
        p.catch((e: any) => {
          const s = e?.response?.status;
          if (s !== 403 && s !== 404) { failed += 1; lastError = e; }
          return { results: [] as T[] };
        });
      const [tpa, reimbursements, claims, intimations] = await Promise.all([
        soft<TpaClaim>(listTpaClaims()),
        soft<ReimbursementClaim>(listReimbursementClaims()),
        soft<ApiClaim>(getClaims()),
        soft<ClaimIntimation>(getClaimIntimations()),
      ]);
      if (failed === 4) throw lastError;
      setPartial(failed > 0);
      // TPA claims (canonical) first, then bills sent to the broker, then insurer history, then legacy broker notifications
      const next = [...tpa.results.map(tpaToRow), ...reimbursements.results.map(reimbursementToRow), ...claims.results.map(claimToRow), ...intimations.results.map(intimationToRow).reverse()];
      setRows(next);
      // Local notification for any status that changed since the user last looked
      notifyStatusChanges(next.map((r) => ({ key: r.key, reference: r.reference, status: r.status, title: r.title }))).catch(() => {});
    } catch (e) {
      setError(apiErrorMessage(e, 'Unable to load claims.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
      peekReimbursementDraft(owner).then(setDraft);
    }, [load, owner])
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <ScreenHero title="Claims Center" subtitle="Intimate new claims or track status" spot="claims" tone="indigo" compact style={{ marginHorizontal: 0, marginTop: 0, marginBottom: 0 }} />
        <View style={styles.segment}>
          <View style={[styles.segmentBtn, styles.segmentActive]}>
            <Text style={[styles.segmentText, styles.segmentTextActive]}>Track Claims ({rows.length})</Text>
          </View>
          <TouchableOpacity style={styles.segmentBtn} onPress={() => navigation.navigate('NewClaim')}>
            <Icon name="plus" size={16} color={Colors.rose} />
            <Text style={[styles.segmentText, { color: Colors.rose }]}>Intimate Claim</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        renderItem={({ item }) => <ClaimCard row={item} onPress={() => (item.kind === 'tpa' ? navigation.navigate('TpaClaim', { recordId: item.raw.id }) : navigation.navigate('ClaimDetail', { claim: item.raw, kind: item.kind }))} />}
        ListHeaderComponent={
          <>
          {partial && !loading && (
            <TouchableOpacity style={styles.partial} onPress={load} accessibilityRole="button">
              <Text style={styles.partialText}>Some claims couldn't be loaded, so this list may be incomplete. Tap to retry.</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.reimburse} onPress={() => navigation.navigate('ReimbursementClaim')} activeOpacity={0.85}>
            <View style={styles.reimburseIcon}><Icon name="file" size={20} color={Colors.white} /></View>
            <View style={{ flex: 1 }}>
              {draft ? (
                <>
                  <Text style={styles.reimburseTitle}>Finish your reimbursement claim</Text>
                  <Text style={styles.reimburseSub}>Not sent yet{draft.hospital ? ` · ${draft.hospital}` : ''}{draft.files ? ` · ${draft.files} document${draft.files === 1 ? '' : 's'}` : ''}</Text>
                </>
              ) : (
                <>
                  <Text style={styles.reimburseTitle}>Paid yourself? Claim reimbursement</Text>
                  <Text style={styles.reimburseSub}>Send your bills; your broker files the claim with the insurer</Text>
                </>
              )}
            </View>
            <Icon name="chevron-right" size={20} color={Colors.textTertiary} />
          </TouchableOpacity>
          </>
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={Colors.primary} />}
        ListEmptyComponent={
          loading ? undefined : (
            <View style={styles.empty}>
              <EmptyClaims size={150} />
              <Text style={styles.emptyTitle}>{error ? 'Could not load claims' : 'No claims found'}</Text>
              <Text style={styles.emptyText}>{error || 'Your claim history will appear here once processed. Intimate a cashless or reimbursement claim to start.'}</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: Spacing.md },
  title: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2 },
  segment: { flexDirection: 'row', ...Glass.tint, borderRadius: Radius.lg, padding: 4, marginTop: Spacing.base },
  segmentBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: Radius.md },
  segmentActive: { backgroundColor: Colors.white, borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', ...Shadow.sm },
  segmentText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textSecondary },
  segmentTextActive: { color: Colors.textPrimary },
  list: { paddingTop: Spacing.xs, paddingBottom: 110, flexGrow: 1 },
  reimburse: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginHorizontal: Spacing.lg, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.divider, borderLeftWidth: 5, borderLeftColor: Colors.rose, ...Shadow.sm },
  reimburseIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.rose, alignItems: 'center', justifyContent: 'center' },
  reimburseTitle: { fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary },
  reimburseSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  partial: { marginHorizontal: Spacing.lg, marginBottom: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.goldLight, borderWidth: 1, borderColor: Colors.gold },
  partialText: { fontSize: Typography.sm, color: Colors.textPrimary, fontWeight: '600', lineHeight: 19 },
  empty: { alignItems: 'center', padding: Spacing.xxxl, gap: Spacing.sm },
  emptyTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.textPrimary },
  emptyText: { fontSize: Typography.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
