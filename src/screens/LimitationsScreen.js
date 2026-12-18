import React from 'react';
import { View } from 'react-native';
import { Card, Label, Txt, Banner } from '../components/ui';

const Sec = ({ title, children }) => <Card style={{ marginBottom: 14 }}><Label>{title}</Label><View style={{ marginTop: 10, gap: 9 }}>{children}</View></Card>;
const P = ({ children }) => <Txt v="small" style={{ lineHeight: 19 }}>{children}</Txt>;

export default function LimitationsScreen() {
  return (
    <>
      <Banner kind="warn" style={{ marginBottom: 14 }}>Spicetify Mobile does not change how the official Spotify app looks. No Android app can do that safely.</Banner>
      <Sec title="WHY NOT">
        <P>Spicetify on desktop works because Spotify's desktop client is built from web files that can be edited and re-injected on your own computer. Spotify for Android is a closed, signed native app: its screens, colours and fonts are compiled in, and there is no theme, plugin or CSS hook.</P>
        <P>Android also sandboxes apps from each other, so a normal app cannot draw into or restyle another app's interface.</P>
      </Sec>
      <Sec title="WHAT ABOUT PATCHED SPOTIFY APKS">
        <P>Modified Spotify builds exist, but this app does not build, install or recommend them. They are unofficial, must be re-patched after every Spotify update, are signed with a different key (so Play Store updates stop and you must uninstall the real app), and can break Spotify's terms of use and put your account at risk. If you choose that route, it is separate from this app.</P>
      </Sec>
      <Sec title="WHAT THIS APP DOES">
        <P>• A full theme engine: colours, typography, spacing, corner radius and effects, with live preview.</P>
        <P>• Create, duplicate, rename, delete, import and export themes as JSON files you can share.</P>
        <P>• Optional official Spotify sign-in to show your real now-playing track, artwork and playlists in your theme, and to control playback (Premium).</P>
      </Sec>
      <Sec title="THE SUPPORTED MIDDLE GROUND">
        <P>In the optional “media” build, Android's own MediaSession API (behind a Notification access permission you grant) lets this app read what the real Spotify app is playing and send play / pause / skip. The official app itself still looks exactly the same; only this app's view of it is themed.</P>
      </Sec>
      <Sec title="SPOTIFY ACCOUNT LIMITS">
        <P>Spotify's developer-mode rules (2026) require the app owner to have Premium and allow 5 users per Client ID. That is why you enter your own Client ID. Playback control also needs Premium and an active Spotify device.</P>
      </Sec>
    </>
  );
}
