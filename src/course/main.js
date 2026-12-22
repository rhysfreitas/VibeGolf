// Course play mode: The Aerie, Red Mesa (course.html?c=redmesa) and any course in the same format.
import { simulate } from '../physics.js';
import { lieAdjust, lieShot as lieShotOf, slopeFromGradient } from '../lie.js';
import { launchMonitor, mountLaunchMonitorUI } from '../launch-monitor.js';
import { hash2, fbm, rng, sstep, islandF, edgeRadius, islandH, prepIsland, createTerrain } from './terrain.js';
import { featureOutline } from './features.js';
import { createTreeField } from './trees.js';
import { habit as juniperHabit, bodyOf as juniperBody } from './juniper.js';
import { planStones } from './mesa-stones.js';
import { cloudDrop } from './relief.js';
import { TIMES, WINDS, WEATHER, TEMPS, WIND_FROM, rollWind, holeWind, windVector, windInShot, skyAngles, suggestTee, teeYards } from './conditions.js';
import { recentDrives, recordDrive } from '../drives.js';
import { recorder, addBuildFiles } from '../recorder.js';
import { createPlayLog, hazardOf } from './play-log.js';
import { courseTune } from '../telemetry/tunes.js';
import { createLiveQueue } from '../live-queue.js';
import { keepAwake } from '../wake.js';
import { attachAdaptiveRes } from '../adaptive-res.js';
import { packRound, readRound, describeRound, nextOpen, doneScores } from './round-save.js';
import { rollPicks, checkPicks, applyPicks, picksLabel } from './versions.js';
import { createMinimap } from './minimap.js';
import { createSimTool } from '../sim-tool.js';
import { cumulusBanks, skyPines, clumpGeo, clumpMat } from '../world/sky-art.js';
import { TRAJ_MUL } from '../minigames/aim.js';
import { attachAimDrag } from '../aim-line.js';
import { STANCE, stanceView, screenView, applyLens, screenCross, tracerFrom } from '../stance.js';
import { flyoverFor } from './flyover.js';
import { FLYOVERS } from './flyovers.js';
import * as PIC from '../shot-pictures.js';
import { lefty, testMode, picsDetail, screenFit } from '../prefs.js';
const SCREEN = screenFit(); // a projector screen measured on the home Settings (src/stance.js applyLens), or null
import { clubTrust } from '../coach/trust.js';
import { CLUB_DELIVERY } from '../range/shot-detail.js';
import { CLUBS } from '../world/clubs.js';
import { profiles } from '../profiles.js';
import { carryOf, bagOf, teeFor } from '../players.js';
import { whosPlaying, needWhosPlaying, playerChip, avatar } from '../players-ui.js';
import { account } from '../account.js';
import { toolRun } from '../gate-rules.js';
import { courseSettings, thinPath, distTo } from '../online/room.js';
import { createCourseRoom, COURSE_ROOM_CSS } from './online.js';

THREE.ColorManagement.legacyMode = false;

const COURSES = { fallenking: './fallenking.js', canyon: './canyon.js', emeraldbay: './emeraldbay.js', cloudrest: './cloudrest.js', aerie: './aerie.js', redmesa: './red-mesa.js', aerie2: './aerie.js', hollowmere: './hollowmere.js', reclaim: './reclaim.js', rimeholm: './rimeholm.js', emberfell: './emberfell.js', lostvalley: './lostvalley.js', halcyon: './halcyon.js', buriedkingdom: './buriedkingdom.js', wreckersreach: './wreckersreach.js', eldergrove: './eldergrove.js' };
const CID = COURSES[new URLSearchParams(location.search).get('c')] ? new URLSearchParams(location.search).get('c') : 'aerie';
const { COURSE, HOLES, LANDMARKS } = await import(COURSES[CID]);
addBuildFiles([import.meta.url, new URL(COURSES[CID], import.meta.url)]); // play data: the code behind each record
const CAVE = COURSE.theme === 'cave'; // underground: built like Red Mesa (floor, playfield, rocks), under a roof
// a ruined city (The Reclaim): ground from a sampled field, built like Red Mesa's playfield, the city drawn by city-world.js
const CITY = COURSE.theme === 'city';
// a glacier at night (Rimeholm): a sampled field like The Reclaim's, snow and ice, the aurora; ice-world.js draws it
const ICE = COURSE.theme === 'ice';
// a volcano at dusk (Emberfell): a sampled field like Rimeholm's, black flows and ash, lava that plays as water; ember-world.js draws it
const EMBER = COURSE.theme === 'ember';
// a lost valley (The Lost Valley): a sampled field like Emberfell's, jungle and meadow under the walls of a table mountain; valley-world.js draws it
const VALLEY = COURSE.theme === 'valley';
// a ring space station (Halcyon Ring): a sampled field with the ring's curve in it, parkland, glass onto space; ring-world.js draws the cylinder
const RING = COURSE.theme === 'ring';
// Egyptian ruins half buried in sand (The Buried Kingdom): a sampled field, firm sand that plays as a waste area, soft dunes as bunkers; kingdom-world.js draws the site
const KINGDOM = COURSE.theme === 'kingdom';
// a links on a spit of dunes (Wrecker's Reach): a sampled field, firm running turf (COURSE.turf), dunes as bunkers, tussocks, the beach; links-world.js draws the spit
const LINKS = COURSE.theme === 'links';
// the floor of an ancient forest (Eldergrove): a sampled field, giant trunks that soak (tree bodies), moss, fern and leaf litter; grove-world.js draws the forest
const GROVE = COURSE.theme === 'grove';
// the sides of a misty gorge (Cloudrest): a sampled field with open air for the mist, cliffs that soak, damp turf, thin air; cloud-world.js draws the gorge
const CLOUD = COURSE.theme === 'cloud';
// a bay of limestone islands (Emerald Bay): a sampled field, sand that always plays, water a stroke, the tide rolled each round (versions.js); bay-world.js draws the bay
const BAY = COURSE.theme === 'bay';
// one river canyon (Red Mesa Canyon): a sampled field, scanned rock and ground baked ahead of time; canyon-world.js draws all of it, its ground included
// The Fallen King (Eldergrove, land first) is made and drawn the same way: KING is CANYON with its own world module
const KING = COURSE.theme === 'king';
const CANYON = COURSE.theme === 'canyon' || KING;
const FIELD = CITY || ICE || EMBER || VALLEY || RING || KINGDOM || LINKS || GROVE || CLOUD || BAY || CANYON;   // ground from a sampled field
const MESA = COURSE.theme === 'mesa' || CAVE || FIELD;
const DESERT = MESA && !FIELD; // the red-rock colours (fog, the ground shader's native earth)
const REDROCK = DESERT && !CAVE; // Red Mesa itself: its art (junipers, talus, ragged far mesas)
const LAYERS = REDROCK && !window.__nolayers && new URLSearchParams(location.search).get('layers') !== '0';   // Red Mesa's layered rock, distance and vegetation (mesa-layers.js; ?layers=0 shows it as it was)
let layerPlan = null, layerNear = () => false;
// a sky course drawn from shaped ground (features, a painted surface), like Red Mesa's playfield
const SHAPED = !MESA && !!COURSE.shaped;
const MW = MESA || SHAPED ? await import('./mesa-world.js') : null;
const ML = LAYERS ? await import('./mesa-layers.js') : null;
const CW = CAVE ? await import('./cave-world.js') : null;
const CTW = CITY ? await import('./city-world.js') : null;
const IW = ICE ? await import('./ice-world.js') : null;
const EW = EMBER ? await import('./ember-world.js') : null;
const VW = VALLEY ? await import('./valley-world.js') : null;
const RW = RING ? await import('./ring-world.js') : null;
const KW = KINGDOM ? await import('./kingdom-world.js') : null;
const LW = LINKS ? await import('./links-world.js') : null;
const GW = GROVE ? await import('./grove-world.js') : null;
const CDW = CLOUD ? await import('./cloud-world.js') : null;
const BW = BAY ? await import('./bay-world.js') : null;
const CYW = KING ? await import('./king-world.js') : CANYON ? await import('./canyon-world.js') : null;
const SP = SHAPED ? await import('./sky-props.js') : null;
const VOID_TEXT = COURSE.voidText || ['Into the clouds', 'Ends in the clouds'];
document.title = COURSE.name;

/* ===================== the course ===================== */
// World units are metres; each hole has its own frame with the tee near the origin and play heading -z.
const M_PER_YD = 0.9144;
// the full bag: src/world/clubs.js (shared with the range)
const POWERS = [{ k: 1, label: 'Full' }, { k: 0.8, label: '¾' }, { k: 0.6, label: '½' }, { k: 0.4, label: '¼' }, { k: 0.26, label: 'Chip' }];


/* ---------- the hole's ground (shared with the physics; see terrain.js) ---------- */
let HOLE = null, ISL = [], T = null;
const groundAt = (x, z) => T.groundAt(x, z);
const islandAt = (x, z) => T.islandAt(x, z);
const surfaceAt = (x, z) => T.surfaceAt(x, z);
// a links course (COURSE.turf = 'links') runs its fairways, tees and collars firm: physics.js 'links'; a course in thin air
// (COURSE.turf = 'damp', Cloudrest) runs them soft, so a flatter landing doesn't double the run: physics.js 'damp'
const FIRM = COURSE.turf === 'links' ? 'links' : COURSE.turf === 'damp' ? 'damp' : 'fairway';
const physSurface = (x, z) => { const s = surfaceAt(x, z); return s === 'tee' || s === 'fringe' || s === 'fairway' ? FIRM : s === 'void' ? 'rough' : s; };
// what each lie is called, and its colour in the readout
const LIE_NAMES = { tee: 'Tee', fairway: 'Fairway', fringe: 'Fringe', firstcut: GROVE ? 'Moss' : 'First cut', rough: LINKS ? 'Fescue' : GROVE ? 'Fern' : 'Rough', desert: CAVE ? 'Cave floor' : CITY ? 'Street' : ICE ? 'Snow' : EMBER ? 'Lava rock' : VALLEY ? 'Meadow' : RING ? 'Lawn' : KINGDOM ? 'Rock' : LINKS ? 'Wreck' : GROVE ? 'Root' : CLOUD || BAY ? 'Rock' : MESA ? 'Native' : 'Rough', sand: KINGDOM || LINKS ? 'Dune' : 'Bunker', waste: EMBER ? 'Scoria' : KINGDOM || BAY ? 'Sand' : 'Waste area', water: EMBER ? 'Lava' : 'Water', green: 'Green', ice: 'Ice', powder: 'Powder', pot: 'Pot bunker', tussock: 'Dune grass', beach: GROVE ? 'Leaf litter' : BAY ? 'Wet sand' : 'Beach' };
// the lie's name at a spot: the course's own name for native ground where it paints one (meadow, lawn, rock...)
function lieLabel(lie, x, z) {
  return CANYON && lie === 'desert' ? CYW.lieName(HOLE, x, z) : VALLEY && lie === 'desert' ? VW.lieName(HOLE, x, z) : RING && lie === 'desert' ? RW.lieName(HOLE, x, z) : KINGDOM && lie === 'desert' ? KW.lieName(HOLE, x, z) : LINKS && lie === 'desert' ? LW.lieName(HOLE, x, z) : GROVE && (lie === 'desert' || lie === 'rough') ? GW.lieName(HOLE, x, z, lie) : CLOUD && (lie === 'desert' || lie === 'rough') ? CDW.lieName(HOLE, x, z, lie) : BAY && lie === 'rough' ? BW.lieName(HOLE, x, z, lie) : KINGDOM && lie === 'rough' && KW.isField(HOLE, x, z) ? 'Field' : RING && lie === 'water' && RW.isGlass(HOLE, x, z) ? 'Glass' : LIE_NAMES[lie] || lie;
}
const lieColor = l => (l === 'rough' || l === 'desert' || l === 'waste' ? 'var(--warn)' : l === 'sand' || l === 'powder' || l === 'pot' || l === 'beach' ? 'var(--sand)' : l === 'tussock' ? 'var(--warn)' : l === 'water' ? 'var(--bad)' : 'var(--ok)');

/* ---------- conditions and tees (set on the round setup screen) ---------- */
const TEE_SETS = COURSE.teeSets || [{ id: 'tee', name: 'Tees', color: '#f5c542', minDrive: 0 }];
const cond = { ...COURSE.signature, tee: TEE_SETS[Math.min(1, TEE_SETS.length - 1)].id };
let windRoll = rollWind(cond), wind = { mph: 0, from: 0 }, windVec = { x: 0, z: 0 };
const teeOf = h => (h.tees ? h.tees[cond.tee] || Object.values(h.tees)[0] : h.tee);
const yardsOf = h => (typeof h.yards === 'number' ? h.yards : h.yards[cond.tee]);
const tempF = () => TEMPS[cond.temp]?.f ?? 72;

/* ===================== renderer / scene ===================== */
const coarse = matchMedia('(pointer: coarse)').matches || !!window.__lowq;
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 2 : 1.75));
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.6;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 12000);
const FOG_COLOR = new THREE.Color(0xbfd0dc);
scene.fog = new THREE.Fog(FOG_COLOR, 320, 4200);
const sky = new THREE.Sky(); sky.scale.setScalar(10000); scene.add(sky);
const skyU = sky.material.uniforms;
const sunDir = new THREE.Vector3(0, 1, 0);
const sun = new THREE.DirectionalLight(0xffd9b0, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096);
// Eldergrove: the crowns' shadows fall 50-170 m from their trunks, so the box reaches well past the ball
const SB = CANYON ? CYW.BOX : GROVE ? 280 : MESA ? 150 : 120; Object.assign(sun.shadow.camera, { left: -SB, right: SB, top: SB, bottom: -SB, near: 1, far: 1600 });
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
if (CANYON) { renderer.shadowMap.autoUpdate = false; sun.shadow.normalBias = 0.5; sun.shadow.bias = -0.0006; }   // drawn when the view moves on (CYW.shade)
const hemi = new THREE.HemisphereLight(0xd6e8ff, 0x6a7a68, 0.45); scene.add(hemi);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
// stars for night rounds
const stars = (() => {
  const R = rng(77), n = 1600, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, e = Math.asin(R() * 0.97 + 0.03); pos.set([Math.cos(a) * Math.cos(e) * 6000, Math.sin(e) * 6000, Math.sin(a) * Math.cos(e) * 6000], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false }));
  p.visible = false; p.renderOrder = -2; scene.add(p); return p;
})();
// Light for the round's time of day and weather, with the sun placed for this hole's heading.
// (The Aerie's morning is the light it always had.)
// Emberfell's dusk fades through the round (Rhys's art pass pick): 0 the shoulder (1-3), the low sun raking the black
// flows; 1 the Notch (4), the sun on the rim; 2 inside the caldera (5-9), the sun just down, violet dusk, the lava the light
let emberStage = 0;
const EMBER_SUN = [7, 2.2, 0.4];
function lightPreset() {
  const t = cond.time, w = cond.weather;
  const L = {
    morning: { sun: 0xffd9b0, si: 2.4, hs: 0xd6e8ff, hg: 0x6a7a68, hi: 0.45, exp: 0.6, turb: 4, ray: 1.6, mie: 0.005, fog: DESERT ? 0xd8c2ae : 0xbfd0dc },
    midday: { sun: 0xfff3e2, si: 2.7, hs: 0xd8e8ff, hg: 0x7a6a58, hi: 0.55, exp: 0.5, turb: 3, ray: 1.1, mie: 0.004, fog: DESERT ? 0xd6cbbf : 0xc4d4e0 },
    golden: { sun: 0xffa45c, si: 2.8, hs: 0xe8c8b0, hg: 0x7a5442, hi: 0.42, exp: 0.62, turb: 6.5, ray: 2.6, mie: 0.009, fog: DESERT ? 0xdcab84 : 0xe2c0a0 },
    night: { sun: 0x9fb4ff, si: 0.55, hs: 0x31436a, hg: 0x1a1612, hi: 0.4, exp: 0.9, turb: 1.5, ray: 0.4, mie: 0.003, fog: 0x0e1626 },
  }[t] || {};
  const P = { ...L, near: MESA ? 420 : 320, far: MESA ? 5200 : 4200 };
  // in the caverns: no sky, a dim cool fill, dark air; the light comes from lanterns and the sun through the roof
  // the glacier by night: moonlight off the snow, a teal-green cast from the aurora, clear dark air
  if (ICE && t === 'night') return { ...P, sun: 0xa9bcff, si: 0.75, hs: 0x48699a, hg: 0x1c2640, hi: 0.6, exp: 0.88, fog: w === 'overcast' ? 0x1a2230 : 0x0d1828, near: w === 'overcast' ? 200 : 600, far: w === 'overcast' ? 2200 : 6000 };
  if (ICE) { P.fog = w === 'overcast' ? 0xb8c2cc : 0xc8d6e4; }
  // the volcano at dusk: the sun low and red through the fume, violet haze, the shadows warm with the lava's glow
  if (EMBER && t === 'golden') Object.assign(P, [
    { sun: 0xffa868, si: 2.5, hs: 0xb6a2bc, hg: 0x5a3a2a, hi: 0.62, exp: 0.62, turb: 4.5, ray: 2.6, mie: 0.010, fog: 0x9c7c72, near: 420, far: 5600 },
    { sun: 0xff8c50, si: 2.0, hs: 0xa68eb8, hg: 0x5e3426, hi: 0.7, exp: 0.66, turb: 5.5, ray: 3.0, mie: 0.012, fog: 0x8a6a6e, near: 400, far: 5200 },
    { sun: 0xff7a56, si: 1.15, hs: 0x8e7cb4, hg: 0x7a3a22, hi: 0.95, exp: 0.78, turb: 7, ray: 3.6, mie: 0.014, fog: 0x6e5466, near: 360, far: 4800 },
  ][emberStage]);
  else if (EMBER && t !== 'night') { P.fog = 0x9a8278; P.turb += 3; }
  // the valley on a golden afternoon after rain: the low sun warm across a washed sky, the air clear and damp, the
  // shadows under the walls cool and green
  if (VALLEY && t === 'golden') Object.assign(P, { sun: 0xffc48e, si: 2.8, hs: 0xa9c4e4, hg: 0x4f6a34, hi: 0.55, exp: 0.62, turb: 2.2, ray: 2.2, mie: 0.006, fog: w === 'clear' ? 0xc9cfc0 : P.fog, near: 600, far: 6500 });
  else if (VALLEY && t !== 'night') { P.fog = 0xc4cfc6; P.turb = Math.min(P.turb, 3); }
  // inside the ring, open to space above its walls (art pass 1): the sun low through the east glass, warm and raking,
  // long shadows; the fill cooler and weaker than under a blue sky (black space overhead), green bounce off the
  // parkland; a warm haze filling the curve ahead (the far floor climbs into it)
  if (RING && t !== 'night') Object.assign(P, { sun: t === 'golden' ? 0xffbf80 : P.sun, si: t === 'golden' ? 3.1 : P.si, hs: 0x9fb0c8, hg: 0x55693a, hi: 0.5, exp: 0.64, fog: w === 'overcast' ? 0xb8bcbc : 0xd9c9a8, near: 600, far: w === 'clear' ? 7500 : 4500 });
  // the buried kingdom in blazing late-morning light: a hard white sun high up, a deep blue sky, short shadows, warm
  // bounce off the sand into them, the air clear to the horizon with a pale dust haze low down
  if (KINGDOM && t !== 'night') Object.assign(P, t === 'midday' ? { sun: 0xfff0d6, si: 3.0, hs: 0xa8c0e0, hg: 0xc49a5e, hi: 0.52, exp: 0.46, turb: 1.8, ray: 2.2, mie: 0.0035 } : {}, { fog: w === 'overcast' ? 0xcbbfa6 : 0xe6d6b6, near: 700, far: w === 'clear' ? 9000 : 5000 });
  // the links in a storm clearing, late in the afternoon: a low gold sun under the last of the cloud, cool blue
  // bounce off the sea into the shadows, washed air with a grey-blue sea haze low down
  if (LINKS && t !== 'night') Object.assign(P, t === 'golden' ? { sun: 0xffc27e, si: 3.0, hs: 0xa8b3bd, hg: 0x9a8a62, hi: 0.55, exp: 0.6, turb: 5, ray: 2.4, mie: 0.007 } : {}, { fog: w === 'overcast' ? 0xa9b0b2 : 0xc3c6bf, near: 600, far: w === 'clear' ? 7000 : 4200 });
  if (CAVE) return { ...P, si: 0, hs: 0x5c6880, hg: 0x221f1b, hi: 0.5, exp: 1.05, fog: 0x080a0d, near: 120, far: 1700 };
  // Red Mesa's golden hour: a deep blue sky over a warm horizon, the low sun raking the walls, cool blue in the shadows, red bounce
  if (REDROCK && t === 'golden' && w === 'clear') Object.assign(P, { sun: 0xffa255, si: 3.3, hs: 0x9db4dc, hg: 0x8a4a30, hi: 0.5, exp: 0.6, turb: 2.4, ray: 3.0, mie: 0.004, fog: 0xe2b58e, near: 600, far: 6000 });
  if (!MESA && t === 'morning' && w === 'clear') Object.assign(P, { sun: 0xffc48a, si: 3.0, hs: 0xb8cdea, hg: 0xd9d2c4, hi: 0.62, exp: 0.6, turb: 2.6, ray: 1.9, mie: 0.005, fog: 0xece6da, near: 700, far: 5600 });
  if (w === 'haze') { P.turb += 5; P.si *= 0.82; P.hi *= 1.15; P.near *= 0.55; P.far *= 0.6; }
  // the forest on a misty morning: the sun warm through the gaps in the roof of crowns, deep green shade under it (a
  // dim fill, so the patches of sun stand out), the air thick and pale between the trunks so the forest fades into it
  // a few hundred metres off
  if (GROVE && t !== 'night') Object.assign(P, t === 'morning' ? { sun: 0xffd9a8, si: 3.6, hs: 0x93aaa2, hg: 0x34402a, hi: 0.4, exp: 0.74, turb: 7, ray: 1.4, mie: 0.012 } : {}, { fog: 0xa4ae9f, near: w === 'haze' ? 40 : 100, far: w === 'haze' ? 1150 : 2400 });
  // the gorge late in the afternoon: a warm low sun from the west on the far wall, cool blue shade, the mist lifting
  // out of the gorge, the air clear above it with a pale haze low down
  if (CLOUD && t !== 'night') Object.assign(P, t === 'golden' ? { sun: 0xffc690, si: 3.0, hs: 0xcfc9ba, hg: 0x9a8d6c, hi: 1.0, exp: 0.62, turb: 3.2, ray: 2.2, mie: 0.006 } : {}, { fog: w === 'overcast' ? 0xb9bdbd : 0xdcd6cb, near: w === 'haze' ? 260 : 500, far: w === 'haze' ? 3200 : 5200 });
  // the bay in a bright late morning: a high white sun, hard shade under the cliffs, a blue fill off the sky and a
  // warm bounce off the sand, clear salt air with a pale haze far out
  if (BAY && t !== 'night') Object.assign(P, t === 'midday' ? { sun: 0xfff1dc, si: 3.3, hs: 0x9fc4e6, hg: 0x8c9a6a, hi: 0.62, exp: 0.6, turb: 1.4, ray: 2.6, mie: 0.003 } : {}, { fog: w === 'overcast' ? 0xb5bcc0 : 0xc4dcec, near: w === 'haze' ? 400 : 1100, far: w === 'haze' ? 3600 : 9000 });
  // the canyon on a clear morning: the sun behind one shoulder at 34 degrees raking the walls, a deep sky, blue haze between the walls
  if (KING) Object.assign(P, t === 'night' ? { near: 200, far: 3200 } : { ...(t === 'golden' ? { sun: 0xffb070, si: 3.2, hs: 0xb4b4c8, hg: 0x6b6040, hi: 1.15 } : { sun: t === 'midday' ? 0xfff0dc : 0xffdfb0, si: 3.3, hs: 0xbcd2e6, hg: 0x6b7448, hi: 1.42 }), exp: 0.92, fog: t === 'golden' ? 0xb39980 : 0xa9bfc9, near: w === 'haze' ? 60 : 110, far: w === 'haze' ? 900 : 1700 });   // a soft, hazy morning (king-world.js has its own mist; this is for the ball, flags and mirror)
  else if (CANYON) Object.assign(P, t === 'night' ? { near: 300, far: 5200 } : { ...(t === 'golden' ? { sun: 0xffb070, si: 3.1, hs: 0xa9b4dc, hg: 0xa85c38, hi: 0.55 } : { sun: t === 'midday' ? 0xfff0dc : 0xffdcb0, si: 3.35, hs: 0x9cbcf0, hg: 0xb06a3c, hi: 0.6 }), exp: 0.74, fog: t === 'golden' ? 0xc4a08c : 0x9fb4d8, near: w === 'haze' ? 150 : 300, far: w === 'haze' ? 4200 : 7600 });
  if (CITY && w === 'haze' && t !== 'night') { P.fog = 0xd2cdbf; P.near = 70; P.far = 1500; P.turb = 7; P.ray = 1.2; P.si = 2.6; P.hi = 0.5; }
  if (CITY && w === 'clear' && t !== 'night') { P.near = 160; P.far = 2600; }
  if (w === 'overcast') { P.turb = 14; P.ray = 0.5; P.si *= 0.32; P.hi *= 1.9; P.near *= 0.5; P.far *= 0.5; P.fog = t === 'night' ? 0x0c1018 : DESERT ? 0xa89c92 : CITY ? 0xb4b8b6 : 0xa9b0b6; P.exp *= 1.05; }
  return P;
}
function applySky(heading = 0) {
  const T0 = TIMES[cond.time] || TIMES.morning, P = lightPreset();
  // Cloudrest's golden hour stands the sun at 20°: at 8.5° a pine 26 m off the line laid a shadow 80 m long across the play
  const a = RING ? skyAngles(90, cond.time === 'golden' ? 8 : Math.max(8, T0.sunEl * 0.6), heading) : skyAngles(CANYON && cond.time === 'morning' ? CYW.SUN.az : T0.sunAz, EMBER && cond.time === 'golden' ? EMBER_SUN[emberStage] : GROVE && cond.time === 'morning' ? 32 : CLOUD && cond.time === 'golden' ? 20 : CANYON && cond.time === 'morning' ? CYW.SUN.el : CANYON && cond.time === 'golden' ? 16 : T0.sunEl, MESA ? heading : 333);   // the ring's sun: through the east glass
  sunDir.setFromSphericalCoords(1, a.polar, a.azimuth);
  const skySun = T0.night ? new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(96), skyAngles(300, 0, MESA ? heading : 333).azimuth) : sunDir;
  skyU.turbidity.value = P.turb; skyU.rayleigh.value = P.ray; skyU.mieCoefficient.value = P.mie; skyU.mieDirectionalG.value = 0.85;
  skyU.sunPosition.value.copy(skySun);
  sun.color.set(P.sun); sun.intensity = P.si;
  hemi.color.set(P.hs); hemi.groundColor.set(P.hg); hemi.intensity = P.hi;
  renderer.toneMappingExposure = P.exp;
  FOG_COLOR.set(P.fog); scene.fog.near = P.near; scene.fog.far = P.far;
  scene.fog.color.copy(FOG_COLOR); // THREE.Fog copies its colour when it's made, so FOG_COLOR alone never reached it (every course played under the default pale fog until the art passes)
  if (ICE) { sky.visible = !T0.night; scene.background = T0.night ? FOG_COLOR : null; iceU.uMoon.value.copy(sunDir); }
  if (RING) { sky.visible = false; scene.background = new THREE.Color(0x010206); stars.visible = false; }
  if (KINGDOM) { const dome = !T0.night && cond.weather !== 'overcast'; sky.visible = !dome; KW.sky(dome, sunDir); }   // blazing late morning: kingdom-world.js draws a deep blue dome (THREE.Sky goes pale with the sun this high)   // open to space: ring-world.js draws the sky (stars, the thin air)
  if (CANYON) { sky.visible = false; CYW.sky(cond.time, cond.weather); const lin = THREE.LinearSRGBColorSpace; sun.color.setHex(P.sun, lin); hemi.color.setHex(P.hs, lin); hemi.groundColor.setHex(P.hg, lin); FOG_COLOR.setHex(P.fog, lin); scene.fog.color.copy(FOG_COLOR); }   // a photographed sky (canyon-world.js)
  if (CAVE) { sky.visible = false; scene.background = FOG_COLOR; sun.castShadow = false; stars.visible = false; scene.environment = null; ball.material.emissive.set(0xa8c4d0); ball.material.emissiveIntensity = 0.35; return; }
  sun.shadow.radius = cond.weather === 'overcast' ? 6 : 1;
  stars.visible = !!T0.night && cond.weather !== 'overcast';
  // the city in mist: under an overcast the sky is the fog itself, so the towers fade into it
  // the storm clearing (art pass 1): links-world.js draws the sky (the deck going away east, gold-edged cumulus, rays
  // from the low sun); overhead the broken cloud thickens and darkens toward the east (uBias: east in this frame)
  if (LINKS) { const dome = !T0.night && cond.weather !== 'overcast'; sky.visible = !dome; LW.sky(dome, sunDir, P.fog); }
  if (BAY) { const dome = !T0.night && cond.weather !== 'overcast'; sky.visible = !dome; BW.sky(dome, sunDir); }   // a tropical blue dome with fair-weather cumulus (bay-world.js)
  if (LINKS && cityClouds) { const u = cityClouds.material.uniforms, ha = heading * Math.PI / 180; cityClouds.visible = !T0.night && cond.weather !== 'overcast'; u.uCov.value = cond.weather === 'haze' ? 0.55 : 0.4; u.uSun.value = sunDir; u.uHaze.value.set(P.fog); u.uBias.value.set(Math.cos(ha), -Math.sin(ha), cond.weather === 'clear' ? 0.26 : 0.12); }
  if (VALLEY && cityClouds) { cityClouds.visible = !T0.night && cond.weather !== 'overcast'; cityClouds.material.uniforms.uCov.value = cond.weather === 'haze' ? 0.47 : 0.32; cityClouds.material.uniforms.uSun.value = sunDir; cityClouds.material.uniforms.uHaze.value.set(P.fog); }
  if (CITY) { const misty = cond.weather === 'overcast' && !T0.night; sky.visible = !misty; scene.background = misty ? FOG_COLOR : null;
    if (cityClouds) { cityClouds.visible = !T0.night && cond.weather !== 'overcast'; cityClouds.material.uniforms.uCov.value = cond.weather === 'overcast' ? 0.95 : cond.weather === 'haze' ? 0.47 : 0.36; cityClouds.material.uniforms.uSun.value = sunDir; cityClouds.material.uniforms.uHaze.value.set(P.fog); } }
  if (CITY && cond.weather === 'overcast' && !T0.night) { scene.fog.near = 60; scene.fog.far = 900; }
  ball.material.emissive.set(T0.night ? 0xbfe8ff : 0x000000); ball.material.emissiveIntensity = T0.night ? 1.4 : 0;
  // image-based light from the same sky
  const es = new THREE.Scene(), s2 = new THREE.Sky(); s2.scale.setScalar(1000); es.add(s2);
  for (const k of ['turbidity', 'rayleigh', 'mieCoefficient', 'mieDirectionalG']) s2.material.uniforms[k].value = skyU[k].value;
  s2.material.uniforms.sunPosition.value.copy(skySun);
  // under the forest's roof the light that fills the shade is the mist between the trunks and the dark crowns
  // overhead, with a little sky through the gaps, not the open sky: a dome of those round the light probe
  if (GROVE && !T0.night) {
    const g = new THREE.SphereGeometry(500, 32, 16), p = g.attributes.position, c = [], f = new THREE.Color(P.fog).convertSRGBToLinear();
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ground = [0.035, 0.03, 0.022], mist = [f.r * 0.36, f.g * 0.37, f.b * 0.35], crown = [0.022, 0.036, 0.026], roof = [0.07, 0.09, 0.09];
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 500; c.push(...(y < -0.04 ? ground : y < 0.12 ? mix(mist, ground, Math.max(0, -y / 0.04)) : y < 0.45 ? mix(mist, crown, (y - 0.12) / 0.33) : mix(crown, roof, (y - 0.45) / 0.55))); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); es.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  }
  if (envRT) envRT.dispose();
  envRT = pmrem.fromScene(es, 0.02); scene.environment = envRT.texture;
  s2.material.dispose(); s2.geometry.dispose();
  if (cloudMats) cloudMats.forEach(m => { m.uniforms.uSun.value = sunDir; });
}
const clockU = { value: 0 };

/* ---------- cloud sea ---------- */
const FOG_GLSL_V = `
#include <fog_pars_vertex>
`;
function cloudLayer(y, scale, alpha, speed) {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uSun: { value: sunDir }, uA: { value: alpha }, uS: { value: scale }, uV: { value: speed } }]),
    vertexShader: `varying vec3 vW; ${FOG_GLSL_V}
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `varying vec3 vW; uniform float uT, uA, uS, uV; uniform vec3 uSun;
      #include <fog_pars_fragment>
      float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
      float fb(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<6;i++){ s += a*vn(p); p = p*2.03 + 7.1; a *= 0.5; } return s; }
      void main(){
        vec2 p = vW.xz * uS + vec2(uT*uV, uT*uV*0.4);
        float n = fb(p + fb(p*0.5 + uT*0.01)*1.6);
        float a = smoothstep(0.3, 0.6, n) * uA;
        // cumulus tops seen from above: bright where they bulge toward the sun, blue-grey in the folds between
        vec2 sd = normalize(uSun.xz + 1e-4) * 0.08;
        float bulge = clamp((n - fb(p + sd + fb((p + sd)*0.5 + uT*0.01)*1.6)) * 4.0 + 0.55, 0.0, 1.0);
        float lit = mix(0.55, 1.0, bulge) * (0.85 + 0.15*smoothstep(0.45, 0.85, fb(p*1.7 + 3.0)));
        vec3 col = mix(vec3(0.66,0.72,0.8), vec3(1.0,0.95,0.88), lit) * (0.88 + 0.18*uSun.y);
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        #include <fog_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000, 1, 1).rotateX(-Math.PI / 2), mat);
  m.position.y = y; m.renderOrder = -1; scene.add(m);
  return mat;
}
const cloudMats = MESA ? [] : [cloudLayer(-300, 0.0016, 1.0, 1.0), cloudLayer(-190, 0.0028, 0.6, 1.8)];
// The Reclaim: big cumulus overhead, seen from below, fading into the haze toward the horizon
const cityClouds = CITY || VALLEY || LINKS ? (() => {
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uSun: { value: sunDir }, uCov: { value: 0.5 }, uHaze: { value: new THREE.Color(0xd2cdbf) }, uBias: { value: new THREE.Vector3() } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; uniform float uT, uCov; uniform vec3 uSun, uHaze, uBias;
      float cov = 0.0;
      float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
      float fb(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<5;i++){ s += a*vn(p); p = p*2.07 + 3.1; a *= 0.5; } return s; }
      float dens(vec2 p){ float n = fb(p + vec2(vn(p*0.5), vn(p*0.5+7.3))*0.5) + 0.35*vn(p*0.3); return smoothstep(1.06-cov, 1.16-cov, n*0.9); }
      void main(){
        vec2 p = vW.xz * 0.0024 + vec2(uT*0.004, uT*0.0016);
        float side = dot(normalize(vW.xz - cameraPosition.xz + vec2(1e-3, 0.0)), uBias.xy) * smoothstep(200.0, 1600.0, length(vW.xz - cameraPosition.xz));
        cov = uCov + uBias.z * side;
        float d = dens(p), thick = dens(p*0.55 + 11.0) * d;              // the heart of a big cloud is thicker, its base darker
        vec2 sd = normalize(uSun.xz + 1e-4) * 0.05;
        float lit = clamp(1.0 - dens(p + sd) * 0.8, 0.0, 1.0);           // the edge toward the sun catches it
        vec3 base = vec3(0.6,0.62,0.66), top = vec3(1.0,0.98,0.94);
        vec3 col = mix(top, base, smoothstep(0.2, 0.95, d * (0.55 + 0.45*thick)) * (1.0 - 0.6*lit));
        col *= 0.75 + 0.25*smoothstep(0.0, 0.5, uSun.y);
        float dist = length(vW.xz - cameraPosition.xz);
        float fade = 1.0 - smoothstep(2500.0, 7500.0, dist);
        col = mix(col, uHaze, smoothstep(1500.0, 7000.0, dist)*0.85);
        gl_FragColor = vec4(col, d * fade * 0.96);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000, 1, 1).rotateX(Math.PI / 2), mat);
  m.position.y = 900; m.renderOrder = -1; m.frustumCulled = false; scene.add(m);
  return m;
})() : null;

