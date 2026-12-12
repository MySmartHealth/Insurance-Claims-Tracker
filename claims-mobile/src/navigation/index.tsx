import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Colors, Typography } from '../theme';
import { useAuthStore } from '../store/useAuthStore';
import Icon, { IconName } from '../components/Icon';

import LoginScreen from '../screens/auth/LoginScreen';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import ECardsScreen from '../screens/ecards/ECardsScreen';
import ClaimsListScreen from '../screens/claims/ClaimsListScreen';
import ClaimDetailScreen from '../screens/claims/ClaimDetailScreen';
import NewClaimScreen from '../screens/claims/NewClaimScreen';
import HospitalsScreen from '../screens/hospitals/HospitalsScreen';
import PolicyScreen from '../screens/policy/PolicyScreen';
import EscalationScreen from '../screens/support/EscalationScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
  ClaimDetail: { claim: any; kind: 'claim' | 'intimation' };
  NewClaim: { policyNumber?: string } | undefined;
  Escalation: undefined;
  Profile: undefined;
};

export type TabParamList = {
  Home: undefined;
  ECards: undefined;
  Claims: undefined;
  Hospitals: undefined;
  Policy: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const TABS: { name: keyof TabParamList; label: string; icon: IconName; component: React.ComponentType<any> }[] = [
  { name: 'Home', label: 'Home', icon: 'home', component: DashboardScreen },
  { name: 'ECards', label: 'E-Cards', icon: 'card', component: ECardsScreen },
  { name: 'Claims', label: 'Claims', icon: 'file', component: ClaimsListScreen },
  { name: 'Hospitals', label: 'Hospitals', icon: 'hospital', component: HospitalsScreen },
  { name: 'Policy', label: 'Policy', icon: 'shield', component: PolicyScreen },
];

function TabItem({ label, icon, focused }: { label: string; icon: IconName; focused: boolean }) {
  const color = focused ? Colors.primary : Colors.textTertiary;
  return (
    <View style={tabStyles.tabItem}>
      <Icon name={icon} size={22} color={color} strokeWidth={focused ? 2.1 : 1.7} />
      <Text style={[tabStyles.tabLabel, focused && tabStyles.tabLabelActive]}>{label}</Text>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle: tabStyles.tabBar, tabBarShowLabel: false }}>
      {TABS.map((tab) => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{ tabBarIcon: ({ focused }: { focused: boolean }) => <TabItem label={tab.label} icon={tab.icon} focused={focused} /> }}
        />
      ))}
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);

  if (isLoading) {
    return (
      <View style={tabStyles.splash}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="ClaimDetail" component={ClaimDetailScreen} />
            <Stack.Screen name="NewClaim" component={NewClaimScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Escalation" component={EscalationScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
          </>
        ) : (
          <Stack.Screen name="Auth" component={LoginScreen} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const tabStyles = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  tabBar: { backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.divider, height: 74, paddingTop: 6 },
  tabItem: { alignItems: 'center', justifyContent: 'center', width: 72, gap: 4 },
  tabLabel: { fontSize: Typography.xs, fontWeight: '500', color: Colors.textTertiary },
  tabLabelActive: { color: Colors.primary, fontWeight: '700' },
});
