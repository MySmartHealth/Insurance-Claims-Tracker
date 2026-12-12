import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { LogBox } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Navigation from './src/navigation';
import { useAuthStore } from './src/store/useAuthStore';
import { onAuthChange, loadUserWithDefaults } from './src/services/firebase';
import { registerForPushNotifications, useNotificationListeners } from './src/services/notifications';
import * as Notifications from 'expo-notifications';

// Expected on emulators; keeps the dev warning toast off the tab bar.
LogBox.ignoreLogs(['Push notifications require a physical device']);

export default function App() {
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);
  const user = useAuthStore((s) => s.user);

  // Listen to Firebase auth state
  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      if (firebaseUser) {
        setUser(await loadUserWithDefaults(firebaseUser.uid));
      } else {
        setUser(null);
      }
    });
    return unsubscribe;
  }, []);

  // Register for push notifications once user is logged in
  useEffect(() => {
    if (user?.id) {
      registerForPushNotifications(user.id).catch(console.error);
    }
  }, [user?.id]);

  // Handle notification interactions
  useNotificationListeners(
    (notification) => {
      console.log('Notification received:', notification);
    },
    (response) => {
      const data = response.notification.request.content.data;
      console.log('Notification tapped:', data);
      // You can navigate to specific claim here
    }
  );

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Navigation />
    </SafeAreaProvider>
  );
}