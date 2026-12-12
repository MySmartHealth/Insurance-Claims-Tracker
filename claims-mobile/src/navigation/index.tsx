import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Typography } from '../theme';
import { useAuthStore } from '../store/useAuthStore';
import Icon, { IconName } from '../components/Icon';

// Screens
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import DashboardScreen from '../screens/dashboard/DashboardScreen';
import ECardsScreen from '../screens/ecards/ECardsScreen';
import ClaimsListScreen from '../screens/claims/ClaimsListScreen';
import ClaimDetailScreen from '../screens/claims/ClaimDetailScreen';
import NewClaimScreen from '../screens/claims/NewClaimScreen';
import HospitalsScreen from '../screens/hospitals/HospitalsScreen';
import PolicyScreen from '../screens/policy/PolicyScreen';
import ChatScreen from '../screens/chat/ChatScreen';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';

// ─── Types ────────────────────────────────────────────────

export type RootStackParamList = {
  Auth: undefined;
  Register: undefined;
  Main: undefined;
  ClaimDetail: { claimId: string };
  NewClaim: { preselectedType?: string } | undefined;
  Chat: { claimId: string; claimTitle: string };
  Notifications: undefined;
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

// ─── Tabs ─────────────────────────────────────────────────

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
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: tabStyles.tabBar,
        tabBarShowLabel: false,
      }}
    >
      {TABS.map((tab) => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{
            tabBarIcon: ({ focused }: { focused: boolean }) => (
              <TabItem label={tab.label} icon={tab.icon} focused={focused} />
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

// ─── Root ─────────────────────────────────────────────────

export default function Navigation() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="ClaimDetail" component={ClaimDetailScreen} />
            <Stack.Screen name="NewClaim" component={NewClaimScreen} options={{ presentation: 'modal' }} />
            <Stack.Screen name="Chat" component={ChatScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Auth" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const tabStyles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    height: 74,
    paddingTop: 6,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 72,
    gap: 4,
  },
  tabLabel: {
    fontSize: Typography.xs,
    fontWeight: '500',
    color: Colors.textTertiary,
  },
  tabLabelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
});