/* ---------- materials ---------- */
const islandMat = new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, envMapIntensity: 0.6 });
const holeDirU = { value: new THREE.Vector2(0, -1) };
const surf2U = { value: null };
// Rimeholm: the moon's direction, the wind (for the sastrugi), and warm pools of light from the braziers and
// cairns, drawn in the ground shader (no real lights)
const iceU = { uMoon: { value: new THREE.Vector3(0.5, 0.6, 0.5) }, uWind: { value: new THREE.Vector2(0.6, 0.8) }, uPools: { value: Array.from({ length: 24 }, () => new THREE.Vector4()) }, uPoolN: { value: 0 } };
const surfU = { uSurf: { value: null }, uSurfMin: { value: new THREE.Vector2() }, uSurfSize: { value: new THREE.Vector2(1, 1) }, uFloorY: { value: -1e4 } };
islandMat.onBeforeCompile = sh => {
  sh.uniforms.uDir = holeDirU; Object.assign(sh.uniforms, surfU);
  if (MESA) sh.defines = { ...(sh.defines || {}), MESA: '' };
  if (CITY) sh.defines = { ...(sh.defines || {}), CITY: '' };
  if (ICE) { sh.defines = { ...(sh.defines || {}), ICE: '' }; sh.uniforms.uSurf2 = surf2U; Object.assign(sh.uniforms, iceU); }
  if (EMBER) { sh.defines = { ...(sh.defines || {}), EMBER: '' }; sh.uniforms.uSurf2 = surf2U; }
  if (VALLEY) { sh.defines = { ...(sh.defines || {}), VALLEY: '', }; sh.uniforms.uSurf2 = surf2U; }
  if (RING) { sh.defines = { ...(sh.defines || {}), RING: '' }; sh.uniforms.uSurf2 = surf2U; }
  if (KINGDOM) { sh.defines = { ...(sh.defines || {}), KINGDOM: '' }; sh.uniforms.uSurf2 = surf2U; Object.assign(sh.uniforms, KW.U); }
  if (LINKS) { sh.defines = { ...(sh.defines || {}), LINKS: '' }; sh.uniforms.uSurf2 = surf2U; Object.assign(sh.uniforms, LW.U); }
  if (GROVE) { sh.defines = { ...(sh.defines || {}), GROVE: '' }; sh.uniforms.uSurf2 = surf2U; }
  if (CLOUD) { sh.defines = { ...(sh.defines || {}), CLOUD: '' }; sh.uniforms.uSurf2 = surf2U; Object.assign(sh.uniforms, CDW.U); }
  if (BAY) { sh.defines = { ...(sh.defines || {}), BAY: '' }; sh.uniforms.uSurf2 = surf2U; Object.assign(sh.uniforms, BW.U); }
  if (CAVE) sh.defines = { ...(sh.defines || {}), CAVE: '' };
  if (SHAPED) sh.defines = { ...(sh.defines || {}), PAINT: '' };
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 aW; attribute float aDepth; attribute float aOcc; varying float vOcc; varying vec4 vW4; varying float vDepth; varying vec3 vWPos; varying vec3 vWN;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvW4 = aW; vDepth = aDepth; vOcc = aOcc; vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
varying vec4 vW4; varying float vDepth; varying float vOcc; varying vec3 vWPos; varying vec3 vWN; uniform vec2 uDir;
uniform sampler2D uSurf; uniform vec2 uSurfMin, uSurfSize; uniform float uFloorY;
#ifdef ICE
uniform sampler2D uSurf2; uniform vec3 uMoon; uniform vec2 uWind; uniform vec4 uPools[24]; uniform int uPoolN;
#endif
#ifdef EMBER
uniform sampler2D uSurf2;
float emberHeat = 0.0, emberGloss = 0.0;
#endif
#if defined(VALLEY) || defined(RING) || defined(KINGDOM) || defined(LINKS) || defined(GROVE) || defined(CLOUD) || defined(BAY)
uniform sampler2D uSurf2;
#endif
#ifdef BAY
uniform float uBSea;
uniform sampler2D uBRock, uBCan;
#endif
#ifdef KINGDOM
uniform float uKTime; uniform vec3 uKSky;
#endif
#ifdef CLOUD
uniform float uCMist, uCTime;
#endif
#ifdef LINKS
uniform float uLTime, uLSea; uniform vec2 uLWind, uLNorth;
float linksWet = 0.0;
#endif
#ifdef VALLEY
float valWet = 0.0;
#endif
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
float fb(vec2 p){ return vn(p)*0.5 + vn(p*2.07+3.1)*0.25 + vn(p*4.13+7.7)*0.125 + vn(p*8.4+1.3)*0.0625; }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float strataLine(float y){ return smoothstep(0.0, 0.25, abs(fract(y*0.11) - 0.5)); }
#ifdef CLOUD
// Cloudrest's buff stone along a wall, u the distance along it: tall slabs between wandering vertical joints, ledges
// every 12-20 m with a shadowed lip, dark streaks and gullies, pale lichen. Returns the colour; ly (the ledge
// coordinate) out for the moss. Read twice (along x and along z) and blended by the wall's facing, so a curved wall
// keeps its scale (u from the normal's tangent swings by hundreds of metres round a bend: hairline stripes)
vec3 cloudStone(float uC, vec3 p, float camD, out float lyO){
// art pass 2 (Rhys, 15 December 2026: the walls read as brickwork; his cliff-temple pictures): weathered grey-khaki
// stone split by vertical crevices and cracks that wander and come and go at three scales, bedding only as short broken
// breaks, each buttress a tone of its own, ochre stains, lichen and dark water streaks hanging down. No grid anywhere
float nearC = 1.0 - smoothstep(160.0, 700.0, camD);
float fn = mix(fb(vec2(uC, p.y)*1.3), 0.5, smoothstep(20.0, 80.0, camD));
float wu = uC + (fb(vec2(uC*0.02, p.y*0.035)) - 0.5) * 11.0 + (vn(vec2(uC*0.13, p.y*0.11)) - 0.5) * 2.4;
float r1 = abs(vn(vec2(wu*0.15, p.y*0.006 + 3.0))*2.0 - 1.0);
float crev = (1.0 - smoothstep(0.0, 0.13, r1)) * smoothstep(0.2, 0.5, vn(vec2(wu*0.04 + 2.0, p.y*0.012)));
float r2 = abs(vn(vec2(wu*0.55 + 7.0, p.y*0.02))*2.0 - 1.0);
float crack = (1.0 - smoothstep(0.0, 0.07, r2)) * smoothstep(0.25, 0.5, vn(vec2(wu*0.05, p.y*0.03 + 9.0))) * (0.45 + 0.55*nearC);
float r3 = abs(vn(vec2(wu*1.6, p.y*0.07 + 5.0))*2.0 - 1.0);
float hair = (1.0 - smoothstep(0.0, 0.1, r3)) * (1.0 - smoothstep(90.0, 380.0, camD));
float by = p.y + (vn(vec2(uC*0.03, p.y*0.02) + 2.0) - 0.5) * 6.0;
float r4 = abs(vn(vec2(uC*0.035, by*0.16))*2.0 - 1.0);
float bed = (1.0 - smoothstep(0.0, 0.08, r4)) * smoothstep(0.4, 0.65, vn(vec2(uC*0.02 + 4.0, p.y*0.05))) * (0.5 + 0.5*nearC);
float tone = vn(vec2(wu*0.15 + 0.5, p.y*0.004));
vec3 rock = mix(lin(vec3(0.33,0.33,0.3)), lin(vec3(0.56,0.56,0.51)), clamp(tone*0.6 + fn*0.2 + vn(vec2(uC*0.06, p.y*0.09))*0.4, 0.0, 1.0));
rock = mix(rock, lin(vec3(0.47,0.42,0.33)), smoothstep(0.55, 0.8, vn(vec2(uC*0.024, p.y*0.04) + 11.0)) * 0.45);
rock = mix(rock, lin(vec3(0.62,0.62,0.55)), smoothstep(0.66, 0.86, fb(vec2(uC*0.11, p.y*0.1) + 5.0)) * 0.4);
rock *= 0.84 + 0.24*fn;
rock *= mix(1.0, 0.7 + 0.55*vn(vec2(wu*0.9, p.y*0.03 + 21.0)) * (0.6 + 0.4*vn(vec2(wu*3.1, p.y*0.05))), 0.08 + 0.6*smoothstep(0.4, 0.75, vn(vec2(uC*0.05, p.y*0.06) + 17.0)));
rock *= 0.62 + 0.5*smoothstep(0.25, 0.6, vn(vec2(uC*0.028, p.y*0.044) + 23.0));   // big darker bays of damp, shadowed stone   // vertical grain: the face is striated top to bottom
float st = smoothstep(0.5, 0.82, vn(vec2(wu*0.42, p.y*0.012 + 1.0))) * smoothstep(0.3, 0.7, vn(vec2(uC*0.04, p.y*0.02) + 6.0));
rock = mix(rock, lin(vec3(0.2,0.2,0.17)), st*0.55);
float r1b = abs(vn(vec2((wu + 0.5)*0.15, p.y*0.006 + 3.0))*2.0 - 1.0);
rock *= 1.0 + 0.2*clamp((r1b - r1)*7.0, -1.0, 1.0)*(1.0 - smoothstep(0.0, 0.55, r1));
rock = mix(rock, lin(vec3(0.07,0.07,0.06)), crev*0.88);
rock *= 1.0 - 0.62*crack - 0.4*hair - 0.55*bed;
{ float r4u = abs(vn(vec2(uC*0.035, (by + 0.9)*0.16))*2.0 - 1.0); rock *= 1.0 - 0.3*(1.0 - smoothstep(0.0, 0.3, r4u))*smoothstep(0.4, 0.65, vn(vec2(uC*0.02 + 4.0, p.y*0.05)))*step(r4, r4u); }   // shade under each break
// strata: broad bands, some warmer, some greyer, their edges wandering (art pass 3)
{ float sy = p.y*0.035 + vn(vec2(uC*0.006, p.y*0.01) + 31.0)*1.6; float sb = vn(vec2(floor(sy)*7.3, 2.0)); float se = smoothstep(0.0, 0.12, fract(sy)) * (1.0 - smoothstep(0.88, 1.0, fract(sy)));
rock = mix(rock, rock * mix(vec3(1.12,1.02,0.86), vec3(0.86,0.9,0.94), sb), 0.55); rock *= 0.8 + 0.2*se; }
// hollows: here and there a dark recess weathered into the face, its sill catching the light
{ vec2 cg = vec2(uC/46.0, p.y/30.0), ci = floor(cg), cf = fract(cg); float ch = h21(ci + 3.7);
if (ch > 0.62) { vec2 cc = vec2(0.3 + 0.4*h21(ci + 9.1), 0.3 + 0.4*h21(ci + 5.3)), cd = (cf - cc) / vec2(0.16 + 0.14*h21(ci + 1.9), 0.035 + 0.035*h21(ci + 6.6));   // wide and low: the shadow under an overhang
float cr = dot(cd, cd) + (vn(vec2(uC, p.y)*0.5) - 0.5)*0.5; float hol = 1.0 - smoothstep(0.6, 1.0, cr);
rock = mix(rock, lin(vec3(0.07,0.07,0.06)), hol * (0.3 + 0.45*smoothstep(-1.0, 0.8, cd.y)));
rock *= 1.0 + 0.22 * smoothstep(0.9, 1.3, cr) * (1.0 - smoothstep(1.3, 2.6, cr)) * step(cd.y, -0.4); } }
// plants holding on wherever there is a foothold: ragged green patches, thicker lower down toward the damp
float cling = smoothstep(0.5, 0.72, vn(vec2(uC*0.07, p.y*0.09) + 41.0)*0.65 + vn(vec2(uC*0.23, p.y*0.3) + 4.0)*0.35) * (0.5 + 0.5*vn(vec2(uC*0.7, p.y*0.7)));
lyO = clamp(bed*0.6*smoothstep(0.4, 0.7, vn(vec2(uC*0.05, p.y*0.03) + 13.0)) + cling*0.9, 0.0, 1.0);
return rock; }
#endif`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef ICE
for (int i = 0; i < 24; i++) { if (i >= uPoolN) break; vec4 L = uPools[i]; float d = length(vWPos.xz - L.xy); float f = 1.0 - smoothstep(0.0, L.z, d); totalEmissiveRadiance += vec3(1.0, 0.6, 0.28) * f * f * L.w * diffuseColor.rgb; }
#endif
#ifdef EMBER
totalEmissiveRadiance += vec3(1.0, 0.26, 0.06) * emberHeat * emberHeat * 0.5 * (0.35 + diffuseColor.rgb * 1.5);   // the lava's glow on the ground round it
#endif`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
#ifdef EMBER
roughnessFactor = mix(roughnessFactor, 0.62, emberGloss * 0.7);
#endif
#ifdef VALLEY
roughnessFactor = mix(roughnessFactor, 0.22, valWet);   // after the rain: puddles and wet mud mirror the sky, wet rock shines
#endif
#ifdef LINKS
roughnessFactor = mix(roughnessFactor, 0.26, linksWet);   // the beach the tide has just left shines
#endif`)
    .replace('#include <map_fragment>', `
vec3 p = vWPos;
float camD = length(cameraPosition - p);
float fine = mix(fb(p.xz*3.0), 0.5, smoothstep(20.0, 80.0, camD));
float mid = fb(p.xz*0.17);
float along = dot(p.xz, uDir);
float stripe = step(0.5, fract(along / 12.0));
vec3 rough = mix(lin(vec3(0.2,0.37,0.13)), lin(vec3(0.28,0.42,0.16)), mid) * (0.8 + 0.4*fine);
#ifndef MESA
rough = mix(lin(vec3(0.24,0.32,0.12)), lin(vec3(0.34,0.38,0.15)), mid) * (0.74 + 0.5*fine);   // the Aerie: longer, darker, a little golden
#endif
vec3 fair = mix(lin(vec3(0.3,0.5,0.17)), lin(vec3(0.38,0.58,0.21)), stripe) * (0.9 + 0.18*mid) * (0.92 + 0.16*fine);
#ifndef MESA
fair = mix(lin(vec3(0.36,0.58,0.2)), lin(vec3(0.44,0.66,0.25)), stripe) * (0.92 + 0.14*mid) * (0.94 + 0.12*fine);
#endif
vec3 grn = lin(vec3(0.36,0.61,0.24)) * (0.95 + 0.1*vn(p.xz*0.8)) * (0.97 + 0.06*fine);
#ifndef MESA
grn = lin(vec3(0.3,0.56,0.25)) * (0.97 + 0.06*vn(p.xz*0.8)) * (0.98 + 0.04*fine);
#endif
vec3 sand = lin(vec3(0.86,0.79,0.62)) * (0.92 + 0.12*fine);
#ifdef MESA
// Red Mesa: painted surfaces from the hole's texture over scrub (mesa tops) or bare red earth (floor)
vec2 st = (p.xz - uSurfMin) / uSurfSize;
float inTex = step(0.0, st.x) * step(st.x, 1.0) * step(0.0, st.y) * step(st.y, 1.0);
vec4 sf = mix(vec4(0.0), texture2D(uSurf, clamp(st, 0.0, 1.0)), inTex);
#ifndef ICE
// native ground: scrub and red earth on the mesa tops, bare red earth on the canyon floor
vec3 scrub = mix(lin(vec3(0.5,0.42,0.28)), lin(vec3(0.6,0.47,0.31)), mid) * (0.8 + 0.4*fine);
scrub = mix(scrub, lin(vec3(0.68,0.42,0.27)), smoothstep(0.45, 0.75, fb(p.xz*0.06)) * 0.7);
vec3 dirt = mix(lin(vec3(0.66,0.4,0.25)), lin(vec3(0.76,0.52,0.33)), mid) * (0.85 + 0.3*fine);
#if !defined(CAVE) && !defined(CITY) && !defined(ICE)
// red earth under sagebrush: silver-green scrub in patches, slickrock showing through, darker cryptobiotic crust
scrub = mix(lin(vec3(0.62,0.38,0.24)), lin(vec3(0.7,0.46,0.3)), mid) * (0.82 + 0.34*fine);
scrub = mix(scrub, lin(vec3(0.5,0.52,0.42)), smoothstep(0.42, 0.7, fb(p.xz*0.09 + 4.0)) * 0.55);
scrub = mix(scrub, lin(vec3(0.82,0.62,0.46)), smoothstep(0.62, 0.8, fb(p.xz*0.025 + 9.0)) * 0.6);
scrub = mix(scrub, lin(vec3(0.38,0.26,0.19)), smoothstep(0.6, 0.85, vn(p.xz*0.7)) * 0.35);
dirt = mix(lin(vec3(0.68,0.4,0.25)), lin(vec3(0.78,0.5,0.32)), mid) * (0.85 + 0.3*fine);
dirt = mix(dirt, lin(vec3(0.84,0.62,0.44)), smoothstep(0.55, 0.8, fb(p.xz*0.04 + 2.0)) * 0.5);
#endif
#ifdef CAVE
// a cave: damp mud and broken stone off the play, darker on the floor
scrub = mix(lin(vec3(0.34,0.3,0.26)), lin(vec3(0.42,0.37,0.31)), mid) * (0.75 + 0.45*fine);
dirt = mix(lin(vec3(0.22,0.2,0.18)), lin(vec3(0.3,0.27,0.23)), mid) * (0.8 + 0.35*fine);
#endif
#ifdef CITY
// a city gone to grass: cracked asphalt, grass and weeds up the cracks, broken concrete on the steep banks
float crack = 1.0 - smoothstep(0.0, 0.045, abs(fb(p.xz*0.21) - 0.5));
float crack2 = 1.0 - smoothstep(0.0, 0.035, abs(vn(p.xz*0.37 + 3.0) - 0.5));
scrub = mix(lin(vec3(0.35,0.34,0.31)), lin(vec3(0.44,0.42,0.38)), mid) * (0.82 + 0.3*fine);
scrub = mix(scrub, lin(vec3(0.4,0.36,0.28)), smoothstep(0.5, 0.75, fb(p.xz*0.13 + 9.0)) * 0.35);   // dust and leaf litter
scrub = mix(scrub, lin(vec3(0.28,0.37,0.18)), max(crack, crack2) * 0.85);
scrub = mix(scrub, lin(vec3(0.3,0.4,0.2)), smoothstep(0.5, 0.78, fb(p.xz*0.05)) * 0.7);
dirt = scrub;
#endif
#ifdef EMBER
// Hawaiian (art pass 1): warm grey-brown ash with wind ripples; fresh pahoehoe in glassy near-black lobes with ropes
// curving round them, dark seams at the lobe margins and gun-metal blue patches (it catches the sky: emberGloss);
// aa clinker, matte and rusting; red scoria; pale sinter and sulfur round the vents
vec4 s2 = mix(vec4(0.0), texture2D(uSurf2, clamp(st, 0.0, 1.0)), inTex);
float nearR = 1.0 - smoothstep(10.0, 40.0, camD);
vec3 ash = mix(lin(vec3(0.3,0.28,0.27)), lin(vec3(0.36,0.33,0.31)), mid) * (0.84 + 0.28*fine);
float rip = 0.5 + 0.5*sin(dot(p.xz, vec2(0.83, 0.56))*7.5 + fb(p.xz*0.2)*6.0);
ash *= 1.0 - 0.08*rip*nearR;
ash = mix(ash, lin(vec3(0.23,0.21,0.2)), smoothstep(0.55, 0.8, fb(p.xz*0.05 + 3.0))*0.45);
float lobe = fb(p.xz*0.32);
float ropes = 0.5 + 0.5*sin(lobe*72.0 + vn(p.xz*2.0)*1.5);
vec3 pah = mix(lin(vec3(0.07,0.07,0.08)), lin(vec3(0.15,0.15,0.17)), smoothstep(0.3, 0.7, vn(p.xz*0.9)));
pah *= 1.0 - 0.28*ropes*nearR;
float seam = 1.0 - smoothstep(0.0, 0.025, abs(fb(p.xz*0.11 + 7.0) - 0.5));
pah *= 1.0 - 0.55*seam;
pah = mix(pah, lin(vec3(0.24,0.26,0.36)), smoothstep(0.62, 0.9, vn(p.xz*0.45 + 5.0))*0.4);
float clink = vn(p.xz*2.6)*0.6 + vn(p.xz*6.0)*0.4;
vec3 aa = mix(lin(vec3(0.16,0.14,0.13)), lin(vec3(0.3,0.25,0.22)), clink) * (0.8 + 0.3*fine);
aa = mix(aa, lin(vec3(0.38,0.2,0.13)), smoothstep(0.55, 0.8, fb(p.xz*0.12 + 2.0))*0.5);
aa = mix(aa, lin(vec3(0.5,0.52,0.46)), smoothstep(0.72, 0.9, vn(p.xz*1.7 + 3.0))*0.25);   // pale lichen on the old rubble
vec3 cinder = mix(lin(vec3(0.29,0.16,0.13)), lin(vec3(0.38,0.21,0.16)), mid) * (0.8 + 0.3*fine) * (0.9 + 0.2*vn(p.xz*4.0));
vec3 pale = mix(lin(vec3(0.76,0.68,0.34)), lin(vec3(0.85,0.82,0.74)), smoothstep(0.6, 0.95, s2.b));
float isPah = smoothstep(0.6, 0.9, s2.r), isAa = smoothstep(0.25, 0.5, s2.r) * (1.0 - isPah);
scrub = ash;
scrub = mix(scrub, aa, isAa);
scrub = mix(scrub, pah, isPah);
scrub = mix(scrub, cinder, s2.g);
scrub = mix(scrub, pale * (0.85 + 0.2*fine), smoothstep(0.3, 0.7, s2.b));
dirt = scrub;
emberGloss = isPah * (1.0 - 0.5*ropes) * (1.0 - seam) * nearR;   // a glint close by only: far off, a glossy flow mirrored the low sun like water
#ifdef USE_COLOR
// the far mountain (ember-world.js): its paint comes in its vertex colours, the walls still get the benches below
scrub = mix(vColor.rgb, scrub, inTex); dirt = scrub;
#endif
emberHeat = s2.a;
grn = lin(vec3(0.4,0.57,0.26)) * (0.95 + 0.1*vn(p.xz*0.8)) * (0.97 + 0.06*fine);
#endif
#ifdef VALLEY
// a lost valley after rain: fern and horsetail meadow on the open floor, dark leaf litter under the jungle, wet
// mud by the swamp, grey river gravel. Inside the hole's box from uSurf2 (R jungle, G mud, B gravel, A rubble),
// beyond it from the world mesh's aW
vec4 s2 = inTex > 0.5 ? texture2D(uSurf2, clamp(st, 0.0, 1.0)) : vec4(vW4.xyz, 0.0);
// the meadow is ferns and horsetails, not grass: olive, a little grey, in clumps; new fronds lighter
vec3 meadow = mix(lin(vec3(0.27,0.33,0.16)), lin(vec3(0.34,0.39,0.2)), mid) * (0.78 + 0.38*fine);
meadow = mix(meadow, lin(vec3(0.42,0.44,0.22)), smoothstep(0.58, 0.82, fb(p.xz*0.04 + 2.0)) * 0.45);  // horsetail stands, paler
meadow = mix(meadow, lin(vec3(0.17,0.24,0.1)), smoothstep(0.5, 0.8, vn(p.xz*0.6)) * 0.5);             // fern clumps, dark between
meadow = mix(meadow, lin(vec3(0.5,0.52,0.26)), smoothstep(0.78, 0.95, vn(p.xz*2.3 + 1.0)) * 0.25 * (1.0 - smoothstep(30.0, 90.0, camD)));   // new growth
vec3 litter = mix(lin(vec3(0.15,0.2,0.09)), lin(vec3(0.24,0.2,0.12)), fb(p.xz*0.3)) * (0.8 + 0.3*fine);
vec3 mud = mix(lin(vec3(0.24,0.18,0.12)), lin(vec3(0.31,0.24,0.16)), mid) * (0.8 + 0.25*fine);
// the river's bars: pale quartz sand and gravel, red jasper pebbles through it
vec3 grav = mix(lin(vec3(0.66,0.6,0.5)), lin(vec3(0.8,0.74,0.62)), vn(p.xz*1.7)) * (0.85 + 0.2*fine);
grav = mix(grav, lin(vec3(0.5,0.24,0.18)), smoothstep(0.7, 0.9, vn(p.xz*5.0 + 3.0)) * 0.5 * (1.0 - smoothstep(25.0, 70.0, camD)));
scrub = meadow;
scrub = mix(scrub, litter, s2.r);
scrub = mix(scrub, mud, s2.g);
scrub = mix(scrub, grav, s2.b);
scrub = mix(scrub, lin(vec3(0.46,0.39,0.35)) * (0.8 + 0.3*fine), s2.a * 0.8);
// puddles in the low, flat spots of the meadow and the mud, close by: dark, mirroring the sky
{ float nat = (1.0 - sf.r) * (1.0 - sf.g) * (1.0 - smoothstep(0.1, 0.4, sf.b)) * (1.0 - smoothstep(0.6, 0.9, sf.a)) * (1.0 - s2.r) * (1.0 - s2.a) * (1.0 - s2.b);
  float pud = smoothstep(0.7, 0.74, fb(p.xz*0.3 + 5.0) + s2.g*0.1 - (1.0 - fb(p.xz*0.02 + 9.0))*0.25) * smoothstep(0.97, 0.995, vWN.y) * nat * (1.0 - smoothstep(60.0, 140.0, camD));
  scrub = mix(scrub, lin(vec3(0.1,0.09,0.07)), pud * 0.85);
  valWet = max(pud * 0.6, s2.g * 0.3 * smoothstep(0.92, 0.98, vWN.y) * nat); }
dirt = scrub;
#endif
#ifdef RING
// a garden colony: mown parkland lawn, the woods' dark floor, garden beds (clipped box and flowers), pale plaza
// paving. Inside the hole's box from uSurf2 (R woods, G garden, B plaza, A stone); beyond it from the world mesh's
// aW (z 1 plaza, 0.5 another hole's mown ground)
vec4 s2 = inTex > 0.5 ? texture2D(uSurf2, clamp(st, 0.0, 1.0)) : vec4(vW4.x, vW4.y, step(0.75, vW4.z), vW4.w);
float mownFar = inTex > 0.5 ? 0.0 : (1.0 - step(0.75, vW4.z)) * step(0.25, vW4.z);
vec3 lawn = mix(lin(vec3(0.3,0.46,0.18)), lin(vec3(0.36,0.52,0.21)), mid) * (0.86 + 0.24*fine);
lawn *= 0.95 + 0.05*step(0.5, fract(dot(p.xz, vec2(0.7071)) / 9.0));
vec3 woods = mix(lin(vec3(0.14,0.2,0.09)), lin(vec3(0.2,0.24,0.12)), fb(p.xz*0.3)) * (0.8 + 0.3*fine);
vec3 garden = mix(lin(vec3(0.22,0.38,0.14)), lin(vec3(0.3,0.44,0.18)), mid);
garden *= 0.85 + 0.25*fine;   // clipped garden lawn (beds and flowers wait for the art pass: as blotches they read as dirt)
vec2 tl = abs(fract(p.xz / 1.6) - 0.5);
vec3 plaza = lin(vec3(0.78,0.76,0.7)) * (0.9 + 0.1*vn(p.xz*0.5)) * (1.0 - 0.12*(1.0 - smoothstep(0.0, 0.03, min(tl.x, tl.y))));
vec3 mownC = mix(lin(vec3(0.33,0.52,0.18)), lin(vec3(0.38,0.56,0.2)), mid);
scrub = lawn;
scrub = mix(scrub, woods, s2.r);
scrub = mix(scrub, garden, s2.g);
scrub = mix(scrub, plaza, s2.b);
scrub = mix(scrub, mownC, mownFar);
dirt = scrub;
#endif
#ifdef KINGDOM
// the buried kingdom (blockout): firm wind-packed sand off the grass, warm gold, darker where the wind has scoured it,
// fine ripples close by; the fields along the river; pale limestone masonry. Inside the hole's box from uSurf2
// (R fields, G masonry, A rock); beyond it from the world mesh's aW (x fields, 0.5 another hole's grass; y masonry)
vec4 s2 = inTex > 0.5 ? texture2D(uSurf2, clamp(st, 0.0, 1.0)) : vec4(step(0.75, vW4.x), vW4.y, 0.0, 0.0);
float kMown = inTex > 0.5 ? 0.0 : (1.0 - step(0.75, vW4.x)) * step(0.25, vW4.x);
vec3 firm = mix(lin(vec3(0.74,0.57,0.35)), lin(vec3(0.82,0.65,0.42)), mid) * (0.9 + 0.14*fine);
firm = mix(firm, lin(vec3(0.64,0.48,0.3)), smoothstep(0.5, 0.78, fb(p.xz*0.035 + 4.0)) * 0.5);
firm *= 0.96 + 0.04*sin((p.x*0.94 + p.z*0.34)*5.5 + fb(p.xz*0.3)*5.0) * (1.0 - smoothstep(25.0, 90.0, camD));
// art pass 1: megaripples a metre or two apart in bands, a gravel lag where the wind has scoured it, fading far off
float kMega = sin((p.x*0.9 + p.z*0.42)*3.6 + fb(p.xz*0.05)*7.0) * smoothstep(0.35, 0.7, fb(p.xz*0.012 + 2.0));
firm *= 1.0 + 0.05*kMega*(1.0 - smoothstep(60.0, 240.0, camD));
firm = mix(firm, mix(lin(vec3(0.6,0.47,0.32)), lin(vec3(0.52,0.4,0.28)), vn(p.xz*1.7)), smoothstep(0.62, 0.8, fb(p.xz*0.02 + 11.0)) * 0.55);
vec3 crops = mix(lin(vec3(0.27,0.42,0.16)), lin(vec3(0.36,0.5,0.2)), step(0.5, fract(p.x/26.0 + 0.3*vn(p.xz*0.02)))) * (0.85 + 0.25*fine);
crops = mix(crops, lin(vec3(0.3,0.24,0.16)), step(0.72, vn(floor(p.xz/38.0))) * 0.7);
vec3 paving = mix(lin(vec3(0.68,0.58,0.42)), lin(vec3(0.75,0.65,0.48)), vn(floor(p.xz/2.4))) * (0.9 + 0.12*fine);
scrub = firm;
scrub = mix(scrub, crops, s2.r);
scrub = mix(scrub, paving, s2.g);
scrub = mix(scrub, mix(lin(vec3(0.33,0.5,0.19)), lin(vec3(0.39,0.56,0.22)), mid), kMown);
dirt = scrub;
#endif
#ifdef LINKS
// Wrecker's Reach (art pass 1): pale dune sand with wind ripples square to the sea wind (a long lit stoss and a
// short shaded lee close by, megaripples further out), damp and darker on the north faces; golden fescue with
// thrift showing pink in it; the beach darker the lower it lies, wet and shining where the tide has just left it, a
// broken wrack line of weed along its top; straw and shade under the tussocks; the wrecks' grey timber and stone.
// Inside the hole's box from uSurf2 (R beach, G under a tussock, B timber or stone, A the pots); beyond it from the
// world mesh's aW (x fescue, y beach, z another hole's mown ground, w stone)
vec4 s2 = inTex > 0.5 ? texture2D(uSurf2, clamp(st, 0.0, 1.0)) : vec4(vW4.y, 0.0, vW4.w, 0.0);
float lFes = inTex > 0.5 ? 0.0 : vW4.x, lMown = inTex > 0.5 ? 0.0 : vW4.z;
vec2 lwd = normalize(uLWind + vec2(1e-4)); float lwa = dot(p.xz, lwd), lwc = dot(p.xz, vec2(-lwd.y, lwd.x));
float nearR = 1.0 - smoothstep(18.0, 70.0, camD), midR = 1.0 - smoothstep(60.0, 280.0, camD);
float rp = fract(lwa * 1.6 + fb(vec2(lwa * 0.05, lwc * 0.12)) * 3.0 + sin(lwc * 0.35) * 0.3), rip = smoothstep(0.0, 0.72, rp) - smoothstep(0.72, 1.0, rp);
float mrp = fract(lwa * 0.21 + fb(vec2(lwa * 0.01, lwc * 0.03)) * 2.5), mrip = smoothstep(0.0, 0.75, mrp) - smoothstep(0.75, 1.0, mrp);
vec3 dune = mix(lin(vec3(0.74,0.68,0.54)), lin(vec3(0.82,0.76,0.61)), mid) * (0.9 + 0.14*fine);
dune *= 1.0 + (rip - 0.5) * 0.14 * nearR + (mrip - 0.5) * 0.09 * midR;
dune *= 1.0 - 0.13 * clamp(dot(vWN.xz, uLNorth) * 2.5, 0.0, 1.0);                                          // the north faces stay damp
float hgt = p.y - uLSea, damp = 1.0 - smoothstep(0.42, 0.8 + 0.18 * fb(p.xz * 0.06), hgt);
vec3 wetS = mix(lin(vec3(0.52,0.47,0.38)), lin(vec3(0.6,0.55,0.44)), mid) * (0.9 + 0.12*fine);
wetS = mix(wetS, mix(lin(vec3(0.3,0.28,0.23)), lin(vec3(0.36,0.33,0.27)), mid), damp);
float wrack = (1.0 - smoothstep(0.0, 0.1, abs(hgt - 1.1 - 0.22 * (fb(p.xz * 0.03) - 0.5)))) * smoothstep(0.36, 0.62, fb(p.xz * 0.45 + 3.0));
wetS = mix(wetS, mix(lin(vec3(0.1,0.085,0.06)), lin(vec3(0.24,0.21,0.11)), vn(p.xz * 3.0)), wrack * 0.85);
vec3 fesc = mix(lin(vec3(0.56,0.53,0.31)), lin(vec3(0.64,0.59,0.35)), mid) * (0.74 + 0.44*fine);
fesc = mix(fesc, lin(vec3(0.72,0.44,0.52)), smoothstep(0.8, 0.9, vn(p.xz * 0.9 + 5.0)) * 0.3 * midR);       // thrift in flower
vec3 straw = mix(lin(vec3(0.44,0.43,0.28)), lin(vec3(0.52,0.49,0.32)), mid) * (0.8 + 0.3*fine);
scrub = dune;
scrub = mix(scrub, fesc, lFes);
scrub = mix(scrub, wetS, s2.r);
linksWet = s2.r * damp * (1.0 - wrack);
scrub = mix(scrub, straw, s2.g * 0.75);
scrub = mix(scrub, mix(lin(vec3(0.34,0.33,0.31)), lin(vec3(0.46,0.45,0.42)), vn(p.xz*1.7)) * (0.85 + 0.2*fine), s2.b);
scrub = mix(scrub, mix(lin(vec3(0.4,0.5,0.22)), lin(vec3(0.45,0.54,0.25)), mid), lMown);
dirt = scrub;
#endif
#ifdef GROVE
// Eldergrove (blockout): the forest floor. Leaf litter (rust-brown needles, darker in the hollows, patches of moss),
// fern beds, moss (bright and soft), the meadow's grass, root and bark. Inside the hole's box from uSurf2 (R meadow,
// G root, B bark, A the water's edge); beyond it from the world mesh's aW (x fern, y moss 1 or the meadow 0.6, z
// another hole's mown ground, w root and bark)
vec4 s2 = inTex > 0.5 ? texture2D(uSurf2, clamp(st, 0.0, 1.0)) : vec4(step(0.3, vW4.y) * step(vW4.y, 0.7), 0.0, vW4.w, 0.0);
float gFern = inTex > 0.5 ? 0.0 : vW4.x, gMoss = inTex > 0.5 ? 0.0 : step(0.8, vW4.y), gMown = inTex > 0.5 ? 0.0 : vW4.z;
vec3 litter = mix(lin(vec3(0.36,0.24,0.15)), lin(vec3(0.46,0.31,0.19)), mid) * (0.78 + 0.4*fine);
litter = mix(litter, lin(vec3(0.27,0.2,0.13)), smoothstep(0.55, 0.8, fb(p.xz*0.08 + 3.0)) * 0.5);
litter = mix(litter, lin(vec3(0.33,0.37,0.16)), smoothstep(0.6, 0.85, fb(p.xz*0.05 + 7.0)) * 0.45);
// art pass 1: the duff of shed redwood needles close by (fine streaks laid every way, lighter fresh ones on darker
// old), twigs, and carpets of redwood sorrel (bright clover-green, its trefoils speckling the carpet's edge)
{ float nf = 1.0 - smoothstep(10.0, 45.0, camD);
  float nd = vn(vec2(p.x*7.0 + p.z*3.1, p.z*1.1 - p.x*0.6)) * 0.5 + vn(vec2(p.x*1.3 - p.z*5.2, p.z*6.4 + p.x*1.9)) * 0.5;
  litter *= mix(1.0, 0.72 + 0.55 * smoothstep(0.35, 0.8, nd), nf);
  litter = mix(litter, lin(vec3(0.56,0.36,0.22)), smoothstep(0.78, 0.92, vn(p.xz*9.0 + 4.0)) * 0.5 * nf);
  vec2 tc = floor(p.xz * 0.5), tf = fract(p.xz * 0.5) - 0.5; float ta = h21(tc) * 6.28, tw = h21(tc + 9.1);
  float td = abs(dot(tf, vec2(-sin(ta), cos(ta)))), tl = abs(dot(tf, vec2(cos(ta), sin(ta))));
  litter = mix(litter, lin(vec3(0.2,0.14,0.1)), step(0.62, tw) * (1.0 - smoothstep(0.012, 0.03, td)) * step(tl, 0.36) * nf);
  float sor = smoothstep(0.5, 0.64, fb(p.xz*0.045 + 11.0) + 0.12*(vn(p.xz*0.6) - 0.5));
  float tre = smoothstep(0.45, 0.7, vn(p.xz*6.0)) * (0.6 + 0.4*vn(p.xz*13.0 + 2.0));
  vec3 sorC = mix(lin(vec3(0.25,0.4,0.11)), lin(vec3(0.4,0.56,0.18)), tre) * (0.82 + 0.3*mid);
  float edge = smoothstep(0.0, 1.0, sor) * (1.0 - smoothstep(0.85, 1.0, sor));
  litter = mix(litter, sorC, max(sor - edge * (1.0 - tre) * 0.6, 0.0) * 0.9); }
vec3 fernC = mix(lin(vec3(0.2,0.33,0.12)), lin(vec3(0.27,0.4,0.15)), mid) * (0.7 + 0.5*fine);
vec3 mossC = mix(lin(vec3(0.33,0.45,0.13)), lin(vec3(0.42,0.52,0.17)), mid) * (0.85 + 0.25*fine);
vec3 meadowC = mix(lin(vec3(0.42,0.5,0.22)), lin(vec3(0.52,0.56,0.26)), mid) * (0.8 + 0.3*fine);
vec3 barkC = mix(lin(vec3(0.38,0.21,0.14)), lin(vec3(0.5,0.29,0.19)), vn(p.xz*0.7)) * (0.85 + 0.25*fine);
scrub = litter;
scrub = mix(scrub, fernC, gFern);
scrub = mix(scrub, mossC, gMoss);
scrub = mix(scrub, meadowC, s2.r);
scrub = mix(scrub, barkC, s2.g * 0.8);
scrub = mix(scrub, mossC * 0.8, s2.a);
scrub = mix(scrub, mix(lin(vec3(0.3,0.45,0.17)), lin(vec3(0.35,0.5,0.2)), mid), gMown);
dirt = scrub;
#endif
#ifdef CLOUD
// Cloudrest (blockout): mountain grass, juniper and rhododendron scrub, grey granite where the rock shows, the kerbs
// (rock and pines along every edge), the tea rows on the 8th, the courtyard's paving. Inside the hole's box from
// uSurf2 (R scrub, G tea, B paving, A kerb), beyond it from the world mesh's aW (x scrub, y tea, z another hole's
// mown ground, w rock)
vec4 s2 = inTex > 0.5 ? texture2D(uSurf2, clamp(st, 0.0, 1.0)) : vec4(vW4.x, vW4.y, 0.0, 0.0);
float cMown = inTex > 0.5 ? 0.0 : vW4.z;
vec3 grassC = mix(lin(vec3(0.34,0.44,0.2)), lin(vec3(0.43,0.5,0.25)), mid) * (0.8 + 0.34*fine);
grassC = mix(grassC, lin(vec3(0.5,0.5,0.3)), smoothstep(0.6, 0.85, fb(p.xz*0.03 + 4.0)) * 0.35);
grassC *= 0.8 + 0.4*vn(p.xz*1.9) * (0.6 + 0.4*vn(p.xz*6.3));   // tussocks close to (art pass 2: the hillsides were one smooth green)
grassC = mix(grassC, lin(vec3(0.19,0.27,0.14)), smoothstep(0.5, 0.68, fb(p.xz*0.045 + 9.0)) * 0.6);   // drifts of darker scrub
grassC = mix(grassC, lin(vec3(0.46,0.43,0.26)), smoothstep(0.62, 0.8, fb(p.xz*0.018 + 14.0)) * 0.4);   // and of dry, paler grass
vec3 scrubC = mix(lin(vec3(0.2,0.29,0.15)), lin(vec3(0.27,0.35,0.18)), mid) * (0.72 + 0.5*fine);
vec3 teaC = mix(lin(vec3(0.15,0.3,0.11)), lin(vec3(0.36,0.3,0.2)), smoothstep(0.55, 0.7, abs(fract(p.y/1.8) - 0.5)*2.0)) * (0.85 + 0.25*fine);   // rows of bushes along the contours, earth paths between
vec3 paveC = mix(lin(vec3(0.6,0.56,0.48)), lin(vec3(0.68,0.64,0.55)), step(0.5, fract(p.x*0.5)) * step(0.5, fract(p.z*0.5)) * 0.5 + 0.25*mid) * (0.9 + 0.12*fine);
vec3 graniteC = mix(lin(vec3(0.44,0.43,0.4)), lin(vec3(0.54,0.53,0.49)), vn(p.xz*0.9)) * (0.84 + 0.24*fine);
scrub = grassC;
scrub = mix(scrub, scrubC, s2.r);
scrub = mix(scrub, teaC, s2.g);
scrub = mix(scrub, paveC, s2.b);
scrub = mix(scrub, graniteC, max(s2.a, inTex > 0.5 ? 0.0 : vW4.w) * 0.85);
scrub = mix(scrub, mix(lin(vec3(0.3,0.47,0.17)), lin(vec3(0.35,0.52,0.2)), mid), cMown);
dirt = scrub;
#endif
#ifdef BAY
// Emerald Bay (blockout): salt grass, the jungle floor under the palms, white dry sand, darker wet sand, grey
// limestone. Inside the hole's box from uSurf2 (R jungle, G dry sand, B wet sand, A rock), beyond it from the world
// mesh's aW (x jungle, y sand: 1 dry, 0.5 wet; z another hole's mown ground, w rock)
vec4 s2 = inTex > 0.5 ? texture2D(uSurf2, clamp(st, 0.0, 1.0)) : vec4(vW4.x, step(0.75, vW4.y), step(0.25, vW4.y) * (1.0 - step(0.75, vW4.y)), vW4.w);
float bMown = inTex > 0.5 ? 0.0 : vW4.z;
vec3 saltC = mix(lin(vec3(0.42,0.5,0.24)), lin(vec3(0.52,0.56,0.3)), mid) * (0.8 + 0.34*fine);
// the jungle canopy (Phi Phi, Koh Hong): crowns 6-12 m across, dark in the gaps, sunlit ones yellow-green, darker stands
// read across a slope on steep ground (along it and up it), so the crowns don't smear down a face
float bJs = 1.0 - smoothstep(0.6, 0.72, vWN.y), bJu = mix(p.z, p.x, abs(vWN.z) / (abs(vWN.x) + abs(vWN.z) + 1e-4));
// triplanar: from above, and from the two sides, weighted by the normal (no mixing of coordinates, which swirls)
// under more than half a metre of the round's sea the water's colour covers everything (below), so the costly texture
// reads are skipped there: most of the screen is sea floor
bool bDeep = uBSea - p.y > 0.6;
vec3 jungC = lin(vec3(0.14, 0.24, 0.09));
if (!bDeep && (s2.r + s2.a > 0.004 || vWN.y < 0.68)) {   // and only where there is jungle or a slope steep enough to carry it
vec3 bTw = pow(abs(vWN), vec3(4.0)); bTw /= bTw.x + bTw.y + bTw.z;
vec3 bC1 = texture2D(uBCan, p.xz / 150.0).rgb * bTw.y + texture2D(uBCan, vec2(p.z, -p.y) / 150.0).rgb * bTw.x + texture2D(uBCan, vec2(p.x, -p.y) / 150.0).rgb * bTw.z;
vec3 bC2 = texture2D(uBCan, p.xz / 560.0 + 0.31).rgb * bTw.y + texture2D(uBCan, vec2(p.z, -p.y) / 560.0 + 0.31).rgb * bTw.x + texture2D(uBCan, vec2(p.x, -p.y) / 560.0 + 0.31).rgb * bTw.z;
jungC = lin(mix(bC1, bC2, 0.35)) * (0.62 + 0.24 * fb(p.xz*0.004 + 2.0));   // deep tropical greens, as in the photos
jungC = mix(jungC, jungC * vec3(0.8, 0.9, 0.85), smoothstep(0.55, 0.8, fb(p.xz*0.012 + 9.0)) * 0.6);   // darker stands
}
vec3 dryC = mix(lin(vec3(0.9,0.87,0.78)), lin(vec3(0.95,0.92,0.84)), mid) * (0.93 + 0.1*fine);
vec3 wetC = mix(lin(vec3(0.72,0.66,0.52)), lin(vec3(0.78,0.72,0.58)), mid) * (0.9 + 0.12*fine);
vec3 limeC = mix(lin(vec3(0.62,0.6,0.55)), lin(vec3(0.72,0.69,0.62)), vn(p.xz*0.9)) * (0.84 + 0.24*fine);
scrub = saltC;
scrub = mix(scrub, jungC, clamp(s2.r + s2.a, 0.0, 1.0));   // steep ground painted as rock is still jungle until the normal says it is a wall
scrub = mix(scrub, dryC, s2.g);
scrub = mix(scrub, wetC, s2.b);
scrub = mix(scrub, jungC, (1.0 - smoothstep(0.42, 0.66, vWN.y)) * max(s2.g, s2.b) * step(uBSea + 0.5, p.y));   // a steep face the coarse map paints as beach is the wall's jungle, not sand
scrub = mix(scrub, mix(lin(vec3(0.32,0.55,0.18)), lin(vec3(0.38,0.6,0.21)), mid), bMown);
dirt = scrub;
#endif
#endif
#ifdef ICE
// Rimeholm: snow and ice. uSurf: R packed snow (fairways, tees), G grass (green 1, its collar 0.5), B black sand,
// A rough (powder, 0.55); uSurf2: R lake ice, G bare rock, B powder bunker, A travertine
vec4 s2 = mix(vec4(0.0), texture2D(uSurf2, clamp(st, 0.0, 1.0)), inTex);
// the snow's shape: drifts tens of metres across and sastrugi (wind-carved ridges a few metres long, lined up
// with the wind), each with a face lit by the moon and a blue shadow behind it; glints close by
vec2 wd = normalize(uWind + vec2(1e-4)), mz = normalize(uMoon.xz + vec2(1e-4));
vec2 wp = vec2(dot(p.xz, wd), dot(p.xz, vec2(-wd.y, wd.x)));
float drift = fb(p.xz*0.045 + 3.0), dA = fb(p.xz*0.022 + 1.7), dB = fb((p.xz + mz*4.0)*0.022 + 1.7);
vec3 snowLit = lin(vec3(0.86,0.9,0.96)), snowShade = lin(vec3(0.5,0.6,0.78));
vec3 snow = mix(lin(vec3(0.8,0.85,0.93)), snowLit, drift) * (0.95 + 0.07*fine);
snow = mix(snow, snowShade, clamp((dA - dB)*9.0, 0.0, 1.0) * 0.55);                                      // the lee of each drift
snow = mix(snow, snowLit * 1.06, clamp((dB - dA)*9.0, 0.0, 1.0) * 0.35);
float nearS = 1.0 - smoothstep(30.0, 110.0, camD);
if (nearS > 0.0) {   // sastrugi only close by
float sa = vn(vec2(wp.x*0.3, wp.y*1.6)) + 0.5*vn(vec2(wp.x*0.7 + 3.0, wp.y*3.4)), sb = vn(vec2((wp.x*0.3) + dot(mz, wd)*0.12, wp.y*1.6 + dot(mz, vec2(-wd.y, wd.x))*0.9)) + 0.5*vn(vec2(wp.x*0.7 + 3.0 + dot(mz, wd)*0.28, wp.y*3.4 + dot(mz, vec2(-wd.y, wd.x))*1.9));
float ridge = smoothstep(0.55, 1.05, sa);
snow = mix(snow, snowShade, clamp((sa - sb)*2.2, 0.0, 1.0) * ridge * nearS * 0.75);                   // sastrugi
snow = mix(snow, snowLit * 1.1, clamp((sb - sa)*2.2, 0.0, 1.0) * ridge * nearS * 0.45);
}
snow = mix(snow, lin(vec3(0.68,0.77,0.9)), smoothstep(0.55, 0.85, fb(p.xz*0.012)) * 0.3);               // wind-scoured blue patches
float glint = step(0.9965, h21(floor(p.xz*9.0) + floor(dot(normalize(cameraPosition - p), vec3(3.1, 1.7, 2.3))*4.0))) * (1.0 - smoothstep(6.0, 28.0, camD));
snow += vec3(glint) * 0.9;
vec3 powderR = mix(lin(vec3(0.9,0.93,0.98)), lin(vec3(0.97,0.98,1.0)), mid) * (0.9 + 0.12*fine);         // soft rough: brighter, lumpier
vec3 packed = mix(lin(vec3(0.78,0.84,0.92)), lin(vec3(0.84,0.89,0.96)), stripe) * (0.95 + 0.06*mid);    // groomed fairway, mown in stripes
packed *= 0.96 + 0.05*step(0.5, fract(dot(p.xz, vec2(-uDir.y, uDir.x))*1.4));                            // the groomer's corduroy
vec3 col = snow;
col = mix(col, powderR, smoothstep(0.12, 0.5, sf.a) * (1.0 - smoothstep(0.75, 1.0, sf.a)));
col = mix(col, packed, sf.r);
vec3 collar = mix(lin(vec3(0.3,0.5,0.22)), lin(vec3(0.34,0.55,0.25)), mid) * (0.9 + 0.12*fine);
vec3 putt = lin(vec3(0.33,0.6,0.27)) * (0.95 + 0.1*vn(p.xz*0.8)) * (0.97 + 0.06*fine);
if (sf.g > 0.04 && sf.g < 0.47) {
vec3 moss = mix(lin(vec3(0.42,0.5,0.26)), lin(vec3(0.6,0.52,0.3)), fb(p.xz*0.4)) * (0.85 + 0.2*fine);   // warm moss round the greens and pools
col = mix(col, moss, smoothstep(0.08, 0.26, sf.g) * (1.0 - smoothstep(0.38, 0.46, sf.g)) * smoothstep(0.3, 0.6, fb(p.xz*0.9 + 4.0) + 0.25));
}
col = mix(col, collar, smoothstep(0.33, 0.46, sf.g)); col = mix(col, putt, smoothstep(0.6, 0.95, sf.g));
vec3 blacks = lin(vec3(0.13,0.12,0.12)) * (0.85 + 0.25*fine) * (0.95 + 0.05*sin(p.x*3.0 + p.z*1.7));
col = mix(col, blacks, smoothstep(0.35, 0.75, sf.b));
vec3 pwd = lin(vec3(0.97,0.98,1.0)) * (0.92 + 0.1*fine) * (0.96 + 0.04*sin(p.x*2.1 - p.z*2.7));
col = mix(col, pwd, smoothstep(0.35, 0.75, s2.b));
vec3 lakeI = mix(lin(vec3(0.16,0.26,0.36)), lin(vec3(0.3,0.44,0.56)), fb(p.xz*0.08)) ;
lakeI = mix(lakeI, lin(vec3(0.75,0.85,0.92)), (1.0 - smoothstep(0.0, 0.03, abs(fb(p.xz*0.07) - 0.5))) * 0.8);  // cracks in the ice
lakeI = mix(lakeI, snow, smoothstep(0.55, 0.8, fb(p.xz*0.05 + 7.0)) * 0.5);                             // snow drifted over it
col = mix(col, lakeI, s2.r);
vec3 trav = mix(lin(vec3(0.82,0.75,0.6)), lin(vec3(0.9,0.84,0.7)), mid) * (0.85 + 0.2*fine);
col = mix(col, trav, s2.a);
vec3 bare = mix(lin(vec3(0.2,0.2,0.22)), lin(vec3(0.3,0.3,0.32)), mid) * (0.8 + 0.3*fine);
col = mix(col, bare, s2.g);
// steep faces: blue glacial ice in layers half a metre to two metres thick, white near the top, deepening below;
// or black basalt in columns where the paint says rock (Svartifoss), snow on the ledges
float rw = max(vW4.w, 1.0 - smoothstep(0.5, 0.68, vWN.y));
if (rw > 0.003) {   // faces only: the column pattern is the costly part, so flat ground skips it
float band = fb(vec2(p.y*0.22, (p.x+p.z)*0.004)), layer = smoothstep(0.35, 0.5, abs(fract(p.y*0.55 + fb(p.xz*0.05)*1.5) - 0.5));
vec3 rock = mix(lin(vec3(0.3,0.5,0.68)), lin(vec3(0.6,0.76,0.86)), band) * (0.88 + 0.16*layer);
rock = mix(rock, lin(vec3(0.12,0.26,0.42)), smoothstep(0.5, 0.8, fb(vec2((p.x+p.z)*0.2, p.y*0.05))) * 0.6);
vec2 cq = p.xz*1.25, ci = floor(cq), cf = fract(cq); float c1 = 8.0, c2 = 8.0; vec2 cid = ci;
for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = vec2(h21(ci + g), h21(ci + g + 17.0)); float d = length(g + o - cf); if (d < c1) { c2 = c1; c1 = d; cid = ci + g; } else if (d < c2) c2 = d; }
float joint = 1.0 - smoothstep(0.02, 0.09, c2 - c1);
vec3 dark = mix(lin(vec3(0.1,0.1,0.11)), lin(vec3(0.2,0.2,0.22)), h21(cid)) * (0.85 + 0.25*fine);
dark *= 1.0 - 0.6*joint;
dark *= 0.9 + 0.12*step(0.93, fract(p.y*0.7 + h21(cid)*3.0));
rock = mix(rock, dark, smoothstep(0.25, 0.6, s2.g));
rock *= (0.85 + 0.2*fine);
col = mix(col, rock, rw);
}
diffuseColor.rgb = col;
#else
vec3 col = mix(scrub, dirt, 1.0 - step(uFloorY + 4.0, p.y));
// grass by length: rough (dry, tufted), first cut, then the mown surfaces
vec3 mrough = mix(lin(vec3(0.42,0.44,0.22)), lin(vec3(0.5,0.5,0.26)), mid) * (0.72 + 0.5*fine);
vec3 mcut = mix(lin(vec3(0.33,0.46,0.18)), lin(vec3(0.38,0.5,0.2)), mid) * (0.88 + 0.2*fine);
vec3 mfair = mix(lin(vec3(0.33,0.52,0.18)), lin(vec3(0.41,0.6,0.22)), stripe) * (0.9 + 0.18*mid) * (0.92 + 0.16*fine);
vec3 msand = lin(vec3(0.9,0.74,0.56)) * (0.9 + 0.14*fine) * (0.94 + 0.06*sin(p.x*3.0 + p.z*1.7));
#ifdef CAVE
// underground turf: no mower stripes, mossy and darker, so the lit pools of the green and the landing area
// glow and the rest falls away into the dark
mrough = mix(lin(vec3(0.2,0.25,0.12)), lin(vec3(0.27,0.3,0.15)), mid) * (0.7 + 0.5*fine);
mcut = mix(lin(vec3(0.23,0.32,0.13)), lin(vec3(0.27,0.36,0.15)), mid) * (0.85 + 0.25*fine);
mfair = mix(lin(vec3(0.25,0.38,0.14)), lin(vec3(0.3,0.42,0.16)), mid) * (0.9 + 0.2*fine);
#endif
#ifdef VALLEY
// pale river sand in the bunkers, grey sand and gravel in the waste and on the bars; lush, dark rough
msand = mix(lin(vec3(0.62,0.57,0.48)), lin(vec3(0.88,0.82,0.69)) * (0.94 + 0.06*sin(p.x*3.0 + p.z*1.7)), smoothstep(0.6, 0.9, sf.b)) * (0.9 + 0.14*fine);
// the expedition's mown grass: the only clean green in the valley, a shade brighter than the meadow but not lurid
mrough = mix(lin(vec3(0.27,0.36,0.15)), lin(vec3(0.33,0.41,0.18)), mid) * (0.74 + 0.42*fine);
mcut = mix(lin(vec3(0.32,0.44,0.18)), lin(vec3(0.37,0.49,0.2)), mid) * (0.88 + 0.2*fine);
mfair = mix(lin(vec3(0.38,0.51,0.21)), lin(vec3(0.45,0.58,0.25)), stripe) * (0.9 + 0.18*mid) * (0.92 + 0.16*fine);
grn = lin(vec3(0.43,0.6,0.27)) * (0.96 + 0.08*vn(p.xz*0.8)) * (0.97 + 0.06*fine);
#endif
#ifdef RING
// white sand; a soft, well-kept rough
msand = lin(vec3(0.93,0.9,0.82)) * (0.92 + 0.1*fine) * (0.95 + 0.05*sin(p.x*3.0 + p.z*1.7));
mrough = mix(lin(vec3(0.24,0.4,0.14)), lin(vec3(0.3,0.46,0.17)), mid) * (0.78 + 0.4*fine);
#endif
#if !defined(CAVE) && !defined(CITY) && !defined(EMBER) && !defined(VALLEY) && !defined(RING)
// Red Mesa: red silica sand in the bunkers, ripples in the washes
msand = mix(lin(vec3(0.8,0.5,0.33)), lin(vec3(0.86,0.6,0.42)), mid) * (0.9 + 0.14*fine) * (0.94 + 0.06*sin(p.x*3.0 + p.z*1.7));
#endif
#ifdef EMBER
// irrigated turf: the one soft green, a little muted; ash-grey sand by the greens, red scoria out in the fairways; the rough thin and dry on the black ground
mfair = mix(lin(vec3(0.36,0.47,0.2)), lin(vec3(0.43,0.54,0.24)), stripe) * (0.9 + 0.18*mid) * (0.92 + 0.16*fine);
mcut = mix(lin(vec3(0.32,0.41,0.18)), lin(vec3(0.36,0.45,0.2)), mid) * (0.88 + 0.2*fine);
msand = mix(lin(vec3(0.38,0.15,0.1)), lin(vec3(0.38,0.36,0.34)) * (0.94 + 0.06*sin(p.x*3.0 + p.z*1.7)), smoothstep(0.6, 0.9, sf.b)) * (0.9 + 0.14*fine);
mrough = mix(lin(vec3(0.3,0.31,0.17)), lin(vec3(0.38,0.36,0.2)), mid) * (0.7 + 0.5*fine);
mrough = mix(mrough, scrub, smoothstep(0.45, 0.75, fb(p.xz*0.5)) * 0.45);
#endif
#ifdef KINGDOM
// soft sand (bunkers, the Sand Sea): paler and yellower than the firm sand, rippled; the rough a dry halfa grass,
// thin, the sand showing through it
msand = mix(lin(vec3(0.9,0.78,0.52)), lin(vec3(0.95,0.85,0.6)), mid) * (0.92 + 0.1*fine) * (0.95 + 0.05*sin((p.x*0.94 + p.z*0.34)*3.2 + fb(p.xz*0.2)*6.0));
msand *= 1.0 - 0.16*smoothstep(0.08, 0.35, 1.0 - vWN.y);   // the steep slip faces darker
mrough = mix(lin(vec3(0.5,0.5,0.25)), lin(vec3(0.6,0.56,0.3)), mid) * (0.74 + 0.44*fine);
mrough = mix(mrough, scrub, smoothstep(0.5, 0.8, fb(p.xz*0.6)) * 0.5);
#endif
#ifdef LINKS
// firm links turf: fine fescue fairways, more gold than green, faint stripes; the dune sand and the pots pale; the
// rough a wispy golden fescue with sand showing through
mfair = mix(lin(vec3(0.47,0.52,0.25)), lin(vec3(0.51,0.55,0.28)), stripe * 0.45) * (0.9 + 0.16*mid) * (0.92 + 0.16*fine);
mfair = mix(mfair, lin(vec3(0.6,0.56,0.32)), smoothstep(0.5, 0.8, fb(p.xz*0.05 + 2.0)) * 0.45);
mcut = mix(lin(vec3(0.48,0.5,0.26)), lin(vec3(0.54,0.54,0.29)), mid) * (0.88 + 0.2*fine);
msand = mix(lin(vec3(0.74,0.68,0.54)), lin(vec3(0.81,0.75,0.6)), mid) * (0.92 + 0.1*fine);
mrough = mix(lin(vec3(0.56,0.53,0.31)), lin(vec3(0.66,0.6,0.36)), mid) * (0.74 + 0.44*fine);
mrough = mix(mrough, scrub, smoothstep(0.55, 0.85, fb(p.xz*0.7)) * 0.4);
#endif
#ifdef GROVE
// lush forest turf in the shade, faint stripes; moss as the first cut; fern as the rough (the meadow's grass where
// the paint says so); pale sand
mfair = mix(lin(vec3(0.27,0.45,0.15)), lin(vec3(0.33,0.52,0.18)), stripe * 0.6) * (0.9 + 0.18*mid) * (0.92 + 0.16*fine);
mcut = mossC;
mrough = mix(fernC, scrub, smoothstep(0.6, 0.85, fb(p.xz*0.5)) * 0.3);
mrough = mix(mrough, meadowC, s2.r);
msand = mix(lin(vec3(0.72,0.64,0.48)), lin(vec3(0.8,0.71,0.54)), mid) * (0.92 + 0.1*fine);
#endif
#ifdef CLOUD
// damp mountain turf, deep green, faint stripes; the rough mountain grass; white granite sand
mfair = mix(lin(vec3(0.27,0.43,0.17)), lin(vec3(0.32,0.49,0.2)), stripe * 0.55) * (0.9 + 0.18*mid) * (0.92 + 0.16*fine);
mcut = mix(lin(vec3(0.3,0.45,0.17)), lin(vec3(0.35,0.5,0.2)), mid);
mrough = mix(grassC, scrubC, smoothstep(0.6, 0.85, fb(p.xz*0.5)) * 0.25);
msand = mix(lin(vec3(0.78,0.75,0.68)), lin(vec3(0.85,0.82,0.74)), mid) * (0.92 + 0.1*fine);
#endif
#ifdef BAY
// bright tropical turf with stripes; the salt-grass rough; white coral sand in the bunkers
mfair = mix(lin(vec3(0.3,0.55,0.17)), lin(vec3(0.36,0.62,0.2)), stripe * 0.6) * (0.9 + 0.18*mid) * (0.92 + 0.16*fine);
mcut = mix(lin(vec3(0.33,0.52,0.19)), lin(vec3(0.38,0.56,0.22)), mid);
mrough = mix(saltC, jungC, smoothstep(0.6, 0.85, fb(p.xz*0.5)) * 0.2);
msand = mix(lin(vec3(0.93,0.9,0.82)), lin(vec3(0.97,0.95,0.88)), mid) * (0.94 + 0.08*fine);
#endif
col = mix(col, mrough, smoothstep(0.12, 0.5, sf.a));
col = mix(col, mcut, smoothstep(0.7, 0.95, sf.a));
col = mix(col, mfair, sf.r); col = mix(col, grn, sf.g);
#if defined(EMBER) || defined(VALLEY)
col = mix(col, msand, smoothstep(0.2, 0.42, sf.b));   // scoria (Emberfell) and gravel (the Lost Valley) are painted at half, sand full
#else
col = mix(col, msand, smoothstep(0.35, 0.75, sf.b));
#endif
// red sandstone: strata, pale bands and dark desert varnish down the faces
float band = fb(vec2(p.y*0.16, (p.x+p.z)*0.003));
float steep = 1.0 - abs(vWN.y);
#if !defined(CAVE) && !defined(CITY) && !defined(EMBER) && !defined(VALLEY) && !defined(RING) && !defined(KINGDOM) && !defined(LINKS) && !defined(GROVE) && !defined(CLOUD) && !defined(BAY)
// Navajo sandstone: rust to salmon in thick sets, pale bleached bands, fine cross-bedding inside each set,
// a harder pale caprock along the rim with a shadowed lip under it, and desert varnish streaking down from
// the pour-offs (strongest near the top, fading down the face, never a full-height stripe)
float setY = p.y*0.09 + fb(p.xz*0.004)*1.5;
vec3 rock = mix(lin(vec3(0.66,0.29,0.16)), lin(vec3(0.8,0.43,0.25)), band);
rock = mix(rock, lin(vec3(0.85,0.55,0.38)), smoothstep(0.55, 0.8, fb(vec2(setY*2.0, (p.x-p.z)*0.006))) * 0.6);
rock = mix(rock, lin(vec3(0.9,0.8,0.66)), smoothstep(0.7, 0.86, fb(vec2(p.y*0.35, (p.x+p.z)*0.004))) * 0.65);
float xb = abs(fract((p.y + (p.x*0.6 + p.z*0.8) * (0.35 + 0.25*sin(floor(setY)*2.7))) * 0.9) - 0.5);
rock *= 0.92 + 0.08*smoothstep(0.0, 0.12, xb);
float rimD = vDepth;
float cap = (1.0 - smoothstep(2.5, 5.5, rimD)) * step(0.5, vW4.w);
rock = mix(rock, lin(vec3(0.82,0.62,0.46)), cap * 0.75);
rock *= 1.0 - 0.35 * smoothstep(4.5, 6.0, rimD) * (1.0 - smoothstep(6.0, 9.0, rimD)) * step(0.5, vW4.w);
float pour = smoothstep(0.5, 0.82, fb(vec2((p.x+p.z)*0.16, 3.0)));
float runs = smoothstep(0.35, 0.75, fb(vec2((p.x+p.z)*0.55, p.y*0.015)));
float varnish = pour * runs * (1.0 - smoothstep(8.0, 30.0 + 40.0*pour, rimD)) * steep * step(0.5, vW4.w);
varnish = max(varnish, smoothstep(0.62, 0.85, fb(vec2((p.x+p.z)*0.3, p.y*0.02))) * steep * 0.45);
rock = mix(rock, lin(vec3(0.17,0.09,0.06)), varnish * 0.75);
rock *= (0.82 + 0.18*fine) * (0.92 + 0.08*strataLine(p.y));
rock *= 1.0 - 0.5*clamp(vOcc, 0.0, 1.0) + 0.1*clamp(-vOcc, 0.0, 1.0);   // the backs of bays sit in shade, the prows of buttresses catch the light
#else
vec3 rock = mix(lin(vec3(0.6,0.25,0.14)), lin(vec3(0.8,0.43,0.24)), band);
rock = mix(rock, lin(vec3(0.86,0.64,0.44)), smoothstep(0.6, 0.78, fb(vec2(p.y*0.45, (p.x-p.z)*0.008))) * 0.55);
float varnish = smoothstep(0.42, 0.78, fb(vec2((p.x+p.z)*0.22, p.y*0.012))) * steep;
rock = mix(rock, lin(vec3(0.2,0.1,0.07)), varnish * 0.7);
rock *= (0.8 + 0.2*fine) * (0.9 + 0.1*strataLine(p.y));
#endif
#ifdef CAVE
// limestone: grey, banded, with pale flowstone running down the faces
rock = mix(lin(vec3(0.42,0.4,0.37)), lin(vec3(0.58,0.55,0.5)), band);
rock = mix(rock, lin(vec3(0.78,0.72,0.6)), smoothstep(0.55, 0.8, fb(vec2((p.x+p.z)*0.25, p.y*0.02))) * steep * 0.6);
rock *= (0.8 + 0.2*fine) * (0.9 + 0.1*strataLine(p.y));
#endif
#ifdef EMBER
// the caldera's walls: stacked lava benches 3-10 m thick (the lake's history), each a shade of its own, now and then
// an oxidised red layer, a dark undercut at each bench's foot, and columns jointed down some benches
float bench = p.y*0.17 + fb(p.xz*0.008)*2.2, bi = floor(bench), bf = fract(bench), sheer = smoothstep(0.6, 0.85, steep);   // the benches show on sheer walls, not the cone's slopes
rock = mix(lin(vec3(0.2,0.185,0.18)), mix(lin(vec3(0.14,0.13,0.13)), lin(vec3(0.27,0.24,0.22)), h21(vec2(bi, 3.7))), sheer) * (0.8 + 0.3*fine);
rock = mix(rock, lin(vec3(0.32,0.19,0.14)), step(0.88, h21(vec2(bi, 9.1))) * 0.6 * sheer);
rock *= 1.0 - 0.3*sheer*(1.0 - smoothstep(0.0, 0.08, bf));
vec2 hz = normalize(vec2(-vWN.z, vWN.x) + vec2(1e-4)); float wu = dot(p.xz, hz)*1.3;
rock *= 1.0 - step(0.55, h21(vec2(bi, 1.3))) * 0.32 * sheer * smoothstep(0.36, 0.5, abs(fract(wu + h21(vec2(floor(wu), bi))*0.3) - 0.5));
rock = mix(rock, lin(vec3(0.42,0.4,0.36)), smoothstep(0.75, 0.92, vn(vec2(wu*0.6, p.y*0.4)))*0.18);   // pale sublimate streaks
#endif
#ifdef VALLEY
// the tepui's quartzite: horizontal beds 2-6 m thick, each its own shade, a shadowed undercut at each bed's foot;
// vertical joints every 10-30 m; the black crust of algae and cyanobacteria streaking down every water line and
// under every ledge, the rock's own pink-red where it's fresh, grey on the dry faces; moss on the ledges
vec2 hz = normalize(vec2(-vWN.z, vWN.x) + vec2(1e-4));
float wu = dot(p.xz, hz);
float sheer = smoothstep(0.45, 0.8, steep);
float bedC = p.y*0.17 + fb(p.xz*0.006)*1.2, bi = floor(bedC), bfr = fract(bedC);
float jt = wu*0.036 + h21(vec2(bi, 4.1))*0.6, ji = floor(jt), jf = fract(jt);
float joint = (1.0 - smoothstep(0.0, 0.035, min(jf, 1.0 - jf))) * sheer;
float under = (1.0 - smoothstep(0.0, 0.12, bfr)) * sheer;
float streakN = fb(vec2(wu*0.035, p.y*0.0025 + 1.3)) * 0.88 + vn(vec2(wu*0.1, p.y*0.005)) * 0.12;
float streakJ = 1.0 - smoothstep(0.0, 0.12, min(jf, 1.0 - jf));
float bshade = h21(vec2(bi, 3.7));
vec3 pinkR = mix(lin(vec3(0.58,0.39,0.33)), lin(vec3(0.64,0.44,0.37)), bshade);
vec3 greyR = mix(lin(vec3(0.52,0.5,0.48)), lin(vec3(0.58,0.56,0.53)), bshade);
float fresh = smoothstep(0.6, 0.78, fb(vec2(wu*0.012, p.y*0.012) + 7.0));
vec3 rbase = mix(greyR, pinkR, max(fresh, 0.35*sheer));
float detail = 1.0 - smoothstep(180.0, 420.0, camD);   // bed lines and joints fade out far off, where they'd only make a grid
float black = smoothstep(0.38, 0.62, streakN + (streakJ*0.25 + under*0.3)*detail - fresh*0.35) * sheer;
rock = mix(rbase, lin(vec3(0.075,0.072,0.07)), black * 0.9) * (0.9 + 0.15*fine);
rock = mix(rock, lin(vec3(0.7,0.68,0.62)), smoothstep(0.62, 0.85, fb(vec2(wu*0.08, p.y*0.06) + 2.0)) * (1.0 - black) * 0.3);   // pale lichen
rock *= 1.0 - (0.28*under + 0.18*joint) * detail;
float ledge = smoothstep(0.5, 0.8, vWN.y);
float rw0 = max(vW4.w, 1.0 - smoothstep(0.42, 0.62, vWN.y));
valWet = max(valWet, black * 0.35 * rw0 * (1.0 - smoothstep(60.0, 220.0, camD)));
rock = mix(rock, lin(vec3(0.2,0.3,0.11)) * (0.8 + 0.3*fine), ledge * smoothstep(0.35, 0.6, fb(p.xz*0.2 + p.y*0.1)) * 0.85);
#endif
#ifdef RING
// the terraces' retaining walls: pale limestone ashlar in courses
rock = mix(lin(vec3(0.72,0.69,0.62)), lin(vec3(0.82,0.79,0.72)), band) * (0.86 + 0.18*fine);
vec2 cw2 = vec2(dot(p.xz, normalize(vec2(-vWN.z, vWN.x) + vec2(1e-4))), p.y);
rock *= 1.0 - 0.16*(1.0 - smoothstep(0.0, 0.04, min(abs(fract(cw2.y/0.6) - 0.5), abs(fract(cw2.x/1.4 + 0.5*floor(cw2.y/0.6)) - 0.5))));
#endif
#ifdef KINGDOM
// the wadi's cliffs: tawny limestone in thick beds, paler bands, a shadowed foot to each bed; masonry (the pyramids'
// faces inside a hole's box, temple platforms) in pale courses
{ float bedK = p.y*0.19 + fb(p.xz*0.007)*1.3, bfK = fract(bedK), hb = h21(vec2(floor(bedK), 2.3));
rock = mix(lin(vec3(0.6,0.45,0.28)), lin(vec3(0.8,0.66,0.45)), hb) * (0.86 + 0.18*fine);   // deep ochre beds, some pale
rock = mix(rock, lin(vec3(0.86,0.76,0.58)), smoothstep(0.66, 0.86, band) * 0.4);
rock *= 1.0 - 0.38*(1.0 - smoothstep(0.0, 0.14, bfK)) * smoothstep(0.25, 0.6, steep);           // the shadowed undercut at each bed's foot
vec2 cwJ = vec2(dot(p.xz, normalize(vec2(-vWN.z, vWN.x) + vec2(1e-4))), p.y);
rock *= 1.0 - 0.25*smoothstep(0.86, 0.97, vn(vec2(cwJ.x*0.07, floor(bedK)*3.1))) * smoothstep(0.25, 0.6, steep);   // joints opening in the faces
vec3 blocksK = mix(lin(vec3(0.68,0.57,0.4)), lin(vec3(0.76,0.65,0.47)), h21(vec2(floor(p.y/1.4), 5.1))) * (0.9 + 0.12*fine);
blocksK *= 1.0 - 0.14*(1.0 - smoothstep(0.0, 0.08, fract(p.y/1.4)));
// desert varnish in streaks down from the rim, thin flint bands in the beds
{ vec2 cwK = vec2(dot(p.xz, normalize(vec2(-vWN.z, vWN.x) + vec2(1e-4))), p.y);
float varn = smoothstep(0.58, 0.82, vn(vec2(cwK.x*0.09, cwK.y*0.006))) * smoothstep(0.4, 0.75, steep);
rock = mix(rock, lin(vec3(0.36,0.26,0.17)), varn * 0.75);
rock *= 1.0 - 0.12*(1.0 - smoothstep(0.0, 0.035, abs(fract(p.y*0.62 + fb(p.xz*0.01)*0.8) - 0.5))) * smoothstep(0.4, 0.75, steep) * (1.0 - smoothstep(200.0, 600.0, camD)); }
rock = mix(rock, blocksK, s2.g); }
#endif
#ifdef LINKS
// a blowout's face: slumped sand, a little darker and damper than the dune top, with old root lines; stone grey;
// the pots' revetted faces: turf sods stacked in layers about 15 cm thick, dark soil between them
rock = mix(lin(vec3(0.68,0.62,0.49)), lin(vec3(0.76,0.7,0.56)), band) * (0.88 + 0.16*fine);
rock *= 1.0 - 0.1*(1.0 - smoothstep(0.0, 0.12, abs(fract(p.y*0.8 + fb(p.xz*0.2)) - 0.5)));
rock = mix(rock, mix(lin(vec3(0.4,0.39,0.37)), lin(vec3(0.5,0.49,0.46)), vn(p.xz*2.1)) * (0.85 + 0.2*fine), s2.b * (1.0 - s2.a));
float sodL = fract(p.y / 0.15 + fb(p.xz * 0.8) * 0.4);
vec3 sod = mix(lin(vec3(0.15,0.12,0.08)), mix(lin(vec3(0.34,0.36,0.17)), lin(vec3(0.48,0.46,0.24)), vn(p.xz * 4.0 + p.y * 3.0)), smoothstep(0.16, 0.3, sodL) * (1.0 - smoothstep(0.86, 0.98, sodL)));
rock = mix(rock, sod, smoothstep(0.15, 0.5, s2.a));
#endif
#ifdef GROVE
// banks of dark earth and old root; the fallen giant's flanks as furrowed bark
rock = mix(lin(vec3(0.3,0.23,0.16)), lin(vec3(0.38,0.29,0.2)), band) * (0.85 + 0.2*fine);
{ vec2 cwG = vec2(dot(p.xz, normalize(vec2(-vWN.z, vWN.x) + vec2(1e-4))), p.y);
rock = mix(rock, barkC * (0.8 + 0.3*smoothstep(0.3, 0.7, vn(vec2(cwG.x*0.9, cwG.y*0.04)))), s2.b); }
#endif
#ifdef CLOUD
// buff stone cliffs (art pass 1, Rhys's pick: his cliff-temple pictures): tall slabs between vertical joints that
// wander, each a shade of its own; ledges every 12-20 m with a shadowed lip and a band of moss on top; dark water
// streaks running down from each ledge and joint; pale lichen on dry faces; wetter and darker toward the mist. The
// fine joints fade with distance so far walls don't turn to a grid
{ vec2 nC = abs(vWN.xz) + vec2(1e-4); nC *= nC; nC *= nC; float wZ = nC.y / (nC.x + nC.y);   // facing z: the wall runs along x
vec3 rA = vec3(0.0), rB = vec3(0.0); float lA = 0.0, lB = 0.0;
bool cRk = vW4.w > 0.0 || vWN.y < 0.95;   // level grass never shows the stone: don't work it out there
if (cRk && wZ > 0.02) rA = cloudStone(p.x, p, camD, lA);
if (cRk && wZ < 0.98) rB = cloudStone(p.z, p, camD, lB);
rock = rA * wZ + rB * (1.0 - wZ); float mossK = mix(lB, lA, wZ);
rock = mix(rock, mix(lin(vec3(0.24,0.33,0.15)), lin(vec3(0.31,0.4,0.18)), fine), max(mossK, smoothstep(0.55, 0.85, vWN.y)) * 0.85);       // moss on the ledges and any flatter shelf
rock = mix(rock, mix(lin(vec3(0.2,0.3,0.13)), lin(vec3(0.3,0.4,0.17)), fine), (1.0 - smoothstep(0.0, 1.2 + 9.0*vn(vec2((p.x + p.z)*0.16, 3.0))*vn(vec2((p.x - p.z)*0.03, 8.0)), vDepth)) * step(0.5, vW4.w) * 0.88);   // grass over the lip
rock = mix(rock, rock * vec3(0.8, 0.8, 0.78), 1.0 - smoothstep(uCMist + 10.0, uCMist + 90.0, p.y));
rock *= mix(0.62, 1.0, smoothstep(0.0, 6.0 + 30.0*vn(vec2((p.x + p.z)*0.07, 5.0)), vDepth) + (1.0 - step(0.5, vW4.w))); }   // darker, damper stone hanging under the lip                                // wetter toward the mist
#endif
#ifdef BAY
// karst limestone (Koh Hong, Phi Phi Leh): cream and pale grey walls, orange stains, long black streaks hanging from
// the lips, a dark notch at the waterline. Read along the wall (x or z, blended by its facing) against height, so a
// streak runs straight down whichever way the wall faces
float bwx = abs(vWN.z) / (abs(vWN.x) + abs(vWN.z) + 1e-4), bu = mix(p.z, p.x, bwx);
bool bDeepR = uBSea - p.y > 0.6;
if (!bDeepR && vWN.y < 0.36) {   // the rock only shows on faces steeper than about 70 degrees (rw below)
// the painted limestone (bay-world.js), 64 m a repeat up close and 240 m for the large stains and streaks
vec2 bwt = pow(abs(vWN.xz), vec2(4.0)); bwt /= bwt.x + bwt.y + 1e-5;
vec3 bR1 = texture2D(uBRock, vec2(p.z, -p.y) / 64.0).rgb * bwt.x + texture2D(uBRock, vec2(p.x, -p.y) / 64.0).rgb * bwt.y;
vec3 bR2 = texture2D(uBRock, vec2(p.z, -p.y) / 240.0 + 0.27).rgb * bwt.x + texture2D(uBRock, vec2(p.x, -p.y) / 240.0 + 0.27).rgb * bwt.y;
rock = lin(bR1) * 0.6 + lin(bR2) * 0.55;
rock *= 0.85;
// close to: bedding ledges every few metres, pitting and knobs, shade under the overhangs
float bNear = 1.0 - smoothstep(60.0, 220.0, camD);
rock *= mix(1.0, 0.82 + 0.3 * fb(vec2(bu*1.3, p.y*1.3) + 5.0), bNear * 0.6);
rock *= (0.86 + 0.24*fine) * (0.92 + 0.16*fb(vec2(bu*0.25, p.y*0.02)));
rock = mix(rock, lin(vec3(0.11,0.12,0.1)), (1.0 - smoothstep(1.2, 3.6, p.y - uBSea)) * step(-1.0, p.y - uBSea));
}
#endif
#ifdef CITY
rock = mix(lin(vec3(0.34,0.33,0.31)), lin(vec3(0.44,0.43,0.4)), band) * (0.8 + 0.25*fine);
rock = mix(rock, lin(vec3(0.27,0.34,0.18)), smoothstep(0.45, 0.72, fb(p.xz*0.3 + p.y*0.2)) * 0.65);
#endif
float rw = max(vW4.w, 1.0 - smoothstep(0.42, 0.62, vWN.y));
#ifdef CLOUD
rw = max(rw, 1.0 - smoothstep(0.5, 0.8, vWN.y + (fb(p.xz*0.07 + 31.0) - 0.5)*0.3));   // the gorge's walls: stone from about 37 degrees, its edge broken up (on the coarse far ground it followed the triangles in zig-zags)
#endif
#ifdef BAY
// the karst: bare from about 63 degrees; between that and sheer, jungle hangs on in patches (more on the gentler
// faces), so walls read as streaked stone broken by green, as in the photos
{ float bSteep = 1.0 - smoothstep(0.16, 0.34, vWN.y), bVeg = smoothstep(0.44, 0.6, fb(vec2(bu*0.018, p.y*0.03) + 5.0));
  rw = bSteep * (1.0 - bVeg * mix(0.3, 0.95, smoothstep(0.06, 0.22, vWN.y))); }
#endif
#ifdef LINKS
rw = max(rw, smoothstep(0.15, 0.5, s2.a) * (1.0 - smoothstep(0.6, 0.86, vWN.y)));   // a pot's face, a little less steep than a blowout's
#endif
#ifdef KINGDOM
rw = max(rw, max(s2.a, (1.0 - smoothstep(0.55, 0.78, vWN.y)) * (1.0 - s2.g)));   // the wadi's walls: painted rock, and any face steeper than about 40 degrees
#endif
col = mix(col, rock, rw);
#ifdef BAY
// under the sea (the round's tide): white sand seen through clear water, turquoise in the shallows going to deep blue
{ float dep = uBSea - p.y;
vec3 seaC = mix(lin(vec3(0.3,0.72,0.66)), lin(vec3(0.04,0.58,0.58)), smoothstep(0.2, 1.8, dep));
seaC = mix(seaC, lin(vec3(0.0,0.4,0.5)), smoothstep(2.0, 6.0, dep));
seaC = mix(seaC, lin(vec3(0.0,0.14,0.36)), smoothstep(7.0, 18.0, dep));
col = mix(col, seaC * (0.92 + 0.12*fine), smoothstep(-0.02, 0.5, dep)); }
#endif
#ifdef CLOUD
col = mix(col, lin(vec3(0.9,0.88,0.85)), smoothstep(uCMist + 26.0, uCMist - 1.0, p.y) * 0.92);   // the stone and grass fade into the sea of clouds at the cliff's foot
#endif
#ifdef KINGDOM
// heat shimmer (art pass 1): within a degree of the horizon, far off, the ground mirrors the sky and wavers
{ float kE = (cameraPosition.y - p.y) / max(camD, 1.0);
float kM = smoothstep(800.0, 2600.0, camD) * (1.0 - smoothstep(0.004, 0.016, kE)) * step(0.0, kE + 0.004);
float kW = 0.55 + 0.45*sin(uKTime*1.3 + p.x*0.011 + p.z*0.007 + vn(p.xz*0.003)*8.0) * vn(vec2(p.x*0.004 + uKTime*0.12, p.z*0.004));
col = mix(col, uKSky, kM * kW * 0.8); }
#endif
diffuseColor.rgb = col;
#endif
#else
vec3 col = rough;
#ifdef PAINT
// a shaped sky course: surfaces from the hole's paint texture (first cut a shade lighter than rough)
vec2 st = (p.xz - uSurfMin) / uSurfSize;
float inTex = step(0.0, st.x) * step(st.x, 1.0) * step(0.0, st.y) * step(st.y, 1.0);
vec4 sf = mix(vec4(0.0), texture2D(uSurf, clamp(st, 0.0, 1.0)), inTex);
vec3 cut = mix(lin(vec3(0.26,0.43,0.16)), lin(vec3(0.32,0.48,0.19)), mid) * (0.88 + 0.2*fine);
col = mix(col, cut, smoothstep(0.7, 0.95, sf.a) * (1.0 - sf.r));
col = mix(col, fair, sf.r); col = mix(col, grn, sf.g); col = mix(col, sand, smoothstep(0.35, 0.75, sf.b));
#else
col = mix(col, fair, vW4.x);
col = mix(col, grn, vW4.y);
col = mix(col, sand, vW4.z);
#endif
// rock: pale sandstone with vertical water streaks, strata and moss on ledges
float ang = atan(p.z, p.x);
float streak = fb(vec2(p.x*0.35 + p.z*0.35, p.y*0.02));
float strata = 0.5 + 0.5*sin(p.y*0.45 + fb(p.xz*0.05)*6.0);
vec3 rock = mix(lin(vec3(0.8,0.74,0.63)), lin(vec3(0.6,0.55,0.47)), streak);
rock = mix(rock, lin(vec3(0.85,0.7,0.5)), smoothstep(0.45, 0.8, fb(vec2(p.y*0.07, (p.x+p.z)*0.002))) * 0.6);   // amber bands
rock *= 0.86 + 0.14*strata;
float frac = 1.0 - smoothstep(0.0, 0.035, abs(fb(vec2(ang*7.0 + p.y*0.004, 1.3)) - 0.5));                    // vertical fractures
rock *= 1.0 - 0.45*frac;
rock = mix(rock, lin(vec3(0.3,0.27,0.24)), smoothstep(0.55, 0.75, fb(vec2(p.x*0.9+p.z*0.9, p.y*0.015))) * 0.6);
float moss = clamp(smoothstep(0.35, 0.75, vWN.y) + (1.0 - smoothstep(1.5, 7.0, vDepth)) * 0.9, 0.0, 1.0) * smoothstep(0.35, 0.6, fb(p.xz*0.3 + p.y*0.2));
moss = max(moss, 1.0 - smoothstep(0.5, 3.0, vDepth));
rock = mix(rock, lin(vec3(0.24,0.36,0.15)) * (0.8+0.4*fine), moss);
rock *= mix(1.0, 0.42, smoothstep(10.0, 140.0, vDepth));
col = mix(col, rock, vW4.w);
diffuseColor.rgb = col;
#endif
`);
};

