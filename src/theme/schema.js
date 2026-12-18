// Theme JSON format, defaults, derivation and validation. Pure JS (unit-tested).
import { normalizeHex, mix, readableOn, contrastRatio } from '../utils/color';

export const SCHEMA_ID = 'spicetify-mobile.theme';
export const SCHEMA_VERSION = 1;

/** Colour roles. `required` roles must exist in imported files; the rest are derived when missing. */
export const COLOR_ROLES = [
  { key: 'background', label: 'Background', group: 'Base', required: true },
  { key: 'surface', label: 'Surface', group: 'Base', required: true },
  { key: 'surfaceAlt', label: 'Surface (raised)', group: 'Base' },
  { key: 'accent', label: 'Accent', group: 'Accent', required: true },
  { key: 'onAccent', label: 'Text on accent', group: 'Accent' },
  { key: 'text', label: 'Primary text', group: 'Text', required: true },
  { key: 'textSecondary', label: 'Secondary text', group: 'Text' },
  { key: 'buttonBg', label: 'Button', group: 'Components' },
  { key: 'buttonText', label: 'Button text', group: 'Components' },
  { key: 'cardBg', label: 'Card', group: 'Components' },
  { key: 'border', label: 'Borders', group: 'Components' },
  { key: 'playerBg', label: 'Player card', group: 'Player' },
  { key: 'progressTrack', label: 'Progress track', group: 'Player' },
  { key: 'progressFill', label: 'Progress fill', group: 'Player' },
  { key: 'navBg', label: 'Navigation bar', group: 'Navigation' },
  { key: 'navActive', label: 'Nav active', group: 'Navigation' },
  { key: 'navInactive', label: 'Nav inactive', group: 'Navigation' },
];
export const COLOR_GROUPS = ['Base', 'Accent', 'Text', 'Components', 'Player', 'Navigation'];
const REQUIRED = COLOR_ROLES.filter((r) => r.required).map((r) => r.key);
const ROLE_KEYS = COLOR_ROLES.map((r) => r.key);

// Android system font families only -> no font files to ship or download.
export const FONT_FAMILIES = {
  sans: { label: 'Sans', family: 'sans-serif' },
  medium: { label: 'Medium', family: 'sans-serif-medium' },
  condensed: { label: 'Condensed', family: 'sans-serif-condensed' },
  serif: { label: 'Serif', family: 'serif' },
  mono: { label: 'Mono', family: 'monospace' },
};
export const HEADING_WEIGHTS = ['600', '700', '800', '900'];
export const DENSITIES = { compact: 0.8, comfortable: 1, spacious: 1.25 };
export const LIMITS = { scale: [0.85, 1.3], radius: [0, 32], name: 40, author: 40, description: 140 };

export const DEFAULT_TYPOGRAPHY = { fontFamily: 'sans', scale: 1, headingWeight: '800' };
export const DEFAULT_SPACING = { density: 'comfortable' };
export const DEFAULT_SHAPE = { radius: 20 };
export const DEFAULT_EFFECTS = { glow: false, outlines: false };

/** Fill every optional colour role from the four required ones (explicit values win). */
export function deriveColors(core) {
  const c = { ...core };
  const { background: bg, surface, accent, text } = c;
  c.surfaceAlt ??= mix(surface, text, 0.08);
  c.onAccent ??= readableOn(accent);
  c.textSecondary ??= mix(text, bg, 0.42);
  c.buttonBg ??= accent;
  c.buttonText ??= readableOn(c.buttonBg);
  c.cardBg ??= surface;
  c.border ??= mix(bg, text, 0.14);
  c.playerBg ??= surface;
  c.progressTrack ??= mix(surface, text, 0.2);
  c.progressFill ??= accent;
  c.navBg ??= mix(bg, surface, 0.55);
  c.navActive ??= accent;
  c.navInactive ??= c.textSecondary;
  return c;
}

