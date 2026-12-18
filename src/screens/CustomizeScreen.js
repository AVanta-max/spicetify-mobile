import React, { useState } from 'react';
import { View, TouchableOpacity, Alert } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Card, Label, Header, Txt, Swatch, Chip, Segmented, SwitchRow, Banner, Button } from '../components/ui';
import { PlayerPreview } from '../components/Previews';
import ColorEditor from '../components/ColorEditor';
import Slider from '../components/Slider';
import { useThemeStudio, useUI } from '../theme/ThemeContext';
import { COLOR_ROLES, COLOR_GROUPS, FONT_FAMILIES, HEADING_WEIGHTS, DENSITIES, LIMITS, recolor, readabilityWarnings } from '../theme/schema';
import { getPreset } from '../theme/presets';

export default function CustomizeScreen({ nav }) {
  const ui = useUI();
  const studio = useThemeStudio();
  const { active, rt } = studio;
  const [open, setOpen] = useState(null);
  const warnings = readabilityWarnings(active);
  const base = active.basedOn ? getPreset(active.basedOn) : null;
  const setColor = (key, hex) => studio.editActive({ colors: recolor(active.colors, key, hex) });
  const isAuto = (key) => !COLOR_ROLES.find((r) => r.key === key).required && recolor(active.colors, key, null)[key] === active.colors[key];
  const confirmReset = () => Alert.alert('Reset to original?', `Replace all changes with ${base.name}.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: () => studio.resetToBase(active.id) }]);

  return (
    <>
      <Header title="Color lab" subtitle="Fine-tune every detail. Changes save automatically." />
      {active.builtin ? <Banner style={{ marginBottom: 14 }}>“{active.name}” is built-in and never changes. Your first edit creates an editable copy.</Banner> : null}

      <Card style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Label>LIVE PREVIEW</Label>
          <TouchableOpacity onPress={() => nav.push('ThemeDetail', { id: active.id })} accessibilityRole="button" accessibilityLabel="Manage theme"><Txt v="small" color="accent" weight="800">{active.name} · manage ›</Txt></TouchableOpacity>
        </View>
        <View style={{ marginTop: 14 }}><PlayerPreview rt={rt} /></View>
      </Card>
      {warnings.length ? <Banner kind="warn" style={{ marginBottom: 14 }}>{warnings.join(' ')}</Banner> : null}

      {COLOR_GROUPS.map((g) => (
        <Card key={g} style={{ marginBottom: 14, paddingVertical: ui.sp(12) }}>
          <Label>{g.toUpperCase()}</Label>
          {COLOR_ROLES.filter((r) => r.group === g).map((r, i, arr) => {
            const isOpen = open === r.key;
            return (
              <View key={r.key} style={{ borderBottomWidth: i < arr.length - 1 ? 1 : 0, borderBottomColor: ui.colors.border }}>
                <TouchableOpacity onPress={() => setOpen(isOpen ? null : r.key)} accessibilityRole="button" accessibilityState={{ expanded: isOpen }}
                  accessibilityLabel={`${r.label} ${active.colors[r.key]}`}
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, paddingVertical: ui.sp(9) }}>
                  <View style={{ flex: 1 }}>
                    <Txt v="strong">{r.label}</Txt>
                    {!r.required ? <Txt v="tiny" color="muted">{isAuto(r.key) ? 'Automatic' : 'Custom'}</Txt> : null}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Txt v="small" color="muted">{active.colors[r.key]}</Txt><Swatch color={active.colors[r.key]} />
                    <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={ui.colors.textSecondary} />
                  </View>
                </TouchableOpacity>
                {isOpen ? (
                  <View>
                    <ColorEditor name={r.label} value={active.colors[r.key]} onChange={(hex) => setColor(r.key, hex)} />
                    {!r.required && !isAuto(r.key) ? <View style={{ marginBottom: 10 }}><Button title="Back to automatic" variant="secondary" icon="refresh-outline" onPress={() => setColor(r.key, null)} /></View> : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </Card>
      ))}

      <Card style={{ marginBottom: 14 }}>
        <Label>TYPOGRAPHY</Label>
        <Txt v="small" color="muted" style={{ marginTop: 10, marginBottom: 8 }}>Font (uses your phone's built-in fonts)</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {Object.entries(FONT_FAMILIES).map(([k, f]) => <Chip key={k} label={f.label} selected={active.typography.fontFamily === k} onPress={() => studio.editActive({ typography: { fontFamily: k } })} />)}
        </View>
        <Txt v="small" color="muted" style={{ marginTop: 16 }}>Text size · {Math.round(active.typography.scale * 100)}%</Txt>
        <Slider label="Text size" value={active.typography.scale} min={LIMITS.scale[0]} max={LIMITS.scale[1]} step={0.05} onChange={(v) => studio.editActive({ typography: { scale: v } })} formatValue={(v) => `${Math.round(v * 100)}%`} />
        <Txt v="small" color="muted" style={{ marginTop: 6, marginBottom: 8 }}>Heading weight</Txt>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {HEADING_WEIGHTS.map((w) => <Chip key={w} label={w} selected={active.typography.headingWeight === w} onPress={() => studio.editActive({ typography: { headingWeight: w } })} />)}
        </View>
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <Label>LAYOUT</Label>
        <Txt v="small" color="muted" style={{ marginTop: 10, marginBottom: 8 }}>Spacing</Txt>
        <Segmented value={active.spacing.density} onChange={(d) => studio.editActive({ spacing: { density: d } })}
          options={Object.keys(DENSITIES).map((d) => ({ value: d, label: d[0].toUpperCase() + d.slice(1) }))} />
        <Txt v="small" color="muted" style={{ marginTop: 16 }}>Rounded corners · {active.shape.radius}</Txt>
        <Slider label="Corner radius" value={active.shape.radius} min={LIMITS.radius[0]} max={LIMITS.radius[1]} step={2} onChange={(v) => studio.editActive({ shape: { radius: v } })} />
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <Label>EFFECTS</Label>
        <SwitchRow title="Accent glow" subtitle="Soft glow behind cards and the play button" value={active.effects.glow} onChange={(v) => studio.editActive({ effects: { glow: v } })} />
        <SwitchRow title="Card outlines" subtitle="Thin borders around cards and rows" value={active.effects.outlines} onChange={(v) => studio.editActive({ effects: { outlines: v } })} />
      </Card>

      {base ? <Button title={`Reset to ${base.name}`} variant="secondary" icon="refresh-outline" onPress={confirmReset} /> : null}
    </>
  );
}