/* ---------- island mesh ---------- */
function buildIsland(I, detail, group, trees) {
  const N = detail.seg;
  let rings = [0, 0.08, 0.17, 0.27, 0.38, 0.5, 0.6, 0.7, 0.78, 0.85, 0.9, 0.94, 0.97, 0.99, 1];
  if (MESA && Math.max(I.rx, I.rz) > 45) { const n = Math.min(40, Math.round(Math.max(I.rx, I.rz) / 6)); rings = Array.from({ length: n }, (_, i) => Math.pow(i / (n - 1), 0.8)).filter(r => r < 0.95).concat([0.97, 0.99, 1]); }
  if (MESA) return buildMesa(I, N, rings, group, trees);
  const K = detail.side;
  const D = I.depth;
  const rows = rings.length + K;
  const pos = new Float32Array((N + 1) * rows * 3), aW = new Float32Array((N + 1) * rows * 4), aD = new Float32Array((N + 1) * rows);
  const R = rng(I.seed * 977 + 13);
  const lean = [(R() - 0.5) * 0.25, (R() - 0.5) * 0.25];
  let vi = 0;
  const rimY = [];
  for (let j = 0; j <= N; j++) {
    const th = (j / N) * Math.PI * 2;
    const e = edgeRadius(I, th);
    let ry = 0;
    for (let r = 0; r < rings.length; r++) {
      const s = rings[r] * 0.999;
      const x = I.x + (e.x - I.x) * s, z = I.z + (e.z - I.z) * s;
      const f = islandF(I, x, z);
      let y = islandH(I, x, z, Math.min(f, 1));
      if (SHAPED && I.playable && T.topAt(x, z)?.I === I) { const g = T.groundAt(x, z); if (g !== null) y = s < 0.96 ? g - 1.5 : g; }
      if (I.dome) y += I.dome * (1 - s * s);
      pos.set([x, y, z], vi * 3);
      const sf = I.playable ? surfaceAt(x, z) : 'rough';
      aW.set([sf === 'fairway' || sf === 'tee' ? 1 : 0, sf === 'green' ? 1 : 0, sf === 'sand' ? 1 : 0, 0], vi * 4);
      aD[vi] = 0; vi++; ry = y;
    }
    rimY[j] = ry;
    // underside: tapered, fluted columns
    const arc = th * Math.max(I.rx, I.rz);
    for (let k = 1; k <= K; k++) {
      const t = Math.pow(k / K, 1.35), d = t * D;
      let taper = Math.pow(Math.max(0, 1 - t), 0.75);
      if (I.form === 'pillar') taper = t < 0.82 ? 1 - 0.14 * t : (1 - 0.115) * Math.pow(Math.max(0, (1 - t) / 0.18), 0.6);   // sheer sides, rounded off at the foot
      else if (I.form === 'stepped') { const st = Math.min(3, Math.floor(t * 4)); taper = Math.max(0, (1 - st * 0.22) * (1 - 0.1 * (t * 4 - st)) * (t > 0.9 ? (1 - t) / 0.1 : 1)); } // benches
      if (k === 1) taper = 1.035;
      const flute = 1 + 0.16 * (fbm(arc / 9 + I.seed, d / 45) - 0.5) * 2 + 0.06 * Math.sin(d * 0.12 + th * 5 + I.seed);
      const sc = taper * (k === 1 ? 1 : flute);
      const cx = I.x + lean[0] * d, cz = I.z + lean[1] * d;
      const x = cx + (e.x - I.x) * sc, z = cz + (e.z - I.z) * sc;
      pos.set([x, ry - d - (k === 1 ? 0.8 : 0), z], vi * 3);
      aW.set([0, 0, 0, 1], vi * 4); aD[vi] = d + (k === 1 ? 0.8 : 0); vi++;
    }
  }
  const idx = [];
  for (let j = 0; j < N; j++) for (let r = 0; r < rows - 1; r++) {
    const a = j * rows + r, b = (j + 1) * rows + r, c = a + 1, d = b + 1;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aW', new THREE.BufferAttribute(aW, 4));
  geo.setAttribute('aDepth', new THREE.BufferAttribute(aD, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, islandMat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData.island = I;
  group.add(mesh);
  // hanging vines + moss strands from the rim
  const vines = [], nV = Math.round(N * 0.45);
  for (let i = 0; i < nV; i++) {
    const th = R() * Math.PI * 2, e = edgeRadius(I, th), j = Math.round(th / (Math.PI * 2) * N);
    const len = 3 + R() * R() * 22, ox = (e.x - I.x), oz = (e.z - I.z), ol = Math.hypot(ox, oz) || 1;
    const x0 = e.x + ox / ol * 0.6, z0 = e.z + oz / ol * 0.6, y0 = rimY[j] - 0.6;
    const sway = (R() - 0.5) * 1.2;
    vines.push(x0, y0, z0, x0 + ox / ol * 0.4 + sway * 0.5, y0 - len * 0.5, z0 + oz / ol * 0.4, x0 + ox / ol * 0.4 + sway * 0.5, y0 - len * 0.5, z0 + oz / ol * 0.4, x0 + ox / ol * 0.2 + sway, y0 - len, z0 + oz / ol * 0.2);
  }
  const vg = new THREE.BufferGeometry(); vg.setAttribute('position', new THREE.Float32BufferAttribute(vines, 3));
  group.add(new THREE.LineSegments(vg, vineMat));
  // waterfalls
  for (const th of I.falls || []) group.add(makeFall(I, th));
  // trees on rough ground
  const want = I.trees ?? (I.kind === 'rough' ? 4 : I.playable ? 5 : Math.round(I.rx * I.rz / 140));
  let placed = 0;
  for (let t = 0; t < want * 12 && placed < want; t++) {
    const th = R() * Math.PI * 2, s = 0.35 + R() * 0.55, e = edgeRadius(I, th);
    const x = I.x + (e.x - I.x) * s, z = I.z + (e.z - I.z) * s;
    if (I.playable && surfaceAt(x, z) !== 'rough') continue;
    if (I.playable && I.kind !== 'rough' && islandF(I, x, z) < 0.86) continue;
    if (I.kind === 'tee' && Object.values(HOLE.tees || { t: HOLE.tee }).some(t => Math.hypot(x - t[0], z - t[1]) < 12 || (Math.abs(x - t[0]) < 10 && z > t[1] - 4))) continue; // keep the tees and the camera behind them clear
    trees.push({ x, y: (SHAPED && I.playable ? T.groundAt(x, z) : null) ?? groundAt2(I, x, z), z, s: (I.playable ? 0.9 : 1.2) + R() * 0.8, type: R() < 0.62 ? 'pine' : 'oak', r: R() });
    placed++;
  }
}
const groundAt2 = (I, x, z) => islandH(I, x, z, Math.min(1, islandF(I, x, z)));
// Red Mesa: a top like the Aerie's, then cliff walls straight down to the canyon floor, with
// ledges where the strata step and a talus skirt at the foot
// the hole's playing surface (a finer grid, see mesa-world.js) covers island tops inside this box
let playBox = null;
const LEVELS = MESA && !CAVE && !FIELD; // Red Mesa: the playfield draws each cliff's levels to the island's outline
const inBox = (x, z) => playBox && x > playBox.x0 && x < playBox.x1 && z > playBox.z0 && z < playBox.z1;
// Emberfell's far mountain: the ground shader with its paint from vertex colours (the caldera walls get their lava benches)
const emberFarMat = EMBER ? (() => { const m = islandMat.clone(); m.vertexColors = true; m.onBeforeCompile = sh => { islandMat.onBeforeCompile(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', ''); }; m.customProgramCacheKey = () => 'emberFar'; return m; })() : null;
const playMat = islandMat.clone(); playMat.onBeforeCompile = islandMat.onBeforeCompile; playMat.polygonOffset = true; playMat.polygonOffsetFactor = -1; playMat.polygonOffsetUnits = -2;
function buildMesa(I, N, rings, group, trees) {
  const K = LAYERS ? (I.ragged ? (coarse ? 9 : 11) : coarse ? 14 : 18) : coarse ? 9 : 12, rows = rings.length + K;   // the hole's own walls get the fine rows
  const pos = new Float32Array((N + 1) * rows * 3), aW = new Float32Array((N + 1) * rows * 4), aD = new Float32Array((N + 1) * rows);
  const R = rng(I.seed * 977 + 13), RT = rng(I.seed * 131 + 7); // RT: talus only, so the trees (which play) keep their places
  // how far each column of the wall sits back from its neighbours either side (the back of a bay) or stands out past them
  const aO = new Float32Array((N + 1) * rows), rimR = Array.from({ length: N }, (_, j) => { const e = edgeRadius(I, j / N * Math.PI * 2); return Math.hypot(e.x - I.x, e.z - I.z); });
  const sp = Math.max(1, Math.round(N * 12 / (Math.PI * (I.rx + I.rz)))), occAt = j => { const g = q => rimR[((j + q) % N + N) % N]; return Math.max(-1, Math.min(1, ((g(-sp) + g(sp)) * 0.3 + (g(-2 * sp) + g(2 * sp)) * 0.2 - g(0)) / 7)); };
  let vi = 0;
  for (let j = 0; j <= N; j++) {
    const th = (j / N) * Math.PI * 2, e0 = edgeRadius(I, th);
    // the far mesas and buttes: a ragged rim (bays, points, a spall here and there), never a ruled line
    const e = I.ragged ? (() => { const k = 1 + (fbm(th * 3.2 + I.seed, 0.5) - 0.5) * 0.22 + (fbm(th * 11 + I.seed * 2, 1.7) - 0.5) * 0.09; return { x: I.x + (e0.x - I.x) * k, z: I.z + (e0.z - I.z) * k }; })() : e0;
    let ry = 0;
    for (const rr of rings) {
      const sc = rr * 0.999, x = I.x + (e.x - I.x) * sc, z = I.z + (e.z - I.z) * sc;
      let y = islandH(I, x, z, Math.min(islandF(I, x, z), 1));
      if (CAVE) { const g = T.groundAt(x, z); if (g !== null && y > g) y = g; } // terraces lower the ground: the rim comes down with it
      // Red Mesa: inside the play box the playfield draws the top and ends on this outline at the shaped
      // ground's height (ramps, greens, tilts), so the wall's top edge takes that height too
      // (where another island's ground lies over this rim, the wall stays under it: a neck joining two mesas)
      else if (LEVELS && rr === 1 && inBox(x, z)) { const g = T.groundAt(x, z); if (g !== null) y = T.topAt(x, z)?.I === I ? g : Math.min(y, g - 0.3); }
      pos.set([x, y, z], vi * 3); aW.set([0, 0, 0, 0], vi * 4); aD[vi] = 0; vi++; ry = y;
    }
    const ox = e.x - I.x, oz = e.z - I.z, ol = Math.hypot(ox, oz) || 1, nx = ox / ol, nz = oz / ol;
    const fx = e.x + nx * 5, fz = e.z + nz * 5;
    let bottom = T.floor ? (T.inGorge(fx, fz) ? T.floor.y - 120 : T.floorShape(fx, fz)) : I.top - I.depth;
    if (bottom === null || bottom > ry - 0.5) bottom = ry - 1.5;
    const H = ry - bottom, pad = H < 4, talus = Math.min(10, H * 0.16), arc = (j === N ? 0 : th) * Math.max(I.rx, I.rz);   // the last column is the first again: no seam
    for (let k = 1; k <= K; k++) {
      const t = k / K, y = pad ? ry - (H + 1.5) * t : ry - 0.6 - (H + 1.2) * Math.pow(t, 1.1);
      let off = pad ? t * 1.5 : (fbm(arc / 14 + I.seed, y / 7) - 0.5) * 3.2 + (k === 1 ? 0.3 : 0);
      if (!pad && t > 0.75) off += Math.pow((t - 0.75) / 0.25, 1.6) * talus;
      if (LAYERS && !pad) off += ML.wallRelief(I, arc, t, H);   // the trial: beds that step out, flutes and bays, a scree skirt on the far ones
      pos.set([e.x + nx * off, y, e.z + nz * off], vi * 3);
      aW.set([0, 0, 0, pad ? 0 : 1], vi * 4); aD[vi] = ry - y; if (LAYERS && !pad) aO[vi] = occAt(j) * Math.min(1, t * 3); vi++;
    }
    // Red Mesa: blocks fallen from the face, heaped at the foot (scenery; the ground there is native)
    if (talusPts && !pad && H > 6 && bottom > (T.floor ? T.floor.y - 60 : -1e9) && RT() < (I.ragged ? 0.35 : 0.8)) {
      const n = 1 + Math.floor(RT() * Math.min(4, H / 10));
      for (let q = 0; q < n; q++) { const d = talus + 1 + RT() * (4 + H * 0.12), s = 0.5 + Math.pow(RT(), 2) * Math.min(3.2, H * 0.05) * (I.ragged ? 2.5 : 1);
        const x = e.x + nx * d + (RT() - 0.5) * 6, z = e.z + nz * d + (RT() - 0.5) * 6, g = I.ragged ? bottom : T.groundAt(x, z);
        if (g !== null && g < ry - 3 && (I.ragged || (surfaceAt(x, z) === 'desert' && T.fairwayD(x, z) > 10 + s * 2))) talusPts.push([x, g, z, s, RT()]); } // only on native ground, clear of the short grass
    }
  }
  const idx = [], inPlay = i => playBox && I.playable && pos[i * 3] > playBox.x0 + 3 && pos[i * 3] < playBox.x1 - 3 && pos[i * 3 + 2] > playBox.z0 + 3 && pos[i * 3 + 2] < playBox.z1 - 3;
  for (let j = 0; j < N; j++) for (let r = 0; r < rows - 1; r++) {
    const a = j * rows + r, b = (j + 1) * rows + r;
    if (r < rings.length - 1 && inPlay(a) && inPlay(b) && inPlay(a + 1) && inPlay(b + 1)) continue; // the playfield draws this top
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aW', new THREE.BufferAttribute(aW, 4)); geo.setAttribute('aDepth', new THREE.BufferAttribute(aD, 1)); geo.setAttribute('aOcc', new THREE.BufferAttribute(aO, 1));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, islandMat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.island = I; group.add(mesh);
  // junipers and pinyons on the rough
  const want = I.trees ?? (I.playable ? 0 : Math.round(I.rx * I.rz / 900));
  let placed = 0;
  for (let t = 0; t < want * 14 && placed < want; t++) {
    const th = R() * Math.PI * 2, sc = Math.sqrt(R()) * 0.93, e = edgeRadius(I, th);
    const x = I.x + (e.x - I.x) * sc, z = I.z + (e.z - I.z) * sc;
    if (I.playable) { const sf = surfaceAt(x, z); if ((sf !== 'rough' && sf !== 'desert') || T.fairwayD(x, z) < 10) continue; if (Object.values(HOLE.tees || {}).some(tt => Math.hypot(x - tt[0], z - tt[1]) < 14)) continue; if (HOLE.pinPos && Math.hypot(x - HOLE.pinPos.x, z - HOLE.pinPos.z) < 22) continue; }
    trees.push({ x, y: (I.playable ? groundAt(x, z) : null) ?? groundAt2(I, x, z), z, s: 0.8 + R() * 0.9, type: R() < 0.7 ? 'juniper' : 'pinyon', r: R() });
    placed++;
  }
}
const vineMat = new THREE.LineBasicMaterial({ color: 0x2f4a22, transparent: true, opacity: 0.85 });

const fallMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true,
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: clockU }]),
  vertexShader: `varying vec2 vUv; ${FOG_GLSL_V}
    void main(){ vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `varying vec2 vUv; uniform float uT;
    #include <fog_pars_fragment>
    float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
    void main(){
      float x = vUv.x, y = 1.0 - vUv.y;
      float edge = smoothstep(0.0, 0.18, x) * smoothstep(1.0, 0.82, x);
      float s = vn(vec2(x*18.0, y*3.0 - uT*2.2)) * 0.6 + vn(vec2(x*40.0, y*7.0 - uT*3.1)) * 0.4;
      float spread = mix(1.0, 0.0, smoothstep(0.35, 1.0, y));
      float a = edge * (0.35 + 0.55*s) * mix(1.0, 0.0, smoothstep(0.55, 1.0, y)) * (0.6 + 0.4*spread);
      vec3 col = mix(vec3(0.86,0.92,0.95), vec3(1.0), s);
      gl_FragColor = vec4(col, a);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      #include <fog_fragment>
    }`,
});
function makeFall(I, th, width) {
  const e = edgeRadius(I, th), ox = e.x - I.x, oz = e.z - I.z, ol = Math.hypot(ox, oz);
  const nx = ox / ol, nz = oz / ol, W = width || 5 + I.seed % 3, L = width ? 230 : 170;
  const geo = new THREE.PlaneGeometry(W, L, 1, 24);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = (L / 2 - y) / L; // 0 at top
    const out = 1.2 + t * t * 26, w = 1 + t * 1.6;
    p.setXYZ(i, p.getX(i) * w, -t * L, out);
  }
  geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, fallMat);
  const y0 = groundAt2(I, I.x + ox * 0.98, I.z + oz * 0.98);
  m.position.set(e.x, y0 + 0.2, e.z);
  m.rotation.y = Math.atan2(nx, nz);
  m.renderOrder = 1;
  return m;
}

/* ---------- trees ---------- */
const coneGeo = new THREE.ConeGeometry(1, 1, 9, 1); coneGeo.translate(0, 0.5, 0);
const blobGeo = new THREE.IcosahedronGeometry(1, 2);
{ const p = blobGeo.attributes.position, nr = blobGeo.attributes.normal; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const n = 1 + (hash2(Math.round(v.x * 50), Math.round(v.y * 50 + v.z * 30)) - 0.5) * 0.3; p.setXYZ(i, v.x * n, v.y * n * 0.8, v.z * n); v.normalize(); nr.setXYZ(i, v.x, v.y, v.z); } }
const trunkGeo = new THREE.CylinderGeometry(0.12, 0.22, 1, 6); trunkGeo.translate(0, 0.5, 0);
// Red Mesa's junipers and pinyons use the same faceted clumps as the Aerie's pines (clumpGeo, clumpMat from sky-art.js)
const foliageMat = new THREE.MeshStandardMaterial({ roughness: 0.92, envMapIntensity: 0.5 });
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2c, roughness: 1 });
function buildTrees(list, group) {
  if (KING) return;   // king-world.js draws every tree
  list = list.filter(t => t.type !== 'mushroom' && t.type !== 'ohia' && !(VALLEY && VW.TYPES.has(t.type)) && !(KINGDOM && KW.TYPES.has(t.type)) && !(LINKS && LW.TYPES.has(t.type)) && !(GROVE && GW.TYPES.has(t.type)) && !t.ringFar);   // ring-world.js draws Halcyon's trees well off the line (ringFar) // cave-world.js draws the giant mushrooms, ember-world.js the ohia, valley-world.js the valley's trees (they still play)
  if (!MESA) return skyPines(list, group);
  const pines = list.filter(t => t.type === 'pine'), oaks = list.filter(t => t.type !== 'pine');
  const cones = new THREE.InstancedMesh(coneGeo, foliageMat, pines.length * (ICE ? 6 : 3));
  const LEAF = LAYERS ? ML.leafy() : null;   // the trial: lumpy sprays with a cut, ragged edge in place of faceted clumps
  // the full junipers (pads, a gnarled trunk) stand only within 170 m of the hole's line; the thousands scattered beyond keep the cheap clumps
  const fine = t => !!LEAF && t.type !== 'cotton' && layerNear(t.x, t.z), nFine = LEAF ? oaks.filter(fine).length : 0;
  // the junipers a little further off (to 420 m) are three soft stippled pads; only the specks beyond keep the faceted clumps
  const mid = t => !!LEAF && t.type !== 'cotton' && !layerNear(t.x, t.z) && layerNear(t.x, t.z, 420), nMid = LEAF ? oaks.filter(mid).length : 0, NM = 3;
  const softs = LEAF ? new THREE.InstancedMesh(LEAF.soft, LEAF.mat, Math.max(1, nMid * NM)) : null; let km = 0; if (softs) { softs.customDepthMaterial = LEAF.depth; softs.count = 0; }
  // cottonwoods: a forking pale trunk and a crown of leaf clusters on its limbs
  const cots = LEAF ? oaks.filter(t => t.type === 'cotton') : [], NC = 22, CW = LEAF ? LEAF.cotton : null;
  const cleaf = CW ? new THREE.InstancedMesh(LEAF.geo, CW.mat, Math.max(1, cots.length * NC)) : null; let kc = 0; if (cleaf) { cleaf.customDepthMaterial = CW.depth; cleaf.count = 0; }
  const ctrunk = CW ? CW.trunks.map(v => { const im = new THREE.InstancedMesh(v.geo, CW.bark, Math.max(1, cots.length)); im.count = 0; return im; }) : [];
  const NB = REDROCK ? 6 : 4, NP = 8, blobs = new THREE.InstancedMesh(REDROCK ? clumpGeo : blobGeo, REDROCK ? clumpMat : foliageMat, oaks.length * NB);
  const pads = LEAF ? new THREE.InstancedMesh(LEAF.geo, LEAF.mat, Math.max(1, nFine * NP)) : null; let kp = 0;
  if (pads) { pads.customDepthMaterial = LEAF.depth; pads.count = 0; }
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, list.length);
  const gnarl = LEAF ? LEAF.trunks.map(v => { const im = new THREE.InstancedMesh(v.geo, LEAF.bark, Math.max(1, nFine)); im.count = 0; return im; }) : [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3(), c = new THREE.Color();
  const R = rng(list.length * 31 + 7);
  let k = 0, ti = 0;
  for (const t of pines) {
    const H = 7 * t.s + 4 * t.r, Wd = 2.2 * t.s;
    m.compose(ps.set(t.x, t.y - 0.3, t.z), q.identity(), sc.set(t.s, H * 0.4, t.s)); trunks.setMatrixAt(ti++, m);
    for (let i = 0; i < 3; i++) {
      const y0 = t.y + H * (0.18 + i * 0.22), w = Wd * (1 - i * 0.26), h = H * (0.5 - i * 0.08);
      q.setFromEuler(new THREE.Euler(0, R() * 6, 0));
      m.compose(ps.set(t.x, y0, t.z), q, sc.set(w, h, w)); cones.setMatrixAt(k, m);
      c.set(0x2c4a2a).offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.08, (R() - 0.5) * 0.06 + i * 0.015); cones.setColorAt(k, c); k++;
      if (ICE) { m.compose(ps.set(t.x, y0 + h * 0.3, t.z), q, sc.set(w * 0.78, h * 0.55, w * 0.78)); cones.setMatrixAt(k, m); c.set(0xe4ebf4).offsetHSL(0, 0, (R() - 0.5) * 0.04); cones.setColorAt(k, c); k++; }   // snow on the boughs
    }
  }
  k = 0;
  for (const t of oaks) {
    const shape = { oak: [2.5, 3, 1], juniper: [0.5, 1.5, 0.6], pinyon: [1.2, 1.9, 0.7], cotton: [4.5, 3.6, 1.4] }[t.type] || [2.5, 3, 1];
    const H = shape[0] * t.s, s = shape[1] * t.s;
    m.compose(ps.set(t.x, t.y - 0.3, t.z), q.identity(), sc.set(t.s * shape[2], H + 1.2, t.s * shape[2])); trunks.setMatrixAt(ti++, m);
    let crown = null;
    if (CW && t.type === 'cotton') {
      const v = t.r < 0.5 ? 0 : 1, yaw = t.r * 6.28, Sc = s, Ht = H + Sc * 0.5, w = Ht * 0.6, cy = Math.cos(yaw), sy = Math.sin(yaw), im = ctrunk[v];
      m.compose(ps.set(t.x, t.y - 0.15, t.z), q.setFromEuler(new THREE.Euler(0, yaw, 0)), sc.set(w, Ht, w)); im.setMatrixAt(im.count++, m); q.identity();
      m.compose(ps.set(t.x, t.y - 50, t.z), q, sc.set(0.001, 0.001, 0.001)); trunks.setMatrixAt(ti - 1, m);
      const base = [0x93a544, 0xa3ad4c, 0x86993e, 0xb0ae48][Math.floor(R() * 4)], tips = CW.tips[v];
      for (let b = 0; b < NC; b++) {
        let px, py, pz, bs;
        if (b < tips.length) { const [ux, uy, uz] = tips[b]; px = t.x + (ux * cy + uz * sy) * w; pz = t.z + (-ux * sy + uz * cy) * w; py = t.y + uy * Ht + Sc * 0.1; bs = Sc * (0.3 + R() * 0.08); }
        else if (b === tips.length) { px = t.x; pz = t.z; py = t.y + Ht * 1.22; bs = Sc * 0.36; }
        else { const a = b * 2.39996 + R() * 0.5, el = Math.pow(R(), 0.7) * 1.25, rr = Sc * 0.9 * Math.cos(el) * (0.75 + R() * 0.3); px = t.x + Math.cos(a) * rr; pz = t.z + Math.sin(a) * rr; py = t.y + Ht * 0.92 + Sc * 0.62 * Math.sin(el) - (R() < 0.25 ? Sc * 0.2 : 0); bs = Sc * (0.24 + R() * 0.16); }   // a broad lumpy dome over the limbs, its lower edge uneven
        m.compose(ps.set(px, py, pz), q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.6, R() * 6, (R() - 0.5) * 0.6)), sc.set(bs * 1.3, bs * 0.72, bs * 1.3));
        cleaf.setMatrixAt(kc, m); c.set(base).offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.1, 0.1 + (R() - 0.5) * 0.12 + (py - t.y - Ht) / (Sc * 6)); cleaf.setColorAt(kc, c); kc++;
      }
      cleaf.count = kc; continue;
    }
    if (mid(t)) {   // three soft pads on the plain trunk
      const base = [0x3e4c34, 0x4a5a3a, 0x3a4a33][Math.floor(R() * 3)];
      for (let b = 0; b < NM; b++) { const a = R() * 6.28, rr = b === 0 ? 0 : s * (0.3 + R() * 0.3), bs = s * (b === 0 ? 0.78 : 0.5 + R() * 0.2);
        m.compose(ps.set(t.x + Math.cos(a) * rr, t.y + H * (0.6 + R() * 0.4) + bs * 0.45, t.z + Math.sin(a) * rr), q.setFromEuler(new THREE.Euler(0, R() * 6, 0)), sc.set(bs, bs * 0.8, bs));
        softs.setMatrixAt(km, m); c.set(base).offsetHSL((R() - 0.5) * 0.04, 0.06, 0.14 + (R() - 0.5) * 0.08); softs.setColorAt(km, c); km++; }
      softs.count = km; continue;
    }
    if (fine(t)) {   // a juniper: one of five trunks, in one of four habits (juniper.js), so no two stand alike
      const J = juniperHabit(t), im = gnarl[J.F.v];
      m.compose(ps.set(t.x, t.y - 0.1, t.z), q.setFromEuler(new THREE.Euler(0, J.yaw, 0)), sc.set(J.w, J.Ht, J.w)); im.setMatrixAt(im.count++, m); q.identity();
      m.compose(ps.set(t.x, t.y - 50, t.z), q, sc.set(0.001, 0.001, 0.001)); trunks.setMatrixAt(ti - 1, m);   // the plain trunk steps aside
      crown = { x: t.x + J.ox, y: t.y + J.Ht, z: t.z + J.oz, cx: J.cx, cz: J.cz, S: J.S, F: J.F };
    }
    const pal = CITY ? [0x2f4a20, 0x3a5726, 0x46622c] : REDROCK && t.type !== 'cotton' ? [0x3e4c34, 0x4a5a3a, 0x3a4a33] : { juniper: [0x3a4a30, 0x445436, 0x34432e], pinyon: [0x3d5230, 0x48593a, 0x3a4c2c], cotton: [0x7c8c3a, 0x8f9a44, 0x6e8034] }[t.type] || [0x3f5a28, 0x4a6230, 0x56692f];
    const base = pal[Math.floor(R() * 3)];
    if (REDROCK) { // a juniper or pinyon: an irregular crown of small faceted clumps, lopsided
      const lean = R() * 6.28;
      if (crown) { for (let b = 0; b < NP; b++) {   // pads: a big one over the trunk's top, the rest piled round it and out along the lean, by habit
          const { S, F } = crown, a = R() * 6.28, rr = b === 0 ? 0 : S * (0.2 + R() * 0.42) * F.sp, bs = S * (b === 0 ? 0.66 : 0.28 + R() * 0.28), out = (b === 0 ? 0.1 : R()) * F.out;
          m.compose(ps.set(crown.x + Math.cos(a) * rr + crown.cx * S * out, crown.y + S * (b === 0 ? 0.35 : R() * 0.7) * F.up, crown.z + Math.sin(a) * rr + crown.cz * S * out), q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.5, R() * 6, (R() - 0.5) * 0.5)), sc.set(bs * 1.1, bs * (F.up > 1 ? 0.95 : 0.8), bs * 1.1));
          pads.setMatrixAt(kp, m); c.set(base).offsetHSL((R() - 0.5) * 0.04, 0.08 + (R() - 0.5) * 0.1, 0.15 + (R() - 0.5) * 0.1); pads.setColorAt(kp, c); kp++;
        } pads.count = kp; continue; }
      for (let b = 0; b < NB; b++) {
        const a = R() * 6.28, rr = b === 0 ? 0 : s * (0.25 + R() * 0.45), bs = s * (b === 0 ? 0.7 : 0.38 + R() * 0.3);
        m.compose(ps.set(t.x + Math.cos(a) * rr + Math.cos(lean) * s * 0.15, t.y + H * (0.55 + R() * 0.6) + bs * 0.4, t.z + Math.sin(a) * rr + Math.sin(lean) * s * 0.15), q.setFromEuler(new THREE.Euler(R() * 0.8, R() * 6, R() * 0.5)), sc.set(bs, bs * (0.7 + R() * 0.4), bs));
        blobs.setMatrixAt(k, m); c.set(base).offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.08, (R() - 0.5) * 0.07 + (LEAF ? 0.07 : 0)); blobs.setColorAt(k, c); k++;
      }
      continue;
    }
    for (let b = 0; b < 4; b++) {
      const a = R() * 6.28, rr = b === 0 ? 0 : s * (0.35 + R() * 0.3), bs = s * (b === 0 ? 0.8 : 0.5 + R() * 0.25);
      m.compose(ps.set(t.x + Math.cos(a) * rr, t.y + H + bs * 0.6 + R() * s * 0.3, t.z + Math.sin(a) * rr), q.setFromEuler(new THREE.Euler(R() * 0.4, R() * 6, 0)), sc.set(bs, bs * 0.75, bs));
      blobs.setMatrixAt(k, m); c.set(base).offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.08, (R() - 0.5) * 0.06); blobs.setColorAt(k, c); k++;
    }
  }
  if (LEAF) blobs.count = k;   // the fine junipers left their places in the cheap clumps unused
  if (pads && pads.instanceColor) pads.instanceColor.needsUpdate = true;
  for (const im of [softs, cleaf]) if (im && im.instanceColor) im.instanceColor.needsUpdate = true;
  for (const im of [cones, blobs, trunks, ...gnarl, ...ctrunk, ...(pads ? [pads, softs, cleaf] : [])]) { im.castShadow = true; im.receiveShadow = true; if (im.count) group.add(im); }
}

/* ---------- cloud puffs ---------- */
const puffTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); const R = rng(5);
  for (let i = 0; i < 26; i++) {
    const x = 128 + (R() - 0.5) * 120, y = 140 + (R() - 0.5) * 60, r = 30 + R() * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t;
})();
// banks of cumulus standing on the cloud sea (the Aerie's horizon): a flat, shadowed base, billows piled up
// into a lit, sharp-edged crown. Four variants in one atlas (rows of 256 px), drawn mirrored or not, so the ring of
// banks round the horizon is one mesh: one draw, tinted per bank by vertex colour toward the haze and the sun.
/* ---------- hole build ---------- */
let holeGroup = null, pinMesh = null, flagMesh = null, cupMesh = null;
const poleGeo = new THREE.CylinderGeometry(0.014, 0.014, 2.3, 8); poleGeo.translate(0, 1.15, 0);
let mesaCtx = null, skyCtx = null, greenLight = null, treeField = null;
let mirror = null; // the cave's mirror pond (makeMirror), if the hole has one
let talusPts = null; // Red Mesa: where blocks have fallen at the foot of the walls (filled while the islands build)
function holeBox(h) { // the area the hole is played over (paint texture, near floor, map view)
  const pts = [...Object.values(h.tees || { t: h.tee }), h.pin || [h.pinPos.x, h.pinPos.z], ...(h.line || [])];
  const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
  return { x0: Math.min(...xs) - 150, x1: Math.max(...xs) + 150, z0: Math.min(...zs) - 140, z1: Math.max(...zs) + 120 };
}
// the canyon's pictures are files: say so while the first ones come in, or if they don't
function canyonNote(err, wait) {
  let el = document.getElementById('canyonNote');
  if (!wait && !err) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'canyonNote'; el.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:3;padding:10px 16px;border-radius:10px;background:rgba(20,14,10,.72);color:#f4ede0;font:600 14px/1.3 system-ui,sans-serif;pointer-events:none'; document.body.appendChild(el); }
  el.textContent = err ? `${KING ? 'The forest' : 'The canyon'} could not be loaded. Check the connection and reopen the course.` : `Loading ${KING ? 'the forest' : 'the canyon'}…`;
}
function buildHole(h) {
  if (holeGroup) { scene.remove(holeGroup); holeGroup.traverse(o => { if (o.geometry && o.geometry !== coneGeo && o.geometry !== blobGeo && o.geometry !== clumpGeo && !(LAYERS && o.geometry === ML.leafy().geo) && o.geometry !== trunkGeo && o.geometry !== poleGeo && !o.geometry.userData.keep) o.geometry.dispose(); }); }
  if (surfU.uSurf.value) { surfU.uSurf.value.dispose(); surfU.uSurf.value = null; }
  HOLE = h; holeGroup = new THREE.Group(); scene.add(holeGroup);
  // today's pin: one of the green's pin positions, picked per round
  if (h.green && h.green.pins) h.pin = h.green.pins[(state.pinPick || [])[HOLES.indexOf(h)] ?? 0];
  T = createTerrain(h); ISL = T.ISL;
  layerPlan = null;
  if (LAYERS) {   // the stacked stone is planned on the hole's own ground, then the terrain is made again with each pile solid
    layerPlan = planStones(h, T);
    { const L = [...(h.line || [Object.values(h.tees)[0], h.pin]), h.pin];
      layerNear = (x, z, within = 170) => { for (let i = 1; i < L.length; i++) { const ex = L[i][0] - L[i - 1][0], ez = L[i][1] - L[i - 1][1], t = Math.max(0, Math.min(1, ((x - L[i - 1][0]) * ex + (z - L[i - 1][1]) * ez) / (ex * ex + ez * ez || 1))); if (Math.hypot(x - L[i - 1][0] - ex * t, z - L[i - 1][1] - ez * t) < within) return true; } return false; }; }
    T = createTerrain({ ...h, rocks: [...(h.rocks || []), ...layerPlan.stacks.map(k => ({ type: 'boulder', x: k.x, z: k.z, y: k.y, r: k.r, h: k.h, pe: 2.6, draw: false }))] }); ISL = T.ISL;
  }
  h.tee = teeOf(h);
  const pin = h.pin || ISL.find(I => I.kind === 'green').pin;
  h.pinPos = new THREE.Vector3(pin[0], groundAt(pin[0], pin[1]), pin[1]);
  wind = holeWind(windRoll, HOLES.indexOf(h)); windVec = windVector(wind, h.heading ?? 0);
  if (EMBER) emberStage = Math.min(2, Math.max(0, HOLES.indexOf(h) - 2));   // the dusk deepens through the round: the shoulder, the Notch, the caldera
  applySky(RING || LINKS || CANYON ? h.frame.heading : h.heading ?? 0);   // the ring's sun is fixed in the station (east), so it goes by the frame
  const trees = [];
  talusPts = REDROCK ? [] : null;
  const box = holeBox(h); playBox = MESA ? box : null;
  if (surf2U.value) { surf2U.value.dispose(); surf2U.value = null; }
  if ((MESA || SHAPED) && !CANYON) { // paint texture first: the island shader reads it
    const tex = ICE ? (() => { const [a, b] = IW.surfaceTextures(T, h, box, coarse ? 1.1 : 0.75, COURSE.ice); surf2U.value = b; return a; })()
      : EMBER ? (() => { const [a, b] = EW.surfaceTextures(T, h, box, coarse ? 1.1 : 0.75); surf2U.value = b; return a; })()
      : VALLEY ? (() => { const [a, b] = VW.surfaceTextures(T, h, box, coarse ? 1.1 : 0.75); surf2U.value = b; return a; })()
      : RING ? (() => { const [a, b] = RW.surfaceTextures(T, h, box, coarse ? 1.1 : 0.75); surf2U.value = b; return a; })()
      : KINGDOM ? (() => { const [a, b] = KW.surfaceTextures(T, h, box, coarse ? 1.1 : 0.75); surf2U.value = b; return a; })()
      : LINKS ? (() => { const [a, b] = LW.surfaceTextures(T, h, box, coarse ? 1.1 : 0.75); surf2U.value = b; return a; })()
      : GROVE ? (() => { const [a, b] = GW.surfaceTextures(T, h, box, coarse ? 1.1 : 0.75); surf2U.value = b; return a; })()
      : CLOUD ? (() => { const [a, b] = CDW.surfaceTextures(T, h, box, coarse ? 1.1 : 0.75); surf2U.value = b; return a; })()
      : BAY ? (() => { const [a, b] = BW.surfaceTextures(T, h, box, coarse ? 1.1 : 0.75); surf2U.value = b; return a; })() : MW.surfaceTexture(T, h, box, coarse ? 1.1 : 0.75);
    surfU.uSurf.value = tex; surfU.uSurfMin.value.set(box.x0, box.z0); surfU.uSurfSize.value.set(box.x1 - box.x0, box.z1 - box.z0); surfU.uFloorY.value = T.floor ? T.floor.y : -1e4;
  }
  for (const I of ISL) buildIsland(I, { seg: MESA ? Math.min(coarse ? 200 : 280, Math.max(96, Math.round(Math.max(I.rx, I.rz) * 1.6))) : coarse ? 120 : 160, side: coarse ? 22 : 30 }, holeGroup, trees);
  const R = rng(h.par * 101 + yardsOf(h));
  const a = new THREE.Vector2(h.tee[0], h.tee[1]), b = new THREE.Vector2(h.pinPos.x, h.pinPos.z);
  const segDist = (x, z) => { const ab = b.clone().sub(a), t = THREE.MathUtils.clamp(new THREE.Vector2(x, z).sub(a).dot(ab) / ab.lengthSq(), 0, 1); return new THREE.Vector2(x, z).distanceTo(a.clone().addScaledVector(ab, t)); };
  if (MESA) {
    if (!CAVE && !FIELD) { const decos = MW.decoMesas(h, T, h.pinPos, coarse);
      for (const I of LAYERS ? decos.concat(ML.layerIslands(h, T, decos)) : decos) buildIsland(I, { seg: I.layerSeg || (LAYERS ? Math.max(48, Math.min(120, Math.round(I.rx * 0.85))) : Math.max(40, Math.min(90, Math.round(I.rx * 0.6)))), side: 10 }, holeGroup, trees); }
    if (!FIELD) MW.buildFloor(T, box, islandMat, coarse, holeGroup, true, { gorgeEdge: CAVE });
    if (!CANYON) MW.buildPlayfield(GROVE ? GW.drawTerrain(T, h) : T, box, playMat, coarse, holeGroup, { steepFine: CAVE || FIELD, snapEdges: CAVE || FIELD, levels: LEVELS, keepSteep: FIELD, ...(BAY ? { steepStep: 2, deep: (Number.isFinite(h.sea) ? h.sea : 0) - 1.5 } : {}) });   // the Stair's decks are grown wood: the playfield draws the floor under them
    if (!CANYON) MW.buildWater(T, holeGroup);
    if (!ICE && !EMBER && !CANYON) MW.buildRocks(T, h, islandMat, holeGroup);   // ice-world.js and ember-world.js draw their own rocks
    if (KING) { mesaCtx = CYW.buildKingWorld(h, T, { group: holeGroup, coarse, renderer, onReady: e => canyonNote(e), lake: m => { mirror = makeMirror(m); } }); canyonNote(null, true); }
    else if (CANYON) { mesaCtx = CYW.buildCanyon(h, T, { group: holeGroup, coarse, renderer, onReady: e => { canyonNote(e); } }); canyonNote(null, true); }
    else if (CAVE) mesaCtx = CW.buildCave(h, T, box, { group: holeGroup, coarse, sunDir });
    else if (ICE) { mesaCtx = IW.buildIce(h, T, box, COURSE.ice, HOLES.indexOf(h), { group: holeGroup, coarse, groundMat: playMat, rockMat: islandMat, sunDir, night: !!TIMES[cond.time]?.night }); trees.push(...mesaCtx.trees);
      iceU.uWind.value.set(windVec.x, windVec.z); if (iceU.uWind.value.lengthSq() < 1e-4) iceU.uWind.value.set(0.6, 0.8);
      iceU.uPoolN.value = Math.min(24, mesaCtx.pools.length); mesaCtx.pools.slice(0, 24).forEach((q, i) => iceU.uPools.value[i].set(...q)); }
    else if (EMBER) { mesaCtx = EW.buildEmber(h, T, box, COURSE.ember, HOLES.indexOf(h), { group: holeGroup, coarse, sunDir, dusk: cond.time === 'golden' ? emberStage : -1, farMat: emberFarMat }); trees.push(...mesaCtx.trees); }
    else if (VALLEY) { mesaCtx = VW.buildValley(h, T, box, COURSE.valley, HOLES.indexOf(h), { group: holeGroup, coarse, groundMat: playMat, rockMat: islandMat, sunDir, perch: !state.once.has('ptero') }); trees.push(...mesaCtx.trees); }
    else if (RING) { mesaCtx = RW.buildRing(h, T, box, COURSE.ring, HOLES.indexOf(h), { group: holeGroup, coarse, rockMat: islandMat, sunDir, haze: FOG_COLOR.getHex() }); trees.push(...mesaCtx.trees); }
    else if (LINKS) { mesaCtx = LW.buildLinks(h, T, box, COURSE.links, HOLES.indexOf(h), { group: holeGroup, coarse, rockMat: islandMat, sunDir }); trees.push(...mesaCtx.trees); }
    else if (CLOUD) { mesaCtx = CDW.buildCloud(h, T, box, COURSE.cloud, HOLES.indexOf(h), { group: holeGroup, coarse, rockMat: islandMat, sunDir }); trees.push(...mesaCtx.trees); }
    else if (BAY) { mesaCtx = BW.buildBay(h, T, box, COURSE.bay, HOLES.indexOf(h), { group: holeGroup, coarse, rockMat: islandMat, sunDir }); trees.push(...mesaCtx.trees); }
    else if (GROVE) { mesaCtx = GW.buildGrove(h, T, box, COURSE.grove, HOLES.indexOf(h), { group: holeGroup, coarse, rockMat: islandMat, sunDir }); trees.push(...mesaCtx.trees); }
    else if (KINGDOM) { mesaCtx = KW.buildKingdom(h, T, box, COURSE.kingdom, HOLES.indexOf(h), { group: holeGroup, coarse, rockMat: islandMat, sunDir }); trees.push(...mesaCtx.trees); }
    else if (CITY) { mesaCtx = CTW.buildCity(h, T, box, COURSE.city, HOLES.indexOf(h), { group: holeGroup, coarse, groundMat: playMat, sunDir, beams: cond.weather !== 'overcast' && cond.time !== 'night' }); trees.push(...mesaCtx.trees); }
    else {
      MW.talus(talusPts, coarse, holeGroup); talusPts = null;
      if (LAYERS) { ML.buildLayers(h, T, { group: holeGroup, trees, coarse, plan: layerPlan }); ML.buildPlants(h, T, box, { group: holeGroup, coarse }); }   // the layering trial (mesa-layers.js)
      MW.scatterShrubs(T, box, coarse, holeGroup, { red: true, soft: LAYERS ? { ...ML.leafy(), near: (x, z) => layerNear(x, z, 95) } : null });
      trees.push(...MW.cottonwoodSpots(T, h));
      mesaCtx = MW.buildProps(h, T, h.tees ? Object.values(h.tees)[0] : h.tee, islandMat, holeGroup, { life: true });
    }
  } else {
    // decorative spires around the hole, kept clear of the corridor
    const deco = [];
    for (let i = 0; i < 400 && deco.length < (coarse ? 26 : 38); i++) {
      const ang = R() * Math.PI * 2, rad = 160 + Math.pow(R(), 0.8) * 1700;
      const x = b.x * 0.5 + Math.cos(ang) * rad, z = b.y * 0.5 + Math.sin(ang) * rad;
      if (segDist(x, z) < 120 + rad * 0.05) continue;
      const size = 18 + R() * 55 + rad * 0.03;
      if (deco.some(d => Math.hypot(d.x - x, d.z - z) < (d.rx + size) * 1.3)) continue;
      const top = -70 + R() * 200 + (rad > 900 ? R() * 250 : 0);
      const fr = R(), form = SHAPED ? (fr < 0.45 ? 'pillar' : fr < 0.65 ? 'stepped' : 'carrot') : 'carrot';
      deco.push(prepIsland({ x, z, rx: size, rz: size * (0.7 + R() * 0.6), rot: R() * 3, top, depth: size * (form === 'pillar' ? 4 + R() * 4 : 3 + R() * 4), kind: 'deco', seed: 100 + i, falls: R() < 0.25 ? [R() * 6.28] : [], form }));
    }
    for (const I of deco) buildIsland(I, { seg: rad2seg(I), side: 18 }, holeGroup, trees);
    if (SHAPED) { // the shaped playing surface over the island tops, ponds, and the floating scenery
      MW.buildPlayfield(T, box, playMat, coarse, holeGroup, { steepFine: CAVE });
      MW.buildWater(T, holeGroup);
      skyCtx = { group: holeGroup, trees, island: buildIsland, fall: makeFall, prepIsland, edgeRadius, buildTrees, mat: islandMat, T, anims: [], glow: [] };
      SP.buildSkyProps(h, skyCtx, LANDMARKS || {});
      { const pc = MW.buildProps({ ...h, props: h.props || [] }, T, h.tee, islandMat, holeGroup, { glyphs: false, life: 'sky' }); skyCtx.anims.push(...pc.anims); }
    }
    // cloud puffs drifting between islands
    for (let i = 0; i < (coarse ? 40 : 70); i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0.35 + R() * 0.45, fog: true }));
      const ang = R() * 6.28, rad = 60 + R() * 1400;
      const x = b.x * 0.5 + Math.cos(ang) * rad, z = b.y * 0.5 + Math.sin(ang) * rad;
      if (segDist(x, z) < 50) continue;
      const s = 60 + R() * 220; sp.scale.set(s, s * 0.45, 1);
      sp.position.set(x, -60 - R() * 180 + (rad > 700 ? R() * 120 : 0), z); sp.userData.v = 0.6 + R(); holeGroup.add(sp);
    }
    // banks of cumulus standing up off the cloud sea all round the horizon (no fog: they are the far haze, tinted toward it)
    if (SHAPED) {
      holeGroup.add(cumulusBanks({ cx: b.x * 0.5, cz: b.y * 0.5, sunDir, haze: FOG_COLOR, n: coarse ? 22 : 34, R }));
      // a few wisps at island height, off the line of play and clear of the tee
      for (let i = 0, made = 0; i < 200 && made < (coarse ? 8 : 14); i++) {
        const ang = R() * 6.28, rad = 120 + R() * 700, x = b.x * 0.5 + Math.cos(ang) * rad, z = b.y * 0.5 + Math.sin(ang) * rad;
        if (segDist(x, z) < 110 || Math.hypot(x - a.x, z - a.y) < 160) continue;
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0.4 + R() * 0.35, fog: true }));
        const s = 50 + R() * 110; sp.scale.set(s, s * 0.4, 1); sp.position.set(x, -40 + R() * 90, z); sp.userData.v = 0.8 + R() * 1.2; holeGroup.add(sp); made++;
      }
    }
    mesaCtx = SHAPED ? skyCtx : null;
  }
  trees.push(...T.trees);
  buildTrees(trees, holeGroup);
  if (LAYERS) for (const t of trees) if ((t.type === 'juniper' || t.type === 'pinyon' || t.type === 'oak') && t.cr == null) Object.assign(t, juniperBody(t));   // the ball meets the tree as it is drawn
  treeField = createTreeField(trees); // every tree plays
  // pin, flag, cup, tee markers (every set, in its colour)
  const pp = h.pinPos;
  pinMesh = new THREE.Mesh(poleGeo, new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.5 })); pinMesh.position.copy(pp); pinMesh.castShadow = true; holeGroup.add(pinMesh);
  const fg = new THREE.PlaneGeometry(0.62, 0.42, 12, 6); fg.translate(0.31, 0, 0);
  flagMesh = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ color: 0xf5c542, roughness: 0.75, side: THREE.DoubleSide, emissive: 0xf5c542, emissiveIntensity: TIMES[cond.time]?.night ? 0.5 : 0 }));
  flagMesh.position.set(pp.x + 0.014, pp.y + 2.07, pp.z); flagMesh.userData.base = Float32Array.from(fg.attributes.position.array); flagMesh.castShadow = true; holeGroup.add(flagMesh);
  cupMesh = new THREE.Mesh(new THREE.CircleGeometry(0.054, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b0f0c })); cupMesh.position.set(pp.x, pp.y + 0.006, pp.z); holeGroup.add(cupMesh);
  // two markers on the front of each set's pad, turned with it
  const teeKeys = Object.keys(h.tees || { tee: 0 });
  for (const set of TEE_SETS) {
    const P = T.features.tees[teeKeys.indexOf(h.tees ? set.id : 'tee')]; if (!P) continue;
    for (const du of [-3.2, 3.2]) {
      const tm = ICE ? new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.34, 6).translate(0, 0.09, 0), new THREE.MeshStandardMaterial({ color: new THREE.Color(set.color).lerp(new THREE.Color(0x4a3a2c), 0.55), roughness: 0.85 }))   // a carved wooden post, stained the set's colour
        : new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshStandardMaterial({ color: set.color, roughness: 0.4 }));
      const tx = P.x + du * P.c + 2.2 * P.s, tz = P.z + du * P.s - 2.2 * P.c, gy = groundAt(tx, tz); if (gy === null) continue;
      tm.position.set(tx, gy + 0.08, tz); holeGroup.add(tm);
    }
  }
  // night: the green is lit
  if (greenLight) { scene.remove(greenLight, greenLight.target); greenLight = null; }
  if (TIMES[cond.time]?.night) {
    greenLight = new THREE.SpotLight(0xfff1d6, 3.2, 120, 0.55, 0.6, 1.2); greenLight.position.set(pp.x + 14, pp.y + 34, pp.z + 18); greenLight.target.position.copy(pp); scene.add(greenLight, greenLight.target);
  }
  if (CAVE && mesaCtx) CW.bakeLights(holeGroup, mesaCtx.baked); // the cave's lanterns, beams and glows, baked into the meshes
  mirror = null;
  if (CAVE) { // the biggest pond still enough to mirror the cave (Mirror Lake, the grotto's pools): one planar reflection
    let best = null; holeGroup.traverse(o => { const W = o.userData.pond; if (W && (!best || W.rx * W.rz > best.userData.pond.rx * best.userData.pond.rz)) best = o; });
    if (best && best.userData.pond.rx * best.userData.pond.rz > 900) mirror = makeMirror(best);
  }
  const dir = new THREE.Vector2(pp.x - h.tee[0], pp.z - h.tee[1]).normalize(); holeDirU.value.copy(dir);
  // plan view for the corner map
  const shapeOf = I => {
    const rim = [], fair = [];
    for (let j = 0; j < 64; j++) { const e = edgeRadius(I, j / 64 * Math.PI * 2); rim.push([e.x, e.z]); fair.push([I.x + (e.x - I.x) * 0.8, I.z + (e.z - I.z) * 0.8]); }
    return { kind: I.kind, top: I.slope ? Math.max(I.slope.from[2], I.slope.to[2]) : I.top, rim, fair: I.kind === 'fairway' ? fair : null, green: I.green || null, bunkers: I.bunkers || [] };
  };
  minimap.setHole({
    tee: h.tee, pin: [pp.x, pp.z],
    shapes: ISL.map(shapeOf).sort((p, q) => p.top - q.top),
    floor: T.floor ? (T.floor.solid ? 'floor' : 'void') : null,
    fairways: h.fairways || [], sand: h.sand || [], washes: T.floor ? T.floor.washes : [], rivers: T.features.rivers.map(V => ({ pts: V.line, w: V.w })),
    rocks: T.rocks.map(r => ({ type: r.type, x: r.x, z: r.z, r: r.type === 'arch' ? r.ao : r.capR, rot: r.rot || 0, d: r.d || 0, ai: r.ai || 0 })),
    fit: h.line ? [...Object.values(h.tees).map(t => (Array.isArray(t) ? t : [t.x, t.z])), [pp.x, pp.z]] : null,
    // a city course: the map is painted from the ground's surfaces, with the buildings in dark grey
    paint: CANYON ? CYW.mapPaint(T, h) : ICE ? IW.mapPaint(T, h) : EMBER ? EW.mapPaint(T, h) : VALLEY ? VW.mapPaint(T, h) : RING ? RW.mapPaint(T, h) : KINGDOM ? KW.mapPaint(T, h) : LINKS ? LW.mapPaint(T, h) : GROVE ? GW.mapPaint(T, h) : CLOUD ? CDW.mapPaint(T, h) : BAY ? BW.mapPaint(T, h) : CITY ? (() => { const blds = T.rocks.filter(r => r.type === 'box' && r.soak), C = { desert: '#77746d', rough: '#3d6a2b', firstcut: '#4c7d33', fairway: '#5e9a3a', fringe: '#6aa844', green: '#7cc65b', tee: '#86b85e', sand: '#e8d29a', waste: '#c9b98a', water: '#3f7f95', void: '#15110f' };
      return (x, z) => { for (const r of blds) { const dx = x - r.x, dz = z - r.z; if (Math.abs(dx * r.c + dz * r.s) < r.w / 2 && Math.abs(-dx * r.s + dz * r.c) < r.d / 2) return '#3b3a37'; } return C[T.surfaceAt(x, z)] || '#77746d'; }; })() : null,
    feat: { greens: T.features.greens.map(G => featureOutline(G, 'green')), bunkers: T.features.bunkers.map(B => featureOutline(B, 'bunker', 24)), tees: T.features.tees.map(t => featureOutline(t, 'tee')), water: T.features.water.map(W => featureOutline(W, 'water')) },
  });
}
const rad2seg = I => Math.max(48, Math.min(96, Math.round(I.rx * 1.3)));

/* ---------- ball, shadow, tracer, markers ---------- */
const BALL_RADIUS = 0.02135;
const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_RADIUS, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, envMapIntensity: 0.9 }));
ball.castShadow = true; scene.add(ball);
const blobTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
const ballShadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
ballShadow.rotation.x = -Math.PI / 2; scene.add(ballShadow);
const ringGeo = new THREE.RingGeometry(0.86, 1, 48); ringGeo.rotateX(-Math.PI / 2);
const aimRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x8fdc8a, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, toneMapped: false }));
const aimFill = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8fdc8a, transparent: true, opacity: 0.16, depthWrite: false, depthTest: false, toneMapped: false }));
aimRing.renderOrder = aimFill.renderOrder = 5;
const restDot = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2efe6, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, toneMapped: false }));
restDot.renderOrder = 6;
scene.add(aimRing, aimFill, restDot);
function mkLine(color, w, o, dashed) {
  const mat = new THREE.LineMaterial({ color: new THREE.Color(color), linewidth: w * renderer.getPixelRatio(), transparent: true, opacity: o, depthWrite: false, toneMapped: false, dashed: !!dashed, dashSize: 3, gapSize: 2.5 });
  if (dashed) mat.defines.USE_DASH = '';
  const l = new THREE.Line2(new THREE.LineGeometry(), mat); l.frustumCulled = false; l.renderOrder = 4; l.visible = false; scene.add(l); return l;
}
const previewArc = mkLine('#f2efe6', 1.6, 0.55, true);
const tracerCore = mkLine('#f5c542', 2.6, 1), tracerGlow = mkLine('#f5c542', 8, 0.25);
const oldTracers = [];
// Three.js caches a line's segment count the first time it draws it; clear that after each
// update or growing tracers (and changing preview arcs) stay frozen at their first length.
function setLine(l, arr) { if (arr.length < 6) { l.visible = false; return; } l.geometry.setPositions(arr); l.geometry._maxInstanceCount = undefined; if (l.material.dashed) l.computeLineDistances(); l.visible = true; }
function resizeLines() { const w = renderer.domElement.width, h = renderer.domElement.height; [previewArc, tracerCore, tracerGlow, ...oldTracers].forEach(l => l.material.resolution.set(w, h)); }

/* ===================== corner map ===================== */
const minimap = createMinimap(document.getElementById('minimap'));
// the corner map doubles as the only view switch: tap for the whole hole, tap again to return
// tap a spot on the corner map to aim there (club and swing length follow); ⤢ shows the whole hole
document.getElementById('mmExpand').addEventListener('click', e => { e.stopPropagation(); setCam(state.cam === 'map' ? 'tv' : 'map'); });
document.getElementById('minimap').addEventListener('click', e => {
  if (state.phase !== 'address') return;
  const r = e.currentTarget.getBoundingClientRect(), w = minimap.toWorld(e.clientX - r.left, e.clientY - r.top);
  if (!w) return;
  const p = new THREE.Vector3(w[0], groundAt(w[0], w[1]) ?? state.ball.y, w[1]);
  if (p.distanceTo(state.ball) < 3) return;
  state.aimCustom = p.clone(); aimAt(p); planning();
});
function groundTrack(W, upto) { const out = []; for (let i = 0; i <= upto; i += 8) out.push({ x: W[i].w.x, z: W[i].w.z }); out.push({ x: W[upto].w.x, z: W[upto].w.z }); return out; }
let mmFrame = 0;
function drawMinimap() {
  const wrap = document.getElementById('minimapWrap');
  const show = !!HOLE && state.phase !== 'intro' && state.phase !== 'setup' && document.getElementById('card').hidden;
  wrap.classList.toggle('active', state.cam === 'map');
  if (show && wrap.hidden) { wrap.hidden = false; minimap.resize(); setTimeout(renderPics, 0); }
  wrap.hidden = !show;
  if (!show || (mmFrame++ & 1)) return; // ~30 fps is plenty
  const f = state.flight, flying = state.phase === 'flight' && f;
  let live = null, lo = 0;
  if (flying) { while (lo < f.W.length - 1 && f.W[lo + 1].t <= state.t) lo++; live = groundTrack(f.W, lo); }
  minimap.draw({
    ball: flying ? { x: ball.position.x, z: ball.position.z } : { x: state.ball.x, z: state.ball.z },
    ballVisible: ball.visible || state.phase === 'holed',
    aim: state.phase === 'address' ? state.previewAim : null,
    tracks: state.tracks, live, others: roomUI ? roomUI.others() : null,
  });
}

/* ===================== game state ===================== */
const state = {
  // once: what has happened once this round and doesn't come back (the Lost Valley's pterosaur, 'ptero'); saved with the round
  once: new Set(),
  // rolls: what the course rolled for this round (COURSE.rolls: Emerald Bay's tide), { rollId: optionId }; saved with the round
  rolls: null,
  // cards: one per player in the round's line-up (profiles; one with a single player or none), turn: whose
  holeIdx: 0, strokes: 0, scores: [], cards: [[]], turn: 0, ball: new THREE.Vector3(), lie: 'tee', yaw: 0, camYaw: 0, aimPoint: null,
  club: 0, k: 1, target: 0, tracks: [], previewAim: null, aimCustom: null, phase: 'intro', cam: 'tv', sound: true,
  flight: null, t: 0, restTimer: 0, preview: null, lastShot: null, puttAnim: null, flyT: 0, lastLie: null,
};
// online (stage 3, part B): the room this round is played in, if any (see "playing online" below)
const ROOM_ID = new URLSearchParams(location.search).get('room');
let room = null, roomUI = null, roomClock = 0, lastLieKey = '';
const $ = id => document.getElementById(id);
// Several players (profiles, claude/brief-profiles-stage1.md): the line-up picked on "Who's playing?" plays in turn
// order, each from their own tee with their own bag and card. Each player plays the hole out in turn, then the next
// player tees off; the next hole starts again from the first player. One player (or no profiles) plays as before.
const nPlayers = () => (profiles.lineup ? profiles.lineup.entries.length : 1);
const entryNow = () => (profiles.lineup ? profiles.lineup.current() : profiles.current());
const doneNow = () => doneScores(state.cards, HOLES.length);
// the first player in turn order still to finish hole h, or -1
const firstWithout = h => state.cards.findIndex(c => c[h] == null);
function setTurn(i) {
  state.turn = i;
  if (!profiles.lineup) return;
  const e = profiles.lineup.setTurn(i);
  if (e && e.tee && TEE_SETS.some(t => t.id === e.tee)) cond.tee = e.tee;
  launchMonitor.setPlayer({ handed: e && e.lefty ? 'LH' : 'RH' });   // a bridge connector's hand follows the player
}
// the next player on the same hole, from their own tee (no flyover again)
function startTurn(i) {
  setTurn(i);
  pics.cur = pics.last = null; pics.show = 'ahead';
  state.strokes = 0; state.rimDrop = null; state.tracks = []; state.previewAim = null;
  oldTracers.forEach(o => { scene.remove(o); o.geometry.dispose(); o.material.dispose(); }); oldTracers.length = 0;
  tracerCore.visible = tracerGlow.visible = false;
  HOLE.tee = teeOf(HOLE); carryCache.clear(); HOLE.playsLike = playsLike(HOLE);
  state.ball.set(HOLE.tee[0], groundAt(HOLE.tee[0], HOLE.tee[1]), HOLE.tee[1]); state.lie = 'tee';
  placeBall(); renderHoleCard();
  state.phase = 'intro'; endIntro();
  const e = entryNow(); if (e) toast(`${e.name}'s turn`, `${HOLE.name} · ${yardsOf(HOLE)} yd`, 2200);
  if (chip) { chip.draw(); chip.el.classList.remove('flash'); void chip.el.offsetWidth; chip.el.classList.add('flash'); }
  saveRound();
}
let chip = null;
// the simulated-shot tool: club (Auto = the suggestion), Normal / Punch / Stinger, shape, Ideal / Hit
const lieLine = document.createElement('p'); lieLine.className = 'st-note'; lieLine.id = 'pvLie';
const tool = createSimTool($('simMount'), {
  clubs: CLUBS, extra: lieLine,
  note: 'Tap the course or the corner map to aim at a spot; drag the dashed line left or right to fine-tune. Your R10 shots fly as you hit them.',
  onChange: () => { if (state.phase === 'address') applyTool(); },
  seedPct: () => state.k * 100, // auto-aim handing over: keep the swing length it picked
  onShot: s => swing(s),
});
const yd = m => Math.round(m / M_PER_YD);

function dirFromYaw(y) { return new THREE.Vector3(Math.sin(y), 0, -Math.cos(y)); }
function rightFromYaw(y) { return new THREE.Vector3(Math.cos(y), 0, Math.sin(y)); }
function toWorld(origin, yaw, lx, ly, lz, out) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return out.set(origin.x + lx * c - lz * s, origin.y + ly, origin.z + lx * s + lz * c);
}
// physics runs in the shot's own frame (ball at origin, aim along -z)
function shotFrame(origin, yaw, live = false) { // live: the real shot, trees and all (previews fly clear)
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const wx = (lx, lz) => origin.x + lx * c - lz * s, wz = (lx, lz) => origin.z + lx * s + lz * c;
  const cupRel = HOLE.pinPos.clone().sub(origin);
  const solid = T.rocks.length || T.cave ? (lx, ly, lz) => { const n = T.solidAt(wx(lx, lz), origin.y + ly, wz(lx, lz)); return n && [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c]; } : null;
  return {
    groundAt: (lx, lz) => { const g = groundAt(wx(lx, lz), wz(lx, lz)); return g === null ? null : g - origin.y; },
    surfaceAt: (lx, lz) => physSurface(wx(lx, lz), wz(lx, lz)),
    solidAt: solid,
    treeAt: live && (treeField?.count || T.curtains.length) ? (lx, ly, lz) => {
      const X = wx(lx, lz), Z = wz(lx, lz), Y = origin.y + ly;
      if (T.curtains.length && T.curtainAt(X, Y, Z)) return { density: 3 }; // a waterfall knocks it down
      const r = treeField && treeField.count ? treeField.at(X, Y, Z) : null; if (!r || !r.n) return r;
      const n = r.n; return { n: [n[0] * c + n[2] * s, 0, -n[0] * s + n[2] * c] };
    } : null,
    cup: { x: cupRel.x * c + cupRel.z * s, z: -cupRel.x * s + cupRel.z * c },
    voidY: T.voidY - origin.y,
    wind: windInShot(windVec, yaw), altFt: COURSE.altFt || 0, tempF: tempF(), wallSoak: COURSE.wallSoak || 0,
  };
}
// the lie rules are shared with the range (src/lie.js): lieAdjust (the surface), the slope and the bad lie
// the slope under the ball, as the golfer stands: along the aim (+ = uphill) and across it (+ = rising to
// the right, which puts the ball above a right-hander's feet), in degrees
function lieSlope() {
  if (!T || state.lie === 'tee' || state.lie === 'green') return { up: 0, side: 0 };
  return slopeFromGradient(T.slopeAt(state.ball.x, state.ball.z), state.yaw);
}
// the shot as the lie lets it come off: surface, slope (uphill launches higher, ball above the feet pulls
// left, below pushes right), and in native desert sometimes a bad lie. luck=false for previews.
function lieShot(raw, luck = true) {
  const r = lieShotOf(raw, state.lie, lieSlope(), { luck: luck && !window.__noVar, gaussFn: gauss });
  if (r.badLie) state.badLie = true;
  return r.shot;
}
function clubShot(ci, pk) { return clubShotK(ci, POWERS[pk].k); }
function clubShotK(ci, k) { // k: swing length, fraction of full
  const c = CLUBS[ci];
  return { Speed: c.Speed * k, VLA: c.VLA + (1 - k) * 7, HLA: 0, TotalSpin: c.TotalSpin * (0.65 + 0.35 * k), SpinAxis: 0 };
}
const carryCache = new Map();
function carryFor(ci, pk, dy) { return carryForK(ci, POWERS[pk].k, dy); }
function carryForK(ci, k, dy, env) { // metres of carry to land at height dy relative to the ball
  // env: { headZ (wind along the shot, m/s; + = into you), altFt, tempF, lie }; default = this course now
  const E = env || { headZ: state.headZ || 0, altFt: COURSE.altFt || 0, tempF: tempF(), lie: state.lie };
  const key = ci + ':' + k.toFixed(3) + ':' + Math.round(dy) + ':' + E.lie + ':' + E.headZ.toFixed(1) + ':' + E.altFt + ':' + E.tempF;
  if (carryCache.has(key)) return carryCache.get(key);
  const g = Math.round(dy);
  // fly through open air and read off where the descending ball passes the target's height
  const r = simulate(lieAdjust(clubShotK(ci, k), E.lie), { groundAt: (x, z) => (Math.hypot(x, z) < 6 ? 0 : null), voidY: Math.min(g, 0) - 40, altFt: E.altFt, tempF: E.tempF, wind: { x: 0, z: E.headZ } });
  let v = 0, apexSeen = false;
  for (let i = 1; i < r.pts.length; i++) {
    const a = r.pts[i - 1].p, b = r.pts[i].p;
    if (b[1] < a[1]) apexSeen = true;
    if (apexSeen && a[1] >= g && b[1] < g) { const f = (a[1] - g) / (a[1] - b[1]); v = Math.hypot(a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f); break; }
  }
  carryCache.set(key, v); return v;
}
// Clubs and distances are the hitting player's (profiles, src/distances.js): only their bag is suggested, and in live
// play a club's carry here is the physics' tour carry scaled by their own (carryFor over stock: the level's estimate
// blended toward their shots). In test mode the simulated shot flies the tour table, so the suggestion stays on it.
const bagIdxNow = () => { const b = bagOf(profiles.current()).map(id => CLUBS.findIndex(c => c.id === id)).filter(i => i >= 0); return b.length ? b : CLUBS.map((c, i) => i); };
const ownFactor = ci => { if (tool.on) return 1; const e = profiles.current(); return e ? carryOf(e, CLUBS[ci].id).factor || 1 : 1; };
const PARTIAL_MAX = CLUBS.find(c => c.id === '5i').Speed;   // partial swings only with the 5 iron and shorter
function suggest(distM, dy) { // pick club + swing length whose carry best matches the target
  let best = null;
  const allowDriver = state.lie === 'tee';
  for (const ci of bagIdxNow()) {
    if (CLUBS[ci].id === 'DR' && !allowDriver) continue;
    const f = ownFactor(ci);
    for (let pk = 0; pk < POWERS.length; pk++) {
      if (pk > 0 && CLUBS[ci].Speed > PARTIAL_MAX) continue; // partial swings only with short irons and wedges
      const c = carryFor(ci, pk, dy) * f;
      // a target higher than this club can climb (under a rim): prefer the most lofted full swing
      const err = c <= 0 ? 1e6 - CLUBS[ci].VLA * 10 + pk : Math.abs(c - distM) + (pk > 0 ? 2 : 0) + (c < distM ? 1.5 : 0);
      if (!best || err < best.err) best = { ci, pk, err };
    }
  }
  return best;
}

// the swing length (fraction of full) that carries club ci to distM at height dy
function kFor(ci, distM, dy) {
  if (carryForK(ci, 1, dy) <= distM) return 1;
  let lo = 0.2, hi = 1;
  for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (carryForK(ci, m, dy) > distM) hi = m; else lo = m; }
  return (lo + hi) / 2;
}

/* ---------- targets & aim ---------- */
function targetPoint(i) {
  const t = HOLE.targets[i];
  return t.pin ? HOLE.pinPos.clone() : new THREE.Vector3(t.x, groundAt(t.x, t.z) ?? state.ball.y, t.z);
}
function availableTargets() { // only those still ahead of the ball
  const pinD = state.ball.distanceTo(HOLE.pinPos);
  return HOLE.targets.map((t, i) => ({ t, i, p: targetPoint(i) })).filter(o => o.t.pin || (o.p.distanceTo(HOLE.pinPos) < pinD - 15 && o.p.distanceTo(state.ball) > 25));
}
// aiming at a spot (a target, a tap on the course or the map) turns you to face it; dragging the
// aim line afterwards (or the arrow keys) swings the shot without turning the view
function aimAt(p, autoClub = true) {
  const d = p.clone().sub(state.ball); d.y = 0;
  state.yaw = state.camYaw = Math.atan2(d.x, -d.z); state.aimPoint = p.clone();
  state.headZ = windInShot(windVec, state.yaw).z;
  if (autoClub) {
    const dist = Math.hypot(d.x, d.z), dy = (p.y - state.ball.y);
    const s = suggest(dist, dy); state.sugg = s.ci; state.suggK = kFor(s.ci, dist, dy);
    state.aimDist = dist; state.aimDy = dy;
    tool.suggest({ club: s.ci });
    // aiming by hand: set the swing length that gets your club there (you can change it on the bar)
    const t = tool.settings;
    if (!t.autoAim) tool.setPct((t.clubAuto ? state.suggK : kFor(t.club, dist, dy)) * 100, { silent: true });
  }
  applyTool();
}
// The simulated-shot tool: Auto plays the suggested club. With auto-aim the swing length is
// whatever reaches your target; without it, it's the tool's bar (set for you when you pick a
// target or tap a spot). Trajectory and shape change the ball itself.
function applyTool() {
  const s = tool.settings;
  state.club = s.clubAuto ? (state.sugg ?? state.club) : s.club;
  state.k = !s.autoAim ? s.pct / 100 : s.clubAuto ? (state.suggK ?? 1) : kFor(state.club, state.aimDist || 0, state.aimDy || 0);
  updatePreview(); renderPlan();
}
function planShot() {
  const s = tool.settings, b = clubShotK(state.club, state.k), t = TRAJ_MUL[s.traj] || TRAJ_MUL.normal;
  return { Speed: b.Speed * t.speed, VLA: b.VLA * t.vla, HLA: -s.axis * 0.37, TotalSpin: b.TotalSpin * t.spin, SpinAxis: s.axis };
}
function selectTarget(i) { state.target = i; state.aimCustom = null; aimAt(targetPoint(i)); }

/* ---------- preview ---------- */
let pvTimer = 0;
// Auto-aim: turn the shot so it lands right on the spot you're aiming at, curve and all.
function landLocal(r) { const li = r.pts.findIndex(p => p.phase !== 'flight'); let k = li; if (k < 0) { k = r.pts.findIndex((p, i) => i > 10 && p.p[1] < 0); if (k < 0) k = r.pts.length - 1; } return r.pts[k].p; }
function updatePreview() {
  if (pvTimer) return; // at most one preview per 30 ms (it reads the latest aim when it runs, so a drag stays smooth)
  pvTimer = setTimeout(() => {
    pvTimer = 0;
    let fr = shotFrame(state.ball, state.yaw);
    let r = simulate(lieShot(planShot(), false), fr);
    if (tool.autoAim && state.aimPoint) {
      const want = Math.atan2(state.aimPoint.x - state.ball.x, -(state.aimPoint.z - state.ball.z));
      for (let it = 0; it < 2; it++) {
        const l = landLocal(r), off = Math.atan2(l[0], -l[2]), err = Math.atan2(Math.sin(want - state.yaw - off), Math.cos(want - state.yaw - off));
        if (Math.abs(err) < 0.0005) break;
        state.yaw += err; fr = shotFrame(state.ball, state.yaw); r = simulate(lieShot(planShot(), false), fr);
      }
    }
    state.preview = r;
    const pts = r.pts, li = pts.findIndex(p => p.phase !== 'flight');
    const arr = [], tmpV = new THREE.Vector3();
    const end = li < 0 ? pts.length - 1 : li;
    for (let i = 0; i <= end; i += 6) { toWorld(state.ball, state.yaw, pts[i].p[0], pts[i].p[1], pts[i].p[2], tmpV); arr.push(tmpV.x, tmpV.y, tmpV.z); }
    setLine(previewArc, arr);
    let landW;
    if (li >= 0) landW = toWorld(state.ball, state.yaw, ...pts[li].p, new THREE.Vector3());
    else { // never landed: mark where it passes the ball's height
      let k = pts.findIndex((p, i) => i > 10 && p.p[1] < 0); if (k < 0) k = pts.length - 1;
      landW = toWorld(state.ball, state.yaw, ...pts[k].p, new THREE.Vector3());
    }
    const surf = r.outcome === 'void' ? 'void' : surfaceAt(landW.x, landW.z);
    const endW = toWorld(state.ball, state.yaw, ...pts.at(-1).p, new THREE.Vector3());
    const restSurf = r.outcome === 'void' ? 'void' : r.outcome === 'holed' ? 'holed' : surfaceAt(endW.x, endW.z);
    const col = { fairway: 0x8fdc8a, fringe: 0x8fdc8a, firstcut: 0xb8dc8a, tee: 0x8fdc8a, green: 0x8fdc8a, rough: 0xf5c542, desert: 0xf5a142, waste: 0xf5a142, sand: 0xe8d29a, water: 0xff7b6b, void: 0xff7b6b, holed: 0x8fdc8a }[restSurf] ?? 0xf5c542;
    aimRing.material.color.set(col); aimFill.material.color.set(col);
    const carryM = Math.hypot(pts[end].p[0], pts[end].p[2]);
    const latSd = Math.max(1.5, carryM * 0.05), depSd = Math.max(1.5, carryM * 0.045);
    for (const m of [aimRing, aimFill]) { m.position.copy(landW); m.position.y += 0.05; m.scale.set(latSd * 1.4, 1, depSd * 1.4); m.rotation.y = -state.yaw; m.visible = state.phase === 'address' && TEST; }
    restDot.position.copy(endW); restDot.position.y += 0.05; restDot.visible = state.phase === 'address' && r.outcome !== 'void' && TEST;
    if (!TEST) previewArc.visible = false; // the predicted shot only in test mode
    state.previewAim = { land: landW.clone(), rest: r.outcome === 'void' ? null : endW.clone(), color: '#' + new THREE.Color(col).getHexString(), lat: latSd * 1.4, dep: depSd * 1.4 };
    state.previewLand = landW;
    const names = { ...LIE_NAMES, void: VOID_TEXT[1].replace('Ends in', 'In'), holed: 'In the hole' };
    const carryYd = Math.round(r.carry);
    $('pvText').innerHTML = r.outcome === 'void'
      ? `<b style="color:var(--bad)">${carryYd > 0 && r.landed ? carryYd + ' carry · ' : ''}${VOID_TEXT[1]}</b>`
      : `${carryYd} carry · ${yd(Math.hypot(endW.x - state.ball.x, endW.z - state.ball.z))} total · <b style="color:${lieColor(restSurf)}">${names[restSurf]}</b>`;
    $('pvDot').style.background = '#' + new THREE.Color(col).getHexString();
  }, 30);
}

/* ===================== UI ===================== */
// what the lie and the air do to this club's carry, as fractions (+0.12 = 12% further): the lie against a fairway lie
// here, the air (altitude and temperature) against sea level at 72°F, both through the flight model
function distEffects() {
  const ci = state.club, k = state.k || 1;
  const here = { headZ: 0, altFt: COURSE.altFt || 0, tempF: tempF(), lie: 'fairway' };
  const base = carryForK(ci, k, 0, here) || 1;
  const sea = carryForK(ci, k, 0, { headZ: 0, altFt: 0, tempF: 72, lie: 'fairway' }) || base;
  const lie = state.lie && state.lie !== 'green' ? carryForK(ci, k, 0, { ...here, lie: state.lie }) / base - 1 : 0;
  return { air: base / sea - 1, lie };
}
function renderPlan() {
  const tw = $('targets');
  const av = availableTargets();
  tw.innerHTML = '';
  av.forEach(o => {
    const b = document.createElement('button'); b.className = 'tgt';
    const d = Math.hypot(o.p.x - state.ball.x, o.p.z - state.ball.z), dy = o.p.y - state.ball.y;
    b.innerHTML = `<b>${o.t.name}</b><span>${yd(d)} yd${Math.abs(dy) > 2 ? ` · ${dy > 0 ? '↑' : '↓'}${Math.round(Math.abs(dy))} m` : ''}</span>`;
    b.setAttribute('aria-pressed', String(!state.aimCustom && state.target === o.i));
    b.onclick = () => { if (state.phase === 'address') { selectTarget(o.i); planning(); } };
    tw.appendChild(b);
  });
  if (state.rimDrop && state.phase === 'address') {
    const b = document.createElement('button'); b.className = 'tgt drop';
    b.innerHTML = `<b>Back up top</b><span>+1 stroke</span>`;
    b.onclick = () => { if (state.phase !== 'address' || !state.rimDrop) return; state.strokes++; state.ball.copy(state.rimDrop); state.lie = surfaceAt(state.ball.x, state.ball.z); state.rimDrop = null; toast('Back up top', '+1. Dropped beside where it went over the rim.', 2600); nextLie(); };
    tw.appendChild(b);
  }
  if (state.aimCustom) { const b = document.createElement('button'); b.className = 'tgt'; b.setAttribute('aria-pressed', 'true'); b.innerHTML = `<b>Your spot</b><span>${yd(Math.hypot(state.aimCustom.x - state.ball.x, state.aimCustom.z - state.ball.z))} yd</span>`; tw.appendChild(b); }
  const lieNames = { tee: 'Tee box', fairway: 'Fairway', fringe: 'Fringe', firstcut: (GROVE ? 'Moss' : 'First cut') + ' −2%', rough: (LINKS ? 'Fescue' : GROVE ? 'Fern' : 'Rough') + ' −6%', sand: (KINGDOM || LINKS ? 'Dune' : 'Bunker') + ' −14%', waste: (KINGDOM || BAY ? 'Sand' : 'Waste area') + ' −6%', desert: (CAVE ? 'Cave floor' : KINGDOM || CLOUD || BAY ? 'Rock' : GROVE ? 'Root' : MESA ? 'Native' : 'Rough') + ' −10%', green: 'Green', pot: 'Pot bunker: out ~85 yd at most', tussock: 'Dune grass: hack out ~50 yd', beach: (GROVE ? 'Leaf litter' : BAY ? 'Wet sand' : 'Beach') + ' −3%' };
  const pct = state.k < 0.995 ? ` · ${Math.round(state.k * 100)}%` : '';
  const L = lieSlope(), slopeTxt = [Math.abs(L.up) >= 2 ? `${L.up > 0 ? 'uphill' : 'downhill'} ${Math.round(Math.abs(L.up))}°` : '', Math.abs(L.side) >= 2 ? `ball ${L.side > 0 ? 'above' : 'below'} feet` : ''].filter(Boolean).join(', ');
  // the lie and the air, as they change this club's carry (worked out through the flight model, so they're the club's
  // own numbers: thin air helps a wedge more than a driver, rough costs a driver more than a wedge)
  const fx = distEffects(), sgn = v => (v > 0 ? '+' : '−') + Math.abs(Math.round(v * 100)) + '%';
  const lieName = (lieNames[state.lie] || state.lie).replace(/ −\d+%$/, '');
  const capped = state.lie === 'pot' || state.lie === 'tussock';
  const lieTxt = lieName + (!capped && Math.abs(fx.lie) >= 0.01 ? ' ' + sgn(fx.lie) : '');
  $('pvLie').textContent = `${CLUBS[state.club].name}${pct} · Lie: ${lieTxt}${slopeTxt ? ' · ' + slopeTxt : ''}`;
  const lieEl = $('vLie');
  if (lieEl) {
    lieEl.hidden = state.lie === 'green';
    lieEl.innerHTML = `<span class="lbl">Lie</span> <b style="color:${lieColor(state.lie)}">${lieTxt}</b>` +
      (Math.abs(fx.air) >= 0.01 ? ` <span class="sep">·</span> <span class="lbl">Air</span> <b>${sgn(fx.air)}</b>` : '');
    lieEl.title = Math.abs(fx.air) >= 0.01 ? `Carry with this club against a fairway lie, and against sea level at 72°F (${(COURSE.altFt || 0).toLocaleString()} ft, ${tempF()}°F here)` : 'Carry with this club against a fairway lie';
  }
  $('vClub').textContent = CLUBS[state.club].name + pct;
  if (state.lastSentClub !== state.club) { state.lastSentClub = state.club; launchMonitor.setPlayer({ club: CLUBS[state.club].id }); }
  renderPics();
}
// "plays like": the card yardage after the climb or drop to the green and the course's altitude and
// temperature, from the flight model (a 7 iron's carry; wind is shown separately)
function playsLike(h) {
  const ty = groundAt(h.tee[0], h.tee[1]), dy = h.pinPos.y - ty, y = yardsOf(h);
  const sea = { headZ: 0, altFt: 0, tempF: 72, lie: 'fairway' }, here = { headZ: 0, altFt: COURSE.altFt || 0, tempF: tempF(), lie: 'fairway' };
  const flatSea = carryForK(4, 1, 0, sea), flatHere = carryForK(4, 1, 0, here);
  const dyc = Math.min(dy, 16), drop = carryForK(4, 1, dyc, here);
  const elev = drop > 0 && Math.abs(dyc) > 0.5 ? (flatHere - drop) * (dy / dyc) : 0;
  return { yards: Math.round(y * flatSea / flatHere + elev / M_PER_YD), dy };
}
function renderHoleCard() {
  const h = HOLE, n = state.holeIdx + 1, y = yardsOf(h);
  $('hName').textContent = h.name;
  const pl = h.playsLike;
  $('hMeta').textContent = `Hole ${n} · Par ${h.par} · ${y} yd` + (pl && Math.abs(pl.yards - y) >= 4 ? ` · plays ${pl.yards}` : '');
  $('hStroke').textContent = state.phase === 'holed' ? state.strokes : state.strokes + 1;
  const d = Math.hypot(HOLE.pinPos.x - state.ball.x, HOLE.pinPos.z - state.ball.z);
  $('hPin').innerHTML = state.lie === 'green' ? Math.round(d / 0.3048) + '<small>ft</small>' : yd(d) + '<small>yd</small>';
}
function lr(v, unit = '') { const a = Math.abs(v); if (a < 0.5) return '0' + unit; return `${a.toFixed(a < 10 ? 1 : 0)}${unit} <span class="${v < 0 ? 'L' : 'R'}">${v < 0 ? 'L' : 'R'}</span>`; }
function showReadout(r, shot, res) {
  $('vCarry').innerHTML = (r.landed ? Math.round(r.carry) : '—') + '<small>yd</small>';
  $('vTotal').innerHTML = r.outcome === 'void' ? '—' : Math.round(r.total) + '<small>yd</small>';
  $('vOff').innerHTML = lr(r.offline);
  $('vApex').innerHTML = Math.round(r.apexFt) + '<small>ft</small>';
  $('vSpd').innerHTML = shot.Speed.toFixed(1) + '<small>mph</small>';
  $('vVla').innerHTML = shot.VLA.toFixed(1) + '<small>°</small>';
  $('vSpin').innerHTML = Math.round(shot.TotalSpin).toLocaleString() + '<small>rpm</small>';
  $('vAxis').innerHTML = lr(shot.SpinAxis, '°');
  $('vRes').innerHTML = res || '—';
}
let toastT = 0;
function toast(title, msg, ms = 2600) { const t = $('toast'); t.innerHTML = `<b>${title}</b>${msg || ''}`; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function setPhaseUI() {
  const onGreen = state.phase === 'putt';
  $('swingUI').hidden = onGreen || state.phase === 'holed' || state.phase === 'rolling' || state.phase === 'watch'; $('putt').hidden = !(onGreen || state.phase === 'rolling');
  tool.setEnabled(state.phase === 'address');
  $('puttBtn').disabled = state.phase !== 'putt';
  $('dock').style.visibility = state.phase === 'intro' || state.phase === 'setup' ? 'hidden' : 'visible';
  $('holeCard').style.visibility = state.phase === 'setup' ? 'hidden' : 'visible';
  $('targetsBox').hidden = state.phase !== 'address';
  if (state.phase !== 'address' && tool.isOpen) tool.open(false);

  $('skip').hidden = state.phase !== 'intro';
  $('setup').hidden = state.phase !== 'setup';
  $('intro').hidden = state.phase !== 'intro';
  renderHoleCard();
  renderPics();
  roomDraw();
}

/* ===================== the picture bar (src/shot-pictures.js) ===================== */
// Each corner keeps its place and has two states (the brief's section 5): the shot ahead before the swing (the lie
// bottom left, the ask right upper, the wind right lower) and the shot hit after it (impact, the flight with where it
// finished and what is left, spin and direction). After a shot the shot hit stays at the next lie until the next
// swing (Rhys, 5 December) or until you plan the next one (a target, a map tap, a club): then the shot ahead. A tap on
// the right corner flips between the two. On the green the pictures step aside for the putting view.
const TEST = testMode();
document.body.classList.toggle('test', TEST);
const picsEl = $('pics');
const pics = { show: 'ahead', cur: null, last: null, note: '' };
const yardsOf2 = m => m / M_PER_YD;
const pctTxt = v => `${v > 0 ? '+' : '−'}${Math.abs(Math.round(v * 100))}% carry`;
const kindNow = ci => PIC.clubKind(CLUBS[ci].id);
function picData(rec, partial) { return PIC.readShot(rec.shot, partial ? null : rec.r, { clubDelivery: CLUB_DELIVERY[CLUBS[rec.club].id], trusted: clubTrust(rec.shot).ok }); }
function windNow() {
  const w = windInShot(windVec || { x: 0, z: 0 }, state.yaw), mph = Math.hypot(w.x, w.z) / 0.44704;
  return { mph: mph < 0.5 ? 0 : mph, from: Math.atan2(-w.x, w.z) / DEG2 };
}
const DEG2 = Math.PI / 180;
function aheadParts(parts) {
  const fx = distEffects(), L = lieSlope(), ci = state.club, k = state.k || 1;
  const air = Math.abs(fx.air) >= 0.01 ? `Air ${pctTxt(fx.air).replace(' carry', '')} · ${(COURSE.altFt || 0).toLocaleString()} ft, ${tempF()}°F` : '';
  const capped = state.lie === 'pot' || state.lie === 'tussock';
  parts.left.push(PIC.lieFigure({ surface: state.lie, name: lieLabel(state.lie, state.ball.x, state.ball.z), up: Math.round(Math.tan(L.up * DEG2) * 100), side: Math.round(Math.tan(L.side * DEG2) * 100),
    effect: capped ? (state.lie === 'pot' ? 'out ~85 yd at most' : 'hack out ~50 yd') : Math.abs(fx.lie) >= 0.01 ? pctTxt(fx.lie) : '', extra: air }, { kind: kindNow(ci) }));
  const w = windNow();
  let wfx = 0;
  if (w.mph) { const c1 = carryForK(ci, k, 0), c0 = carryForK(ci, k, 0, { headZ: 0, altFt: COURSE.altFt || 0, tempF: tempF(), lie: state.lie }); if (c0 > 0) wfx = c1 / c0 - 1; }
  parts.right.push(PIC.windFigure({ mph: w.mph, from: w.from, effect: Math.abs(wfx) >= 0.01 ? pctTxt(wfx) : '' }));
  const p = state.aimCustom || state.aimPoint;
  if (p) {
    const d = Math.hypot(p.x - state.ball.x, p.z - state.ball.z), dy = p.y - state.ball.y;
    const t = state.aimCustom ? 'Your spot' : (HOLE.targets[state.target] || {}).name || '';
    const base = carryForK(ci, k, 0, { headZ: 0, altFt: 0, tempF: 72, lie: 'fairway' }), here = carryForK(ci, k, dy);
    parts.right.push(PIC.askFigure({ yards: yardsOf2(d), dyFt: dy / 0.3048, name: t, plays: here > 0 ? yardsOf2(d) * base / here : null }));
  }
}
function shotParts(parts, rec, partial, totalLater) {
  const det = picsDetail(), d = picData(rec, partial), kind = kindNow(rec.club);
  if (det) parts.left.push(PIC.fromAboveFigure(d, { kind, lefty: lefty() }));
  parts.left.push(PIC.impactFigure(d, { detailed: det, kind }));
  const fd = totalLater ? { ...picData(rec), total: null } : d;
  parts.right.push(PIC.spinFigure(d, { detailed: det, lefty: lefty() }), PIC.flightFigure(fd, { detailed: det, note: partial || totalLater ? '' : rec.note || '' }));
}
// the hole map's yardages: back, pin and front of the green along the line from the ball through the pin, and up to
// three hazards (the carry to clear one the aim line crosses, else the distance to reach it); from the tee on a par 4
// or 5 only the pin for the green
const HAZ = s => s === 'sand' || s === 'pot' ? 'sand' : s === 'water' ? 'water' : s === 'void' ? 'void' : null;
function hazColor(kind, x, z) {
  if (kind === 'sand') return '#e8d29a';
  if (kind === 'void') return '#b8c6d8';
  if (EMBER) return '#ff8a4a';
  if (VALLEY && VW.isTar && VW.isTar(HOLE, x, z)) return '#b9a48e';
  if (RING && RW.isGlass(HOLE, x, z)) return '#a8dcff';
  return '#6fc0e6';
}
function mapYards() {
  const wrap = $('minimapWrap'); if (wrap.hidden || !minimap.toCanvas) return null;
  const cv = $('minimap').getBoundingClientRect(), wr = wrap.getBoundingClientRect(), out = [];
  const pt = (x, z, value, color) => { const c = minimap.toCanvas(x, z); if (!c) return; const sx = cv.left + c[0], sy = cv.top + c[1]; if (sx < cv.left - 1 || sx > cv.right + 1 || sy < cv.top - 1 || sy > cv.bottom + 1) return; out.push({ x: sx, y: sy, value, color }); };
  const b = state.ball, pin = HOLE.pinPos, dx = pin.x - b.x, dz = pin.z - b.z, D = Math.hypot(dx, dz) || 1, ux = dx / D, uz = dz / D;
  // the green along the ball-to-pin line
  let front = null, back = null;
  for (let s = Math.max(0, D - 70); s <= D + 45; s += 0.5) { const x = b.x + ux * s, z = b.z + uz * s; if (surfaceAt(x, z) === 'green') { if (front == null) front = s; back = s; } else if (front != null && s > D) break; }
  const teeLong = state.lie === 'tee' && HOLE.par >= 4;
  if (front != null && !teeLong && front < D - 1) pt(b.x + ux * front, b.z + uz * front, yardsOf2(front), '#ffffff');
  pt(pin.x, pin.z, yardsOf2(D), '#f5c542');
  if (back != null && !teeLong && back > D + 1) pt(b.x + ux * back, b.z + uz * back, yardsOf2(back), '#ffffff');
  // hazards: crossings of the aim line, then bunkers beside it
  const a = state.aimPoint || pin, ax = a.x - b.x, az = a.z - b.z, A = Math.hypot(ax, az) || 1, vx = ax / A, vz = az / A, reach = Math.max(A, D) + 20, haz = [];
  let run = null;
  for (let s = 8; s <= reach; s += 1) {
    const x = b.x + vx * s, z = b.z + vz * s, h = HAZ(surfaceAt(x, z));
    if (h && !run) run = { kind: h, s0: s, x, z };
    else if (!h && run) { haz.push({ ...run, s1: s, lat: 0 }); run = null; }
  }
  if (run) haz.push({ ...run, s1: reach, lat: 0 });
  for (const B of T.features.bunkers || []) {
    const rx = B.x - b.x, rz = B.z - b.z, along = rx * vx + rz * vz, lat = Math.abs(rx * -vz + rz * vx), r = Math.max(B.rx || 0, B.rz || 0);
    if (along < 25 || along > reach || lat < r * 0.6 || lat > 40 + r) continue;
    if (haz.some(h => h.kind === 'sand' && Math.hypot(h.x - B.x, h.z - B.z) < r + 6)) continue;
    const reachD = Math.max(5, Math.hypot(rx, rz) - r);
    haz.push({ kind: 'sand', s0: reachD, s1: null, x: B.x - (rx / Math.hypot(rx, rz)) * r, z: B.z - (rz / Math.hypot(rx, rz)) * r, lat });
  }
  haz.sort((p, q) => p.lat - q.lat || p.s0 - q.s0);
  for (const h of haz.slice(0, teeLong ? 3 : 2)) pt(h.x, h.z, yardsOf2(h.lat === 0 && h.s1 != null ? h.s1 : h.s0), hazColor(h.kind, h.x, h.z));
  return { items: out, x: wr.left - 5, top: wr.top, bottom: wr.bottom };
}
function renderPics() {
  if (!picsEl || !HOLE) return;
  const W = picsEl.clientWidth || innerWidth, H = picsEl.clientHeight || innerHeight;
  const ph = state.phase, parts = { left: [], right: [], bottom: [], screen: [] };
  const playing = ph === 'address' || ph === 'flight' || ph === 'rest';
  if (!playing) { picsEl.innerHTML = ''; return; } // the flyover, setup, the green: the pictures step aside
  const f = state.flight;
  if ((ph === 'flight' || ph === 'rest') && pics.cur) {
    const landed = ph === 'rest' || state.t >= f.W[f.r.landIdx].t;
    shotParts(parts, pics.cur, !landed, landed && ph === 'flight');
  } else if (pics.show === 'shot' && pics.last) shotParts(parts, pics.last, false, false);
  else aheadParts(parts);
  const ready = ph === 'address' && (tool.on || launchMonitor.live);
  const auto = tool.settings.clubAuto;
  parts.bottom.push(PIC.clubLabel(CLUBS[state.club].name + (auto ? '' : ' ✓'), ready ? 'ready' : 'wait'));
  const my = mapYards(); if (my && my.items.length) parts.screen.push(PIC.mapYardsFigure(my.items, { x: my.x, top: my.top, bottom: my.bottom, size: W < 760 ? 12 : 13 }));
  const c = PIC.compose(parts, W, H, { pad: PIC.safePad() });
  picsEl.setAttribute('viewBox', c.viewBox); picsEl.innerHTML = c.svg;
}
// planning the next shot brings the shot ahead back
function planning() { if (pics.show !== 'ahead') { pics.show = 'ahead'; renderPics(); } }
picsEl.addEventListener('click', e => {
  const t = e.target;
  if (t.closest('.pv-club')) { clubTap(); return; }
  if (t.closest('.pv-impact,.pv-spin,.pv-flight,.pv-ask,.pv-wind,.pv-lie') && state.phase === 'address' && pics.last) { pics.show = pics.show === 'ahead' ? 'shot' : 'ahead'; renderPics(); }
});
// the club label's strip: the bag with each club's typical carry (My game's Bag, else stock); Auto puts the suggestion back
// the hitting player's carry (src/distances.js: their level's estimate blended toward their own shots), stock with nobody
function typicalCarry(i) { return Math.round(carryOf(profiles.current(), CLUBS[i].id).carry); }
function clubTap() {
  if (!tool.on && !launchMonitor.live) { toast('The R10 isn’t connected', 'Connect it to swing.', 2200); $('lmBtn').click(); return; }
  const el = $('clubStrip');
  if (!el.hidden) { el.hidden = true; return; }
  const auto = tool.settings.clubAuto;
  el.innerHTML = `<button type="button" class="auto" data-i="auto" aria-pressed="${auto}"><b>Auto</b><span>${CLUBS[state.sugg ?? state.club].id}</span></button>` + bagIdxNow().map(i => `<button type="button" data-i="${i}" aria-pressed="${!auto && i === state.club}"><b>${CLUBS[i].id}</b><span>${typicalCarry(i)}</span></button>`).join('');
  el.hidden = false;
}
$('clubStrip').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (state.phase === 'address') { tool.setClub(b.dataset.i === 'auto' ? null : +b.dataset.i); applyTool(); planning(); }
  $('clubStrip').hidden = true; renderPics();
});
launchMonitor.addEventListener('status', () => renderPics());
addEventListener('resize', () => setTimeout(renderPics, 60));
window.__pics = { pics, render: renderPics }; // test hook

/* ===================== audio ===================== */
const audio = { ctx: null };
// a live shot can arrive before any tap; browsers only let audio start after one
addEventListener('pointerdown', () => { if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume(); }, { passive: true });
function initAudio() {
  if (audio.ctx) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); audio.ctx = ctx;
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 340; bp.Q.value = 0.4;
    const amb = ctx.createGain(); amb.gain.value = 0; src.connect(bp).connect(amb).connect(ctx.destination); src.start();
    amb.gain.setTargetAtTime(state.sound ? 0.05 : 0, ctx.currentTime, 1);
    audio.amb = amb; audio.noise = buf;
  } catch (e) { audio.ctx = null; }
}
function strikeSound(wood, q) {
  const ctx = audio.ctx; if (!ctx || !state.sound) return;
  const t = ctx.currentTime, n = ctx.createBufferSource(); n.buffer = audio.noise;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = wood ? 3600 : 2600; bp.Q.value = wood ? 1.4 : 0.9;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
  const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.8 * q, t + 0.002); g.gain.exponentialRampToValueAtTime(0.001, t + (wood ? 0.16 : 0.09));
  n.connect(bp).connect(hp).connect(g).connect(ctx.destination); n.start(t, Math.random()); n.stop(t + 0.25);
  const o = ctx.createOscillator(); o.frequency.setValueAtTime(wood ? 1650 : 980, t); o.frequency.exponentialRampToValueAtTime(wood ? 900 : 380, t + 0.06);
  const og = ctx.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(wood ? 0.5 : 0.65, t + 0.003); og.gain.exponentialRampToValueAtTime(0.0001, t + (wood ? 0.22 : 0.08));
  o.connect(og).connect(ctx.destination); o.start(t); o.stop(t + 0.3);
}
function tick(freq, len, vol) {
  const ctx = audio.ctx; if (!ctx || !state.sound) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + 0.05);
}

