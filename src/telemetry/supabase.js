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

// the request for one batch: POST /rest/v1/rpc/add_play_records { device, records }
export function request(cfg, device, records, { keepalive = false } = {}) {
  const headers = { 'Content-Type': 'application/json', apikey: cfg.key };
  if (!/^sb_publishable_/.test(cfg.key)) headers.Authorization = `Bearer ${cfg.key}`;   // the older anon key is a JWT
  return { url: `${cfg.url.replace(/\/+$/, '')}/rest/v1/rpc/add_play_records`, init: { method: 'POST', headers, body: JSON.stringify({ device, records }), keepalive } };
}

// a sink transport: deliver(records) → true once the server has them all
export function supabaseTransport({ cfg = SUPABASE, device, fetchFn = typeof fetch === 'function' ? fetch : null } = {}) {
  if (!cfg || !cfg.url || !cfg.key || !fetchFn) return null;
  return {
    batch: BATCH,
    async deliver(records, opts = {}) {
      for (let i = 0; i < records.length; i += BATCH) {
        const { url, init } = request(cfg, typeof device === 'function' ? device() : device, records.slice(i, i + BATCH), opts);
        let res = null; try { res = await fetchFn(url, init); } catch (e) { return false; }   // offline, or the project paused
        if (!res || !res.ok) return false;
      }
      return true;
    },
  };
}
