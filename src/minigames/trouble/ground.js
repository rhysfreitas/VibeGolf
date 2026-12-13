// Trouble Shooters: the shared ground maths for its scenes (pure). Tee-relative metres: x right, y up, d downrange
// (z = -d). A scene's ground is one height function with a few levelled shelves ("pads") blended into it.

export const YD = 0.9144;
export const sm = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
export const gauss = (x, d, cx, cd, rx, rd, a) => a * Math.exp(-(((x - cx) / rx) ** 2 + ((d - cd) / rd) ** 2));

// where (x, d) sits in a spot's own frame: a across, b away, e = 1 on its edge, (u, v) = (a / rx, b / rd)
export function local(g, x, d) {
  const dx = x - g.x, dd = d - g.d, c = Math.cos(g.rot || 0), s = Math.sin(g.rot || 0);
  const a = dx * c + dd * s, b = -dx * s + dd * c;
  return { a, b, u: a / g.rx, v: b / g.rd, e: Math.hypot(a / g.rx, b / g.rd) };
}
// the world point of a spot's (u, v)
export function worldOf(g, u, v) {
  const c = Math.cos(g.rot || 0), s = Math.sin(g.rot || 0), a = u * g.rx, b = v * g.rd;
  return { x: g.x + a * c - b * s, d: g.d + a * s + b * c };
}

// The tee's shelf, then one long slope down in front of it: everything below the line from the camera through the
// shelf's front edge is hidden, so the ground falls away at about that line and every target lies in view.
export function shelf(halfW, front, fall = 0.24, drop = 1.5) {
  const dist = (x, d) => Math.hypot(Math.max(0, Math.abs(x) - halfW), Math.max(0, d - front));
  return (x, d, y) => { const dd = dist(x, d); if (dd <= 0) return 0; const w = sm(95, 40, dd); return (-drop - fall * dd) * w + y * (1 - w); };
}

// base(x, d) with pads blended in: each pad { x, d, rx, rd, rot, y, tilt } is a plane through y at its middle,
// rising `tilt` per metre away from the tee, full inside its outline and faded out by 1.7 times it
export function padded(base, pads) {
  return (x, d) => {
    let y = base(x, d);
    for (const g of pads) {
      if (Math.abs(x - g.x) > g.rx * 2.2 || Math.abs(d - g.d) > g.rx * 2.2) continue;
      const L = local(g, x, d); if (L.e >= 1.7) continue;
      const R = Math.hypot(g.x, g.d), along = (x * g.x + d * g.d) / R - R, w = 1 - sm(1.0, 1.7, L.e);
      y = y * (1 - w) + (g.y + g.tilt * along) * w;
    }
    return y;
  };
}