/* ===================== swings ===================== */
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function realSwing(base) {
  const s = { ...base }, face = gauss() * 1.5, path = gauss() * 2.0, strike = Math.random();
  if (window.__noVar) return { ...base, HLA: 0, SpinAxis: 0 };
  s.HLA = (base.HLA || 0) + face * 0.8 + path * 0.2;
  s.SpinAxis = (base.SpinAxis || 0) + (face - path) * 1.6 + gauss() * 1.2;
  s.Speed = base.Speed * (1 + gauss() * 0.012);
  s.VLA = base.VLA + gauss() * 0.9;
  s.TotalSpin = base.TotalSpin * (1 + gauss() * 0.07);
  if (strike < 0.07) { s.Speed *= 0.93; s.VLA -= 2.5; s.TotalSpin *= 0.78; }
  else if (strike < 0.12) { s.Speed *= 0.9; s.VLA += 2; s.TotalSpin *= 1.15; }
  return s;
}
// Live launch-monitor entry point (GSPro Open Connect v1 BallData). A local bridge can call this per shot.
// Real shots from the R10 arrive through the bridge (see src/launch-monitor.js).
// On the green the app putts for you, since the R10 doesn't read putts well.
// A real swing that arrives a moment early (the last ball still flying or settling) is held and played as
// soon as the next lie is ready; on the hole's flyover it ends the flyover and plays.
const liveQ = createLiveQueue({
  ready: () => state.phase === 'address', canHold: () => state.phase === 'flight' || state.phase === 'rest', play: shot => launch(shot),
  onHold: () => toast('Swing received', 'It plays when the ball is ready.', 2200),
  onDrop: (s, why) => { if (why === 'too-early') toast('Swing not counted', 'It came before the ball was ready.', 2400); else if (state.phase === 'putt' || state.phase === 'rolling') toast('On the green', 'Tap Putt to putt.', 2000); else if (state.phase === 'watch') toast('Not your turn yet', `${roomUpName()} is up. Swing when it's you.`, 2400); },
});
function receiveShot(shot) { initAudio(); if (state.phase === 'intro') endIntro(); liveQ.push(shot); }
keepAwake();
// every live shot goes in the session record (My game's On the course tab)
recorder.attach(launchMonitor, { page: 'course', mode: 'course', club: () => CLUBS[state.club].id, tune: courseTune(COURSE.id) });
// play data (play-log.js): the round in play, its hole records and the round record (claude/brief-play-data.md)
let playStore = null; try { playStore = localStorage; } catch (e) { playStore = null; }
const playLog = createPlayLog({ storage: playStore, key: `vibegolf.course.${CID}.play`, courseId: COURSE.id, recordSim: recorder.recordsSim });
const playCond = () => ({ time: cond.time, wind: cond.wind, windFrom: cond.windFrom, weather: cond.weather, temp: cond.temp });
function logRound(finished) {
  const at = finished ? null : state.phase === 'holed' ? { hole: state.holeIdx + 1, holed: true } : { hole: state.holeIdx + 1, stroke: state.strokes };
  const n = nPlayers(), was = state.turn;
  // a round of several players: one round record each, stamped with that player (turn set while it's written)
  for (let j = 0; j < n; j++) {
    if (n > 1) setTurn(j);
    const e = entryNow(), teeId = (e && e.tee) || cond.tee, ts = COURSE.teeSets.find(x => x.id === teeId) || {};
    const r = playLog.round({ scores: HOLES.map((h, i) => state.cards[j][i] ?? null), pars: HOLES.map(h => h.par), tee: teeId, teeName: ts.name || null, teeColor: ts.color || null, courseName: COURSE.name, cond: playCond(), rolls: state.rolls || null, tune: courseTune(COURSE.id), at }, finished && j === n - 1);
    if (r) { if (n > 1) { r.rid += `.p${j + 1}`; r.players = n; r.seat = j + 1; } if (room) { r.room = ROOM_ID; r.roomPlayers = room.core.active().length; } recorder.round(r); }
  }
  if (n > 1) setTurn(was);
}
addEventListener('pagehide', () => { // left mid-round: the round record says where (resumed and finished later, the same record is rewritten)
  if (state.phase === 'setup' || !playLog.rid) return;
  if (state.strokes > 0 || state.cards.some(c => c.some(v => v != null))) logRound(false);
});
launchMonitor.addEventListener('shot', e => receiveShot(e.detail));
mountLaunchMonitorUI({ dot: document.getElementById('lmDot'), text: document.getElementById('lmText'), button: document.getElementById('lmBtn'), compact: true });
window.Aerie = { receiveShot(msg) { const b = msg.BallData || msg; if (b.Speed > 0) receiveShot({ Speed: +b.Speed, VLA: +b.VLA, HLA: +(b.HLA || 0), TotalSpin: +b.TotalSpin, SpinAxis: +(b.SpinAxis || 0) }); } };

