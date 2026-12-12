// The account: the only place that talks to Supabase Auth (stage 2 of the profiles plan, the project's
// claude/brief-profiles-stage2.md). Sign-in is a 6-digit code emailed to the player (Supabase's email one-time
// password), typed into the game: no password, no link. The session is kept in localStorage, so it survives reloads,
// the hub's frame (same origin) and the Windows app's vibegolf:// origin, and it refreshes itself before it expires.
//
// Offline: a device that has signed in once stays signed in. If its session can't be refreshed (expired while
// offline, or the refresh token was refused), play carries on; `needsCode` says to ask for a new code next time the
// device is online, and uploads wait until then.
//
// Pure core: createAccount({ url, key, storage, fetchFn, now }) uses only what it is given; the page's instance is
// `account` below. Auth REST (no client library, so nothing to vendor and nothing to build):
//   POST /auth/v1/otp      { email, create_user: true }     sends the code (and makes the account the first time)
//   POST /auth/v1/verify   { type: 'email', email, token }  → { access_token, refresh_token, expires_in, user }
//   POST /auth/v1/token?grant_type=refresh_token { refresh_token }
//   POST /auth/v1/logout   (best effort)
// and the database through PostgREST with the session's token: rpc(name, args) and get(path).

import { SUPABASE } from './telemetry/supabase.js';

export const ACCOUNT_KEY = 'vibegolf.account.v1';
const EARLY = 60e3;            // refresh this long before the token runs out

