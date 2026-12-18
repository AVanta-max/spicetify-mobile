export const REDIRECT_SCHEME = 'spicetifymobile';
export const REDIRECT_PATH = 'callback';
export const REDIRECT_URI = `${REDIRECT_SCHEME}://${REDIRECT_PATH}`;
export const API_BASE = 'https://api.spotify.com/v1';
export const DISCOVERY = {
  authorizationEndpoint: 'https://accounts.spotify.com/authorize',
  tokenEndpoint: 'https://accounts.spotify.com/api/token',
};
// Minimum scopes for: profile, playlists, now playing, playback controls.
export const SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'playlist-read-private',
  'playlist-read-collaborative',
];
export const DASHBOARD_URL = 'https://developer.spotify.com/dashboard';
// Spotify client IDs are 32 hex characters.
export const isClientId = (s) => typeof s === 'string' && /^[0-9a-f]{32}$/i.test(s.trim());