function swing(s = { ideal: false }) { if (state.phase !== 'address') return; initAudio(); launch(s.ideal ? planShot() : realSwing(planShot())); }
function launch(raw) {
  state.badLie = false;
  if (!recorder.idOf(raw)) recorder.capture(raw, { live: false });   // a simulated swing: kept only with ?recsim=1
  { const rec = recorder.get(recorder.idOf(raw)); playLog.shot(!!(rec && rec.live)); }
  const shot = lieShot(raw);
  if (state.badLie) toast('Bad lie', 'It sat down in the scrub.', 1800);
  const fr = shotFrame(state.ball, state.yaw, true);
  const r = simulate(shot, fr);
  const W = r.pts.map(p => ({ t: p.t, phase: p.phase, w: toWorld(state.ball, state.yaw, p.p[0], p.p[1], p.p[2], new THREE.Vector3()) }));
  const lift = state.lie === 'tee' ? 0.045 : 0.0;
  W.forEach(p => { p.w.y += lift * Math.max(0, 1 - p.t * 4); });
  const li = W.findIndex(p => p.phase !== 'flight');
  r.landIdx = li < 0 ? W.length - 1 : li;
  r.apexT = W.reduce((b, p) => p.w.y > b.y ? { y: p.w.y, t: p.t } : b, { y: -1e9, t: 0 }).t;
  state.flight = { r, shot, raw, W, from: state.ball.clone(), fromLie: state.lie, arr: [], aim: state.previewLand ? state.previewLand.clone() : null, k: state.k };
  // on a projector the real ball covers the way to the screen: the tracer starts where it goes through, square to the
  // way you face (src/stance.js screenCross)
  { const fl = state.flight; fl.cross = SCREEN ? screenCross(W.length, i => [W[i].w.x, W[i].w.y, W[i].w.z], i => W[i].t, fl.from, dirFromYaw(state.camYaw), SCREEN.dist) : null;
    if (fl.cross && fl.cross.t > 0) { ball.visible = false; fl.hidBall = true; } }
  state.t = 0; state.phase = 'flight'; state.strokes++;
  if (room) room.post('shot', { h: state.holeIdx, s: state.strokes, from: [state.ball.x, state.ball.y, state.ball.z].map(v => Math.round(v * 100) / 100), yaw: Math.round(state.yaw * 1e4) / 1e4, pts: thinPath(W.map(p => [p.w.x, p.w.y, p.w.z])), dur: Math.round(W.at(-1).t * 100) / 100 });
  // the Overlook's pterosaur takes off from its spire with the round's first tee shot on its hole, once a round
  if (VALLEY && mesaCtx && mesaCtx.ptero && mesaCtx.ptero.atTee && state.strokes === 1 && !state.once.has('ptero')) { mesaCtx.ptero.launch(); state.once.add('ptero'); }
  for (const m of [aimRing, aimFill, restDot]) m.visible = false; previewArc.visible = false;
  oldTracers.forEach(l => { l.material.opacity *= 0.5; });
  setPhaseUI();
  showReadout({ ...r, carry: 0, landed: false, outcome: 'void', total: 0 }, shot, '…');
  pics.cur = { club: state.club, shot: raw, r }; pics.show = 'shot'; $('clubStrip').hidden = true; renderPics();
  strikeSound(CLUBS[state.club].tee, 1);
  camState.cut = true; camState.landCut = false;
  const lp = W[r.landIdx].w;
  camState.landAt = lp.clone(); camState.landDir = lp.clone().sub(state.ball).setY(0).normalize();
}

