import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View, ScrollView, TouchableOpacity, BackHandler, Animated, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Txt } from '../components/ui';
import { useUI, useThemeStudio } from '../theme/ThemeContext';

const NavCtx = createContext(null);
export const useNav = () => useContext(NavCtx);

export const TABS = [
  { id: 'Home', icon: 'home-outline', active: 'home' },
  { id: 'Themes', icon: 'color-palette-outline', active: 'color-palette' },
  { id: 'Customize', icon: 'options-outline', active: 'options' },
  { id: 'Spotify', icon: 'musical-notes-outline', active: 'musical-notes' },
  { id: 'Settings', icon: 'settings-outline', active: 'settings' },
];

/** Tiny tab + stack navigator (no extra dependency). Android back button pops the stack, then returns to Home. */
export function Navigator({ tabScreens, stackScreens }) {
  const ui = useUI();
  const { reducedMotion } = useThemeStudio();
  const insets = useSafeAreaInsets();
  const [tab, setTabState] = useState('Home');
  const [stack, setStack] = useState([]);
  const route = stack[stack.length - 1] || null;

  const setTab = useCallback((t) => { setTabState(t); setStack([]); }, []);
  const push = useCallback((name, params = {}) => setStack((s) => [...s, { name, params, key: name + Date.now() }]), []);
  const pop = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const nav = useMemo(() => ({ tab, route, setTab, push, pop }), [tab, route, setTab, push, pop]);

  const state = useRef({}); state.current = { tab, stack };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const { tab: t, stack: s } = state.current;
      if (s.length) { setStack(s.slice(0, -1)); return true; }
      if (t !== 'Home') { setTabState('Home'); return true; }
      return false; // let Android exit the app
    });
    return () => sub.remove();
  }, []);

  // screen fade (skipped when reduced motion is on)
  const fade = useRef(new Animated.Value(1)).current;
  const screenKey = route ? route.key : tab;
  useEffect(() => {
    if (reducedMotion) { fade.setValue(1); return; }
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 160, useNativeDriver: true }).start();
  }, [screenKey, reducedMotion, fade]);

  const def = route ? stackScreens[route.name] : tabScreens[tab];
  const Screen = def.component;
  const body = <Screen nav={nav} params={route?.params || {}} />;

  return (
    <NavCtx.Provider value={nav}>
      <View style={{ flex: 1, backgroundColor: ui.colors.background, paddingTop: insets.top }}>
        <StatusBar style={ui.dark ? 'light' : 'dark'} />
        {route ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
            <TouchableOpacity onPress={pop} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={8} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="arrow-back" size={24} color={ui.colors.text} />
            </TouchableOpacity>
            <Txt v="h3" accessibilityRole="header">{def.title}</Txt>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingTop: 12, paddingBottom: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ width: 34, height: 34, borderRadius: ui.radius.sm + 3, backgroundColor: ui.colors.accent, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="color-wand" size={20} color={ui.colors.onAccent} /></View>
              <Txt weight="900" size={18} accessibilityRole="header">spicetify<Txt weight="900" size={18} color="accent"> mobile</Txt></Txt>
            </View>
            <View style={{ backgroundColor: ui.colors.cardBg, borderRadius: 20, paddingHorizontal: 11, paddingVertical: 7 }}><Txt v="tiny" color="muted" weight="700">BETA · 0.2</Txt></View>
          </View>
        )}
        <Animated.View style={{ flex: 1, opacity: fade }}>
          {def.scroll === false ? body : (
            <ScrollView key={screenKey} contentContainerStyle={{ padding: 22, paddingTop: 18, paddingBottom: 28 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {body}
            </ScrollView>
          )}
        </Animated.View>
        <View accessibilityRole="tablist" style={{ backgroundColor: ui.colors.navBg, borderTopWidth: 1, borderTopColor: ui.colors.border, paddingHorizontal: 8, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 8), flexDirection: 'row' }}>
          {TABS.map((t) => {
            const on = tab === t.id;
            const color = on ? ui.colors.navActive : ui.colors.navInactive;
            return (
              <TouchableOpacity key={t.id} onPress={() => setTab(t.id)} accessibilityRole="tab" accessibilityLabel={t.id} accessibilityState={{ selected: on }}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 48, paddingVertical: 4 }}>
                <Ionicons name={on ? t.active : t.icon} size={22} color={color} />
                <Txt v="tiny" size={10} weight={on ? '800' : '600'} style={{ color }}>{t.id}</Txt>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </NavCtx.Provider>
  );
}
