import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Claim status notifications.
//
// 1. Push: the device registers an Expo push token. The portal does not yet
//    expose an endpoint to store it, so the token is kept locally and shown in
//    Profile → Notifications for the backend team; `getPushToken()` returns it
//    for when that endpoint exists.
// 2. Local: every time claims are refreshed, statuses are compared with the last
//    seen set and a local notification is posted for each change, so users are
//    told about progress even before server-side push is live.

const TOKEN_KEY = 'w2w.push_token';
const SEEN_KEY = 'w2w.claim_status_seen';
const CHANNEL = 'claims';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const ensureChannel = async () => {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Claim updates',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#5547B8',
  });
};

export const registerForPush = async (): Promise<string | null> => {
  try {
    await ensureChannel();
    if (!Device.isDevice) return null; // emulators cannot receive push
    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== 'granted') return null;
    const projectId = (Constants.expoConfig?.extra as any)?.eas?.projectId;
    const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined)).data;
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return token;
  } catch {
    return null;
  }
};

export const getPushToken = () => AsyncStorage.getItem(TOKEN_KEY);

export const requestLocalPermission = async () => {
  await ensureChannel();
  const { status } = await Notifications.getPermissionsAsync();
  if (status === 'granted') return true;
  return (await Notifications.requestPermissionsAsync()).status === 'granted';
};

export interface StatusSnapshot {
  key: string;
  reference: string;
  status: string;
  title: string;
}

// Compare the latest claim statuses with what the user has already seen and
// notify about changes. The first run only records the baseline.
export const notifyStatusChanges = async (rows: StatusSnapshot[]) => {
  const raw = await AsyncStorage.getItem(SEEN_KEY);
  const seen: Record<string, string> = raw ? JSON.parse(raw) : {};
  const first = !raw;
  const next: Record<string, string> = {};
  const changes: StatusSnapshot[] = [];
  for (const r of rows) {
    next[r.key] = r.status;
    if (!first && seen[r.key] && seen[r.key] !== r.status) changes.push(r);
  }
  await AsyncStorage.setItem(SEEN_KEY, JSON.stringify(next));
  if (!changes.length) return 0;
  if (!(await requestLocalPermission())) return 0;
  for (const c of changes) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Claim ${c.reference}: ${c.status}`,
        body: `${c.title} — status updated to ${c.status}.`,
        data: { screen: 'Claims', key: c.key },
      },
      trigger: null,
    });
  }
  return changes.length;
};

export const addNotificationTapListener = (onTap: (data: Record<string, any>) => void) =>
  Notifications.addNotificationResponseReceivedListener((response) => {
    onTap((response.notification.request.content.data ?? {}) as Record<string, any>);
  });
