import AsyncStorage from '@react-native-async-storage/async-storage';
import { validateTheme, createTheme } from '../theme/schema';
import { PRESETS } from '../theme/presets';

export const KEYS = {
  themes: 'sm.themes.v1',
  active: 'sm.active.v1',
  settings: 'sm.settings.v1',
  legacy: 'spicetify-mobile-theme', // v0.1 single-theme key
};
export const DEFAULT_SETTINGS = { reducedMotion: false, applyToApp: true };

async function getJson(key) {
  const raw = await AsyncStorage.getItem(key);
  if (raw == null) return null;
  try { return JSON.parse(raw); } catch { return undefined; } // undefined = corrupt
}

/** Load custom themes; invalid stored entries are dropped (and counted) rather than crashing the app. */
export async function loadCustomThemes() {
  const data = await getJson(KEYS.themes);
  if (!Array.isArray(data)) return { themes: [], dropped: data === undefined ? 1 : 0 };
  const themes = []; let dropped = 0; const seen = new Set(PRESETS.map((p) => p.id));
  for (const raw of data) {
    const r = validateTheme(raw, { keepId: true });
    if (r.ok && !seen.has(r.theme.id)) { themes.push(r.theme); seen.add(r.theme.id); } else dropped++;
  }
  return { themes, dropped };
}
export const saveCustomThemes = (themes) => AsyncStorage.setItem(KEYS.themes, JSON.stringify(themes));

export async function loadActiveId() { return (await AsyncStorage.getItem(KEYS.active)) || null; }
export const saveActiveId = (id) => AsyncStorage.setItem(KEYS.active, id);

export async function loadSettings() {
  const s = await getJson(KEYS.settings);
  return { ...DEFAULT_SETTINGS, ...(s && typeof s === 'object' ? s : {}) };
}
export const saveSettings = (s) => AsyncStorage.setItem(KEYS.settings, JSON.stringify(s));

/**
 * v0.1 stored one {name, colors:{accent,background,surface,text}} blob. Convert it once into a
 * custom theme (unless it is just an unmodified preset) so no user choice is silently lost.
 */
export async function migrateLegacy(existingCustom) {
  const legacy = await getJson(KEYS.legacy);
  if (legacy === null) return null;
  await AsyncStorage.removeItem(KEYS.legacy);
  if (!legacy || !legacy.colors) return null;
  const same = PRESETS.find((p) => ['accent', 'background', 'surface', 'text'].every((k) => p.colors[k].toLowerCase() === String(legacy.colors[k]).toLowerCase()));
  if (same) return { activeId: same.id, theme: null };
  const r = validateTheme({ name: String(legacy.name || 'Imported v0.1 theme').slice(0, 30), colors: legacy.colors });
  if (!r.ok) return null;
  const theme = createTheme({ ...r.theme, name: r.theme.name + ' (from v0.1)' });
  return existingCustom.some((t) => t.name === theme.name) ? null : { activeId: theme.id, theme };
}
