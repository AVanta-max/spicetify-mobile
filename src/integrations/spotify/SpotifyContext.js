import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as auth from './auth';
import * as api from './api';
import { isClientId } from './config';

const Ctx = createContext(null);
export const useSpotify = () => useContext(Ctx);

export function SpotifyProvider({ children }) {
  const [clientId, setClientIdState] = useState('');
  const [status, setStatus] = useState('loading'); // loading | disconnected | connecting | connected
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  // Cheap startup: only reads local storage, no network.
  useEffect(() => {
    (async () => {
      const id = await auth.loadClientId();
      setClientIdState(id);
      setStatus((await auth.loadTokens()) && id ? 'connected' : 'disconnected');
    })().catch(() => setStatus('disconnected'));
  }, []);

  const handleError = useCallback(async (e) => {
    setError(e.message);
    if (e.kind === 'auth') { await auth.clearTokens(); setProfile(null); setStatus('disconnected'); }
    return e;
  }, []);

  const loadProfile = useCallback(async () => {
    try { setProfile(await api.getProfile(clientId)); setError(null); } catch (e) { await handleError(e); }
  }, [clientId, handleError]);
  useEffect(() => { if (status === 'connected' && !profile) loadProfile(); }, [status, profile, loadProfile]);

  const setClientId = useCallback(async (id) => { setClientIdState(id); if (isClientId(id)) await auth.saveClientId(id); }, []);

  const connect = useCallback(async () => {
    if (!isClientId(clientId)) { setError('Enter a valid Client ID (32 characters) first.'); return false; }
    setError(null); setStatus('connecting'); await auth.saveClientId(clientId);
    const r = await auth.connect(clientId);
    if (r.ok) { setStatus('connected'); setProfile(null); return true; }
    setStatus('disconnected'); if (!r.cancelled) setError(r.error); return false;
  }, [clientId]);

  const disconnect = useCallback(async () => { await auth.clearTokens(); setProfile(null); setStatus('disconnected'); setError(null); }, []);
  const call = useCallback(async (fn, ...args) => { try { return await fn(clientId, ...args); } catch (e) { await handleError(e); throw e; } }, [clientId, handleError]);

  const value = useMemo(() => ({ clientId, setClientId, status, profile, error, setError, connect, disconnect, call, api }),
    [clientId, setClientId, status, profile, error, connect, disconnect, call]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
