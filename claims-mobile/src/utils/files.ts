import { Linking, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { toBase64 } from './format';

const extFor = (contentType: string) =>
  /png/i.test(contentType) ? 'png' : /jpe?g/i.test(contentType) ? 'jpg' : 'pdf';

const ALLOWED = /pdf|image\/(png|jpe?g)|octet-stream/i;

// Writes a downloaded document to app-private cache and opens the share sheet.
// Only PDF/PNG/JPEG are accepted (files are untrusted, §13).
export const shareFile = async (
  file: { kind: 'bytes'; bytes: ArrayBuffer; contentType: string } | { kind: 'base64'; base64: string; contentType: string } | { kind: 'url'; url: string },
  baseName: string
) => {
  if (file.kind === 'url') {
    // The link comes from the server: only hand https links to the browser.
    if (!/^https:\/\//i.test(file.url)) throw new Error('The document link is not secure, so it was not opened.');
    await Linking.openURL(file.url);
    return;
  }
  if (!ALLOWED.test(file.contentType)) throw new Error('The server returned an unsupported file type.');
  const type = /octet-stream/i.test(file.contentType) ? 'application/pdf' : file.contentType;
  const safe = baseName.replace(/[^\w.-]+/g, '_').slice(0, 60);
  const path = `${FileSystem.cacheDirectory}${safe}.${extFor(type)}`;
  const data = file.kind === 'bytes' ? toBase64(file.bytes) : file.base64;
  await FileSystem.writeAsStringAsync(path, data, { encoding: FileSystem.EncodingType.Base64 });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(path, { mimeType: type, dialogTitle: 'Save or share' });
  else Alert.alert('Saved', 'The document was saved to the app cache.');
};

// Phone cameras take 12-50 MP photos (5-15 MB), which blow through the upload limits
// and stall on mobile data. A bill stays readable at 2000 px on the long edge.
const MAX_EDGE = 2000;
export const shrinkPhoto = async <A extends { uri: string; width: number; height: number; mimeType?: string | null; fileSize?: number | null }>(a: A): Promise<A> => {
  const long = Math.max(a.width || 0, a.height || 0);
  if (!long || long <= MAX_EDGE) return a;
  try {
    const resize = a.width >= a.height ? { width: MAX_EDGE } : { height: MAX_EDGE };
    const out = await manipulateAsync(a.uri, [{ resize }], { compress: 0.7, format: SaveFormat.JPEG });
    const info = await FileSystem.getInfoAsync(out.uri);
    if (FileSystem.cacheDirectory && a.uri.startsWith(FileSystem.cacheDirectory)) FileSystem.deleteAsync(a.uri, { idempotent: true }).catch(() => {});
    return { ...a, uri: out.uri, width: out.width, height: out.height, mimeType: 'image/jpeg', fileSize: info.exists ? info.size : a.fileSize };
  } catch {
    return a; // keep the original rather than lose the photo
  }
};

const pad = (n: number) => String(n).padStart(2, '0');

// Camera and gallery files arrive with machine names (a UUID, "42.png"). Members see
// these names in the list and the broker sees them on the claim, so name them by
// source and time instead: photo-20261215-143005.jpg, image-20261215-143005-2.png.
export const readablePhotoName = (original: string | null | undefined, mimeType: string, source: 'camera' | 'gallery', index = 0) => {
  const ext = /png/i.test(mimeType) ? 'png' : /pdf/i.test(mimeType) ? 'pdf' : 'jpg';
  const base = (original || '').replace(/\.[a-z0-9]+$/i, '');
  // Camera shots are always renamed; gallery picks keep a real name (IMG_20261215_1430.jpg).
  const machine = source === 'camera' || !base || /^\d+$/.test(base) || /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(base);
  if (!machine) return /\.(pdf|jpe?g|png)$/i.test(original!) ? original! : `${base}.${ext}`;
  const d = new Date();
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `${source === 'camera' ? 'photo' : 'image'}-${stamp}${index ? `-${index + 1}` : ''}.${ext}`;
};

// A denied camera/photo permission. Once Android stops asking ("Don't allow" twice),
// requesting again does nothing, so point the member to the app's settings.
export const permissionDeniedAlert = (canAskAgain: boolean, what: 'camera' | 'photos', purpose: string) => {
  const label = what === 'camera' ? 'camera' : 'photo';
  if (canAskAgain) {
    Alert.alert('Permission needed', `Allow ${label} access to ${purpose}.`);
    return;
  }
  Alert.alert(
    `${what === 'camera' ? 'Camera' : 'Photo'} access is off`,
    `Turn on ${label} access for W2W Health in Settings to ${purpose}. You can also attach a PDF or image from Files.`,
    [{ text: 'Not now', style: 'cancel' }, { text: 'Open settings', onPress: () => Linking.openSettings() }]
  );
};
