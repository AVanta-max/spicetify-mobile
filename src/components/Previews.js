import React from 'react';
import { View, Image, TouchableOpacity } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Txt, Swatch } from './ui';

const fmt = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const SAMPLE_TRACK = { title: 'Midnight City', artist: "M83 · Hurry Up, We're Dreaming", progressMs: 102000, durationMs: 243000, isPlaying: true, artwork: null };

/**
 * Themed player card. `rt` is a resolved theme. Pass `controls` ({onPrev,onToggle,onNext}) to make the
 * buttons live (Spotify screen); without it the card is a static preview.
 */
export function PlayerPreview({ rt, track = SAMPLE_TRACK, controls, busy }) {
  const c = rt.colors;
  const pct = track.durationMs ? Math.min(1, track.progressMs / track.durationMs) : 0;
  const Btn = ({ icon, size, onPress, label }) => (controls
    ? <TouchableOpacity onPress={onPress} disabled={busy} accessibilityRole="button" accessibilityLabel={label} hitSlop={8}><Ionicons name={icon} size={size} color={c.text} /></TouchableOpacity>
    : <Ionicons name={icon} size={size} color={c.text} />);
  return (
    <View style={[{ backgroundColor: c.playerBg, borderRadius: rt.radius.lg + 2, padding: rt.sp(17) }, rt.outline, rt.glow]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
        {track.artwork
          ? <Image source={{ uri: track.artwork }} accessibilityLabel="Album artwork" style={{ width: 58, height: 58, borderRadius: rt.radius.sm + 3, backgroundColor: c.surfaceAlt }} />
          : <View style={{ width: 58, height: 58, borderRadius: rt.radius.sm + 3, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="musical-notes" size={26} color={c.onAccent} /></View>}
        <View style={{ flex: 1 }}>
          <Txt v="h3" rt={rt} size={16} numberOfLines={1}>{track.title}</Txt>
          <Txt rt={rt} color="muted" size={13} numberOfLines={1} style={{ marginTop: 4 }}>{track.artist}</Txt>
        </View>
        <Ionicons name="heart" size={21} color={c.accent} />
      </View>
      <View style={{ marginTop: rt.sp(18) }}>
        <View style={{ height: 4, backgroundColor: c.progressTrack, borderRadius: 5 }}><View style={{ width: `${pct * 100}%`, height: 4, backgroundColor: c.progressFill, borderRadius: 5 }} /></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 7 }}>
          <Txt v="tiny" rt={rt} color="muted">{fmt(track.progressMs)}</Txt><Txt v="tiny" rt={rt} color="muted">{fmt(track.durationMs)}</Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginTop: rt.sp(16) }}>
        <Ionicons name="shuffle" size={19} color={c.accent} />
        <Btn icon="play-skip-back" size={24} onPress={controls?.onPrev} label="Previous track" />
        <TouchableOpacity disabled={!controls || busy} onPress={controls?.onToggle} accessibilityRole="button" accessibilityLabel={track.isPlaying ? 'Pause' : 'Play'}
          style={[{ width: 49, height: 49, borderRadius: 25, backgroundColor: c.buttonBg, alignItems: 'center', justifyContent: 'center' }, rt.glow]}>
          <Ionicons name={track.isPlaying ? 'pause' : 'play'} size={24} color={c.buttonText} />
        </TouchableOpacity>
        <Btn icon="play-skip-forward" size={24} onPress={controls?.onNext} label="Next track" />
        <Ionicons name="repeat" size={19} color={c.accent} />
      </View>
    </View>
  );
}

/** A miniature "screen" in the given theme: header, list rows, player and nav bar. */
export function MiniApp({ rt, title }) {
  const c = rt.colors;
  const rows = [['Your daily mix', 'A playlist for every mood'], ['Liked songs', '312 songs']];
  return (
    <View style={[{ backgroundColor: c.background, borderRadius: rt.radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: c.border }]}>
      <View style={{ padding: rt.sp(14), gap: rt.sp(10) }}>
        <Txt v="h3" rt={rt} size={18}>{title || 'Good evening'}</Txt>
        {rows.map(([a, b]) => (
          <View key={a} style={[{ backgroundColor: c.cardBg, borderRadius: rt.radius.md, padding: rt.sp(10), flexDirection: 'row', alignItems: 'center', gap: 10 }, rt.outline]}>
            <View style={{ width: 30, height: 30, borderRadius: rt.radius.sm, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play" size={15} color={c.onAccent} /></View>
            <View style={{ flex: 1 }}><Txt v="strong" rt={rt} size={13}>{a}</Txt><Txt v="tiny" rt={rt} color="muted">{b}</Txt></View>
            <Ionicons name="heart-outline" color={c.accent} size={19} />
          </View>
        ))}
        <PlayerPreview rt={rt} />
      </View>
      <View style={{ backgroundColor: c.navBg, flexDirection: 'row', justifyContent: 'space-around', paddingVertical: rt.sp(10) }}>
        {[['home', 'Home', true], ['search-outline', 'Search'], ['library-outline', 'Library']].map(([i, l, on]) => (
          <View key={l} style={{ alignItems: 'center', gap: 3 }}>
            <Ionicons name={i} size={20} color={on ? c.navActive : c.navInactive} />
            <Txt v="tiny" rt={rt} size={10} style={{ color: on ? c.navActive : c.navInactive }}>{l}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Gallery card (kept from v0.1: themed background, swatches, mini row). */
export function ThemeCard({ rt, theme, active, onPress, badge }) {
  const c = rt.colors;
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} accessibilityRole="button"
      accessibilityLabel={`${theme.name}${active ? ', current theme' : ''}${badge ? ', ' + badge : ''}. Opens preview.`}
      style={{ backgroundColor: c.background, borderColor: active ? c.accent : c.border, borderWidth: active ? 2 : 1, borderRadius: rt.radius.lg, padding: rt.sp(17) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Txt v="h3" rt={rt} size={18} numberOfLines={1}>{theme.name}</Txt>
          <Txt v="small" rt={rt} color="muted" style={{ marginTop: 4 }} numberOfLines={1}>{theme.description || (theme.builtin ? 'Built-in' : 'Custom theme')}</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}><Swatch color={c.accent} /><Swatch color={c.surface} /><Swatch color={c.text} /></View>
      </View>
      <View style={{ marginTop: rt.sp(14), backgroundColor: c.surface, borderRadius: rt.radius.md, padding: rt.sp(12), flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 30, height: 30, backgroundColor: c.accent, borderRadius: rt.radius.sm, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="play" size={15} color={c.onAccent} /></View>
        <View style={{ flex: 1 }}><Txt v="strong" rt={rt}>Your daily mix</Txt><Txt v="tiny" rt={rt} color="muted">A playlist for every mood</Txt></View>
        <Ionicons name="heart-outline" color={c.accent} size={20} />
      </View>
      {(active || badge) ? <Txt v="tiny" rt={rt} color="accent" weight="800" style={{ marginTop: 12 }}>{[active ? '✓ CURRENT THEME' : null, badge].filter(Boolean).join('  ·  ')}</Txt> : null}
    </TouchableOpacity>
  );
}
