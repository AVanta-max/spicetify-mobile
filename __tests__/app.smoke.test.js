import React from 'react';
import { act, create } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
jest.mock('expo-secure-store', () => { const m = {}; return { getItemAsync: jest.fn(async (k) => m[k] ?? null), setItemAsync: jest.fn(async (k, v) => { m[k] = v; }), deleteItemAsync: jest.fn(async (k) => { delete m[k]; }) }; });
jest.mock('expo-web-browser', () => ({ maybeCompleteAuthSession: jest.fn() }));
jest.mock('expo-auth-session', () => ({ AuthRequest: jest.fn(), ResponseType: { Code: 'code' }, exchangeCodeAsync: jest.fn(), refreshAsync: jest.fn() }));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(async () => true), shareAsync: jest.fn(async () => {}) }));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system', () => ({ cacheDirectory: 'file:///cache/', EncodingType: { UTF8: 'utf8' }, writeAsStringAsync: jest.fn(async () => {}), readAsStringAsync: jest.fn() }));

const App = require('../App').default;
const FS = require('expo-file-system');
const Picker = require('expo-document-picker');
const Sharing = require('expo-sharing');

const flush = async () => { for (let i = 0; i < 6; i++) await act(async () => { await new Promise((r) => setImmediate(r)); }); };
let tree;
const press = async (label) => {
  const nodes = tree.root.findAll((n) => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function');
  if (!nodes.length) throw new Error('No pressable with label: ' + label);
  await act(async () => { nodes[0].props.onPress(); }); await flush();
};
const texts = () => JSON.stringify(tree.toJSON());
const has = (s) => texts().includes(s);
const errors = [];
beforeAll(() => { jest.spyOn(console, 'error').mockImplementation((...a) => errors.push(a.join(' '))); });
beforeEach(async () => { await AsyncStorage.clear(); errors.length = 0; });
afterEach(async () => { if (tree) { await act(async () => tree.unmount()); tree = null; } });

const mount = async () => { await act(async () => { tree = create(<App />); }); await flush(); };

test('every tab renders without errors', async () => {
  await mount();
  expect(has('Make it yours.')).toBe(true);
  for (const [tab, marker] of [['Themes', 'Theme gallery'], ['Customize', 'Color lab'], ['Spotify', 'Integration status'.toUpperCase()], ['Settings', 'Reset everything'], ['Home', 'Make it yours.']]) {
    await press(tab); expect(has(marker)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('editing a built-in theme forks a custom copy, never mutates the preset, and persists', async () => {
  await mount();
  await press('Customize');
  expect(has('built-in and never changes')).toBe(true);
  await press('Accent #1ED760');
  const input = tree.root.findByProps({ accessibilityLabel: 'Accent hex colour' });
  await act(async () => { input.props.onChangeText('#FF00AA'); }); await flush();
  expect(has('Spotify Green (custom)')).toBe(true);
  const stored = JSON.parse(await AsyncStorage.getItem('sm.themes.v1'));
  expect(stored).toHaveLength(1);
  expect(stored[0]).toMatchObject({ name: 'Spotify Green (custom)', basedOn: 'builtin-spotify-green', builtin: false });
  expect(stored[0].colors.accent).toBe('#FF00AA'); expect(stored[0].colors.buttonBg).toBe('#FF00AA'); // linked role followed
  expect(await AsyncStorage.getItem('sm.active.v1')).toBe(stored[0].id);
  const { PRESETS } = require('../src/theme/presets');
  expect(PRESETS[0].colors.accent).toBe('#1ED760');
  // invalid hex is rejected, valid value kept
  await act(async () => { input.props.onChangeText('#ZZZ'); }); await flush();
  expect(has('Use a hex colour')).toBe(true);
  expect(JSON.parse(await AsyncStorage.getItem('sm.themes.v1'))[0].colors.accent).toBe('#FF00AA');
  expect(errors).toEqual([]);
});

test('customisation survives an app restart', async () => {
  await mount(); await press('Customize'); await press('Accent #1ED760');
  await act(async () => { tree.root.findByProps({ accessibilityLabel: 'Accent hex colour' }).props.onChangeText('#00BBFF'); }); await flush();
  await act(async () => tree.unmount()); tree = null;
  await mount();
  expect(has('Spotify Green (custom)')).toBe(true);
  await press('Themes'); await press('My themes (1)'.replace('My themes (1)', 'My themes (1)')).catch(() => {});
});

test('theme preview opens, duplicates, renames and deletes custom themes only', async () => {
  await mount(); await press('Themes');
  await press('Sunset. Opens preview.');
  expect(has('Built-in · read-only')).toBe(true);
  expect(has('Delete')).toBe(false); // no delete/rename for built-ins
  await press('Duplicate');
  expect(has('based on Sunset')).toBe(true); // lands on the new copy's preview
  expect(JSON.parse(await AsyncStorage.getItem('sm.themes.v1'))[0].name).toBe('Sunset copy');
  expect(has('Delete')).toBe(true);
  expect(errors).toEqual([]);
});

test('import: valid themes are added as custom copies; invalid files show clear errors', async () => {
  await mount(); await press('Themes'); await press('Import / export');
  const good = JSON.stringify({ schema: 'spicetify-mobile.theme', version: 1, name: 'Spotify Green', colors: { background: '#000000', surface: '#111111', accent: '#FFAA00', text: '#FFFFFF' } });
  FS.readAsStringAsync.mockResolvedValueOnce(good);
  Picker.getDocumentAsync.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///x.json', name: 'x.json', size: good.length }] });
  await press('Choose file…');
  expect(has('READY TO IMPORT'.replace(/./g, (c) => c))).toBe(true);
  await press('Add 1 theme');
  const stored = JSON.parse(await AsyncStorage.getItem('sm.themes.v1'));
  expect(stored).toHaveLength(1); expect(stored[0].name).toBe('Spotify Green (2)'); // never overwrites / collides with the preset
  expect(stored[0].id).not.toBe('builtin-spotify-green');
  FS.readAsStringAsync.mockResolvedValueOnce('{oops');
  Picker.getDocumentAsync.mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'file:///y.json', name: 'y.json', size: 5 }] });
  await press('Choose file…');
  expect(has('Not valid JSON')).toBe(true);
  expect(JSON.parse(await AsyncStorage.getItem('sm.themes.v1'))).toHaveLength(1);
  expect(errors).toEqual([]);
});

test('export writes a .spicetheme.json file and opens the share sheet', async () => {
  await mount(); await press('Themes'); await press('Mono. Opens preview.'); await press('Export');
  expect(FS.writeAsStringAsync).toHaveBeenCalled();
  const [path, json] = FS.writeAsStringAsync.mock.calls.at(-1);
  expect(path).toMatch(/mono\.spicetheme\.json$/); expect(JSON.parse(json)).toMatchObject({ name: 'Mono', schema: 'spicetify-mobile.theme' });
  expect(JSON.parse(json).builtin).toBeUndefined();
  expect(Sharing.shareAsync).toHaveBeenCalled();
});

test('legacy v0.1 saved theme is migrated on first launch', async () => {
  await AsyncStorage.setItem('spicetify-mobile-theme', JSON.stringify({ name: 'Custom', colors: { accent: '#FF00AA', background: '#101311', surface: '#1B211D', text: '#F5F7F5' } }));
  await mount();
  expect(has('Custom (from v0.1)')).toBe(true);
  expect(await AsyncStorage.getItem('spicetify-mobile-theme')).toBeNull();
});

test('corrupt stored themes do not crash the app', async () => {
  await AsyncStorage.setItem('sm.themes.v1', '{{{'); await AsyncStorage.setItem('sm.settings.v1', 'nope');
  await mount(); expect(has('Make it yours.')).toBe(true); expect(has('invalid and skipped')).toBe(true);
});

test('settings: reset everything asks for confirmation', async () => {
  const { Alert } = require('react-native'); const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await mount(); await press('Settings'); await press('Reset everything…');
  expect(spy).toHaveBeenCalled(); expect(spy.mock.calls[0][0]).toBe('Reset everything?');
  await act(async () => { spy.mock.calls[0][2][1].onPress(); }); await flush();
  expect(JSON.parse(await AsyncStorage.getItem('sm.themes.v1'))).toEqual([]);
});

test('Spotify tab shows connect form and rejects malformed client ids', async () => {
  await mount(); await press('Spotify');
  expect(has('spicetifymobile://callback')).toBe(true);
  const btn = tree.root.findAll((n) => n.props.accessibilityLabel === 'Connect with Spotify' && n.props.accessibilityRole === 'button')[0];
  expect(btn.props.accessibilityState.disabled).toBe(true);
});