// the shot hit stays up at the next lie (the picture bar): where it finished and what is left
function keepShot(where) {
  if (!pics.cur) return;
  const d = Math.hypot(HOLE.pinPos.x - state.ball.x, HOLE.pinPos.z - state.ball.z);
  const left = where === 'Holed' ? '' : state.lie === 'green' ? `${Math.round(d / 0.3048)} ft left` : `${yd(d)} to pin`;
  pics.cur.note = [where, left].filter(Boolean).join(' · ');
  pics.last = pics.cur; pics.show = 'shot';
}
function finishShot() {
  const f = state.flight, r = f.r, end = f.W.at(-1).w;
  let res = '';
  if (r.outcome === 'holed') {
    state.tracks.push(groundTrack(f.W, f.W.length - 1));
    state.ball.copy(HOLE.pinPos); res = '<span style="color:var(--ok)">Holed</span>';
    recordCourseShot(f, r, HOLE.pinPos, 'holed');
    keepShot('Holed');
    holeOut(); showReadout(r, f.shot, res); return;
  }
  if (r.outcome === 'void') {
    state.strokes++; state.rimDrop = null; // penalty
    // a red penalty area: drop within two club lengths of where it last left an island, no nearer the
    // hole (relief.js); if there's nowhere, play again from where it was hit
    const rd = cloudDrop({ track: f.W.map(p => [p.w.x, p.w.z]), pin: [HOLE.pinPos.x, HOLE.pinPos.z], groundAt, surfaceAt });
    const drop = rd ? new THREE.Vector3(rd.x, groundAt(rd.x, rd.z), rd.z) : f.from.clone();
    const isPrev = !rd || drop.distanceTo(f.from) < 1;
    state.ball.copy(drop); state.lie = isPrev ? f.fromLie : surfaceAt(drop.x, drop.z);
    toast(VOID_TEXT[0], `+1 penalty. ${isPrev ? 'Replaying from where you hit it.' : 'Dropping beside where it went over.'}`, 3200);
    res = '<span style="color:var(--bad)">Void +1</span>';
  } else {
    state.ball.copy(end); state.lie = surfaceAt(end.x, end.z);
    res = `<span style="color:${lieColor(state.lie)}">${lieLabel(state.lie, end.x, end.z)}</span>`;
    state.rimDrop = null;
    if (state.lie === 'water') { // a stroke, and a drop beside where it went in, no nearer the hole
      state.strokes++;
      let entry = f.from.clone();
      for (let i = f.W.length - 1; i >= 0; i--) { const p = f.W[i].w, sf = surfaceAt(p.x, p.z); if (sf !== 'water' && sf !== 'void' && groundAt(p.x, p.z) !== null) { entry = p.clone(); break; } }
      const back = new THREE.Vector3(f.from.x - entry.x, 0, f.from.z - entry.z);
      const drop = back.lengthSq() > 9 ? entry.clone().add(back.setLength(3)) : f.from.clone();
      drop.y = groundAt(drop.x, drop.z) ?? f.from.y;
      state.ball.copy(drop); state.lie = surfaceAt(drop.x, drop.z); if (state.lie === 'water') { state.ball.copy(f.from); state.lie = f.fromLie; }
      toast(EMBER ? 'Into the lava' : VALLEY && VW.isTar(HOLE, end.x, end.z) ? 'Into the tar' : RING && RW.isGlass(HOLE, end.x, end.z) ? 'On the glass' : 'In the water', '+1. Dropping beside where it went in.', 3000);
      res = '<span style="color:var(--bad)">Water +1</span>';
    }
    if (HOLE.pinPos.y - end.y > 12) { // under a rim it can't climb: offer a drop back up where it went over (+1)
      for (let i = f.W.length - 1; i >= 0; i--) {
        const p = f.W[i].w, g = groundAt(p.x, p.z), I = islandAt(p.x, p.z);
        if (g === null || g < end.y + 8 || !I || I.kind === 'rock' || surfaceAt(p.x, p.z) === 'desert') continue;
        const back = new THREE.Vector3(f.from.x - p.x, 0, f.from.z - p.z).setLength(4).add(p);
        const gb = groundAt(back.x, back.z); if (gb === null) continue;
        state.rimDrop = back.setY(gb); break;
      }
    }
    if (f.fromLie === 'tee' && state.club === 0 && r.landed) recordDrive(Math.hypot(end.x - f.from.x, end.z - f.from.z) / M_PER_YD);
    if (r.treeHits && T.curtains.length && f.W.some(p => T.curtainAt(p.w.x, p.w.y, p.w.z))) toast('Through the falls', 'The water knocked it down.', 2200);
    else if (r.treeHits) toast('In the trees', '', 1600);
    else if (r.rockHits && T.rocks.length) toast('Off the rock', '', 1600);
  }
  showReadout(r, f.shot, res);
  keepShot(res.replace(/<[^>]+>/g, ''));
  recordCourseShot(f, r, end, state.lie);
  state.tracks.push(groundTrack(f.W, f.W.length - 1));
  // keep this shot's tracer as a faint ghost
  const ghost = mkLine('#f5c542', 1.6, 0.35); setLine(ghost, f.arr.slice()); oldTracers.push(ghost); resizeLines();
  while (oldTracers.length > 3) { const o = oldTracers.shift(); scene.remove(o); o.geometry.dispose(); o.material.dispose(); }
  nextLie();
}
// the shot's place in the round, for My game's On the course tab: where it was hit from, where it
// ended up, and the miss against where you aimed (the aim line's landing spot), along and across the line
function recordCourseShot(f, r, end, restLie) {
  if (!recorder.idOf(f.raw)) return;
  const yd = m => Math.round(m / M_PER_YD * 10) / 10, pin = HOLE.pinPos;
  const land = f.W[r.landIdx].w, c = { course: COURSE.id, hole: state.holeIdx + 1, par: HOLE.par, stroke: state.strokes,
    fromLie: f.fromLie, fromPin: yd(Math.hypot(pin.x - f.from.x, pin.z - f.from.z)), restLie: r.outcome === 'void' ? 'void' : restLie,
    toPin: yd(Math.hypot(pin.x - end.x, pin.z - end.z)), carry: Math.round(r.carry * 10) / 10, swing: Math.round((f.k || 1) * 100) };
  // play data: where it came to rest in the hole's own plan (its frame, metres), on what, the clubs, any hazard
  const surf = r.outcome === 'void' ? 'void' : r.outcome === 'holed' ? 'holed' : surfaceAt(end.x, end.z);
  c.rest = [Math.round(end.x * 10) / 10, Math.round(end.z * 10) / 10]; c.surface = surf;
  c.clubSuggested = CLUBS[state.sugg ?? state.club] ? CLUBS[state.sugg ?? state.club].id : null;
  const hz = hazardOf({ surface: surf, treeHits: r.treeHits || 0, rockHits: r.rockHits || 0, name: surf === 'void' ? 'Void' : surf === 'holed' ? null : lieLabel(surf, end.x, end.z) });
  if (hz) c.hazard = hz;
  c.tee = cond.tee;
  if (room) c.room = ROOM_ID;
  if (f.aim) { // + = long / right of where you aimed
    const ax = f.aim.x - f.from.x, az = f.aim.z - f.from.z, L = Math.hypot(ax, az) || 1, ux = ax / L, uz = az / L;
    const dx = land.x - f.aim.x, dz = land.z - f.aim.z;
    c.aimYd = yd(L); c.long = yd(dx * ux + dz * uz); c.right = yd(dx * -uz + dz * ux);
  }
  recorder.course(f.raw, c);
}
// a rough check that a normal shot from a to b isn't blocked by rock or a rise in the ground: an arc that
// peaks at about a ninth of the distance (4-32 m) over the straight line between them
function flightClear(a, b) {
  const d = Math.hypot(b.x - a.x, b.z - a.z), apex = Math.min(32, Math.max(4, d / 9));
  for (let t = 0.06; t < 0.95; t += 0.04) {
    const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t + 4 * apex * t * (1 - t);
    const g = groundAt(x, z); if (g != null && g > y) return false;
    if (T.solidAt && T.solidAt(x, y, z)) return false;
  }
  return true;
}
function nextLie() {
  carryCache.clear(); saveRound();
  if (SHAPED && skyCtx?.drifts?.length) SP.moveDrifts(skyCtx);
  if (CAVE && T.cart) T.cart.next(); // the ore cart rolls on between shots
  if (state.lie === 'green' || (state.lie === 'fringe' && state.ball.distanceTo(HOLE.pinPos) < 22)) { startPutting(); return; }
  postLie();
  if (room && (!room.core.mayStart(state.holeIdx) || !myTurn())) { enterWatch(); return; }   // online: wait for the others, or for your turn
  state.phase = 'address'; state.aimCustom = null;
  if (liveQ.pending) setTimeout(() => liveQ.flush(), 400);
  const av = availableTargets();
  // default: the first target the player can actually reach, else the pin
  const reach = carryFor(state.lie === 'tee' ? 0 : 1, 0, 0);
  const pinO = av.find(o => o.t.pin), flat = o => Math.hypot(o.p.x - state.ball.x, o.p.z - state.ball.z);
  const clear = o => flightClear(state.ball, o.p);
  // the pin when it's in reach and nothing stands in the way; else the first target in the hole's order, skipping one
  // that would only be a short shot (under 60% of reach) when a further one is also in reach and clear
  const ok = av.filter(o => !o.t.pin && flat(o) < reach * 1.02 && clear(o));
  let pick = pinO && flat(pinO) < reach * 0.9 && clear(pinO) ? pinO
    : (ok.find(o => flat(o) >= reach * 0.6) || ok.reduce((a, o) => (!a || flat(o) > flat(a) ? o : a), null) || pinO);
  state.target = pick ? pick.i : HOLE.targets.length - 1;
  placeBall();
  selectTarget(state.target);
  setPhaseUI();
}
function placeBall() { ball.position.copy(state.ball); ball.position.y += BALL_RADIUS + (state.lie === 'tee' ? 0.045 : 0.003); ball.visible = true; }

