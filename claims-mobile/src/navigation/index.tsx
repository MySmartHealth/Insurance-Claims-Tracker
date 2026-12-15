import React from 'react';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { Colors, Typography } from '../theme';
import { useAuthStore } from '../store/useAuthStore';
import Icon, { IconName } from '../components/Icon';
import GlassCard from '../components/GlassCard';

import LoginScreen from '../screens/auth/LoginScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import OnboardingScreen from '../screens/auth/OnboardingScreen';
import TpaClaimScreen from '../screens/claims/TpaClaimScreen';
import DownloadsScreen from '../screens/support/DownloadsScreen';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import ECardsScreen from '../screens/ecards/ECardsScreen';
import ClaimsListScreen from '../screens/claims/ClaimsListScreen';
import ClaimDetailScreen from '../screens/claims/ClaimDetailScreen';
import NewClaimScreen from '../screens/claims/NewClaimScreen';
import ClaimDocumentsScreen from '../screens/claims/ClaimDocumentsScreen';
import ReimbursementClaimScreen from '../screens/claims/ReimbursementClaimScreen';
import HospitalsScreen from '../screens/hospitals/HospitalsScreen';
import PolicyScreen from '../screens/policy/PolicyScreen';
import WellnessScreen, { openWellnessApp } from '../screens/wellness/WellnessScreen';
import EscalationScreen from '../screens/support/EscalationScreen';
import HelpScreen from '../screens/support/HelpScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import DependantRequestScreen from '../screens/profile/DependantRequestScreen';
import EnrollmentScreen from '../screens/enrollment/EnrollmentScreen';

export type RootStackParamList = {
  Auth: { username?: string } | undefined;
  Signup: undefined;
  ForgotPassword: { username?: string; entity?: string } | undefined;
  Onboarding: undefined;
  Main: undefined;
  TpaClaim: { recordId: number };
  Downloads: undefined;
  ClaimDetail: { claim: any; kind: 'claim' | 'intimation' | 'reimbursement' };
  ReimbursementClaim: { policyNumber?: string } | undefined;
  NewClaim: { policyNumber?: string } | undefined;
  ClaimDocuments: { claim?: any; policyNumber?: string } | undefined;
  Escalation: undefined;
  Help: undefined;
  Profile: undefined;
  DependantRequest: undefined;
  Enrollment: undefined;
};

export type TabParamList = {
  Home: undefined;
  ECards: undefined;
  Claims: undefined;
  Hospitals: undefined;
  Wellness: undefined;
  Policy: undefined;
};

export const navigationRef = createNavigationContainerRef<any>();

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const TABS: { name: keyof TabParamList; label: string; icon: IconName; component: React.ComponentType<any>; external?: boolean }[] = [
  { name: 'Home', label: 'Home', icon: 'home', component: DashboardScreen },
  { name: 'ECards', label: 'E-Cards', icon: 'card', component: ECardsScreen },
  { name: 'Claims', label: 'Claims', icon: 'file', component: ClaimsListScreen },
  { name: 'Hospitals', label: 'Hospitals', icon: 'hospital', component: HospitalsScreen },
  { name: 'Wellness', label: 'Wellness', icon: 'pulse', component: WellnessScreen, external: true },
  { name: 'Policy', label: 'Policy', icon: 'shield', component: PolicyScreen },
];

function TabItem({ label, icon, focused, external }: { label: string; icon: IconName; focused: boolean; external?: boolean }) {
  const color = focused ? Colors.primary : Colors.textTertiary;
  return (
    <View style={tabStyles.tabItem}>
      <View>
        <Icon name={icon} size={22} color={color} strokeWidth={focused ? 2.1 : 1.7} />
        {/* Opens another app: mark it so it doesn't read as a normal tab. */}
        {external && <Text style={tabStyles.external} maxFontSizeMultiplier={1.2}>↗</Text>}
      </View>
      {/* Six tabs share the width: cap text scaling so labels stay on one line. */}
      <Text style={[tabStyles.tabLabel, focused && tabStyles.tabLabelActive]} numberOfLines={1} maxFontSizeMultiplier={1.2}>{label}</Text>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: tabStyles.tabBar,
        tabBarShowLabel: false,
        // Android has no live blur here, so a see-through bar lets tiles bleed under the labels.
        tabBarBackground: () =>
          Platform.OS === 'android'
            ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.97)' }]} />
            : <GlassCard tone="light" intensity={60} radius={0} style={StyleSheet.absoluteFill} />,
      }}
    >
      {TABS.map((tab) => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{ tabBarAccessibilityLabel: tab.external ? `${tab.label}, opens the partner app` : tab.label, tabBarIcon: ({ focused }: { focused: boolean }) => <TabItem label={tab.label} icon={tab.icon} focused={focused} external={tab.external} /> }}
          listeners={
            tab.external
              ? {
                  // Wellness lives in the partner app: open it instead of switching tabs
                  tabPress: (e) => {
                    e.preventDefault();
                    openWellnessApp();
                  },
                }
              : undefined
          }
        />
      ))}
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);
  const needsOnboarding = useAuthStore((s) => s.needsOnboarding);

  if (isLoading) {
    return (
      <View style={tabStyles.splash}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated && needsOnboarding ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : isAuthenticated ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="ClaimDetail" component={ClaimDetailScreen} />
            <Stack.Screen name="TpaClaim" component={TpaClaimScreen} />
            <Stack.Screen name="Downloads" component={DownloadsScreen} />
            <Stack.Screen name="NewClaim" component={NewClaimScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="ClaimDocuments" component={ClaimDocumentsScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="ReimbursementClaim" component={ReimbursementClaimScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Escalation" component={EscalationScreen} />
            <Stack.Screen name="Help" component={HelpScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="DependantRequest" component={DependantRequestScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Enrollment" component={EnrollmentScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Auth" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const tabStyles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  tabBar: { position: 'absolute', backgroundColor: 'transparent', borderTopWidth: 1, borderTopColor: 'rgba(36,32,92,0.08)', height: 74, paddingTop: 6, elevation: 0 },
  tabItem: { alignItems: 'center', justifyContent: 'center', width: 64, gap: 4 },
  tabLabel: { fontSize: 10.5, fontWeight: '500', color: Colors.textTertiary },
  external: { position: 'absolute', right: -11, top: -6, fontSize: 11, fontWeight: '700', color: Colors.textTertiary },
  tabLabelActive: { color: Colors.primary, fontWeight: '700' },
});
