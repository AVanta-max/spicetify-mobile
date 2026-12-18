import { validateTheme, parseThemeJson, exportThemeJson, createTheme, uniqueName, SCHEMA_ID } from '../src/theme/schema';
import { PRESETS } from '../src/theme/presets';

const good = { schema: SCHEMA_ID, version: 1, name: 'Test', colors: { background: '#101311', surface: '#1B211D', accent: '#1ED760', text: '#F5F7F5' } };

describe('validateTheme', () => {
  test('accepts the 4 required colours and derives the rest', () => {
    const r = validateTheme(good);
    expect(r.ok).toBe(true);
    const c = r.theme.colors;
    for (const k of ['surfaceAlt', 'onAccent', 'textSecondary', 'buttonBg', 'cardBg', 'border', 'playerBg', 'progressTrack', 'progressFill', 'navBg', 'navActive', 'navInactive']) expect(c[k]).toMatch(/^#[0-9A-F]{6}$/);
    expect(r.theme.builtin).toBe(false);
  });
  test('normalises short/lowercase hex', () => expect(validateTheme({ ...good, colors: { ...good.colors, accent: '#0af' } }).theme.colors.accent).toBe('#00AAFF'));
  test.each([
    ['not an object', 'hello'], ['array', []], ['null', null],
    ['no name', { ...good, name: '  ' }],
    ['missing colour', { ...good, colors: { background: '#000000' } }],
    ['bad hex', { ...good, colors: { ...good.colors, accent: 'green' } }],
    ['wrong schema', { ...good, schema: 'other' }],
    ['future version', { ...good, version: 99 }],
    ['bad font', { ...good, typography: { fontFamily: 'comic' } }],
    ['scale out of range', { ...good, typography: { scale: 3 } }],
    ['bad density', { ...good, spacing: { density: 'huge' } }],
    ['radius out of range', { ...good, shape: { radius: 100 } }],
    ['effect not boolean', { ...good, effects: { glow: 'yes' } }],
  ])('rejects %s', (_n, raw) => { const r = validateTheme(raw); expect(r.ok).toBe(false); expect(r.errors.length).toBeGreaterThan(0); expect(r.theme).toBeNull(); });
  test('ignores unknown colour keys with a warning', () => { const r = validateTheme({ ...good, colors: { ...good.colors, banana: '#FFFFFF' } }); expect(r.ok).toBe(true); expect(r.theme.colors.banana).toBeUndefined(); expect(r.warnings.join()).toMatch(/banana/); });
  test('cannot smuggle builtin:true or a preset id through import', () => {
    const r = validateTheme({ ...good, builtin: true, id: 'builtin-spotify-green' });
    expect(r.theme.builtin).toBe(false);
    expect(r.theme.id).not.toBe('builtin-spotify-green');
  });
  test('warns on unreadable colours but still accepts', () => {
    const r = validateTheme({ ...good, colors: { ...good.colors, text: '#111311' } });
    expect(r.ok).toBe(true); expect(r.warnings.join()).toMatch(/low contrast/);
  });
});
describe('presets', () => {
  test('all built-ins are valid, unique and flagged builtin', () => {
    const ids = new Set();
    for (const p of PRESETS) { expect(p.builtin).toBe(true); expect(validateTheme(p).ok).toBe(true); ids.add(p.id); }
    expect(ids.size).toBe(PRESETS.length);
    expect(PRESETS.length).toBe(7);
  });
  test('Spotify Green keeps the exact v0.1 colours', () => expect(PRESETS[0].colors).toMatchObject({ accent: '#1ED760', background: '#101311', surface: '#1B211D', text: '#F5F7F5' }));
});
describe('import/export', () => {
  test('roundtrip single theme', () => {
    const t = createTheme({ name: 'Round', colors: good.colors, typography: { fontFamily: 'serif', scale: 1.1 }, effects: { glow: true } });
    const parsed = parseThemeJson(exportThemeJson(t));
    expect(parsed.fatal).toBeNull(); expect(parsed.themes).toHaveLength(1);
    expect(parsed.themes[0]).toMatchObject({ name: 'Round', typography: { fontFamily: 'serif', scale: 1.1 }, effects: { glow: true } });
    expect(JSON.parse(exportThemeJson(t)).builtin).toBeUndefined();
  });
  test('pack import keeps valid themes and reports skipped ones', () => {
    const p = parseThemeJson(JSON.stringify({ themes: [good, { name: 'bad' }, { ...good, name: 'Two' }] }));
    expect(p.themes.map((t) => t.name)).toEqual(['Test', 'Two']);
    expect(p.skipped).toHaveLength(1); expect(p.skipped[0].name).toBe('bad');
  });
  test('array import', () => expect(parseThemeJson(JSON.stringify([good, good])).themes).toHaveLength(2));
  test.each([['empty', ''], ['whitespace', '   '], ['garbage', '{nope'], ['too big', ' '.repeat(600 * 1024)], ['non-string', null]])('fatal on %s', (_n, text) => expect(parseThemeJson(text).fatal).toBeTruthy());
  test('BOM tolerated', () => expect(parseThemeJson('\uFEFF' + JSON.stringify(good)).themes).toHaveLength(1));
  test('uniqueName', () => { expect(uniqueName('A', ['b'])).toBe('A'); expect(uniqueName('A', ['a'])).toBe('A (2)'); expect(uniqueName('A', ['A', 'A (2)'])).toBe('A (3)'); });
});

import { recolor, deriveColors } from '../src/theme/schema';
describe('recolor (linked derived colours)', () => {
  const base = PRESETS[1].colors; // Midnight Violet: all derived
  test('changing accent also moves linked roles', () => {
    const c = recolor(base, 'accent', '#FF0000');
    expect(c.accent).toBe('#FF0000');
    for (const k of ['buttonBg', 'progressFill', 'navActive']) expect(c[k]).toBe('#FF0000');
    expect(c.onAccent).toBe(deriveColors({ ...base, accent: '#FF0000', onAccent: undefined }).onAccent);
  });
  test('an explicitly customised role is not overwritten by later core edits', () => {
    const a = recolor(base, 'buttonBg', '#00FF00');
    const b = recolor(a, 'accent', '#FF0000');
    expect(b.buttonBg).toBe('#00FF00'); expect(b.progressFill).toBe('#FF0000');
  });
  test('null returns a derived role to automatic', () => {
    const a = recolor(recolor(base, 'buttonBg', '#00FF00'), 'buttonBg', null);
    expect(a.buttonBg).toBe(base.accent);
  });
  test('derived-of-derived follows overrides (navInactive follows textSecondary)', () => {
    const a = recolor(base, 'textSecondary', '#123456');
    expect(a.navInactive).toBe('#123456');
    expect(recolor(a, 'text', '#FFFFFF').textSecondary).toBe('#123456');
  });
  test('result is always a complete valid colour set', () => {
    for (const k of ['background', 'surface', 'accent', 'text', 'border']) for (const v of ['#000000', '#FFFFFF', '#12AB34']) {
      const c = recolor(base, k, v); expect(Object.keys(c)).toHaveLength(17); Object.values(c).forEach((x) => expect(x).toMatch(/^#[0-9A-F]{6}$/));
    }
  });
});
