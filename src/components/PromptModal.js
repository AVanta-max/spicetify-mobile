import React, { useEffect, useState } from 'react';
import { Modal, View, TextInput, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { Button, Txt } from './ui';
import { useUI } from '../theme/ThemeContext';

/** Small text-entry dialog. `onSubmit(text)` returns {ok, error?}; errors are shown inline. */
export default function PromptModal({ visible, title, message, initial = '', confirmLabel = 'Save', maxLength = 40, onCancel, onSubmit }) {
  const ui = useUI();
  const [text, setText] = useState(initial);
  const [err, setErr] = useState(null);
  useEffect(() => { if (visible) { setText(initial); setErr(null); } }, [visible, initial]);
  const submit = () => { const r = onSubmit(text); if (r && r.ok === false) setErr(r.error || 'Invalid value.'); };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#000000B3' }}>
        <Pressable style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} onPress={onCancel} accessibilityLabel="Close dialog" />
        <View style={{ backgroundColor: ui.colors.surface, borderRadius: ui.radius.lg, padding: 20, gap: 12 }}>
          <Txt v="h3" accessibilityRole="header">{title}</Txt>
          {message ? <Txt color="muted" v="small">{message}</Txt> : null}
          <TextInput value={text} onChangeText={(t) => { setText(t); setErr(null); }} autoFocus maxLength={maxLength} onSubmitEditing={submit} accessibilityLabel={title}
            placeholderTextColor={ui.colors.textSecondary} selectTextOnFocus
            style={{ backgroundColor: ui.colors.surfaceAlt, color: ui.colors.text, borderRadius: ui.radius.sm + 4, paddingHorizontal: 14, paddingVertical: 12, fontWeight: '700', borderWidth: 1, borderColor: err ? '#E5533D' : 'transparent' }} />
          {err ? <Txt v="small" style={{ color: '#E5533D' }}>{err}</Txt> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Cancel" variant="secondary" onPress={onCancel} style={{ flex: 1 }} />
            <Button title={confirmLabel} onPress={submit} style={{ flex: 1 }} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
