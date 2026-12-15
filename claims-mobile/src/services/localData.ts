import * as FileSystem from 'expo-file-system/legacy';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { forgetHomePincode } from './hospitalSearch';

// Claim statuses the member has already been told about (see notifications.ts).
export const CLAIM_STATUS_SEEN_KEY = 'w2w.claim_status_seen';

// Medical documents the app leaves in its cache: e-cards and policy copies written for
// the share sheet, the unsent reimbursement draft, and the copies the camera, photo and
// file pickers make of attachments. Other cache entries (the HTTP cache) are left alone.
const PICKER_DIRS = new Set(['ImagePicker', 'DocumentPicker', 'ImageManipulator', 'Camera']);
const DOC_FILE = /\.(pdf|png|jpe?g|json)$/i;
const SHARED_DOC = /\.(pdf|png|jpe?g)$/i;

const cacheEntries = async () => {
  const dir = FileSystem.cacheDirectory;
  if (!dir) return { dir: '', names: [] as string[] };
  try {
    return { dir, names: await FileSystem.readDirectoryAsync(dir) };
  } catch {
    return { dir, names: [] as string[] };
  }
};

const remove = (path: string) => FileSystem.deleteAsync(path, { idempotent: true }).catch(() => {});

// Sign-out on a shared or handed-down phone must not leave someone's bills,
// discharge summaries or claim history behind.
export const wipeLocalData = async () => {
  const { dir, names } = await cacheEntries();
  await Promise.all(names.filter((n) => PICKER_DIRS.has(n) || DOC_FILE.test(n)).map((n) => remove(dir + n)));
  await AsyncStorage.removeItem(CLAIM_STATUS_SEEN_KEY).catch(() => {});
  await forgetHomePincode();
  await Notifications.dismissAllNotificationsAsync().catch(() => {});
};

// Shared documents only need to live while the share sheet has them. Clear ones from
// earlier sessions at start-up (the draft and its attachments are kept).
export const sweepSharedDocuments = async (olderThanMs = 60 * 60 * 1000) => {
  const { dir, names } = await cacheEntries();
  const cutoff = Date.now() / 1000 - olderThanMs / 1000;
  await Promise.all(
    names
      .filter((n) => SHARED_DOC.test(n))
      .map(async (n) => {
        const info = await FileSystem.getInfoAsync(dir + n).catch(() => null);
        if (info?.exists && !info.isDirectory && (info.modificationTime ?? 0) < cutoff) await remove(dir + n);
      })
  );
};
