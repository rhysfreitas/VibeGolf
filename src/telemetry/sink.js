// The one upload interface for play data (the play-data brief): the recorder hands every finished record to
// sink.send(records); the sink keeps a queue of record ids that survives reloads and retries when online. Pure core
// (createSink takes its storage, transport and clock); the page's instance is made in src/recorder.js.
//
// Transports, picked by name (localStorage 'vibegolf.telemetry.sink', or registerTransport for a new one):
//   none   the default until a server exists: nothing is queued or sent
//   file   the existing export: records queue up and leave in a file (sink.exportFile(), My game › Sessions);
//          nothing goes anywhere by itself
//   supabase  the play-data server (src/telemetry/supabase.js), registered by the page when the project is set:
//          registerTransport(name, { deliver(records, { keepalive }) → Promise<true | false>, batch }). deliver gets
//          whole records (by id, so a record sent again after it changed is an upsert) and resolves true when the
//          server has them. The page's sink waits `delay` ms after a record arrives before sending, so a shot's outcome
//          usually joins it first, and sends what's waiting when the page is hidden (keepalive).
//
// Every sink respects the Share play data switch (shareOn() in player.js) and never sends simulated or test-mode
// records (live: false).

export const QUEUE_KEY = 'vibegolf.telemetry.queue.v1';
export const SINK_KEY = 'vibegolf.telemetry.sink';
export const BATCH = 200;
export const MAX_QUEUE = 20000;                 // ids; past this the oldest go (a sink that has been failing for months)
const RETRY = [2e3, 5e3, 15e3, 60e3, 300e3];    // after a failed delivery

export const TRANSPORTS = {
  none: { kind: 'none', queues: false },
  file: { kind: 'file', queues: true, deliver: null },   // only leaves by exportFile()
};
export function registerTransport(name, t) { TRANSPORTS[name] = { kind: name, queues: true, ...t }; }

export function createSink({ storage = null, transport = 'none', share = () => true, getRecord = () => null, online = () => true,
  now = () => Date.now(), schedule = (f, ms) => setTimeout(f, ms), cancel = t => clearTimeout(t), onSent = null, delay = 0 } = {}) {
  let T = typeof transport === 'string' ? TRANSPORTS[transport] || TRANSPORTS.none : transport;
  let queue = [];
  try { const q = storage && JSON.parse(storage.getItem(QUEUE_KEY) || 'null'); if (Array.isArray(q)) queue = q.filter(x => typeof x === 'string'); } catch (e) { queue = []; }
  let busy = false, fails = 0, timer = null, soon = null;
  const save = () => { try { if (storage) storage.setItem(QUEUE_KEY, JSON.stringify(queue)); } catch (e) { /* full or blocked */ } };

  function send(records) {
    if (!T.queues || !share()) return 0;
    let n = 0;
    const have = new Set(queue);
    for (const r of [].concat(records || [])) {
      if (!r || typeof r.id !== 'string' || r.live === false) continue;
      if (!have.has(r.id)) { queue.push(r.id); have.add(r.id); }
      n++;
    }
    if (queue.length > MAX_QUEUE) queue.splice(0, queue.length - MAX_QUEUE);
    if (n) { save(); if (delay) { if (!soon) soon = schedule(() => { soon = null; flush(); }, delay); } else flush(); }
    return n;
  }
  // the records waiting, as they are now (a record gone from the store is dropped from the queue)
  function pendingRecords(ids = queue) { return ids.map(id => getRecord(id)).filter(Boolean); }
  // keepalive: the page is going away; send one small batch that outlives it
  async function flush({ keepalive = false } = {}) {
    if (busy || !queue.length || !T.deliver || !online() || !share()) return false;
    busy = true;
    if (soon) { cancel(soon); soon = null; }
    const ids = queue.slice(0, keepalive ? 40 : (T.batch || BATCH) * 4), recs = pendingRecords(ids);
    let ok = false, keep = [];
    try {
      const r = recs.length ? await T.deliver(recs, { keepalive }) : true;
      if (r && typeof r === 'object') { ok = !!r.ok; keep = Array.isArray(r.keep) ? r.keep : []; } else ok = !!r;
    } catch (e) { ok = false; }
    busy = false;
    if (ok) {
      // delivered, except `keep`: another account's records (stage 2), moved to the back to wait for it
      const kept = new Set(keep), sent = new Set(ids.filter(id => !kept.has(id)));
      queue = queue.filter(id => !sent.has(id) && !kept.has(id)).concat(ids.filter(id => kept.has(id))); save(); fails = 0;
      const out = recs.filter(r => !kept.has(r.id));
      if (onSent && out.length) onSent(out);
      if (queue.length > kept.size && sent.size && !keepalive) schedule(flush, 0);
    } else if (!keepalive) {
      cancel(timer); timer = schedule(flush, RETRY[Math.min(fails++, RETRY.length - 1)]);
    }
    return ok;
  }
  return {
    send, flush,
    get kind() { return T.kind; },
    get pending() { return queue.length; },
    pendingIds: () => queue.slice(),
    use(name) { T = TRANSPORTS[name] || TRANSPORTS.none; if (!T.queues) { queue = []; save(); } else flush(); },
    // the file sink: everything waiting as one file, then the queue is empty
    exportFile() {
      const records = pendingRecords();
      const json = JSON.stringify({ app: 'VibeGolf', kind: 'play-data', v: 1, exported: new Date(now()).toISOString(), records }, null, 1);
      queue = []; save(); if (onSent && records.length) onSent(records);
      return { json, n: records.length };
    },
  };
}
