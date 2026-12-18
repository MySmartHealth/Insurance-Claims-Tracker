import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { registerDevice, unregisterDevice } from './auth';
import { CLAIM_STATUS_SEEN_KEY } from './localData';
import { claimStatusText } from '../utils/format';

// Claim status notifications.
//
// 1. Push: the native FCM/APNs device token is registered with Smart CRM
//    (POST /api/v2/mobile/device/register/) so the portal can push claim updates;
//    it is unregistered on logout.
// 2. Local: every time claims are refreshed, statuses are compared with the last
//    seen set and a local notification is posted for each change, so users are
//    told about progress even before server-side push is live.

const TOKEN_KEY = 'w2w.push_token';
const SEEN_KEY = CLAIM_STATUS_SEEN_KEY;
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
    // Native token: FCM on Android (needs google-services.json), APNs on iOS
    const token = (await Notifications.getDevicePushTokenAsync()).data as string;
    if (!token) return null;
    const deviceId = Device.osBuildId || Device.modelName || undefined;
    await registerDevice(token, Platform.OS === 'ios' ? 'ios' : 'android', deviceId);
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return token;
  } catch {
    // FCM not configured for this build, or the server rejected it: alerts
    // still work locally (see notifyStatusChanges)
    return null;
  }
};

export const unregisterPush = async () => {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (!token) return;
  try {
    await unregisterDevice(token);
  } catch {
    // best effort
  }
  await AsyncStorage.removeItem(TOKEN_KEY);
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
    // claimStatusText: a status saved as a raw code before an update ("submitted_to_broker")
    // is the same status as its plain wording now, not a change.
    if (!first && seen[r.key] && claimStatusText(seen[r.key]) !== claimStatusText(r.status)) changes.push(r);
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

export const addNotificationTapListener = (onTap: (data: Record<string, any>) => void) => {
  const dataOf = (r: Notifications.NotificationResponse) => (r.notification.request.content.data ?? {}) as Record<string, any>;
  // A tap that launched the app from cold fires before this listener exists: replay it once.
  Notifications.getLastNotificationResponseAsync()
    .then((r) => {
      if (r) {
        onTap(dataOf(r));
        Notifications.clearLastNotificationResponseAsync?.().catch(() => {});
      }
    })
    .catch(() => {});
  return Notifications.addNotificationResponseReceivedListener((r) => onTap(dataOf(r)));
};
