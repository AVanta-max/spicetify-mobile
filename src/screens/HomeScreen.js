import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Card, Button, Header, Label, Swatch, Txt, Banner } from '../components/ui';
import { PlayerPreview } from '../components/Previews';
import { useThemeStudio, useUI } from '../theme/ThemeContext';
import { useSpotify } from '../integrations/spotify/SpotifyContext';
import { resolveTheme } from '../theme/resolve';

export default function HomeScreen({ nav }) {
  const ui = useUI();
  const { active, rt, presets, activate, notice, clearNotice, saveError } = useThemeStudio();
  const sp = useSpotify();
  const connected = sp.status === 'connected';
  return (
    <>
      <Header title="Make it yours." subtitle="Your music experience, your colors." />
      {notice ? <Banner kind="warn" onClose={clearNotice} style={{ marginBottom: 14 }}>{notice}</Banner> : null}
      {saveError ? <Banner kind="error" style={{ marginBottom: 14 }}>{saveError}</Banner> : null}
      <Card style={{ padding: ui.sp(20), marginBottom: ui.sp(20) }} glow>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Label>ACTIVE THEME</Label>
            <Txt v="h2" style={{ marginTop: 7 }} numberOfLines={1}>{active.name}</Txt>
            <Txt color="muted" size={13} style={{ marginTop: 5 }}>{active.builtin ? 'Built-in theme' : 'Your custom theme'}</Txt>
          </View>
          <Swatch color={active.colors.accent} size={34} />
        </View>
        <View style={{ marginTop: 18 }}><PlayerPreview rt={rt} /></View>
        <View style={{ marginTop: 18 }}><Button title="Customize theme" icon="color-wand-outline" onPress={() => nav.setTab('Customize')} /></View>
      </Card>

      <Label>QUICK PICKS</Label>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        {presets.slice(0, 3).map((p) => (
          <TouchableOpacity key={p.id} onPress={() => activate(p.id)} accessibilityRole="button" accessibilityLabel={`Use ${p.name}`}
            style={{ flex: 1, backgroundColor: ui.colors.cardBg, borderRadius: ui.radius.md + 2, padding: 12, borderWidth: p.id === active.id ? 2 : 0, borderColor: ui.colors.accent }}>
            <Swatch color={p.colors.accent} size={25} />
            <Txt v="strong" size={12} style={{ marginTop: 11 }}>{p.name}</Txt>
          </TouchableOpacity>
        ))}
      </View>

      <Card style={{ marginTop: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Ionicons name={connected ? 'checkmark-circle' : 'link-outline'} size={26} color={connected ? ui.colors.accent : ui.colors.textSecondary} />
        <View style={{ flex: 1 }}>
          <Txt v="strong">{connected ? `Spotify connected${sp.profile?.display_name ? ' · ' + sp.profile.display_name : ''}` : 'Spotify not connected'}</Txt>
          <Txt v="small" color="muted" style={{ marginTop: 3 }}>{connected ? 'See now playing and your playlists in your theme.' : 'Optional. Show your real music in these themes.'}</Txt>
        </View>
        <Button title={connected ? 'Open' : 'Set up'} variant="secondary" onPress={() => nav.setTab('Spotify')} style={{ paddingHorizontal: 14 }} />
      </Card>

      <Banner style={{ marginTop: 20 }}>
        <Txt v="small" style={{ lineHeight: 18 }}>
          Themes apply inside this app only. Android does not let one app restyle another, so the official Spotify app is not modified.{' '}
          <Txt v="small" color="accent" weight="800" onPress={() => nav.push('Limitations')} accessibilityRole="link">Why, and what you can do →</Txt>
        </Txt>
      </Banner>
    </>
  );
}
