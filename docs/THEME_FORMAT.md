# Theme JSON (schema `spicetify-mobile.theme`, version 1)
Required: `name`, and colours `background`, `surface`, `accent`, `text` (`#RGB` or `#RRGGBB`). Everything else is optional and derived when missing.
```json
{ "schema": "spicetify-mobile.theme", "version": 1, "name": "Neon Nights", "author": "", "description": "",
  "colors": { "background": "#0B0713", "surface": "#1A1030", "accent": "#FF3CAC", "text": "#F7F0FF" },
  "typography": { "fontFamily": "sans|medium|condensed|serif|mono", "scale": 0.85-1.3, "headingWeight": "600|700|800|900" },
  "spacing": { "density": "compact|comfortable|spacious" },
  "shape": { "radius": 0-32 },
  "effects": { "glow": false, "outlines": false } }
```
Optional colour roles: `surfaceAlt onAccent textSecondary buttonBg buttonText cardBg border playerBg progressTrack progressFill navBg navActive navInactive`.
A file may hold one theme, an array, or `{ "themes": [...] }`. Imports always become new custom themes (new id, unique name); `builtin` and `id` in files are ignored. Limits: 512 KB, 50 themes. Unknown colour keys are ignored with a warning; invalid values reject only that theme.
