import React, { useEffect, useState } from 'react';
import { View, TextInput } from 'react-native';
import Slider from './Slider';
import { Swatch, Txt } from './ui';
import { useUI } from '../theme/ThemeContext';
import { normalizeHex, hexToHsl, hslToHex } from '../utils/color';

const seg = (fn, n = 18) => Array.from({ length: n }, (_, i) => fn(i / (n - 1)));

/** Hex input + hue/saturation/lightness sliders. Calls onChange only with valid #RRGGBB values. */
export default function ColorEditor({ value, onChange, name }) {
  const ui = useUI();
  const [hsl, setHsl] = useState(() => hexToHsl(value));
  const [text, setText] = useState(value);
  const [bad, setBad] = useState(false);

  useEffect(() => { // external change (reset, other control)
    if (hslToHex(hsl) !== value) setHsl(hexToHsl(value));
    setText(value); setBad(false);
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  const fromHsl = (next) => { setHsl(next); const hex = hslToHex(next); setText(hex); setBad(false); onChange(hex); };
  const onText = (t) => {
    setText(t);
    const hex = normalizeHex(t);
    if (hex) { setBad(false); setHsl(hexToHsl(hex)); if (hex !== value) onChange(hex); } else setBad(t.length > 0);
  };
  return (
    <View style={{ paddingTop: 6, paddingBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Swatch color={value} size={42} />
        <TextInput
          value={text} onChangeText={onText} autoCapitalize="characters" autoCorrect={false} maxLength={7} placeholder="#1ED760" placeholderTextColor={ui.colors.textSecondary}
          accessibilityLabel={`${name} hex colour`}
          style={{ flex: 1, backgroundColor: ui.colors.surfaceAlt, color: ui.colors.text, borderRadius: ui.radius.sm + 4, paddingHorizontal: 14, paddingVertical: 12, fontWeight: '700', fontFamily: 'monospace', borderWidth: 1, borderColor: bad ? '#E5533D' : 'transparent' }} />
      </View>
      {bad ? <Txt v="small" style={{ color: '#E5533D', marginTop: 6 }}>Use a hex colour like #1ED760 or #1D6.</Txt> : null}
      <Txt v="tiny" color="muted" style={{ marginTop: 10 }}>Hue</Txt>
      <Slider label={`${name} hue`} value={hsl.h} min={0} max={360} onChange={(h) => fromHsl({ ...hsl, h })} segments={seg((t) => hslToHex({ h: t * 360, s: 100, l: 50 }), 24)} />
      <Txt v="tiny" color="muted">Saturation</Txt>
      <Slider label={`${name} saturation`} value={hsl.s} min={0} max={100} onChange={(s) => fromHsl({ ...hsl, s })} segments={seg((t) => hslToHex({ h: hsl.h, s: t * 100, l: hsl.l }))} />
      <Txt v="tiny" color="muted">Lightness</Txt>
      <Slider label={`${name} lightness`} value={hsl.l} min={0} max={100} onChange={(l) => fromHsl({ ...hsl, l })} segments={seg((t) => hslToHex({ h: hsl.h, s: hsl.s, l: t * 100 }))} />
    </View>
  );
}
