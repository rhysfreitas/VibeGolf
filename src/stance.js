// "Standing over the ball" camera framing, shared by every mode.
// The camera sits a few steps behind the ball at about eye height and pitches so the
// ball lands near the bottom centre of the screen, whatever the screen's shape. The view is
// fixed, a window into the world: it never tips to follow the ball or to frame a target, so the
// horizon sits in the same place every shot (a high wedge can leave the top for a moment).

export const STANCE = {
  back: 3.2,      // metres behind the ball
  up: 1.55,       // metres above the ball (roughly eye height when standing behind it)
  fov: 50,        // vertical field of view the framing is solved for
  ballAt: 0.88,   // where the ball sits on screen: 0 = top edge, 1 = bottom edge
};

// ball: THREE.Vector3, dir: unit THREE.Vector3 (horizontal aim direction), vfovDeg: the camera's
// actual vertical fov. Options override STANCE; `groundAt(x, z)` keeps the camera above the ground.
export function stanceView(ball, dir, vfovDeg, opts = {}) {
  const o = { ...STANCE, ...opts };
  const pos = ball.clone().addScaledVector(dir, -o.back);
  pos.y += o.up;
  if (o.groundAt) { const g = o.groundAt(pos.x, pos.z); if (g !== null && g !== undefined) pos.y = Math.max(pos.y, g + 0.5); }
  const half = vfovDeg * Math.PI / 360;
  const alpha = Math.atan2(pos.y - ball.y, o.back);                 // ball's angle below horizontal
  const beta = Math.atan((2 * o.ballAt - 1) * Math.tan(half));      // its wanted angle below the view centre
  const pitch = alpha - beta;                                       // view pitch, positive = looking down
  const look = pos.clone().addScaledVector(dir, 100);
  look.y = pos.y - 100 * Math.tan(pitch);
  return { pos, look };
}

// Projector screen (Rhys, 18 December 2026: "my ball doesn't go as far left or right as I hit it based on the line my
// ball takes into the screen"). The view above was made for a phone or laptop: on a 16:9 screen it spans about 79°
// across, seen from 3.2 m behind the ball, so on a projector the left and right angles come out small (a 10 ft image
// 10 ft from the ball spans 53° from the ball; a ball started 5° right showed about 2.4° right as it reached the screen
// and about 3° far downrange). With a fit (src/prefs.js `screenFit`: { dist, width } in metres, the ball to the screen
// and the image's width, from a tape) the eye stands straight over the ball at eye height, looks level down the line,
// and the lens is cut to exactly what the image spans from there, so a spot on the screen sits at the same angle left
// or right of the real ball as of the game's. Heights don't change a left/right angle, so the eye can stand at eye
// height over the ball. `SCREEN_HORIZON` is where level sits on the image, as a share of its height from the top.
// The game's ball at address is under the bottom of the image (the real one is on the mat); a shot enters at the
// bottom where it crosses the screen.
export const SCREEN_HORIZON = 0.4;

export function screenView(ball, dir, opts = {}) {
  const o = { ...STANCE, ...opts };
  const pos = ball.clone();
  pos.y += o.up;
  if (o.groundAt) { const g = o.groundAt(pos.x, pos.z); if (g !== null && g !== undefined) pos.y = Math.max(pos.y, g + 0.5); }
  const look = pos.clone().addScaledVector(dir, 100); // level: the screen is upright
  return { pos, look };
}

// The lens for a view w × h pixels (the image fills the view) on a screen `fit`: a symmetric frustum about level with
// the part the image shows cut out of it (THREE's setViewOffset). Pure numbers, tested in tests/stance.test.mjs.
export function screenLens(w, h, fit, horizon = SCREEN_HORIZON) {
  const D = fit.dist, W = fit.width, H = W * h / w;
  const top = horizon * H, bottom = top - H;                       // metres above level at the screen, either edge
  const xh = W / 2, yh = Math.max(top, -bottom);
  return {
    fov: 2 * Math.atan(yh / D) * 180 / Math.PI, aspect: xh / yh,
    view: [2 * xh, 2 * yh, 0, yh - top, 2 * xh, H],             // fullWidth, fullHeight, x, y, width, height
    hfov: 2 * Math.atan(W / 2 / D) * 180 / Math.PI,
  };
}

// Put the camera on the screen's lens (fit) or back on the plain one (fit null, the view's own aspect). horizon (where
// level sits, from the top; SCREEN_HORIZON by default) is only the vertical framing: left and right stay true.
export function applyLens(camera, w, h, fit, horizon = SCREEN_HORIZON) {
  if (!w || !h) return;
  if (fit) {
    const L = screenLens(w, h, fit, horizon);
    camera.fov = L.fov; camera.aspect = L.aspect;
    camera.setViewOffset(...L.view); // updates the projection
    return;
  }
  if (camera.view && camera.view.enabled) { camera.clearViewOffset(); camera.aspect = w / h; camera.updateProjectionMatrix(); }
}

// Where a flight goes through a projector screen (Rhys, 21 December 2026: the tracer should start where the real ball
// hits the screen). The screen is a plane `dist` metres ahead of `from` along `dir` (level, the way you face), as
// screenLens sees it. n points, P(i) -> [x, y, z], T(i) -> seconds. Returns { i, t, p }: i the first point past the
// screen, t and p where the flight crosses it; null when the ball never gets there (a tracer is then drawn as before).
export function screenCross(n, P, T, from, dir, dist) {
  const L = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / L, dz = dir.z / L;
  const ahead = q => (q[0] - from.x) * dx + (q[2] - from.z) * dz;
  let prev = P(0), a = ahead(prev);
  if (a >= dist) return { i: 0, t: T(0), p: prev.slice() };
  for (let i = 1; i < n; i++) {
    const q = P(i), b = ahead(q);
    if (b >= dist) {
      const f = (dist - a) / ((b - a) || 1);
      return { i, t: T(i - 1) + (T(i) - T(i - 1)) * f, p: [prev[0] + (q[0] - prev[0]) * f, prev[1] + (q[1] - prev[1]) * f, prev[2] + (q[2] - prev[2]) * f] };
    }
    prev = q; a = b;
  }
  return null;
}
// A tracer's points from a crossing on: the crossing point, then every `step`th point up to `upto` (both indices).
export function tracerFrom(cross, upto, P, step = 3, out = []) {
  out.length = 0;
  if (!cross) { for (let i = 0; i <= upto; i += step) out.push(...P(i)); return out; }
  if (upto < cross.i) return out;
  out.push(...cross.p);
  for (let i = cross.i; i <= upto; i += step) out.push(...P(i));
  return out;
}

// The part of the view a camera shows at distance D in front of it, in metres (left, right, top, bottom), honouring
// a view offset; for laying things out against the screen (Shape It's monitor) whichever lens is on.
export function viewRect(camera, D = 1) {
  let top = D * Math.tan(camera.fov * Math.PI / 360) / (camera.zoom || 1), height = 2 * top, width = camera.aspect * height, left = -0.5 * width;
  const v = camera.view;
  if (v && v.enabled) { left += v.offsetX * width / v.fullWidth; top -= v.offsetY * height / v.fullHeight; width *= v.width / v.fullWidth; height *= v.height / v.fullHeight; }
  return { left, right: left + width, top, bottom: top - height };
}
