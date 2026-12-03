// The picked layout's ground as a fine grid, for the physics and the checks: the analytic height (landforms.mjs)
// sampled every 0.25 m over the site and cached in out/<layout>-field.bin, read back with bilinear interpolation.
// groundAt/surfaceAt in campus coordinates; 'green' inside the outline, 'fringe' on its 1.5 m collar, 'rough' beyond.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as LF from './landforms.mjs';
import { courseGround } from '../../src/putting/course-ground.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CELL = 0.25;
export function field(id = 'peaks') {
  const L = LF.layout(id), S = LF.SITE;
  const nx = Math.round((S.x1 - S.x0) / CELL) + 1, nz = Math.round((S.z1 - S.z0) / CELL) + 1;
  const file = path.join(HERE, 'out', `${id}-field.bin`), src = fs.readFileSync(path.join(HERE, 'landforms.mjs'), 'utf8');
  const stamp = src.length + ':' + [...src].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);
  let H = null, E = null;
  try { const buf = fs.readFileSync(file), head = JSON.parse(buf.subarray(0, 64).toString().trim()); if (head.stamp === stamp) { const a = new Float32Array(buf.buffer.slice(buf.byteOffset + 64, buf.byteOffset + buf.length)); H = a.subarray(0, nx * nz); E = a.subarray(nx * nz); } } catch (e) {}
  if (!H) {
    H = new Float32Array(nx * nz); E = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = S.x0 + i * CELL, z = S.z0 + j * CELL; H[j * nx + i] = L.heightAt(x, z); E[j * nx + i] = L.edgeDist(x, z); }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const head = Buffer.alloc(64, ' '); head.write(JSON.stringify({ stamp }));
    const body = new Float32Array(nx * nz * 2); body.set(H); body.set(E, nx * nz);
    fs.writeFileSync(file, Buffer.concat([head, Buffer.from(body.buffer)]));
  }
  const bil = (A, x, z) => {
    const fx = (x - S.x0) / CELL, fz = (z - S.z0) / CELL;
    if (fx < 0 || fz < 0 || fx > nx - 1.001 || fz > nz - 1.001) return null;
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * nx + i;
    return (A[k] * (1 - u) + A[k + 1] * u) * (1 - v) + (A[k + nx] * (1 - u) + A[k + nx + 1] * u) * v;
  };
  const groundAt = (x, z) => bil(H, x, z);
  const edgeAt = (x, z) => bil(E, x, z) ?? -99;
  const surfaceAt = (x, z) => { const e = edgeAt(x, z); return e > 0 ? 'green' : e > -1.5 ? 'fringe' : 'rough'; };
  const slopeAt = (x, z, e = 0.25) => { const gx = (groundAt(x + e, z) - groundAt(x - e, z)) / (2 * e), gz = (groundAt(x, z + e) - groundAt(x, z - e)) / (2 * e); return Math.hypot(gx, gz); };
  return { L, groundAt, surfaceAt, edgeAt, slopeAt, nx, nz };
}

// the game's own ground (src/putting/course-ground.js, baked by emit.mjs): what the checks read once a layout is emitted
export function game() {
  const G = courseGround();
  return { L: LF.layout('peaks'), groundAt: G.heightAt, surfaceAt: G.surfaceAt, edgeAt: G.edgeAt, slopeAt: G.slopeAt, game: true };
}