export function makeId() {
  return 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

/** Build a complete theme object from partial input (trusted input, e.g. presets or "new theme"). */
export function createTheme(partial = {}) {
  const base = partial.colors || {};
  return {
    schema: SCHEMA_ID,
    version: SCHEMA_VERSION,
    id: partial.id || makeId(),
    name: partial.name || 'Untitled theme',
    author: partial.author || '',
    description: partial.description || '',
    builtin: !!partial.builtin,
    ...(partial.basedOn ? { basedOn: partial.basedOn } : {}),
    colors: deriveColors(base),
    typography: { ...DEFAULT_TYPOGRAPHY, ...(partial.typography || {}) },
    spacing: { ...DEFAULT_SPACING, ...(partial.spacing || {}) },
    shape: { ...DEFAULT_SHAPE, ...(partial.shape || {}) },
    effects: { ...DEFAULT_EFFECTS, ...(partial.effects || {}) },
  };
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/**
 * Validate untrusted theme data (imported file, stored data).
 * Returns { ok, errors[], warnings[], theme }. `theme` is only set when ok.
 * Imported themes never keep `builtin: true`.
 */
export function validateTheme(raw, { keepId = false } = {}) {
  const errors = [], warnings = [];
  if (!isObj(raw)) return { ok: false, errors: ['Theme must be a JSON object.'], warnings, theme: null };

  if (raw.schema !== undefined && raw.schema !== SCHEMA_ID) errors.push(`Unknown schema "${String(raw.schema)}" (expected "${SCHEMA_ID}").`);
  if (raw.schema === undefined) warnings.push('No "schema" field; assuming a Spicetify Mobile theme.');
  if (raw.version !== undefined && (!Number.isInteger(raw.version) || raw.version < 1)) errors.push('"version" must be a positive integer.');
  else if (raw.version > SCHEMA_VERSION) errors.push(`Theme version ${raw.version} is newer than this app supports (${SCHEMA_VERSION}). Update the app.`);

  const name = str(raw.name, LIMITS.name);
  if (!name) errors.push('"name" is required (1–40 characters).');
  if (typeof raw.name === 'string' && raw.name.trim().length > LIMITS.name) warnings.push(`Name was longer than ${LIMITS.name} characters and was shortened.`);

  const colors = {};
  if (!isObj(raw.colors)) errors.push('"colors" object is required.');
  else {
    for (const k of REQUIRED) if (raw.colors[k] === undefined) errors.push(`Missing required colour "${k}".`);
    for (const [k, v] of Object.entries(raw.colors)) {
      if (!ROLE_KEYS.includes(k)) { warnings.push(`Unknown colour "${k}" ignored.`); continue; }
      const hex = normalizeHex(v);
      if (!hex) errors.push(`Colour "${k}" is not a valid hex value (use #RGB or #RRGGBB): ${JSON.stringify(v)}`);
      else colors[k] = hex;
    }
  }

  const typography = { ...DEFAULT_TYPOGRAPHY };
  if (raw.typography !== undefined) {
    if (!isObj(raw.typography)) errors.push('"typography" must be an object.');
    else {
      const t = raw.typography;
      if (t.fontFamily !== undefined) FONT_FAMILIES[t.fontFamily] ? (typography.fontFamily = t.fontFamily) : errors.push(`typography.fontFamily must be one of: ${Object.keys(FONT_FAMILIES).join(', ')}.`);
      if (t.scale !== undefined) (typeof t.scale === 'number' && t.scale >= LIMITS.scale[0] && t.scale <= LIMITS.scale[1]) ? (typography.scale = t.scale) : errors.push(`typography.scale must be a number between ${LIMITS.scale[0]} and ${LIMITS.scale[1]}.`);
      if (t.headingWeight !== undefined) HEADING_WEIGHTS.includes(String(t.headingWeight)) ? (typography.headingWeight = String(t.headingWeight)) : errors.push(`typography.headingWeight must be one of ${HEADING_WEIGHTS.join(', ')}.`);
    }
  }
  const spacing = { ...DEFAULT_SPACING };
  if (raw.spacing !== undefined) {
    if (!isObj(raw.spacing)) errors.push('"spacing" must be an object.');
    else if (raw.spacing.density !== undefined) DENSITIES[raw.spacing.density] ? (spacing.density = raw.spacing.density) : errors.push(`spacing.density must be one of: ${Object.keys(DENSITIES).join(', ')}.`);
  }
  const shape = { ...DEFAULT_SHAPE };
  if (raw.shape !== undefined) {
    if (!isObj(raw.shape)) errors.push('"shape" must be an object.');
    else if (raw.shape.radius !== undefined) (typeof raw.shape.radius === 'number' && raw.shape.radius >= LIMITS.radius[0] && raw.shape.radius <= LIMITS.radius[1]) ? (shape.radius = Math.round(raw.shape.radius)) : errors.push(`shape.radius must be a number between ${LIMITS.radius[0]} and ${LIMITS.radius[1]}.`);
  }
  const effects = { ...DEFAULT_EFFECTS };
  if (raw.effects !== undefined) {
    if (!isObj(raw.effects)) errors.push('"effects" must be an object.');
    else for (const k of Object.keys(DEFAULT_EFFECTS)) if (raw.effects[k] !== undefined) typeof raw.effects[k] === 'boolean' ? (effects[k] = raw.effects[k]) : errors.push(`effects.${k} must be true or false.`);
  }

  if (errors.length) return { ok: false, errors, warnings, theme: null };

  const theme = createTheme({
    id: keepId && typeof raw.id === 'string' && raw.id ? raw.id : undefined,
    name,
    author: str(raw.author, LIMITS.author),
    description: str(raw.description, LIMITS.description),
    basedOn: typeof raw.basedOn === 'string' ? raw.basedOn : undefined,
    colors, typography, spacing, shape, effects,
  });
  warnings.push(...readabilityWarnings(theme));
  return { ok: true, errors, warnings, theme };
}

/** Non-blocking accessibility hints. */
export function readabilityWarnings(theme) {
  const w = [], c = theme.colors;
  const check = (fg, bg, min, msg) => { if (contrastRatio(c[fg], c[bg]) < min) w.push(msg); };
  check('text', 'background', 4.5, 'Primary text has low contrast on the background.');
  check('textSecondary', 'background', 3, 'Secondary text has low contrast on the background.');
  check('accent', 'background', 3, 'Accent has low contrast on the background.');
  check('onAccent', 'accent', 4.5, 'Text on accent has low contrast.');
  return w;
}

/** Serialise one theme for export (no builtin flag). */
export function serializeTheme(theme) {
  const { builtin, ...rest } = theme; // eslint-disable-line no-unused-vars
  return rest;
}
export function exportThemeJson(themeOrList) {
  if (Array.isArray(themeOrList)) return JSON.stringify({ schema: SCHEMA_ID + '.pack', version: SCHEMA_VERSION, themes: themeOrList.map(serializeTheme) }, null, 2);
  return JSON.stringify(serializeTheme(themeOrList), null, 2);
}

/**
 * Parse an import file/paste: a single theme, an array of themes, or a pack {themes:[...]}.
 * Returns { themes[], skipped: [{index,name,errors}], warnings[], fatal }.
 */
export function parseThemeJson(text, { maxThemes = 50, maxBytes = 512 * 1024 } = {}) {
  const out = { themes: [], skipped: [], warnings: [], fatal: null };
  if (typeof text !== 'string' || !text.trim()) { out.fatal = 'The file is empty.'; return out; }
  if (text.length > maxBytes) { out.fatal = 'The file is too large to be a theme (limit 512 KB).'; return out; }
  let data;
  try { data = JSON.parse(text.replace(/^\uFEFF/, '')); } catch (e) { out.fatal = 'Not valid JSON: ' + e.message; return out; }
  const list = Array.isArray(data) ? data : isObj(data) && Array.isArray(data.themes) ? data.themes : [data];
  if (list.length > maxThemes) { out.fatal = `Too many themes in one file (max ${maxThemes}).`; return out; }
  list.forEach((raw, index) => {
    const r = validateTheme(raw);
    if (r.ok) { out.themes.push(r.theme); r.warnings.forEach((w) => out.warnings.push(`${r.theme.name}: ${w}`)); }
    else out.skipped.push({ index, name: isObj(raw) && typeof raw.name === 'string' ? raw.name : `#${index + 1}`, errors: r.errors });
  });
  if (!out.themes.length && !out.skipped.length) out.fatal = 'No themes found in the file.';
  return out;
}

/** Make an unused name: "Foo" -> "Foo (2)". */
export function uniqueName(name, existing) {
  const taken = new Set(existing.map((n) => n.toLowerCase()));
  if (!taken.has(name.toLowerCase())) return name;
  let i = 2;
  while (taken.has(`${name} (${i})`.toLowerCase())) i++;
  return `${name} (${i})`.slice(0, LIMITS.name + 5);
}

const CORE = ['background', 'surface', 'accent', 'text'];
/**
 * Change one colour role. Derived roles stay "linked" (they follow accent/background/etc.) until the
 * user sets them explicitly; passing hex=null on a derived role returns it to automatic.
 */
export function recolor(colors, key, hex) {
  const core = {}; CORE.forEach((k) => { core[k] = colors[k]; });
  const overrides = {};
  for (const r of COLOR_ROLES) { // ROLE order == derivation order
    if (r.required) continue;
    const auto = deriveColors({ ...core, ...overrides })[r.key];
    if (colors[r.key] !== auto) overrides[r.key] = colors[r.key];
  }
  if (CORE.includes(key)) core[key] = hex; else if (hex === null) delete overrides[key]; else overrides[key] = hex;
  return deriveColors({ ...core, ...overrides });
}
