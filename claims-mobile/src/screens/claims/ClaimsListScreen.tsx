import React, { useEffect } from 'react';
import { View, StyleSheet, FlatList, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/useAuthStore';
import { useClaimsStore } from '../../store/useClaimsStore';
import { getUserClaims } from '../../services/firebase';
import ClaimCard from '../../components/ClaimCard';
import Icon from '../../components/Icon';
import { Colors, Spacing, Typography, Radius } from '../../theme';

export default function ClaimsListScreen() {
  const navigation = useNavigation<any>();
  const user = useAuthStore((s) => s.user);
  const { claims, setClaims } = useClaimsStore();

  useEffect(() => {
    if (!user?.id) return;
    return getUserClaims(user.id, setClaims);
  }, [user?.id]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Claims Center</Text>
        <Text style={styles.subtitle}>Intimate new claims or track status</Text>

        <View style={styles.segment}>
          <View style={[styles.segmentBtn, styles.segmentActive]}>
            <Text style={[styles.segmentText, styles.segmentTextActive]}>Track Claims ({claims.length})</Text>
          </View>
          <TouchableOpacity style={styles.segmentBtn} onPress={() => navigation.navigate('NewClaim')}>
            <Icon name="plus" size={16} color={Colors.textPrimary} />
            <Text style={styles.segmentText}>Intimate Claim</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={claims}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ClaimCard claim={item} onPress={() => navigation.navigate('ClaimDetail', { claimId: item.id })} />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="file" size={40} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>No claims yet</Text>
            <Text style={styles.emptyText}>Intimate a cashless or reimbursement claim to track it here.</Text>
          </View>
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
  segment: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 4, marginTop: Spacing.base },
  segmentBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: Radius.md },
  segmentActive: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  segmentText: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textSecondary },
  segmentTextActive: { color: Colors.textPrimary },
  list: { paddingTop: Spacing.xs, paddingBottom: 80 },
  empty: { alignItems: 'center', padding: Spacing.xxxl, gap: Spacing.sm },
  emptyTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.textPrimary },
  emptyText: { fontSize: Typography.sm, color: Colors.textSecondary, textAlign: 'center' },
});
