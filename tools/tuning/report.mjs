// The numbers for a tuning review (claude/brief-play-data.md): reads play data (the server's, pulled with pull.mjs;
// or My game › Sessions › Export all files) and writes what a review page needs.
//
//   node tools/tuning/report.mjs <file.json ...> [--out=tools/tuning/out] [--sim] [--builds[=200]]
//
// Per mini game, level and tuning version: results on fair swings against the design targets (src/minigames/targets.js),
// miss reasons, miss plots (yards long and right of the ask), each game's own breakdown (Shape It per gate, Golf
// Bowling's landing and pocket, Wedge Ladder's carry error...), feel ratings; for all players, each player (by
// profile id, never a name) and guests as their own group. "Not enough data yet" under MIN_FAIR fair swings.
// Per course, tuning version and hole: score against par, where shots came to rest (the landing map, in the hole's
// own plan metres), hazards found per fair shot, club suggested against used.
//
// --sim keeps simulated records (live: false; recorded with ?recsim=1) for checking the tool itself; reviews leave them
// out. --builds maps each record's build fingerprint back to a commit by hashing the same files at each of the last N
// commits (git show), so results can be split by the code that ran.
//
// Writes <out>/report.json (everything) and <out>/report.md (a readable summary). A review chat runs it when Rhys asks
// and publishes the page in the approved layout; no tuning number changes without his pick.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { TARGETS, GAME_NAMES, MIN_FAIR } from '../../src/minigames/targets.js';
import { buildOf } from '../../src/telemetry/stamp.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const files = args.filter(a => !a.startsWith('--'));

// ---------- reading ----------
export function readRecords(texts, { sim = false } = {}) {
  const shots = [], rounds = [], seen = new Set();
  // a record is its device's: ids are only unique on one device (the server pull marks each with _device; an export's
  // records carry the device id as player until profiles exist)
  const dev = r => r._device || r.player || '';
  const add = (list, r) => { if (!r || typeof r.id !== 'string' || seen.has(`${dev(r)}|${r.id}`)) return; if (!sim && r.live === false) return; seen.add(`${dev(r)}|${r.id}`); list.push(r); };
  for (const t of texts) {
    const d = typeof t === 'string' ? JSON.parse(t) : t;
    if (d.kind === 'sessions') for (const s of d.sessions || []) { for (const r of s.shots || []) add(shots, r); for (const r of s.rounds || []) add(rounds, r); }
    else if (d.kind === 'play-data') for (const r of d.records || []) add(r.kind === 'round' || r.kind === 'hole' ? rounds : shots, r);
  }
  // a round written twice (left, then resumed and finished) keeps its last copy
  const byRid = new Map(); for (const r of rounds.sort((a, b) => a.t - b.t)) byRid.set(`${dev(r)}|${r.rid || r.id}`, r);
  return { shots, rounds: [...byRid.values()] };
}

