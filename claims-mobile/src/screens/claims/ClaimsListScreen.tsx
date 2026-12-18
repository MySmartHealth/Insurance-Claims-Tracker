import React, { useCallback, useState } from 'react';
import { View, StyleSheet, FlatList, Text, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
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
import { formatINR, formatDateShort, titleCase, claimStatusText } from '../../utils/format';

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
  status: claimStatusText(c.status) || stepLabel(c.current_step),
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
  status: claimStatusText(reimbursementStatusText(c)),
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
  status: claimStatusText(pick(c, ['status', 'Status'], 'Intimated')),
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
  status: claimStatusText(pick(c, ['ClaimStatus', 'Status', 'status'], 'In process')),
  title: titleCase(pick(c, ['InsuredName', 'PatientName', 'patient_name', 'member_name'], 'Claim')),
  subtitle: [pick(c, ['HospitalName', 'hospitalName', 'hospital_name']), pick(c, ['Diagnosis', 'Illness', 'diagnosis'])].filter(Boolean).join(' · '),
  amount: formatINR(pick(c, ['ClaimedAmount', 'ClaimAmount', 'claimed_amount', 'ApprovedAmount'], '0')),
  raw: c,
  kind: 'claim',
});

// The last list for this member, per source, so coming back to Claims shows it at once
// while it refreshes (client UAT: the list took 10-60 s on a slow connection).
let cache: { owner: string; parts: ClaimRow[][] } | null = null;

