# Claude handoff — finish Spicetify Mobile starter efficiently

You are continuing an existing Expo + React Native Android starter. **Inspect the repository before changing anything.**
The user wants a complete, polished mobile theme-studio prototype, not a desktop web clone.

## Product definition
Create an independent Android companion/theme studio inspired by the visual customization culture around Spicetify.
Do not claim to directly patch or reskin Spotify Android. Android app sandboxing and Spotify's app architecture
do not allow arbitrary safe UI modification. Do not use private endpoints, scraping, injection, accessibility abuse,
or bypass techniques. If Spotify features are integrated later, use official supported OAuth/API flows.

## Existing implementation
- `App.js` contains a dark UI with Home, Themes, Customize, Settings tabs.
- Theme presets, mock player preview, accent HEX input, AsyncStorage persistence, and reset are already present.
- Colors and UI primitives are defined at the top of `App.js`.
- `README.md`, `package.json`, and `app.json` explain the setup.

## Your task
1. Run/inspect the app and fix any build or runtime errors first.
2. Preserve the existing design language: near-black forest tint, rounded cards, green accent, restrained spacing,
   premium music-app aesthetic, accessible contrast, compact Android layout.
3. Refactor `App.js` into small maintainable files/components if helpful, without changing the visual identity.
4. Make all theme properties editable (background, surface, text, accent) using a usable color picker or hex inputs,
   validate values, show clear feedback, and persist every edit.
5. Add theme import/export as JSON with validation and safe error handling.
6. Add a theme save/rename/duplicate/delete flow and a custom themes section. Do not overwrite built-in presets.
7. Improve navigation, empty states, and accessibility labels; ensure scroll content never hides behind bottom tabs.
8. Add a dedicated theme preview detail screen/modal with before/app-preview cards.
9. Make Settings useful: reduced-motion preference, reset confirmation, app version, privacy/limitations explanation.
10. Add tests or a small validation utility for theme JSON and HEX color handling.
11. Check Android Expo compatibility and document how to run/build a development APK. Don't claim an APK exists unless you actually build it.

## Efficiency / token discipline
- Don't redesign from scratch.
- Don't explain basic React Native concepts in the response.
- First provide a short audit of what exists and a checklist of gaps.
- Then make changes directly in the project files.
- Keep dependencies minimal; prefer Expo-compatible packages.
- Ask the user only if a product decision is genuinely blocking.
- At completion, summarize changed files, commands to run, known limitations, and the next most valuable feature.
- Do not silently remove existing working screens or persistence.


---
## V0.3 session note
- Audited V0.2. 62/62 logic tests re-ran green via an offline harness (render tests + build not reproducible without network). No APK exists yet.
- Added: opt-in Kotlin media module (`native/media-session`), safe JS bridge + normaliser (+25 tests), `PhoneNowPlayingScreen`, entry card on the Spotify tab, `scripts/enable-media-session.js`, CI workflow producing standard + media APKs.
- First thing to do next session if network exists: `npm ci && npm test` (expect 97), `npm run bundle:check`, then trigger the workflow and read the `apk-media` log.
- Rules unchanged: no Spotify patching, injection, accessibility abuse, scraping or private endpoints.
