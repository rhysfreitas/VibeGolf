// Slim the exported GLBs with glTF-Transform.
//   node slim.mjs anims in.glb out.glb   keep rotations (and the pelvis's position), drop redundant keys
//   node slim.mjs model in.glb out.glb   prune, weld, quantise the meshes (KHR_mesh_quantization)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, resample, dedup, quantize, weld } from '@gltf-transform/functions';

const [mode, src, dst] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const root = doc.getRoot();
if (mode === 'anims') {
  let drop = 0, keep = 0;
  for (const anim of root.listAnimations()) {
    for (const ch of anim.listChannels()) {
      const node = ch.getTargetNode(), path = ch.getTargetPath(), name = node ? node.getName() : '';
      const ok = node && (path === 'rotation' ? !/Nub$|Footsteps/.test(name) : (path === 'translation' && name === 'Bip01 Pelvis'));
      if (!ok) { const s = ch.getSampler(); ch.dispose(); if (s && !s.listParents().some(p => p.propertyType === 'AnimationChannel')) s.dispose(); drop++; } else keep++;
    }
  }
  console.log('channels kept', keep, 'dropped', drop);
  // drop the skinned meshes if any came along, keep the joints
  for (const m of root.listMeshes()) m.dispose();
  await doc.transform(resample({ tolerance: 2e-4 }), dedup(), prune({ keepLeaves: true }));
} else {
  await doc.transform(dedup(), prune(), weld(), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }));
}
await io.write(dst, doc);
const fs = await import('fs');
console.log(dst, fs.statSync(dst).size);
