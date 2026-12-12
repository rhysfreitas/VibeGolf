// A small Supabase Realtime client (stage 3): presence now, broadcast for playing together (part B). It speaks the
// Phoenix channel protocol Realtime uses over one WebSocket (wss://<project>/realtime/v1/websocket?apikey=…&vsn=1.0.0):
// messages { topic, event, payload, ref, join_ref }; a channel joins with phx_join (config.private: true and the
// signed-in session's access_token, so the realtime.messages policies decide who may hear and track), presence comes
// as presence_state then presence_diff, tracking is a 'presence' message with event 'track', a heartbeat goes to topic
// 'phoenix' every 25 s, and a fresh token is sent to every channel as 'access_token'. No client library, nothing to
// build; the transport is injectable, so tests run it against a fake socket (tests/online.test.mjs).
//
// const rt = createRealtime({ url, key, token: async () => jwt | null, WS, schedule, cancel })
// const ch = rt.channel('p:<uuid>', { presenceKey, onPresence(map), onBroadcast(event, payload), onState(state) })
// ch.track(meta) · ch.send(event, payload) · ch.leave() · rt.close()

const HEARTBEAT = 25e3, TOKEN_EVERY = 10 * 60e3;

export function createRealtime({ url, key, token = async () => null, WS = typeof WebSocket !== 'undefined' ? WebSocket : null,
  schedule = (f, ms) => setTimeout(f, ms), cancel = t => clearTimeout(t), every = (f, ms) => setInterval(f, ms), stop = t => clearInterval(t) } = {}) {
  const wsUrl = `${String(url).replace(/^http/, 'ws').replace(/\/+$/, '')}/realtime/v1/websocket?apikey=${encodeURIComponent(key)}&vsn=1.0.0`;
  let ws = null, ref = 0, open = false, closed = false, backoff = 1000, hb = null, tk = null, retry = null, lastToken = null;
  const chans = new Map();          // topic → channel
  const nextRef = () => String(++ref);
  const raw = m => { if (ws && open) { try { ws.send(JSON.stringify(m)); return true; } catch (e) { return false; } } return false; };

  async function connect() {
    if (closed || ws || !WS) return;
    lastToken = await token();
    if (!lastToken || closed || ws) return;           // signed out or offline: try again later
    try { ws = new WS(wsUrl); } catch (e) { ws = null; later(); return; }
    ws.onopen = () => {
      open = true; backoff = 1000;
      hb = every(() => raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: nextRef() }), HEARTBEAT);
      tk = every(refreshToken, TOKEN_EVERY);
      for (const c of chans.values()) c._join();
    };
    ws.onmessage = e => { let m = null; try { m = JSON.parse(e.data); } catch (err) { return; } route(m); };
    ws.onclose = () => drop();
    ws.onerror = () => { try { ws && ws.close(); } catch (e) { /* closing */ } };
  }
  function drop() {
    if (hb) stop(hb); if (tk) stop(tk); hb = tk = null;
    ws = null; open = false;
    for (const c of chans.values()) c._down();
    later();
  }
  function later() { if (closed || retry) return; retry = schedule(() => { retry = null; connect(); }, backoff); backoff = Math.min(backoff * 2, 30e3); }
  async function refreshToken() {
    const t = await token(); if (!t || t === lastToken) return;
    lastToken = t;
    for (const c of chans.values()) if (c.joined) raw({ topic: c.full, event: 'access_token', payload: { access_token: t }, ref: nextRef(), join_ref: c.joinRef });
  }
  function route(m) {
    if (!m || !m.topic) return;
    const c = chans.get(m.topic); if (!c) return;
    c._message(m);
  }

  function channel(topic, { presenceKey = '', onPresence = null, onBroadcast = null, onState = null } = {}) {
    const full = `realtime:${topic}`;
    if (chans.has(full)) return chans.get(full);
    let presence = {}, tracked = null;
    const c = {
      topic, full, joined: false, joinRef: null, state: 'joining',
      _join() {
        c.joinRef = nextRef(); c.state = 'joining'; if (onState) onState(c.state);
        raw({ topic: full, event: 'phx_join', ref: c.joinRef, join_ref: c.joinRef, payload: {
          config: { broadcast: { ack: false, self: false }, presence: { key: presenceKey, enabled: true }, postgres_changes: [], private: true },
          access_token: lastToken } });
      },
      _down() { c.joined = false; c.state = 'offline'; presence = {}; if (onPresence) onPresence({}); if (onState) onState(c.state); },
      _message(m) {
        if (m.event === 'phx_reply' && m.ref === c.joinRef) {
          const ok = m.payload && m.payload.status === 'ok';
          c.joined = ok; c.state = ok ? 'joined' : 'refused'; if (onState) onState(c.state, m.payload && m.payload.response);
          if (ok && tracked) c.track(tracked);
        } else if (m.event === 'presence_state') {
          presence = clean(m.payload); if (onPresence) onPresence({ ...presence });
        } else if (m.event === 'presence_diff') {
          const d = m.payload || {};
          for (const [k, v] of Object.entries(d.leaves || {})) { const left = (v.metas || []).map(x => x.phx_ref); if (presence[k]) { presence[k] = presence[k].filter(x => !left.includes(x.phx_ref)); if (!presence[k].length) delete presence[k]; } }
          for (const [k, v] of Object.entries(d.joins || {})) presence[k] = (presence[k] || []).concat(v.metas || []);
          if (onPresence) onPresence({ ...presence });
        } else if (m.event === 'broadcast') {
          const p = m.payload || {}; if (onBroadcast) onBroadcast(p.event, p.payload);
        } else if (m.event === 'phx_close' || m.event === 'phx_error' || m.event === 'system' && m.payload && m.payload.status === 'error') {
          if (m.event !== 'system') { c.joined = false; c.state = 'offline'; if (onState) onState(c.state); }
        }
      },
      track(meta = {}) { tracked = meta; if (c.joined) raw({ topic: full, event: 'presence', ref: nextRef(), join_ref: c.joinRef, payload: { type: 'presence', event: 'track', payload: meta } }); },
      untrack() { tracked = null; if (c.joined) raw({ topic: full, event: 'presence', ref: nextRef(), join_ref: c.joinRef, payload: { type: 'presence', event: 'untrack' } }); },
      send(event, payload) { return c.joined && raw({ topic: full, event: 'broadcast', ref: nextRef(), join_ref: c.joinRef, payload: { type: 'broadcast', event, payload } }); },
      leave() { if (c.joined) raw({ topic: full, event: 'phx_leave', payload: {}, ref: nextRef(), join_ref: c.joinRef }); chans.delete(full); c.joined = false; },
      get presence() { return { ...presence }; },
    };
    chans.set(full, c);
    if (open) c._join(); else connect();
    return c;
  }
  // presence_state: { key: { metas: [...] } } → { key: [meta, ...] }
  const clean = p => { const o = {}; for (const [k, v] of Object.entries(p || {})) if (v && v.metas && v.metas.length) o[k] = v.metas; return o; };

  return {
    channel,
    get connected() { return open; },
    get channels() { return [...chans.values()]; },
    close() { closed = true; if (retry) cancel(retry); for (const c of chans.values()) c.leave(); if (hb) stop(hb); if (tk) stop(tk); try { ws && ws.close(); } catch (e) { /* closing */ } ws = null; open = false; },
    reconnect() { if (!ws && !closed) { backoff = 1000; connect(); } },
  };
}
