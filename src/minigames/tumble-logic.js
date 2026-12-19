// Tumble Tower: a physics knock-down game (pure: no DOM, no Three.js). Rhys's idea, 16-18 December 2026; six grey-box
// books in tools/minigames/knock-down/ (claude/status-knock-down.md in the project). Builds of timber, rock, crates,
// powder kegs, hung loads and counterweighted arms stand on pads across a gorge; goblins hide in them. Hit a build low
// down and it falls; a goblin is out when the ball passes near it, something heavy hits it, or it falls. Clear a build
// (every goblin out) and the next one goes up.
//   Endless run: builds come small first and grow; the ball bank starts at 8; a clear gives balls back.
//   Race: you and a computer opponent clear the same three builds, each on your own copy; first to clear all three wins.
// The tumble itself is tumble/sim.js (cannon-es). The builds are tumble/builds.js (generated). Rhys's picks, 18 December
// 2026: the name, a solo run and a race in the first version, the book-3 ball bank, the camera gliding in for the fall.
// The numbers marked "Claude's" are proposals, to tune from play.
import { BUILDS as MINE_BUILDS } from './tumble/builds.js';
import { BUILDS as ICE_BUILDS } from './tumble/builds-ice.js';
import { BUILDS as YARD_BUILDS } from './tumble/builds-yard.js';

// ---------- the scenes (book 7, 18 December 2026; Rhys's picks: each scene its own materials, builds, creatures and bests) ----------
// A piece's m is its role in a build (timber: what the ball breaks; stone: what it doesn't; crate, keg, load, cart); a scene says
// what each role is made of and how it behaves (sim.js reads it). fr: friction; snap: the ball speed that breaks the breakable
// role; hits: ball hits a plain piece takes; keepMul: on the level's speed kept through it; crush: the landing speed that breaks it;
// soak: the ball buries itself in the solid role, which crumbles; crateKeep: the speed kept through a crate; keg: changes to the blast.
// The same numbers as the prototype's THEMES (tools/minigames/knock-down/mine.js); keep the two in step.
export const THEMES = {
  mine: { id: 'mine', fr: 0.6, mat: {} },
  ice: { id: 'ice', fr: 0.2, snap: 4, keepMul: 1.3, crush: 6, soak: true, crateKeep: 0.92, keg: { kick: 6, rb: 10 }, mat: { timber: { dens: 0.9 }, stone: { dens: 0.5 } } },
  yard: { id: 'yard', fr: 0.7, hits: 2, keepMul: 0.7, crush: 9, crateKeep: 0.95, mat: { timber: { dens: 1.8 }, stone: { dens: 2.4 } } },
};
// what each scene calls its creature and its pieces (the words players see)
export const SCENES = {
  mine: { id: 'mine', name: 'Cliffside mine', who: 'goblin', whos: 'goblins', Who: 'Goblin', rival: 'Grub', builds: MINE_BUILDS,
    blurb: 'The goblins have built towers across the gorge. Knock them down: hit a build low and the whole thing comes over.',
    words: { timber: 'timber', leg: 'leg', keg: 'the keg', kegs: 'powder kegs', crates: 'the crates', rope: 'the rope', block: 'the block' } },
  ice: { id: 'ice', name: 'Ice citadel', who: 'yeti', whos: 'yetis', Who: 'Yeti', rival: 'Frost', builds: ICE_BUILDS,
    blurb: 'Little yetis have built ice towers up the glacier. Ice shatters at a touch, but packed snow swallows your ball.',
    words: { timber: 'the ice', leg: 'pillar', keg: 'the frost bomb', kegs: 'frost bombs', crates: 'the lanterns', rope: 'the icicle\'s rope', block: 'the block' } },
  yard: { id: 'yard', name: 'Demolition yard', who: 'gremlin', whos: 'gremlins', Who: 'Gremlin', rival: 'Grit', builds: YARD_BUILDS,
    blurb: 'Gremlins have taken over the demolition site. Concrete takes two hits unless it is cracked (the red X); steel never breaks.',
    words: { timber: 'the concrete', leg: 'column', keg: 'the gas bottles', kegs: 'sets of gas bottles', crates: 'the glass', rope: 'the skip\'s rope', block: 'the block' } },
};
export const SCENE_IDS = Object.keys(SCENES);
let SC = SCENES.mine;
// the page picks its scene once, before a run (the start screen's Scene choice reloads the page)
export let BUILDS = MINE_BUILDS;
export function useScene(id) { SC = SCENES[id] || SCENES.mine; BUILDS = SC.builds; return SC; }
export const scene = () => SC;
// the run's challenges in the scene's words
export const challengesFor = sc => CHALLENGES.map(c => c.id === 'gob25' ? { ...c, text: `Knock out 25 ${sc.whos}` } : c.id === 'keg3' ? { ...c, text: `Set off 3 ${sc.words.kegs}` } : c);

