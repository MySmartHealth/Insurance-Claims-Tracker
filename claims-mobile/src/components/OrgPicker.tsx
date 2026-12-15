import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, FlatList, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { listCorporates } from '../services/member';
import { apiErrorMessage } from '../services/api';
import { Colors, Spacing, Typography, Radius } from '../theme';
import Icon from './Icon';

// Employer picker fed by GET /api/v2/member/corporates/. The exact name is sent
// as entity_name; never abbreviate it (§13).
export default function OrgPicker({ value, onChange, label = 'ORGANISATION', optional }: { value: string; onChange: (v: string) => void; label?: string; optional?: boolean }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<{ id: string; name: string }[]>([]);
  const [filter, setFilter] = useState('');

  const show = async () => {
    setOpen(true);
    if (!items.length) {
      try {
        setItems(await listCorporates());
      } catch (e) {
        Alert.alert('Could not load organisations', apiErrorMessage(e));
      }
    }
  };

  // Only list matches once 3 letters are typed: the full list is the broker's client
  // book, and anyone who installs the app can open this picker before signing in.
  const query = filter.trim().toLowerCase();
  const visible = query.length < 3 ? [] : items.filter((c) => c.name.toLowerCase().includes(query)).slice(0, 30);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}{optional ? ' (OPTIONAL)' : ''}</Text>
      <TouchableOpacity style={styles.btn} onPress={show}>
        <Text style={[styles.text, !value && { color: Colors.textTertiary }]} numberOfLines={1}>{value || 'Select your employer'}</Text>
        {value && optional ? (
          <TouchableOpacity onPress={() => onChange('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear organisation"><Text style={styles.clear}>✕</Text></TouchableOpacity>
        ) : (
          <Icon name="chevron-down" size={18} color={Colors.textSecondary} />
        )}
      </TouchableOpacity>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.head}>
            <Text style={styles.title}>Select organisation</Text>
            <TouchableOpacity onPress={() => setOpen(false)} hitSlop={12}><Text style={styles.close}>Close</Text></TouchableOpacity>
          </View>
          <TextInput style={styles.search} placeholder="Search company name" placeholderTextColor={Colors.textTertiary} value={filter} onChangeText={setFilter} autoFocus />
          <FlatList
            data={visible}
            keyExtractor={(c) => c.id}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.row} onPress={() => { onChange(item.name); setOpen(false); }}>
                <Text style={styles.rowText}>{item.name}</Text>
              </TouchableOpacity>
            )}
            ListEmptyComponent={<Text style={styles.empty}>{!items.length ? 'Loading…' : query.length < 3 ? 'Type at least 3 letters of your company name' : 'No matches. Check the spelling, or leave this blank.'}</Text>}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: Spacing.base },
  label: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm, letterSpacing: 0.6 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 14, backgroundColor: Colors.white },
  text: { flex: 1, fontSize: Typography.base, color: Colors.textPrimary, marginRight: Spacing.sm },
  clear: { color: Colors.textTertiary, fontSize: Typography.base },
  modal: { flex: 1, backgroundColor: Colors.background },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: Spacing.lg },
  title: { fontSize: Typography.lg, fontWeight: '800', color: Colors.textPrimary },
  close: { color: Colors.accent, fontWeight: '700' },
  search: { marginHorizontal: Spacing.lg, marginBottom: Spacing.sm, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 12, fontSize: Typography.base, color: Colors.textPrimary },
  row: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.base, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  rowText: { fontSize: Typography.base, color: Colors.textPrimary },
  empty: { textAlign: 'center', color: Colors.textTertiary, padding: Spacing.xl },
});
