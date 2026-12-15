import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { LogBox } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Navigation, { navigationRef } from './src/navigation';
import { useAuthStore } from './src/store/useAuthStore';
import { session, setSessionExpiredHandler, apiErrorMessage } from './src/services/api';
import { getDashboard } from './src/services/member';
import { getMobileConfig } from './src/services/auth';
import { registerForPush, addNotificationTapListener } from './src/services/notifications';
import { sweepSharedDocuments } from './src/services/localData';
import ErrorBoundary from './src/components/ErrorBoundary';

LogBox.ignoreLogs(['Push notifications require a physical device']);

export default function App() {
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated);
  const setDashboard = useAuthStore((s) => s.setDashboard);
  const setDashboardError = useAuthStore((s) => s.setDashboardError);
  const reset = useAuthStore((s) => s.reset);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const needsOnboarding = useAuthStore((s) => s.needsOnboarding);
  const setFeatures = useAuthStore((s) => s.setFeatures);

  // Restore the saved portal session and load the member dashboard
  useEffect(() => {
    setSessionExpiredHandler(() => reset());
    sweepSharedDocuments().catch(() => {});
    // Tenant feature flags (§4.1); failures just leave every feature on
    getMobileConfig().then((c) => setFeatures(c.features || {})).catch(() => {});
    (async () => {
      const hasToken = await session.load();
      if (!hasToken) {
        setAuthenticated(false);
        return;
      }
      try {
        setDashboard(await getDashboard());
        setAuthenticated(true);
      } catch (error: any) {
        if (error?.response?.status === 401) {
          await session.clear();
          setAuthenticated(false);
        } else {
          // Offline or server trouble: stay signed in; screens show the error
          setDashboardError(apiErrorMessage(error));
          setAuthenticated(true);
        }
      }
    })();
    return () => setSessionExpiredHandler(null);
  }, []);

  // Push token + tap handling once signed in
  useEffect(() => {
    if (!isAuthenticated || needsOnboarding) return;
    registerForPush();
    const sub = addNotificationTapListener((data) => {
      if (navigationRef.isReady()) navigationRef.navigate('Main', { screen: data.screen === 'Claims' ? 'Claims' : 'Home' });
    });
    return () => sub.remove();
  }, [isAuthenticated, needsOnboarding]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <ErrorBoundary>
        <Navigation />
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
