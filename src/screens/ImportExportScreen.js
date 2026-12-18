import React, { useState } from 'react';
import { View, TextInput } from 'react-native';
import { Card, Button, Label, Txt, Banner, Header } from '../components/ui';
import { useThemeStudio, useUI } from '../theme/ThemeContext';
import { pickThemeFile, parseThemeText, exportToFile } from '../services/themeIO';

export default function ImportExportScreen({ nav }) {
  const ui = useUI();
  const { importThemes, custom } = useThemeStudio();
  const [paste, setPaste] = useState('');
  const [result, setResult] = useState(null); // parse output waiting for confirmation
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const handle = (r) => {
    if (r.canceled) return;
    if (r.error) { setResult(null); setMsg({ kind: 'error', text: r.error }); return; }
    if (r.fatal) { setResult(null); setMsg({ kind: 'error', text: r.fatal }); return; }
    setMsg(null); setResult(r);
  };
  const chooseFile = async () => { setBusy(true); handle(await pickThemeFile()); setBusy(false); };
  const checkPaste = () => handle(parseThemeText(paste));
  const confirm = () => {
    const added = importThemes(result.themes);
    setResult(null); setPaste('');
    setMsg({ kind: 'ok', text: `Imported ${added.length} theme${added.length === 1 ? '' : 's'} into My themes. Built-in themes were not changed.` });
  };
  const exportAll = async () => { const r = await exportToFile(custom, 'my-spicetify-themes'); if (!r.ok) setMsg({ kind: 'error', text: r.error }); };

  return (
    <>
      <Header title="Import & export" subtitle="Share themes as .json files." />
      {msg ? <Banner kind={msg.kind} onClose={() => setMsg(null)} style={{ marginBottom: 14 }}>{msg.text}</Banner> : null}

      <Card style={{ marginBottom: 14 }}>
        <Label>IMPORT</Label>
        <Txt color="muted" v="small" style={{ marginTop: 8, lineHeight: 18 }}>Choose a theme or theme-pack file. Imported themes are added to My themes with new names if needed — nothing is overwritten.</Txt>
        <View style={{ marginTop: 14 }}><Button title="Choose file…" icon="folder-open-outline" onPress={chooseFile} loading={busy} /></View>
        <Txt v="small" color="muted" style={{ marginTop: 18 }}>…or paste theme JSON</Txt>
        <TextInput value={paste} onChangeText={setPaste} multiline autoCapitalize="none" autoCorrect={false} placeholder='{"name":"My theme","colors":{…}}' placeholderTextColor={ui.colors.textSecondary}
          accessibilityLabel="Theme JSON" textAlignVertical="top"
          style={{ marginTop: 8, minHeight: 110, maxHeight: 220, backgroundColor: ui.colors.surfaceAlt, color: ui.colors.text, borderRadius: ui.radius.md, padding: 12, fontFamily: 'monospace', fontSize: 12 }} />
        <View style={{ marginTop: 12 }}><Button title="Check pasted JSON" variant="secondary" disabled={!paste.trim()} onPress={checkPaste} /></View>
      </Card>

      {result ? (
        <Card style={{ marginBottom: 14 }}>
          <Label>READY TO IMPORT</Label>
          {result.themes.map((t, i) => <Txt key={i} v="strong" style={{ marginTop: 8 }}>• {t.name}</Txt>)}
          {result.skipped.length ? (
            <View style={{ marginTop: 14 }}>
              <Banner kind="warn"><Txt v="small" weight="700">{result.skipped.length} skipped (invalid)</Txt>
                {result.skipped.slice(0, 4).map((s, i) => <Txt key={i} v="small" color="muted" style={{ marginTop: 4 }}>{s.name}: {s.errors[0]}</Txt>)}</Banner>
            </View>
          ) : null}
          {result.warnings.length ? <Txt v="small" color="muted" style={{ marginTop: 12 }}>{result.warnings.slice(0, 3).join('\n')}</Txt> : null}
          <View style={{ marginTop: 14 }}>
            <Button title={result.themes.length ? `Add ${result.themes.length} theme${result.themes.length === 1 ? '' : 's'}` : 'Nothing valid to import'} disabled={!result.themes.length} onPress={confirm} />
          </View>
        </Card>
      ) : null}

      <Card>
        <Label>EXPORT</Label>
        <Txt color="muted" v="small" style={{ marginTop: 8, lineHeight: 18 }}>Export a single theme from its preview screen, or all of your custom themes as one pack.</Txt>
        <View style={{ marginTop: 14 }}><Button title={`Export all my themes (${custom.length})`} icon="share-outline" variant="secondary" disabled={!custom.length} onPress={exportAll} /></View>
      </Card>
    </>
  );
}
