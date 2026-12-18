// Turns a theme JSON object into render-ready tokens (fonts, spacing, radii, effects).
import { FONT_FAMILIES, DENSITIES } from './schema';
import { isDark } from '../utils/color';

export function resolveTheme(theme) {
  const d = DENSITIES[theme.spacing.density] ?? 1;
  const r = theme.shape.radius;
  const family = FONT_FAMILIES[theme.typography.fontFamily]?.family ?? 'sans-serif';
  return {
    id: theme.id,
    name: theme.name,
    colors: theme.colors,
    dark: isDark(theme.colors.background),
    font: { family, scale: theme.typography.scale, headingWeight: theme.typography.headingWeight },
    sp: (n) => Math.round(n * d),
    radius: { sm: Math.round(r * 0.5), md: Math.round(r * 0.7), lg: r, pill: 999 },
    effects: theme.effects,
    glow: theme.effects.glow
      ? { shadowColor: theme.colors.accent, shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 10 }
      : null,
    outline: theme.effects.outlines ? { borderWidth: 1, borderColor: theme.colors.border } : null,
  };
}
