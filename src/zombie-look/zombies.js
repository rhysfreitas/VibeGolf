// Realistic zombies for the look test: Rocketbox avatars (MIT) repainted, with motion-captured
// clips shared by bone name. Each zombie is one skinned clone with two meshes on one skeleton:
// `near` (full detail, textured) and `far` (about 1,000 triangles, vertex colours, one draw),
// swapped by distance. Arms reaching, the jaw, the head tilt and the lunge's lean are added in
// code on top of the clips. Global THREE (r147), GLTFLoader and SkeletonUtils.

export const AVATARS = [
  { id: 'Male_Adult_02', label: 'Sweater' },
  { id: 'Delivery_Male_01', label: 'Flannel' },
  { id: 'Business_Male_03', label: 'Suit' },
  { id: 'Female_Adult_08', label: 'Woman' },
  { id: 'Military_Male_02', label: 'Soldier' },
  { id: 'Medical_Female_01', label: 'Nurse' },
];
export const WALKS = ['walk_bruised', 'walk_drunk', 'walk_injured'];
export const LOD_NEAR = 26; // metres: the full model inside this, the far one beyond

const BASE = 'assets/zombies/';
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3();
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();

function loadGLB(loader, url, onBytes) {
  let last = 0;
  return new Promise((res, rej) => loader.load(url, res, e => { if (e.lengthComputable || e.loaded) { onBytes(e.loaded - last, e.total); last = e.loaded; } }, rej));
}

// Loads the clips and every avatar. onProgress(loadedBytes) as they arrive.
export async function loadZombies(onProgress = () => {}) {
  const loader = new THREE.GLTFLoader();
  let got = 0; const tick = d => { got += d; onProgress(got); };
  const [animG, speeds] = await Promise.all([
    loadGLB(loader, BASE + 'anims.glb', tick),
    fetch(BASE + 'anims.json').then(r => r.json()),
  ]);
  const animPelvis = animG.scene.getObjectByName('Bip01_Pelvis').position.clone();
  const templates = await Promise.all(AVATARS.map(a => loadGLB(loader, BASE + a.id + '.glb', tick).then(g => prepTemplate(a, g, animG.animations, animPelvis))));
  return { templates, speeds, bytes: got };
}

