// The zombies game's map (Rhys's design, 10 December 2026). In the corner, top right as in every
// VibeGolf mode: the park roughly to scale, zombies as dots, a tick of boards by each wall; display only
// until tapped. A tap zooms it toward the building in one continuous move (about a third of a second) into
// a non-proportional view: the building enlarged in the middle, the four fields squeezed into strips round
// it, every dot keeping its side and order. Tap a field strip to go and defend that window, an item to go
// and buy it; tap anywhere else to close. It shrinks back to its corner while you walk and stays live.
//
//   const M = createMapUI({ map, corner, onGo, onNote });   M.draw(view) about 12 times a second
//   view = { run, you: { x, z, heading } (world), dest, targetIds: Set, items: [...], floor: 'ground' | 'loft', atField }
// Stage 2: the zoomed building shows one floor at a time (Ground or Loft, a switch in its corner; it opens on
// the floor you're on). Items show an icon, a name and a price, dimmed when you can't afford them; tap one to
// walk there and buy it. On the loft's plan the Midway and Ferris wheel strips go to the loft's two openings.

import { YD, fieldFrame, toField, halfWidth, windowOf, facing, roomOf } from './park-map.js';

const ease = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
const lerp = (a, b, k) => a + (b - a) * k;

export function createMapUI({ map, corner, onGo = () => {}, onNote = () => {} }) {
  const frames = map.fields.map(f => fieldFrame(map, f));
  const byWin = Object.fromEntries(frames.map(fr => [fr.f.window, fr]));
  const B = map.building;
  // the park's extent for the corner map (metres)
  const ext = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (const fr of frames) for (const [d, l] of [[0, -fr.f.w0 / 2], [0, fr.f.w0 / 2], [fr.f.length, -fr.f.w1 / 2], [fr.f.length, fr.f.w1 / 2]]) {
    const x = fr.o[0] + (fr.dir[0] * d + fr.side[0] * l) * YD, z = fr.o[1] + (fr.dir[1] * d + fr.side[1] * l) * YD;
    ext.x0 = Math.min(ext.x0, x); ext.x1 = Math.max(ext.x1, x); ext.z0 = Math.min(ext.z0, z); ext.z1 = Math.max(ext.z1, z);
  }
  // the corner canvas
  const cv = document.createElement('canvas'); cv.setAttribute('aria-label', 'Map of the park. Tap to open it and move or buy.');
  corner.appendChild(cv);
  // the zoom overlay: one canvas over the whole screen
  const ov = document.createElement('div'); ov.className = 'zg-mapov'; ov.hidden = true;
  const ocv = document.createElement('canvas'); ov.appendChild(ocv); document.body.appendChild(ov);
  let open = false, u = 0, anim = null, last = null, hits = [], tapAt = 0, plan = 'ground';

  // 0 = quiet, 1 = zombies pulling boards at this window, 2 = climbing in
  function attackOf(run, wid) {
    if (!run || !run.windows[wid]) return 0;
    const W = run.windows[wid]; if (W.climb >= 0) return 2;
    return run.zombies.some(z => z.state === 'window' && z.target === wid) ? 1 : 0;
  }

  /* ---------- layouts ---------- */
  // proportional: a rect r = { x, y, w, h } in CSS px
  function propFn(r) {
    const s = Math.min((r.w - 8) / (ext.x1 - ext.x0), (r.h - 8) / (ext.z1 - ext.z0));
    const cx = r.x + r.w / 2 - (ext.x0 + ext.x1) / 2 * s, cy = r.y + r.h / 2 - (ext.z0 + ext.z1) / 2 * s;
    return { s, p: (x, z) => [cx + x * s, cy + z * s] };
  }
  // the zoomed view: building box in the middle, strips on its four sides
  function zoomLayout(r) {
    const pad = 10, gap = 8;
    const bw = r.w * 0.44, bh = r.h * 0.5, bx = r.x + (r.w - bw) / 2, by = r.y + (r.h - bh) / 2;
    const box = { x: bx, y: by, w: bw, h: bh };
    const strips = {
      N: { x: bx, y: r.y + pad, w: bw, h: by - gap - (r.y + pad), out: [0, -1] },
      S: { x: bx, y: by + bh + gap, w: bw, h: r.y + r.h - pad - (by + bh + gap), out: [0, 1] },
      E: { x: bx + bw + gap, y: by, w: r.x + r.w - pad - (bx + bw + gap), h: bh, out: [1, 0] },
      W: { x: r.x + pad, y: by, w: bx - gap - (r.x + pad), h: bh, out: [-1, 0] },
    };
    return { box, strips };
  }
  // which field a world point belongs to (by direction from the building)
  function sectorOf(x, z) {
    let best = null, bd = -Infinity; const a = Math.hypot(x, z) || 1;
    for (const fr of frames) { const c = (x * fr.dir[0] + z * fr.dir[1]) / a; if (c > bd) { bd = c; best = fr; } }
    return best;
  }
  // a world point inside the building, to the zoomed box
  function inBox(L, x, z) { return [L.box.x + (x - B.x0) / (B.x1 - B.x0) * L.box.w, L.box.y + (z - B.z0) / (B.z1 - B.z0) * L.box.h]; }
  function zoomPos(L, x, z) {
    if (x >= B.x0 && x <= B.x1 && z >= B.z0 && z <= B.z1) return inBox(L, x, z);
    const fr = sectorOf(x, z), wid = fr.f.window, S = L.strips[wid];
    const { d, l } = toField(fr, x, z);
    if (d < 6) { // round the walls: hug the box's edge
      const w = windowOf(map, wid), e = inBox(L, Math.min(B.x1, Math.max(B.x0, x)), Math.min(B.z1, Math.max(B.z0, z)));
      return [e[0] + S.out[0] * (4 + Math.max(0, d) * 0.8), e[1] + S.out[1] * (4 + Math.max(0, d) * 0.8)];
    }
    const k = Math.min(1, Math.max(0, (d - 6) / (fr.f.length - 6))), lat = Math.max(-1, Math.min(1, l / halfWidth(fr.f, Math.max(0, d))));
    const along = S.out[0] ? S.w : S.h, across = S.out[0] ? S.h : S.w;
    const a = 4 + k * (along - 8), c = across / 2 + lat * (across / 2 - 4);
    // the strip's lateral axis follows the field's `side` (to the right looking out)
    const sx = fr.side[0], sz = fr.side[1];
    if (S.out[1]) { const x0 = S.x + (sx > 0 ? c : across - c); return [x0, S.out[1] < 0 ? S.y + S.h - a : S.y + a]; }
    const y0 = S.y + (sz > 0 ? c : across - c); return [S.out[0] > 0 ? S.x + a : S.x + S.w - a, y0];
  }

  /* ---------- drawing ---------- */
  function sizeCanvas(c, w, h) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); return g;
  }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

  // k: 0 = the corner's proportional map, 1 = the zoomed view; A/Bz: the two rects
  function paint(g, view, k, A, Bz) {
    const P = propFn(A), L = zoomLayout(Bz), run = view.run, now = performance.now() / 1000;
    const pos = (x, z) => { const a = P.p(x, z); if (k <= 0) return a; const b = zoomPos(L, x, z); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; };
    const panel = { x: lerp(A.x, Bz.x, k), y: lerp(A.y, Bz.y, k), w: lerp(A.w, Bz.w, k), h: lerp(A.h, Bz.h, k) };
    if (k > 0) { g.fillStyle = `rgba(10,12,18,${0.6 + 0.32 * k})`; rr(g, panel.x, panel.y, panel.w, panel.h, 10); g.fill(); g.strokeStyle = 'rgba(230,228,240,0.18)'; g.lineWidth = 1; g.stroke(); }
    // fields
    for (const fr of frames) {
      const live = run && run.liveFields().some(f => f.id === fr.f.id), w = fr.w, S = L.strips[fr.f.window];
      const corners = [[0, -fr.f.w0 / 2], [fr.f.length, -fr.f.w1 / 2], [fr.f.length, fr.f.w1 / 2], [0, fr.f.w0 / 2]].map(([d, l]) => {
        const a = P.p(fr.o[0] + (fr.dir[0] * d + fr.side[0] * l) * YD, fr.o[1] + (fr.dir[1] * d + fr.side[1] * l) * YD);
        return a;
      });
      const sc = [[S.x, S.y], [S.x + S.w, S.y], [S.x + S.w, S.y + S.h], [S.x, S.y + S.h]];
      // match the trapezoid's corners to the strip's: near edge to the box side, far edge outward
      const near = S.out[1] < 0 ? [3, 2] : S.out[1] > 0 ? [0, 1] : S.out[0] > 0 ? [0, 3] : [1, 2];
      const far = S.out[1] < 0 ? [0, 1] : S.out[1] > 0 ? [3, 2] : S.out[0] > 0 ? [1, 2] : [0, 3];
      // trapezoid order: near-left, far-left, far-right, near-right (left = −side); pick strip corners by side
      const sideSign = S.out[1] ? fr.side[0] : fr.side[1];
      const nL = sideSign > 0 ? sc[near[0]] : sc[near[1]], nR = sideSign > 0 ? sc[near[1]] : sc[near[0]];
      const fL = sideSign > 0 ? sc[far[0]] : sc[far[1]], fR = sideSign > 0 ? sc[far[1]] : sc[far[0]];
      const tgt = [nL, fL, fR, nR];
      g.beginPath(); corners.forEach((c, i) => { const x = lerp(c[0], tgt[i][0], k), y = lerp(c[1], tgt[i][1], k); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath();
      g.fillStyle = live ? `rgba(120,140,110,${0.2 + 0.12 * k})` : `rgba(90,90,100,${0.1 + 0.05 * k})`; g.fill();
      // Rhys, 10 December 2026: the field you're at stands out, and a field whose window is under attack flashes red
      // (no text warning). Faster and brighter once they're climbing in.
      const atk = attackOf(run, fr.f.window);
      if (atk) { const f = 0.5 + 0.5 * Math.sin(now * (atk > 1 ? 16 : 9)); g.fillStyle = `rgba(255,40,30,${(atk > 1 ? 0.35 : 0.22) + (atk > 1 ? 0.45 : 0.33) * f})`; g.fill(); }
      if (view.atField === fr.f.id) { g.strokeStyle = 'rgba(255,214,110,0.95)'; g.lineWidth = 1.6 + k; g.stroke(); g.fillStyle = 'rgba(255,214,110,0.13)'; g.fill(); }
      else if (atk) { g.strokeStyle = `rgba(255,70,50,${0.6 + 0.4 * Math.sin(now * 9)})`; g.lineWidth = 1.2 + k; g.stroke(); }
      // a faint line every 50 yd across the field, so a dot's distance can be read at a glance
      if (live) for (let d = 50; d < fr.f.length; d += 50) {
        const hw = halfWidth(fr.f, d) * 0.92, a = pos(fr.o[0] + (fr.dir[0] * d - fr.side[0] * hw) * YD, fr.o[1] + (fr.dir[1] * d - fr.side[1] * hw) * YD), b = pos(fr.o[0] + (fr.dir[0] * d + fr.side[0] * hw) * YD, fr.o[1] + (fr.dir[1] * d + fr.side[1] * hw) * YD);
        g.strokeStyle = `rgba(236,232,220,${d % 100 ? 0.1 : 0.2})`; g.lineWidth = 1; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      }
      if (k > 0.6) {
        g.globalAlpha = (k - 0.6) / 0.4;
        g.fillStyle = live ? 'rgba(236,232,220,0.85)' : 'rgba(200,200,210,0.4)'; g.font = '600 11px "Saira Semi Condensed", sans-serif'; g.textAlign = 'center';
        const cx = S.x + S.w / 2, cy = S.y + S.h / 2 + 4;
        const loftWin = plan === 'loft' ? map.windows.find(w => w.upper && w.field === fr.f.id) : null;
        const goId = plan === 'loft' ? (loftWin ? loftWin.id : null) : fr.f.window, goWin = goId ? windowOf(map, goId) : null;
        const reach = !!(run && goWin && run.open.has(goWin.room));
        const lbl = plan === 'loft' ? (loftWin ? `${fr.f.name} · from the loft` : `${fr.f.name} · no loft opening`) : `${fr.f.name}${live ? '' : (run && run.open.has(windowOf(map, fr.f.window).room) ? ' · next round' : ' · closed')}`;
        if (S.out[0]) { g.save(); g.translate(cx, cy); g.rotate(-Math.PI / 2 * S.out[0]); g.fillText(lbl, 0, 0); g.restore(); } else g.fillText(lbl, cx, S.out[1] < 0 ? S.y + 12 : S.y + S.h - 5);
        g.globalAlpha = 1;
        if (reach) hits.push({ kind: 'window', id: goId, r: S, label: fr.f.name });
        else hits.push({ kind: 'closed', id: fr.f.window, r: S, label: fr.f.name, why: plan === 'loft' ? (loftWin ? 'buy the stairs to reach the loft' : 'the loft has no opening on this side') : 'its room is shut' });
      }
    }
    // the building
    const b0 = pos(B.x0, B.z0), b1 = pos(B.x1, B.z1);
    g.fillStyle = 'rgba(40,36,34,0.95)'; g.fillRect(b0[0], b0[1], b1[0] - b0[0], b1[1] - b0[1]);
    if (k > 0.3) {
      g.globalAlpha = Math.min(1, (k - 0.3) / 0.5);
      g.textAlign = 'center';
      if (plan === 'ground') {
        for (const rm of map.rooms) {
          if (rm.floor !== 'ground') continue;
          const a = pos(rm.rect[0], rm.rect[1]), c = pos(rm.rect[2], rm.rect[3]), isOpen = run && run.open.has(rm.id);
          g.fillStyle = isOpen ? 'rgba(92,80,64,0.95)' : 'rgba(46,44,44,0.95)'; g.fillRect(a[0] + 1, a[1] + 1, c[0] - a[0] - 2, c[1] - a[1] - 2);
          g.fillStyle = isOpen ? 'rgba(240,236,226,0.55)' : 'rgba(200,200,210,0.45)'; g.font = '600 10px "Saira Semi Condensed", sans-serif';
          g.fillText(rm.name + (isOpen ? '' : ' · shut'), (a[0] + c[0]) / 2, rm.id === 'arcade' ? c[1] - 5 : a[1] + 12);
        }
      } else {
        const a = pos(B.x0, B.z0), c = pos(B.x1, B.z1), isOpen = run && run.open.has('loft');
        g.fillStyle = isOpen ? 'rgba(84,72,60,0.97)' : 'rgba(46,44,44,0.97)'; g.fillRect(a[0] + 1, a[1] + 1, c[0] - a[0] - 2, c[1] - a[1] - 2);
        g.fillStyle = isOpen ? 'rgba(240,236,226,0.55)' : 'rgba(200,200,210,0.45)'; g.font = '600 10px "Saira Semi Condensed", sans-serif';
        g.fillText(isOpen ? 'The loft' : 'The loft · buy the stairs', (a[0] + c[0]) / 2, (a[1] + c[1]) / 2 + 4);
        for (const w of map.windows.filter(o => o.upper)) { const p = pos(w.at[0], w.at[1]); g.strokeStyle = isOpen ? '#9ad8ff' : 'rgba(150,150,160,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(p[0] - 14, p[1]); g.lineTo(p[0] + 14, p[1]); g.stroke(); }
      }
      // the Ground / Loft switch in the box's corner
      if (k > 0.6) {
        const loftOpen = run && run.open.has('loft');
        const tabs = [['ground', 'Ground'], ['loft', 'Loft']];
        tabs.forEach(([id, name], i) => { // in the panel's top-left corner, clear of the strips
          const w = 58, h = 28, x = panel.x + 10, y = panel.y + 10 + i * (h + 6), on = plan === id;
          g.fillStyle = on ? 'rgba(255,210,87,0.92)' : 'rgba(30,30,38,0.9)'; rr(g, x, y, w, h, 5); g.fill();
          g.fillStyle = on ? '#1a1410' : (id === 'loft' && !loftOpen ? 'rgba(200,200,210,0.5)' : '#f0ece2'); g.font = '700 12px "Saira Semi Condensed", sans-serif'; g.fillText(name + (id === 'loft' && !loftOpen ? ' 🔒' : ''), x + w / 2, y + 18);
          if (k >= 1) hits.push({ kind: 'plan', id, r: { x: x - 2, y: y - 4, w: w + 4, h: h + 8 } });
        });
      }
      // items to buy on this floor: an icon, its name, its price; dimmed when you can't afford it
      for (const it of view.items || []) {
        if ((it.floor || 'ground') !== plan) continue;
        const p = pos(it.at[0], it.at[1]), dim = !it.afford;
        g.globalAlpha = Math.min(1, (k - 0.3) / 0.5) * (it.reach ? 1 : 0.55);
        g.fillStyle = dim ? 'rgba(70,70,80,0.95)' : it.color; g.beginPath(); g.arc(p[0], p[1], 10, 0, 7); g.fill();
        g.strokeStyle = dim ? 'rgba(200,200,210,0.5)' : 'rgba(255,255,255,0.9)'; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = dim ? 'rgba(220,220,230,0.8)' : '#14100c'; g.font = '700 11px "Saira Semi Condensed", sans-serif'; g.fillText(it.reach ? it.icon : '🔒', p[0], p[1] + 4);
        g.fillStyle = dim ? 'rgba(210,210,220,0.75)' : '#fff'; g.font = '600 9px "Saira Semi Condensed", sans-serif';
        g.fillText(it.name, p[0], p[1] - 13); g.fillText(it.price, p[0], p[1] + 21);
        if (k >= 1) hits.push({ kind: 'item', id: it.id, r: { x: p[0] - 17, y: p[1] - 22, w: 34, h: 46 }, reach: it.reach });
      }
      g.globalAlpha = 1;
    }
    // windows: a tick of boards by each wall
    for (const w of map.windows) {
      if (w.upper || (plan === 'loft' && k > 0.5)) continue;
      const W = run && run.windows[w.id], [fx, fz] = facing(w.heading), side = [-fz, fx];
      const live = run && run.winLive(w.id);
      const c = pos(w.at[0], w.at[1]), len = (W ? W.boards / Math.max(1, W.max) : 1) * (k > 0.5 ? 26 : 6);
      const ox = fx * (k > 0.5 ? 6 : 2.5), oz = fz * (k > 0.5 ? 6 : 2.5);
      g.strokeStyle = !live ? 'rgba(150,150,160,0.5)' : W && W.climb >= 0 ? '#ff3a3a' : W && W.boards <= 2 ? '#ffb040' : '#d8c8a8';
      g.lineWidth = k > 0.5 ? 3 : 1.6; g.beginPath(); g.moveTo(c[0] + ox - side[0] * len / 2, c[1] + oz - side[1] * len / 2); g.lineTo(c[0] + ox + side[0] * len / 2, c[1] + oz + side[1] * len / 2); g.stroke();
    }
    // zombies
    if (run) {
      const r = 1.3 + k * 1.6;
      for (const z of run.zombies) {
        if (z.state === 'dead') continue;
        const p = pos(z.x, z.z), tg = view.targetIds && view.targetIds.has(z.id);
        // the specials stand out: the General a big red star-dot, a Brute bigger, a Bloater green, a Sprinter pink
        const sp = { general: ['#ff3a2a', 2.2], brute: ['#c86a3a', 1.6], bloater: ['#9adc5a', 1.3], sprinter: ['#ff8ac8', 1.1] }[z.kind];
        g.fillStyle = z.frozen > 0 ? '#9ae8ff' : tg ? '#ffd257' : z.state === 'window' ? '#ff4a3a' : sp ? sp[0] : '#e8b0a0';
        g.beginPath(); g.arc(p[0], p[1], r * (sp ? sp[1] : 1), 0, 7); g.fill();
        if (z.kind === 'general') { g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); }
      }
    }
    // yardages: the nearest zombie in each field, in yards from that field's window, beside its dot
    if (run) {
      const near = {};
      for (const z of run.zombies) {
        if (z.state === 'dead' || z.state === 'window') continue;
        const fr = sectorOf(z.x, z.z), w = windowOf(map, fr.f.window), yd = Math.hypot(z.x - w.at[0], z.z - w.at[1]) / YD;
        if (yd < 8) continue;
        if (!near[fr.f.window] || yd < near[fr.f.window].yd) near[fr.f.window] = { yd, z };
      }
      const fs = Math.round(13 + k * 3); // bigger (Rhys, 10 December 2026: too small to read)
      g.font = `700 ${fs}px "Saira Semi Condensed", "Arial Narrow", sans-serif`; g.textBaseline = 'middle';
      for (const [wid, n] of Object.entries(near)) {
        const p = pos(n.z.x, n.z.z), fr = byWin[wid], S = L.strips[wid];
        // put the number on the side of the dot away from the field's middle line, or past it for a strip
        const out = k > 0.5 ? S.out : [fr.dir[0], fr.dir[1]], side = k > 0.5 ? [Math.abs(out[1]), Math.abs(out[0])] : [-fr.dir[1], fr.dir[0]];
        const t = `${Math.round(n.yd)}`, tw = g.measureText(t).width, ox = p[0] + side[0] * (5 + k * 4) + (side[0] < 0 ? -tw : 0), oy = p[1] + side[1] * (6 + k * 4);
        g.textAlign = 'left'; g.lineWidth = 3; g.strokeStyle = 'rgba(8,8,12,0.95)'; g.strokeText(t, ox, oy);
        g.fillStyle = n.yd < 60 ? '#ff8a6a' : '#f4ecd8'; g.fillText(t, ox, oy);
      }
      g.textBaseline = 'alphabetic'; g.textAlign = 'center';
    }
    // you, and where you're going
    if (view.you) {
      const p = pos(view.you.x, view.you.z), h = view.you.heading * Math.PI / 180, s = 3 + k * 3;
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(p[0] + Math.sin(h) * s * 1.8, p[1] - Math.cos(h) * s * 1.8); g.lineTo(p[0] + Math.cos(h) * s, p[1] + Math.sin(h) * s); g.lineTo(p[0] - Math.cos(h) * s, p[1] - Math.sin(h) * s); g.closePath(); g.fill();
      if (view.dest) { const d = pos(view.dest.x, view.dest.z); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.setLineDash([3, 3]); g.lineWidth = 1; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(d[0], d[1]); g.stroke(); g.setLineDash([]); }
    }
  }

  const cornerRect = () => { const r = corner.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  function zoomRect() {
    const W = innerWidth, H = innerHeight, w = Math.min(W - 24, Math.max(320, H * 1.45)), h = Math.min(H - 20, Math.max(260, w * 0.62));
    return { x: (W - w) / 2, y: (H - h) / 2, w, h };
  }
  function draw(view) {
    last = view;
    if (!open && u === 0) {
      plan = view.floor || 'ground';
      const r = corner.getBoundingClientRect(), g = sizeCanvas(cv, r.width, r.height);
      cv.style.visibility = '';
      paint(g, view, 0, { x: 0, y: 0, w: r.width, h: r.height }, { x: 0, y: 0, w: r.width, h: r.height });
      return;
    }
    hits = [];
    const g = sizeCanvas(ocv, innerWidth, innerHeight);
    paint(g, view, ease(u), cornerRect(), zoomRect());
  }
  function animateTo(target, ms = 330) {
    cancelAnimationFrame(anim);
    const from = u, t0 = performance.now();
    ov.hidden = false; cv.style.visibility = 'hidden';
    const stepF = () => {
      const k = Math.min(1, (performance.now() - t0) / ms); u = from + (target - from) * k;
      if (last) draw(last);
      if (k < 1) anim = requestAnimationFrame(stepF);
      else if (target === 0) { ov.hidden = true; cv.style.visibility = ''; if (last) draw(last); }
    };
    anim = requestAnimationFrame(stepF);
  }
  function show() { if (open) return; open = true; plan = (last && last.floor) || 'ground'; ov.classList.add('open'); animateTo(1); }
  function hide() { if (!open) return; open = false; ov.classList.remove('open'); animateTo(0); }
  corner.addEventListener('click', () => { if (!open) show(); });
  ov.addEventListener('click', e => {
    if (!open || u < 0.95) return;
    const inR = o => e.clientX >= o.r.x && e.clientX <= o.r.x + o.r.w && e.clientY >= o.r.y && e.clientY <= o.r.y + o.r.h;
    const tab = hits.find(o => o.kind === 'plan' && inR(o));
    if (tab) { plan = tab.id; if (last) draw(last); return; }
    const item = hits.find(o => o.kind === 'item' && inR(o));
    if (item) { hide(); onGo(item); return; }
    const h = hits.find(o => o.kind === 'window' && inR(o));
    const closed = hits.find(o => o.kind === 'closed' && inR(o));
    if (h) { hide(); onGo(h); } else if (closed) onNote(`${closed.label}: ${closed.why || 'its room is shut'}`); else hide();
  });
  return { draw, show, hide, get open() { return open; }, hits: () => hits, zoomLayout, zoomPos, el: cv, overlay: ov };
}
