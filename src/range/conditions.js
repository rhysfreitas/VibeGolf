// The range's conditions (Rhys, 1 December 2026): the lie at the tilting tee (slope and the carousel's surface), the
// wind, the air and the turf. Pure: no DOM, no Three.js. The reference shot (the second, faint tracer) is the same
// strike from a flat fairway lie in still air at 72°F and sea level, whatever is set.
import { windVector, TEMPS } from '../course/conditions.js';
import { lieShot, slopeFromPercent } from '../lie.js';

export const HOME_ALT = 0;                         // the range's default altitude: sea level (Rhys, 1 December; it was 1,430 ft)
export const LIMITS = { up: 12, side: 10, mph: 30, step: { up: 2, side: 2, mph: 2 } };   // the Zen Swing Stage's tilt limits
export const SURFACES = [['fairway', 'Fairway'], ['rough', 'Rough'], ['sand', 'Sand'], ['desert', 'Native']];
export const TEMP_CHIPS = [['cool', TEMPS.cool.label, TEMPS.cool.f], ['mild', TEMPS.mild.label, TEMPS.mild.f], ['hot', TEMPS.hot.label, TEMPS.hot.f]];
export const ALT_CHIPS = [[0, 'Sea level'], [4000, '4,000 ft'], [8500, '8,500 ft']];
export const TURFS = [['normal', 'Normal turf'], ['firm', 'Firm links turf']];
// where the wind blows from, in degrees clockwise from straight downrange (0 = into you, 180 = helping), as the
// 3 × 3 grid lays it out (null = the centre: calm); the arrow shows the way it blows
export const WIND_GRID = [[315, '↘'], [0, '↓'], [45, '↙'], [270, '→'], [null, '·'], [90, '←'], [225, '↗'], [180, '↑'], [135, '↖']];
const WIND_WORDS = { 0: 'into', 45: 'into, R→L', 90: 'R→L', 135: 'helping, R→L', 180: 'helping', 225: 'helping, L→R', 270: 'L→R', 315: 'into, L→R' };
export const DEFAULT = Object.freeze({ up: 0, side: 0, surface: 'fairway', mph: 0, from: 0, tempF: 72, altFt: HOME_ALT, turf: 'normal' });
export const REF_ENV = Object.freeze({ tempF: 72, altFt: 0 });

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function normalize(c) {
  const o = { ...DEFAULT, ...c };
  o.up = clamp(Math.round(+o.up || 0), -LIMITS.up, LIMITS.up); o.side = clamp(Math.round(+o.side || 0), -LIMITS.side, LIMITS.side);
  o.mph = clamp(Math.round(+o.mph || 0), 0, LIMITS.mph); o.from = ((Math.round(+o.from || 0) % 360) + 360) % 360;
  if (!SURFACES.some(([k]) => k === o.surface)) o.surface = 'fairway';
  if (o.turf !== 'firm') o.turf = 'normal';
  return o;
}
export const lieSet = c => !!(c.up || c.side || c.surface !== 'fairway');
export const windSet = c => c.mph > 0;
export const airSet = c => c.tempF !== DEFAULT.tempF || c.altFt !== DEFAULT.altFt || c.turf !== 'normal';
export const isSet = c => lieSet(c) || windSet(c) || airSet(c);

// the slope the lie rules read (degrees), and the strike as the lie lets it come off
export const slopeOf = c => slopeFromPercent(c.up, c.side);
export function applyLie(raw, c, opts = {}) { return lieShot(raw, c.surface, slopeOf(c), opts); }
// the air in the range's frame (x right, -z downrange), m/s
export const windOf = c => (c.mph > 0 ? windVector({ mph: c.mph, from: c.from }, 0) : { x: 0, z: 0 });
// what the physics needs for a shot with these conditions; surfaceAt is the range's own (firm turf runs like links)
export function envOf(c, surfaceAt) {
  const firm = c.turf === 'firm' && surfaceAt;
  return { tempF: c.tempF, altFt: c.altFt, wind: windOf(c), surfaceAt: firm ? (x, z) => { const s = surfaceAt(x, z); return s === 'fairway' ? 'links' : s; } : surfaceAt };
}
// the reference: the same strike, flat fairway lie, still air, 72°F, sea level, the range's normal turf
export function refEnv(surfaceAt) { return { tempF: REF_ENV.tempF, altFt: REF_ENV.altFt, wind: { x: 0, z: 0 }, surfaceAt }; }

// words for the closed chip and the readout
const pct = v => `${Math.abs(v)}%`;
export function slopeWords(c) {
  const a = c.up ? `${c.up > 0 ? 'Uphill' : 'Downhill'} ${pct(c.up)}` : '', b = c.side ? `ball ${c.side > 0 ? 'above' : 'below'} feet ${pct(c.side)}` : '';
  return [a, b].filter(Boolean).join(', ') || 'Flat';
}
export const surfaceName = s => (SURFACES.find(([k]) => k === s) || SURFACES[0])[1];
export const windWords = c => (c.mph > 0 ? `${c.mph} mph ${WIND_WORDS[c.from] ?? ''}`.trim() : 'calm');
export function chipText(c) {
  const lie = [c.up || c.side ? slopeWords(c).replace(/, ball (above|below) feet/, ', $1') : '', c.surface !== 'fairway' ? surfaceName(c.surface) : ''].filter(Boolean).join(' ');
  const air = [c.tempF !== DEFAULT.tempF ? (TEMP_CHIPS.find(t => t[2] === c.tempF) || [0, `${c.tempF}°F`])[1] : '', c.altFt !== DEFAULT.altFt ? (ALT_CHIPS.find(a => a[0] === c.altFt) || [0, `${c.altFt.toLocaleString()} ft`])[1] : '', c.turf === 'firm' ? 'Firm' : ''].filter(Boolean).join(' ');
  return [lie || 'Flat', windWords(c), air].filter(Boolean).join(' · ');
}
// what the recorder keeps with a shot: nothing when everything is at its default (so My game's Bag keeps it)
export function stamp(c) {
  if (!isSet(c)) return null;
  return { up: c.up, side: c.side, lie: c.surface, mph: c.mph, from: c.from, tempF: c.tempF, altFt: c.altFt, turf: c.turf };
}
