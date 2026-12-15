import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { openMap, openPhone } from '../../utils/links';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import ScreenHero from '../../components/ScreenHero';
import { EmptyHospitals } from '../../components/Illustrations';
import { searchHospitals } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { ApiHospital } from '../../types/api';
import { titleCase } from '../../utils/format';

const CITIES = ['Chennai', 'Bangalore', 'Mumbai', 'Hyderabad', 'Delhi', 'Pune', 'Kolkata'];

export default function HospitalsScreen() {
  const [search, setSearch] = useState('');
  const [city, setCity] = useState<string>('');
  const [items, setItems] = useState<ApiHospital[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  const load = useCallback(async (nextPage: number, append: boolean) => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const data = await searchHospitals({ search: search.trim() || undefined, city: city || undefined, page: nextPage });
      if (id !== reqId.current) return;
      setItems((prev) => (append ? [...prev, ...data.results] : data.results));
      setCount(data.count);
      setHasMore(!!data.next);
      setPage(nextPage);
    } catch (e) {
      if (id === reqId.current) setError(apiErrorMessage(e, 'Unable to load network hospitals.'));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [search, city]);

  // Debounced search / filter
  useEffect(() => {
    const t = setTimeout(() => load(1, false), 400);
    return () => clearTimeout(t);
  }, [load]);

  const openMaps = (h: ApiHospital) =>
    openMap(`${h.HospitalName}, ${h.Address}, ${h.City} ${h.Pincode}`);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <FlatList
        data={items}
        keyExtractor={(h, i) => `${h.id}-${i}`}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.4}
        onEndReached={() => hasMore && !loading && load(page + 1, true)}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            <ScreenHero title="Cashless Network Hospitals" subtitle="Search the insurer's empanelled hospitals across India" spot="hospital" tone="sapphire" compact style={{ marginHorizontal: 0, marginTop: 0 }} />
            <View style={styles.search}>
              <Icon name="search" size={20} color={Colors.textTertiary} />
              <TextInput style={styles.searchInput} placeholder="Hospital name, area or city..." placeholderTextColor={Colors.textTertiary} value={search} onChangeText={setSearch} returnKeyType="search" />
              {!!search && (
                <TouchableOpacity onPress={() => setSearch('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search"><Text style={styles.clear}>✕</Text></TouchableOpacity>
              )}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={styles.chipsWrap}>
              {['', ...CITIES].map((c) => {
                const active = c === city;
                return (
                  <TouchableOpacity key={c || 'all'} style={[styles.chip, active && styles.chipActive]} onPress={() => setCity(c)}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{c || 'All'}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <Text style={styles.count}>{loading && !items.length ? 'Searching…' : `${count.toLocaleString('en-IN')} hospital${count === 1 ? '' : 's'}`}</Text>
            {error && <Text style={styles.error}>{error}</Text>}
          </View>
        }
        renderItem={({ item: h }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.kicker} numberOfLines={1}>{(h.City || '').toUpperCase()}{h.District && h.District !== h.City ? ` • ${h.District.toUpperCase()}` : ''}</Text>
              <View style={styles.pill}><Text style={styles.pillText}>Cashless</Text></View>
            </View>
            <Text style={styles.name}>{titleCase(h.HospitalName)}</Text>
            <View style={styles.addrRow}>
              <Icon name="pin" size={16} color={Colors.textTertiary} />
              <Text style={styles.addr}>{titleCase(h.Address)}{h.City ? `, ${h.City}` : ''}{h.Pincode ? ` - ${h.Pincode}` : ''}</Text>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity style={styles.mapBtn} onPress={() => openMaps(h)}>
                <Text style={styles.mapBtnText}>Get directions</Text>
                <Icon name="chevron-right" size={16} color={Colors.accent} />
              </TouchableOpacity>
              {!!h.PhoneNo && (
                <TouchableOpacity style={styles.mapBtn} onPress={() => openPhone(String(h.PhoneNo))}>
                  <Text style={styles.mapBtnText}>Call</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
        ListFooterComponent={loading && items.length ? <ActivityIndicator color={Colors.primary} style={{ margin: Spacing.lg }} /> : undefined}
        ListEmptyComponent={!loading && !error ? <View style={styles.empty}><EmptyHospitals size={140} /><Text style={styles.emptyText}>No hospitals match these filters.</Text></View> : undefined}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  list: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg, paddingBottom: 110 },
  title: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 2, marginBottom: Spacing.base, lineHeight: 19 },
  search: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.white, borderRadius: Radius.lg, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: Spacing.base, height: 52 },
  searchInput: { flex: 1, fontSize: Typography.base, color: Colors.textPrimary },
  clear: { color: Colors.textTertiary, fontSize: Typography.base, paddingHorizontal: 4 },
  chipsWrap: { flexGrow: 0, marginHorizontal: -Spacing.lg },
  chips: { gap: Spacing.sm, paddingVertical: Spacing.base, paddingHorizontal: Spacing.lg },
  chip: { paddingHorizontal: Spacing.base, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.sapphire, borderColor: Colors.sapphire },
  chipText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  count: { fontSize: Typography.xs, color: Colors.textTertiary, marginBottom: Spacing.sm },
  error: { color: Colors.error, fontSize: Typography.sm, marginBottom: Spacing.sm },
  card: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.divider, ...Shadow.sm },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, gap: Spacing.sm },
  kicker: { fontSize: 10.5, fontWeight: '700', color: Colors.sapphire, letterSpacing: 0.8, flex: 1 },
  pill: { backgroundColor: Colors.successLight, borderWidth: 1, borderColor: '#A7F3D0', paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: Radius.full },
  pillText: { fontSize: Typography.xs, fontWeight: '700', color: Colors.success },
  name: { fontSize: Typography.md, fontWeight: '800', color: Colors.textPrimary, marginBottom: Spacing.sm },
  addrRow: { flexDirection: 'row', gap: Spacing.xs, alignItems: 'flex-start' },
  addr: { flex: 1, fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.md },
  mapBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  mapBtnText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.accent },
  empty: { padding: Spacing.xxl, alignItems: 'center' },
  emptyText: { color: Colors.textSecondary },
});
