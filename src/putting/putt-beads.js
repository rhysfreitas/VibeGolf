// The putting grid's layout and its beads, pure (no DOM, no Three.js), as Rhys tuned them in
// claude/putting-grid-sample.html (27 November 2026):
// - squares always 1 yd, lined up with the putt, a grid line through the ball and the hole, anchored at the ball;
// - colour by height relative to the ball: blue below, pale level, coral above, over about ±0.3 m;
// - beads on the lines, Tiger Woods style: one per 4 squares of line, each running along its whole line downhill
//   along that line at min(1.4 m/s, 25 · |slope| · stimp / 10), still under 0.4%, living 2.5–5.5 s, fading in over
//   0.4 s and out over 0.6 s, then respawning at a random spot on its line;
// - no numbers anywhere.
// Heights come from the same surface the ball rolls on (groundAt), sampled along each line, never from grid corners.
//
//   const f = gridFrame(ball, hole)                    // u along the putt from the ball, v to the right (m)
//   const lines = gridLines(f, { inside, ... })        // the grid's lines, clipped to the green
//   const beads = createBeads(lines, f, { heightAt, stimp, rng })
//   beads.step(dt); for (const b of beads.list) beads.position(b), beads.alpha(b)

export const YD = 0.9144;
export const BEAD_SPACING = 4;           // squares of line per bead
export const BEAD_CAP = 1.4;             // m/s
export const BEAD_STILL = 0.004;         // slope under which a bead stands still
export const COLOUR_RANGE = 0.3;         // m above or below the ball for full blue or coral
export const BLUE = [133, 183, 235], PALE = [234, 243, 222], CORAL = [240, 153, 123];

export function gridFrame(ball, hole) {
  const dx = hole[0] - ball[0], dz = hole[1] - ball[1], dist = Math.hypot(dx, dz) || 1;
  const F = [dx / dist, dz / dist], R = [-F[1], F[0]];        // right of travel in x-right, −z-forward coordinates
  return {
    B: ball.slice(0, 2), F, R, dist,
    world: (u, v) => [ball[0] + u * F[0] + v * R[0], ball[1] + u * F[1] + v * R[1]],
  };
}

// The grid's lines: 'u' lines run along the putt (constant v = c), 'v' lines across it (constant u = c). Each keeps
// the stretch [a, b] that lies on the green (first to last inside point at quarter-square steps), if over a square.
export function gridLines(frame, { inside, behind = 3, beyond = 7, half = 11 } = {}) {
  const U0 = -behind, U1 = frame.dist + beyond, V0 = -half, V1 = half, st = YD / 4, lines = [];
  const kv = Math.ceil(half / YD), ku0 = Math.floor(U0 / YD), ku1 = Math.ceil(U1 / YD);
  const ext = (t, c, lo, hi) => {
    let a = null, b = null;
    for (let s = lo; s <= hi + 1e-9; s += st) {
      const [u, v] = t === 'u' ? [s, c] : [c, s], w = frame.world(u, v);
      if (inside(w[0], w[1])) { if (a === null) a = s; b = s; }
    }
    if (a !== null && b - a > YD) lines.push({ t, c, a, b });
  };
  for (let k = -kv; k <= kv; k++) ext('u', k * YD, U0, U1);
  for (let i = ku0; i <= ku1; i++) ext('v', i * YD, V0, V1);
  return lines;
}

export const linePoint = (L, s) => (L.t === 'u' ? [s, L.c] : [L.c, s]);

// colour for a height difference from the ball (m): [r, g, b] 0–255
export function heightColour(dh, range = COLOUR_RANGE) {
  const t = Math.max(-1, Math.min(1, dh / range)), to = t < 0 ? BLUE : CORAL, k = Math.abs(t);
  return PALE.map((c, i) => Math.round(c + (to[i] - c) * k));
}

// how fast a bead runs for a slope along its line (rise per metre) at a green speed
export const beadSpeed = (slope, stimp) => (Math.abs(slope) < BEAD_STILL ? 0 : Math.min(BEAD_CAP, 25 * Math.abs(slope) * stimp / 10));

export function createBeads(lines, frame, { heightAt, stimp = 8.6, spacing = BEAD_SPACING, rng = Math.random } = {}) {
  let S = stimp;
  const h = (u, v) => { const w = frame.world(u, v); return heightAt(w[0], w[1]) ?? 0; };
  const slopeAlong = (L, s) => { const e = 0.05, p1 = linePoint(L, s + e), p0 = linePoint(L, s - e); return (h(p1[0], p1[1]) - h(p0[0], p0[1])) / (2 * e); };
  const respawn = b => { const L = b.L; b.s = L.a + rng() * (L.b - L.a); b.age = 0; b.life = 2.5 + rng() * 3; b.born = (b.born || 0) + 1; return b; };
  const list = [];
  for (const L of lines) {
    const n = Math.max(1, Math.round((L.b - L.a) / (YD * spacing)));
    for (let i = 0; i < n; i++) { const b = respawn({ L, born: 0 }); b.age = rng() * b.life; list.push(b); }
  }
  return {
    list,
    slopeAlong,
    setStimp(s) { S = s; },
    // move every bead downhill along its line; returns nothing
    step(dt) {
      for (const b of list) {
        const sl = slopeAlong(b.L, b.s), sp = beadSpeed(sl, S);
        b.s -= Math.sign(sl) * sp * dt; b.age += dt;
        if (b.age > b.life || b.s < b.L.a || b.s > b.L.b) respawn(b);
      }
    },
    position(b) { const [u, v] = linePoint(b.L, b.s), w = frame.world(u, v); return [w[0], heightAt(w[0], w[1]) ?? 0, w[1]]; },
    alpha: b => 0.9 * Math.max(0, Math.min(1, b.age / 0.4, (b.life - b.age) / 0.6)),
  };
}
