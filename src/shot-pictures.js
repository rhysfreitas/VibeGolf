// The picture bar: shot data as pictures, on the range, the courses and in coaching (Rhys's design, 3-5 December
// 2026; the brief is claude/brief-shot-pictures.md in the project). Pure: every function returns an SVG string and
// touches no DOM, so the figures are unit-tested without a browser (tests/shot-pictures.test.mjs).
//
// Every figure is drawn in the 844 x 390 frame the drawings were made in, in its corner's own coordinates:
// left figures against the bottom-left corner, right figures against the bottom-right, the top view against the top
// right. compose() places them on a screen of any size: the page scales the whole frame by k (scaleFor) so they grow
// on bigger screens and shrink on a 667 x 375 phone.
//
// Style: no boxes behind shot data, a dark edge on every character, white line work; blue is the club's path and
// attack, yellow the face and the pin, orange and blue mark right and left. The club and the ball are images rendered
// from 3D models (tools/pictures/, src/picture-images.js); arrows, arcs and numbers are drawn over them. Angles are
// drawn exaggerated (face, path and start 5x, attack 4x, the spin axis 3x up to 60 deg); the numbers are true.
import { IMAGES } from './picture-images.js';

export const FRAME = { w: 844, h: 390 };
export const COLORS = { white: '#ffffff', path: '#8fc3ff', face: '#f5c542', pin: '#f5c542', right: '#ffad7a', left: '#8fc3ff', shank: '#ff7a59', shankText: '#ff9c82', ready: '#6ee38a', wait: '#f5c542', sand: '#e9d29a', water: '#7fc4ff' };
export const EXAG = { face: 5, path: 5, start: 5, attack: 4, axis: 3, axisCap: 60 };
const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const n = v => (Math.abs(v) < 0.005 ? 0 : Math.round(v * 100) / 100);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const EDGE = 'style="paint-order:stroke" stroke="rgba(0,0,0,.55)" stroke-width="3" stroke-linejoin="round"';

// the scale for a screen: the frame grows to fill the narrower way, and shrinks on small phones
export function scaleFor(w, h) { return clamp(Math.min(w / FRAME.w, h / FRAME.h), 0.6, 2.2); }

/* ---------- text and marks ---------- */
// a number or label straight on the scene, with a dark edge
export function text(x, y, s, { size = 11, weight = 700, fill = COLORS.white, op = 1, anchor = 'start', ls = 0, cls = '' } = {}) {
  return `<text x="${n(x)}" y="${n(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}"${op < 1 ? ` fill-opacity="${op}"` : ''} text-anchor="${anchor}"${ls ? ` letter-spacing="${ls}"` : ''}${cls ? ` class="${cls}"` : ''} ${EDGE}>${s}</text>`;
}
const label = (x, y, s, anchor = 'start') => text(x, y, esc(s).toUpperCase(), { size: 8.5, weight: 500, op: 0.8, anchor, ls: 1 });
const unit = (s, size = 9.5) => `<tspan font-size="${size}" font-weight="500" dx="2" fill-opacity=".8">${s}</tspan>`;

/* ---------- coaching: goals drawn on the pictures ---------- */
// A goal is { lo, hi, value (this shot), recent: [last few], soft }. On an angle the goal is a green wedge on the
// picture (the angle drawn as the figure draws it); on a number a short gauge under it: a green band, the last few as
// dots, this shot as a tick, white inside the goal and red outside. The window comes from the skill's own pass rule.
export const GOAL = { band: 'rgba(110,227,138,.32)', edge: 'rgba(110,227,138,.95)', inside: '#ffffff', outside: '#ff6b5e' };
const inGoal = (g, v) => v != null && isFinite(v) && v >= g.lo && v <= g.hi;
export function goalGauge(x, y, w, g, { label: lab = '', anchor = 'start' } = {}) {
  if (!g) return '';
  const span = Math.max(g.hi - g.lo, 1e-6), lo = g.lo - span * 0.8, hi = g.hi + span * 0.8, X = v => x + clamp((v - lo) / (hi - lo), 0, 1) * w;
  let s = `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="5" rx="2.5" fill="rgba(0,0,0,.45)"/><rect x="${n(X(g.lo))}" y="${n(y)}" width="${n(X(g.hi) - X(g.lo))}" height="5" rx="2.5" fill="${GOAL.band}" stroke="${GOAL.edge}" stroke-width=".8"${g.soft ? ' stroke-dasharray="2 2"' : ''}/>`;
  for (const v of (g.recent || []).slice(-4)) if (v != null && isFinite(v)) s += `<circle cx="${n(X(v))}" cy="${n(y + 2.5)}" r="1.9" fill="#fff" fill-opacity=".55"/>`;
  if (g.value != null && isFinite(g.value)) s += `<rect x="${n(X(g.value) - 1.5)}" y="${n(y - 3)}" width="3" height="11" rx="1.5" fill="${inGoal(g, g.value) ? GOAL.inside : GOAL.outside}" stroke="rgba(0,0,0,.5)" stroke-width=".6"/>`;
  if (lab) s += text(anchor === 'end' ? x + w : x, y + 15, lab.toUpperCase(), { size: 7.5, weight: 600, op: 0.8, ls: 1, anchor });
  return `<g class="pv-goal">${s}</g>`;
}
// a wedge round (cx, cy) from the direction `base` (radians, 0 = up the screen, + clockwise) between two angles
export function goalWedge(cx, cy, r0, r1, a0, a1, g, values = []) {
  const P = (a, r) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r], lo = Math.min(a0, a1), hi = Math.max(a0, a1);
  const [x0, y0] = P(lo, r0), [x1, y1] = P(lo, r1), [x2, y2] = P(hi, r1), [x3, y3] = P(hi, r0), big = hi - lo > Math.PI ? 1 : 0;
  let s = `<path d="M${n(x0)},${n(y0)} L${n(x1)},${n(y1)} A${r1},${r1} 0 ${big} 1 ${n(x2)},${n(y2)} L${n(x3)},${n(y3)} A${r0},${r0} 0 ${big} 0 ${n(x0)},${n(y0)} z" fill="${GOAL.band}" stroke="${GOAL.edge}" stroke-width="1"${g && g.soft ? ' stroke-dasharray="3 2"' : ''}/>`;
  for (const a of values) if (a != null && isFinite(a)) { const [px, py] = P(a, r1 + 4); s += `<circle cx="${n(px)}" cy="${n(py)}" r="2" fill="#fff" fill-opacity=".6"/>`; }
  return `<g class="pv-goal">${s}</g>`;
}
const goalCol = (g, v, base) => (g ? (inGoal(g, v) ? GOAL.inside : GOAL.outside) : base);
function arrowHead(x0, y0, x1, y1, color, len = 7, wide = 3.4) {
  const a = Math.atan2(y1 - y0, x1 - x0), bx = x1 - Math.cos(a) * len, by = y1 - Math.sin(a) * len, px = -Math.sin(a) * wide, py = Math.cos(a) * wide;
  return `<path d="M${n(x1)},${n(y1)} L${n(bx + px)},${n(by + py)} L${n(bx - px)},${n(by - py)} Z" fill="${color}" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>`;
}
function arrow(x0, y0, x1, y1, color, w = 3, dashed = false) {
  return `<path d="M${n(x0)},${n(y0)} L${n(x1)},${n(y1)}" stroke="${color}" stroke-width="${w}" stroke-linecap="round" fill="none"${dashed ? ' stroke-dasharray="3 3"' : ''}/>` + arrowHead(x0, y0, x1, y1, color);
}
const ballDot = (x, y, r) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="url(#spGBall)" stroke="rgba(60,70,75,.55)" stroke-width=".6"/>`;
// image paths are relative to the game's pages (the site root); a page elsewhere sets its own base
let BASE = '';
export function setImageBase(b) { BASE = b || ''; }
export function image(key, x, y, { scale = 1, mirror = false, cls = '' } = {}) {
  const I = IMAGES[key], w = I.w * scale, h = I.h * scale;
  const t = mirror ? ` transform="translate(${n(2 * x + w)},0) scale(-1,1)"` : '';
  return `<image href="${BASE}${I.src}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${t}${cls ? ` class="${cls}"` : ''}/>`;
}
// the defs every composed overlay needs once (the small flight balls, the soft shadow)
export const DEFS = '<defs><radialGradient id="spGBall" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#eceff0"/><stop offset="1" stop-color="#aab3b8"/></radialGradient>'
  + '<filter id="spDs" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1" stdDeviation="1.4" flood-color="#000" flood-opacity=".75"/></filter>'
  + '<linearGradient id="spScrim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>'
  + '<filter id="spHalo" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="0" stdDeviation="1.1" flood-color="#000" flood-opacity=".85"/></filter></defs>';