export const YD = 0.9144;
export const TUNE_V = 2;                   // 2: pads straight ahead and 18 m deep, for a projector (18 December 2026). Bump whenever a tuning number below changes (play data)
export const HW = 36, HD = 9;              // every scene's pads are 72 x 18 m (26 deep until 18 December 2026, when they
                                           // moved nearly straight ahead to fit a projector's view; the builds are about 10 m deep)
export const BASE = 1.25;                  // the builds' drawings were at 80%; an Amateur's build is 1.25 times them

// ---------- the tumble's rules (book 5 and 6; the numbers sim.js reads) ----------
// dens: mass per m3 in the physics; brittle: breaks when the ball or anything heavy meets it; boom: blows up
export const MAT = {
  timber: { name: 'Timber', dens: 0.6 }, stone: { name: 'Rock', dens: 2.6 }, crate: { name: 'Crates', dens: 0.3, brittle: true },
  cart: { name: 'Ore cart', dens: 0.9 }, keg: { name: 'Powder keg', dens: 0.5, boom: true }, load: { name: 'Hanging load', dens: 2.4 },
  goblin: { name: 'Goblin', dens: 0.45 }, arm: { name: 'Arm', dens: 0.6 }, weight: { name: 'Counterweight', dens: 5 },
};
export const BALL = { r: 0.9, mass: 36 };  // how big and heavy the ball is to the build (at Amateur size)
export const GRAV = 2, CRUSH = 10;         // builds fall under twice real gravity; timber that lands or is struck at CRUSH m/s breaks
export const KEEP = 0.65, SNAP = 12;       // the ball breaks timber it strikes at SNAP m/s or more and flies on with KEEP of its speed
export const KEG = { rb: 8, rp: 13, rc: 15, kick: 15, fuse: 0.18 };   // break radius, shove radius, chain radius (drawing units), shove m/s, fuse s
export const ROPE = { near: 0.6, slack: 0.7, punch: 6, keep: 0.8, roll: 0.93 };
export const LAST = 0.5;                   // the last goblin runs once this share of the build is down
export const FLAT = 0.8;                   // when this share of the build is down, the goblins left run
export const TIER = [1, 1.6, 1.3, 1.1, 1]; // small builds are drawn bigger: fewer, chunkier pieces early in a run

// ---------- the levels ----------
// s the build's size, r the ball's size to the build, keep the speed the ball keeps through timber, flat the share down
// before the goblins run (balanced in book 3, Pro and Tour retuned in book 4). k: the computer's scatter for this level.
export const DIFFICULTIES = [
  { id: 'beginner', label: 'Beginner', k: 1.5, s: 1.4, r: 2, keep: 0.85, flat: 0.7, note: 'Big builds, a big ball that goes through more timber.' },
  { id: 'amateur', label: 'Amateur', k: 1.0, s: 1.0, r: 1, keep: KEEP, flat: FLAT, note: 'The builds as drawn.' },
  { id: 'pro', label: 'Pro', k: 0.65, s: 0.62, r: 0.9, keep: 0.65, flat: 0.8, note: 'Smaller builds: pick your way in.' },
  { id: 'tour', label: 'Tour', k: 0.42, s: 0.5, r: 0.9, keep: 0.6, flat: 0.8, note: 'Half size: hit the leg you mean to.' },
];
export const RIVALS = [{ id: 'rookie', label: 'Rookie', k: 1.4 }, { id: 'regular', label: 'Regular', k: 1.0 }, { id: 'sharp', label: 'Sharp', k: 0.72 }];
export const RIVAL_NAME = 'Grub';          // the computer in the race (Claude's)
export const CPU_FIRST = [9, 13], CPU_GAP = [12, 18];   // seconds before its first swing, and after each of its builds settles (Claude's)
export const between = ([a, b], rnd = Math.random) => a + (b - a) * rnd();

