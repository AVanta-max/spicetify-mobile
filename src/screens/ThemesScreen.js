import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Header, Segmented, Button, EmptyState } from '../components/ui';
import { ThemeCard } from '../components/Previews';
import PromptModal from '../components/PromptModal';
import { useThemeStudio, useUI } from '../theme/ThemeContext';
import { resolveTheme } from '../theme/resolve';

export default function ThemesScreen({ nav }) {
  const ui = useUI();
  const { presets, custom, activeId, createNew } = useThemeStudio();
  const [seg, setSeg] = useState('builtin');
  const [naming, setNaming] = useState(false);
  const list = seg === 'builtin' ? presets : custom;
  const resolved = useMemo(() => list.map((t) => resolveTheme(t)), [list]);

  const create = (name) => { if (!name.trim()) return { ok: false, error: 'Give your theme a name.' }; createNew(name); setNaming(false); nav.setTab('Customize'); return { ok: true }; };
  return (
    <>
      <Header title="Theme gallery" subtitle="Find a vibe. Make it yours." />
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
        <Button title="New theme" icon="add" onPress={() => setNaming(true)} style={{ flex: 1 }} />
        <Button title="Import / export" icon="swap-vertical-outline" variant="secondary" onPress={() => nav.push('ImportExport')} style={{ flex: 1 }} />
      </View>
      <View style={{ marginBottom: 16 }}>
        <Segmented value={seg} onChange={setSeg} options={[{ value: 'builtin', label: `Built-in (${presets.length})` }, { value: 'mine', label: `My themes (${custom.length})` }]} />
      </View>
      {list.length === 0 ? (
        <EmptyState title="No custom themes yet" text="Create one from scratch, duplicate a built-in theme from its preview, or import a theme file." />
      ) : (
        <View style={{ gap: ui.sp(13) }}>
          {list.map((t, i) => (
            <ThemeCard key={t.id} theme={t} rt={resolved[i]} active={t.id === activeId} onPress={() => nav.push('ThemeDetail', { id: t.id })} badge={t.basedOn ? 'CUSTOM' : null} />
          ))}
        </View>
      )}
      <PromptModal visible={naming} title="Name your theme" initial="My theme" confirmLabel="Create" onCancel={() => setNaming(false)} onSubmit={create} />
    </>
  );
}