function prepTemplate(avatar, gltf, clips, animPelvis) {
  const scene = gltf.scene;
  const near = scene.getObjectByName('near'), far = scene.getObjectByName('far');
  scene.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false; // a skinned mesh's bounds are its bind pose; ours move about inside their holder
    const m = o.material;
    if (m.name === 'zombie_hair') { m.transparent = false; m.alphaTest = 0.42; m.side = THREE.DoubleSide; m.depthWrite = true; m.roughness = 1; m.metalness = 0; m.color.setScalar(0.85); m.envMapIntensity = 0; }
    if (m.name === 'zombie_far') { m.vertexColors = true; m.roughness = 0.85; m.metalness = 0; }
    else if (m.map) { m.metalness = 0; m.envMapIntensity = 0.4; m.vertexColors = false; m.side = THREE.FrontSide; }
  });
  // The clips came from Rocketbox's animation skeleton: their rotations fit every avatar as they
  // are, but the pelvis's position is that skeleton's, so shift it onto this avatar's own.
  const pelvis = scene.getObjectByName('Bip01_Pelvis').position;
  const off = pelvis.clone().sub(animPelvis);
  const own = {};
  for (const c of clips) {
    const cc = c.clone();
    // a track whose node isn't in this avatar would bind to its root (three falls back to the root),
    // and the clips carry one for their own armature node: keep only the bones this avatar has
    cc.tracks = cc.tracks.filter(t => scene.getObjectByName(THREE.PropertyBinding.parseTrackName(t.name).nodeName));
    for (const t of cc.tracks) {
      if (t.name === 'Bip01_Pelvis.position') {
        t.values = t.values.slice();
        for (let i = 0; i < t.values.length; i += 3) { t.values[i] += off.x; t.values[i + 1] += off.y; t.values[i + 2] += off.z; }
      }
    }
    own[c.name] = cc;
  }
  let nearTris = 0, farTris = 0;
  near?.traverse(o => { if (o.isMesh) nearTris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  far?.traverse(o => { if (o.isMesh) farTris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return { ...avatar, scene, clips: own, nearTris, farTris };
}

// One zombie. opts: { tint (0..1 darkening/hue spread), scale, seed }
export class Zombie {
  constructor(tpl, speeds, rnd, opts = {}) {
    this.tpl = tpl; this.speeds = speeds; this.rnd = rnd;
    this.root = new THREE.Group();
    this.body = THREE.SkeletonUtils.clone(tpl.scene);
    // the clips face -x in the avatars' frame (measured from the hips, every clip): turn the body so
    // heading 0 faces +z
    this.body.rotation.y = 0;
    this.root.add(this.body);
    this.scale = opts.scale ?? (0.94 + rnd() * 0.12);
    this.root.scale.setScalar(this.scale);
    this.near = this.body.getObjectByName('near'); this.far = this.body.getObjectByName('far');
    this.farMesh = null;
    this.far?.traverse(o => { if (o.isMesh) this.farMesh = o; });
    if (this.farMesh) { // a tint of its own: clothes dyes and dirt vary through a horde
      this.farMesh.material = this.farMesh.material.clone();
      const h = rnd(), c = new THREE.Color().setHSL(0.05 + h * 0.6, 0.06 * rnd(), 0.55 + rnd() * 0.3);
      this.farMesh.material.color.copy(c);
    }
    this.bone = n => this.body.getObjectByName('Bip01_' + n);
    this.B = {
      pelvis: this.bone('Pelvis'), spine: this.bone('Spine1'), spine2: this.bone('Spine2'), neck: this.bone('Neck'), head: this.bone('Head'), jaw: this.bone('MJaw'),
      lu: this.bone('L_UpperArm'), lf: this.bone('L_Forearm'), lh: this.bone('L_Hand'), ru: this.bone('R_UpperArm'), rf: this.bone('R_Forearm'), rh: this.bone('R_Hand'),
    };
    this.mixer = new THREE.AnimationMixer(this.body);
    this.actions = {};
    for (const [k, c] of Object.entries(tpl.clips)) this.actions[k] = this.mixer.clipAction(c);
    this.cur = null;
    this.speed = 0; // m/s along the heading
    this.heading = 0; // radians, 0 = facing +z
    this.reach = 0; this.reachTo = 0; this.reachTarget = null; // a world point the hands go for (null: straight ahead)
    this.lean = 0; // forward lean (radians) for the lunge
    this.jaw = 0.25 + rnd() * 0.45; this.headTilt = (rnd() - 0.5) * 0.45; this.headNod = 0.05 + rnd() * 0.2; this.lookAt = null;
    this.handSpread = 0.4; this.armLift = 0.0 + rnd() * 0.25; this.armSpread = 0.12 + rnd() * 0.18; this.phase = rnd() * 100;
    this.shadows(true);
  }

  shadows(on) { this.near?.traverse(o => { if (o.isMesh) { o.castShadow = on; o.receiveShadow = false; } }); if (this.farMesh) this.farMesh.castShadow = false; }

  // play a clip, crossfading from the last; rate scales its speed (and the walk's travel)
  play(name, { rate = 1, fade = 0.35, at = null } = {}) {
    const a = this.actions[name]; if (!a) return;
    if (this.cur === a) { a.setEffectiveTimeScale(rate); return; }
    a.reset(); a.setEffectiveTimeScale(rate); a.setEffectiveWeight(1); a.enabled = true;
    if (at != null) a.time = at * a.getClip().duration;
    a.play();
    if (this.cur && fade > 0) this.cur.crossFadeTo(a, fade, false); else if (this.cur) this.cur.stop();
    this.cur = a; this.curName = name; this.rate = rate;
    const s = this.speeds[name]; this.speed = s ? s.speed * rate * this.scale : 0;
  }

  setLOD(cam) {
    const d = this.root.position.distanceTo(cam.position);
    const nearOn = d < LOD_NEAR;
    if (this.near) this.near.visible = nearOn;
    if (this.far) this.far.visible = !nearOn;
    return nearOn;
  }

  update(dt, t) {
    this.mixer.update(dt);
    if (this.speed) {
      this.root.position.x += Math.sin(this.heading) * this.speed * dt;
      this.root.position.z += Math.cos(this.heading) * this.speed * dt;
    }
    this.root.rotation.y = this.heading;
    this.reach += (this.reachTo - this.reach) * Math.min(1, dt * 3);
    this.root.updateMatrixWorld(true);
    this.pose(t);
  }

  // added on top of the clip: lean, a lolling head, a slack jaw, reaching arms
  pose(t) {
    const B = this.B, ph = this.phase + t;
    if (this.lean && B.spine) { rotWorld(B.spine, worldRight(this.root, v3), this.lean * 0.6); rotWorld(B.spine2 || B.spine, worldRight(this.root, v3), this.lean * 0.4); }
    if (B.head) {
      if (this.lookAt) { // turn the head toward a point (the camera at the window), within a neck's reach
        B.head.getWorldPosition(v1); const d = v2.copy(this.lookAt).sub(v1);
        const yaw = Math.atan2(d.x, d.z) - this.root.rotation.y, pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
        const wrap = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        rotWorld(B.neck || B.head, v3.set(0, 1, 0), THREE.MathUtils.clamp(wrap, -0.7, 0.7) * 0.5);
        rotWorld(B.head, v3.set(0, 1, 0), THREE.MathUtils.clamp(wrap, -0.7, 0.7) * 0.5);
        rotWorld(B.head, worldRight(this.root, v3), -THREE.MathUtils.clamp(pitch, -0.5, 0.5) * 0.7);
      }
      rotWorld(B.head, worldFwd(this.root, v3), this.headTilt + Math.sin(ph * 0.7) * 0.08);
      rotWorld(B.head, worldRight(this.root, v3), this.headNod * 0.6 + Math.sin(ph * 1.3) * 0.05);
    }
    if (B.jaw) rotWorld(B.jaw, worldRight(this.root, v3), -(this.jaw + Math.max(0, Math.sin(ph * 2.1)) * 0.25) * 0.35);
    if (this.reach > 0.01 && B.lu && B.ru) {
      const fwd = worldFwd(this.root, _f), right = worldRight(this.root, _r);
      for (const [up, fo, side] of [[B.lu, B.lf, 1], [B.ru, B.rf, -1]]) {
        let dir;
        if (this.reachTarget) {
          up.getWorldPosition(v3); dir = this.reachTarget.clone().sub(v3).normalize();
          dir.addScaledVector(right, side * this.handSpread + Math.sin(ph * 3 + side) * 0.06).normalize();
        } else {
          dir = fwd.clone().addScaledVector(right, side * this.armSpread).add(new THREE.Vector3(0, -0.12 + this.armLift + Math.sin(ph * 1.7 + side * 1.3) * 0.08, 0)).normalize();
        }
        aimBone(up, fo, dir, this.reach);
        // straighten the elbow most of the way toward the same line
        const hand = side > 0 ? B.lh : B.rh;
        if (hand) aimBone(fo, hand, dir, this.reach * 0.75);
      }
    }
  }
}

const _wq = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _f = new THREE.Vector3(), _r = new THREE.Vector3();
function worldFwd(root, out) { return out.set(Math.sin(root.rotation.y), 0, Math.cos(root.rotation.y)); }
function worldRight(root, out) { return out.set(Math.cos(root.rotation.y), 0, -Math.sin(root.rotation.y)); }

// rotate a bone about a world axis by an angle, keeping its children's world frames consistent
function rotWorld(bone, axisW, ang) {
  if (!ang) return;
  bone.parent.getWorldQuaternion(_pq);
  bone.getWorldQuaternion(_wq);
  q1.setFromAxisAngle(axisW, ang);
  _wq.premultiply(q1);
  bone.quaternion.copy(_pq.invert().multiply(_wq));
  bone.updateMatrixWorld(true);
}

// turn `bone` so the line from it to `child` points along dirW, by weight w
function aimBone(bone, child, dirW, w) {
  bone.getWorldPosition(v1); child.getWorldPosition(v2);
  const cur = v2.sub(v1).normalize();
  q1.setFromUnitVectors(cur, dirW);
  bone.getWorldQuaternion(_wq); _wq.premultiply(q1);
  bone.parent.getWorldQuaternion(_pq);
  q2.copy(_pq.invert().multiply(_wq));
  bone.quaternion.slerp(q2, Math.min(1, w));
  bone.updateMatrixWorld(true);
}
