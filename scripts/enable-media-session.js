#!/usr/bin/env node
// Opt in to the native media module: copies native/media-session -> modules/media-session, which Expo
// autolinking picks up on the next `npx expo prebuild`. Run `--disable` to remove it again.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const src = path.join(root, 'native', 'media-session');
const dest = path.join(root, 'modules', 'media-session');

// `--if-env`: used by the EAS `eas-build-post-install` hook; only enables when SPICETIFY_MEDIA=1 (the `media` profile).
if (process.argv.includes('--if-env') && process.env.SPICETIFY_MEDIA !== '1') process.exit(0);

if (process.argv.includes('--disable')) {
  fs.rmSync(dest, { recursive: true, force: true });
  console.log('Removed modules/media-session. Re-run `npx expo prebuild --clean` to regenerate android/.');
  process.exit(0);
}
if (!fs.existsSync(src)) { console.error('native/media-session not found.'); process.exit(1); }
fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.cpSync(src, dest, { recursive: true });
console.log('Enabled modules/media-session. Next: npx expo prebuild --platform android --clean');
