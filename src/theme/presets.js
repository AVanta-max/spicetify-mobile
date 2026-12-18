import { createTheme } from './schema';

const P = (id, name, description, colors, extra = {}) =>
  createTheme({ id: 'builtin-' + id, name, description, author: 'Spicetify Mobile', builtin: true, colors, ...extra });

export const PRESETS = [
  // Colours of the original v0.1 look are kept exactly (incl. its muted text / border / nav values).
  P('spotify-green', 'Spotify Green', 'Classic • Fresh', {
    accent: '#1ED760', background: '#101311', surface: '#1B211D', text: '#F5F7F5',
    surfaceAlt: '#252D27', textSecondary: '#8E9991', border: '#303A32', navBg: '#141915',
  }),
  P('midnight-violet', 'Midnight Violet', 'Deep • Atmospheric', { accent: '#A78BFA', background: '#100D18', surface: '#21192D', text: '#F6F0FF' }),
  P('arctic-blue', 'Arctic Blue', 'Cool • Minimal', { accent: '#55C7F4', background: '#0C1319', surface: '#17232C', text: '#EFF8FC' }),
  P('sunset', 'Sunset', 'Warm • Bold', { accent: '#FF784F', background: '#170F0D', surface: '#291B17', text: '#FFF4EF' }),
  P('rose-gold', 'Rose Gold', 'Soft • Elegant', { accent: '#F3A6B8', background: '#170F13', surface: '#291B22', text: '#FFF3F7' }),
  P('mono', 'Mono', 'Pure • Focused', { accent: '#FFFFFF', background: '#090909', surface: '#1C1C1C', text: '#F5F5F5' }),
  P('daylight', 'Daylight', 'Light • Clean', { accent: '#14803C', background: '#F4F6F4', surface: '#FFFFFF', text: '#111611' }, { shape: { radius: 16 } }),
];
export const DEFAULT_THEME_ID = 'builtin-spotify-green';
export const getPreset = (id) => PRESETS.find((p) => p.id === id) || null;
export const DEFAULT_THEME = getPreset(DEFAULT_THEME_ID);
