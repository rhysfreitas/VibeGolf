// The projector screen's lens (src/stance.js screenLens): from the eye over the ball, a direction left or right lands
// on the image where the same direction from the real ball meets the real screen. Replays THREE r147's
// PerspectiveCamera.updateProjectionMatrix with a view offset, so no WebGL is needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { screenLens, SCREEN_HORIZON } from '../src/stance.js';

const DEG = Math.PI / 180;
// THREE r147: top = near·tan(fov/2), the full frame's width = aspect·height, then the view offset cuts it
function frustum(L, near = 1) {
  let top = near * Math.tan(L.fov * DEG / 2), height = 2 * top, width = L.aspect * height, left = -0.5 * width;
  const [fullW, fullH, x, y, w, h] = L.view;
  left += x * width / fullW; top -= y * height / fullH; width *= w / fullW; height *= h / fullH;
  return { left, right: left + width, top, bottom: top - height, near };
}
// a direction (along, right, up) from the eye, in the image's 0..1 coordinates (x from the left, y from the top)
function onImage(F, along, right, up) {
  const x = right / along * F.near, y = up / along * F.near;
  return { u: (x - F.left) / (F.right - F.left), v: (F.top - y) / (F.top - F.bottom) };
}

test('a 10 ft image 10 ft from the ball spans 53° and puts a 5° start 10.5 in right of centre', () => {
  const ft = 0.3048, fit = { dist: 10 * ft, width: 10 * ft };
  const L = screenLens(1920, 1080, fit);
  assert.ok(Math.abs(L.hfov - 53.13) < 0.01, `hfov ${L.hfov}`);
  const F = frustum(L);
  const p = onImage(F, Math.cos(5 * DEG), Math.sin(5 * DEG), 0);
  const inches = (p.u - 0.5) * 10 * 12;
  assert.ok(Math.abs(inches - 10 * 12 * Math.tan(5 * DEG)) < 0.01, `${inches} in`);
  assert.ok(Math.abs(p.v - SCREEN_HORIZON) < 1e-9, 'level sits on the horizon line');
});

test('the image is exactly the screen: its edges are the screen edges seen from the ball', () => {
  for (const [w, h] of [[1920, 1080], [1920, 1200], [1024, 768], [844, 390]]) {
    for (const fit of [{ dist: 3, width: 3 }, { dist: 3.5, width: 2.4 }, { dist: 2, width: 4 }]) {
      const L = screenLens(w, h, fit), F = frustum(L);
      const H = fit.width * h / w;
      const left = onImage(F, fit.dist, -fit.width / 2, 0), right = onImage(F, fit.dist, fit.width / 2, 0);
      const top = onImage(F, fit.dist, 0, SCREEN_HORIZON * H), bottom = onImage(F, fit.dist, 0, (SCREEN_HORIZON - 1) * H);
      assert.ok(Math.abs(left.u) < 1e-9 && Math.abs(right.u - 1) < 1e-9, `${w}x${h} sides`);
      assert.ok(Math.abs(top.v) < 1e-9 && Math.abs(bottom.v - 1) < 1e-9, `${w}x${h} top and bottom`);
    }
  }
});

test('any angle left or right comes out true, near or far', () => {
  const fit = { dist: 3.2, width: 3.0 }, F = frustum(screenLens(1920, 1080, fit));
  for (const deg of [-20, -8, -2, 0, 3, 11, 24]) for (const dist of [5, 30, 150]) for (const up of [-1.5, 0, 25]) {
    const p = onImage(F, dist * Math.cos(deg * DEG), dist * Math.sin(deg * DEG), up);
    const xOnScreen = (p.u - 0.5) * fit.width;
    assert.ok(Math.abs(Math.atan2(xOnScreen, fit.dist) / DEG - deg) < 1e-6, `${deg}° at ${dist} m`);
  }
});

test('a game\'s own horizon moves level down the image and leaves left and right alone', () => {
  const fit = { dist: 2.74, width: 3.66 }, H = fit.width * 720 / 1280;
  const plain = frustum(screenLens(1280, 720, fit)), low = frustum(screenLens(1280, 720, fit, 0.72));
  const lv = onImage(low, fit.dist, 0, 0), top = onImage(low, fit.dist, 0, 0.72 * H);
  assert.ok(Math.abs(lv.v - 0.72) < 1e-9 && Math.abs(top.v) < 1e-9);
  for (const deg of [-25, 4, 29]) {
    const a = onImage(plain, 40 * Math.cos(deg * DEG), 40 * Math.sin(deg * DEG), 3), b = onImage(low, 40 * Math.cos(deg * DEG), 40 * Math.sin(deg * DEG), 3);
    assert.ok(Math.abs(a.u - b.u) < 1e-9, `${deg}°`);
  }
});

test('a flight crosses a projector screen where its line meets the plane ahead', async () => {
  const { screenCross, tracerFrom } = await import('../src/stance.js');
  // straight down -z at 50 m/s, rising 10 m/s, sampled every 0.02 s
  const pts = Array.from({ length: 50 }, (_, i) => ({ t: i * 0.02, p: [0, 0.05 + i * 0.2, -i * 1.0] }));
  const P = i => pts[i].p, T = i => pts[i].t;
  const c = screenCross(pts.length, P, T, { x: 0, z: 0 }, { x: 0, z: -1 }, 2.74);
  assert.ok(Math.abs(c.p[2] + 2.74) < 1e-9 && Math.abs(c.t - 0.0548) < 1e-9 && c.i === 3);
  const arr = tracerFrom(c, 10, P);
  assert.deepEqual(arr.slice(0, 3), c.p);
  assert.equal(arr[5], -3);
  assert.equal(tracerFrom(c, 2, P).length, 0);                          // not there yet: nothing drawn
  // turned 30 degrees right of -z: the plane is square to the way you face, not to the flight
  const dir = { x: Math.sin(Math.PI / 6), z: -Math.cos(Math.PI / 6) };
  const c2 = screenCross(pts.length, P, T, { x: 0, z: 0 }, dir, 2.74);
  assert.ok(Math.abs(-c2.p[2] * Math.cos(Math.PI / 6) - 2.74) < 1e-9);
  assert.equal(screenCross(3, P, T, { x: 0, z: 0 }, { x: 0, z: -1 }, 9), null);   // a short one never gets there
});
