import { Linking, Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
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
