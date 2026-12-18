// Pure helpers (no React Native imports) for the native MediaSession bridge, so they are unit-testable.
export const SPOTIFY_PACKAGE = 'com.spotify.music';
export const STATUSES = ['ok', 'no-access', 'not-running', 'idle'];
const MAX_DATA_URI = 700 * 1024; // refuse absurd payloads

const str = (v, max = 300) => (typeof v === 'string' ? v.slice(0, max) : '');
const ms = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);
export const safeArtwork = (u) => {
  if (typeof u !== 'string') return null;
  if (/^(https|content):\/\//i.test(u)) return u.length <= 2048 ? u : null;
  if (/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(u)) return u.length <= MAX_DATA_URI ? u : null;
  return null; // http:// (cleartext), file://, javascript:, anything else
};

/** Native payload -> { status, track } where track matches the shape PlayerPreview expects. */
export function normalizeNowPlaying(raw) {
  if (!raw || typeof raw !== 'object') return { status: 'error', track: null };
  const status = STATUSES.includes(raw.status) ? raw.status : 'error';
  if (status !== 'ok') return { status, track: null };
  const title = str(raw.title).trim();
  if (!title) return { status: 'idle', track: null };
  const durationMs = ms(raw.durationMs);
  const progressMs = durationMs ? Math.min(ms(raw.positionMs), durationMs) : ms(raw.positionMs);
  return {
    status: 'ok',
    track: {
      title, artist: str(raw.artist).trim(), album: str(raw.album).trim(),
      artwork: safeArtwork(raw.artwork), isPlaying: raw.isPlaying === true,
      progressMs, durationMs, device: 'Spotify app on this phone', isEpisode: false,
    },
  };
}

export const STATUS_TEXT = {
  unavailable: 'This build does not include the Android media module.',
  'no-access': 'Notification access is not granted yet.',
  'not-running': "Spotify isn't running. Open it and start playing something.",
  idle: 'Nothing is playing in Spotify right now.',
  error: 'Could not read the Spotify media session.',
};