export function createAccount({ url = SUPABASE.url, key = SUPABASE.key, storage = null, fetchFn = null, now = () => Date.now(),
  online = () => true } = {}) {
  const base = String(url || '').replace(/\/+$/, '');
  const doFetch = (...a) => (fetchFn || (typeof fetch === 'function' ? fetch : null))(...a);
  let S = null;                 // { access_token, refresh_token, expires_at, user: { id, email }, stale }
  try { S = storage && JSON.parse(storage.getItem(ACCOUNT_KEY) || 'null'); } catch (e) { S = null; }
  if (!S || !S.user || !S.user.id || !S.refresh_token) S = null;
  const subs = new Set();
  const save = () => { try { if (storage) { if (S) storage.setItem(ACCOUNT_KEY, JSON.stringify(S)); else storage.removeItem(ACCOUNT_KEY); } } catch (e) { /* blocked */ } };
  const emit = () => { for (const f of subs) { try { f(api); } catch (e) { /* a listener's problem */ } } };
  const headers = (token) => {
    const h = { 'Content-Type': 'application/json', apikey: key };
    if (token) h.Authorization = `Bearer ${token}`;
    else if (!/^sb_publishable_/.test(key)) h.Authorization = `Bearer ${key}`;
    return h;
  };

  // one request; resolves { ok, status, data } and never throws (status 0: no network)
  async function call(path, { method = 'POST', body, token, keepalive = false, prefer } = {}) {
    let res;
    const h = headers(token); if (prefer) h.Prefer = prefer;
    try { res = await doFetch(base + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body), keepalive }); }
    catch (e) { return { ok: false, status: 0, data: null }; }
    let data = null; try { const t = await res.text(); data = t ? JSON.parse(t) : null; } catch (e) { data = null; }
    return { ok: !!res.ok, status: res.status, data };
  }
  const why = (r) => {
    if (r.status === 0) return 'offline';
    if (r.status === 429) return 'rate';
    const code = r.data && (r.data.error_code || r.data.code || r.data.error);
    if (r.status === 403 || r.status === 400 || /otp|expired|invalid/i.test(String(code || ''))) return 'wrong';
    return 'error';
  };
  function keep(d) {
    const user = d.user || {};
    S = { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: now() + (d.expires_in || 3600) * 1000,
      user: { id: user.id, email: user.email || (S && S.user.email) || '' }, stale: false };
    save();
  }

  async function sendCode(email) {
    email = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, why: 'email' };
    const r = await call('/auth/v1/otp', { body: { email, create_user: true } });
    if (r.ok) return { ok: true, email };
    const w = why(r); return { ok: false, why: w === 'wrong' ? 'email' : w };
  }
  // the code → a session (not stored: the own-account flow uses a player's session once and drops it)
  async function exchange(email, code) {
    email = String(email || '').trim().toLowerCase(); code = String(code || '').replace(/\D/g, '');
    if (code.length < 6) return { ok: false, why: 'wrong' };
    const r = await call('/auth/v1/verify', { body: { type: 'email', email, token: code } });
    if (!r.ok || !r.data || !r.data.access_token) return { ok: false, why: why(r) };
    return { ok: true, session: r.data };
  }
  async function verify(email, code) {
    const x = await exchange(email, code);
    if (!x.ok) return x;
    const was = S && S.user.id;
    keep(x.session); emit();
    return { ok: true, user: S.user, switched: !!was && was !== S.user.id };
  }
  let refreshing = null;
  async function refresh() {
    if (!S) return false;
    if (refreshing) return refreshing;
    refreshing = (async () => {
      const r = await call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: S.refresh_token } });
      if (r.ok && r.data && r.data.access_token) { keep({ ...r.data, user: r.data.user || S.user }); return true; }
      if (r.status && r.status < 500 && S) { S.stale = true; save(); emit(); }    // refused: a new code next time
      return false;
    })();
    try { return await refreshing; } finally { refreshing = null; }
  }
  // a token for the server, or null (signed out, offline, or a new code is needed)
  async function token() {
    if (!S || S.stale) return null;
    if (S.expires_at - EARLY > now()) return S.access_token;
    if (!online()) return null;
    return (await refresh()) ? S.access_token : null;
  }
  async function signOut() {
    if (!S) return;
    const t = S.access_token; S = null; save(); emit();
    if (t) call('/auth/v1/logout', { token: t }).catch(() => {});
  }
  async function rpc(name, args = {}, { token: tk = null, keepalive = false } = {}) {
    const t = tk || await token();
    if (!t) return { ok: false, why: S ? (S.stale ? 'code' : 'offline') : 'signed-out', data: null };
    const r = await call(`/rest/v1/rpc/${name}`, { body: args, token: t, keepalive });
    if (r.status === 401 && !tk && S) { S.expires_at = 0; save(); if (await refresh()) return rpc(name, args); }
    return r.ok ? { ok: true, data: r.data } : { ok: false, why: why(r), status: r.status, data: r.data };
  }
  async function get(path) {
    const t = await token();
    if (!t) return { ok: false, why: S ? 'offline' : 'signed-out', data: null };
    const r = await call(`/rest/v1/${path}`, { method: 'GET', token: t });
    return r.ok ? { ok: true, data: r.data } : { ok: false, why: why(r), status: r.status, data: r.data };
  }
  // sign out a session that was only borrowed (the own-account flow's player), best effort
  function dropToken(t) { if (t) call('/auth/v1/logout', { token: t }).catch(() => {}); }
  async function deleteMyData() {
    const r = await rpc('delete_my_data');
    if (r.ok) { S = null; save(); emit(); }
    return r;
  }

  const api = {
    sendCode, verify, exchange, token, refresh, signOut, rpc, get, deleteMyData, dropToken,
    get signedIn() { return !!S; },
    get needsCode() { return !!(S && S.stale); },
    get user() { return S ? { ...S.user } : null; },
    get id() { return S ? S.user.id : null; },
    get email() { return S ? S.user.email : null; },
    onChange(f) { subs.add(f); return () => subs.delete(f); },
    reload() { try { S = storage && JSON.parse(storage.getItem(ACCOUNT_KEY) || 'null'); } catch (e) { S = null; } if (S && (!S.user || !S.refresh_token)) S = null; emit(); },
  };
  return api;
}

let ls = null; try { ls = typeof localStorage !== 'undefined' ? localStorage : null; } catch (e) { ls = null; }
export const account = createAccount({ storage: ls, online: () => typeof navigator === 'undefined' || navigator.onLine !== false });
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === ACCOUNT_KEY) account.reload(); });
}