/* ---------- words ---------- */
// "3 R", "12 L", "0": a miss in yards with its side in colour
export function sideText(v, { dp = 0 } = {}) {
  const a = Math.abs(v), s = a < 0.5 ? '0' : (dp && a < 10 ? a.toFixed(dp) : String(Math.round(a)));
  if (s === '0') return '0';
  return `${s}<tspan dx="2" fill="${v < 0 ? COLORS.left : COLORS.right}">${v < 0 ? 'L' : 'R'}</tspan>`;
}
const degLR = v => `${Math.abs(v).toFixed(1)}° ${Math.abs(v) < 0.05 ? '' : v < 0 ? 'L' : 'R'}`.trim();
// The shot's shape from where it started and how it bent: start in degrees, the bend from the spin axis in degrees
// (+ right; 1.5 deg or less is straight, past 9 a slice or a hook). The names flip for a left-hander (a ball bending
// right is a draw for him, and his push starts left).
export function shapeName(startDeg, axisDeg, { lefty = false } = {}) {
  const s = lefty ? -startDeg : startDeg, c = lefty ? -axisDeg : axisDeg;
  const start = Math.abs(s) < 2 ? '' : s > 0 ? 'Push' : 'Pull';
  const ac = Math.abs(c), bend = ac <= 1.5 ? '' : c > 0 ? (ac > 9 ? 'slice' : 'fade') : (ac > 9 ? 'hook' : 'draw');
  if (!start && !bend) return 'Straight';
  if (!start) return bend[0].toUpperCase() + bend.slice(1);
  return bend ? `${start} ${bend}` : start;
}
// face to path in words, for this player's hand: open is right of the path for a right-hander, left for a left-hander
export function faceToPathText(face, path, { lefty = false } = {}) {
  const d = face - path, a = Math.abs(d);
  if (a < 0.25) return 'square to path';
  const open = lefty ? d < 0 : d > 0;
  return `${a.toFixed(1)}° ${open ? 'open' : 'closed'} to path`;
}

/* ---------- the shot, read for the pictures ---------- */
// What the figures need from a launch-monitor shot (GSPro BallData and Club) and the flight result. clubDelivery
// gives the club's tour smash and attack (src/range/shot-detail.js CLUB_DELIVERY) for a shot without club data;
// trusted is src/coach/trust.js's verdict on the club data. Signs: + is right (start, path, face, axis, side).
export function readShot(shot, r, { clubDelivery = { smash: 1.33, aoa: -4.3 }, trusted = true, partial = false, landOffline = null } = {}) {
  const c = shot.Club || null, measured = !!(c && +c.Speed > 0);
  const clubSpeed = measured ? +c.Speed : shot.Speed / clubDelivery.smash;
  const hasClub = !!(trusted && c && isFinite(+c.Path) && isFinite(+c.FaceToTarget));
  const startDeg = +shot.HLA || 0, carry = r ? r.carry : null, side = r ? r.offline : null;
  // the bend: where it finished against where the start line would have taken it
  const startYd = r && carry != null ? Math.tan(startDeg * DEG) * (r.totalDown ?? carry) : 0;
  const curve = r && side != null ? side - startYd : 0;
  return {
    partial: !!partial || !r,
    clubSpeed, clubMeasured: measured,
    ballSpeed: +shot.Speed, launch: +shot.VLA, start: startDeg,
    spin: +shot.TotalSpin, axis: +shot.SpinAxis || 0,
    attack: hasClub && isFinite(+c.AngleOfAttack) ? +c.AngleOfAttack : (measured ? null : clubDelivery.aoa),
    attackMeasured: hasClub && isFinite(+c.AngleOfAttack),
    smash: clubSpeed > 0 ? shot.Speed / clubSpeed : null,
    face: hasClub ? +c.FaceToTarget : null, path: hasClub ? +c.Path : null, trusted: hasClub,
    carry, total: r ? r.totalDown : null, side, curve,
    apexFt: r ? r.apexFt : null, landAngle: r ? r.descent : null, landOffline,
    tempo: tempoOf(shot.Meta && shot.Meta.timing),
  };
}
// which picture of the club: the driver for the woods, the wedge for the wedges, else the iron
export function clubKind(clubId) { return /^(DR|\dW)$/.test(clubId) ? 'driver' : /^(PW|GW|SW|LW|AW|\d\dW?|\d\d°)$/.test(clubId) ? 'wedge' : 'iron'; }

