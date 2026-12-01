// The putting grid drawn on a green (global THREE, with the vendored LineSegments2 / LineMaterial). The layout and
// the beads are pure in putt-beads.js; this only draws them, from the same surface the ball rolls on (groundAt).
// Lines are in world units, so they thin with distance as in the sample; projector mode (read from about 10 ft,
// sometimes in daylight) makes them heavier. No numbers anywhere.
//
//   const grid = createPuttGrid(scene, { groundAt, inside, renderer });
//   grid.show([bx, bz], [hx, hz], { stimp })   // lay it out for this putt
//   grid.tick(dt)                               // each frame: the beads run
//   grid.hide() · grid.setProjector(on) · grid.setStimp(s) · grid.resize() · grid.dispose()

import { gridFrame, gridLines, createBeads, heightColour, linePoint, YD } from './putt-beads.js';

let dotTex = null;
function dotTexture() {
  if (dotTex) return dotTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.55, 'rgba(255,255,255,1)'); r.addColorStop(0.8, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  dotTex = new THREE.CanvasTexture(c); dotTex.encoding = THREE.sRGBEncoding;
  return dotTex;
}

export function createPuttGrid(scene, { groundAt, inside, renderer, lift = 0.012, width = 0.02, beadSize = 0.18, projector = false, spacing = 4 } = {}) {
  const root = new THREE.Group(); root.name = 'puttGrid'; root.visible = false; scene.add(root);
  const lineMat = new THREE.LineMaterial({ vertexColors: true, worldUnits: true, linewidth: width * (projector ? 1.8 : 1), transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false });
  const beadMat = new THREE.PointsMaterial({ size: beadSize * (projector ? 1.5 : 1), sizeAttenuation: true, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, fog: false });
  let lines = null, beads = null, pts = null, stimp = 8.6, frame = null;
  const h = (x, z) => groundAt(x, z) ?? 0;
  function resize() {
    const v = new THREE.Vector2(); (renderer ? renderer.getDrawingBufferSize(v) : v.set(1280, 720));
    lineMat.resolution.copy(v);
  }
  function clear() {
    for (const o of [lines, pts]) if (o) { root.remove(o); o.geometry.dispose(); }
    lines = pts = beads = null;
  }
  function show(ball, hole, o = {}) {
    clear(); resize();
    if (o.stimp) stimp = o.stimp;
    frame = gridFrame(ball, hole);
    const L = gridLines(frame, { inside, ...(o.extent || {}) });
    const hb = h(ball[0], ball[1]);
    const P = [], C = [];
    for (const line of L) {
      const n = Math.max(1, Math.ceil((line.b - line.a) / (YD / 2)));
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const s = line.a + (line.b - line.a) * i / n, [u, v] = linePoint(line, s), [x, z] = frame.world(u, v), y = h(x, z) + lift;
        if (prev) {
          const col = heightColour((prev[1] + y) / 2 - lift - hb).map(c => (c / 255) ** 2.2);
          P.push(prev[0], prev[1], prev[2], x, y, z); C.push(...col, ...col);
        }
        prev = [x, y, z];
      }
    }
    const geo = new THREE.LineSegmentsGeometry(); geo.setPositions(P); geo.setColors(C);
    lines = new THREE.LineSegments2(geo, lineMat); lines.renderOrder = 5; lines.frustumCulled = false; root.add(lines);
    beads = createBeads(L, frame, { heightAt: groundAt, stimp, spacing });
    const N = beads.list.length, bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    bg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage));
    pts = new THREE.Points(bg, beadMat); pts.renderOrder = 6; pts.frustumCulled = false; root.add(pts);
    tick(0);
    root.visible = true;
    return { lines: L.length, beads: N };
  }
  function tick(dt) {
    if (!beads || !root.visible && dt) return;
    if (dt) beads.step(Math.min(dt, 0.1));
    const pa = pts.geometry.attributes.position, ca = pts.geometry.attributes.color;
    beads.list.forEach((b, i) => {
      const p = beads.position(b); pa.setXYZ(i, p[0], p[1] + lift * 2 + beadSize * 0.3, p[2]);
      ca.setXYZW(i, 1, 1, 1, beads.alpha(b));
    });
    pa.needsUpdate = ca.needsUpdate = true;
  }
  return {
    root, show, tick, resize,
    hide() { root.visible = false; },
    get visible() { return root.visible; },
    setStimp(s) { stimp = s; if (beads) beads.setStimp(s); },
    setProjector(on) { lineMat.linewidth = width * (on ? 1.8 : 1); beadMat.size = beadSize * (on ? 1.5 : 1); },
    dispose() { clear(); scene.remove(root); lineMat.dispose(); beadMat.dispose(); },
  };
}
