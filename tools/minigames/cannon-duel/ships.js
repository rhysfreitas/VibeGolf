// Cannon Duel concept, the pirate bay and the space battleships: the data their grey-box scenes and the odds read.
// The same shape as fort.js. Metres; the ball at the origin on your gun deck, x right, y up, -z downrange. Amateur sizes.
(function (g) {
  const YD = 0.9144;
  const LEVELS = [{ id: 'beginner', label: 'Beginner', s: 1.5, k: 1.5 }, { id: 'amateur', label: 'Amateur', s: 1.0, k: 1.0 }, { id: 'pro', label: 'Pro', s: 0.72, k: 0.65 }, { id: 'tour', label: 'Tour', s: 0.52, k: 0.42 }];
  const sized = (p, s) => ({ ...p, w: p.w * s, h: p.h * s, dp: p.dp * (0.6 + 0.4 * s), y: p.gy + p.h * s / 2 });
  const make = RAW => RAW.map(([id, name, x, yd, w, h, dp, gy]) => ({ id, name, x, yd, d: yd * YD, w, h, dp, gy, y: gy + h / 2 }));
  const CAM = { back: 5.2, up: 1.6, fov: 46, pitch: 0.07 };
  // ---- the pirate bay: their galleon lies at an angle, bow nearer on the left, stern further on the right ----
  const SEA = -9;                                   // your deck stands 9 m over the water
  const pirate = {
    id: 'pirate', YD, LEVELS, sized, CAM, SEA, ground: () => SEA,
    ship: { bow: [-31, 106], stern: [31, 154], beam: 17, deck: -1.5 },      // [x, metres out] of the hull's ends at the waterline; the main deck's height
    // [id, name, x, yards out, width, height, depth, foot]
    PIECES: make([
      ['bow', 'Bow', -23, 122, 17, 12, 12, -7],
      ['fore', 'Foremast', -13, 131, 13, 24, 8, 3],
      ['waist', 'Gun deck', -2, 139, 19, 10, 12, -8],
      ['main', 'Mainmast', 1, 143, 14, 28, 8, 3],
      ['mizzen', 'Mizzenmast', 13, 154, 12, 22, 8, 6],
      ['stern', 'Stern castle', 24, 163, 18, 17, 13, -7],
      ['cannon', 'The great gun', 1, 144, 16, 11, 10, -1],
    ]),
    swell: { A: 4, T: 14, roll: 2.5, masts: ['fore', 'main', 'mizzen'] },   // their whole ship rides up and down (metres either way, seconds a cycle) and rolls, so the sails sway sideways
    heave(t) { return this.swell.A * Math.sin(2 * Math.PI * t / this.swell.T); }, sway(t) { return this.swell.roll * Math.cos(2 * Math.PI * t / this.swell.T); },
  };
  // ---- space battleships: their ship at an angle the other way, prow nearer on the right ----
  const space = {
    id: 'space', YD, LEVELS, sized, CAM, ground: () => -1e9,
    ship: { bow: [33, 104], stern: [-33, 156], beam: 18, deck: 6 },
    PIECES: make([
      ['prow', 'Prow', 24, 121, 17, 12, 12, -4],
      ['turret', 'Forward turret', 13, 131, 14, 13, 10, 8],
      ['hangar', 'Hangar bay', 2, 139, 20, 10, 12, -7],
      ['bridge', 'Bridge tower', -2, 144, 12, 27, 9, 5],
      ['mast', 'Sensor mast', -14, 155, 13, 21, 8, 7],
      ['engines', 'Engines', -24, 163, 18, 16, 13, -6],
      ['cannon', 'The main gun', 0, 144, 16, 11, 10, -4],
    ]),
    // asteroids drifting across between the ships: [metres out, height, radius, speed m/s (+ = to the right), where it starts]
    rocks: [[60, 21, 6, 1.2, -50], [84, 23, 7, -1.0, 30]],
    lane: 90,                                        // each drifts from -lane to +lane and comes round again
    rockX(i, t) { const [, , , v, x0] = this.rocks[i], L = this.lane * 2; return ((((x0 + v * t) + this.lane) % L) + L) % L - this.lane; },
  };
  g.SCENES = { pirate, space };
})(typeof window !== 'undefined' ? window : globalThis);
