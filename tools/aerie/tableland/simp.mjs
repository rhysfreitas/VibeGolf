// node simp.mjs in out ring:error ... : a mesh made light, less and less detail with distance, in one piece so no gaps open.
// in: u32 nv, ni; f32 pos[3nv]; f32 nrm[3nv]; f32 dist[nv]; u32 idx[ni]. out: u32 ni; u32 idx. Rings: metres from the play, metres of error allowed past it.
import fs from 'fs';
import { createRequire } from 'module';
const { MeshoptSimplifier: S } = await import(process.env.MESHOPT || '/tmp/mo/node_modules/meshoptimizer/index.js'); await S.ready;
const [inp, out, ...R] = process.argv.slice(2), b = fs.readFileSync(inp), nv = b.readUInt32LE(0), ni = b.readUInt32LE(4), at = (o, n, A) => new A(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + n * 4));
const P = at(8, nv * 3, Float32Array), N = at(8 + nv * 12, nv * 3, Float32Array), D = at(8 + nv * 24, nv, Float32Array); let I = at(8 + nv * 28, ni, Uint32Array); const log = [ni / 3];
for (const r of R) { if (r.endsWith('far')) { I = S.simplify(I, P, 3, 1800, 8, ['ErrorAbsolute', 'Prune'])[0]; log.push(I.length / 3); continue; }  // far pieces: a few hundred faces
  const [from, err] = r.split(':').map(Number), lock = new Uint8Array(nv); for (let i = 0; i < nv; i++) if (D[i] < from) lock[i] = 1;
  I = S.simplifyWithAttributes(I, P, 3, N, 3, [err * .35, err * .35, err * .35], lock, 0, err, ['ErrorAbsolute', 'Prune'])[0]; log.push(I.length / 3); }
const o = Buffer.alloc(4 + I.length * 4); o.writeUInt32LE(I.length, 0); Buffer.from(I.buffer, I.byteOffset, I.byteLength).copy(o, 4); fs.writeFileSync(out, o); console.log('   ', log.join(' > '));
