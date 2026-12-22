// Red Mesa Canyon's world: one river canyon, drawn once in its own axes (x east, y up from the river, z south) and
// turned into each hole's frame. The cliffs, far ground, light, mown shapes and plants are baked ahead of time from
// the same height functions the ball's ground comes from (tools/redmesa/canyon/bake.py -> assets/canyon/); the hole's
// own ground is built here from the field the physics reads, so the ball sits on what you see.
// The look is docs/ART-PASS.md "The look standard": scanned rock and ground (Poly Haven, CC0), level beds that line up on
// every wall, edges between cuts drawn from distances, sky shade and far sun shade worked out ahead of time, one sun
// shadow map drawn again only when the view moves on. Uses the global THREE.
const AT = new URL('../../assets/canyon/', import.meta.url).href, TS = 17;
const raw = hex => new THREE.Color().setHex(hex, THREE.LinearSRGBColorSpace);   // colours as the look was tuned: not converted
const ALT_SKY = 0x9fb4d8;                                    // the haze far walls fade into
export const SUN = { az: 135.5, el: 34.1 };                  // the morning sun the baked shade was worked out for
let R0 = null, uTime = { value: 0 }, uSC = { value: new THREE.Vector3() }, uBaked = { value: 1 }, uRot = { value: new THREE.Matrix3() };

