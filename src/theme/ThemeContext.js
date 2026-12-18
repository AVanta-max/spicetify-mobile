import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { PRESETS, DEFAULT_THEME, DEFAULT_THEME_ID, getPreset } from './presets';
import { createTheme, makeId, uniqueName, LIMITS } from './schema';
import { resolveTheme } from './resolve';
import * as store from '../storage/themeStore';

const Ctx = createContext(null);
export const useThemeStudio = () => useContext(Ctx);
/** Tokens for the app's own UI (follows the active theme unless "apply to app" is off). */
export const useUI = () => useContext(Ctx).ui;

export function ThemeProvider({ children }) {
  const [custom, setCustom] = useState([]);
  const [activeId, setActiveId] = useState(DEFAULT_THEME_ID);
  const [settings, setSettings] = useState(store.DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState(null); // one-off load messages
  const [systemReduceMotion, setSystemReduceMotion] = useState(false);
  const customRef = useRef(custom); customRef.current = custom;

  // ---- load once
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        let { themes, dropped } = await store.loadCustomThemes();
        let id = await store.loadActiveId();
        const mig = await store.migrateLegacy(themes);
        if (mig) { if (mig.theme) themes = [...themes, mig.theme]; id = mig.activeId; }
        const s = await store.loadSettings();
        if (!alive) return;
        setCustom(themes); setSettings(s);
        setActiveId(id && (getPreset(id) || themes.some((t) => t.id === id)) ? id : DEFAULT_THEME_ID);
        if (dropped) setNotice(`${dropped} stored theme${dropped > 1 ? 's were' : ' was'} invalid and skipped.`);
      } catch (e) { if (alive) setNotice('Could not read saved themes; using defaults.'); }
      if (alive) setLoaded(true);
    })();
    AccessibilityInfo.isReduceMotionEnabled?.().then((v) => alive && setSystemReduceMotion(!!v)).catch(() => {});
    return () => { alive = false; };
  }, []);

  // ---- persist every change (after first load only)
  const [saveError, setSaveError] = useState(null);
  const persist = (p) => p.then(() => setSaveError(null)).catch(() => setSaveError('Could not save changes to device storage.'));
  useEffect(() => { if (loaded) persist(store.saveCustomThemes(custom)); }, [custom, loaded]);
  useEffect(() => { if (loaded) persist(store.saveActiveId(activeId)); }, [activeId, loaded]);
  useEffect(() => { if (loaded) persist(store.saveSettings(settings)); }, [settings, loaded]);

  const all = useMemo(() => [...PRESETS, ...custom], [custom]);
  const byId = useCallback((id) => all.find((t) => t.id === id) || null, [all]);
  const active = byId(activeId) || DEFAULT_THEME;
  const rt = useMemo(() => resolveTheme(active), [active]);
  const ui = useMemo(() => (settings.applyToApp ? rt : resolveTheme(DEFAULT_THEME)), [rt, settings.applyToApp]);
  const reducedMotion = settings.reducedMotion || systemReduceMotion;

  // ---- actions
  const names = () => all.map((t) => t.name);
  const activate = useCallback((id) => { if (byId(id)) setActiveId(id); }, [byId]);

  /** Create a custom copy of any theme and return it. */
  const duplicate = useCallback((id, name) => {
    const src = byId(id); if (!src) return null;
    const copy = createTheme({
      ...src, id: makeId(), builtin: false, basedOn: src.builtin ? src.id : src.basedOn,
      name: uniqueName((name || `${src.name} copy`).slice(0, LIMITS.name), names()), author: src.builtin ? '' : src.author,
    });
    setCustom((c) => [...c, copy]);
    return copy;
  }, [byId, all]); // eslint-disable-line react-hooks/exhaustive-deps

  const createNew = useCallback((name) => {
    const t = createTheme({ ...DEFAULT_THEME, id: makeId(), builtin: false, name: uniqueName(name.trim().slice(0, LIMITS.name) || 'My theme', names()), author: '', description: '' });
    setCustom((c) => [...c, t]); setActiveId(t.id); return t;
  }, [all]); // eslint-disable-line react-hooks/exhaustive-deps

  const rename = useCallback((id, name) => {
    const n = name.trim().slice(0, LIMITS.name);
    if (!n) return { ok: false, error: 'Name cannot be empty.' };
    if (!customRef.current.some((t) => t.id === id)) return { ok: false, error: 'Built-in themes cannot be renamed. Duplicate it first.' };
    if (all.some((t) => t.id !== id && t.name.toLowerCase() === n.toLowerCase())) return { ok: false, error: 'Another theme already uses that name.' };
    setCustom((c) => c.map((t) => (t.id === id ? { ...t, name: n } : t)));
    return { ok: true };
  }, [all]);

  const remove = useCallback((id) => {
    if (!customRef.current.some((t) => t.id === id)) return false;
    setCustom((c) => c.filter((t) => t.id !== id));
    setActiveId((a) => (a === id ? DEFAULT_THEME_ID : a));
    return true;
  }, []);

  /**
   * Edit the active theme. Built-in themes are never modified: the first edit forks a custom copy
   * ("<name> (custom)"), activates it and applies the patch there.
   */
  const editActive = useCallback((patch) => {
    const apply = (t) => createTheme({
      ...t,
      colors: { ...t.colors, ...(patch.colors || {}) },
      typography: { ...t.typography, ...(patch.typography || {}) },
      spacing: { ...t.spacing, ...(patch.spacing || {}) },
      shape: { ...t.shape, ...(patch.shape || {}) },
      effects: { ...t.effects, ...(patch.effects || {}) },
    });
    const cur = byId(activeId) || DEFAULT_THEME;
    if (cur.builtin) {
      const fork = apply(createTheme({
        ...cur, id: makeId(), builtin: false, basedOn: cur.id, author: '', description: '',
        name: uniqueName(`${cur.name} (custom)`.slice(0, LIMITS.name), names()),
      }));
      setCustom((c) => [...c, fork]); setActiveId(fork.id);
    } else setCustom((c) => c.map((t) => (t.id === cur.id ? apply(t) : t)));
  }, [activeId, byId, all]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Reset a custom theme's look back to the built-in it was forked from. */
  const resetToBase = useCallback((id) => {
    const t = customRef.current.find((x) => x.id === id); const base = t && getPreset(t.basedOn);
    if (!base) return false;
    setCustom((c) => c.map((x) => (x.id === id ? createTheme({ ...base, id: x.id, builtin: false, basedOn: base.id, name: x.name, author: x.author, description: x.description }) : x)));
    return true;
  }, []);

  /** Add imported themes as new custom themes (fresh ids, unique names; never touches built-ins). */
  const importThemes = useCallback((themes) => {
    const taken = [...all.map((t) => t.name)];
    const added = themes.map((t) => {
      const name = uniqueName(t.name, taken); taken.push(name);
      return createTheme({ ...t, id: makeId(), builtin: false, name });
    });
    setCustom((c) => [...c, ...added]);
    return added;
  }, [all]);

  const updateSettings = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), []);

  const resetAll = useCallback(() => { setCustom([]); setActiveId(DEFAULT_THEME_ID); setSettings(store.DEFAULT_SETTINGS); }, []);
  const resetToDefaultTheme = useCallback(() => setActiveId(DEFAULT_THEME_ID), []);

  const value = useMemo(() => ({
    loaded, notice, clearNotice: () => setNotice(null), saveError,
    presets: PRESETS, custom, all, byId, active, activeId, rt, ui, settings, reducedMotion,
    activate, duplicate, createNew, rename, remove, editActive, resetToBase, importThemes,
    updateSettings, resetAll, resetToDefaultTheme,
  }), [loaded, notice, saveError, custom, all, byId, active, activeId, rt, ui, settings, reducedMotion,
    activate, duplicate, createNew, rename, remove, editActive, resetToBase, importThemes, updateSettings, resetAll, resetToDefaultTheme]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
