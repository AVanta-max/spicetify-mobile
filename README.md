# Spicetify Mobile 0.2

An Android **theme studio** inspired by Spicetify, built with Expo / React Native.
Themes apply **inside this app**. It does **not** restyle the official Spotify app — see [docs/LIMITATIONS.md](docs/LIMITATIONS.md).

## Run it
```bash
npm install
npm test                 # 97 tests: 87 unit/logic + 10 render (see "Verified")
npx expo start           # scan with Expo Go
```
Everything except Spotify sign-in works in Expo Go. Spotify sign-in uses the redirect `spicetifymobile://callback`, which needs a real build (below).

## Build an APK
No APK has been built yet by the authoring environment (no Android SDK, blocked network). Pick one:

**A. GitHub Actions (easiest, nothing to install).** Push this folder to a GitHub repo; `.github/workflows/build-apk.yml` runs the tests, then builds two APKs and attaches them to the run (Actions → latest run → Artifacts):
- `spicetify-mobile-standard-apk`: JS-only features. The safe build.
- `spicetify-mobile-media-apk`: standard + the native media module below. Marked `continue-on-error` because its Kotlin has never been compiled; if it fails, the standard APK is unaffected.

**B. EAS cloud:** `npm i -g eas-cli && eas login`, then `eas build -p android --profile preview` (standard) or `--profile media` (adds the native media module; the `eas-build-post-install` hook enables it when `SPICETIFY_MEDIA=1`, which that profile sets).

**C. Local** (JDK 17 + Android SDK, `ANDROID_HOME` set):
```bash
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
# -> android/app/build/outputs/apk/release/app-release.apk  (debug-signed: fine for sideloading, not for Play)
```
For the media build run `npm run enable:media` before `prebuild` (and `npm run disable:media` to undo).

## Native media module (opt-in): the real Spotify app, on this phone
`native/media-session/` is a small Kotlin Expo module over Android's public `MediaSessionManager` / `MediaController` APIs. After you grant **Notification access** once, Spotify tab → *Spotify app on this phone* shows the real app's current track, artwork and play state in your theme and sends play / pause / next / previous. No Spotify account, Premium, Client ID or API quota. It does not, and cannot, restyle Spotify itself (see docs/LIMITATIONS.md).
**Android 13+:** the Notification-access switch is greyed out for APK installs until you open App info → ⋮ → *Allow restricted settings* (the screen has a button and a note for this).
In Expo Go or the standard APK the screen simply explains that the module isn't in the build.

## Features
- 17 colour roles (background, surfaces, accent, text, buttons, cards, player, navigation), typography (5 system fonts, size, heading weight), spacing density, corner radius, glow/outline effects — each with live preview.
- Derived colours stay linked to accent/background until you override them ("Back to automatic" resets one).
- 7 built-in themes (the original 6 + a light one). Built-ins are read-only: editing forks "<name> (custom)".
- Create, duplicate, rename, delete, reset-to-base; import/export `.json` (file picker, share sheet, or paste); validation with readable errors and contrast warnings.
- Optional Spotify sign-in (OAuth PKCE): now playing + artwork, playlists, play/pause/skip, in your theme.
- Persistence (themes, active theme, settings), v0.1 saved theme migrated, reduce-motion, reset confirmations, back-button navigation, accessibility labels.

## Spotify setup
Spotify's 2026 developer-mode rules (Premium owner, 5 users per Client ID) mean there is no shared key. In-app, **Spotify tab** walks you through creating your own app at developer.spotify.com/dashboard, adding redirect URI `spicetifymobile://callback`, and pasting the Client ID.

## Verified vs. not verified
**Re-verified in the V0.3 session** (Node 22; `npm install` could not complete offline, so Jest itself did not run): the 87 pure-logic tests (colour maths, schema/validation, storage + migration, example theme, media-session normaliser) were executed against the real source through a small Jest-compatible harness. A deliberate bug was injected to confirm the harness fails when it should. Config files, workflow YAML and the opt-in script parse/run.

**Not re-verified, and still unproven:**
- The 10 React render tests in `app.smoke.test.js` (need `react-native`); V0.2's "72 passing" for these is inherited. The new screens/buttons (incl. the restricted-settings hint) were added without running them.
- `expo export` bundle and `expo prebuild` (claimed by V0.2, not reproducible offline here).
- Any APK build, Gradle sync, or on-device run.
- **The Kotlin media module has never been compiled.** Likeliest failure points: the Gradle helper functions in `native/media-session/android/build.gradle` (Expo SDK 53 template differences) and Expo Modules API signatures. Check the `apk-media` job log first.
- Whether Spotify publishes artwork / full metadata to its media session on your version and device.
- Spotify Web API login, real file picker / share sheet, touch behaviour.

## Layout
`src/theme` schema/validation/presets/context · `src/storage` AsyncStorage · `src/services` file IO · `src/integrations/spotify` OAuth, API, context · `src/integrations/mediasession` native-module bridge · `native/media-session` Kotlin module (opt-in) · `scripts/` · `.github/workflows/` · `src/components` · `src/screens` · `src/navigation` (small tab+stack navigator, no extra dependency) · `examples/` sample theme · `docs/`.

## Next most valuable steps
1. Run the workflow once; fix whatever the `apk-media` log reports; install on a device and try the media screen with Spotify playing.
2. A now-playing home-screen widget and lock-screen-style themed player, fed by the same module (needs a device to iterate on).
3. Once the media module is proven, fold it into the standard build and drop the opt-in step.
