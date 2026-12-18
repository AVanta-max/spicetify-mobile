import React, { useRef, useState } from 'react';
import { View, PanResponder } from 'react-native';
import { useUI } from '../theme/ThemeContext';

/** Dependency-free slider. `segments` (array of colours) paints a gradient-like track. */
export default function Slider({ value, min = 0, max = 1, step = 0, onChange, segments, label, formatValue }) {
  const ui = useUI();
  const [w, setW] = useState(0);
  const ref = useRef({});
  ref.current = { w, min, max, step, onChange };
  const snap = (v) => { const { step: s, min: lo, max: hi } = ref.current; const x = s ? Math.round((v - lo) / s) * s + lo : v; return Math.min(hi, Math.max(lo, +x.toFixed(4))); };
  const fromX = (x) => { const { w: W, min: lo, max: hi } = ref.current; return snap(lo + (Math.min(W, Math.max(0, x)) / (W || 1)) * (hi - lo)); };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false, // don't let the ScrollView steal the drag
    onPanResponderGrant: (e) => ref.current.onChange(fromX(e.nativeEvent.locationX)),
    onPanResponderMove: (e) => ref.current.onChange(fromX(e.nativeEvent.locationX)),
  })).current;
  const pct = (value - min) / (max - min || 1);
  const inc = (d) => onChange(snap(value + d * (step || (max - min) / 20)));
  return (
    <View accessible accessibilityRole="adjustable" accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: formatValue ? formatValue(value) : undefined }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => inc(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      onLayout={(e) => setW(e.nativeEvent.layout.width)} {...pan.panHandlers}
      style={{ height: 40, justifyContent: 'center' }}>
      <View style={{ height: 10, borderRadius: 5, overflow: 'hidden', flexDirection: 'row', backgroundColor: ui.colors.surfaceAlt }}>
        {segments ? segments.map((c, i) => <View key={i} style={{ flex: 1, backgroundColor: c }} />)
          : <View style={{ width: `${pct * 100}%`, backgroundColor: ui.colors.accent }} />}
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: Math.max(0, Math.min(w - 24, pct * w - 12)), width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: '#00000055', elevation: 3 }} />
    </View>
  );
}
