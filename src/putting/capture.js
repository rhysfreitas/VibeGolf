// Hole capture: does a rolling ball that crosses the cup drop, lip out or run over? Pure, no DOM.
//
// A ball drops when its path crosses the cup and its speed there is under a limit that shrinks as the path moves
// off centre: about 1.6 m/s dead centre (Holmes, "The dynamics of repeated impacts of a sphere", Am. J. Phys.
// 1991, and Penner's putting papers), falling to nothing at the lip, as
//     vMax(b) = 1.6 · sqrt(1 − (b / R)²)
// where b is how far the path passes from the cup's centre and R the cup's radius (4.25 in across). The ball's
// centre has to pass over the hole for it to fall, so a path more than R off misses it.
//
// Faster balls don't drop: dead centre they hop the back edge and run on (a little slower); off centre they catch
// the lip, lose some speed and turn away from the hole, more the further off centre and the harder they were hit.

export const CUP_R = 0.054;           // m, the cup's radius (4.25 in diameter)
export const V_CENTRE = 1.6;          // m/s, the fastest a dead-centre putt drops

export const captureSpeed = b => {
  const f = Math.abs(b) / CUP_R;
  return f >= 1 ? 0 : V_CENTRE * Math.sqrt(1 - f * f);
};

// signed distance (m) from the cup's centre to the ball's path: + = the cup is right of the path
// (pos, cup: [x, z]; dir: the horizontal velocity [vx, vz])
export function pathOffset(pos, dir, cup) {
  const L = Math.hypot(dir[0], dir[1]) || 1, dx = cup[0] - pos[0], dz = cup[1] - pos[1];
  // right of travel (vx, vz) is (-vz, vx) in x-right, -z-forward coordinates
  return (dx * -dir[1] + dz * dir[0]) / L;
}

// What happens to a ball whose centre has just come over the cup, rolling with horizontal velocity vel.
// Returns { drop: true } or { drop: false, vel: [vx, vz] } (the velocity it leaves the cup with).
export function crossCup(pos, vel, cup) {
  const v = Math.hypot(vel[0], vel[1]);
  if (v < 1e-6) return { drop: true };
  const b = pathOffset(pos, vel, cup), lim = captureSpeed(b);
  if (v < lim) return { drop: true };
  const f = Math.min(1, Math.abs(b) / CUP_R), over = 1 - lim / v;  // how far off centre, how much too fast
  // the lip turns it away from the hole: up to about 25° for a slow ball on the lip, little for a firm one through
  const turn = -Math.sign(b || 1) * f * f * (0.45 - 0.3 * over);
  const keep = 0.92 - 0.12 * f;                                     // a hop over loses a little, a lip-out more
  const c = Math.cos(turn), s = Math.sin(turn);
  // rotate (vx, vz) by turn, + = to the right of travel
  const vx = vel[0] * c - vel[1] * s, vz = vel[0] * s + vel[1] * c;
  return { drop: false, vel: [vx * keep, vz * keep], lip: f > 0.4 };
}
