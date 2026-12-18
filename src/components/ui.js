import React from 'react';
import { View, Text, TouchableOpacity, Switch, ActivityIndicator } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useUI } from '../theme/ThemeContext';

const VARIANTS = {
  title: { size: 29, heading: true }, h2: { size: 22, heading: true }, h3: { size: 17, heading: true },
  body: { size: 14, weight: '400' }, strong: { size: 14, weight: '700' }, small: { size: 12, weight: '400' },
  tiny: { size: 11, weight: '600' }, label: { size: 12, weight: '700', ls: 1.4, upper: true },
};

/** Text that applies the theme's font family, scale and heading weight. `rt` overrides the app theme (for previews). */
export function Txt({ v = 'body', color = 'text', rt, style, size, weight, children, ...rest }) {
  const app = useUI();
  const t = rt || app;
  const spec = VARIANTS[v] || VARIANTS.body;
  const col = color === 'text' ? t.colors.text : color === 'muted' ? t.colors.textSecondary : color === 'accent' ? t.colors.accent
    : color === 'onAccent' ? t.colors.onAccent : color;
  return (
    <Text {...rest} style={[{
      color: col, fontFamily: t.font.family, fontSize: Math.round((size || spec.size) * t.font.scale),
      fontWeight: weight || (spec.heading ? t.font.headingWeight : spec.weight),
      letterSpacing: spec.ls, textTransform: spec.upper ? 'uppercase' : undefined,
    }, style]}>{children}</Text>
  );
}
export const Label = (p) => <Txt v="label" color="muted" {...p} />;

export function Header({ title, subtitle, right }) {
  const ui = useUI();
  return (
    <View style={{ marginBottom: ui.sp(22), flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Txt v="title" accessibilityRole="header">{title}</Txt>
        {subtitle ? <Txt color="muted" style={{ marginTop: 5 }}>{subtitle}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

export function Card({ children, style, glow }) {
  const ui = useUI();
  return <View style={[{ backgroundColor: ui.colors.cardBg, borderRadius: ui.radius.lg, padding: ui.sp(17) }, ui.outline, glow && ui.glow, style]}>{children}</View>;
}

export function Button({ title, onPress, variant = 'primary', icon, disabled, loading, style, accessibilityLabel }) {
  const ui = useUI();
  const bg = variant === 'primary' ? ui.colors.buttonBg : variant === 'danger' ? '#C0392B' : ui.colors.surfaceAlt;
  const fg = variant === 'primary' ? ui.colors.buttonText : variant === 'danger' ? '#FFFFFF' : ui.colors.text;
  return (
    <TouchableOpacity
      accessibilityRole="button" accessibilityLabel={accessibilityLabel || title} accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }}
      disabled={disabled || loading} onPress={onPress} activeOpacity={0.8}
      style={[{ backgroundColor: bg, borderRadius: ui.radius.md, paddingVertical: ui.sp(14), paddingHorizontal: ui.sp(18), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? 0.45 : 1, minHeight: 48 },
        variant === 'primary' && ui.glow, style]}>
      {loading ? <ActivityIndicator color={fg} size="small" /> : icon ? <Ionicons name={icon} size={17} color={fg} /> : null}
      <Txt weight="800" style={{ color: fg }}>{title}</Txt>
    </TouchableOpacity>
  );
}

export function Swatch({ color, size = 20 }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, borderWidth: 1, borderColor: '#ffffff30' }} />;
}

export function Chip({ label, selected, onPress, icon }) {
  const ui = useUI();
  return (
    <TouchableOpacity onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }} accessibilityLabel={label}
      style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: ui.radius.pill, flexDirection: 'row', alignItems: 'center', gap: 6,
        backgroundColor: selected ? ui.colors.accent : ui.colors.surfaceAlt }}>
      {icon ? <Ionicons name={icon} size={15} color={selected ? ui.colors.onAccent : ui.colors.text} /> : null}
      <Txt v="strong" size={13} style={{ color: selected ? ui.colors.onAccent : ui.colors.text }}>{label}</Txt>
    </TouchableOpacity>
  );
}

export function Segmented({ options, value, onChange }) {
  const ui = useUI();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: ui.colors.cardBg, borderRadius: ui.radius.md, padding: 4 }}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <TouchableOpacity key={o.value} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: sel }}
            style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: Math.max(ui.radius.md - 4, 4), backgroundColor: sel ? ui.colors.surfaceAlt : 'transparent' }}>
            <Txt v="strong" size={13} color={sel ? 'text' : 'muted'}>{o.label}</Txt>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function SwitchRow({ title, subtitle, value, onChange }) {
  const ui = useUI();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 7, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Txt v="h3" size={16}>{title}</Txt>
        {subtitle ? <Txt v="small" color="muted" style={{ marginTop: 5 }}>{subtitle}</Txt> : null}
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={title} trackColor={{ false: ui.colors.surfaceAlt, true: ui.colors.accent }} thumbColor={ui.colors.dark ? '#FFFFFF' : '#F4F4F4'} />
    </View>
  );
}

const BANNER = { info: ['information-circle-outline', null], warn: ['warning-outline', '#E0A800'], error: ['alert-circle-outline', '#E5533D'], ok: ['checkmark-circle-outline', '#2EB85C'] };
export function Banner({ kind = 'info', children, onClose, style }) {
  const ui = useUI();
  const [icon, tint] = BANNER[kind];
  const color = tint || ui.colors.accent;
  return (
    <View accessibilityRole={kind === 'error' ? 'alert' : undefined} style={[{ backgroundColor: ui.colors.surfaceAlt, borderRadius: ui.radius.md, padding: ui.sp(14), flexDirection: 'row', gap: 11, borderLeftWidth: 3, borderLeftColor: color }, style]}>
      <Ionicons name={icon} color={color} size={20} />
      <View style={{ flex: 1 }}>{typeof children === 'string' ? <Txt v="small" style={{ lineHeight: 18 }}>{children}</Txt> : children}</View>
      {onClose ? <TouchableOpacity onPress={onClose} accessibilityLabel="Dismiss" hitSlop={10}><Ionicons name="close" size={18} color={ui.colors.textSecondary} /></TouchableOpacity> : null}
    </View>
  );
}

export function EmptyState({ icon = 'color-palette-outline', title, text, action }) {
  const ui = useUI();
  return (
    <View style={{ alignItems: 'center', paddingVertical: ui.sp(34), paddingHorizontal: 20, gap: 10 }}>
      <Ionicons name={icon} size={40} color={ui.colors.textSecondary} />
      <Txt v="h3" style={{ textAlign: 'center' }}>{title}</Txt>
      <Txt color="muted" style={{ textAlign: 'center', lineHeight: 20 }}>{text}</Txt>
      {action}
    </View>
  );
}
