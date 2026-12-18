# Android Spotify customisation: what is and isn't possible

## Cannot be done by this (or any ordinary) app
- **Restyle the official Spotify app.** Spicetify works on desktop because that client is web content on your own machine. Spotify for Android is a closed, signed native app with no theme/plugin/CSS mechanism, and Android sandboxes apps from each other.
- **Inject UI** via accessibility services, overlays or hooks. Not attempted: fragile, a security risk, and against this project's rules (no private APIs, no injection, no credential handling).

## Modified Spotify clients (not implemented, not recommended)
Patched APKs exist outside this project. Requirements/consequences: unofficial builds re-patched after each Spotify update; a different signing key, so the real app must be uninstalled and Play updates stop; breaks Spotify's terms of use (check them yourself) and may risk the account. Separate from this app.

## What is supported
Official OAuth (PKCE) + Web API: profile, playlists, playback state/artwork, play/pause/next/previous/start playlist. Playback control needs Premium and an active device. Since Feb 2026, Development-Mode apps need a Premium owner and allow 5 users per Client ID, hence "bring your own Client ID". Endpoint availability in Development Mode can change; errors are shown in plain language.

## Supported on-device path (opt-in "media" build)
`native/media-session` is a small Kotlin Expo module over `MediaSessionManager.getActiveSessions` + `MediaController.transportControls`, the same public APIs media widgets and Bluetooth/Wear controls use. The user grants **Notification access** once (Android settings); the app then shows Spotify's title/artist/artwork/play state and can send play/pause/next/previous. No Spotify account, Premium, Client ID or Web API quota. It does **not** change Spotify's own UI. Caveats: it only sees what Spotify publishes to its media session (artwork can be absent on some versions); notification access is a sensitive permission, so this build is for sideloading and would face review if ever published on Google Play; behaviour on real devices is **unverified** (see README).

