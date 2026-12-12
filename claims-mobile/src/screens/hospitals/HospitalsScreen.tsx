import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import { HOSPITALS, HOSPITAL_CITIES, Hospital } from '../../data/hospitals';
import { BRAND } from '../../config/brand';

export default function HospitalsScreen() {
  const [search, setSearch] = useState('');
  const [city, setCity] = useState<string>('All');

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HOSPITALS.filter(
      (h) =>
        (city === 'All' || h.city === city) &&
        (!q || [h.name, h.area, h.city, h.specialty].some((v) => v.toLowerCase().includes(q)))
    );
  }, [search, city]);

  const openMaps = (h: Hospital) =>
    Linking.openURL(`geo:0,0?q=${encodeURIComponent(`${h.name}, ${h.address}, ${h.city} ${h.pincode}`)}`);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <FlatList
        data={results}
        keyExtractor={(h) => h.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <Text style={styles.title}>Cashless Network Hospitals</Text>
            <Text style={styles.subtitle}>Search empanelled hospitals under {BRAND.tpa}</Text>

            <View style={styles.search}>
              <Icon name="search" size={20} color={Colors.textTertiary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search hospital name, area, or city..."
                placeholderTextColor={Colors.textTertiary}
                value={search}
                onChangeText={setSearch}
                returnKeyType="search"
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {['All', ...HOSPITAL_CITIES].map((c) => {
                const active = c === city;
                return (
                  <TouchableOpacity key={c} style={[styles.chip, active && styles.chipActive]} onPress={() => setCity(c)}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{c}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <Text style={styles.count}>{results.length} hospital{results.length === 1 ? '' : 's'}</Text>
          </View>
        }
        renderItem={({ item: h }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.kicker}>{h.city.toUpperCase()} • {h.specialty.toUpperCase()}</Text>
              {h.cashless24x7 && (
                <View style={styles.pill}>
                  <Text style={styles.pillText}>24x7 Active</Text>
                </View>
              )}
            </View>
            <Text style={styles.name}>{h.name}</Text>
            <View style={styles.addrRow}>
              <Icon name="pin" size={16} color={Colors.textTertiary} />
              <Text style={styles.addr}>{h.address}, {h.city} - {h.pincode}</Text>
            </View>
            <TouchableOpacity style={styles.mapBtn} onPress={() => openMaps(h)}>
              <Text style={styles.mapBtnText}>Get directions</Text>
              <Icon name="chevron-right" size={16} color={Colors.accent} />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No hospitals match your search.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  list: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: 40 },
  title: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2, marginBottom: Spacing.base, lineHeight: 19 },
  search: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.white, borderRadius: Radius.lg, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: Spacing.base, height: 52 },
  searchInput: { flex: 1, fontSize: Typography.base, color: Colors.textPrimary },
  chips: { gap: Spacing.sm, paddingVertical: Spacing.base },
  chip: { paddingHorizontal: Spacing.base, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  count: { fontSize: Typography.xs, color: Colors.textTertiary, marginBottom: Spacing.sm },

  card: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  kicker: { fontSize: 10.5, fontWeight: '700', color: Colors.accent, letterSpacing: 0.8, flex: 1 },
  pill: { backgroundColor: Colors.successLight, borderWidth: 1, borderColor: '#A7F3D0', paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radius.full },
  pillText: { fontSize: Typography.xs, fontWeight: '700', color: Colors.success },
  name: { fontSize: Typography.md, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.sm },
  addrRow: { flexDirection: 'row', gap: Spacing.xs, alignItems: 'flex-start' },
  addr: { flex: 1, fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 19 },
  mapBtn: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: Spacing.md, gap: 2 },
  mapBtnText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.accent },
  empty: { padding: Spacing.xxl, alignItems: 'center' },
  emptyText: { color: Colors.textSecondary },
});
