import React, { useEffect, useMemo, useState } from 'react';
import { View, Alert } from 'react-native';
import { Card, Button, Label, Txt, Banner, Swatch } from '../components/ui';
import { MiniApp } from '../components/Previews';
import PromptModal from '../components/PromptModal';
import { useThemeStudio, useUI } from '../theme/ThemeContext';
import { resolveTheme } from '../theme/resolve';
import { readabilityWarnings, COLOR_ROLES } from '../theme/schema';
import { getPreset } from '../theme/presets';
import { exportToFile } from '../services/themeIO';

export default function ThemeDetailScreen({ nav, params }) {
  const ui = useUI();
  const studio = useThemeStudio();
  const theme = studio.byId(params.id);
  const [renaming, setRenaming] = useState(false);
  const [msg, setMsg] = useState(null);
  const rt = useMemo(() => (theme ? resolveTheme(theme) : null), [theme]);
  useEffect(() => { if (!theme) nav.pop(); }, [theme]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!theme) return null;

  const isActive = theme.id === studio.activeId;
  const warnings = readabilityWarnings(theme);
  const base = theme.basedOn ? getPreset(theme.basedOn) : null;

  const activate = () => { studio.activate(theme.id); setMsg({ kind: 'ok', text: `${theme.name} is now your active theme.` }); };
  const edit = () => {
    if (theme.builtin) { const copy = studio.duplicate(theme.id, `${theme.name} (custom)`); if (copy) studio.activate(copy.id); }
    else studio.activate(theme.id);
    nav.setTab('Customize');
  };
  const dup = () => { const c = studio.duplicate(theme.id); if (c) nav.push('ThemeDetail', { id: c.id }); };
  const del = () => Alert.alert('Delete theme?', `“${theme.name}” will be permanently deleted.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { studio.remove(theme.id); } },
  ]);
  const exp = async () => { const r = await exportToFile(theme, theme.name); if (!r.ok) setMsg({ kind: 'error', text: r.error }); };
  const reset = () => Alert.alert('Reset to original?', `All your changes to “${theme.name}” will be replaced by ${base.name}.`, [
    { text: 'Cancel', style: 'cancel' }, { text: 'Reset', style: 'destructive', onPress: () => studio.resetToBase(theme.id) },
  ]);

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Txt v="title" accessibilityRole="header">{theme.name}</Txt>
          <Txt color="muted" style={{ marginTop: 4 }}>{theme.builtin ? 'Built-in · read-only' : `Custom${base ? ' · based on ' + base.name : ''}${theme.author ? ' · ' + theme.author : ''}`}</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 5 }}>{['accent', 'surface', 'text'].map((k) => <Swatch key={k} color={theme.colors[k]} size={22} />)}</View>
      </View>
      {msg ? <Banner kind={msg.kind} onClose={() => setMsg(null)} style={{ marginTop: 14 }}>{msg.text}</Banner> : null}

      {!isActive ? (
        <View style={{ marginTop: 18 }}>
          <Label>BEFORE · {studio.active.name}</Label>
          <View style={{ marginTop: 10 }}><MiniApp rt={studio.rt} /></View>
        </View>
      ) : null}
      <View style={{ marginTop: 18 }}>
        <Label>{isActive ? 'CURRENT THEME' : 'AFTER · ' + theme.name}</Label>
        <View style={{ marginTop: 10 }}><MiniApp rt={rt} /></View>
      </View>

      {warnings.length ? <Banner kind="warn" style={{ marginTop: 16 }}>{warnings.join(' ')}</Banner> : null}

      <View style={{ gap: 10, marginTop: 22 }}>
        {isActive ? <Button title="Active theme ✓" variant="secondary" disabled /> : <Button title="Activate theme" icon="checkmark" onPress={activate} />}
        <Button title={theme.builtin ? 'Customize a copy' : 'Edit colors & style'} icon="options-outline" variant="secondary" onPress={edit} />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Duplicate" icon="copy-outline" variant="secondary" onPress={dup} style={{ flex: 1 }} />
          <Button title="Export" icon="share-outline" variant="secondary" onPress={exp} style={{ flex: 1 }} />
        </View>
        {!theme.builtin ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Rename" icon="pencil-outline" variant="secondary" onPress={() => setRenaming(true)} style={{ flex: 1 }} />
            {base ? <Button title={`Reset`} icon="refresh-outline" variant="secondary" onPress={reset} style={{ flex: 1 }} /> : null}
            <Button title="Delete" icon="trash-outline" variant="danger" onPress={del} style={{ flex: 1 }} />
          </View>
        ) : null}
      </View>
      <PromptModal visible={renaming} title="Rename theme" initial={theme.name} onCancel={() => setRenaming(false)}
        onSubmit={(t) => { const r = studio.rename(theme.id, t); if (r.ok) setRenaming(false); return r; }} />
    </>
  );
}
