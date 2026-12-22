// The lie rules: how the ground under the ball changes the strike. Shared by the course and the range
// (pure: no DOM, no Three.js). Moved out of src/course/main.js on 1 December 2026 with the course's numbers
// unchanged (tests/lie.test.mjs checks them against a frozen copy of the old code).

// the surface: speed, spin and launch as the lie lets the ball come off (a fairway lie is the reference)
export function lieAdjust(shot, lie) {
  const s = { ...shot };
  if (lie === 'firstcut') { s.Speed *= 0.98; s.TotalSpin *= 0.88; s.VLA += 0.3; }
  else if (lie === 'bayice') { s.Speed *= 0.98; s.TotalSpin *= 0.9; }   // snow-crusted bay ice (Rimeholm Glacier)
  else if (lie === 'rough') { s.Speed *= 0.94; s.TotalSpin *= 0.7; s.VLA += 0.8; }
  else if (lie === 'sand') { s.Speed *= 0.86; s.TotalSpin *= 0.65; s.VLA += 2; }
  else if (lie === 'waste') { s.Speed *= 0.94; s.TotalSpin *= 0.78; s.VLA += 0.6; }
  else if (lie === 'desert') { s.Speed *= 0.9; s.TotalSpin *= 0.62; s.VLA += 1; }
  else if (lie === 'powder') { s.Speed *= 0.78; s.TotalSpin *= 0.55; s.VLA += 3; }   // soft snow: the ball sits down in it
  // links lies (Wrecker's Reach, Rhys's picks 14 November 2026): a pot's sod face and a tussock cap how hard the
  // ball can come out, whatever the club: about 85 yd at most from a pot (greenside it plays as a bunker), about
  // 50 from a clump of dune grass (a hack out; always found). The beach is firm wet sand: a tight lie.
  else if (lie === 'pot') { s.Speed = Math.min(s.Speed * 0.86, 70); s.TotalSpin *= 0.65; s.VLA = Math.max(s.VLA + 2, 30); }
  else if (lie === 'tussock') { s.Speed = Math.min(s.Speed * 0.86, 50); s.TotalSpin *= 0.65; s.VLA = Math.max(s.VLA + 2, 34); }
  else if (lie === 'beach') { s.Speed *= 0.97; s.TotalSpin *= 0.85; s.VLA += 0.3; }
  return s;
}

const deg = v => Math.atan(v) * 180 / Math.PI;   // in this order, so the course's numbers stay bit for bit
// the slope under the ball, as the golfer stands, in degrees: along the aim (+ = uphill) and across it (+ = rising
// to the right, which puts the ball above a right-hander's feet). g is the ground's gradient { x: dh/dx, z: dh/dz },
// yaw the aim in radians clockwise from straight down -z.
export function slopeFromGradient(g, yaw) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw);
  return { up: deg(g.x * sy - g.z * cy), side: deg(g.x * cy + g.z * sy) };
}
// the same from grades in percent (the range's tilting tee: + up = uphill, + side = ball above the feet)
export function slopeFromPercent(upPct, sidePct) {
  return { up: deg((upPct || 0) / 100), side: deg((sidePct || 0) / 100) };
}

// the slope's effect: uphill launches higher and spins a little more, the ball above the feet pulls left and below
// pushes right. Changes s in place and returns it.
export function applySlope(s, L) {
  if (Math.abs(L.up) > 0.6) { s.VLA = Math.max(1.5, s.VLA + 0.8 * L.up); s.TotalSpin *= 1 + 0.015 * L.up; }
  if (Math.abs(L.side) > 0.6) { s.HLA -= 0.35 * L.side; s.SpinAxis -= 0.7 * L.side; }
  return s;
}

export function gauss(R = Math.random) { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

// the shot as the lie lets it come off: surface, slope, and in native ground ('desert') sometimes a bad lie.
// luck = false for previews and reference shots. rand and gaussFn let tests pin the luck.
export function lieShot(raw, lie, L = { up: 0, side: 0 }, { luck = false, rand = Math.random, gaussFn = gauss } = {}) {
  const s = applySlope(lieAdjust(raw, lie), L);
  let badLie = false;
  if (luck && lie === 'desert' && rand() < 0.4) { s.Speed *= 0.82 + 0.1 * rand(); s.HLA += gaussFn() * 2.5; s.TotalSpin *= 0.7; badLie = true; }
  return { shot: s, badLie };
}
