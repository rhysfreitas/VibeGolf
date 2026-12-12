// The Supabase sink (claude/brief-play-data.md): the play-data server's transport for src/telemetry/sink.js. It sends
// a batch of records to the project's add_play_records() function (supabase/migrations/), which keeps them by device
// and record id, so a record sent again after it changed replaces itself. The project's URL and publishable key are
// public by design (they identify the project; the table itself is locked, and the function is the only way in),
// so they live in the repo, in SUPABASE below. The server's secret key never goes in the game.
//
// Pure apart from fetch (passed in for tests). No server set (an empty url) means no Supabase sink.

export const SUPABASE = {
  url: 'https://xazdfdstpxpwpugarfdr.supabase.co',   // the VibeGolf project (us-west-1, Rhys's organization), made 11 December 2026
  key: 'sb_publishable_LCGYBC2NUeW8nzeQm1V9BQ_-a33IAff',   // its publishable key
};
export const BATCH = 100;

// the request for one batch: POST /rest/v1/rpc/add_play_records { device, records }, as the signed-in account
// (stage 2 of the profiles plan: the function refuses a request without one)
export function request(cfg, device, records, { keepalive = false, token = null } = {}) {
  const headers = { 'Content-Type': 'application/json', apikey: cfg.key };
  if (token) headers.Authorization = `Bearer ${token}`;
  else if (!/^sb_publishable_/.test(cfg.key)) headers.Authorization = `Bearer ${cfg.key}`;   // the older anon key is a JWT
  return { url: `${cfg.url.replace(/\/+$/, '')}/rest/v1/rpc/add_play_records`, init: { method: 'POST', headers, body: JSON.stringify({ device, records }), keepalive } };
}

// a sink transport: deliver(records) → true once the server has them all, or { ok, keep: [ids] } when some are
// another account's (stage 2): they stay queued for the next sign-in to that account.
//   auth()     → the signed-in account's { id, token } or null (signed out, offline, a new code needed: try later)
//   prepare()  → before a batch, so the server knows the account's players first (src/sync.js pushes them)
export function supabaseTransport({ cfg = SUPABASE, device, fetchFn = typeof fetch === 'function' ? fetch : null, auth = null, prepare = null } = {}) {
  if (!cfg || !cfg.url || !cfg.key || !fetchFn) return null;
  return {
    batch: BATCH,
    async deliver(records, opts = {}) {
      let who = null;
      if (auth) { try { who = await auth(); } catch (e) { who = null; } if (!who || !who.token) return false; }
      const mine = who ? records.filter(r => !r.account || r.account === who.id) : records;
      const keep = who ? records.filter(r => r.account && r.account !== who.id).map(r => r.id) : [];
      if (mine.length && prepare) { try { if ((await prepare()) === false) return false; } catch (e) { return false; } }
      for (let i = 0; i < mine.length; i += BATCH) {
        const { url, init } = request(cfg, typeof device === 'function' ? device() : device, mine.slice(i, i + BATCH), { ...opts, token: who && who.token });
        let res = null; try { res = await fetchFn(url, init); } catch (e) { return false; }   // offline, or the project paused
        if (!res || !res.ok) return false;
      }
      return keep.length ? { ok: true, keep } : true;
    },
  };
}