// ---------- the run and the race ----------
export const BANK = { start: 8, clear: 2, one: 1, ramp: 5 };   // book 3's rule: start 8; a clear +2, a one-ball clear +3; from the 6th build a clear +1
export const refund = (cleared, oneBall) => Math.max(1, BANK.clear - Math.floor(cleared / BANK.ramp)) + (oneBall ? BANK.one : 0);
export const RACE_TO = 3;
export const POINTS = { goblin: 100, clear: 250, one: 250, race: 1000 };
export const CHALLENGES = [
  { id: 'one', text: 'Clear a build with one ball', key: 'one', goal: 1 },
  { id: 'keg3', text: 'Set off 3 powder kegs', key: 'keg', goal: 3 },
  { id: 'rope', text: 'Cut a rope', key: 'rope', goal: 1 },
  { id: 'arm', text: 'Set off an arm or a boulder', key: 'arm', goal: 1 },
  { id: 'five', text: 'Clear 5 builds', key: 'cleared', goal: 5 },
  { id: 'gob25', text: 'Knock out 25 goblins', key: 'goblins', goal: 25 },
];
const byTier = t => BUILDS.filter(b => !b.set && b.tier === t);
const setsOf = () => BUILDS.filter(b => b.set);
// a run's builds: 1-3 small, 4-6 the second size, 7-9 the third, then the biggest, a set piece every fifth from the 10th
export const tierAt = n => (n >= 9 && (n + 1) % 5 === 0 ? 5 : Math.min(4, 1 + Math.floor(n / 3)));
export function createDeck(rnd = Math.random) {
  const bags = {}, last = { id: null };
  const draw = t => { const pool = t === 5 ? setsOf() : byTier(t); if (!bags[t] || !bags[t].length) { bags[t] = pool.slice(); for (let i = bags[t].length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [bags[t][i], bags[t][j]] = [bags[t][j], bags[t][i]]; } if (bags[t].length > 1 && bags[t][bags[t].length - 1].id === last.id) bags[t].unshift(bags[t].pop()); } const b = bags[t].pop(); last.id = b.id; return b; };
  return { next: n => draw(tierAt(n)) };
}
export const raceBuilds = (rnd = Math.random) => { const d = createDeck(rnd), a = d.next(3), b = d.next(4), c = d.next(6); return [a, b, c]; };   // second, second, third size
// which pad a build goes up on: small builds on the nearest, the rest on any but the last one used (Claude's)
export function padFor(tier, lastPad, rnd = Math.random) {
  const ok = tier === 1 ? [0] : tier === 2 ? [0, 1, 2] : tier === 3 ? [1, 2, 3] : [0, 1, 2, 3], c = ok.filter(i => i !== lastPad);
  const pool = c.length ? c : ok; return pool[rnd() * pool.length | 0];
}

// ---------- a build at a level's size ----------
export const rotv = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const scl = (p, f) => { p.pos = p.pos.map(v => v * f); p.size = p.size.map(v => v * f); if (p.rope) p.rope *= f; if (p.pl) p.pl = p.pl.map(v => v * f);
  if (p.parts) p.parts = p.parts.map(q => ({ ...q, off: q.off.map(v => v * f), size: q.size.map(v => v * f) }));
  if (p.tie) p.tie = { u: p.tie.u * f, h0: p.tie.h0 * f, h1: p.tie.h1 * f }; if (p.basket) p.basket = { off: p.basket.off.map(v => v * f), r: p.basket.r * f }; return p; };
// grows from the middle of its pad's floor, no wider than the pad lets it
export function sized(B, L) {
  const k = Math.min(L.s * TIER[B.set ? 4 : B.tier || 4], (HW - 2.5) / B.half);
  return { ...B, theme: B.theme || SC.id, k, lv: L, ground: B.ground.map(q => ({ ...q, pos: q.pos.map(v => v * k), size: q.size.map(v => v * k) })), pieces: B.pieces.map(p => scl(JSON.parse(JSON.stringify(p)), k)) };
}
// where to aim to hit piece i's way in: a leg or keg at its middle, a hung load on its rope, an arm on its rope or basket
export function aimAt(S, i, basket = false) {
  const p = S.pieces[i];
  if (p.arm) { if (basket || !p.tie) { const v = rotv(p.basket.off, p.rot || 0); return [p.pos[0] + v[0], p.pos[1] + v[1], 0]; } return [p.tie.u, (p.tie.h0 + p.tie.h1) / 2, 0]; }
  return p.hang !== undefined ? [p.pos[0], p.pos[1] + p.size[1] / 2 + p.rope / 2, 0] : [p.pos[0], p.pos[1], 0];
}
const ARMNAME = { fling: 'the catapult', tip: 'the see-saw', swing: 'the log' };
export function wayName(p) {
  const W = SC.words;
  if (!p) return 'the build';
  if (p.arm) return ARMNAME[p.arm] || 'the arm';
  if ((p.tag || '').startsWith('prop')) return 'the prop';
  if (p.m === 'keg') return W.keg;
  if (p.hang !== undefined) return p.platform ? 'the camp\'s rope' : W.rope;
  if (p.tag === 'chock') return W.block;
  if (p.tag === 'corbel') return 'a corbel';
  if (p.tag === 'block' || p.tag === 'log') return 'the bottom row';
  if (p.m === 'goblin') return 'a ' + SC.who;
  if (p.m === 'crate') return W.crates;
  if (p.side) return p.storey ? 'a ' + W.leg : 'a bottom ' + W.leg;
  return W.timber;
}