/* ---------- bottom left: impact ---------- */
// The club meets the ball and the ball leaves along its real launch angle: club speed by the club (≈ when modelled),
// the launch angle by its arc, ball speed beside the flying ball. Detailed adds the club a moment before impact with
// a blue attack arrow (attack named under the club) and smash over the ball speed, and sits 14 px up and right.
export const IMPACT = { ballX: 88, groundY: 368, path: 58 };
export function impactFigure(d, { detailed = false, kind = 'iron', goals = null } = {}) {
  const G = goals || {};
  const B = IMPACT, bx = B.ballX, gy = B.groundY, by = gy - 7 - (kind === 'driver' ? 3 : 0);
  const side = IMAGES[kind + 'Side'], gap = detailed ? 30 : 7;
  const ix = bx - gap - side.ax, iy = gy - side.ay;
  const a = clamp(d.launch || 0, -5, 60) * DEG, ca = Math.cos(a), sa = Math.sin(a);
  const l0 = 8.6, l1 = B.path - 12, fx = bx + B.path * ca, fy = by - B.path * sa;
  let s = `<g filter="url(#spDs)"><path d="M26,${gy} h92" stroke="rgba(255,255,255,.7)" stroke-width="1.6" stroke-linecap="round"/>`;
  s += image(kind + 'Side', ix, iy);
  if (detailed && d.attack != null) { // the blue arrow from the club into the ball at the attack angle (4x)
    const aa = clamp(d.attack * EXAG.attack, -40, 40) * DEG, x1 = bx - 8, y1 = by + 1, len = 25;
    s += arrow(x1 - Math.cos(aa) * len, y1 + Math.sin(aa) * len, x1, y1, d.attackMeasured ? COLORS.path : 'rgba(200,210,215,.7)', 3, !d.attackMeasured);
  }
  // the launch: a dashed level line, the line it leaves along, speed strokes, the angle's arc
  s += `<path d="M${bx + 8},${n(by)} h36" stroke="rgba(255,255,255,.6)" stroke-width="1.2" stroke-dasharray="3 4"/>`;
  if (G.launch) { const up = v => Math.PI / 2 - clamp(v, -5, 60) * DEG; s += goalWedge(bx, by, 12, l1 + 4, up(G.launch.lo), up(G.launch.hi), G.launch, (G.launch.recent || []).map(up)); }
  s += `<path d="M${n(bx + l0 * ca)},${n(by - l0 * sa)} L${n(bx + l1 * ca)},${n(by - l1 * sa)}" stroke="${goalCol(G.launch, G.launch && G.launch.value, '#fff')}" stroke-width="2.6" stroke-linecap="round"/>`;
  for (const [o, k] of [[-6, 0.75], [0, 0.95], [6, 0.82]]) {
    const ex = bx + (l1 - 2) * ca - sa * o, ey = by - (l1 - 2) * sa - ca * o;
    s += `<path d="M${n(ex)},${n(ey)} L${n(ex - 10 * k * ca)},${n(ey + 10 * k * sa)}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
  }
  const R = 32, ax = bx + R * ca, ay = by - R * sa;
  s += `<path d="M${bx + R},${n(by)} A${R},${R} 0 0 0 ${n(ax)},${n(ay)}" stroke="#fff" stroke-width="1.6" fill="none"/>`;
  s += ballDot(bx, by, 6) + ballDot(fx, fy, 7) + '</g>';
  s += text(bx + 40, by + 8, `${r1(d.launch).toFixed(1)}°`, { size: 15, cls: 'pv-launch' });
  s += text(detailed ? 10 : 24, gy - 64, `${d.clubMeasured ? '' : '≈'}${Math.round(d.clubSpeed)}${unit('mph')}`, { size: 21, cls: 'pv-clubspd' });
  s += text(fx + 11, fy + 4, `${Math.round(d.ballSpeed)}${unit('mph', 10)}`, { size: 27, cls: 'pv-ballspd' });
  if (detailed) {
    if (d.attack != null) s += `<text x="12" y="${gy + 16}" font-size="11.5" font-weight="700" fill="${d.attackMeasured ? COLORS.path : 'rgba(220,228,232,.75)'}" ${EDGE}>${Math.abs(d.attack).toFixed(1)}° ${d.attack < 0 ? 'down' : 'up'}${d.attackMeasured ? '' : ' ≈'}<tspan font-size="8.5" font-weight="500" dx="4" fill="#fff" fill-opacity=".8" letter-spacing="1">ATTACK</tspan></text>`;
    if (d.smash) s += `<text x="${n(fx + 12)}" y="${n(fy - 22)}" font-size="11.5" font-weight="700" fill="#fff" ${EDGE}>${d.smash.toFixed(2)}<tspan font-size="8.5" font-weight="500" dx="4" fill-opacity=".8" letter-spacing="1">SMASH</tspan></text>`;
  }
  if (G.clubSpeed) s += goalGauge(detailed ? 10 : 24, gy - 58, 62, G.clubSpeed);
  if (G.smash) s += goalGauge(fx + 12, fy - (detailed ? 46 : 38), 62, G.smash, { label: detailed ? '' : 'smash' });
  if (G.aoa) s += goalGauge(12, gy + 21, 74, G.aoa, { label: detailed ? '' : 'attack' });
  if (G.spinLoft) s += goalGauge(bx + 40, by + 16, 62, G.spinLoft, { label: 'spin loft' });
  return `<g class="pv pv-impact"${detailed ? ' transform="translate(0,0)"' : ' transform="translate(-14,14)"'}>${s}</g>`;
}

/* ---------- left, above impact (detailed): from above ---------- */
// The club from above behind the ball, turned by the face angle, its leading edge yellow; the path as a blue arrow
// through the ball, the start as a white arrow, a dashed target line; path, start and face named at their heads,
// face to path in words. Untrusted club data: dashed and grey, no numbers.
export const ABOVE = { x: 58, ballY: 224, top: 176, bottom: 264 };
export function fromAboveFigure(d, { kind = 'iron', lefty = false, goals = null } = {}) {
  const G = goals || {};
  const A = ABOVE, bx = A.x, by = A.ballY, ok = d.trusted && d.face != null;
  const grey = 'rgba(200,210,215,.6)';
  let s = `<g filter="url(#spDs)"><path d="M${bx},${A.bottom} V${A.top}" stroke="rgba(255,255,255,.6)" stroke-width="1.3" stroke-dasharray="3 4"/>`;
  const pa = (ok ? clamp(d.path * EXAG.path, -35, 35) : 0) * DEG, L = 40;
  s += arrow(bx - Math.sin(pa) * L, by + 37 * Math.cos(pa) + 0, bx + Math.sin(pa) * 39, by - 39 * Math.cos(pa), ok ? COLORS.path : grey, 3, !ok);
  // the club, turned about the ball's back by the face (5x), mirrored for a left-hander
  const top = IMAGES[kind + 'Top'], fa = ok ? clamp(d.face * EXAG.face, -35, 35) : 0;
  s += `<g transform="translate(${bx},${by + 7}) rotate(${n(fa)})"${ok ? '' : ' opacity=".45"'}>`;
  s += lefty ? `<g transform="scale(-1,1)">${image(kind + 'Top', -top.ax, -top.ay)}</g>` : image(kind + 'Top', -top.ax, -top.ay);
  s += `<path d="M-19,0.4 L19,0.4" stroke="${ok ? COLORS.face : grey}" stroke-width="1.8" stroke-linecap="round"${ok ? '' : ' stroke-dasharray="3 3"'}/></g>`;
  const sa = clamp((d.start || 0) * EXAG.start, -35, 35) * DEG, st = v => clamp(v * EXAG.start, -35, 35) * DEG;
  if (G.dir) s += goalWedge(bx, by, 10, 50, st(G.dir.lo), st(G.dir.hi), G.dir, (G.dir.recent || []).map(st));
  s += arrow(bx, by, bx + Math.sin(sa) * 46, by - Math.cos(sa) * 46, G.dir ? goalCol(G.dir, G.dir.value, '#fff') : ok ? '#fff' : grey, 2.2, !ok);
  s += ballDot(bx, by, 6) + '</g>';
  if (ok) {
    s += label(bx - 16, A.top - 14, 'Path', 'end') + text(bx - 16, A.top, degLR(d.path), { size: 13.5, fill: COLORS.path, anchor: 'end', cls: 'pv-path' });
    s += label(bx + 12, A.top - 14, 'Starts') + text(bx + 12, A.top, degLR(d.start), { size: 13.5, cls: 'pv-start' });
    s += label(bx + 36, by + 8, 'Face') + text(bx + 36, by + 22, degLR(d.face), { size: 13.5, fill: COLORS.face, cls: 'pv-face' });
    s += text(bx + 36, by + 40, faceToPathText(d.face, d.path, { lefty }), { size: 10, weight: 500, op: 0.9, cls: 'pv-ftp' });
  } else s += text(bx + 36, by + 22, 'club not read', { size: 10, weight: 500, op: 0.75, cls: 'pv-noclub' });
  if (G.face) s += goalGauge(bx + 36, by + 26, 56, G.face);
  if (G.path) s += goalGauge(bx - 16 - 56, A.top + 5, 56, G.path);
  if (G.ftp) s += goalGauge(bx + 36, by + 45, 56, G.ftp, { label: 'face to path' });
  return `<g class="pv pv-above">${s}</g>`;
}

/* ---------- bottom right: spin and direction ---------- */
// The ball from behind with the spin arrow on it (down over the top for backspin, leaning with the spin axis at 3x up
// to 60 deg, up for topspin), the direction arrow rising out of it and bending the same way, coloured for the side.
// Spin rpm to the left; the miss in yards and the shape name against the right edge. Detailed adds the spin axis.
export const SPIN = { cx: 752, cy: 362, r: 21 };
export function spinLean(axis) { return clamp(axis * EXAG.axis, -EXAG.axisCap, EXAG.axisCap); }
export function spinFigure(d, { detailed = false, lefty = false, goals = null } = {}) {
  const G = goals || {};
  const S = SPIN, side = d.side ?? 0, col = Math.abs(side) < 0.5 ? COLORS.white : side > 0 ? COLORS.right : COLORS.left;
  const top = d.spin < 0, lean = spinLean(d.axis);
  // the direction: starts along the start line (5x) and ends over the side it finished (exaggerated)
  const ex = clamp(Math.abs(side) < 0.5 ? 0 : Math.sign(side) * (5 + Math.abs(side) * 2.2), -26, 26);
  const sx = clamp((d.start || 0) * EXAG.start * 0.5, -14, 14), y0 = S.cy - S.r - 2, y1 = S.cy - 64;
  let s = `<g filter="url(#spDs)"><path d="M${S.cx},${S.cy - S.r + 1} V${S.cy - 66}" stroke="rgba(255,255,255,.65)" stroke-width="1.4" stroke-dasharray="3 4"/>`;
  const qx = S.cx + sx, qy = (y0 + y1) / 2, endX = S.cx + ex, endY = y1 + 8;
  s += `<path d="M${S.cx},${y0} Q${n(qx)},${n(qy)} ${n(endX)},${n(endY)}" stroke="${col}" stroke-width="6" fill="none" stroke-linecap="round" class="pv-dir"/>`;
  s += arrowHead(qx, qy, endX + (endX - qx) * 0.18, endY - 7, col, 12, 7.5);
  s += image('ball', S.cx - S.r, S.cy - S.r);
  if (G.axis) { const ax = v => -spinLean(v) * DEG; s += goalWedge(S.cx, S.cy, S.r + 2, S.r + 10, ax(G.axis.lo), ax(G.axis.hi), G.axis, (G.axis.recent || []).map(ax)); }
  s += `<g transform="translate(${S.cx},${S.cy}) rotate(${n(top ? 180 - lean : -lean)})" class="pv-spinarrow"><path d="M-2.2,-19.5 Q0,-20.5 2.2,-19.5 L5,1 L11.5,1 L0,16.5 L-11.5,1 L-5,1 Z" fill="#e2571a" stroke="#7a2a06" stroke-width="1" stroke-linejoin="round"/></g></g>`;
  s += text(S.cx - 31, S.cy + 5, Math.round(Math.abs(d.spin)).toLocaleString('en-US'), { size: 25, anchor: 'end', cls: 'pv-spin' });
  s += text(S.cx - 31, S.cy + 18, top ? 'rpm topspin' : 'rpm', { size: 9.5, weight: 500, op: 0.8, anchor: 'end' });
  if (detailed || G.axis) s += text(S.cx - 31, S.cy - 26, `axis ${degLR(d.axis)}`, { size: 10, weight: 500, fill: goalCol(G.axis, G.axis && G.axis.value, '#fff'), op: 0.95, anchor: 'end', cls: 'pv-axis' });
  if (G.spin) s += goalGauge(S.cx - 31 - 62, S.cy + 23, 62, G.spin);
  if (!d.partial) {
    s += text(S.cx + 32, S.cy + 2, sideText(side), { size: 29, cls: 'pv-miss' });
    // the shape against the right edge: two words go on two lines, a long word a size down
    const words = shapeName(d.start, d.axis, { lefty }).toUpperCase().split(' ');
    if (words.length > 1) s += text(S.cx + 32, S.cy + 15, esc(words[0]), { size: 10, ls: 0.8, cls: 'pv-shape' }) + text(S.cx + 32, S.cy + 26, esc(words[1]), { size: 10, ls: 0.8 });
    else s += text(S.cx + 32, S.cy + 18, esc(words[0]), { size: words[0].length > 5 ? 10.5 : 12.5, ls: words[0].length > 5 ? 0.6 : 1, cls: 'pv-shape' });
  }
  return `<g class="pv pv-spin">${s}</g>`;
}

/* ---------- right, above spin: the flight ---------- */
// A compact upright arc: carry inside it, total over where the bounces stop, the peak height small on top. Detailed
// adds the landing angle. A faint flight is the last shot's, kept while the next ball is up; note is one small line
// beside it (the carry against flat and calm).
export const FLIGHT = { x0: 698, base: 288, w: 92, h: 56, roll: 38 };
export function flightFigure(d, { detailed = false, faint = false, note = '', goals = null } = {}) {
  const G = goals || {};
  const F = FLIGHT, x1 = F.x0 + F.w, cy = F.base - F.h / 0.75;
  const rollPx = d.total && d.carry ? clamp((d.total - d.carry) / Math.max(1, d.carry) * F.w * 1.6, 4, F.roll) : 6;
  const h1 = rollPx * 0.6, h2 = rollPx * 0.4;
  let s = `<g filter="url(#spDs)"><path d="M692,${F.base} H830" stroke="rgba(255,255,255,.7)" stroke-width="1.6" stroke-linecap="round"/>`;
  s += `<path d="M${F.x0},${F.base} C${n(F.x0 + 18.4)},${n(cy)} ${n(x1 - 23.9)},${n(cy)} ${x1},${F.base} q${n(h1 / 2)},${n(-h1 * 0.4)} ${n(h1)},0 q${n(h2 / 2)},${n(-h2 * 0.4)} ${n(h2)},0" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  s += ballDot(F.x0, F.base, 3.5) + `<circle cx="${x1}" cy="${F.base}" r="3.5" fill="${COLORS.pin}"/></g>`;
  const mid = F.x0 + F.w / 2 - 2;
  if (!d.partial && d.carry != null) {
    s += text(mid, F.base - 9, Math.round(d.carry), { size: 33, anchor: 'middle', ls: -0.5, cls: 'pv-carry' });
    if (d.total != null) s += text(Math.min(826, x1 + Math.max(22, rollPx * 0.8)), F.base - 15, Math.round(d.total), { size: 18, weight: 600, anchor: 'middle', cls: 'pv-total' });
  } else s += text(mid, F.base - 9, '—', { size: 33, anchor: 'middle', cls: 'pv-carry' });
  if (d.apexFt != null && !d.partial) s += text(mid, F.base - 62, `${Math.round(d.apexFt)} ft`, { size: 10, weight: 600, op: 0.9, anchor: 'middle', cls: 'pv-apex' });
  if (detailed && d.landAngle != null && !d.partial) s += text(686, F.base - 11, `lands at ${Math.round(d.landAngle)}°`, { size: 10, weight: 500, op: 0.9, anchor: 'end', cls: 'pv-land' });
  if (note) { // the first part bold ("Fairway", "20.8 yd long"), the rest under it, a line for every 34 characters or so
    const [head, ...rest] = String(note).split(' · '), lines = [];
    for (const p of rest) { if (lines.length && (lines[lines.length - 1] + ' · ' + p).length <= 34) lines[lines.length - 1] += ' · ' + p; else lines.push(p); }
    s += text(686, F.base - 2, esc(head), { size: 13.5, weight: 700, anchor: 'end', cls: 'pv-note' });
    lines.slice(0, 3).forEach((l, i) => { s += text(686, F.base + 11 + i * 11.5, esc(l), { size: 10, weight: 500, op: 0.92, anchor: 'end', cls: 'pv-note2' }); });
  }
  if (G.carry) s += goalGauge(F.x0, F.base + 7, F.w, G.carry, { label: 'carry' });
  if (G.peak) s += goalGauge(mid - 31, F.base - 57, 62, G.peak);
  return `<g class="pv pv-flight"${faint ? ' opacity=".45"' : ''}>${s}</g>`;
}

/* ---------- right, upper, on the course before the swing: the ask ---------- */
// A dotted arc to a flag in the flight's place: the distance to the chosen target inside it, the height change beside
// the flag, the target's name under the line and what it plays (lie, air, wind and height) under the flag.
export function askFigure({ yards = 0, dyFt = 0, name = '', plays = null, sub = '' } = {}) {
  const F = FLIGHT, x1 = F.x0 + F.w, cy = F.base - F.h / 0.75;
  let s = `<g filter="url(#spDs)"><path d="M692,${F.base} H830" stroke="rgba(255,255,255,.7)" stroke-width="1.6" stroke-linecap="round"/>`;
  s += `<path d="M${F.x0},${F.base} C${n(F.x0 + 18.4)},${n(cy)} ${n(x1 - 23.9)},${n(cy)} ${x1},${F.base}" stroke="#fff" stroke-width="2.2" fill="none" stroke-dasharray="1 6" stroke-linecap="round"/>`;
  s += ballDot(F.x0, F.base, 3.5);
  s += `<path d="M${x1},${F.base} V${F.base - 30}" stroke="#fff" stroke-width="1.6"/><path d="M${x1},${F.base - 30} l14,5 l-14,5 z" fill="${COLORS.pin}"/></g>`;
  const mid = F.x0 + F.w / 2 - 2;
  s += text(mid, F.base - 9, Math.round(yards), { size: 33, anchor: 'middle', ls: -0.5, cls: 'pv-ask' });
  if (Math.abs(dyFt) >= 3) s += text(x1 + 18, F.base - 20, `${dyFt > 0 ? '↑' : '↓'}${Math.round(Math.abs(dyFt))}${unit('ft', 9)}`, { size: 14, weight: 600, cls: 'pv-askdy' });
  if (name) s += text(F.x0 - 6, F.base + 14, esc(name).toUpperCase(), { size: 9.5, weight: 600, op: 0.9, ls: 1.1, cls: 'pv-askname' });
  if (plays != null && Math.abs(plays - yards) >= 2) s += text(830, F.base + 14, `plays ${Math.round(plays)}`, { size: 10.5, weight: 600, anchor: 'end', cls: 'pv-plays' });
  else if (sub) s += text(830, F.base + 14, esc(sub), { size: 10, weight: 600, anchor: 'end', cls: 'pv-asksub' });
  return `<g class="pv pv-ask">${s}</g>`;
}

/* ---------- beside the course's hole map: the yardages ---------- */
// Numbers only, in screen px (compose's `screen` part): a column left of the map at x, each with a thin line to its
// feature on the map. items: [{ x, y (the feature's point), value, color }]; nearest the top first, spaced 15 px.
export function mapYardsFigure(items, { x, top = 0, bottom = 1e9, size = 13 } = {}) {
  const rows = items.filter(o => o.y >= top - 2 && o.y <= bottom + 2).sort((a, b) => a.y - b.y);
  let y = -1e9, s = '';
  for (const o of rows) {
    const ty = Math.max(o.y, y + size + 3); y = ty;
    s += `<path d="M${n(x + 3)},${n(ty - size * 0.35)} L${n(o.x)},${n(o.y)}" stroke="${o.color}" stroke-opacity=".85" stroke-width="1" fill="none"/><circle cx="${n(o.x)}" cy="${n(o.y)}" r="1.8" fill="${o.color}"/>`;
    s += text(x, ty, Math.round(o.value), { size, weight: 700, fill: o.color, anchor: 'end', cls: 'pv-yd' });
  }
  return `<g class="pv pv-mapyards" filter="url(#spHalo)">${s}</g>`;
}

/* ---------- top right: the top view ---------- */
// Distance arcs, this club's shots as dots, the latest (or the selected one) filled, and its path; shanks as a red
// cross. line is the short line under it ("Flat · calm ›"), which opens the conditions fly-out.
// the same box as every mode's map (.vg-map in shared.css: 12 px in from the right, 50 down, 104 x 144 at 844 x 390)
export const TOPVIEW = { x0: 728, y0: 50, w: 104, h: 144, ox: 780, oy: 164 };
export function topViewFigure(shots, { selected = -1, line = '', lefty = false } = {}) {
  const T = TOPVIEW, far = Math.max(140, ...shots.map(s => s.total || 0)) * 1.08, ky = (T.oy - T.y0 - 12) / far, kx = Math.min(ky * 1.6, 1.6);
  const P = (along, lat) => [T.ox + clamp(lat * kx, -T.w / 2 + 4, T.w / 2 - 4), T.oy - along * ky];
  let s = `<rect x="${T.x0}" y="${T.y0}" width="${T.w}" height="${T.h}" fill="transparent" class="pv-tap"/><g filter="url(#spHalo)">`;
  const step = far > 260 ? 100 : 50;
  for (let yd = step; yd < far; yd += step) {
    const [, y] = P(yd, 0);
    if (y < T.y0 + 10) break;
    s += `<path d="M${T.x0 + 10},${n(y + 5)} Q${T.ox},${n(y - 7)} ${T.x0 + T.w - 10},${n(y + 5)}" stroke="rgba(255,255,255,.55)" fill="none" stroke-width="1.1"/>`;
    if (yd % 100 === 0 && y > T.y0 + 22) s += text(T.ox, y - 9, yd, { size: 9.5, weight: 600, op: 0.85, anchor: 'middle' });
  }
  s += `<path d="M${T.ox},${T.oy} V${T.y0 + 10}" stroke="rgba(255,255,255,.5)" stroke-dasharray="3 5"/>`;
  const sel = selected >= 0 && selected < shots.length ? selected : shots.length - 1;
  shots.forEach((sh, i) => {
    const [x, y] = P(sh.total || 0, sh.side || 0);
    if (sh.shank) s += `<path d="M${n(x - 3.5)},${n(y - 3.5)} l7,7 m0,-7 l-7,7" stroke="${COLORS.shank}" stroke-width="1.8" stroke-linecap="round"/>`;
    else if (i !== sel) s += `<circle cx="${n(x)}" cy="${n(y)}" r="3" fill="none" stroke="#fff" stroke-width="1.4"/>`;
  });
  if (shots.length) {
    const sh = shots[sel], [x, y] = P(sh.total || 0, sh.side || 0), [lx, ly] = P(sh.carry || 0, sh.landSide ?? sh.side ?? 0);
    s += `<path d="M${T.ox},${T.oy} Q${n(T.ox + (lx - T.ox) * 0.2 + (sh.start || 0) * 0.6)},${n((T.oy + ly) / 2)} ${n(lx)},${n(ly)} L${n(x)},${n(y)}" stroke="${COLORS.pin}" stroke-width="2.2" fill="none" class="pv-toppath"/>`;
    s += sh.shank ? '' : `<circle cx="${n(x)}" cy="${n(y)}" r="4" fill="#fff" stroke="#fff" stroke-width="1.4" class="pv-topsel"/>`;
  }
  s += '</g>';
  if (line) s += `<g class="pv-condline">${text(T.ox, T.y0 + T.h + 13, esc(line).toUpperCase(), { size: 9, weight: 500, op: 0.85, anchor: 'middle', ls: 1.2 })}<rect x="${T.x0 - 8}" y="${T.y0 + T.h + 2}" width="${T.w + 16}" height="17" fill="transparent"/></g>`;
  void lefty;
  return `<g class="pv pv-top">${s}</g>`;
}

/* ---------- left of the top view (detailed): past shots ---------- */
// This club's shots, newest first: shot number, total, miss. About five show; the list scrolls by `from`. The shown
// row has an outline; a shank row is red with a cross.
export const PAST = { x0: 628, x1: 718, y0: 70, row: 22, rows: 5 };
export function pastShotsFigure(rows, { selected = -1, from = 0, clubLabel = '' } = {}) {
  const P = PAST;
  let s = text(P.x1 - 2, P.y0 - 8, `${esc(clubLabel)} · TOTAL · SIDE`, { size: 8.5, weight: 500, op: 0.8, anchor: 'end', ls: 1 });
  rows.slice(from, from + P.rows).forEach((r, i) => {
    const y = P.y0 + i * P.row, sel = r.idx === selected, red = r.shank;
    if (sel) s += `<rect x="${P.x0}" y="${y}" width="${P.x1 - P.x0}" height="19" rx="9.5" fill="rgba(0,0,0,.25)" stroke="#fff" stroke-width="1.2"/>`;
    s += `<g class="pv-row" data-idx="${r.idx}"><rect x="${P.x0}" y="${y}" width="${P.x1 - P.x0}" height="${P.row}" fill="transparent"/>`;
    s += text(P.x0 + 9, y + 14, r.n, { size: 9.5, weight: 500, op: 0.75 });
    s += text(P.x0 + 48, y + 14, Math.round(r.total), { size: 13, anchor: 'end', fill: red ? COLORS.shankText : '#fff' });
    s += text(P.x1 - 6, y + 14, sideText(r.side), { size: 11, weight: 600, anchor: 'end', fill: red ? COLORS.shankText : '#fff' });
    if (red) s += `<path d="M${P.x0 + 21},${y + 6} l7,7 m0,-7 l-7,7" stroke="${COLORS.shank}" stroke-width="1.6" stroke-linecap="round"/>`;
    s += '</g>';
  });
  if (rows.length > P.rows) s += `<g class="pv-more"><rect x="${P.x0}" y="${P.y0 + P.rows * P.row}" width="${P.x1 - P.x0}" height="16" fill="transparent"/><path d="M${(P.x0 + P.x1) / 2 - 4},${P.y0 + P.rows * P.row + 4} l4,4 l4,-4" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" fill="none" stroke-linecap="round"${rows.length > from + P.rows ? '' : ' transform="rotate(180 ' + (P.x0 + P.x1) / 2 + ' ' + (P.y0 + P.rows * P.row + 6) + ')"'}/></g>`;
  return `<g class="pv pv-past">${s}</g>`;
}

/* ---------- the two corners at address: the lie and the wind ---------- */
// Bottom left: the club behind the ball on a strip of the surface, tilted to the slope (drawn 3x); the surface's name
// and slope, and what they do to carry. Flat and calm are shown too ("just like other conditions").
const SURF = { fairway: ['Fairway', '#5f9a48'], rough: ['Rough', '#3f6f33'], sand: ['Sand', '#d9c48d'], desert: ['Native', '#a2875e'], firstcut: ['First cut', '#538a40'], tee: ['Tee', '#5f9a48'], waste: ['Waste', '#c9b48a'], bayice: ['Bay ice', '#a9c6d6'], links: ['Links turf', '#8aa055'], beach: ['Beach', '#d8c79b'],
  fringe: ['Fringe', '#6aa844'], green: ['Green', '#7cc65b'], ice: ['Ice', '#cfe6f2'], powder: ['Powder', '#eef2f6'], pot: ['Pot bunker', '#cdb784'], tussock: ['Dune grass', '#9a9a52'], water: ['Water', '#3f7f95'] };
export function lieFigure({ surface = 'fairway', name = '', up = 0, side = 0, effect = '', extra = '' } = {}, { kind = 'iron' } = {}) {
  const [nm, col] = SURF[surface] || [name || surface, '#5f9a48'], gy = IMPACT.groundY, bx = IMPACT.ballX - 14;
  const tilt = clamp(-up * 3, -30, 30);
  const slope = [up ? `${up > 0 ? 'up' : 'down'} ${Math.abs(up)}%` : '', side ? `ball ${side > 0 ? 'above' : 'below'} feet ${Math.abs(side)}%` : ''].filter(Boolean).join(', ') || 'level';
  const top = IMAGES[kind + 'Side'];
  let s = `<g filter="url(#spDs)" transform="rotate(${n(tilt)} ${bx} ${gy})">`;
  s += `<path d="M14,${gy} h120 v5 h-120 z" fill="${col}" fill-opacity=".9"/><path d="M14,${gy} h120" stroke="rgba(255,255,255,.75)" stroke-width="1.4"/>`;
  s += image(kind + 'Side', bx - 8 - top.ax, gy - top.ay) + ballDot(bx, gy - 7 - (kind === 'driver' ? 3 : 0), 6) + '</g>';
  s += text(146, gy - 22, esc(name || nm), { size: 15, cls: 'pv-surface' });
  s += text(146, gy - 8, esc(slope), { size: 11, weight: 500, op: 0.9, cls: 'pv-slope' });
  if (effect) s += text(146, gy + 7, esc(effect), { size: 11, weight: 600, cls: 'pv-lieeffect' });
  if (extra) s += text(146, gy + 20, esc(extra), { size: 10, weight: 500, op: 0.85, cls: 'pv-air' });
  return `<g class="pv pv-lie">${s}</g>`;
}
// Bottom right: an arrow across the aim line the way the wind blows (from: 0 into you, 90 from the right), the speed,
// and what it does. Calm: no arrow, the ball in a dotted ring.
export function windWords(mph, from) {
  if (!mph) return 'Calm';
  const f = ((from % 360) + 360) % 360, into = Math.cos(f * DEG), cross = Math.sin(f * DEG);
  const along = Math.abs(into) < 0.38 ? 'Across' : into > 0 ? 'Into' : 'Helping';
  const fromSide = Math.abs(cross) < 0.38 ? '' : cross > 0 ? 'from the right' : 'from the left';
  return [along, fromSide].filter(Boolean).join(', ');
}
export function windFigure({ mph = 0, from = 0, effect = '' } = {}) {
  const S = SPIN, cx = S.cx, cy = S.cy - 18;
  let s = `<g filter="url(#spDs)"><path d="M${cx},${cy + 32} V${cy - 40}" stroke="rgba(255,255,255,.6)" stroke-width="1.3" stroke-dasharray="3 4"/>`;
  if (!mph) s += `<circle cx="${cx}" cy="${cy}" r="16" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.4" stroke-dasharray="2.5 3.5"/>` + image('ball', cx - 9, cy - 9, { scale: 18 / 42 });
  else {
    // the way it blows on screen (target up): from 0 blows down the screen at you
    const a = (from + 180) * DEG, vx = Math.sin(a), vy = -Math.cos(a), L = clamp(18 + mph * 1.1, 22, 38);
    s += image('ball', cx - 9, cy - 9, { scale: 18 / 42 });
    s += arrow(cx - vx * L, cy - vy * L, cx + vx * L, cy + vy * L, '#fff', 4);
  }
  s += '</g>';
  s += text(cx - 46, cy + 12, `${Math.round(mph)}${unit('mph', 10)}`, { size: 25, anchor: 'end', cls: 'pv-windmph' });
  s += text(cx - 46, cy + 26, 'wind', { size: 9.5, weight: 500, op: 0.8, anchor: 'end' });
  const [w1, w2] = windWords(mph, from).split(', ');
  s += text(cx + 32, cy - 4, esc(w1).toUpperCase(), { size: 12.5, ls: 1, cls: 'pv-windwords' });
  if (w2) s += text(cx + 32, cy + 9, esc(w2), { size: 10.5, weight: 500, op: 0.9 });
  if (effect) s += text(cx + 32, cy + (w2 ? 23 : 11), esc(effect), { size: 11, weight: 600, cls: 'pv-windeffect' });
  return `<g class="pv pv-wind">${s}</g>`;
}

/* ---------- tempo (coaching only) ---------- */
// Backswing against downswing from the R10's swing timing (Meta.timing, device ms): back = takeaway to the top,
// down = the top to impact. null when a time is missing or the swing isn't a believable full motion.
export const TEMPO = { x0: 492, w: 118, y: 362, lo: 2.7, hi: 3.3 };
export function tempoOf(t) {
  if (!t || t.takeaway == null || t.transition == null || t.impact == null) return null;
  const back = (t.transition - t.takeaway) / 1000, down = (t.impact - t.transition) / 1000;
  if (!(back >= 0.25 && back <= 2.5 && down >= 0.08 && down <= 0.9)) return null;
  return { back, down, ratio: back / down };
}
// Right of the ball: the ratio as the number, a bar split where the backswing ends (white back, yellow down), a green
// band where a 3 : 1 swing splits it, the last few swings as dots, this swing's split white inside the band, red outside
export function tempoFigure(t, { goal = { lo: TEMPO.lo, hi: TEMPO.hi }, recent = [] } = {}) {
  if (!t) return '';
  const T = TEMPO, X = r => T.x0 + T.w * r / (r + 1), xs = X(t.ratio), ok = !goal || (t.ratio >= goal.lo && t.ratio <= goal.hi);
  let s = text(T.x0, T.y - 8, `${t.ratio.toFixed(1)} : 1`, { size: 22, weight: 800, fill: goal ? (ok ? GOAL.inside : GOAL.outside) : COLORS.white });
  s += text(T.x0 + T.w, T.y - 8, 'TEMPO', { size: 8.5, weight: 500, op: 0.8, anchor: 'end', ls: 1 });
  s += `<rect x="${n(T.x0)}" y="${n(T.y)}" width="${n(T.w)}" height="7" rx="3.5" fill="rgba(0,0,0,.45)"/>`
    + `<path d="M${n(T.x0 + 3.5)},${n(T.y)} H${n(xs)} V${n(T.y + 7)} H${n(T.x0 + 3.5)} a3.5,3.5 0 0 1 0,-7 z" fill="#fff" fill-opacity=".92"/>`
    + `<path d="M${n(xs)},${n(T.y)} H${n(T.x0 + T.w - 3.5)} a3.5,3.5 0 0 1 0,7 H${n(xs)} z" fill="${COLORS.face}"/>`;
  if (goal) s += `<rect x="${n(X(goal.lo))}" y="${n(T.y - 2.5)}" width="${n(X(goal.hi) - X(goal.lo))}" height="12" rx="2" fill="${GOAL.band}" stroke="${GOAL.edge}" stroke-width=".9" class="pv-goal"/>`;
  for (const r of recent.slice(-4)) if (r != null && isFinite(r)) s += `<circle cx="${n(X(r))}" cy="${n(T.y - 5.5)}" r="1.9" fill="#fff" fill-opacity=".6" stroke="rgba(0,0,0,.5)" stroke-width=".5"/>`;
  s += `<rect x="${n(xs - 1.5)}" y="${n(T.y - 3.5)}" width="3" height="14" rx="1.5" fill="${ok ? GOAL.inside : GOAL.outside}" stroke="rgba(0,0,0,.55)" stroke-width=".6"/>`;
  s += text(T.x0, T.y + 19, `${t.back.toFixed(2)} s back · ${t.down.toFixed(2)} s down`, { size: 9.5, weight: 600, op: 0.9 });
  return `<g class="pv-tempo">${s}</g>`;
}

/* ---------- the club label ---------- */
// Below the ball: a status dot (green: a swing is taken now; amber: setting up, or the R10 link is down) and the
// club's name. Tapping it chooses the club.
// A club's short name for the label under the ball: 'Pitching wedge' -> 'PW', '7 iron' -> '7i', 'Driver' -> 'DR'
// (ids such as '7i' or 'PW' pass through; a trailing ' ✓' is kept)
export function clubShort(name) {
  const m = String(name).match(/^(.*?)(\s*✓)?$/), base = m[1].trim(), tick = m[2] ? ' ✓' : '';
  const L = base.toLowerCase(); let k;
  if (L === 'driver') k = 'DR';
  else if (L === 'putter') k = 'PT';
  else if (L === 'hybrid') k = 'HY';
  else if (/^(\d+)\s*iron$/.test(L)) k = L.match(/^\d+/)[0] + 'i';
  else if (/^(\d+)\s*wood$/.test(L)) k = L.match(/^\d+/)[0] + 'W';
  else if (/^(\d+)\s*hybrid$/.test(L)) k = L.match(/^\d+/)[0] + 'H';
  else if (/^(pitching|gap|sand|lob|approach)\s+wedge$/.test(L)) k = L[0].toUpperCase() + 'W';
  else if (/^(\d\d)°\s*wedge$/.test(L)) k = L.match(/^\d\d/)[0] + '°';
  else k = base;
  return k + tick;
}
export function clubLabel(name, status = 'ready', { cx = 422, y = 376 } = {}) {
  name = clubShort(name);
  const w = String(name).length * 6.6 + 10;
  return `<g class="pv pv-club pv-tap"><rect x="${n(cx - w / 2 - 16)}" y="${y - 14}" width="${n(w + 30)}" height="20" fill="transparent"/>`
    + `<circle cx="${n(cx - w / 2 - 6)}" cy="${y - 3.5}" r="3.6" fill="${status === 'ready' ? COLORS.ready : COLORS.wait}" stroke="rgba(0,0,0,.5)" class="pv-dot pv-${status}"/>`
    + text(cx + 4, y, esc(name), { size: 10.5, weight: 600, op: 0.9, anchor: 'middle', ls: 1.4 }) + '</g>';
}

/* ---------- putting it on a screen ---------- */
// parts: { left: [svg...], right: [...], topRight: [...], bottom: [...] } in the 844 x 390 frame's coordinates.
// Returns the overlay's inner SVG and its viewBox for a w x h screen.
export function compose(parts, w, h, { pad = {}, scrim = true, slot = null } = {}) {
  // pad (screen px): l and r push the corner groups in from the sides, b lifts them, bc lifts the centre one (the club
  // label clears the home indicator); the shade runs edge to edge under it all, so nothing reads as a box
  const k = scaleFor(w, h), W = w / k, H = h / k, dy = H - FRAME.h, dx = W - FRAME.w;
  const l = (pad.l || 0) / k, r = (pad.r || 0) / k, b = (pad.b || 0) / k, bc = (pad.bc ?? pad.b ?? 0) / k, t = (pad.t || 0) / k;
  let s = DEFS + (scrim ? `<rect y="${n(H - 120)}" width="${n(W)}" height="120" fill="url(#spScrim)" class="pv-scrim"/>` : '');
  if (parts.left?.length) s += `<g transform="translate(${n(l)},${n(dy - b)})">${parts.left.join('')}</g>`;
  if (parts.right?.length) s += `<g transform="translate(${n(dx - r)},${n(dy - b)})">${parts.right.join('')}</g>`;
  if (parts.topRight?.length) { // the top view (and what hangs off it) into the map's slot when given (screen px, mapSlot()), else the corner
    const T = TOPVIEW, sc = slot ? slot.width / k / T.w : 1;
    const tf = slot ? `translate(${n(slot.left / k - sc * T.x0)},${n(slot.top / k - sc * T.y0)}) scale(${n(sc)})` : `translate(${n(dx - (pad.tr ?? pad.r ?? 0) / k)},${n(t)})`;
    s += `<g transform="${tf}">${parts.topRight.join('')}</g>`;
  }
  if (parts.topLeft?.length) s += `<g transform="translate(${n(l)},${n(t)})">${parts.topLeft.join('')}</g>`;
  if (parts.bottom?.length) s += `<g transform="translate(${n(dx / 2)},${n(dy - bc)})">${parts.bottom.join('')}</g>`;
  if (parts.center?.length) s += `<g transform="translate(${n(dx / 2)},${n(dy / 2)})">${parts.center.join('')}</g>`;
  if (parts.screen?.length) s += `<g transform="scale(${n(1 / k)})">${parts.screen.join('')}</g>`; // drawn in screen px
  return { svg: s, viewBox: `0 0 ${n(W)} ${n(H)}`, k, W, H };
}
// The safe-area insets in px (a probe element padded with env()), for compose's pad: the pictures go out toward the
// screen's corners, only part way into the side insets (rounded corners), the club label above the home indicator.
// The map's slot on this screen (.vg-map in shared.css, read off a hidden probe), so the range's top view sits exactly
// where every other mode's map does.
let slotProbe = null;
export function mapSlot() {
  if (typeof document === 'undefined') return null;
  if (!slotProbe) { slotProbe = document.createElement('div'); slotProbe.className = 'vg-map'; slotProbe.style.cssText = 'visibility:hidden;pointer-events:none'; document.body.appendChild(slotProbe); }
  const q = slotProbe.getBoundingClientRect(); return q.width ? { left: q.left, top: q.top, width: q.width, height: q.height } : null;
}
let probe = null;
export function safePad() {
  if (typeof document === 'undefined') return {};
  if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(probe); }
  const cs = getComputedStyle(probe), px = v => parseFloat(v) || 0;
  const L = px(cs.paddingLeft), R = px(cs.paddingRight), B = px(cs.paddingBottom), T = px(cs.paddingTop);
  return { l: L * 0.4, r: R * 0.4, tr: Math.max(0, R - 12), b: B * 0.25, bc: B, t: T };
}
