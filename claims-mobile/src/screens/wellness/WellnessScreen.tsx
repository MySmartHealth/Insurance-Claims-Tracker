import React from 'react';
import { View, Text, StyleSheet, Linking, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import Button from '../../components/Button';
import Spot from '../../components/Spots';
import { BRAND } from '../../config/brand';

// Opens the wellness partner app; falls back to its store page when the app
// (or its deep link) is not available on this phone.
export const openWellnessApp = async () => {
  // Try the app link first; Android 11+ reports canOpenURL=false without a
  // manifest <queries> entry, so attempt openURL directly and fall back.
  try {
    await Linking.openURL(BRAND.wellnessAppUrl);
    return;
  } catch {
    // app not installed or link not handled: fall through to the store page
  }
  // A Play Store link is no use on an iPhone.
  const store = Platform.OS === 'ios' ? BRAND.wellnessAppStoreUrl : BRAND.wellnessStoreUrl;
  try {
    if (!store) throw new Error('no store page');
    await Linking.openURL(store);
  } catch {
    Alert.alert('Wellness app', 'Could not open the wellness app. Please install it from the app store.');
  }
};

// Shown only if the hand-off fails; the tab itself opens the partner app directly.
export default function WellnessScreen() {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.card}>
        <Spot name="wellness" size={130} />
        <Text style={styles.title}>Wellness & OPD benefits</Text>
        <Text style={styles.body}>
          Doctor consultations, lab tests, pharmacy discounts and wellness programmes are in the partner app.
        </Text>
        <Button label="Open Wellness app" onPress={openWellnessApp} style={{ alignSelf: 'stretch', marginTop: Spacing.lg }} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  card: { backgroundColor: Colors.white, borderRadius: Radius.xl, padding: Spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: Colors.divider, ...Shadow.md, width: '100%' },
  icon: { width: 64, height: 64, borderRadius: 32, backgroundColor: Colors.teal, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.base },
  title: { fontSize: Typography.xl, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  body: { fontSize: Typography.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 21, marginTop: Spacing.sm },
});
