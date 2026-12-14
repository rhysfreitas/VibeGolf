// The drawn plan and profile need the ground: node geom.mjs → geom.json
import fs from 'fs'; import './fort.js';
const F = globalThis.FORT, prof = [], river = [];
for (let z = 14; z >= -215; z -= 1) prof.push([-z, +F.ground(0, z).toFixed(2)]);
for (let x = -130; x <= 130; x += 5) river.push([x, -F.riverZ(x)]);
const grid = { x0: -70, d0: -14, step: 2, rows: [] }; for (let x = -70; x <= 70; x += 2) { const r = []; for (let d = -14; d <= 176; d += 2) r.push(Math.round(F.ground(x, -d))); grid.rows.push(r); }
fs.writeFileSync(new URL('./geom.json', import.meta.url).pathname, JSON.stringify({ prof, river, grid, cam: F.CAM, levels: F.LEVELS, valley: F.VALLEY }));
