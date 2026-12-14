// Cannon Duel concept, the hill-forts scene (Classic): the data the grey-box scene and the odds both read.
// Metres; the ball at the origin on your battery, x right, y up, -z downrange. Sizes are the Amateur's.
(function (g) {
  const YD = 0.9144;
  const VALLEY = -24;
  // monotone piecewise profile: [r, y]
  const prof = (P, r) => { if (r <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (r <= P[i][0]) { const t = (r - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), s = t * t * (3 - 2 * t); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * s; } return P[P.length - 1][1]; };
  const THEIRS = [[0, 12], [9, 11.5], [17, 6], [26, 4.5], [36, -2.5], [50, -4], [62, -13], [92, VALLEY]];   // their hill: terraces for the keep, the towers, the outworks
  const OURS = [[0, 0], [22, 0], [30, -2], [45, -9], [85, VALLEY]];
  const HC = { x: 0, z: -151, sx: 1.3 };          // their hill's centre; it is 1.3x wider than deep
  const n2 = (x, z) => Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.4) + 0.5 * Math.sin(x * 0.047 - z * 0.039 + 2.1);
  const riverZ = x => -68 + 9 * Math.sin(x / 85) - 0.00035 * x * x;
  function ground(x, z) {
    const a = prof(THEIRS, Math.hypot((x - HC.x) / HC.sx, z - HC.z));
    const b = prof(OURS, Math.hypot(x / 2.2, z - 6));
    // far ground: the valley runs left to right; the land rises again behind their hill and behind ours
    const far = Math.max(0, -250 - z), back = far * 0.15 / (1 + far / 900) + Math.min(1, far / 300) * (n2(x * 0.6, z * 0.6) * 16 + n2(x * 0.23 + 40, z * 0.23) * 30 * Math.min(1, far / 500));
    const behind = z > 60 ? Math.min(40, (z - 60) * 0.2) : 0;
    let y = Math.max(a, b, VALLEY + back + behind + n2(x, z) * 1.2);
    const dz = Math.abs(z - riverZ(x)); if (dz < 16) { const t = dz / 16, s = t * t * (3 - 2 * t); y = (VALLEY - 1.4) + (y - (VALLEY - 1.4)) * s; }
    return y;
  }
  // their fort: [id, name, x, yards out, width, height, depth, tier]
  const RAW = [
    ['wb', 'West bastion', -30, 118, 20, 12, 12, 1],
    ['gate', 'Gatehouse', 0, 125, 16, 15, 10, 1],
    ['eb', 'East bastion', 30, 132, 20, 12, 12, 1],
    ['wt', 'West tower', -21, 145, 12, 24, 12, 2],
    ['et', 'East tower', 22, 155, 12, 24, 12, 2],
    ['keep', 'Keep', 0, 165, 22, 20, 14, 3],
    ['cannon', 'The cannon', 0, 166, 16, 11, 10, 4],
  ];
  const PIECES = RAW.map(([id, name, x, yd, w, h, dp, tier]) => {
    const d = yd * YD, gy = ground(x, -d) + (id === 'cannon' ? 3 : 0);     // the cannon stands on the keep's stump
    return { id, name, x, yd, d, w, h, dp, tier, gy, y: gy + h / 2 };
  });
  // a piece at a level's size: it grows from its foot, on the same spot
  const sized = (p, s) => ({ ...p, w: p.w * s, h: p.h * s, dp: p.dp * (0.6 + 0.4 * s), y: p.gy + p.h * s / 2 });
  const LEVELS = [   // target scale; how scattered that player is against the game's amateur (the Derby's assumption)
    { id: 'beginner', label: 'Beginner', s: 1.5, k: 1.5 }, { id: 'amateur', label: 'Amateur', s: 1.0, k: 1.0 },
    { id: 'pro', label: 'Pro', s: 0.72, k: 0.65 }, { id: 'tour', label: 'Tour', s: 0.52, k: 0.42 }];
  const CAM = { back: 5.2, up: 1.6, fov: 46, pitch: 0.07 };
  g.FORT = { YD, VALLEY, ground, riverZ, PIECES, sized, LEVELS, CAM, HC };
})(typeof window !== 'undefined' ? window : globalThis);