// pad frame <-> world (the scene's pads: { x, y, d })
export const toWorld = (p, [u, h, w]) => [p.x + u, p.y + h, -(p.d + w)];
export const toPad = (p, [x, y, z]) => [x - p.x, y - p.y, -z - p.d];
// where and how fast a flight (physics pts) comes into the pad's box, or null (short into the hill, or wide)
export function arrive(P, pad, S) {
  const R = { u: HW + 3, w: HD + 3, h: S.tall * S.k + 6 };
  for (let j = 1; j < P.length; j++) { const a = P[j - 1], b = P[j], q = toPad(pad, b.p);
    if (Math.abs(q[0]) <= R.u && Math.abs(q[2]) <= R.w && q[1] <= R.h && q[1] > -10) { const dt = (b.t - a.t) || 1e-3, p0 = toPad(pad, a.p); return { j, pos: p0, vel: [(q[0] - p0[0]) / dt, (q[1] - p0[1]) / dt, (q[2] - p0[2]) / dt] }; }
    if (-b.p[2] > pad.d + 40) return null; }
  return null;
}
// what to aim at next (the prototype's simulated player, odds.mjs): the build's best way in while most of it stands,
// then the way in with most goblins near it, then the bottom leg of the tower with most standing, then a goblin.
// sim: tumble/sim.js's object. Returns the piece index.
export function target(sim, S) {
  const sk = sim.skip || new Set();      // ways in already tried with nothing to show (the page adds them: a snow block in front, say)
  const I = sim.items, gob = sim.left(), kb = BASE * S.k;
  const live = it => it.alive && (it.p.hang !== undefined || it.p.arm ? it.hung : !sim.isDown(it)), near = (it, r) => gob.filter(g => Math.abs(g.b.position.x - it.b.position.x) < r).length;
  const st = sim.standing(); if (I[S.weak] && !sk.has(S.weak) && live(I[S.weak]) && st.length >= 0.5 * S.count) return S.weak;
  const cand = I.filter(it => live(it) && !sk.has(it.p.i) && (it.p.m === 'keg' || it.p.hang !== undefined || it.p.way || it.p.arm)).map(it => ({ it, n: near(it, (it.p.m === 'keg' || it.p.tag === 'chock' ? 12 : 7) * kb) + (it.p.m === 'keg' ? 0.5 : 0) - (it.p.storey ? 0.2 : 0) })).sort((a, b) => b.n - a.n);
  if (cand.length && cand[0].n >= 2) return cand[0].it.p.i;
  const legs = st.filter(it => it.p.side && it.p.m === 'timber' && !sk.has(it.p.i));
  if (legs.length && st.length >= 0.35 * S.count) { const count = {}; for (const it of st) if (it.p.tower !== undefined) count[it.p.tower] = (count[it.p.tower] || 0) + 1;
    const tw = +Object.keys(count).filter(t => legs.some(l => l.p.tower === +t)).sort((a, b) => count[b] - count[a])[0], mine = legs.filter(l => l.p.tower === tw), low = Math.min(...mine.map(l => l.p.storey)); return mine.filter(l => l.p.storey === low)[0].p.i; }
  if (!gob.length) return S.weak;
  const g = (gob.some(q => !sk.has(q.p.i)) ? gob.filter(q => !sk.has(q.p.i)) : gob).slice().sort((a, b) => near(b, 5 * kb) - near(a, 5 * kb))[0];
  if (cand.length && cand[0].n >= 1 && Math.abs(cand[0].it.b.position.x - g.b.position.x) < 5 * kb && cand[0].it.p.m !== 'timber') return cand[0].it.p.i;
  return g.p.i;
}
// where piece i is now, to aim at (a hung load or arm still by its rope; else where the body is)
export function aimNow(sim, S, i) {
  const it = sim.items[i]; if (!it) return aimAt(S, S.weak);
  if (it.p.arm) return it.hung ? aimAt(S, i) : it.b.position.toArray();
  if (it.hung) return [it.b.position.x, it.b.position.y + it.p.size[1] / 2 + it.p.rope / 2, 0];
  return it.b.position.toArray();
}
