import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { LogBox } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Navigation from './src/navigation';
import { useAuthStore } from './src/store/useAuthStore';
import { session, setSessionExpiredHandler, apiErrorMessage } from './src/services/api';
import { getDashboard } from './src/services/member';

LogBox.ignoreLogs(['Push notifications require a physical device']);

export default function App() {
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated);
  const setDashboard = useAuthStore((s) => s.setDashboard);
  const setDashboardError = useAuthStore((s) => s.setDashboardError);
  const reset = useAuthStore((s) => s.reset);

  // Restore the saved portal session and load the member dashboard
  useEffect(() => {
    setSessionExpiredHandler(() => reset());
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

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Navigation />
    </SafeAreaProvider>
  );
}
