// Bridge to the optional native "MediaSession" module (native/media-session). Every call is safe when the
// module is absent (Expo Go, baseline APK, iOS): it reports { status: 'unavailable' } instead of throwing.
import { Platform } from 'react-native';
import { normalizeNowPlaying, SPOTIFY_PACKAGE } from './normalize';

export { SPOTIFY_PACKAGE, STATUS_TEXT } from './normalize';

let cached; // undefined = not resolved yet
function native() {
  if (cached !== undefined) return cached;
  cached = null;
  if (Platform.OS !== 'android') return cached;
  try {
    const { requireOptionalNativeModule } = require('expo-modules-core');
    cached = requireOptionalNativeModule('MediaSession') || null;
  } catch { cached = null; }
  return cached;
}

export const isAvailable = () => !!native();
export function isAccessGranted() { try { return !!native()?.isAccessGranted(); } catch { return false; } }
export function openAccessSettings() { try { return !!native()?.openAccessSettings(); } catch { return false; } }

export async function getNowPlaying(pkg = SPOTIFY_PACKAGE) {
  const m = native();
  if (!m) return { status: 'unavailable', track: null };
  try { return normalizeNowPlaying(await m.getNowPlaying(pkg)); } catch { return { status: 'error', track: null }; }
}

/** command: 'play' | 'pause' | 'next' | 'previous'. Resolves true when Spotify's session accepted it. */
export async function sendCommand(command, pkg = SPOTIFY_PACKAGE) {
  const m = native();
  if (!m) return false;
  try { return !!(await m.sendCommand(command, pkg)); } catch { return false; }
}
