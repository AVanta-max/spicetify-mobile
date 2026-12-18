// File import/export. Uses the system file picker and share sheet, so no storage permission is needed.
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { exportThemeJson, parseThemeJson } from '../theme/schema';

const safeName = (s) => (s || 'theme').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'theme';

/** Write JSON to the cache dir and open the Android share sheet. Returns {ok, error?}. */
export async function exportToFile(themeOrList, label) {
  try {
    const json = exportThemeJson(themeOrList);
    const path = `${FileSystem.cacheDirectory}${safeName(label)}.spicetheme.json`;
    await FileSystem.writeAsStringAsync(path, json, { encoding: FileSystem.EncodingType.UTF8 });
    if (!(await Sharing.isAvailableAsync())) return { ok: false, error: 'Sharing is not available on this device.' };
    await Sharing.shareAsync(path, { mimeType: 'application/json', dialogTitle: 'Export theme', UTI: 'public.json' });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: 'Could not export: ' + (e?.message || 'unknown error') };
  }
}

/** Let the user pick a .json file and parse it. Returns {canceled} or parseThemeJson() output or {error}. */
export async function pickThemeFile() {
  try {
    const res = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain', 'application/octet-stream'], copyToCacheDirectory: true, multiple: false });
    if (res.canceled || !res.assets?.length) return { canceled: true };
    const asset = res.assets[0];
    if (asset.size && asset.size > 512 * 1024) return { error: 'That file is too large to be a theme (limit 512 KB).' };
    const text = await FileSystem.readAsStringAsync(asset.uri, { encoding: FileSystem.EncodingType.UTF8 });
    return { ...parseThemeJson(text), fileName: asset.name };
  } catch (e) {
    return { error: 'Could not read the file: ' + (e?.message || 'unknown error') };
  }
}
export const parseThemeText = parseThemeJson;
