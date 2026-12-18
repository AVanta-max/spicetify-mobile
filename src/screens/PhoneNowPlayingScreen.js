import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, AppState, Linking } from 'react-native';
import { Card, Label, Header, Txt, Button, Banner, EmptyState } from '../components/ui';
import { PlayerPreview } from '../components/Previews';
import { useThemeStudio } from '../theme/ThemeContext';
import * as MS from '../integrations/mediasession';

/** Now playing from the real Spotify app on this phone, via Android's MediaSession API. No Spotify account/API. */
export default function PhoneNowPlayingScreen() {
  const { rt } = useThemeStudio();
  const available = MS.isAvailable();
  const [access, setAccess] = useState(() => MS.isAccessGranted());
  const [state, setState] = useState({ status: available ? 'idle' : 'unavailable', track: null });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const alive = useRef(true); useEffect(() => () => { alive.current = false; }, []);

  const refresh = useCallback(async () => {
    if (!MS.isAvailable()) return;
    const granted = MS.isAccessGranted();
    if (alive.current) setAccess(granted);
    const r = await MS.getNowPlaying();
    if (alive.current) setState(r);
  }, []);

  // Poll locally (cheap, no network) only while this screen is open and the app is in the foreground.
  useEffect(() => {
    if (!available) return undefined;
    let timer = null;
    const start = () => { refresh(); timer = setInterval(refresh, 1500); };
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    start();
    const sub = AppState.addEventListener('change', (s) => { stop(); if (s === 'active') start(); }); // also re-checks after returning from Settings
    return () => { stop(); sub.remove(); };
  }, [available, refresh]);

  const command = async (cmd) => {
    setBusy(true); setMsg(null);
    const ok = await MS.sendCommand(cmd);
    if (!ok && alive.current) setMsg("Spotify didn't accept that command.");
    setTimeout(refresh, 300);
    if (alive.current) setBusy(false);
  };

  const { status, track } = state;
  const controls = track ? { onPrev: () => command('previous'), onNext: () => command('next'), onToggle: () => command(track.isPlaying ? 'pause' : 'play') } : undefined;

  return (
    <>
      <Header title="On this phone" subtitle="The real Spotify app, shown in your theme." />
      {!available ? (
        <Banner kind="warn">
          {MS.STATUS_TEXT.unavailable} It is only in the “media” build (see README → Native media module). Expo Go and the standard APK cannot include it.
        </Banner>
      ) : !access ? (
        <Card>
          <Label>ONE-TIME PERMISSION</Label>
          <Txt v="small" style={{ marginTop: 8, lineHeight: 19 }}>
            Android only lets an app see another app's “now playing” after you grant Notification access. This app uses it only to read Spotify's track title, artist, artwork and play state, and to send play / pause / skip. Nothing is stored or sent anywhere. You can revoke it any time in Android settings.
          </Txt>
          <View style={{ marginTop: 14 }}>
            <Button title="Grant notification access" icon="shield-checkmark-outline" onPress={() => { if (!MS.openAccessSettings()) setMsg('Could not open Android settings.'); }} />
          </View>
          <Txt v="tiny" color="muted" style={{ marginTop: 12, lineHeight: 17 }}>
            Android 13+ greys this switch out for apps installed from an APK. If it does, open App info, tap ⋮ (top right) → “Allow restricted settings”, then come back and grant access.
          </Txt>
          <View style={{ marginTop: 10 }}>
            <Button title="Open App info" variant="secondary" icon="information-circle-outline" onPress={() => Linking.openSettings().catch(() => setMsg('Could not open App info.'))} />
          </View>
        </Card>
      ) : (
        <>
          {track ? <PlayerPreview rt={rt} track={track} controls={controls} busy={busy} />
            : <EmptyState icon="musical-notes-outline" title={status === 'not-running' ? 'Spotify is not running' : 'Nothing playing'} text={MS.STATUS_TEXT[status] || MS.STATUS_TEXT.error}
                action={<Button title="Open Spotify" variant="secondary" icon="open-outline" onPress={() => Linking.openURL('spotify://').catch(() => setMsg('Could not open Spotify.'))} />} />}
          <Txt v="tiny" color="muted" style={{ marginTop: 12 }}>Updates every couple of seconds while this screen is open.</Txt>
        </>
      )}
      {msg ? <Banner kind="error" style={{ marginTop: 12 }} onClose={() => setMsg(null)}>{msg}</Banner> : null}
    </>
  );
}
