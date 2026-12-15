import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { openDocument } from '../../utils/links';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { getDownloads, getNonCashlessForms } from '../../services/member';
import { DownloadItem } from '../../types/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import ScreenHero from '../../components/ScreenHero';
import Spot from '../../components/Spots';
import { useAuthStore } from '../../store/useAuthStore';
import { policyDisplayName } from '../../utils/policies';

// Downloads (§6.6): broker-shared documents and reimbursement (non-cashless) forms.
export default function DownloadsScreen() {
  const navigation = useNavigation<any>();
  const [docs, setDocs] = useState<DownloadItem[] | null>(null);
  const [forms, setForms] = useState<DownloadItem[] | null>(null);
  const policies = useAuthStore((s) => s.dashboard?.policies ?? []);
  // Documents uploaded on each policy (T&C, claim form, escalation matrix…), as on the Policy tab.
  const policyDocs: DownloadItem[] = policies.flatMap((p) =>
    (p.documents ?? [])
      .filter((d) => d.uploaded !== false && (d.url || d.viewUrl))
      .map((d) => ({ ...d, id: `${p.policy.policyNumber}-${String(d.key ?? d.id)}`, title: String(d.name || d.title || 'Policy document'), category: policyDisplayName(p.policy), url: String(d.viewUrl || d.url) }) as DownloadItem)
  );

  useEffect(() => {
    getDownloads().then(setDocs).catch(() => setDocs([]));
    getNonCashlessForms().then(setForms).catch(() => setForms([]));
  }, []);

  const section = (title: string, items: DownloadItem[] | null, empty: string) => (
    <>
      <Text style={styles.sectionTitle}>{title}</Text>
      {!items && <ActivityIndicator color={Colors.primary} style={{ margin: Spacing.base }} />}
      {items && !items.length && <Text style={styles.empty}>{empty}</Text>}
      {items?.map((d, i) => {
        const url = String(d.url || d.file || (d as any).file_url || (d as any).link || '');
        const name = String(d.title || d.name || (d as any).form_name || `Document ${i + 1}`);
        return (
          <TouchableOpacity key={String(d.id ?? `${title}-${i}`)} style={styles.row} onPress={() => url && openDocument(url)} disabled={!url} activeOpacity={0.85}>
            <View style={styles.icon}><Icon name="file" size={18} color={Colors.white} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{name}</Text>
              {!!d.category && <Text style={styles.meta}>{String(d.category)}</Text>}
            </View>
            <Icon name="download" size={18} color={url ? Colors.accent : Colors.textTertiary} />
          </TouchableOpacity>
        );
      })}
    </>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <ScreenHero title="Downloads & forms" subtitle="Policy guides, claim forms and benefit documents" spot="upload" tone="gold" compact onBack={() => navigation.goBack()} style={{ marginHorizontal: 0 }} />
        {section('Your policy documents', policyDocs, 'No policy documents are uploaded yet. The claim form, one-page benefit note and escalation matrix appear here once your broker uploads them.')}
        {section('Documents from your broker', docs, 'No documents have been shared yet.')}
        {section('Reimbursement (non-cashless) forms', forms, 'No forms are published for your policy yet. Policy-specific claim forms are on the Policy tab.')}
        {docs && forms && !docs.length && !forms.length && !policyDocs.length && <View style={{ alignItems: 'center', marginTop: Spacing.lg }}><Spot name="search" size={110} /></View>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: 60 },
  sectionTitle: { fontSize: Typography.sm, fontWeight: '800', color: Colors.textPrimary, letterSpacing: 0.6, textTransform: 'uppercase', marginTop: Spacing.base, marginBottom: Spacing.sm },
  empty: { fontSize: Typography.sm, color: Colors.textTertiary, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  icon: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.gold, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  meta: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
});
