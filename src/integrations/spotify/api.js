// Thin client for the documented Spotify Web API endpoints we use. Errors are mapped to plain-language messages.
import { API_BASE } from './config';
import { getAccessToken } from './auth';

export class SpotifyError extends Error {
  constructor(kind, message, status) { super(message); this.kind = kind; this.status = status; }
}

export function describeError(status, body) {
  const msg = body?.error?.message || '';
  if (status === 401) return new SpotifyError('auth', 'Your Spotify session expired. Connect again.', status);
  if (status === 403) return new SpotifyError('forbidden', /premium/i.test(msg) ? 'Playback control needs Spotify Premium.' : 'Spotify refused this request. In Development Mode your account must be added under "User Management" in your Spotify app, and the app owner needs Premium.', status);
  if (status === 404) return new SpotifyError('no-device', 'No active Spotify device. Open Spotify and start playing something, then try again.', status);
  if (status === 429) return new SpotifyError('rate', 'Spotify is rate-limiting requests. Wait a moment and try again.', status);
  return new SpotifyError('http', `Spotify error ${status}${msg ? ': ' + msg : ''}`, status);
}

export async function request(clientId, path, { method = 'GET', body, query } = {}) {
  const token = await getAccessToken(clientId);
  if (!token) throw new SpotifyError('auth', 'Not connected to Spotify.', 401);
  const qs = query ? '?' + new URLSearchParams(query).toString() : '';
  let res;
  try {
    res = await fetch(`${API_BASE}${path}${qs}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch { throw new SpotifyError('network', 'No connection to Spotify. Check your internet.', 0); }
  if (res.status === 204) return null;
  let json = null; try { json = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw describeError(res.status, json);
  return json;
}

export const getProfile = (id) => request(id, '/me');
export const getPlaylists = (id, limit = 30) => request(id, '/me/playlists', { query: { limit: String(limit) } });
/** null when nothing is playing (HTTP 204). */
export const getPlayback = (id) => request(id, '/me/player');
export const play = (id, body) => request(id, '/me/player/play', { method: 'PUT', body });
export const pause = (id) => request(id, '/me/player/pause', { method: 'PUT' });
export const next = (id) => request(id, '/me/player/next', { method: 'POST' });
export const previous = (id) => request(id, '/me/player/previous', { method: 'POST' });

/** Reduce the API payload to what the UI needs. */
export function toNowPlaying(p) {
  if (!p || !p.item) return null;
  const it = p.item;
  const art = it.album?.images || [];
  return {
    isPlaying: !!p.is_playing, title: it.name,
    artist: (it.artists || []).map((a) => a.name).join(', '),
    album: it.album?.name || '', artwork: art.length ? art[Math.min(1, art.length - 1)].url : null,
    progressMs: p.progress_ms || 0, durationMs: it.duration_ms || 0,
    device: p.device?.name || '', isEpisode: it.type === 'episode',
  };
}
