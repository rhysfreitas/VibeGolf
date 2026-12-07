// Smallhaven for the shared review tools (tools/review: relief.mjs, alike.mjs, spread.mjs), which read a planned
// course's holes and ground in course metres. holes.mjs and scene.mjs work in the house's real metres, so this file
// hands them over in the course frame: each hole's line (X = 60x, Z = −60y), its ground and surface, and its fairway
// as a test (indoors the fairway is the floor between the walls and the furniture).
import { HOLES as H0, COURSE, BACK } from './holes.mjs';
import { BUILT as B0, toC } from './scene.mjs';
import { makeFairway as mf } from './shapes.mjs';

export { COURSE, BACK };
export const HOLES = H0.map((h, i) => ({ ...h, line: h.line.map(p => toC(...p)), fw: (x, z) => (B0[i].surfC(x, z) === 'fairway' ? -1 : 1) }));
export const BUILT = B0.map(B => ({ ground: B.ground, surface: B.surfC }));
export const makeFairway = (line, fw) => (typeof fw === 'function' ? fw : mf(line, fw));
