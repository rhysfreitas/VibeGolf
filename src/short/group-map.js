// The short game's corner map (Rhys, 2 December 2026: "a minimap that also displays your grouping relative to the
// pin"). Top down, centred on what you're aiming at (the pin, or the ring in Landing spot), turned so the line from
// your ball runs straight up: long is up, short is down, right is right. Each shot is drawn where it finished (or, in
// Landing spot, where it came down, with a thin line to where it rolled) against its target and line (session.js
// groupPoint). The page passes only exact repeats (the same spot, look and pin or ring), so a new look starts a new group. The green round the target is
// the table as it stands now, turning in the map while the table turns. A 2D canvas, no Three.js.
import * as T from './table.js';
import { groupPoint, groupStats, groupText } from './session.js';

const CELL = 0.25, N = Math.round((2 * T.R) / CELL);
const PAINT = { green: [96, 160, 72], fringe: [70, 128, 56], runoff: [78, 124, 58], apron: [62, 104, 50], rough: [46, 78, 40], sand: [222, 208, 160] };
const FT = 0.3048;
// one colour a club, readable on the green and apart from each other (Rhys, 2 December: "different clubs a different color")
export const CLUB_COLOURS = { '9i': '#ff6f59', PW: '#ffc23c', GW: '#4fd1ff', SW: '#c77dff', LW: '#ffffff' };
const clubColour = c => CLUB_COLOURS[c] || '#9fe870';
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

// the table's surfaces in its own frame, painted once (u across, w down the image)
function tableImage() {
  const c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N), d = img.data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = -T.R + (i + 0.5) * CELL, w = -T.R + (j + 0.5) * CELL, k = (j * N + i) * 4;
    if (u * u + w * w > (T.R - T.FRAME) ** 2) continue;
    const col = PAINT[T.surfaceLocal(u, w)] || PAINT.apron;
    d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

const state0 = holes => holes.map(h => (h.active ? 'A' : '') + h.n).join(',');

