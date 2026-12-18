import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadCustomThemes, saveCustomThemes, migrateLegacy, KEYS, loadSettings, DEFAULT_SETTINGS } from '../src/storage/themeStore';
import { createTheme } from '../src/theme/schema';

beforeEach(() => AsyncStorage.clear());
const colors = { background: '#101311', surface: '#1B211D', accent: '#FF00AA', text: '#F5F7F5' };

test('custom themes persist and reload with the same content', async () => {
  const t = createTheme({ name: 'Mine', colors, shape: { radius: 8 } });
  await saveCustomThemes([t]);
  const { themes, dropped } = await loadCustomThemes();
  expect(dropped).toBe(0); expect(themes).toHaveLength(1);
  expect(themes[0]).toMatchObject({ id: t.id, name: 'Mine', shape: { radius: 8 } });
  expect(themes[0].colors.accent).toBe('#FF00AA');
});
test('corrupt storage does not throw and is reported', async () => {
  await AsyncStorage.setItem(KEYS.themes, '{broken');
  expect(await loadCustomThemes()).toEqual({ themes: [], dropped: 1 });
});
test('invalid entries and entries colliding with built-in ids are dropped', async () => {
  await AsyncStorage.setItem(KEYS.themes, JSON.stringify([{ name: 'x' }, { ...createTheme({ name: 'Evil', colors }), id: 'builtin-spotify-green' }, createTheme({ name: 'Ok', colors })]));
  const r = await loadCustomThemes();
  expect(r.themes.map((t) => t.name)).toEqual(['Ok']); expect(r.dropped).toBe(2);
});
test('settings default + merge', async () => {
  expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  await AsyncStorage.setItem(KEYS.settings, JSON.stringify({ reducedMotion: true }));
  expect(await loadSettings()).toEqual({ ...DEFAULT_SETTINGS, reducedMotion: true });
});
describe('legacy v0.1 migration', () => {
  test('custom accent becomes a custom theme and legacy key is removed', async () => {
    await AsyncStorage.setItem(KEYS.legacy, JSON.stringify({ name: 'Custom', colors: { accent: '#FF00AA', background: '#101311', surface: '#1B211D', text: '#F5F7F5' } }));
    const m = await migrateLegacy([]);
    expect(m.theme.colors.accent).toBe('#FF00AA'); expect(m.activeId).toBe(m.theme.id);
    expect(await AsyncStorage.getItem(KEYS.legacy)).toBeNull();
  });
  test('an untouched preset maps back to the preset', async () => {
    await AsyncStorage.setItem(KEYS.legacy, JSON.stringify({ name: 'Sunset', colors: { accent: '#FF784F', background: '#170F0D', surface: '#291B17', text: '#FFF4EF' } }));
    expect(await migrateLegacy([])).toEqual({ activeId: 'builtin-sunset', theme: null });
  });
  test('no legacy data -> null; garbage -> null', async () => {
    expect(await migrateLegacy([])).toBeNull();
    await AsyncStorage.setItem(KEYS.legacy, '{bad'); expect(await migrateLegacy([])).toBeNull();
  });
});