/* ---------- putting ---------- */
const MAKE = [[2, 0.99], [3, 0.96], [4, 0.88], [5, 0.77], [6, 0.66], [8, 0.5], [10, 0.4], [15, 0.23], [20, 0.15], [30, 0.07], [40, 0.045], [60, 0.025], [90, 0.01]];
function makeProb(ft) { if (ft <= MAKE[0][0]) return MAKE[0][1]; for (let i = 1; i < MAKE.length; i++) if (ft <= MAKE[i][0]) { const [a, pa] = MAKE[i - 1], [b, pb] = MAKE[i]; return pa + (pb - pa) * (ft - a) / (b - a); } return 0.008; }
// read the putt off the green: how much it breaks, up or down, and whether it crosses a tier
function puttRead(from, to) {
  const d = new THREE.Vector3(to.x - from.x, 0, to.z - from.z), L = d.length() || 1; d.divideScalar(L);
  const right = { x: -d.z, z: d.x }, h0 = groundAt(from.x, from.z) ?? from.y, h1 = groundAt(to.x, to.z) ?? to.y;
  let cross = 0, tier = 0; const n = 16;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = from.x + d.x * L * t, z = from.z + d.z * L * t, g = T.slopeAt(x, z, 0.4);
    cross += (g.x * right.x + g.z * right.z) / (n + 1);
    const h = groundAt(x, z); if (h !== null) tier = Math.max(tier, Math.abs(h - (h0 + (h1 - h0) * t)));
  }
  const grade = (h1 - h0) / L * 100, brk = cross * 100; // % uphill (+) and % rising to the right
  let k = 1 / (1 + 0.13 * Math.abs(brk));
  if (grade < -0.5) k *= Math.max(0.7, 1 + 0.07 * grade);
  if (tier > 0.3) k *= 0.62;
  const words = [Math.abs(brk) > 0.8 ? `breaks ${brk > 0 ? 'left' : 'right'}` : 'straight', grade > 0.8 ? 'uphill' : grade < -0.8 ? 'downhill' : '', tier > 0.3 ? 'across a tier' : ''].filter(Boolean);
  return { k, words, hard: (1 - k) };
}
function startPutting() {
  state.phase = 'putt'; placeBall(); saveRound();
  const ft = state.ball.distanceTo(HOLE.pinPos) / 0.3048;
  if ($('gimme').checked && ft <= 3) { state.strokes++; playLog.gimme(); toast('Gimme', 'Picked up and counted.'); holeOut(); return; }
  postLie();
  if (room && !myTurn()) { enterWatch(); return; }
  $('puttDist').innerHTML = (ft < 10 ? ft.toFixed(1) : Math.round(ft)) + '<small>ft</small>';
  state.read = puttRead(state.ball, HOLE.pinPos);
  $('puttOdds').textContent = `${state.read.words.join(', ')[0].toUpperCase()}${state.read.words.join(', ').slice(1)} · tour make rate ${Math.round(makeProb(ft) * state.read.k * 100)}%`;
  for (const m of [aimRing, aimFill, restDot]) m.visible = false; previewArc.visible = false;
  setPhaseUI();
}
function putt() {
  if (state.phase !== 'putt') return; initAudio();
  const from = state.ball.clone(), to = HOLE.pinPos.clone(), dist = from.distanceTo(to), ft = dist / 0.3048;
  const rd = state.read || { k: 1, hard: 0 };
  const made = Math.random() < makeProb(ft) * rd.k;
  let end;
  if (made) end = to.clone();
  else {
    const leftover = Math.max(0.35, (0.4 + Math.abs(gauss()) * 0.9 + ft * 0.045) * 0.3048 * (1 + 1.6 * rd.hard));
    const dir = to.clone().sub(from).setY(0).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x);
    const long = Math.random() < 0.6 ? 1 : -1;
    end = to.clone().addScaledVector(dir, long * leftover * 0.8).addScaledVector(side, gauss() * leftover * 0.6);
    if (long < 0) end = to.clone().addScaledVector(dir, -leftover * 0.9).addScaledVector(side, gauss() * leftover * 0.5);
    end.y = groundAt(end.x, end.z) ?? to.y;
  }
  state.strokes++; playLog.putt();
  state.puttAnim = { from, end, made, t: 0, dur: Math.min(4, 1.1 + Math.sqrt(dist) * 0.55) };
  if (room) room.post('shot', { h: state.holeIdx, s: state.strokes, putt: true, from: [from.x, from.y, from.z].map(v => Math.round(v * 100) / 100), end: [end.x, end.y, end.z].map(v => Math.round(v * 100) / 100), made, dur: Math.round(state.puttAnim.dur * 100) / 100 });
  state.phase = 'rolling'; setPhaseUI();
  tick(520, 0.06, 0.35);
}

/* ---------- hole flow ---------- */
function holeOut() {
  state.phase = 'holed'; ball.visible = false;
  state.cards[state.turn][state.holeIdx] = state.strokes;
  { const hr = playLog.holeOut({ hole: state.holeIdx + 1, par: HOLE.par, score: state.strokes, tee: cond.tee, cond: playCond(), rolls: state.rolls || null, tune: courseTune(COURSE.id) });
    if (hr) { if (nPlayers() > 1) { hr.rid += `.p${state.turn + 1}`; hr.players = nPlayers(); hr.seat = state.turn + 1; } if (room) hr.room = ROOM_ID; recorder.round(hr); } }
  if (room) room.post('hole', { h: state.holeIdx, score: state.strokes });
  const nextP = nPlayers() > 1 ? firstWithout(state.holeIdx) : -1;   // someone still to play this hole
  if (nextP < 0 && nextOpen(doneNow(), state.holeIdx, HOLES.length) < 0) { clearRound(); logRound(true); } else saveRound(true);
  const diff = state.strokes - HOLE.par;
  const word = state.strokes === 1 ? 'Hole in one' : ({ '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', '0': 'Par', '1': 'Bogey', '2': 'Double bogey' }[diff] || `+${diff}`);
  { const e = nPlayers() > 1 ? entryNow() : null; toast(word, `${e ? e.name + ': ' : ''}${state.strokes} strokes on ${HOLE.name}`, 2800); }
  tick(220, 0.12, 0.6); setTimeout(() => tick(180, 0.15, 0.5), 90);
  setPhaseUI();
  if (room) { roomAfterHole(); return; }
  const at = state.holeIdx;
  if (nextP >= 0) { setTimeout(() => { if (state.phase === 'holed' && state.holeIdx === at) startTurn(nextP); }, 2400); return; }
  setTimeout(() => { if (state.phase === 'holed' && state.holeIdx === at) showCard(true); }, 2400);   // not if a hole was picked meanwhile
}
// The scorecard is also the hole picker (Rhys, 16 November 2026: "skip around on course holes"): tap a hole's row,
// then the button plays it from the tee. Two steps, so a stray tap mid-hole doesn't throw the strokes away. Holes
// can be played in any order; "next" is the next one still to play (round-save.js nextOpen), and the round is
// complete when every hole has a score.
const cardState = { afterHole: false, pick: null };
const ballMoving = () => ['flight', 'rest', 'rolling'].includes(state.phase);
function showCard(afterHole) {
  cardState.afterHole = afterHole; cardState.pick = null;
  drawCard();
  $('card').hidden = false;
}
function drawCard() {
  const { afterHole, pick } = cardState, canPick = !ballMoving() && state.phase !== 'setup' && !room;
  // online: a column for everyone in the room, filled live from the room's log (yours from this device)
  const RP = room ? [...room.core.S.players.values()].filter(p => p.status !== 'invited' && p.status !== 'declined' && p.seat).sort((a, b) => a.seat - b.seat) : null;
  const n = RP ? RP.length : nPlayers(), E = RP ? RP.map(p => ({ name: p.account === ME() ? 'You' : p.name, color: p.color })) : profiles.lineup ? profiles.lineup.entries : null;
  const cards = RP ? RP.map(p => (p.account === ME() ? state.cards[0] : p.cards)) : state.cards;
  const cell = (s, h) => { const d = s != null ? s - h.par : null; return `<td class="${d < 0 ? 'u' : d > 0 ? 'o' : ''}">${s ?? '—'}</td>`; };
  const rows = HOLES.map((h, i) => { const cls = [i === state.holeIdx && state.phase !== 'holed' ? 'here' : '', i === pick ? 'picked' : ''].filter(Boolean).join(' '); return `<tr data-h="${i}"${cls ? ` class="${cls}"` : ''}><td>${i + 1}</td><td class="nm">${h.name}</td><td>${n > 1 ? '' : yardsOf(h)}</td><td>${h.par}</td>${cards.map(c => cell(c[i], h)).join('')}</tr>`; }).join('');
  const totals = cards.map(c => { const played = c.filter(s => s != null), par = HOLES.filter((h, i) => c[i] != null).reduce((a, h) => a + h.par, 0), tot = played.reduce((a, b) => a + b, 0), rel = tot - par;
    return `<td class="${rel < 0 ? 'u' : rel > 0 ? 'o' : ''}">${played.length ? tot + (n > 1 ? `<small>${rel === 0 ? 'E' : rel > 0 ? '+' + rel : rel}</small>` : ` (${rel === 0 ? 'E' : rel > 0 ? '+' + rel : rel})`) : '—'}</td>`; }).join('');
  const heads = RP ? E.map(e => `<th class="pcol" title="${e.name}"><span class="pl-av" style="background:${e.color};color:#101c22">${e.name.slice(0, 1).toUpperCase()}</span></th>`).join('')
    : n > 1 ? E.map((e, j) => `<th class="pcol${j === state.turn ? ' turn' : ''}" title="${e.name}">${avatar(e)}</th>`).join('') : '<th>Score</th>';
  $('scTable').innerHTML = `<thead><tr><th>Hole</th><th></th><th>${n > 1 ? '' : 'Yds'}</th><th>Par</th>${heads}</tr></thead><tbody>${rows}<tr><td></td><td class="nm">Total</td><td>${n > 1 ? '' : HOLES.reduce((a, h) => a + yardsOf(h), 0)}</td><td>${HOLES.reduce((a, h) => a + h.par, 0)}</td>${totals}</tr></tbody>`;
  $('scTable').classList.toggle('multi', n > 1);
  const nx = nextOpen(doneNow(), state.holeIdx, HOLES.length), last = afterHole && nx < 0;
  const set = TEE_SETS.find(t => t.id === cond.tee);
  $('scTable').classList.toggle('pickable', canPick);
  $('cardSub').textContent = (afterHole ? `Hole ${state.holeIdx + 1} complete` : 'Scorecard') + (TEE_SETS.length > 1 && n < 2 ? ` · ${set.name} tees` : n > 1 ? ` · ${E.map(e => e.name).join(', ')}` : '') + (COURSE.rolls && state.rolls ? ` · ${picksLabel(COURSE.rolls, state.rolls)}` : '');
  $('cardTitle').textContent = last ? 'Round complete' : COURSE.name;
  const midHole = state.phase !== 'holed' && state.strokes > 0;
  if (pick != null) {
    $('cardNext').textContent = pick === state.holeIdx && state.phase !== 'holed' ? `Restart hole ${pick + 1}` : `Play hole ${pick + 1}`;
    $('cardNote').textContent = midHole ? `The ${state.strokes} stroke${state.strokes === 1 ? '' : 's'} on hole ${state.holeIdx + 1} won't count.` : '';
  } else {
    $('cardNext').textContent = last ? 'Play again' : nx === state.holeIdx + 1 ? 'Next hole' : `Play hole ${nx + 1}`;
    $('cardNote').textContent = !canPick ? (state.phase === 'setup' ? '' : 'Pick a hole once the ball stops.') : 'Tap a hole to play it.';
  }
  $('cardNext').hidden = !(afterHole || pick != null);
  if (room) {   // online: holes in order, together; the card is for reading, and at the end it goes back to the Online tile
    $('cardNote').textContent = last ? 'Round complete. Your scores are saved; friends see them on the boards.' : `Playing online with ${E.filter(e => e.name !== 'You').map(e => e.name).join(', ')}.`;
    $('cardNext').hidden = !last; $('cardNext').textContent = 'Back to Online';
  }
}
$('scTable').onclick = e => {
  const tr = e.target.closest('tr[data-h]'); if (!tr || ballMoving() || state.phase === 'setup') return;
  const i = +tr.dataset.h; cardState.pick = cardState.pick === i ? null : i; drawCard();
};
function playHole(i) { if (state.phase !== 'holed' && state.strokes > 0) playLog.skip(state.holeIdx + 1, state.strokes); $('card').hidden = true; startHole(i); saveRound(); }
$('cardNext').onclick = () => {
  if (room) { location.href = 'online.html'; return; }
  if (cardState.pick != null) { playHole(cardState.pick); return; }
  const nx = nextOpen(doneNow(), state.holeIdx, HOLES.length);
  if (nx < 0) { $('card').hidden = true; state.cards = state.cards.map(() => []); state.rolls = null; openSetup(); } else playHole(nx);
};
$('cardClose').onclick = () => { $('card').hidden = true; };
$('btnCard').onclick = () => showCard(false);

function startHole(i) {
  if (nPlayers() > 1) { const f = firstWithout(i); setTurn(f >= 0 ? f : 0); if (chip) chip.draw(); }
  pics.cur = pics.last = null; pics.show = 'ahead';
  state.holeIdx = i; state.strokes = 0; state.rimDrop = null; state.tracks = []; state.previewAim = null;
  if (roomUI) { roomUI.clearHole(); lastLieKey = ''; }
  oldTracers.forEach(o => { scene.remove(o); o.geometry.dispose(); o.material.dispose(); }); oldTracers.length = 0;
  tracerCore.visible = tracerGlow.visible = false;
  buildHole(HOLES[i]);
  carryCache.clear(); HOLE.playsLike = playsLike(HOLE);
  state.ball.set(HOLE.tee[0], groundAt(HOLE.tee[0], HOLE.tee[1]), HOLE.tee[1]); state.lie = 'tee';
  placeBall();
  const pl = HOLE.playsLike, y = yardsOf(HOLE);
  $('iMeta').textContent = `Hole ${i + 1} · Par ${HOLE.par} · ${y} yd` + (Math.abs(pl.yards - y) >= 4 ? ` · plays ${pl.yards}` : '') + (Math.abs(pl.dy) > 6 ? ` · ${pl.dy > 0 ? '↑' : '↓'}${Math.round(Math.abs(pl.dy))} m` : '');
  $('iName').textContent = HOLE.name; $('iText').textContent = [HOLE.blurb, HOLE.versionNote].filter(Boolean).join(' ');
  state.phase = 'intro'; state.flyT = 0; setupFlyover();
  setPhaseUI();
  showReadout({ landed: false, carry: 0, total: 0, outcome: 'void', offline: 0, apexFt: 0 }, { Speed: 0, VLA: 0, TotalSpin: 0, SpinAxis: 0 }, '—');
  ['vCarry', 'vTotal', 'vOff', 'vApex', 'vSpd', 'vVla', 'vSpin', 'vAxis'].forEach(id => $(id).innerHTML = '—');
}
function endIntro() { if (state.phase !== 'intro') return; state.phase = 'address'; camState.cut = true; playLog.holeStart(state.holeIdx); nextLie(); }
$('skip').onclick = endIntro;

