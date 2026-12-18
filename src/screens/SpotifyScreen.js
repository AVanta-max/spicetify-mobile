import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, TextInput, TouchableOpacity, Image, AppState, Linking } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Card, Label, Header, Txt, Button, Banner, EmptyState } from '../components/ui';
import { PlayerPreview } from '../components/Previews';
import { useThemeStudio, useUI } from '../theme/ThemeContext';
import { useSpotify } from '../integrations/spotify/SpotifyContext';
import { toNowPlaying } from '../integrations/spotify/api';
import { REDIRECT_URI, DASHBOARD_URL, isClientId } from '../integrations/spotify/config';

const CAPS = [
  ['Sign in with Spotify (official OAuth)', true, 'Needs your own free Client ID'],
  ['Your playlists', true, 'Read-only list'],
  ['Now playing + artwork', true, 'Shown in your theme, inside this app'],
  ['Play / pause / skip', true, 'Spotify Premium and an active device'],
  ['Spotify app on this phone (now playing + controls)', true, 'Media build + notification access, no account needed'],
  ['Restyle the official Spotify app', false, 'Not possible on Android — see Limitations'],
];

function Poller({ sp, rt }) {
  const [now, setNow] = useState(undefined); // undefined=loading, null=nothing playing
  const [lists, setLists] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const ui = useUI();
  const alive = useRef(true); useEffect(() => () => { alive.current = false; }, []);

  const refresh = useCallback(async () => {
    try { const p = await sp.call(sp.api.getPlayback); if (alive.current) { setNow(toNowPlaying(p)); setMsg((m) => (m && m.poll ? null : m)); } }
    catch (e) { if (alive.current) { setNow((n) => (n === undefined ? null : n)); setMsg({ kind: 'error', text: e.message, poll: true }); } }
  }, [sp.call]); // eslint-disable-line react-hooks/exhaustive-deps

  // Poll only while this screen is mounted AND the app is in the foreground.
  useEffect(() => {
    let timer = null;
    const start = () => { refresh(); timer = setInterval(refresh, 5000); };
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    start();
    const sub = AppState.addEventListener('change', (s) => { stop(); if (s === 'active') start(); });
    return () => { stop(); sub.remove(); };
  }, [refresh]);

  useEffect(() => { (async () => { try { const r = await sp.call(sp.api.getPlaylists); if (alive.current) setLists(r?.items?.filter(Boolean) || []); } catch (e) { if (alive.current) { setLists([]); } } })(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const act = async (fn, ...args) => {
    setBusy(true); setMsg(null);
    try { await sp.call(fn, ...args); setTimeout(refresh, 400); } catch (e) { setMsg({ kind: 'error', text: e.message }); }
    setBusy(false);
  };
  const controls = now ? { onPrev: () => act(sp.api.previous), onNext: () => act(sp.api.next), onToggle: () => act(now.isPlaying ? sp.api.pause : sp.api.play) } : undefined;

  return (
    <>
      <Label>NOW PLAYING</Label>
      <View style={{ marginTop: 12, marginBottom: 6 }}>
        {now === undefined ? <Card><Txt color="muted">Loading…</Txt></Card>
          : now ? <PlayerPreview rt={rt} track={now} controls={controls} busy={busy} />
          : <Card><Txt v="strong">Nothing is playing</Txt><Txt v="small" color="muted" style={{ marginTop: 4 }}>Start playback in the Spotify app and it will show up here within a few seconds.</Txt></Card>}
      </View>
      {now?.device ? <Txt v="tiny" color="muted" style={{ marginBottom: 10 }}>on {now.device}</Txt> : null}
      {msg ? <Banner kind="error" style={{ marginBottom: 10 }} onClose={() => setMsg(null)}>{msg.text}</Banner> : null}

      <View style={{ marginTop: 14 }}><Label>YOUR PLAYLISTS</Label></View>
      <View style={{ marginTop: 12, gap: 8 }}>
        {lists === null ? <Txt color="muted">Loading…</Txt> : lists.length === 0 ? <Txt v="small" color="muted">No playlists to show.</Txt> : lists.slice(0, 20).map((p) => (
          <TouchableOpacity key={p.id} onPress={() => act(sp.api.play, { context_uri: p.uri })} accessibilityRole="button" accessibilityLabel={`Play ${p.name}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: ui.colors.cardBg, borderRadius: ui.radius.md, padding: 10 }}>
            {p.images?.[p.images.length - 1]?.url
              ? <Image source={{ uri: p.images[p.images.length - 1].url }} style={{ width: 46, height: 46, borderRadius: ui.radius.sm, backgroundColor: ui.colors.surfaceAlt }} />
              : <View style={{ width: 46, height: 46, borderRadius: ui.radius.sm, backgroundColor: ui.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="musical-notes" size={20} color={ui.colors.textSecondary} /></View>}
            <View style={{ flex: 1 }}><Txt v="strong" numberOfLines={1}>{p.name}</Txt><Txt v="tiny" color="muted">{p.owner?.display_name || 'Playlist'}</Txt></View>
            <Ionicons name="play-circle" size={28} color={ui.colors.accent} />
          </TouchableOpacity>
        ))}
      </View>
    </>
  );
}

export default function SpotifyScreen({ nav }) {
  const ui = useUI();
  const { rt } = useThemeStudio();
  const sp = useSpotify();
  const valid = isClientId(sp.clientId);
  return (
    <>
      <Header title="Spotify" subtitle="Official sign-in. Your music, in your theme." />
      {sp.error ? <Banner kind="error" onClose={() => sp.setError(null)} style={{ marginBottom: 14 }}>{sp.error}</Banner> : null}

      <Card style={{ marginBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name="phone-portrait-outline" size={26} color={ui.colors.accent} />
        <View style={{ flex: 1 }}>
          <Txt v="strong">Spotify app on this phone</Txt>
          <Txt v="small" color="muted" style={{ marginTop: 3 }}>Now playing and controls from the real app. No account or Client ID needed.</Txt>
        </View>
        <Button title="Open" variant="secondary" onPress={() => nav.push('PhoneNowPlaying')} style={{ paddingHorizontal: 14 }} accessibilityLabel="Open Spotify on this phone" />
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <Label>INTEGRATION STATUS</Label>
        <View style={{ marginTop: 10 }}>
          {CAPS.map(([t, ok, note]) => (
            <View key={t} style={{ flexDirection: 'row', gap: 10, paddingVertical: 7 }}>
              <Ionicons name={ok ? 'checkmark-circle' : 'close-circle'} size={20} color={ok ? ui.colors.accent : '#E5533D'} />
              <View style={{ flex: 1 }}><Txt v="strong" size={13}>{t}</Txt><Txt v="tiny" color="muted">{note}</Txt></View>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: sp.status === 'connected' ? ui.colors.accent : ui.colors.textSecondary }} />
          <Txt v="strong" size={13}>{{ loading: 'Checking…', disconnected: 'Not connected', connecting: 'Waiting for Spotify login…', connected: `Connected${sp.profile?.display_name ? ' as ' + sp.profile.display_name : ''}` }[sp.status]}</Txt>
        </View>
      </Card>

      {sp.status === 'connected' ? (
        <>
          <Poller sp={sp} rt={rt} />
          <View style={{ marginTop: 20 }}><Button title="Disconnect Spotify" variant="secondary" icon="log-out-outline" onPress={sp.disconnect} /></View>
        </>
      ) : (
        <Card>
          <Label>CONNECT</Label>
          <Txt v="small" color="muted" style={{ marginTop: 8, lineHeight: 19 }}>
            Since 2026 Spotify only lets each developer-mode app serve up to 5 people, and the app owner needs Premium. So this app has no shared key: you create a free app in your own Spotify developer dashboard and paste its Client ID here.
          </Txt>
          <View style={{ marginTop: 12, gap: 6 }}>
            <Txt v="small">1. Open the Spotify developer dashboard and create an app.</Txt>
            <Txt v="small">2. Add this Redirect URI exactly:</Txt>
            <Txt v="strong" selectable style={{ fontFamily: 'monospace' }}>{REDIRECT_URI}</Txt>
            <Txt v="small">3. Tick “Web API”, and add your Spotify account under User Management.</Txt>
            <Txt v="small">4. Paste the Client ID below.</Txt>
          </View>
          <View style={{ marginTop: 12 }}><Button title="Open developer dashboard" variant="secondary" icon="open-outline" onPress={() => Linking.openURL(DASHBOARD_URL).catch(() => sp.setError('Could not open the browser.'))} /></View>
          <TextInput value={sp.clientId} onChangeText={sp.setClientId} autoCapitalize="none" autoCorrect={false} placeholder="Client ID (32 characters)" placeholderTextColor={ui.colors.textSecondary}
            accessibilityLabel="Spotify Client ID"
            style={{ marginTop: 14, backgroundColor: ui.colors.surfaceAlt, color: ui.colors.text, borderRadius: ui.radius.sm + 4, paddingHorizontal: 14, paddingVertical: 12, fontFamily: 'monospace', borderWidth: 1, borderColor: sp.clientId && !valid ? '#E5533D' : 'transparent' }} />
          {sp.clientId && !valid ? <Txt v="small" style={{ color: '#E5533D', marginTop: 6 }}>A Client ID is 32 letters and numbers.</Txt> : null}
          <View style={{ marginTop: 14 }}><Button title="Connect with Spotify" icon="log-in-outline" disabled={!valid} loading={sp.status === 'connecting'} onPress={sp.connect} /></View>
          <Txt v="tiny" color="muted" style={{ marginTop: 10 }}>Sign-in happens on spotify.com in your browser. This app never sees your password; tokens are stored in Android's encrypted storage.</Txt>
        </Card>
      )}
    </>
  );
}
