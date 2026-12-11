// Walking paths inside the arcade (Rhys, 10 December 2026: the walks went through walls and furniture and
// wandered up stairs for no reason). Pure. Each floor is a grid of 0.4 m cells; the outer walls, the partition
// (open only at door A once it's bought), the stairs, the stair holes in the loft and every piece of furniture
// (`map.blocks` plus the items' footprints) are blocked, grown by a walker's half-width. A path is A* on the
// floor, then pulled straight between corners it can see across; floors join only by a stair that's open, and
// a stair is taken only when the walk needs another floor or the ground floor's rooms aren't joined.
//
//   const plan = makePlanner(map);
//   plan({ x, z, floor }, { x, z, floor }, doorsOpen) → [{ x, z, floor }, ...] or null
//   (floor 'ground' | 'loft'; points are the turns, first = start, last = end)

const CELL = 0.4, HALF = 0.42; // grid size and a walker's half-width (m)

// what each kind of item takes up on the floor (half-sizes across and deep, in the item's own frame)
const FOOT = { machine: [0.6, 0.5], perk: [1.25, 0.65], box: [0.75, 0.75], upgrade: [0.85, 0.85], controls: [1.0, 0.5] };

export function makePlanner(map) {
  const B = map.building, nx = Math.round((B.x1 - B.x0) / CELL), nz = Math.round((B.z1 - B.z0) / CELL);
  const cx = i => B.x0 + (i + 0.5) * CELL, cz = j => B.z0 + (j + 0.5) * CELL;
  const ix = x => Math.max(0, Math.min(nx - 1, Math.floor((x - B.x0) / CELL))), jz = z => Math.max(0, Math.min(nz - 1, Math.floor((z - B.z0) / CELL)));
  // rects [x0, z0, x1, z1] on each floor
  const rects = { ground: [], loft: [] };
  for (const b of map.blocks || []) rects[b.floor].push(b.rect);
  for (const it of map.items) {
    const f = FOOT[it.kind]; if (!f) continue;
    const a = it.face * Math.PI / 180, ca = Math.abs(Math.cos(a)), sa = Math.abs(Math.sin(a)), hx = f[0] * ca + f[1] * sa, hz = f[0] * sa + f[1] * ca;
    rects[it.room === 'loft' ? 'loft' : 'ground'].push([it.at[0] - hx, it.at[1] - hz, it.at[0] + hx, it.at[1] + hz]);
  }
  const doorA = (map.doors || []).find(d => !d.stairs);
  const part = map.partition; // { z, door: [x0, x1] } on the ground floor
  function grid(floor, open) {
    const g = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = cx(i), z = cz(j);
      let bad = x < B.x0 + 0.3 + HALF || x > B.x1 - 0.3 - HALF || z < B.z0 + 0.3 + HALF || z > B.z1 - 0.3 - HALF;
      if (!bad && floor === 'ground' && part && Math.abs(z - part.z) < 0.13 + HALF) bad = !(open.has(doorA && doorA.id) && x > part.door[0] + HALF && x < part.door[1] - HALF);
      if (!bad) for (const r of rects[floor]) if (x > r[0] - HALF && x < r[2] + HALF && z > r[1] - HALF && z < r[3] + HALF) { bad = true; break; }
      g[j * nx + i] = bad ? 1 : 0;
    }
    return g;
  }
  const cache = new Map();
  const gridFor = (floor, open) => { const k = floor + '|' + [...open].sort().join(''); if (!cache.has(k)) cache.set(k, grid(floor, open)); return cache.get(k); };
  // the nearest free cell to a point (a start or end inside furniture's margin)
  function free(g, x, z) {
    const i0 = ix(x), j0 = jz(z);
    if (!g[j0 * nx + i0]) return [i0, j0];
    for (let r = 1; r < 12; r++) {
      let best = null, bd = Infinity;
      for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) {
        if (i < 0 || j < 0 || i >= nx || j >= nz || g[j * nx + i]) continue;
        const d = Math.hypot(cx(i) - x, cz(j) - z); if (d < bd) { bd = d; best = [i, j]; }
      }
      if (best) return best;
    }
    return [i0, j0];
  }
  // can a walker go straight from a to b on this grid?
  function clear(g, ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.08));
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; if (g[jz(z) * nx + ix(x)]) return false; }
    return true;
  }
  // A* on the floor's grid (8-way, no corner cutting), then string-pulled
  function astar(g, a, b) {
    const [si, sj] = free(g, a.x, a.z), [ei, ej] = free(g, b.x, b.z), N = nx * nz, start = sj * nx + si, goal = ej * nx + ei;
    const gs = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    const open = [start]; gs[start] = 0;
    const h = k => Math.hypot((k % nx) - ei, Math.floor(k / nx) - ej);
    while (open.length) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (gs[open[k]] + h(open[k]) < gs[open[bi]] + h(open[bi])) bi = k;
      const cur = open.splice(bi, 1)[0]; if (cur === goal) break; if (done[cur]) continue; done[cur] = 1;
      const ci = cur % nx, cj = Math.floor(cur / nx);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
        const k = j * nx + i; if (g[k] || done[k]) continue;
        if (di && dj && (g[cj * nx + i] || g[j * nx + ci])) continue;
        const c = gs[cur] + (di && dj ? 1.4142 : 1); if (c < gs[k]) { gs[k] = c; from[k] = cur; open.push(k); }
      }
    }
    if (gs[goal] === Infinity) return null;
    const cells = []; for (let k = goal; k !== -1; k = from[k]) cells.unshift(k);
    const pts = [{ x: a.x, z: a.z }, ...cells.map(k => ({ x: cx(k % nx), z: cz(Math.floor(k / nx)) })), { x: b.x, z: b.z }];
    // string pulling: keep only the corners that block the view on
    const out = [pts[0]]; let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1; while (j > i + 1 && !clear(g, pts[i].x, pts[i].z, pts[j].x, pts[j].z)) j--;
      out.push(pts[j]); i = j;
    }
    return { pts: out, len: out.reduce((s, p, k) => s + (k ? Math.hypot(p.x - out[k - 1].x, p.z - out[k - 1].z) : 0), 0) };
  }
  // the stairs: foot on the ground floor, top and the step off it in the loft (map.stairs)
  function plan(a, b, open = new Set()) {
    const tag = (r, floor) => r.pts.map(p => ({ ...p, floor }));
    if (a.floor === b.floor) {
      const r = astar(gridFor(a.floor, open), a, b);
      if (r) return tag(r, a.floor);
      if (a.floor === 'loft') return null;
    }
    // via a stair: the shortest open one (only when the floors differ, or the ground floor's rooms aren't joined)
    let best = null;
    for (const s of map.stairs || []) {
      if (!open.has(s.door)) continue;
      const foot = { x: s.foot[0], z: s.foot[1] }, top = { x: s.top[0], z: s.top[1] }, off = { x: s.off[0], z: s.off[1] };
      const legs = [];
      if (a.floor === 'ground') legs.push(astar(gridFor('ground', open), a, foot)); else legs.push(astar(gridFor('loft', open), a, off));
      if (b.floor === 'ground') legs.push(astar(gridFor('ground', open), foot, b)); else legs.push(astar(gridFor('loft', open), off, b));
      if (legs.some(l => !l)) continue;
      const up = a.floor === 'ground', len = legs[0].len + legs[1].len + 12;
      const mid = up ? [{ ...foot, floor: 'ground', stair: true }, { ...top, floor: 'loft', stair: true }, { ...off, floor: 'loft', stair: true }] : [{ ...off, floor: 'loft', stair: true }, { ...top, floor: 'loft', stair: true }, { ...foot, floor: 'ground', stair: true }];
      const pts = [...tag(legs[0], a.floor).slice(0, -1), ...mid, ...tag(legs[1], b.floor).slice(1)];
      if (!best || len < best.len) best = { pts, len };
    }
    // ground to ground with the rooms apart: up one stair, across the loft, down the other
    if (!best && a.floor === 'ground' && b.floor === 'ground') {
      const S = (map.stairs || []).filter(s2 => open.has(s2.door));
      for (const s1 of S) for (const s2 of S) {
        if (s1 === s2) continue;
        const pt = (v, f) => ({ x: v[0], z: v[1], floor: f, stair: true });
        const l1 = astar(gridFor('ground', open), a, pt(s1.foot)), l2 = astar(gridFor('loft', open), pt(s1.off), pt(s2.off)), l3 = astar(gridFor('ground', open), pt(s2.foot), b);
        if (!l1 || !l2 || !l3) continue;
        const pts = [...tag(l1, 'ground').slice(0, -1), pt(s1.foot, 'ground'), pt(s1.top, 'loft'), ...tag(l2, 'loft'), pt(s2.top, 'loft'), pt(s2.foot, 'ground'), ...tag(l3, 'ground').slice(1)];
        const len = l1.len + l2.len + l3.len + 24; if (!best || len < best.len) best = { pts, len };
      }
    }
    return best ? best.pts : null;
  }
  plan.blocked = (floor, open, x, z) => !!gridFor(floor, open)[jz(z) * nx + ix(x)];
  plan.clear = (floor, open, a, b) => clear(gridFor(floor, open), a.x, a.z, b.x, b.z);
  return plan;
}
