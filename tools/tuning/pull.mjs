// Pulls the play data from the server for a review (the Supabase project, src/telemetry/supabase.js) into a file the
// report tool reads.
//   VIBEGOLF_REVIEW_KEY=<key> node tools/tuning/pull.mjs [--after=2026-12-01] [--out=tools/tuning/out/server.json]
// The review key is the owner's (a key whose sha-256 is in the review_keys table: supabase/migrations/
// 20261211000100_review_pull.sql says how to add one); it only reads play records and never goes in the repo.
// The machine running this needs to reach <project>.supabase.co (in a Claude session, allow the host in the
// network settings). Without that, owner access through the Supabase connector or the dashboard reads the same table.
// Then: node tools/tuning/report.mjs tools/tuning/out/server.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUPABASE } from '../../src/telemetry/supabase.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const opt = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const key = process.env.VIBEGOLF_REVIEW_KEY;
if (!key) { console.error('Set VIBEGOLF_REVIEW_KEY to the review key.'); process.exit(1); }

const headers = { 'Content-Type': 'application/json', apikey: SUPABASE.key };
let after = opt.after ? new Date(opt.after).toISOString() : '-infinity';
const records = [];
for (;;) {
  const res = await fetch(`${SUPABASE.url}/rest/v1/rpc/pull_play_records`, { method: 'POST', headers, body: JSON.stringify({ review_key: key, after, max_rows: 2000 }) });
  if (!res.ok) { console.error(`The server said ${res.status}: ${await res.text()}`); process.exit(1); }
  const rows = await res.json();
  for (const r of rows) records.push({ ...r.record, _device: r.device });
  if (rows.length < 2000) break;
  after = rows[rows.length - 1].updated_at;
}
const out = path.resolve(ROOT, opt.out || 'tools/tuning/out/server.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ app: 'VibeGolf', kind: 'play-data', v: 1, source: SUPABASE.url, exported: new Date().toISOString(), records }, null, 1));
console.log(`${records.length} records from ${new Set(records.map(r => r._device)).size} device(s) → ${path.relative(ROOT, out)}`);