const mean = a => { const b = a.filter(v => v !== null && v !== undefined && isFinite(v)); return b.length ? b.reduce((s, v) => s + v, 0) / b.length : null; };
const sd = a => { const b = a.filter(v => isFinite(v)); if (b.length < 2) return null; const m = mean(b); return Math.sqrt(mean(b.map(v => (v - m) ** 2))); };
const share = (a, f) => (a.length ? a.filter(f).length / a.length : null);
const count = (a, f) => { const m = {}; for (const x of a) { const k = f(x); if (k === null || k === undefined) continue; m[k] = (m[k] || 0) + 1; } return m; };
const r2 = v => (v === null || !isFinite(v) ? null : Math.round(v * 100) / 100);
const group = (a, f) => { const m = new Map(); for (const x of a) { const k = f(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
const who = r => (r.guest ? 'guests' : r.player || 'unknown');

// ---------- mini games ----------
// the game's own breakdown of a set of shots (fair ones)
function gameDetail(game, S) {
  const o = s => s.game.outcome, a = s => s.game.ask;
  if (game === 'shape-it') {
    const n = Math.max(0, ...S.map(s => (o(s).perGate || []).length));
    return { gates: [...Array(n)].map((_, i) => { const G = S.map(s => (o(s).perGate || [])[i]).filter(Boolean); return { through: r2(share(G, g => g.through)), perfect: r2(share(G, g => g.perfect)), reasons: count(G, g => g.reason), offMean: r2(mean(G.map(g => g.off))) }; }),
      matchedShape: r2(share(S.filter(s => o(s).matched !== null), s => o(s).matched)), carryVsAsk: r2(mean(S.map(s => o(s).carry - a(s).yd))) };
  }
  if (game === 'golf-bowling') {
    const first = S.filter(s => (a(s).pinsUp || []).length === 10);
    return { firstBallHitsRack: r2(share(first, s => o(s).down > 0)), strikes: r2(share(first, s => o(s).strike)), pocket: count(first, s => o(s).pocket), flewIn: r2(share(first, s => o(s).flewIn)),
      landingLongMean: r2(mean(first.map(s => o(s).landing && o(s).landing.long))), shortBallPins: r2(mean(first.filter(s => o(s).landing && o(s).landing.long < -3).map(s => o(s).down))),
      entryMph: r2(mean(first.map(s => o(s).entry && o(s).entry.mph))) };
  }
  if (game === 'wedge-ladder') return { carryErrorMean: r2(mean(S.map(s => o(s).long))), carryErrorSd: r2(sd(S.map(s => o(s).long))), byRung: Object.fromEntries([...group(S, s => a(s).yd)].map(([k, v]) => [k, { n: v.length, hit: r2(share(v, s => o(s).hit)), longMean: r2(mean(v.map(s => o(s).long))) }])) };
  if (game === 'horse') return { byRing: Object.fromEntries([...group(S, s => a(s).yd)].map(([k, v]) => [k, { n: v.length, made: r2(share(v, s => o(s).hit)), inRing: r2(share(v, s => o(s).inRing)) }])), shapeOk: r2(share(S.filter(s => a(s).shape !== 'any'), s => o(s).shapeOk)), heightOk: r2(share(S.filter(s => a(s).height !== 'any'), s => o(s).heightOk)) };
  if (game === 'carnival-booth') return { byTarget: Object.fromEntries([...group(S, s => a(s).target)].map(([k, v]) => [k, { n: v.length, onTarget: r2(share(v, s => o(s).onTarget)), any: r2(share(v, s => o(s).hit)) }])) };
  if (game === 'shooting-gallery') return { bySet: Object.fromEntries([...group(S, s => a(s).set)].map(([k, v]) => [k, { n: v.length, onTarget: r2(share(v, s => o(s).onTarget)), any: r2(share(v, s => o(s).hit)), dot: r2(share(v, s => o(s).bull)), rock: r2(share(v, s => o(s).reason === 'rock')) }])), reasons: count(S, s => o(s).reason) };
  if (game === 'island-hopper') return { byBand: Object.fromEntries([...group(S, s => a(s).band)].map(([k, v]) => [k, { n: v.length, onTarget: r2(share(v, s => o(s).onTarget)), pad: r2(share(v, s => o(s).pad)), rolledOff: r2(share(v, s => o(s).result === 'rolled-off')) }])) };
  return { killsMean: r2(mean(S.map(s => o(s).kills))), missYdMean: r2(mean(S.filter(s => !o(s).hit).map(s => o(s).missYd))), threatYdMean: r2(mean(S.map(s => a(s).threatYd))), secondsBetween: r2(mean(S.map(s => a(s).sinceLast))) };
}
function measure(game, level, S, R) {
  const t = TARGETS[game], target = t && t.levels[level] !== undefined ? { metric: t.metric, label: t.label, value: t.levels[level] } : null;
  const fin = R.filter(r => r.finished);
  let result = null;
  if (t && t.metric === 'share-hit') result = share(S, s => s.game.outcome.hit);
  else if (t && t.metric === 'round-score') result = mean(fin.flatMap(r => r.seats.filter(q => !q.cpu && q.difficulty === level).map(q => q.score)));
  else if (t && t.metric === 'round-top') { const tops = new Set(S.filter(s => s.game.outcome.hit && s.game.ask.rung === s.game.ask.rungs).map(s => s.game.round)); result = fin.length ? fin.filter(r => tops.has(r.rid)).length / fin.length : null; }
  return { target, result: r2(result) };
}
export function gamesReport({ shots, rounds }) {
  const G = shots.filter(s => s.mode === 'game' && s.game && s.game.game), out = {};
  // a variant of a game (a race against the computer: the kit's `variant`) is reported apart from the plain game, with
  // no design target of its own
  for (const [key, S] of group(G, s => `${s.game.game}${s.game.ask && s.game.ask.variant ? ':' + s.game.ask.variant : ''}|${s.game.difficulty}|${s.tune ?? 1}`)) {
    const [gk, level, tune] = key.split('|'), [game, variant = null] = gk.split(':');
    const R = rounds.filter(r => r.kind === 'round' && r.mode === 'game' && r.game === game && (r.variant || null) === variant && (r.tune ?? 1) === +tune && r.seats && r.seats.some(q => q.difficulty === level));
    // fair swings; a game exempt from bag tracking (fair always null) counts every live swing
    const exempt = S.every(s => s.fair === null || s.fair === undefined);
    const F = exempt ? S : S.filter(s => s.fair === true);
    const block = (X, RR) => ({ shots: X.length, ...(variant ? { target: null, result: null } : measure(game, level, X, RR)), hit: r2(share(X, s => s.game.outcome.hit)), reasons: count(X.filter(s => !s.game.outcome.hit), s => s.game.outcome.reason),
      misses: X.filter(s => !s.game.outcome.hit && s.game.outcome.long !== undefined && s.game.outcome.long !== null).map(s => [s.game.outcome.long, s.game.outcome.right]), detail: gameDetail(game, X) });
    out[key] = {
      game, variant, name: (GAME_NAMES[game] || game) + (variant ? ` (${variant})` : ''), level, tune: +tune, shots: S.length, fair: F.length, fairJudged: !exempt, notEnough: F.length < MIN_FAIR,
      unjudged: S.filter(s => s.fair === null || s.fair === undefined).length, partial: S.filter(s => s.fairWhy === 'partial').length,
      all: block(F, R), players: Object.fromEntries([...group(F, who)].map(([p, X]) => [p, block(X, R.filter(r => who(r) === p))])),
      rounds: R.length, finished: R.filter(r => r.finished).length, quit: R.filter(r => !r.finished).map(r => r.quit),
      feel: count(R, r => r.feel), duration: r2(mean(R.map(r => r.duration))), gapMedian: r2(mean(R.map(r => r.gapMedian))),
      clubs: count(S, s => `${s.game.ask.clubSuggested || '–'}→${s.game.ask.clubUsed || '–'}`),
      builds: count(S, s => s.build), scale: count(S, s => (s.game.ask.scale ? s.game.ask.scale.source : 'stock')),
    };
  }
  return out;
}

// ---------- courses ----------
export function coursesReport({ shots, rounds }) {
  const C = shots.filter(s => s.mode === 'course' && s.course), out = {};
  for (const [key, S] of group(C, s => `${s.course.course}|${s.tune ?? 1}`)) {
    const [course, tune] = key.split('|');
    const H = rounds.filter(r => r.kind === 'hole' && r.course === course && (r.tune ?? 1) === +tune);
    const RR = rounds.filter(r => r.kind === 'round' && r.mode === 'course' && r.course === course && (r.tune ?? 1) === +tune);
    const holes = {};
    for (const [h, X] of group(S, s => s.course.hole)) {
      const F = X.filter(s => s.fair === true), HH = H.filter(r => r.hole === +h);
      holes[h] = { par: X[0].course.par, shots: X.length, fair: F.length, scores: HH.map(r => r.score), toPar: r2(mean(HH.map(r => r.toPar))), putts: r2(mean(HH.map(r => r.putts))), seconds: r2(mean(HH.map(r => r.seconds))),
        landing: X.filter(s => s.course.rest).map(s => ({ stroke: s.course.stroke, from: s.course.fromLie, rest: s.course.rest, surface: s.course.surface, fair: s.fair, tee: s.course.tee })),
        hazards: count(X.filter(s => s.course.hazard), s => s.course.hazard.name), hazardsPerFair: r2(F.length ? F.filter(s => s.course.hazard).length / F.length : null),
        clubAgree: r2(share(X.filter(s => s.course.clubSuggested && s.club), s => s.course.clubSuggested === s.club)), clubs: count(X, s => `${s.course.clubSuggested || '–'}→${s.club || '–'}`) };
    }
    out[key] = { course, tune: +tune, shots: S.length, fair: S.filter(s => s.fair === true).length, rounds: RR.length, finished: RR.filter(r => r.finished).length,
      quit: RR.filter(r => !r.finished).map(r => r.quit), skipped: RR.flatMap(r => r.skipped || []), totalToPar: r2(mean(RR.filter(r => r.finished).map(r => r.toPar))), holes, builds: count(S, s => s.build) };
  }
  return out;
}

// ---------- builds → commits ----------
const GAME_PAGES = { 'shape-it': ['shape-it.html', 'src/minigames/shape-it-logic.js'], 'golf-bowling': ['golf-bowling.html', 'src/minigames/bowling-logic.js'], 'wedge-ladder': ['wedge-ladder.html', 'src/minigames/wedge-logic.js'],
  horse: ['horse.html', 'src/minigames/horse-logic.js'], 'carnival-booth': ['carnival-booth.html', 'src/minigames/carnival-logic.js'], 'shooting-gallery': ['shooting-gallery.html', 'src/minigames/gallery-logic.js'], 'island-hopper': ['island-hopper.html', 'src/minigames/island-logic.js'],
  'zombie-siege': ['zombie-siege.html', 'src/minigames/zombie-logic.js'], zombies: ['zombies.html', 'src/zombies/zombies-logic.js'] };
const git = (...a) => { try { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 << 20, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } };
// the files a page hashes for its build fingerprint (src/recorder.js addBuildFiles), at a commit
export function pageFiles(show, kind, id) {
  const page = kind === 'game' ? GAME_PAGES[id][0] : 'course.html', html = show(page); if (!html) return null;
  const list = new Set([...html.matchAll(/<script type="module"[^>]*src="([^"]+)"/g)].map(m => m[1]));
  list.add('src/physics.js'); list.add('src/recorder.js');
  if (kind === 'game') { list.add('src/minigames/kit.js'); list.add(GAME_PAGES[id][1]); }
  else { const main = show('src/course/main.js') || '', m = main.match(/const COURSES = (\{[^}]+\})/), map = m ? Function(`return ${m[1]}`)() : {}; if (!map[id]) return null; list.add('src/course/main.js'); list.add('src/course/' + map[id].replace('./', '')); }
  return [...list];
}
function resolveBuilds(shots, depth) {
  const want = new Map(); // build → [kind, id]
  for (const s of shots) if (s.build && !want.has(s.build)) { if (s.mode === 'game' && s.game && GAME_PAGES[s.game.game]) want.set(s.build, ['game', s.game.game]); else if (s.mode === 'course' && s.course) want.set(s.build, ['course', s.course.course]); }
  const log = (git('log', `-n${depth}`, '--format=%H %cI') || '').trim().split('\n').filter(Boolean).map(l => l.split(' '));
  const out = {};
  for (const [b, [kind, id]] of want) {
    for (const [sha, when] of log) {
      const show = p => git('show', `${sha}:${p}`), list = pageFiles(show, kind, id); if (!list) continue;
      if (buildOf(list.map(p => ({ path: p, text: show(p) }))) === b) { out[b] = { commit: sha.slice(0, 7), date: when }; break; }
    }
    if (!out[b]) out[b] = null;
  }
  return out;
}

// ---------- the summary ----------
const pct = v => (v === null || v === undefined ? '–' : `${Math.round(v * 100)}%`);
export function summary(rep) {
  const L = [`# Play data review`, '', `${rep.meta.shots} shots, ${rep.meta.rounds} round and hole records, ${rep.meta.players.length} player id(s); ${rep.meta.from || '?'} to ${rep.meta.to || '?'}.`, ''];
  for (const g of Object.values(rep.games)) {
    L.push(`## ${g.name} · ${g.level} · tune ${g.tune}`, `${g.shots} shots, ${g.fair} ${g.fairJudged ? 'fair' : 'counted (not judged)'}${g.partial ? `, ${g.partial} partial swings not judged` : ''}; ${g.rounds} rounds (${g.finished} finished).${g.notEnough ? ' **Not enough data yet.**' : ''}`);
    const t = g.all.target; if (t) L.push(`${t.label}: ${t.metric === 'round-score' ? g.all.result ?? '–' : pct(g.all.result)} against ${t.metric === 'round-score' ? Math.round(t.value) : pct(t.value)}.`);
    L.push(`Hit rate ${pct(g.all.hit)}. Miss reasons: ${Object.entries(g.all.reasons).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}. Feel: ${Object.entries(g.feel).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}.`, '');
  }
  for (const c of Object.values(rep.courses)) {
    L.push(`## Course ${c.course} · tune ${c.tune}`, `${c.shots} shots (${c.fair} fair), ${c.rounds} rounds (${c.finished} finished)${c.totalToPar !== null ? `, ${c.totalToPar > 0 ? '+' : ''}${c.totalToPar} to par` : ''}.`);
    for (const [h, x] of Object.entries(c.holes)) L.push(`- Hole ${h} (par ${x.par}): ${x.toPar !== null ? `${x.toPar > 0 ? '+' : ''}${x.toPar} avg` : 'no scores'}, hazards ${Object.entries(x.hazards).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}${x.hazardsPerFair !== null ? ` (${pct(x.hazardsPerFair)} of fair shots)` : ''}, club advice taken ${pct(x.clubAgree)}`);
    L.push('');
  }
  return L.join('\n');
}

export function report(texts, { sim = false } = {}) {
  const data = readRecords(texts, { sim }), all = [...data.shots, ...data.rounds], ts = all.map(r => r.t).filter(isFinite);
  return { meta: { shots: data.shots.length, rounds: data.rounds.length, players: [...new Set(all.map(who))], from: ts.length ? new Date(Math.min(...ts)).toISOString().slice(0, 10) : null, to: ts.length ? new Date(Math.max(...ts)).toISOString().slice(0, 10) : null, sim },
    games: gamesReport(data), courses: coursesReport(data), data };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (!files.length) { console.error('usage: node tools/tuning/report.mjs <export.json ...> [--out=dir] [--sim] [--builds[=200]]'); process.exit(1); }
  const rep = report(files.map(f => fs.readFileSync(f, 'utf8')), { sim: !!opt.sim });
  if (opt.builds) rep.builds = resolveBuilds(rep.data.shots, opt.builds === true ? 200 : +opt.builds);
  const out = path.resolve(ROOT, opt.out || 'tools/tuning/out'); fs.mkdirSync(out, { recursive: true });
  const { data, ...rest } = rep;
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(rest, null, 1));
  fs.writeFileSync(path.join(out, 'report.md'), summary(rep));
  console.log(summary(rep));
  console.log(`\nwrote ${path.relative(ROOT, out)}/report.json and report.md`);
}
