import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { getEscalation } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { PolicyEscalation, EscalationContact } from '../../types/api';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import { BRAND } from '../../config/brand';

export default function EscalationScreen() {
  const navigation = useNavigation<any>();
  const [items, setItems] = useState<PolicyEscalation[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getEscalation().then(setItems).catch((e) => setError(apiErrorMessage(e, 'Unable to load escalation matrix.')));
  }, []);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={12}><Icon name="arrow-left" size={24} /></TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Communication & Escalation</Text>
          <Text style={styles.subtitle}>Your contact person for each policy</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {!items && !error && <ActivityIndicator color={Colors.primary} style={{ marginTop: Spacing.xl }} />}
        {error && <Text style={styles.error}>{error}</Text>}
        {items?.map((p) => (
          <View key={p.policyNo} style={styles.card}>
            <Text style={styles.kicker}>{p.productName.toUpperCase()} · {p.policyType.toUpperCase()}</Text>
            <Text style={styles.policyNo}>{p.policyNo}</Text>
            {p.brokerContacts.length > 0 && <Group title="Broker (Way2Wealth)" contacts={p.brokerContacts} />}
            {p.tpaContacts.length > 0 && <Group title="TPA / Insurer" contacts={p.tpaContacts} />}
            {!p.brokerContacts.length && !p.tpaContacts.length && <Text style={styles.none}>No contacts published for this policy yet.</Text>}
          </View>
        ))}
        {items && !items.length && <Text style={styles.none}>No escalation contacts available.</Text>}
        <View style={styles.helpline}>
          <Text style={styles.helplineTitle}>General helpdesk</Text>
          <TouchableOpacity onPress={() => Linking.openURL(`mailto:${BRAND.supportEmail}`)}><Text style={styles.link}>{BRAND.supportEmail}</Text></TouchableOpacity>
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
                <TouchableOpacity onPress={() => Linking.openURL(`mailto:${c.email}`)}><Text style={styles.link}>{c.email}</Text></TouchableOpacity>
              )}
              {c.phone && c.phone !== '-' && (
                <TouchableOpacity onPress={() => Linking.openURL(`tel:${c.phone}`)}><Text style={styles.link}>{c.phone}</Text></TouchableOpacity>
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
  policyNo: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary, fontFamily: 'monospace', marginTop: 2, marginBottom: Spacing.sm },
  group: { marginTop: Spacing.sm },
  groupTitle: { fontSize: Typography.xs, fontWeight: '700', color: Colors.textTertiary, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: Spacing.sm },
  contact: { flexDirection: 'row', gap: Spacing.md, paddingVertical: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.divider },
  level: { width: 34, height: 34, borderRadius: 17, backgroundColor: Colors.accentLight, alignItems: 'center', justifyContent: 'center' },
  levelText: { fontSize: Typography.xs, fontWeight: '800', color: Colors.primary },
  name: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  levelName: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 1 },
  actions: { marginTop: 4, gap: 2 },
  link: { color: Colors.accent, fontWeight: '600', fontSize: Typography.sm },
  none: { color: Colors.textTertiary, fontSize: Typography.sm, marginTop: Spacing.sm },
  helpline: { marginTop: Spacing.xl, alignItems: 'center' },
  helplineTitle: { fontSize: Typography.xs, color: Colors.textTertiary, marginBottom: 4 },
});