export function createGroupMap({ wrap, canvas, caption, onClear = null }) {
  const img = tableImage(), g = canvas.getContext('2d');
  let key = '', W = 0, H = 0, dpr = 1;
  function size() {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height;
    const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  wrap.addEventListener('click', e => {
    if (e.target.closest('[data-gm-clear]')) { if (onClear) onClear(); key = ''; return; }
    wrap.classList.toggle('big'); key = '';
  });

  // view: { ang, from: [x, z], target: [x, z], mode, ring: r | null, shots: [{ p: {along, side}, land?, holed, inRing }] }
  function draw(view) {
    const { ang, from, target, mode, ring, shots, holes = [] } = view;
    const k = [ang.toFixed(2), from.map(v => v.toFixed(2)), target.map(v => v.toFixed(2)), mode, ring, shots.length, shots.length && shots[shots.length - 1].id, state0(holes), wrap.className, canvas.clientWidth, canvas.clientHeight].join('|');
    if (k === key) return;
    key = k;
    size();
    if (!W || !H) return;
    const pts = shots.map(s => s.p), st = groupStats(pts);
    // the scale: the group fills the map, never closer in than about the 6 ft circle (or twice the ring)
    let far = 0; for (const s of shots) { far = Math.max(far, Math.hypot(s.p.along, s.p.side)); if (s.land) far = Math.max(far, Math.hypot(s.land.along, s.land.side)); }
    const minR = mode === 'landing' ? Math.max(3, (ring || 1.5) * 2.2) : 2.6;
    const fitR = Math.min(14, Math.max(minR, far * 1.18));
    const cx = W / 2, cy = H * 0.5, s = Math.min(W, H) / 2 / fitR;
    const toMap = ([x, z]) => { const q = groupPoint(from, target, [x, z]); return [cx + q.side * s, cy - q.along * s]; };
    const at = q => [cx + q.side * s, cy - q.along * s];

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#17241d'; g.fillRect(0, 0, W, H);
    // the table as it stands, turned into the map's frame (an affine map of the image's pixels)
    const P = (i, j) => toMap(T.toWorld(-T.R + i * CELL, -T.R + j * CELL, ang));
    const o = P(0, 0), a = P(1, 0), b = P(0, 1);
    g.save();
    g.setTransform(dpr * (a[0] - o[0]), dpr * (a[1] - o[1]), dpr * (b[0] - o[0]), dpr * (b[1] - o[1]), dpr * o[0], dpr * o[1]);
    g.imageSmoothingEnabled = true; g.drawImage(img, 0, 0);
    g.restore();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const c0 = toMap([0, 0]);
    g.strokeStyle = 'rgba(210,214,210,0.55)'; g.lineWidth = 1.2; g.beginPath(); g.arc(c0[0], c0[1], T.R * s, 0, Math.PI * 2); g.stroke();
    // the line from your ball: straight up through the target
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(cx, H); g.lineTo(cx, cy); g.stroke(); g.setLineDash([]);
    // the other holes, numbered, so the pin buttons match what you see
    g.font = '600 9px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const h of holes) {
      if (h.active) continue;
      const [x, y] = toMap([h.x, h.z]);
      if (x < -6 || y < -6 || x > W + 6 || y > H + 6) continue;
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1; g.fillStyle = 'rgba(10,14,12,0.7)';
      g.beginPath(); g.arc(x, y, 5.5, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#e8ebe6'; g.fillText(String(h.n), x, y + 0.5);
    }
    // the target
    if (mode === 'landing' && ring) {
      g.fillStyle = 'rgba(143,220,255,0.16)'; g.strokeStyle = '#8fdcff'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(cx, cy, ring * s, 0, Math.PI * 2); g.fill(); g.stroke();
    } else {
      g.strokeStyle = 'rgba(255,255,255,0.32)'; g.lineWidth = 1; g.setLineDash([2, 3]);
      for (const ft of [3, 6]) { g.beginPath(); g.arc(cx, cy, ft * FT * s, 0, Math.PI * 2); g.stroke(); }
      g.setLineDash([]);
      g.fillStyle = '#0b0f0c'; g.strokeStyle = '#ffffff'; g.lineWidth = 1.6;
      g.beginPath(); g.arc(cx, cy, 3, 0, Math.PI * 2); g.fill(); g.stroke();
      const act = holes.find(h => h.active);
      if (act) { g.font = '700 9px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(String(act.n), cx + 6, cy - 6); }
    }
    // the shots in their club's colour: older ones fade, the latest larger with a white ring; one off the map sits on
    // its edge
    const clampIn = ([x, y]) => [Math.max(4, Math.min(W - 4, x)), Math.max(4, Math.min(H - 4, y))];
    shots.forEach((sh, i) => {
      const latest = i === shots.length - 1, age = shots.length - 1 - i, alpha = latest ? 1 : Math.max(0.45, 0.9 - age * 0.05);
      const col = clubColour(sh.club), p = clampIn(at(sh.p));
      if (sh.land) {                                    // landing spot: where it came down, a line to where it rolled
        const l = clampIn(at(sh.land));
        g.strokeStyle = rgba(col, alpha * 0.6); g.lineWidth = 1;
        g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(p[0], p[1]); g.stroke();
        g.fillStyle = rgba(col, alpha * 0.6);
        g.beginPath(); g.arc(p[0], p[1], 1.6, 0, Math.PI * 2); g.fill();
      }
      const q = sh.land ? clampIn(at(sh.land)) : p;
      g.fillStyle = rgba(col, alpha);
      g.strokeStyle = latest ? '#ffffff' : 'rgba(0,0,0,0.6)'; g.lineWidth = latest ? 1.6 : 1;
      g.beginPath(); g.arc(q[0], q[1], latest ? 3.8 : 2.7, 0, Math.PI * 2); g.fill(); g.stroke();
    });
    // each club's centre, once it has three shots: a cross in its colour
    const spot = sh => (mode === 'landing' ? sh.land || sh.p : sh.p);
    const clubs = [...new Set(shots.map(sh => sh.club))];
    for (const c of clubs) {
      const cs = groupStats(shots.filter(sh => sh.club === c).map(spot));
      if (cs.n < 3) continue;
      const [x, y] = at(cs), cross = () => { g.beginPath(); g.moveTo(x - 4.5, y - 4.5); g.lineTo(x + 4.5, y + 4.5); g.moveTo(x + 4.5, y - 4.5); g.lineTo(x - 4.5, y + 4.5); g.stroke(); };
      g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 3.6; cross();
      g.strokeStyle = clubColour(c); g.lineWidth = 1.8; cross();
    }
    const cst = groupStats(shots.map(spot));
    // the key: each club in the group, its colour and how many
    const keyEl = caption.querySelector('[data-gm-key]');
    keyEl.hidden = !clubs.length;
    keyEl.innerHTML = clubs.map(c => `<span><i style="background:${clubColour(c)}"></i>${c} ${shots.filter(sh => sh.club === c).length}</span>`).join('');
    const inRing = shots.filter(sh => sh.inRing).length;
    caption.querySelector('[data-gm-text]').textContent = groupText(mode === 'landing' ? cst : st, { mode, inRing });
    caption.querySelector('[data-gm-clear]').hidden = !shots.length;
  }
  return { draw, invalidate() { key = ''; } };
}