/* ===================== cameras ===================== */
const camState = { pos: new THREE.Vector3(0, 30, 60), look: new THREE.Vector3(0, 0, -200), fov: 50, cut: true, landCut: false, landAt: null, landDir: null };
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
let fly = null;
function setupFlyover() {
  // the default shape, or the path planned clear of everything drawn round this hole (flyover.js, tools/review/flyover.mjs)
  const p = HOLE.pinPos, t = [HOLE.tee[0], groundAt(HOLE.tee[0], HOLE.tee[1]) ?? 0, HOLE.tee[1]];
  const f = flyoverFor(FLYOVERS, COURSE.id, HOLES.indexOf(HOLE), cond.tee, t, [p.x, p.y, p.z], HOLE.green && Number.isFinite(HOLE.green.x) ? [HOLE.green.x, HOLE.green.z] : [p.x, p.z]);
  const v = q => new THREE.Vector3(q[0], q[1], q[2]);
  fly = { pts: f.pts.map(v), looks: f.looks.map(v), dur: f.dur };
  fly.curve = new THREE.CatmullRomCurve3(fly.pts); fly.lookCurve = new THREE.CatmullRomCurve3(fly.looks);
}
function hfovToV(h) { return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(h) / 2) / camera.aspect)); }
const baseFov = v => Math.max(v, Math.min(80, hfovToV(64)));
function setCam(m) { state.cam = m; camState.cut = true; document.querySelectorAll('[data-cam]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cam === m))); }
function holeBounds() {
  const b = new THREE.Box3();
  if (HOLE.line) { for (const p of [...Object.values(HOLE.tees), [HOLE.pinPos.x, HOLE.pinPos.z]]) b.expandByPoint(tmp.set(p[0] - 45, groundAt(p[0], p[1]) ?? 0, p[1] - 20)).expandByPoint(tmp.set(p[0] + 45, groundAt(p[0], p[1]) ?? 0, p[1] + 20)); return b; }
  for (const I of ISL) b.expandByPoint(tmp.set(I.x - I.rx, I.top, I.z - I.rz)).expandByPoint(tmp.set(I.x + I.rx, I.top, I.z + I.rz));
  return b;
}
function camTarget(dt) {
  if (window.__pose) { const p = window.__pose; return { pos: new THREE.Vector3(...p.pos), look: new THREE.Vector3(...p.look), fov: p.fov || 50, k: 3, hard: true }; } // screenshot hook
  const ph = state.phase, bp = ball.position;
  const yawDir = dirFromYaw(state.camYaw); // the way you're facing (the aim line can swing off it)
  let pos, look, fov = 50, k = 3, hard = false;
  if (ph === 'setup' && fly) {
    state.flyT += dt;
    const e = 0.08 + 0.08 * (1 - Math.cos(state.flyT * 0.05)) ;
    return { pos: fly.curve.getPoint(e), look: fly.lookCurve.getPoint(Math.min(1, e + 0.25)), fov: 52, k, hard: true };
  }
  if (ph === 'intro' && fly) {
    state.flyT += dt;
    const u = Math.min(1, state.flyT / fly.dur), e = u * u * (3 - 2 * u);
    pos = fly.curve.getPoint(e); look = fly.lookCurve.getPoint(Math.min(1, e * 1.05)); fov = 52; hard = true;
    if (u >= 1) endIntro();
    return { pos, look, fov, k, hard };
  }
  if (state.cam === 'map' && ph !== 'flight') {
    const b = holeBounds(), c = b.getCenter(new THREE.Vector3()), sz = b.getSize(new THREE.Vector3());
    const span = Math.max(sz.z, sz.x / Math.max(0.5, camera.aspect)) * (camera.aspect < 1 ? 1.05 : 0.88) + 40;
    const sh = span * (camera.aspect < 1 ? 0.3 : 0.14); // lift the hole above the dock
    pos = new THREE.Vector3(c.x, c.y + span * 1.35, c.z + span * 0.32 + sh); look = new THREE.Vector3(c.x, c.y - 8, c.z - span * 0.03 + sh);
    return { pos, look, fov: 46, k: 2.5 };
  }
  if (ph === 'flight' || ph === 'rest') {
    const f = state.flight, r = f.r;
    const landT = f.W[r.landIdx].t;
    if (state.cam === 'chase' || state.cam === 'map') {
      const v = tmp2.copy(bp).sub(camState.prevBall || bp).setY(0);
      const dir = v.lengthSq() > 1e-4 ? v.normalize() : yawDir;
      pos = bp.clone().addScaledVector(dir, -15).add(tmp.set(0, 5 + Math.max(0, bp.y - (groundAt(bp.x, bp.z) ?? bp.y)) * 0.1, 0));
      look = bp.clone().addScaledVector(dir, 12); fov = 50; k = 3;
      return { pos, look, fov, k };
    }
    const landing = state.t > Math.max(r.apexT, landT * 0.6) || ph === 'rest';
    if (landing && r.outcome !== 'void' && camState.landAt) {
      if (!camState.landCut) { camState.landCut = true; camState.cut = true; }
      const L = camState.landAt, d = camState.landDir, side = new THREE.Vector3(-d.z, 0, d.x);
      // hang in the air short of the landing spot, off to one side, so the cliff and the drop read
      pos = L.clone().addScaledVector(d, -32).addScaledVector(side, (f.r.offline > 0 ? -1 : 1) * 16); pos.y = L.y + 9;
      look = bp.clone().lerp(L, ph === 'rest' ? 0 : 0.35); look.y = Math.max(look.y, L.y + 0.3); fov = 40; k = 4;
      return { pos, look, fov, k };
    }
    // from where you stood, watching it go: the view stays put (it doesn't follow the ball up or down)
    if (SCREEN) { const v = screenView(f.from, yawDir, { groundAt }); return { pos: v.pos, look: v.look, fov: STANCE.fov, k: 4, posHold: true, screen: SCREEN }; }
    const sv = stanceView(f.from, yawDir, baseFov(STANCE.fov), { groundAt });
    pos = sv.pos; look = sv.look; fov = STANCE.fov; k = 4;
    return { pos, look, fov, k, posHold: true };
  }
  if (ph === 'putt' || ph === 'rolling' || ph === 'holed') {
    const d = HOLE.pinPos.clone().sub(state.ball).setY(0); let L = d.length();
    if (L > 0.3) { d.normalize(); camState.puttDir = d.clone(); } else { d.copy(camState.puttDir || dirFromYaw(state.yaw)); L = 3; }
    // standing behind the putt, reading the line to the hole
    const sv = stanceView(state.ball, d, baseFov(STANCE.fov), { back: 2.2, up: 1.35, ballAt: 0.84, groundAt });
    return { pos: sv.pos, look: sv.look, fov: STANCE.fov, k: 2.5 };
  }
  // online, a friend's turn: behind their ball, down their line (their shot's direction while it flies)
  if (ph === 'watch' && roomUI) {
    const w = roomUI.watchView();
    if (w && w.from) {
      const from = new THREE.Vector3(w.from[0], w.from[1], w.from[2]);
      const dir = w.yaw != null ? dirFromYaw(w.yaw) : HOLE.pinPos.clone().sub(from).setY(0).normalize();
      if (SCREEN && !w.putt) { const v = screenView(from, dir, { groundAt }); return { pos: v.pos, look: v.look, fov: STANCE.fov, k: 2.2, posHold: false, screen: SCREEN }; }
      const sv = w.putt ? stanceView(from, dir, baseFov(STANCE.fov), { back: 2.2, up: 1.35, ballAt: 0.84, groundAt }) : stanceView(from, dir, baseFov(STANCE.fov), { groundAt });
      return { pos: sv.pos, look: sv.look, fov: STANCE.fov, k: 2.2, posHold: false };
    }
  }
  // address: standing over the ball, looking down the aim line (ball at the bottom centre); on a projector screen,
  // straight over the ball on the screen's lens (the putting green keeps its own view)
  if (SCREEN) { const v = screenView(state.ball, yawDir, { groundAt }); camState.addressLook = v.look.clone(); return { pos: v.pos, look: v.look, fov: STANCE.fov, k: 3, screen: SCREEN }; }
  const sv = stanceView(state.ball, yawDir, baseFov(STANCE.fov), { groundAt });
  camState.addressLook = sv.look.clone();
  return { pos: sv.pos, look: sv.look, fov: STANCE.fov, k: 3 };
}
function updateCamera(dt) {
  const t = camTarget(dt);
  if (!!t.screen !== !!camState.screen) { camState.cut = true; camState.screen = !!t.screen; } // a different lens: cut, don't swing
  const fov = t.hard ? baseFov(t.fov) : (state.cam === 'map' && state.phase !== 'flight' ? t.fov : baseFov(t.fov));
  if (camState.cut || t.hard) { camState.pos.copy(t.pos); camState.look.copy(t.look); camState.fov = fov; }
  else {
    if (!t.posHold) camState.pos.lerp(t.pos, 1 - Math.exp(-t.k * 0.7 * dt)); else camState.pos.copy(t.pos);
    camState.look.lerp(t.look, 1 - Math.exp(-t.k * dt));
    camState.fov += (fov - camState.fov) * (1 - Math.exp(-t.k * dt));
  }
  camState.cut = false;
  camera.position.copy(camState.pos); camera.lookAt(camState.look);
  applyLens(camera, fitW, fitH, t.screen || null);
  if (!t.screen && Math.abs(camera.fov - camState.fov) > 1e-3) { camera.fov = camState.fov; camera.updateProjectionMatrix(); }
}
if (!camState.addressLook) camState.addressLook = new THREE.Vector3(0, -10, -100);

/* ---------- tap to aim ---------- */
const ray = new THREE.Raycaster(); let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', e => {
  if (tool.isOpen) { tool.open(false); return; }
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8 || state.phase !== 'address') return;
  const r = renderer.domElement.getBoundingClientRect();
  ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1 }, camera);
  const hits = ray.intersectObjects(holeGroup.children.filter(o => o.userData.island && o.userData.island.playable), false);
  let p = hits.length ? hits[0].point : null;
  if (!p) { const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -state.ball.y); p = ray.ray.intersectPlane(pl, new THREE.Vector3()); }
  if (!p || p.distanceTo(state.ball) < 3) return;
  state.aimCustom = p.clone(); aimAt(p);
});
// drag the dashed aim line left or right (or use the arrow keys); either turns auto-aim off
function nudge(d) { if (state.phase !== 'address') return; if (tool.autoAim) tool.setAutoAim(false); state.yaw += d; updatePreview(); renderPlan(); }
{
  let y0 = 0;
  attachAimDrag(renderer, camera, {
    enabled: () => state.phase === 'address' && state.cam !== 'map',
    start: () => { if (tool.autoAim) tool.setAutoAim(false); y0 = state.yaw; },
    move: d => { state.yaw = y0 + d * Math.PI / 180; updatePreview(); },
    end: () => { updatePreview(); renderPlan(); },
  });
}
$('puttBtn').onclick = putt;
$('readout').addEventListener('click', () => $('readout').classList.toggle('more'));
// portrait nudge (phones only; dismissible)
const portraitPhone = matchMedia('(orientation: portrait) and (pointer: coarse)');
let rotateDismissed = false;
const syncRotate = () => { $('rotate').hidden = rotateDismissed || !portraitPhone.matches; };
portraitPhone.addEventListener?.('change', syncRotate); syncRotate();
$('rotateOk').onclick = () => { rotateDismissed = true; syncRotate(); };
$('sound').onclick = e => { state.sound = !state.sound; e.currentTarget.setAttribute('aria-pressed', String(state.sound)); e.currentTarget.classList.toggle('off', !state.sound); if (audio.ctx) audio.amb.gain.setTargetAtTime(state.sound ? 0.05 : 0, audio.ctx.currentTime, 0.3); };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Space') { e.preventDefault(); if (state.phase === 'intro') endIntro(); else if (state.phase === 'putt') putt(); else tool.shoot(false); }
  else if (e.key === 'ArrowLeft') nudge(-0.006); else if (e.key === 'ArrowRight') nudge(0.006);
  else if (/^[1-8]$/.test(e.key) && state.phase === 'address') { tool.setClub(+e.key - 1); applyTool(); }
  else if (e.key === 'm' || e.key === 'M') setCam(state.cam === 'map' ? 'tv' : 'map');
});

/* ===================== frame loop ===================== */
function projectTag(el, v) {
  tmp.copy(v).project(camera);
  if (tmp.z > 1 || tmp.z < -1) { el.style.visibility = 'hidden'; return; }
  el.style.visibility = 'visible';
  const px = Math.min(innerWidth - 60, Math.max(60, (tmp.x * 0.5 + 0.5) * innerWidth)), py = Math.max(el.offsetHeight + 54, (-tmp.y * 0.5 + 0.5) * innerHeight - 10);
  el.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)`;
}
let last = performance.now(), clock = 0;
function step(dt) {
  clock += dt; clockU.value = clock; cloudMats.forEach(m => m.uniforms.uT.value = clock); if (cityClouds) cityClouds.material.uniforms.uT.value = clock;
  camState.prevBall = (camState.prevBall || new THREE.Vector3()).copy(ball.position);
  const f = state.flight;
  if (state.phase === 'flight') {
    state.t += dt;
    const W = f.W; let lo = 0, hi = W.length - 1;
    if (state.t >= W[hi].t) lo = hi; else { while (hi - lo > 1) { const m = (lo + hi) >> 1; if (W[m].t <= state.t) lo = m; else hi = m; } }
    const a = W[lo], b = W[Math.min(lo + 1, W.length - 1)], u = b.t > a.t ? (state.t - a.t) / (b.t - a.t) : 0;
    ball.position.lerpVectors(a.w, b.w, Math.min(1, u)); ball.position.y += BALL_RADIUS;
    const arr = tracerFrom(f.cross, Math.min(lo, f.r.landIdx), i => [W[i].w.x, W[i].w.y, W[i].w.z], 3, f.arr);
    const past = !f.cross || state.t >= f.cross.t;
    if (past && lo <= f.r.landIdx) arr.push(ball.position.x, ball.position.y, ball.position.z);
    if (past && f.hidBall) { f.hidBall = false; ball.visible = true; }
    setLine(tracerCore, arr); setLine(tracerGlow, arr);
    if (lo >= f.r.landIdx && !f.picLanded) { f.picLanded = true; renderPics(); }
    if (lo >= f.r.landIdx && $('tagLand').hidden && f.r.landed) { $('tagLand').innerHTML = `<b>${Math.round(f.r.carry)}</b> carry`; $('tagLand').hidden = false; camState.landTag = W[f.r.landIdx].w.clone(); tick(140, 0.1, 0.25); }
    if (state.t >= W.at(-1).t) { state.phase = 'rest'; state.restTimer = 0; if (f.r.outcome === 'void') ball.visible = false; renderPics(); }
  } else if (state.phase === 'rest') {
    state.restTimer += dt;
    if (state.restTimer > (f.r.outcome === 'void' ? 0.8 : 2.2)) { $('tagLand').hidden = true; tracerCore.visible = tracerGlow.visible = false; finishShot(); }
  } else if (state.phase === 'rolling') {
    const pa = state.puttAnim; pa.t += dt;
    const u = Math.min(1, pa.t / pa.dur), e = 1 - Math.pow(1 - u, 2.2);
    ball.position.lerpVectors(pa.from, pa.end, e); ball.position.y = (groundAt(ball.position.x, ball.position.z) ?? pa.end.y) + BALL_RADIUS;
    if (u >= 1) {
      state.ball.copy(pa.end);
      if (pa.made) { ball.position.y -= 0.06; tick(300, 0.08, 0.6); holeOut(); }
      else { toast('Missed', `${(pa.end.distanceTo(HOLE.pinPos) / 0.3048).toFixed(1)} ft left`, 1600); startPutting(); }
    }
  }
  // ball footprint, shadow
  const camD = camera.position.distanceTo(ball.position);
  const pxPerM = innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camD);
  ball.scale.setScalar(Math.max(1, 1.6 / (BALL_RADIUS * 2 * pxPerM)));
  const gy = groundAt(ball.position.x, ball.position.z);
  if (gy !== null && ball.visible) {
    const hgt = Math.max(0, ball.position.y - gy);
    const sx = ball.position.x - sunDir.x / sunDir.y * hgt, sz = ball.position.z - sunDir.z / sunDir.y * hgt, sgy = groundAt(sx, sz);
    ballShadow.visible = sgy !== null;
    if (sgy !== null) { ballShadow.position.set(sx, sgy + 0.012, sz); const bs = BALL_RADIUS * 3.2 * ball.scale.x * (1 + hgt * 0.02); ballShadow.scale.set(bs, bs, 1); ballShadow.material.opacity = Math.max(0, 0.75 - hgt / 40); }
  } else ballShadow.visible = false;
  // aim marker size stays readable
  if (aimRing.visible) { const s = THREE.MathUtils.clamp(camera.position.distanceTo(aimRing.position) * 0.004, 0.2, 1.4); restDot.scale.setScalar(s * 0.9); }
  if (!$('tagLand').hidden && camState.landTag) projectTag($('tagLand'), camState.landTag);
  // flag
  if (flagMesh) { const p = flagMesh.geometry.attributes.position, b = flagMesh.userData.base; const wf = 0.6 + Math.min(1.6, wind.mph / 8); for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, (Math.sin(x * 9 - clock * 5.5 * wf) * 0.07 * x + Math.sin(x * 4 + clock * 2.3 * wf) * 0.035 * x) / Math.sqrt(wf)); } p.needsUpdate = true; flagMesh.geometry.computeVertexNormals(); }
  // drifting puffs; desert props
  if (holeGroup && !MESA) for (const o of holeGroup.children) if (o.isSprite) o.position.x += o.userData.v * dt;
  if (mesaCtx) { const wv = { ...windVec, mph: wind.mph }; for (const f of mesaCtx.anims) f(dt, clock, wv); }
  if (flagMesh) flagMesh.rotation.y = wind.mph > 0.5 ? Math.atan2(windVec.z, windVec.x) * -1 : 0;
  updateWindHud();
  if (state.phase === 'address' && HOLE && HOLE.pinPos.y - state.ball.y > 7) { const t = $('tagPin'); if (t.hidden) t.hidden = false; t.innerHTML = `⚑ <b>${yd(Math.hypot(HOLE.pinPos.x - state.ball.x, HOLE.pinPos.z - state.ball.z))}</b> · ↑${Math.round(HOLE.pinPos.y - state.ball.y)} m`; projectTag(t, tmp2.copy(HOLE.pinPos).add(tmp.set(0, 2.6, 0))); }
  else if (!$('tagPin').hidden) $('tagPin').hidden = true;
  if (roomUI) { roomUI.tick(dt); roomClock += dt; if (roomClock > 0.5) { roomClock = 0; roomCheck(); } }
  drawMinimap();
  for (const g of oldTracers) g.visible = state.cam === 'map' && g.geometry.attributes.instanceStart && g.geometry.attributes.instanceStart.count > 1;
  updateCamera(dt);
  const focus = tmp.copy(camState.look).lerp(camera.position, 0.4);
  if (state.phase === 'address' || state.phase === 'putt') focus.copy(state.ball).addScaledVector(dirFromYaw(state.yaw), 60);
  if (CANYON) CYW.shade(renderer, sun, focus, sunDir); else {
  sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 600); }
}
/* ---------- a mirror on still water (caves): the scene rendered from below the waterline, only when the view moves ---------- */
const mirrorRT = new THREE.WebGLRenderTarget(512, 256, { encoding: THREE.sRGBEncoding }); // already tone-mapped (r147 tone-maps into targets too), stored sRGB so the darks keep their steps
function makeMirror(mesh) {
  const level = mesh.position.y, cam = new THREE.PerspectiveCamera(), tm = new THREE.Matrix4();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true, toneMapped: false,
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), { tMirror: { value: mirrorRT.texture }, uTM: { value: tm }, uT: { value: 0 }, uDeep: { value: new THREE.Color(0x0c2228) } }), // not merge(): it clones, which would cut the target and the matrix loose
    vertexShader: `uniform mat4 uTM; varying vec4 vUv4; varying vec3 vW; ${FOG_GLSL_V}
      void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vUv4 = uTM * w; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D tMirror; uniform float uT; uniform vec3 uDeep; varying vec4 vUv4; varying vec3 vW;
      #include <fog_pars_fragment>
      void main(){
        vec2 rip = vec2(sin(vW.x*0.9 + uT*1.3) + sin(vW.z*1.3 - uT*0.9), cos(vW.z*0.8 + uT*1.1) + sin(vW.x*1.7 + uT*0.7)) * 0.0025;  // drips and slow ripples
        vec4 uv = vUv4; uv.xy += rip * uv.w;
        vec3 refl = texture2DProj(tMirror, uv).rgb;
        float fres = 0.55 + 0.45 * pow(1.0 - clamp(normalize(cameraPosition - vW).y, 0.0, 1.0), 3.0);
        gl_FragColor = vec4(mix(uDeep, refl, fres), 0.96);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        #include <fog_fragment>
      }` });
  mesh.material = mat; mesh.receiveShadow = false;
  return { mesh, level, cam, tm, mat, pos: new THREE.Vector3(1e9, 0, 0), quat: new THREE.Quaternion(), age: 0, clip: [new THREE.Plane(new THREE.Vector3(0, 1, 0), -level)] };
}
function updateMirror(dt) {
  const M = mirror; if (!M) return;
  M.mat.uniforms.uT.value += dt;
  M.age++;
  const moved = M.pos.distanceToSquared(camera.position) > 0.0004 || 1 - Math.abs(M.quat.dot(camera.quaternion)) > 1e-7;
  if (!moved && M.age < 90) return; // a still view keeps its reflection (re-drawn now and then for anything that moves)
  M.age = 0; M.pos.copy(camera.position); M.quat.copy(camera.quaternion);
  // the camera reflected in the water's plane: position, view direction and up all mirrored
  const L = M.level, cp = camera.position, dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  M.cam.fov = camera.fov; M.cam.aspect = camera.aspect; M.cam.near = camera.near; M.cam.far = camera.far; M.cam.updateProjectionMatrix();
  M.cam.position.set(cp.x, 2 * L - cp.y, cp.z); M.cam.up.set(up.x, -up.y, up.z);
  M.cam.lookAt(cp.x + dir.x, 2 * L - (cp.y + dir.y), cp.z + dir.z); M.cam.updateMatrixWorld();
  M.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(M.cam.projectionMatrix).multiply(M.cam.matrixWorldInverse);
  const sz = renderer.getDrawingBufferSize(new THREE.Vector2()); if (mirrorRT.width !== Math.round(sz.x / 2)) mirrorRT.setSize(Math.round(sz.x / 2), Math.round(sz.y / 2));
  M.mesh.visible = false; const clip = renderer.clippingPlanes; renderer.clippingPlanes = M.clip;     // nothing under the water in the reflection
  renderer.setRenderTarget(mirrorRT); renderer.render(scene, M.cam); renderer.setRenderTarget(null);
  renderer.clippingPlanes = clip; M.mesh.visible = true;
}
// frames running long (a night course on a phone): draw fewer pixels rather than drop frames (adaptive-res.js)
const adaptRes = window.__lowq ? null : attachAdaptiveRes(renderer, scene, () => resize());
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); if (adaptRes && !document.hidden) adaptRes.tick(now - last); last = now; fitToScreen(); step(dt); updateMirror(dt); renderer.render(scene, camera); requestAnimationFrame(frame); }
// test hooks: step the sim; pass everyFrame=N to render every Nth step like real play
window.__advance = (sec, everyFrame) => { for (let i = 0; i < sec * 30; i++) { step(1 / 30); if (everyFrame && i % everyFrame === 0) { updateMirror(1 / 30); renderer.render(scene, camera); } } updateMirror(1 / 30); renderer.render(scene, camera); };
window.__holePin = () => HOLE.pinPos.clone(); window.__nextLie = () => nextLie();
window.__state = state; window.__startHole = i => startHole(i); window.__scene = scene; window.__camera = camera;
// players (profiles): the line-up and a hole-out with a given score, for the headless checks (tools/profiles/check.mjs)
window.__players = { profiles, startTurn, holeOutWith: n => { state.strokes = n; holeOut(); }, entryNow };

function resize() { const w = stage.clientWidth, h = stage.clientHeight; fitW = w; fitH = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); resizeLines(); minimap.resize(); }
// Fit the renderer to the screen. Phones (iOS especially) fire 'resize' on rotation before
// the new layout is measurable, so besides the events we compare the real size every frame
// and re-fit the moment it changes. That keeps the scene from staying stretched or squashed.
let fitW = 0, fitH = 0;
function fitToScreen() {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h || (w === fitW && h === fitH)) return false;
  fitW = w; fitH = h; resize(); return true;
}
const refit = () => { fitToScreen(); requestAnimationFrame(fitToScreen); setTimeout(fitToScreen, 250); setTimeout(fitToScreen, 700); };
addEventListener('orientationchange', refit);
if (window.visualViewport) visualViewport.addEventListener('resize', refit);
if (window.ResizeObserver) new ResizeObserver(refit).observe(stage);
addEventListener('resize', refit);

/* ===================== wind on the hole card ===================== */
function updateWindHud() {
  const el = $('windStat'); if (!el) return;
  if (!HOLE || wind.mph < 0.5) { el.hidden = !HOLE || cond.wind === 'calm'; $('hWind').innerHTML = 'Calm'; return; }
  el.hidden = false;
  const airDeg = (wind.from + 180 - (HOLE.heading ?? 0)) - THREE.MathUtils.radToDeg(state.camYaw);
  $('hWind').innerHTML = `<i class="warrow" style="transform:rotate(${airDeg.toFixed(0)}deg)">↑</i>${Math.round(wind.mph)}<small>mph</small>`;
}

/* ===================== round setup: tees and conditions ===================== */
const TEE_KEY = `vibegolf.course.${CID}.tee`;
// The round in progress is saved after every stroke (round-save.js) and offered back on the setup screen.
const ROUND_KEY = `vibegolf.course.${CID}.round`;
function saveRound(holed = false) {
  if (!HOLE || state.phase === 'setup') return;
  try { localStorage.setItem(ROUND_KEY, JSON.stringify(packRound({ courseId: CID, cond, windRoll, pinPick: state.pinPick, scores: doneNow(), players: profiles.lineup ? profiles.lineup.entries : null, cards: state.cards, turn: state.turn, holeIdx: state.holeIdx, strokes: state.strokes, ball: [state.ball.x, state.ball.y, state.ball.z], lie: state.lie, holed, once: [...state.once], rolls: state.rolls || {}, room: room ? ROOM_ID : null }))); } catch (e) { /* storage off */ }
}
function clearRound() { try { localStorage.removeItem(ROUND_KEY); } catch (e) { /* storage off */ } }
function savedRound() { try { return readRound(localStorage.getItem(ROUND_KEY), { id: CID, holes: HOLES.length, teeIds: TEE_SETS.map(t => t.id) }); } catch (e) { return null; } }
function resumeRound(r) {
  Object.assign(cond, r.cond); cond.teeChosen = true;
  try { localStorage.setItem(TEE_KEY, cond.tee); } catch (e) { /* storage off */ }
  playLog.resume();
  $('setup').hidden = true; windRoll = r.windRoll; state.pinPick = r.pinPick.slice(); state.once = new Set(r.once || []);
  // the saved line-up comes back with the round (a player since removed from the device is dropped)
  if (r.players) { profiles.startLineup(r.players); const ids = profiles.lineup.entries; state.cards = r.players.map((p, j) => r.cards[j].slice()).filter((c, j) => r.players[j].kind === 'guest' || profiles.get(r.players[j].id)); if (state.cards.length !== ids.length) state.cards = ids.map(() => r.scores.slice()); }
  else state.cards = [r.scores.slice()];
  setRolls(checkPicks(COURSE.rolls, r.rolls) || rollPicks(COURSE.rolls));
  const resumeTurn = r.players ? Math.min(r.turn || 0, state.cards.length - 1) : 0;
  startHole(r.holed ? nextOpen(doneNow(), r.holeIdx, HOLES.length) : r.holeIdx); initAudio();
  if (!r.holed && nPlayers() > 1) { setTurn(resumeTurn); HOLE.tee = teeOf(HOLE); if (chip) chip.draw(); }
  if (r.holed) return;                       // holed out before leaving: the next hole from its tee
  const g = groundAt(r.ball[0], r.ball[2]);
  state.strokes = r.strokes;
  if (g !== null) { state.ball.set(r.ball[0], g, r.ball[2]); state.lie = r.lie; }   // else the ground has changed: back on the tee, strokes kept
  placeBall(); endIntro();
}
// the round's rolls (versions.js): each versioned hole takes its version, every hole the tide's sea level
function setRolls(p) { state.rolls = p; applyPicks(COURSE, HOLES, p); }
function drawRolls() {
  const box = $('suRolls'); if (!box) return;
  box.innerHTML = ''; box.hidden = !(COURSE.rolls && COURSE.rolls.length);
  for (const r of COURSE.rolls || []) {
    const row = document.createElement('div'); row.className = 'suRow';
    const changed = HOLES.map((h, i) => (h.versionBy === r.id ? i + 1 : null)).filter(Boolean);
    row.innerHTML = `<span class="lbl">${r.name}</span><div class="segs"></div><p class="note">Rolled for this round${changed.length ? `: hole${changed.length > 1 ? 's' : ''} ${changed.length > 1 ? changed.slice(0, -1).join(', ') + ' and ' + changed.at(-1) : changed[0]} play${changed.length > 1 ? '' : 's'} differently` : ''}.</p>`;
    const segs = row.querySelector('.segs');
    for (const o of r.options) {
      const b = document.createElement('button'); b.textContent = o.name; b.dataset.roll = r.id; b.dataset.opt = o.id; b.setAttribute('aria-pressed', String(state.rolls[r.id] === o.id));
      b.onclick = () => { if (state.rolls[r.id] === o.id) return; setRolls({ ...state.rolls, [r.id]: o.id }); state.holeIdx = 0; buildHole(HOLES[0]); setupFlyover(); openSetup(); };
      segs.appendChild(b);
    }
    box.appendChild(row);
  }
}
function openSetup() {
  state.phase = 'setup'; state.flyT = 0;
  if (!state.rolls) setRolls(rollPicks(COURSE.rolls, window.__noVar ? () => 0 : Math.random));
  drawRolls();
  // the tee: each player's own (profiles: pinned, from their drives, or from their level; Who's playing set it for a
  // round of several, so the row is hidden then); with no profiles, the device's drives as before
  const one = entryNow(), multi = nPlayers() > 1, pt = one ? teeFor(one, TEE_SETS, suggestTee) : null;
  const sugg = pt ? { id: pt.id, guessed: !!pt.guessed, why: pt.why, median: pt.median } : suggestTee(TEE_SETS, recentDrives());
  let saved = null; try { saved = localStorage.getItem(TEE_KEY); } catch (e) { /* storage off */ }
  if (multi) { setTurn(0); cond.tee = (entryNow() && entryNow().tee) || sugg.id; }
  else if (!TEE_SETS.some(t => t.id === cond.tee) || !cond.teeChosen) cond.tee = one && one.tee ? one.tee : one && one.tees !== 'suggested' ? sugg.id : TEE_SETS.some(t => t.id === saved) ? saved : sugg.id;
  if (!HOLE || state.holeIdx !== 0) { state.holeIdx = 0; buildHole(HOLES[0]); setupFlyover(); }
  for (const m of [aimRing, aimFill, restDot]) m.visible = false; previewArc.visible = false; ball.visible = false;
  $('suTitle').textContent = COURSE.name; $('suBlurb').textContent = COURSE.blurb || '';
  $('suAlt').textContent = COURSE.altFt ? `${COURSE.altFt.toLocaleString()} ft up: the ball carries a little farther here.` : '';
  const teesBox = $('suTees'); teesBox.innerHTML = '';
  $('suTeeRow').hidden = TEE_SETS.length < 2 || multi;
  for (const t of TEE_SETS) {
    const b = document.createElement('button'); b.className = 'suTee'; b.setAttribute('aria-pressed', String(cond.tee === t.id));
    b.innerHTML = `<i style="background:${t.color}"></i><b>${t.name}</b><span>${teeYards(HOLES, t.id).toLocaleString()} yd</span>${t.id === sugg.id ? '<em>Suggested</em>' : ''}`;
    b.onclick = () => { cond.tee = t.id; cond.teeChosen = true; openSetup(); };
    teesBox.appendChild(b);
  }
  $('suTeeNote').textContent = sugg.guessed ? 'No drives saved yet, so this is a guess. Hit a few drivers on the range or the course and it will suggest from them.' : sugg.why && !sugg.median ? `${one ? one.name + ': ' : ''}${sugg.why}.` : `${one ? one.name + ': f' : 'F'}rom ${one ? 'their' : 'your'} recent drives (median ${sugg.median} yd).`;
  const seg = (id, opts, key) => {
    const box = $(id); box.innerHTML = '';
    for (const [k, o] of Object.entries(opts)) { const b = document.createElement('button'); b.textContent = o.label; b.setAttribute('aria-pressed', String(cond[key] === k)); b.onclick = () => { cond[key] = k; openSetup(); }; box.appendChild(b); }
  };
  seg('suTime', TIMES, 'time'); seg('suWind', WINDS, 'wind'); seg('suWeather', WEATHER, 'weather'); seg('suTemp', TEMPS, 'temp');
  const from = $('suFrom'); from.innerHTML = WIND_FROM.map(([v, l]) => `<option value="${v}"${String(cond.windFrom) === String(v) ? ' selected' : ''}>${v === 'random' ? 'Any direction' : 'From the ' + l}</option>`).join('');
  from.disabled = cond.wind === 'calm';
  from.onchange = () => { cond.windFrom = from.value === 'random' ? 'random' : +from.value; };
  applySky(RING || LINKS ? HOLES[0].frame.heading : HOLES[0].heading ?? 0);
  setPhaseUI();
  const sv = savedRound(), rb = $('suResume');
  rb.hidden = !sv || !!sv.room; if (sv && !sv.room) { rb.textContent = 'Resume · ' + describeRound(sv, HOLES.map(h => h.par)); rb.onclick = () => resumeRound(sv); }
  $('setup').hidden = false;
}
$('suSig').onclick = () => { Object.assign(cond, COURSE.signature); openSetup(); };
$('suGo').onclick = () => {
  try { localStorage.setItem(TEE_KEY, cond.tee); } catch (e) { /* storage off */ }
  $('setup').hidden = true; windRoll = rollWind(cond); state.cards = Array.from({ length: nPlayers() }, () => []); state.turn = 0; state.once = new Set(); playLog.start();
  state.pinPick = HOLES.map(h => (h.green && h.green.pins && !window.__noVar ? Math.floor(Math.random() * h.green.pins.length) : 0));
  startHole(0); initAudio();
};

/* ===================== playing online (stage 3, part B) ===================== */
// course.html?c=<course>&room=<id>: a round with friends, each on their own sim (src/online/room.js, src/course/online.js).
// Take turns: farthest first, and while a friend hits the camera glides behind their ball ('watch'). All at once:
// everyone hits when ready; a player who holes out waits at the next tee. The room's seed sets the conditions, wind,
// pins and rolls for everyone; each shot goes to the room as it's struck and its lie when it rests.
const ME = () => (room && room.core.S.me) || account.id;
function myTurn() {
  if (!room || !room.core.room || room.core.room.play !== 'turns') return true;
  const t = room.core.turn(); return !t || t === ME();
}
const roomUpName = () => { const t = room && room.core.turn(); const p = t && room.core.player(t); return p ? p.name : 'Someone'; };
function postLie() {
  if (!room || !HOLE) return;
  const b = state.ball, key = `${state.holeIdx}:${state.strokes}:${state.lie}:${Math.round(b.x)}:${Math.round(b.z)}`;
  if (key === lastLieKey) return; lastLieKey = key;
  room.post('lie', { h: state.holeIdx, s: state.strokes, ball: [b.x, b.y, b.z].map(v => Math.round(v * 100) / 100), lie: state.lie, d: Math.round(distTo([b.x, b.y, b.z], [HOLE.pinPos.x, HOLE.pinPos.y, HOLE.pinPos.z]) * 10) / 10 });
}
function enterWatch() {
  state.phase = 'watch';
  for (const m of [aimRing, aimFill, restDot]) m.visible = false; previewArc.visible = false;
  placeBall(); setPhaseUI();
}
// your turn again (or the others caught up): back to your own ball
function resumeMine() {
  if (state.lie === 'green' || (state.lie === 'fringe' && state.ball.distanceTo(HOLE.pinPos) < 22)) startPutting(); else nextLie();
}
function roomAfterHole() {
  const h = state.holeIdx, next = nextOpen(doneNow(), h, HOLES.length);
  if (next < 0) { setTimeout(() => showCard(true), 2400); if (room.core.isHost) setTimeout(() => { if (room.core.finished()) room.post('done', {}); }, 3000); return; }
  state.waitNext = next; state.waitSince = Date.now();
  setTimeout(() => { if (state.waitNext === next) { if (room.core.room.play === 'turns') enterWatch(); roomCheck(); } }, 2400);
}
// called on every room change and twice a second: start the next hole once everyone has holed out, take your turn
function roomCheck() {
  if (!room) return;
  if (state.waitNext != null && (state.phase === 'holed' || state.phase === 'watch') && room.core.mayStart(state.waitNext) && !roomUI.flying()) {
    const n = state.waitNext; state.waitNext = null; startHole(n); return;
  }
  if (state.waitNext == null && state.phase === 'watch' && !roomUI.flying() && room.core.mayStart(state.holeIdx) && myTurn()) { resumeMine(); return; }
  if ((state.phase === 'address' || state.phase === 'putt') && !myTurn()) enterWatch();
  roomDraw();
}
function roomDraw() {
  if (!roomUI) return;
  if (state.phase === 'setup' || state.phase === 'intro') { roomUI.hide(); return; }
  const tb = $('targetsBox'), hc = $('holeCard');
  const top = !tb.hidden && tb.offsetHeight ? tb.getBoundingClientRect().bottom + 8 : hc.getBoundingClientRect().bottom + 10;
  roomUI.draw({ phase: state.phase, myTurn: myTurn(), top, compact: state.phase === 'address' && !tb.hidden,
    waitingFor: state.waitNext != null ? room.core.waitingFor(state.waitNext).map(p => p.account) : [],
    waitLong: state.waitNext != null && Date.now() - (state.waitSince || 0) > 30e3 });
}
function roomEvent(e) {
  if (!roomUI || e.account === ME()) {
    if (e.kind === 'drop' && e.data && e.data.account === ME()) toast('Playing on without you', 'The host moved the round on. Rejoin from the column.', 3200);
    return;
  }
  if (e.kind === 'shot') { if (state.phase === 'intro' && e.data && e.data.h === state.holeIdx) endIntro(); roomUI.shot(e); }
  else if (e.kind === 'hole') {
    const p = room.core.player(e.account), h = HOLES[e.data.h]; if (!p || !h) return;
    const d = e.data.score - h.par, word = e.data.score === 1 ? 'Hole in one' : ({ '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', '0': 'Par', '1': 'Bogey', '2': 'Double bogey' }[d] || `+${d}`);
    if (state.phase !== 'flight' && state.phase !== 'rolling') toast(`${p.name}: ${word}`, `${e.data.score} on ${h.name}`, 2200);
  } else if (e.kind === 'close') toast('The room closed', 'Your round carries on here.', 3000);
}
async function joinRoom() {
  const fake = window.__roomLink;   // the review tools hand in a stand-in link (tools/profiles/check.mjs --only=room)
  if (!ROOM_ID || (!fake && (!account.signedIn || toolRun(window)))) return null;
  const { connectRoom } = fake ? {} : await import('../online/rooms-net.js');
  const opts = { holes: HOLES.length, onEvent: e => roomEvent(e), onChange: () => { if (roomUI) { roomUI.placeBalls(); roomCheck(); } } };
  const link = fake ? fake(opts) : connectRoom(ROOM_ID, opts);
  const ok = await link.start();
  const R = link.core.room, mine = link.core.mine;
  if (!ok || !R || R.mode !== 'course' || R.state === 'open' || R.state === 'closed' || !mine) { link.stop(); toast('Playing on your own', 'That room isn\'t playing this course now.', 3200); return null; }
  return link;
}
function startRoomRound() {
  const R = room.core.room, mine = room.core.mine;
  const s = courseSettings(R.settings, { signature: COURSE.signature || {}, rollWind, rollPicks, rolls: COURSE.rolls, holes: HOLES });
  Object.assign(cond, s.cond);
  const e = entryNow(), pt = e ? teeFor(e, TEE_SETS, suggestTee) : null;
  cond.tee = mine.tee && TEE_SETS.some(t => t.id === mine.tee) ? mine.tee : pt ? pt.id : suggestTee(TEE_SETS, recentDrives()).id;
  cond.teeChosen = true;
  const sv = savedRound();
  if (sv && sv.room === ROOM_ID) { resumeRound(sv); return; }
  windRoll = s.windRoll; state.pinPick = s.pinPick.slice(); setRolls(s.picks);
  state.cards = [[]]; state.turn = 0; state.once = new Set(); playLog.start();
  mine.cards.forEach((v, i) => { if (v != null) state.cards[0][i] = v; });   // holes this account already finished in the room
  $('setup').hidden = true;
  const h = room.core.holeOf(ME());
  if (h >= HOLES.length) { state.phase = 'holed'; showCard(true); return; }
  startHole(h); initAudio();
}

/* ===================== boot ===================== */
resize();
$('cName').textContent = COURSE.name;
// Who's playing (profiles): with more than one profile on the device, pick the players and their tees first; with
// one, that profile plays (its tee, bag and hand); with none, as before. The name chip shows whose turn it is.
chip = playerChip(document.querySelector('.hcClear'), { mode: 'turn' });
room = await joinRoom();
if (room) {
  // online: the account holder plays, one player per device
  const h = profiles.get(profiles.holderId()); if (h) profiles.startLineup([{ kind: 'profile', id: h.id }]);
  const st = document.createElement('style'); st.textContent = COURSE_ROOM_CSS; document.head.appendChild(st);
  roomUI = createCourseRoom({ link: room, me: ME(), scene, setLine, pinOf: () => HOLE.pinPos, holeNow: () => state.holeIdx,
    mkLine: (c, w, o) => { const l = mkLine(c, w, o); l.material.resolution.set(renderer.domElement.width, renderer.domElement.height); return l; },
    onReact: r => room.post('react', { r }),
    onSkip: acc => { const p = room.core.player(acc), g = room.core.groupHole(); room.post('skip', { account: acc, h: g, s: (p && p.strokes[g]) || 0 }); },
    onDrop: acc => room.post('drop', { account: acc }),
    onRejoin: async () => { const { rooms } = await import('../online/rooms-net.js'); await rooms.answer(ROOM_ID, true); location.reload(); } });
  window.__room = { link: room, ui: roomUI, myTurn, check: roomCheck };
} else if (needWhosPlaying() && !window.__soloCheck) {
  const pick = await whosPlaying({ sub: `${COURSE.name} · ${HOLES.length} holes`, back: 'Courses', teeSets: TEE_SETS, suggestTee, start: 'Start round' });
  if (!pick) { location.href = 'courses.html'; await new Promise(() => {}); }
  profiles.startLineup(pick.entries); state.handicap = !!pick.handicap;
} else if (profiles.current()) {
  const e = profiles.current(); profiles.startLineup([e.kind === 'guest' ? { kind: 'guest', level: e.level, lefty: e.lefty } : { kind: 'profile', id: e.id }]);
}
if (!room) state.cards = Array.from({ length: nPlayers() }, () => []);
chip.draw();
if (room) startRoomRound(); else openSetup();
renderPlan();
requestAnimationFrame(t => { last = t; frame(t); });
