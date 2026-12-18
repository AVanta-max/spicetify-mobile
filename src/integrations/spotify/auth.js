// Official Spotify OAuth 2.0 Authorization Code + PKCE (no client secret on the device).
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DISCOVERY, SCOPES, REDIRECT_URI } from './config';

WebBrowser.maybeCompleteAuthSession();

const TOKEN_KEY = 'sm.spotify.tokens';
const CLIENT_KEY = 'sm.spotify.clientId';

export const loadClientId = async () => (await AsyncStorage.getItem(CLIENT_KEY)) || '';
export const saveClientId = (id) => AsyncStorage.setItem(CLIENT_KEY, id.trim());

async function saveTokens(t) {
  const data = { accessToken: t.accessToken, refreshToken: t.refreshToken, expiresAt: (t.issuedAt || Math.floor(Date.now() / 1000)) + (t.expiresIn || 3600) };
  await SecureStore.setItemAsync(TOKEN_KEY, JSON.stringify(data));
  return data;
}
export async function loadTokens() {
  try { const raw = await SecureStore.getItemAsync(TOKEN_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
export async function clearTokens() { try { await SecureStore.deleteItemAsync(TOKEN_KEY); } catch { /* nothing to clear */ } }

/** Opens Spotify's login page in the system browser. Returns {ok} or {ok:false,error,cancelled?}. */
export async function connect(clientId) {
  try {
    const request = new AuthSession.AuthRequest({
      clientId: clientId.trim(), scopes: SCOPES, redirectUri: REDIRECT_URI,
      usePKCE: true, responseType: AuthSession.ResponseType.Code,
    });
    const result = await request.promptAsync(DISCOVERY);
    if (result.type === 'cancel' || result.type === 'dismiss') return { ok: false, cancelled: true, error: 'Login cancelled.' };
    if (result.type !== 'success') return { ok: false, error: result.params?.error_description || result.params?.error || 'Spotify login failed.' };
    const token = await AuthSession.exchangeCodeAsync(
      { clientId: clientId.trim(), code: result.params.code, redirectUri: REDIRECT_URI, extraParams: { code_verifier: request.codeVerifier || '' } },
      DISCOVERY,
    );
    await saveTokens(token);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: 'Could not complete login: ' + (e?.message || 'unknown error') };
  }
}

/** A valid access token, refreshing it when it expires within 60 s. Returns null when not signed in. */
export async function getAccessToken(clientId) {
  const t = await loadTokens();
  if (!t) return null;
  if (t.expiresAt - 60 > Math.floor(Date.now() / 1000)) return t.accessToken;
  if (!t.refreshToken || !clientId) { await clearTokens(); return null; }
  try {
    const fresh = await AuthSession.refreshAsync({ clientId: clientId.trim(), refreshToken: t.refreshToken }, DISCOVERY);
    const saved = await saveTokens({ ...fresh, refreshToken: fresh.refreshToken || t.refreshToken });
    return saved.accessToken;
  } catch { await clearTokens(); return null; }
}