export default function ClaimsListScreen() {
  const navigation = useNavigation<any>();
  const owner = reimbursementDraftOwner(useAuthStore((st) => st.dashboard?.member));
  const cached = cache?.owner === owner ? cache.parts : null;
  const [rows, setRows] = useState<ClaimRow[]>(cached ? cached.flat() : []);
  const [loading, setLoading] = useState(false);
  const [pulled, setPulled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [partial, setPartial] = useState(false);
  const [draft, setDraft] = useState<{ hospital: string; files: number } | null>(null);

  const load = useCallback(async (byPull = false) => {
    setLoading(true);
    setPulled(byPull);
    setError(null);
    // TPA claims (canonical) first, then bills sent to the broker, then insurer history,
    // then legacy broker notifications. Each source is shown as soon as it arrives, so one
    // slow source no longer holds up the others; until then its last known rows stay.
    const sources: Promise<ClaimRow[]>[] = [
      listTpaClaims().then((r) => r.results.map(tpaToRow)),
      listReimbursementClaims().then((r) => r.results.map(reimbursementToRow)),
      getClaims().then((r) => r.results.map(claimToRow)),
      getClaimIntimations().then((r) => r.results.map(intimationToRow).reverse()),
    ];
    const parts: ClaimRow[][] = (cache?.owner === owner ? cache.parts : null)?.map((p) => [...p]) ?? sources.map(() => []);
    let failed = 0;
    let lastError: unknown = null;
    await Promise.all(
      sources.map((p, i) =>
        p.then(
          (list) => {
            parts[i] = list;
            cache = { owner, parts: parts.map((x) => [...x]) };
            setRows(parts.flat());
          },
          (e: any) => {
            // A 403/404 means this employer doesn't use the source; anything else (offline,
            // 5xx) is a real gap, so say the list may be incomplete instead of hiding it.
            const s = e?.response?.status;
            if (s === 403 || s === 404) parts[i] = [];
            else { failed += 1; lastError = e; }
          }
        )
      )
    );
    setPartial(failed > 0 && failed < sources.length);
    if (failed === sources.length && !parts.flat().length) setError(apiErrorMessage(lastError, 'Unable to load claims.'));
    setLoading(false);
    // Local notification for any status that changed since the user last looked (only on a full load)
    if (!failed) {
      const all = parts.flat();
      notifyStatusChanges(all.map((r) => ({ key: r.key, reference: r.reference, status: r.status, title: r.title }))).catch(() => {});
    }
  }, [owner]);

  useFocusEffect(
    useCallback(() => {
      load();
      peekReimbursementDraft(owner).then(setDraft);
    }, [load, owner])
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <ScreenHero title="Claims Center" subtitle="Send claims to Way2Wealth and track their status" spot="claims" tone="indigo" compact style={{ marginHorizontal: 0, marginTop: 0, marginBottom: 0 }} />
        <View style={styles.segment}>
          <View style={[styles.segmentBtn, styles.segmentActive]}>
            <Text style={[styles.segmentText, styles.segmentTextActive]}>Track Claims ({rows.length})</Text>
          </View>
          <TouchableOpacity style={styles.segmentBtn} onPress={() => navigation.navigate('ReimbursementClaim')}>
            <Icon name="plus" size={16} color={Colors.rose} />
            <Text style={[styles.segmentText, { color: Colors.rose }]}>New Claim</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        renderItem={({ item }) => <ClaimCard row={item} onPress={() => (item.kind === 'tpa' ? navigation.navigate('TpaClaim', { recordId: item.raw.id }) : navigation.navigate('ClaimDetail', { claim: item.raw, kind: item.kind }))} />}
        ListHeaderComponent={
          <>
          {loading && !pulled && rows.length > 0 && (
            <View style={styles.updating}>
              <ActivityIndicator size="small" color={Colors.textTertiary} />
              <Text style={styles.updatingText}>Checking for updates…</Text>
            </View>
          )}
          {partial && !loading && (
            <TouchableOpacity style={styles.partial} onPress={() => load()} accessibilityRole="button">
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
                  <Text style={styles.reimburseSub}>Send your bills; Way2Wealth files the claim with the insurer</Text>
                </>
              )}
            </View>
            <Icon name="chevron-right" size={20} color={Colors.textTertiary} />
          </TouchableOpacity>
          {/* Cashless needs no claim from the employee: the hospital raises the pre-authorisation. */}
          <TouchableOpacity style={styles.cashless} onPress={() => navigation.navigate('ECards')} activeOpacity={0.85}>
            <Icon name="hospital" size={18} color={Colors.sapphire} />
            <Text style={styles.cashlessText}>Cashless at a network hospital? No claim needed here: show your e-card at the insurance desk and the hospital asks the insurer for approval.</Text>
          </TouchableOpacity>
          </>
        }
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        // The pull spinner only for a pull; background refreshes show a status line instead of
        // a spinner over the cards.
        refreshControl={<RefreshControl refreshing={loading && pulled} onRefresh={() => load(true)} tintColor={Colors.primary} />}
        ListEmptyComponent={
          loading ? (
            <View style={styles.empty}>
              <ActivityIndicator color={Colors.primary} />
              <Text style={styles.emptyText}>Loading your claims…</Text>
            </View>
          ) : (
            <View style={styles.empty}>
              <EmptyClaims size={150} />
              <Text style={styles.emptyTitle}>{error ? 'Could not load claims' : 'No claims found'}</Text>
              <Text style={styles.emptyText}>{error || 'Claims registered for you and your family appear here, with their status.'}</Text>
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
  cashless: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start', marginHorizontal: Spacing.lg, marginBottom: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: '#EAF2FC' },
  cashlessText: { flex: 1, fontSize: Typography.xs, color: Colors.textPrimary, lineHeight: 17 },
  updating: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, marginBottom: Spacing.sm },
  updatingText: { fontSize: Typography.xs, color: Colors.textTertiary },
  partial: { marginHorizontal: Spacing.lg, marginBottom: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.goldLight, borderWidth: 1, borderColor: Colors.gold },
  partialText: { fontSize: Typography.sm, color: Colors.textPrimary, fontWeight: '600', lineHeight: 19 },
  empty: { alignItems: 'center', padding: Spacing.xxxl, gap: Spacing.sm },
  emptyTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.textPrimary },
  emptyText: { fontSize: Typography.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
