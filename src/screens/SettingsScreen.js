import React from 'react';
import { View, Alert } from 'react-native';
import { Card, Label, Header, Txt, Button, SwitchRow } from '../components/ui';
import { useThemeStudio, useUI } from '../theme/ThemeContext';
import { useSpotify } from '../integrations/spotify/SpotifyContext';
import { expo } from '../../app.json';

export default function SettingsScreen({ nav }) {
  const ui = useUI();
  const studio = useThemeStudio();
  const sp = useSpotify();
  const s = studio.settings;
  const resetAll = () => Alert.alert('Reset everything?', 'This deletes all of your custom themes, resets settings and activates Spotify Green. Spotify sign-in is kept. This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Reset everything', style: 'destructive', onPress: studio.resetAll },
  ]);
  const resetTheme = () => Alert.alert('Reset active theme?', 'Switches back to Spotify Green. Your custom themes are kept.', [
    { text: 'Cancel', style: 'cancel' }, { text: 'Reset', onPress: studio.resetToDefaultTheme },
  ]);
  return (
    <>
      <Header title="Settings" subtitle="The little things that matter." />
      <Card style={{ marginBottom: 14 }}>
        <SwitchRow title="Reduce motion" subtitle={studio.reducedMotion && !s.reducedMotion ? 'On because Android “remove animations” is enabled' : 'Turns off screen transition animations'} value={studio.reducedMotion} onChange={(v) => studio.updateSettings({ reducedMotion: v })} />
        <View style={{ height: 1, backgroundColor: ui.colors.border, marginVertical: 8 }} />
        <SwitchRow title="Use theme in this app" subtitle="Off keeps this app's own screens in Spotify Green; previews always show the theme" value={s.applyToApp} onChange={(v) => studio.updateSettings({ applyToApp: v })} />
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <Label>PRIVACY & LIMITS</Label>
        <Txt v="small" color="muted" style={{ marginTop: 10, lineHeight: 19 }}>
          Themes and settings stay on this device. The only network traffic is Spotify's official API, and only after you connect. No analytics, no ads, no accounts.
        </Txt>
        <View style={{ marginTop: 14 }}><Button title="What this app can and can't do" variant="secondary" icon="shield-checkmark-outline" onPress={() => nav.push('Limitations')} /></View>
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <Label>APP INFO</Label>
        <Txt v="h3" size={16} style={{ marginTop: 10 }}>Spicetify Mobile</Txt>
        <Txt v="small" color="muted" style={{ marginTop: 5 }}>Version {expo.version} · Expo / React Native</Txt>
        <Txt v="small" color="muted" style={{ lineHeight: 18, marginTop: 12 }}>An independent theme studio inspired by Spicetify. Not affiliated with Spotify or the Spicetify project.</Txt>
      </Card>

      <View style={{ gap: 10 }}>
        <Button title="Reset active theme to default" variant="secondary" icon="refresh-outline" onPress={resetTheme} />
        <Button title="Reset everything…" variant="danger" icon="trash-outline" onPress={resetAll} />
      </View>
    </>
  );
}
