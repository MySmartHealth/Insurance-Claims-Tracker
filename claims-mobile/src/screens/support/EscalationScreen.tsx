import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { openEmail, openPhone } from '../../utils/links';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { getEscalation } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { PolicyEscalation, EscalationContact } from '../../types/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import ScreenHero from '../../components/ScreenHero';
import { BRAND } from '../../config/brand';
import { isHiddenPolicy, policyDisplayName, sortPolicies } from '../../utils/policies';

const sameContacts = (a: EscalationContact[], b: EscalationContact[]) =>
  a.length === b.length && a.every((c, i) => c.name === b[i].name && c.phone === b[i].phone && c.email === b[i].email);

export default function EscalationScreen() {
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<PolicyEscalation[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shared =
    items && items.length > 1 && items.every((p) => sameContacts(p.brokerContacts, items[0].brokerContacts) && sameContacts(p.hrContacts ?? [], items[0].hrContacts ?? []))
      ? { broker: items[0].brokerContacts, hr: items[0].hrContacts ?? [] }
      : null;

  useEffect(() => {
    getEscalation()
      .then((list) => setItems(sortPolicies(list.filter((p) => !isHiddenPolicy(p)), (p) => p)))
      .catch((e) => setError(apiErrorMessage(e, 'Unable to load escalation matrix.')));
  }, []);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScreenHero title="Communication & Escalation" subtitle="Who to contact about your cover and claims" spot="support" tone="sapphire" compact onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {!items && !error && <ActivityIndicator color={Colors.primary} style={{ marginTop: Spacing.xl }} />}
        {error && <Text style={styles.error}>{error}</Text>}
        {/* Usually every policy has the same broker and HR contacts: show them once, not on each policy card. */}
        {shared && (
          <View style={styles.card}>
            <Text style={styles.kicker}>FOR ALL YOUR POLICIES</Text>
            <Text style={styles.covers}>{items!.map((p) => policyDisplayName(p)).join(' · ')}</Text>
            {shared.hr.length > 0 && <Group title="Your HR" contacts={shared.hr} />}
            {shared.broker.length > 0 && <Group title="Broker (Way2Wealth)" contacts={shared.broker} />}
          </View>
        )}
        {items?.map((p) => {
          const hr = shared ? [] : p.hrContacts ?? [];
          const broker = shared ? [] : p.brokerContacts;
          if (shared && !p.tpaContacts.length) return null;
          return (
            <View key={p.policyNo} style={styles.card}>
              <Text style={styles.kicker}>{policyDisplayName(p).toUpperCase()}</Text>
              <Text style={styles.policyNo}>{p.policyNo}</Text>
              {hr.length > 0 && <Group title="Your HR" contacts={hr} />}
              {broker.length > 0 && <Group title="Broker (Way2Wealth)" contacts={broker} />}
              {p.tpaContacts.length > 0 && <Group title="TPA / Insurer" contacts={p.tpaContacts} />}
              {!hr.length && !broker.length && !p.tpaContacts.length && <Text style={styles.none}>No contacts published for this policy yet.</Text>}
            </View>
          );
        })}
        {items && !items.length && <Text style={styles.none}>No escalation contacts available.</Text>}
        <View style={styles.helpline}>
          <Text style={styles.helplineTitle}>General helpdesk</Text>
          <TouchableOpacity onPress={() => openEmail(BRAND.supportEmail)}><Text style={styles.link}>{BRAND.supportEmail}</Text></TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Group({ title, contacts }: { title: string; contacts: EscalationContact[] }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      {contacts.map((c, i) => (
        <View key={`${c.level}-${i}`} style={styles.contact}>
          <View style={styles.level}><Text style={styles.levelText}>L{c.level}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{c.name}</Text>
            <Text style={styles.levelName}>{c.levelName}</Text>
            <View style={styles.actions}>
              {c.email && c.email !== '-' && (
                <TouchableOpacity onPress={() => openEmail(c.email)}><Text style={styles.link}>{c.email}</Text></TouchableOpacity>
              )}
              {c.phone && c.phone !== '-' && (
                <TouchableOpacity onPress={() => openPhone(String(c.phone))}><Text style={styles.link}>{c.phone}</Text></TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.base },
  title: { fontSize: Typography.lg, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2 },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: 40 },
  error: { color: Colors.error, marginTop: Spacing.base },
  card: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginTop: Spacing.md, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  kicker: { fontSize: 10.5, fontWeight: '700', color: Colors.accent, letterSpacing: 0.8 },
  covers: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary, marginTop: 2, marginBottom: Spacing.sm },
  policyNo: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace', marginTop: 2, marginBottom: Spacing.sm },
  group: { marginTop: Spacing.sm },
  groupTitle: { fontSize: Typography.xs, fontWeight: '700', color: Colors.teal, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: Spacing.sm },
  contact: { flexDirection: 'row', gap: Spacing.md, paddingVertical: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.divider },
  level: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.rose, alignItems: 'center', justifyContent: 'center' },
  levelText: { fontSize: Typography.xs, fontWeight: '800', color: Colors.white },
  name: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  levelName: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 1 },
  actions: { marginTop: 4, gap: 2 },
  link: { color: Colors.accent, fontWeight: '600', fontSize: Typography.sm },
  none: { color: Colors.textTertiary, fontSize: Typography.sm, marginTop: Spacing.sm },
  helpline: { marginTop: Spacing.xl, alignItems: 'center' },
  helplineTitle: { fontSize: Typography.xs, color: Colors.textTertiary, marginBottom: 4 },
});
