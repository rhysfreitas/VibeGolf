// Small helpers the park's scene and its art share (global THREE, r147).

const C = c => new THREE.Color(c);

/* ---------------- merging parts into one mesh per material ---------------- */
export function createMerger() {
  const parts = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  function add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = one) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s));
    if (color != null || !g.attributes.color) { // color null keeps the geometry's own vertex colours (striped tents)
      const n = g.attributes.position.count, col = new Float32Array(n * 3), cc = C(color == null ? 0xffffff : color);
      for (let i = 0; i < n; i++) col.set([cc.r, cc.g, cc.b], i * 3);
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    parts.push(g); geo.dispose(); return g;
  }
  return {
    add,
    box: (w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0) => add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz),
    cyl: (rt, rb, h, seg, color, x, y, z, rx = 0, ry = 0, rz = 0) => add(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y, z, rx, ry, rz),
    // a beam between two points
    beam: (a, b, r, color, seg = 5) => {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
      const g = new THREE.CylinderGeometry(r, r, L, seg); g.translate(0, L / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
      return add(g, color, a[0], a[1], a[2]);
    },
    get count() { return parts.length; },
    mesh(material) {
      let n = 0; for (const g of parts) n += g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
      for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); }
      parts.length = 0;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, material); return m;
    },
  };
}

export function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); if (srgb) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