/* ---------- files ---------- */
async function inflate(buf) {
  if (typeof DecompressionStream === 'function') return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const { gunzipSync } = await import('../../vendor/fflate/gunzip.js'); return gunzipSync(new Uint8Array(buf)).buffer;   // iPhones before iOS 16.4
}
async function bin(name) {
  const r = await fetch(AT + name); if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const b = await inflate(await r.arrayBuffer()), n = new DataView(b).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  return { head, buf: b, at: 4 + n };
}
const view = (F, A, o, n) => new A(F.buf, F.at + o, n);
const BINS = new Map(), hole = n => { if (!BINS.has(n)) { const p = bin(`hole-${n}.bin`); p.catch(() => BINS.delete(n)); BINS.set(n, p); while (BINS.size > 3) BINS.delete(BINS.keys().next().value); } return BINS.get(n); };
let SHARED = null, READY = null;
const tex = (n, srgb, rep = true) => new Promise((ok, no) => new THREE.TextureLoader().load(`${AT}tex/${n}.webp`, t => { if (srgb) t.encoding = THREE.sRGBEncoding; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; ok(t); }, undefined, no));
function maskTex(F, M) {   // four signed distances, 8 bits over +-8 m: fairway, green or tee, bunker, waste
  const k = M.nx * M.ny, a = view(F, Uint8Array, M.o, k * 4), d = new Uint8Array(k * 4); for (let i = 0; i < k; i++) { d[i * 4] = a[i]; d[i * 4 + 1] = a[k + i]; d[i * 4 + 2] = a[2 * k + i]; d[i * 4 + 3] = a[3 * k + i]; }
  const t = new THREE.DataTexture(d, M.nx, M.ny); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
function shared() {
  return SHARED ||= (async () => {
    const [land, boul, cd, cn, gd, gn, td, shr, tuf, sky, ...bt] = await Promise.all([bin('land.bin'), fetch(AT + 'boulders.json').then(r => r.json()), tex('cliff_d', 1), tex('cliff_n'), tex('ground_d', 1), tex('ground_n'), tex('turf_d'), tex('shrub', 1, false), tex('tuft', 1, false), tex('sky', 1, false),
      ...['03', '04', '06'].flatMap(k => [tex(`b${k}_d`, 1), tex(`b${k}_n`)])]);
    const L = land.head, k = L.nx * L.ny, dh = view(land, Int16Array, L.h, k), H = new Float32Array(k);
    for (let j = 0, p = 0; j < L.ny; j++) { let v = 0; for (let i = 0; i < L.nx; i++, p++) { v = (v + dh[p]) & 0xffff; H[p] = v / 50 - 10; } }
    const rv = L.river, rt = (() => { const a = view(land, Uint8Array, rv.o, rv.nx * rv.ny), d = new Uint8Array(rv.nx * rv.ny * 4); for (let i = 0; i < a.length; i++) { d[i * 4] = a[i]; d[i * 4 + 3] = 255; } const t = new THREE.DataTexture(d, rv.nx, rv.ny); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
    const S = { land, L, H, sky8: view(land, Uint8Array, L.sky, k), sun8: view(land, Uint8Array, L.sun, k), reg: view(land, Uint8Array, L.reg, k), river: rt, gmask: maskTex(land, L.mask), T: { cd, cn, gd, gn, td, shr, tuf, sky }, boul, bt };
    materials(S); return S;
  })().catch(e => { SHARED = null; throw e; });
}
export const preload = n => Promise.all([shared(), hole(n)]);

/* ---------- materials ---------- */
const uMask = { value: null }, uMB = { value: new THREE.Vector4() }, U = { tint: { value: new THREE.Color(1, 1, 1) }, grey: { value: 0 }, hz: { value: raw(ALT_SKY) }, rot: { value: 0 } };
let M = null, dome = null;
function materials(S) {
  const { T } = S, L = S.L;
  // strata: one strip of tints by height, so a bed is the same colour on every wall
  const st = (() => { const n = 512, d = new Uint8Array(n * 4); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const P = [[1.0, .80, .62], [1.12, .86, .66], [.86, .60, .47], [1.22, 1.02, .82], [.78, .52, .44], [1.05, .74, .54], [.92, .70, .60]]; let i = 0;
    while (i < n) { const w = 3 + Math.floor(r() ** 2 * 26), c = P[Math.floor(r() * P.length)]; for (let k = 0; k < w && i < n; k++, i++) for (let q = 0; q < 3; q++) d[i * 4 + q] = Math.min(255, c[q] * 180); } for (let k = 3; k < n * 4; k += 4) d[k] = 255;
    const t = new THREE.DataTexture(d, n, 1); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const nT = (() => { const n = 256, d = new Uint8Array(n * n * 4); let s = 77; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 2147483647 * 255; } const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
  const NOISE = `uniform sampler2D uN;float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return texture2D(uN,(i+f+.5)/256.).r;}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.29+vn(p*4.3+3.)*.16;}`;
  const gmb = { value: new THREE.Vector4(L.mask.x0, L.mask.y0, L.mask.w, L.mask.h) };
  // vW: the canyon's own axes, whatever hole we are on. aC: open sky, sun in the baked shade, cap of a wall, spare
  const common = (sh, frag) => {
    Object.assign(sh.uniforms, { uStrata: { value: st }, uN: { value: nT }, uG: { value: T.gd }, uGN: { value: T.gn }, uT: { value: T.td }, uM: uMask, uMB, uM2: { value: S.gmask }, uMB2: gmb, uCl: { value: T.cd }, uTime, uSC, uBaked, uRot });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC;varying vec4 vC;varying vec3 vW;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;vW=position;vWN=normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uStrata,uG,uGN,uT,uM,uM2,uCl;uniform vec4 uMB,uMB2;uniform mat3 uRot;varying vec4 vC;varying vec3 vW;varying vec3 vWN;uniform float uTime,uBaked;uniform vec3 uSC;float gAO=1.;\n' + NOISE).replace('#include <map_fragment>', frag)
      .replace('#include <aomap_fragment>', `float ao=vC.x*gAO;float inb=smoothstep(uSC.z,uSC.z-22.,length(vW.xz-uSC.xy));float cs=uBaked*smoothstep(.50,.62,fb((vW.xz+vW.y*vec2(1.2,-1.24))*.0052+uTime*vec2(.004,.0016)+vec2(2.3,.4)));
        float bs=mix(1.,vC.y,uBaked);
#ifdef USE_MAP
 inb*=.25;
#endif
 reflectedLight.directSpecular*=.22;reflectedLight.directDiffuse*=(1.-.62*cs)*mix(bs,1.,inb)*mix(.72,1.,gAO);reflectedLight.indirectDiffuse*=(ao*.84+.16)*1.42;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.10,.052,.026)*(1.-vC.x)*.9;reflectedLight.indirectSpecular*=ao;`);
  };
  const rock = new THREE.MeshStandardMaterial({ map: T.cd, normalMap: T.cn, roughness: .93, envMapIntensity: 0 }); rock.normalScale.set(1.35, 1.35);
  rock.onBeforeCompile = sh => common(sh, `
 float brk=smoothstep(.42,.58,fb(vec2(vUv.x*.31,vW.y*.021)+4.));
 vec3 a=texture2D(map,vUv).rgb,b=texture2D(map,vUv*vec2(.43,.47)+vec2(.37,.21)).rgb;vec3 t=mix(a,b,brk*.75);
 float dist=length(vViewPosition);t=mix(t,t*(.62+.9*texture2D(map,vUv*3.7).g),smoothstep(70.,10.,dist)*.55);
 vec3 s=texture2D(uStrata,vec2((vW.y+1.1*fb(vW.xz*.02)*3.)/150.,.5)).rgb*1.417;t*=mix(vec3(1.),pow(s,vec3(1.25)),.95);
 float stain=smoothstep(.56,.80,fb(vec2(vUv.x*5.2,vW.y*.028)))*smoothstep(.35,.6,fb(vec2(vUv.x*.8+9.,vW.y*.05)));t*=mix(vec3(1.),vec3(.44,.37,.38),stain*.62);
 float ap=vC.z;if(ap>.01){vec3 g=texture2D(uG,vW.xz/6.3).rgb*vec3(.84,.60,.45);g*=.78+.5*fb(vW.xz*.35);float jn=smoothstep(.03,.0,abs(fract(fb(vW.xz*.09)*5.)-.5));g*=1.-.45*jn;t=mix(t,g,ap);}
 t=pow(t,vec3(1.18))*vec3(.92,.80,.74);t=mix(vec3(dot(t,vec3(.35,.5,.15))),t,.86);diffuseColor.rgb*=t;`);
  // every piece of ground: rock and sand where nobody mows, and the golf where the distances say
  const turf = new THREE.MeshStandardMaterial({ roughness: .96, envMapIntensity: 0 });
  turf.onBeforeCompile = sh => { common(sh, `
 vec2 p=vec2(vW.x,-vW.z);vec4 m=vec4(0.);vec2 q1=(p-uMB.xy)/uMB.zw;if(q1.x>.004&&q1.x<.996&&q1.y>.004&&q1.y<.996)m=texture2D(uM,q1);else m=texture2D(uM2,(p-uMB2.xy)/uMB2.zw);m=(.5-m)*16.;
 float fF=m.r,fG=m.g,fB=m.b,fW=m.a;
 float dist=length(vViewPosition),n1=fb(p*.16),n2=fb(p*1.3),aa=max(fwidth(p.x)+fwidth(p.y),.05)*.6;
 float near1=smoothstep(60.,8.,dist);
 vec3 g=texture2D(uG,p/7.3).rgb;vec3 g2=texture2D(uG,p/31.+.3).rgb;vec3 nat=mix(g,g2,.45)*vec3(.80,.60,.47)*(.60+.62*fb(p*.05+3.));
 nat=mix(nat,nat*vec3(.80,.60,.50),smoothstep(.42,.74,fb(p*.013+8.))*.5);
 float sl=1.-normalize(vWN).y;nat=mix(nat,nat*vec3(.78,.58,.48),smoothstep(.04,.22,sl));
 vec3 wn0=normalize(vWN);vec3 cl=texture2D(uCl,vec2(abs(wn0.x)>abs(wn0.z)?vW.z:vW.x,vW.y)/17.).rgb*texture2D(uStrata,vec2((vW.y+1.1*fb(vW.xz*.02)*3.)/150.,.5)).rgb*1.3;nat=mix(nat,pow(cl,vec3(1.1))*vec3(.95,.82,.76),smoothstep(.16,.36,sl));
 float dry=smoothstep(.50,.68,fb(p*.11+2.)+.12*n2)*smoothstep(.16,.05,sl);nat=mix(nat,nat*vec3(.62,.56,.52),smoothstep(3.,.6,vW.y)*smoothstep(.5,.1,sl));float ban=smoothstep(7.5,2.2,vW.y)*smoothstep(-.3,.8,vW.y)*smoothstep(.34,.6,fb(p*.06)+.08);nat=mix(nat,vec3(.085,.115,.034)*(.6+.8*fb(p*.7)),ban*.85);nat=mix(nat,vec3(.25,.20,.085)*(.65+.7*texture2D(uT,p/2.3).g),dry*.40);
 float tA=texture2D(uT,p/1.7).g,tB=texture2D(uT,p/.43+.3).g,tC=texture2D(uT,p/9.1).g;float tD=texture2D(uT,p/.21+.6).g;float vn1=smoothstep(14.,2.,dist);float blade=mix(1.,.30+tB*1.4,near1)*mix(1.,.40+tD*1.2,vn1)*mix(1.,.62+tA*.76,smoothstep(160.,20.,dist))*(.86+.28*tC);
 vec3 rough=vec3(.046,.082,.014)*(.45+1.1*tA)*(.8+.45*n1)*mix(1.,.55+tB*.9,near1);rough=mix(rough,vec3(.12,.115,.035)*(.5+tA),smoothstep(.5,.75,fb(p*.23+5.))*.35);
 float mow=smoothstep(-.12,.12,sin((p.x*.86+p.y*.5)*3.14159/6.2)),mow2=smoothstep(-.1,.1,sin((p.x*-.7+p.y*.72)*3.14159/6.2));
 vec3 fair=mix(vec3(.050,.112,.018),vec3(.074,.150,.024),mow)*mix(.96,1.04,mow2)*blade*(.90+.2*n1);
 vec3 grn=mix(vec3(.088,.180,.034),vec3(.100,.198,.040),smoothstep(-.1,.1,sin(p.x*3.14159/1.5)))*(.93+.14*tA)*mix(1.,.62+tB*.76,near1)*mix(1.,.50+tD*1.0,vn1);
 vec3 coll=vec3(.082,.152,.022)*blade;
 float tEdge=min(fF-5.4,fG-6.4)+2.4*(fb(p*.42)-.5)*2.+.8*(n2-.5);
 vec3 c=nat;float w=smoothstep(.55,-.55,tEdge);c=mix(c,rough,w);gAO=1.;
 vec3 sand=vec3(.44,.31,.19)*(.86+.28*fb(p*2.2))*(.94+.08*sin((p.x*.6+p.y)*16.)*near1);
 float wE=fW+.7*(n2-.5),ws=smoothstep(aa+.12,-aa-.12,wE);vec3 wash=mix(vec3(.40,.275,.165),vec3(.31,.20,.12),smoothstep(.35,.7,fb(p*.35)))*(.72+.55*texture2D(uG,p/3.4).g/.5*.5+.2*n2)*(.93+.10*sin(p.x*.7-p.y*2.1+4.*fb(p*.2))*smoothstep(90.,20.,dist));c*=1.-.25*smoothstep(.7,.0,wE)*(1.-ws);c=mix(c,wash,ws);
 float cut=smoothstep(aa,-aa,fF);c=mix(c,fair,cut);c*=1.-.30*smoothstep(.55,0.,abs(fF-.28))*(1.-cut)*w;       // the step down from rough to fairway
 float ap=smoothstep(aa,-aa,fG-2.6);c=mix(c,coll,ap);float gr=smoothstep(aa,-aa,fG);c=mix(c,grn,gr);c*=1.-.18*smoothstep(.3,0.,abs(fG-.12));
 float bk=smoothstep(aa,-aa,fB);
 c=mix(c,vec3(.022,.04,.008),smoothstep(.62,.12,fB)*(1.-bk)*.85);c=mix(c,sand,bk);gAO*=mix(1.,.45,smoothstep(-.9,.05,fB)*bk);
 diffuseColor.rgb*=c;float isN=max(1.-w,ws)*(1.-cut)*(1.-ap)*(1.-bk);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `{vec3 k=(texture2D(uGN,p/7.3).xyz*2.-1.)*isN*1.1+(vec3(tA,tB,0.)-.5)*vec3(.55,.55,0.)*w*near1*(1.-.8*gr)*(1.-bk)*(1.-ws);vec3 wn=uRot*normalize(vec3(k.x,1.6,-k.y));vec3 vn3=normalize((viewMatrix*vec4(wn,0.)).xyz);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);normal=normalize(normal+vn3-up);}`); };
  const water = new THREE.MeshStandardMaterial({ color: raw(0x0d1a17), roughness: .1, metalness: 0, envMapIntensity: .42 });
  water.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uN: { value: nT }, uTime, uRot, uRv: { value: S.river }, uRb: { value: new THREE.Vector4(L.river.x0, L.river.y0, L.river.nx * L.river.cell, L.river.ny * L.river.cell) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime;uniform mat3 uRot;uniform sampler2D uRv;uniform vec4 uRb;varying vec3 vW;float gFo;\n' + NOISE)
      .replace('#include <map_fragment>', `{vec2 p=vec2(vW.x,-vW.z);float d=texture2D(uRv,(p-uRb.xy)/uRb.zw).r*51.;                       // metres from the middle of the river
 float sl=smoothstep(95.,30.,length(p-vec2(752.,190.)));                                                                // the slide: boulders in the stream
 float n=fb(p*.9+vec2(uTime*.35,-uTime*.22)),n0=fb(p*.055+3.);float rap=max(smoothstep(.56,.68,n0),sl);
 gFo=smoothstep(9.8,12.6,d+2.6*(n-.5))*.42*smoothstep(.46,.66,n+.10*rap)+rap*smoothstep(.58,.76,n+.12*sl)*mix(.42,.85,sl);gFo=clamp(gFo,0.,1.)*smoothstep(15.5,14.,d);
 float deep=smoothstep(12.,5.,d);diffuseColor.rgb=mix(mix(vec3(.085,.075,.042),vec3(.012,.034,.030),deep),vec3(.62,.66,.64),gFo);}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.8,gFo);')
      .replace('#include <normal_fragment_maps>', `{vec2 q=vW.xz;float e=.35;vec2 a=q*.32+uTime*.16,b=q*.9-uTime*.22;float h0=vn(a)+.4*vn(b),hx=vn(a+vec2(e*.32,0.))+.4*vn(b+vec2(e*.9,0.)),hz=vn(a+vec2(0.,e*.32))+.4*vn(b+vec2(0.,e*.9));normal=normalize(normal+(viewMatrix*vec4(uRot*vec3((h0-hx)*.8,0.,(h0-hz)*.8),0.)).xyz);}`);
  };
  dome = new THREE.Mesh(new THREE.SphereGeometry(8000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { t: { value: T.sky }, rot: { value: .17 }, hz: U.hz, tint: U.tint, grey: U.grey }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D t;uniform float rot,grey;uniform vec3 hz,tint;varying vec3 d;void main(){vec3 n=normalize(d);float u=fract(atan(n.x,-n.z)/6.28318+rot),v=acos(clamp(n.y,-1.,1.))/3.14159*2048./1100.;vec4 q=textureGrad(t,vec2(u,1.-min(v,.93)),vec2(.0004,0.),vec2(0.,.0009));vec3 c=q.rgb;float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,1.12)*vec3(.86,1.03,1.02);c=mix(c,vec3(.60,.71,.86),smoothstep(.10,-.01,n.y)*.8);c=mix(c,vec3(.55+.25*g),grey)*tint;gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);}` }));
  dome.renderOrder = -5; dome.frustumCulled = false; dome.geometry.userData.keep = true;
  if (R0) { const e = new THREE.Scene(), d2 = new THREE.Mesh(dome.geometry, dome.material); e.add(d2); const pm = new THREE.PMREMGenerator(R0); water.envMap = pm.fromScene(e, 0, 1, 9000).texture; pm.dispose(); }
  // cards lit from above, not by the way each card happens to face
  const flat = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;'); }; return m; };
  const card = (map, color, a) => flat(new THREE.MeshStandardMaterial({ map, alphaTest: a, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0, color: raw(color) }));
  M = { rock, turf, water, shrub: card(T.shr, 0xa49c76, .42), tree: card(T.shr, 0x5d7c33, .42), tuft: card(T.tuf, 0xd8cda0, .35),
    cardDepth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: T.shr, alphaTest: .42 }), boulder: [0, 1, 2].map(k => { const d = S.bt[k * 2], n = S.bt[k * 2 + 1]; d.flipY = n.flipY = false; d.needsUpdate = n.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: d, normalMap: n, roughness: .95, envMapIntensity: 0, color: raw(0xf0bd98) }); }) };
}

/* ---------- geometry from the files ---------- */
// a grid of points (columns along the wall, rows down it) to positions, normals, texture coordinates and light
function unpack(F, c) {
  const k = c.n * c.m, q = view(F, Int16Array, c.o, k * 3), P = new Float32Array(k * 3);
  for (let a = 0; a < 3; a++) for (let j = 0; j < c.m; j++) { let v = 0; for (let i = 0; i < c.n; i++) { const p = i * c.m + j; v = (v + q[a * k + p]) & 0xffff; P[p * 3 + a] = v * .02 + c.p[a]; } }
  return P;
}
function normals(P, n, m, flip, out, o) {
  for (let i = 0; i < n; i++) { const i0 = Math.max(0, i - 1) * m, i1 = Math.min(n - 1, i + 1) * m; for (let j = 0; j < m; j++) {
    const a = (i0 + j) * 3, b = (i1 + j) * 3, c = (i * m + Math.max(0, j - 1)) * 3, d = (i * m + Math.min(m - 1, j + 1)) * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2];
    let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = (flip ? -1 : 1) / (Math.hypot(x, y, z) || 1), p = (o + i * m + j) * 4; out[p] = x * l * 127; out[p + 1] = y * l * 127; out[p + 2] = z * l * 127;
  } }
}
// walls and arches near one another and equally fine go in one mesh
function buildWalls(F, group) {
  const bins = new Map();
  for (const c of [...F.head.chunks, ...F.head.arches]) { const key = `${c.l ?? 0}:${Math.round(c.p[0] / (c.l === 2 ? 900 : 340))}:${Math.round(c.p[2] / (c.l === 2 ? 900 : 340))}`; if (!bins.has(key)) bins.set(key, []); bins.get(key).push(c); }
  for (const [key, L] of bins) {
    let nv = 0, ni = 0; for (const c of L) { nv += c.n * c.m; ni += (c.n - 1) * (c.m - 1) * 6; }
    const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Float32Array(nv * 2), aC = new Uint8Array(nv * 4), I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni); let o = 0, t = 0;
    for (const c of L) {
      const k = c.n * c.m, P = unpack(F, c), a = view(F, Uint8Array, c.a, k * 2); pos.set(P, o * 3);
      // baked in x, y north, up: mirrored into z south, so the winding turns
      if (c.uv === undefined) {
        normals(P, c.n, c.m, !c.f, nor, o); const cap = [255, 255, 255, 204, 77], cum = [0, 0, 0, 0, 0, 0]; for (let j = 4; j >= 0; j--) cum[j] = cum[j + 1] + (j === 0 ? 0 : Math.abs(c.i[j] - c.i[j - 1]));
        for (let i = 0, p = 0; i < c.n; i++) for (let j = 0; j < c.m; j++, p++) { const q = o + p; uv[q * 2] = (c.s + i * c.ds) / TS; uv[q * 2 + 1] = j < 5 ? P[(i * c.m + 5) * 3 + 1] / TS + cum[j] / TS * .9 : P[p * 3 + 1] / TS; aC[q * 4] = a[p]; aC[q * 4 + 1] = a[k + p]; aC[q * 4 + 2] = j < 5 ? cap[j] : 0; aC[q * 4 + 3] = 255; }
      } else {
        const w = view(F, Int16Array, c.uv, k * 2); normals(P, c.n, c.m, false, nor, o);
        let s = 0; const mx = c.p[0]; for (let p = 0; p < k; p += 7) { const cx = P[(Math.floor(p / c.m) * c.m + (c.m >> 1)) * 3 + 1]; s += (P[p * 3 + 1] - cx) * nor[(o + p) * 4 + 1]; } if (s < 0) for (let p = o * 4; p < (o + k) * 4; p++) nor[p] = -nor[p];
        for (let p = 0; p < k; p++) { const q = o + p; uv[q * 2] = w[p] / 1000; uv[q * 2 + 1] = w[k + p] / 1000; aC[q * 4] = a[p]; aC[q * 4 + 1] = 255; aC[q * 4 + 2] = a[k + p]; aC[q * 4 + 3] = 255; }
      }
      // wind the faces the way the normals point
      let vote = 0; const tri = (A, B, C) => { const ax = P[B * 3] - P[A * 3], ay = P[B * 3 + 1] - P[A * 3 + 1], az = P[B * 3 + 2] - P[A * 3 + 2], bx = P[C * 3] - P[A * 3], by = P[C * 3 + 1] - P[A * 3 + 1], bz = P[C * 3 + 2] - P[A * 3 + 2]; return (ay * bz - az * by) * nor[(o + A) * 4] + (az * bx - ax * bz) * nor[(o + A) * 4 + 1] + (ax * by - ay * bx) * nor[(o + A) * 4 + 2]; };
      for (let i = 0; i < c.n - 1; i += 2) for (let j = 5; j < c.m - 1; j += 3) vote += Math.sign(tri(i * c.m + j, i * c.m + j + 1, (i + 1) * c.m + j));
      for (let i = 0; i < c.n - 1; i++) for (let j = 0; j < c.m - 1; j++) { const A = o + i * c.m + j, B = A + 1, C = A + c.m, D = C + 1; if (vote >= 0) { I[t++] = A; I[t++] = B; I[t++] = C; I[t++] = B; I[t++] = D; I[t++] = C; } else { I[t++] = A; I[t++] = C; I[t++] = B; I[t++] = B; I[t++] = C; I[t++] = D; } }
      o += k;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aC', new THREE.BufferAttribute(aC, 4, true)); g.setIndex(new THREE.BufferAttribute(I, 1));
    const q = new THREE.Mesh(g, M.rock); q.castShadow = key[0] !== '2'; q.receiveShadow = true; q.name = 'wall' + key[0]; group.add(q);
  }
}
const mesh = (P, N, C, I, name) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setIndex(I); const q = new THREE.Mesh(g, M.turf); q.receiveShadow = true; q.name = name; return q; };
const inField = (F, x, z, m) => x > F.x0 + m && x < F.x0 + (F.nx - 1) * F.cell - m && z > F.z0 + m && z < F.z0 + (F.nz - 1) * F.cell - m;
function buildFar(S, F, h, fr, group) {   // the canyon outside the hole's own ground, off the 5 m map
  const { L, H, reg } = S, FD = h.field, parts = new Map();
  for (const [tx, ty, st] of F.head.tiles) { const key = `${Math.floor(tx / 80)}:${Math.floor(ty / 80)}`; if (!parts.has(key)) parts.set(key, { P: [], N: [], C: [], I: [] }); const G = parts.get(key), n = 16 / st, b = G.P.length / 3, bad = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const u = Math.min(L.nx - 1, tx + i * st), v = Math.min(L.ny - 1, ty + j * st), k = v * L.nx + u, x = L.x0 + u * L.cell, y = L.y0 + v * L.cell, [lx, lz] = fr.to(x, -y), inn = inField(FD, lx, lz, 5);
      const kk = inn ? Math.round((lz - FD.z0) / FD.cell) * FD.nx + Math.round((lx - FD.x0) / FD.cell) : -1, own = inn && !Number.isNaN(FD.h[kk]);
      const a = H[k - (u > 0 ? 1 : 0)], c = H[k + (u < L.nx - 1 ? 1 : 0)], d = H[k - (v > 0 ? L.nx : 0)], e = H[k + (v < L.ny - 1 ? L.nx : 0)], gx = Math.max(-1.5, Math.min(1.5, (c - a) / 10)), gz = Math.max(-1.5, Math.min(1.5, (e - d) / 10)), l = Math.hypot(gx, 1, gz);
      const dn = own || (inField(FD, lx, lz, -8) && !inn) ? .5 : 0; G.P.push(x, H[k] > .06 ? Math.max(.06, H[k] - dn) : H[k] - dn, -y); G.N.push(-gx / l, 1 / l, gz / l); G.C.push(S.sky8[k], S.sun8[k], 0, 255); bad.push(own ? 100 + reg[k] : reg[k]);
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const A = j * (n + 1) + i, B = A + 1, C = A + n + 1, D = C + 1, r = [bad[A], bad[B], bad[C], bad[D]]; if (r.every(v => v >= 100)) continue; { const q = r.map(v => v % 100); if (q.some(v => v !== q[0])) { const ys = [A, B, C, D].map(v => G.P[(b + v) * 3 + 1]), lo = Math.min(...ys); if (Math.max(...ys) - lo > 3) { if (st === 1 || r.some(v => v >= 100)) continue; const e = G.P.length / 3, f = ys.indexOf(lo); [A, B, C, D].forEach((v, n) => { G.P.push(G.P[(b + v) * 3], Math.min(ys[n], lo + 2), G.P[(b + v) * 3 + 2]); G.N.push(0, 1, 0); const w = b + [A, B, C, D][f]; G.C.push(G.C[w * 4], G.C[w * 4 + 1], 0, 255); }); G.I.push(e, e + 1, e + 2, e + 1, e + 3, e + 2); continue; } } } G.I.push(b + A, b + B, b + C, b + B, b + D, b + C); } }
  for (const G of parts.values()) if (G.I.length) group.add(mesh(G.P, G.N, G.C, G.I, 'far'));
}
function buildGround(h, T, F, fr, group) {   // the hole's own ground: the field the ball is played on, fine where it is mown
  const D = h.field, Lt = F.head.light, lt = view(F, Uint8Array, Lt.o, Lt.nx * Lt.nz * 2), nx = D.nx, nz = D.nz, Y = new Float32Array(nx * nz), reg = D.mDec || (D.mDec = Uint8Array.from(atob(D.m), c => c.charCodeAt(0)));
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const y = T.groundAt(D.x0 + i * D.cell, D.z0 + j * D.cell); Y[k] = y === null ? NaN : y; }
  const mown = c => { const n = D.codes[c]; return n !== 'desert' && n !== 'void' && n !== 'water'; }, B = 8, bx = Math.ceil((nx - 1) / B), bz = Math.ceil((nz - 1) / B), st = new Uint8Array(bx * bz).fill(4), L = [...h.line, ...Object.values(h.tees)];
  const near = (x, z) => { let m = 1e9; for (let i = 1; i < h.line.length; i++) { const [ax, az] = h.line[i - 1], [cx, cz] = h.line[i], ex = cx - ax, ez = cz - az, t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))); m = Math.min(m, Math.hypot(x - ax - ex * t, z - az - ez * t)); } for (const [ax, az] of L) m = Math.min(m, Math.hypot(x - ax, z - az)); return m; };
  for (let v = 0; v < bz; v++) for (let u = 0; u < bx; u++) { let g = false, r0 = -1, x = false; for (let j = v * B; j <= Math.min(nz - 1, v * B + B); j++) for (let i = u * B; i <= Math.min(nx - 1, u * B + B); i++) { const k = j * nx + i; if (mown(D.s[k])) g = true; const r = Number.isNaN(Y[k]) ? 99 : reg[k]; if (r0 < 0) r0 = r; else if (r !== r0) x = true; }
    const d = near(D.x0 + (u + .5) * B * D.cell, D.z0 + (v + .5) * B * D.cell); st[v * bx + u] = g || d < 24 || x ? 1 : d < 80 ? 2 : 4; }
  const G0 = 6; for (let V = 0; V < bz; V += G0) for (let W = 0; W < bx; W += G0) {
    const P = [], N = [], C = [], I = [];
    for (let v = V; v < Math.min(bz, V + G0); v++) for (let u = W; u < Math.min(bx, W + G0); u++) {
      const s = st[v * bx + u], n = B / s, b = P.length / 3, sk = [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([a, c]) => { const q = (v + c) * bx + u + a; return u + a >= 0 && u + a < bx && v + c >= 0 && v + c < bz && st[q] !== s; }), ks = [];
      const put = (i, j, dy) => { const ii = Math.min(nx - 1, i), jj = Math.min(nz - 1, j), k = jj * nx + ii, x = D.x0 + ii * D.cell, z = D.z0 + jj * D.cell, y = Y[k], g = (a, c) => { const q = Math.max(0, Math.min(nz - 1, jj + c)) * nx + Math.max(0, Math.min(nx - 1, ii + a)); return reg[q] === reg[k] && !Number.isNaN(Y[q]) ? Y[q] : y; };
        const gx = (g(1, 0) - g(-1, 0)) / (2 * D.cell), gz = (g(0, 1) - g(0, -1)) / (2 * D.cell), l = Math.hypot(gx, 1, gz), [X, Zz] = fr.from(x, z), [ax, az] = fr.dirFrom(-gx / l, -gz / l), q = Math.min(Lt.nz - 1, Math.round(jj / 2)) * Lt.nx + Math.min(Lt.nx - 1, Math.round(ii / 2));
        P.push(X, (Number.isNaN(y) ? 0 : y) + fr.base - dy, Zz); N.push(ax, 1 / l, az); C.push(lt[q], lt[Lt.nx * Lt.nz + q], 0, 255); return k; };
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) ks.push(put(u * B + i * s, v * B + j * s, 0));
      const quad = (a, c, d, e) => { const r = [a, c, d, e].map(q => (Number.isNaN(Y[ks[q]]) ? 99 : reg[ks[q]])); if (r.includes(99)) return false; if (r.some(q => q !== r[0])) { const y = [a, c, d, e].map(q => Y[ks[q]]); if (Math.max(...y) - Math.min(...y) > 2.4) return false; } return true; };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, c = a + 1, d = a + n + 1, e = d + 1; if (quad(a, c, d, e)) I.push(b + a, b + d, b + c, b + c, b + d, b + e); }
      // where a finer or coarser patch meets this one, a short skirt closes the hairline between them
      const edge = (f, side) => { if (!sk[side]) return; let p0 = -1, k0 = 0; for (let t = 0; t <= n; t++) { const [i, j] = f(t), top = j * (n + 1) + i, k = ks[top], lo = P.length / 3; put(u * B + i * s, v * B + j * s, .7); if (t && !Number.isNaN(Y[k]) && !Number.isNaN(Y[k0]) && Math.abs(Y[k] - Y[k0]) < 2.4) I.push(b + p0, b + top, lo, b + p0, lo, lo - 1, b + p0, lo, b + top, b + p0, lo - 1, lo); p0 = top; k0 = k; } };
      edge(t => [t, 0], 0); edge(t => [t, n], 1); edge(t => [0, t], 2); edge(t => [n, t], 3);
    }
    if (I.length) { const q = mesh(P, N, C, I, 'ground'); q.castShadow = true; group.add(q); }
  }
}
// flat cards for scrub, grass and trees; scanned stones
const bill = (quads, u0, u1, v0, v1, asp = 1) => { const P = [], V = [], N = [], I = []; for (let k = 0; k < quads; k++) { const a = k / quads * Math.PI, c = Math.cos(a) * asp / 2, s = Math.sin(a) * asp / 2, b = P.length / 3; P.push(-c, 0, -s, c, 0, s, -c, 1, -s, c, 1, s); V.push(u0, v0, u1, v0, u0, v1, u1, v1); for (let q = 0; q < 4; q++) N.push((q % 2 ? c : -c) * .9, q < 2 ? .75 : 1.1, (q % 2 ? s : -s) * .9); I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.userData.keep = true; return g; };
let CARDS = null;
function cards(S) {
  return CARDS ||= { shrub: [...Array(8)].map((_, k) => bill(3, (k % 4) / 4, (k % 4) / 4 + .25, k < 4 ? .5 : 0, (k < 4 ? .5 : 0) + .498, 1)), tree: [...Array(8)].map((_, k) => bill(4, (k % 4) / 4, (k % 4) / 4 + .25, k < 4 ? .5 : 0, (k < 4 ? .5 : 0) + .498, 1.15)), tuft: [...Array(4)].map((_, k) => bill(2, k / 4 + .002, k / 4 + .248, 0, .99, 1.5)),
    rock: ['03', '04', '06', '03l', '04l', '06l'].map(k => { const b = S.boul[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setIndex(b.i); g.userData.keep = true; return g; }) };
}
function plant(S, F, group, coarse) {
  const D = new THREE.Object3D(), col = new THREE.Color(), K = cards(S);
  for (const [kind, sx, sy, mats, cast] of [['shrub', 1.12, 1, () => M.shrub, true], ['tree', 1, 1, () => M.tree, true], ['tuft', .62, .62, () => M.tuft, false], ['rock', 1, 1, k => M.boulder[k % 3], true]]) {
    const Q = F.head.props[kind], n = Q.n, q = view(F, Uint16Array, Q.o, n * 6), by = K[kind].map(() => []);
    for (let i = 0; i < n; i++) { if (kind === 'tuft' && coarse && i % 2) continue; by[kind === 'rock' ? q[5 * n + i] % 3 + (q[3 * n + i] < 2000 ? 3 : 0) : q[5 * n + i] % by.length].push(i); }
    by.forEach((L, k) => { if (!L.length) return; const m = new THREE.InstancedMesh(K[kind][k], mats(k), L.length); L.forEach((i, t) => { const s = q[3 * n + i] / 1000; D.position.set(Q.p[0] + q[i] / 20, Q.p[1] + q[n + i] / 50, -(Q.p[2] + q[2 * n + i] / 20)); D.rotation.set(0, q[4 * n + i] / 1000, 0); D.scale.set(s * sx, s * sy, s * sx); D.updateMatrix(); m.setMatrixAt(t, D.matrix); m.setColorAt(t, col.setHSL(.12, .12, .80 + .18 * ((t * 37 % 19) / 19), THREE.LinearSRGBColorSpace)); });
      m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.name = kind; if (kind === 'shrub' || kind === 'tree') m.customDepthMaterial = M.cardDepth; group.add(m); });
  }
}
// far ridgelines: three rings of stepped mesas, one geometry kept for every hole
let RIDGE = null;
function ridges(group) {
  RIDGE ||= (() => { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, tb = Array.from({ length: 512 }, r), v = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return tb[i & 511] * (1 - u) + tb[(i + 1) & 511] * u; }, P = [], V = [], C = [], I = [];
    for (const [rad, H, , sd] of [[2300, 190, 60, 0], [3200, 330, 120, 31], [4700, 560, 210, 77]]) { const N = 420, rows = [[0, .0], [.26, .09], [.30, .15], [.52, .18], [.57, .25], [.93, .29], [1, .31], [1, .6]], b0 = P.length / 3;
      for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, ii = (i % N) * 2, q = v(ii * .055 + sd) * .70 + v(ii * .19 + sd) * .30, top = H * (.34 + Math.floor(Math.max(0, q - .18) * 7) / 7 * 1.15 + .02 * v(ii * 1.3)), bay = (v(ii * .3 + sd + 9) - .5) * rad * .10 + (v(ii * .8 + sd) - .5) * rad * .018; for (const [t, o] of rows) { const d = rad + bay + o * H * 1.1 + (v(ii * 1.9 + t * 13 + sd) - .5) * rad * .012; P.push(1150 + Math.cos(a) * d, -50 + (top + 50) * t, -760 + Math.sin(a) * d); V.push(a * rad / 60, (-50 + (top + 50) * t) / 42); C.push(217, 255, t === 1 && o > .4 ? 153 : 0, 255); } }
      const w = rows.length; for (let i = 0; i < N; i++) for (let j = 0; j < w - 1; j++) { const A = b0 + i * w + j; I.push(A, A + w, A + 1, A + 1, A + w, A + w + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(V, 2)); g.setAttribute('aC', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setIndex(I); g.computeVertexNormals();
    const n = g.attributes.normal; let dot = 0; for (let i = 0; i < n.count; i += 7) dot += n.getX(i) * (1150 - P[i * 3]) + n.getZ(i) * (-760 - P[i * 3 + 2]); if (dot < 0) { for (let i = 0; i < n.count * 3; i++) n.array[i] *= -1; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); } g.userData.keep = true; return g; })();
  const m = new THREE.Mesh(RIDGE, M.rock); m.frustumCulled = false; m.name = 'ridge'; group.add(m);
  const f = new THREE.Mesh(new THREE.RingGeometry(1150, 5200, 64, 3).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: raw(0x5a3018) })); f.position.set(1150, 58, -760); f.name = 'plain'; group.add(f);
}
function merged() {   // plain parts painted by vertex colour, one mesh
  const P = [], N = [], C = [], I = [], c = new THREE.Color(), nm = new THREE.Matrix3();
  return { add(g, m, color) { const b = P.length / 3, p = g.attributes.position, n = g.attributes.normal, v = new THREE.Vector3(); nm.getNormalMatrix(m); c.copy(raw(color)); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } const q = g.index; for (let i = 0; i < q.count; i++) I.push(b + q.getX(i)); g.dispose(); },
    mesh() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, envMapIntensity: .1 })); m.castShadow = m.receiveShadow = true; return m; } };
}
function built(S, h, group) {   // the lodge, the trestle and its train, and the flags of the other greens
  const L = S.L, B = merged(), O = new THREE.Object3D(), box = (w, y, d, m, c) => B.add(new THREE.BoxGeometry(w, y, d), m, c), up = new THREE.Vector3(0, 1, 0);
  { const g = new THREE.Object3D(); g.position.set(...L.lodge.pos); g.rotation.y = L.lodge.rot; g.updateMatrix(); const bx = (w, y, d, x, Y, z, c) => { O.position.set(x, Y, z); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); box(w, y, d, g.matrix.clone().multiply(O.matrix), c); }, st = 0xa98262, wd = 0x4a2e1c, rf = 0x6b4630, gl = 0x26333a;
    bx(26, 7, 11, 0, 1.5, 0, st); bx(27.5, .7, 15, 0, 5.3, .8, rf); bx(12, 6, 12, -15, 3.4, -1, st); bx(14.5, .7, 15, -15, 6.7, -.4, rf); bx(4, 11, 4, 7, 4.5, -3, st); bx(20, 2.6, .3, 2, 3, 5.6, gl); bx(8, 2.4, .3, -15, 4.4, 5.1, gl); bx(30, .6, 7, 1, -1.2, 9, wd); for (let i = -6; i <= 8; i += 3.5) bx(.4, 6.5, .4, i, 2, 7.6, wd); }
  { const T = L.trestle, a = new THREE.Vector3(...T.a), b = new THREE.Vector3(...T.b), d = b.clone().sub(a), len = d.length(), ry = Math.atan2(d.x, d.z), side = new THREE.Vector3(d.z, 0, -d.x).normalize(), wd = 0x5b3a26, dk = 0x2b2523;
    const bar = (p, q, w, c) => { const v = q.clone().sub(p); O.position.copy(p).addScaledVector(v, .5); O.quaternion.setFromUnitVectors(up, v.clone().normalize()); O.scale.set(1, 1, 1); O.updateMatrix(); box(w, v.length(), w, O.matrix, c); }, on = (t, y, w, hh, l, c, off = 0) => { O.position.copy(a).addScaledVector(d, t).addScaledVector(side, off); O.position.y += y; O.rotation.set(0, ry, 0); O.scale.set(1, 1, 1); O.updateMatrix(); box(w, hh, l, O.matrix, c); };
    on(.5, 0, 5, .8, len + 16, wd); for (const s of [-1, 1]) on(.5, .55, .18, .25, len + 16, dk, s * .75);
    for (const l of T.legs) { const top = a.y - .4, hh = top - l[1]; if (hh < 4) continue; const V = (y, w) => new THREE.Vector3(l[0], y, l[2]).addScaledVector(side, w); for (const s of [-1, 1]) bar(V(l[1] - 1, s * (2 + hh * .13)), V(top, s * 1.8), .55, wd);
      for (let y = 8; y < hh; y += 11) { const w0 = 2 + (hh - y) * .13 + .2, w1 = 2 + Math.max(0, hh - y - 11) * .13; for (const s of [-1, 1]) bar(V(l[1] + y, s * w0 * .95), V(Math.min(top, l[1] + y + 11), -s * w1), .3, wd); bar(V(l[1] + y, w0), V(l[1] + y, -w0), .35, wd); } }
    const car = (t, l, c, hh = 2.7) => on(t, 1.3 + hh / 2, 3, hh, l, c); car(.30, 12, 0x7a2f22); car(.40, 12, 0x7a2f22); car(.50, 12, 0x7a2f22); car(.585, 6, 0x23211f, 2.2); car(.625, 3.2, 0x23211f, 3.8);
    O.position.copy(a).addScaledVector(d, .665); O.position.y += 2.9; O.rotation.set(0, ry, 0); O.updateMatrix(); B.add(new THREE.CylinderGeometry(1.25, 1.25, 8, 18).rotateX(Math.PI / 2), O.matrix, dk); O.position.copy(a).addScaledVector(d, .69); O.position.y += 5; O.rotation.set(0, 0, 0); O.updateMatrix(); B.add(new THREE.CylinderGeometry(.55, .35, 1.8, 12), O.matrix, dk); }
  L.greens.forEach((g, i) => { if (i === h.n - 1) return; O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); O.position.set(g[0], g[1] + 1.2, g[2]); O.updateMatrix(); B.add(new THREE.CylinderGeometry(.05, .05, 2.4, 5), O.matrix, 0xf6f2e6); O.position.set(g[0] + .5, g[1] + 2.1, g[2]); O.updateMatrix(); box(1, .6, .05, O.matrix, 0xf2c230); });
  group.add(B.mesh());
}

/* ---------- the hole ---------- */
let current = 0;
export function buildCanyon(h, T, { group, coarse, renderer, onReady }) {
  R0 = renderer; const id = ++current, a = h.frame.heading * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), X0 = h.frame.x, Z0 = -h.frame.y, base = h.frame.base;
  const fr = { base, to: (X, Z) => { const x = X - X0, z = Z - Z0; return [x * c + z * s, -x * s + z * c]; }, from: (x, z) => [X0 + x * c - z * s, Z0 + x * s + z * c], dirFrom: (x, z) => [x * c - z * s, x * s + z * c] };
  const world = new THREE.Group(); world.name = 'canyon'; world.rotation.y = a; { const [ox, oz] = fr.to(0, 0); world.position.set(ox, -base, oz); } group.add(world); world.updateMatrixWorld(true);
  uRot.value.set(c, 0, s, 0, 1, 0, -s, 0, c); FR = fr; SH.at = null;
  const N = h.n, ready = preload(N).then(([S, F]) => {
    if (id !== current) return;
    if (uMask.value) uMask.value.dispose(); const m = F.head.mask; uMask.value = maskTex(F, m); uMB.value.set(m.x0, m.y0, m.w, m.h);
    buildGround(h, T, F, fr, world); buildFar(S, F, h, fr, world); buildWalls(F, world); plant(S, F, world, coarse); ridges(world); built(S, h, world);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2560, 2330).rotateX(-Math.PI / 2), M.water); w.geometry.translate(1150, -.02, -765); w.receiveShadow = true; w.name = 'river'; world.add(w); world.updateMatrixWorld(true); SH.at = null;
    if (dome) { U.rot.value = 0; dome.rotation.y = a; group.parent?.add(dome); }
    window.__canyonReady = N; onReady?.(); setTimeout(() => { if (id === current) hole(N % 9 + 1).catch(() => {}); }, 4000);
  }).catch(e => { console.error('canyon', e); window.__canyonReady = -1; onReady?.(e); });
  window.__canyonReady = 0;
  return { trees: [], ready, anims: [(dt, clock) => { uTime.value = clock; }] };
}
let FR = null; const SH = { at: null };
export const BOX = 250;                                      // the sun's shadow box, half its width
// the sun's shadow: drawn when the ball has moved on, not every frame (nothing in the canyon moves)
export function shade(renderer, sun, focus, sunDir) {
  if (!FR) return; const g = SH.at; if (g && Math.hypot(g.x - focus.x, g.z - focus.z) < 45 && g.sun.distanceToSquared(sunDir) < 1e-6) return;
  SH.at = { x: focus.x, z: focus.z, sun: sunDir.clone() }; sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 700); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
  const [X, Z] = FR.from(focus.x, focus.z); uSC.value.set(X, Z, BOX - 6); renderer.shadowMap.needsUpdate = true;
}
// the round's time and weather: the photographed sky as it is in the morning, tinted for the rest
export function sky(time, weather) {
  uBaked.value = time === 'morning' ? 1 : 0; U.grey.value = weather === 'overcast' ? .9 : weather === 'haze' ? .35 : 0;
  U.tint.value.setRGB(...({ golden: [1.06, .84, .66], night: [.035, .05, .10] }[time] || [1, 1, 1])); if (dome) dome.visible = true;
}

/* ---------- the map and the lies ---------- */
const reg = (h, x, z) => { const D = h.field; if (!D.mDec) D.mDec = Uint8Array.from(atob(D.m), c => c.charCodeAt(0)); return D.mDec[Math.max(0, Math.min(D.nz - 1, Math.round((z - D.z0) / D.cell))) * D.nx + Math.max(0, Math.min(D.nx - 1, Math.round((x - D.x0) / D.cell)))]; };
export function mapPaint(T, h) {
  const C = { desert: '#a8714b', rough: '#4d6a2c', firstcut: '#5b7d34', fairway: '#6fa343', fringe: '#7cb24b', green: '#97d163', tee: '#8bbb58', sand: '#ecd3a2', waste: '#cfa673', water: '#2f6b73', void: '#4a2a1c' };
  return (x, z) => { const s = T.surfaceAt(x, z); if (s === 'desert') { const r = reg(h, x, z); return r >= 3 && r <= 6 ? '#6d3b26' : r === 2 ? '#8d6040' : C.desert; } return C[s] || C.rough; };
}
export const lieName = (h, x, z) => (reg(h, x, z) === 2 ? 'Canyon floor' : 'Native');
