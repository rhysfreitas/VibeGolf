// Cannon Duel, the hill forts: two stone forts across a valley on a clear afternoon (global THREE). Ported from the
// approved grey-box, tools/minigames/cannon-duel/scene.html: the land, the village, their fort piece by piece and your
// own gun deck keep the grey-box's layout and every piece its box; each piece is built standing and fallen, and the
// game switches them. Art pass 1 (16 December 2026, tools/minigames/cannon-duel/art-brief.md) is in duel-forts-art.js:
// the stone, roofs, timber and ivy, the clouds and their shadows, the valley's life, cloth that stirs, the lookouts.
//   const w = createDuelForts(container)
//   w.layout(setup)            build their fort at this player's size (cannon-duel-logic.js createSetup)
//   w.show(duel)               which of their pieces, and of yours, stand; their gun once the six are down
//   w.knock(i), w.mineHit(i)   the moment a piece of theirs, or of yours, comes down
//   w.pieceTop(i), w.theirGun(mask), w.minePos(i), w.animate(clock, dt, t)

import { createDuelStage, tex, hash, rng, RED, BLUE, GOLD, WOOD, DWOOD, IRON } from './duel-stage.js';
import { FORTS as F } from '../duel/scenes.js';
import { createFortsArt } from './duel-forts-art.js';

export function createDuelForts(container) {
  const st = createDuelStage(container, { fog: [0xc9dcea, 260, 2300] }), root = new THREE.Group(); st.scene.add(root);
  let S = root;                                             // where the helpers add things just now
  const { L, P, B, SMOKE, add, box, sph, cyl, beam, flag, banner, cannon, pile, barrel, memo, SG } = st.helpers(() => S);
  const rnd = rng(7), A = createFortsArt({ st, add, F, rnd }), TC = new THREE.Color();

// ---------- sky, sun, far mountains, clouds ----------
{const t=tex(16,512,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2f6fc0');g.addColorStop(0.45,'#6ea6dc');g.addColorStop(0.8,'#bcd8ee');g.addColorStop(1,'#e6eef2');c.fillStyle=g;c.fillRect(0,0,w,h);});
 add(new THREE.SphereGeometry(4200,24,16,0,Math.PI*2,0,Math.PI*0.62),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false,toneMapped:false}),0,-60,-300,false).receiveShadow=false;
 A.clouds(S);
 const mm=L(0x8a9bb0),sn=L(0xf2f5f8);for(let k=0;k<17;k++){const x=-2300+k*290+rnd()*120, z=-2300-rnd()*500, h=320+rnd()*330, r=420+rnd()*260;const o=add(new THREE.ConeGeometry(r,h,7),mm,x,h/2-40,z,false);o.rotation.y=rnd()*3;const c2=add(new THREE.ConeGeometry(r*0.3,h*0.3,7),sn,x,h*0.85-40+0.5,z,false);c2.rotation.y=o.rotation.y;}}


// ---------- the land: your hill, the valley and its river, their hill, the far slope ----------
const FIELDS=[[0.80,0.74,0.42],[0.47,0.63,0.30],[0.60,0.72,0.36],[0.56,0.44,0.28],[0.40,0.58,0.28],[0.86,0.80,0.50]];
function landColor(x,z,y,ny){
  const n=hash(Math.floor(x/7),Math.floor(z/7)); let c=[0.36+0.05*n,0.55+0.06*n,0.27+0.03*n];
  const rT=Math.hypot((x-F.HC.x)/F.HC.sx,z-F.HC.z), rO=Math.hypot(x/2.2,z-6), flat=y<F.VALLEY+3.2, far=z<-255;
  if((flat&&rT>95&&rO>88)||(far&&ny>0.955)){const a=0.5,u=x*Math.cos(a)+z*Math.sin(a),v=-x*Math.sin(a)+z*Math.cos(a),sx=far?64:38,sz=far?46:28,i=Math.floor(u/sx),j=Math.floor(v/sz),k=Math.floor(hash(i,j)*FIELDS.length);
    const e=Math.min(u/sx-i,1-(u/sx-i))*sx, e2=Math.min(v/sz-j,1-(v/sz-j))*sz; c=FIELDS[k].slice(); const st=(Math.floor((k%2?u:v)/3)%2)*0.035;c=c.map(q=>q-st); if(Math.min(e,e2)<1.6)c=[0.22,0.36,0.18];}
  if(far&&ny<=0.955&&ny>0.9){c=[0.30+0.05*n,0.47+0.05*n,0.25];}
  if(ny<0.86){const t=Math.min(1,(0.86-ny)/0.14);const rk=[0.60+0.06*n,0.55+0.05*n,0.47+0.04*n];c=c.map((q,i)=>q+(rk[i]-q)*t);}
  const dz=Math.abs(z-F.riverZ(x)); if(dz<9&&y<F.VALLEY+1)c=[0.62,0.58,0.44];
  return c;}
function land(w,d,nx,nz,cx,cz,lift=0){const g=new THREE.PlaneGeometry(w,d,nx,nz);g.rotateX(-Math.PI/2);const p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const x=p.getX(i)+cx,z=p.getZ(i)+cz,y=F.ground(x,z),e=2;const ny=1/Math.hypot(1,(F.ground(x+e,z)-F.ground(x-e,z))/(2*e),(F.ground(x,z+e)-F.ground(x,z-e))/(2*e));
    p.setXYZ(i,x,y+lift,z);g.attributes.uv.setXY(i,x/13,z/13);col.set(landColor(x,z,y,ny),i*3);}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();const m=add(g,A.landMat(),0,0,0,false);return m;}
land(760,640,304,256,0,-150);                       // 2.5 m cells round the two hills
{const g=land(5200,4200,208,168,0,-1300,-1.2);}     // the far country, 25 m cells
box(14000,1,14000,0x9dbb86,0,-31,-300,false);
// the river
{const pts=[];for(let x=-900;x<=900;x+=12)pts.push(x);const g=new THREE.BufferGeometry(),v=[],idx=[];pts.forEach((x,i)=>{const z=F.riverZ(x);v.push(x,F.VALLEY-0.55,z-8.5,x,F.VALLEY-0.55,z+8.5);if(i){const a=(i-1)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}});
 g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();add(g,P(0x4f8fbf,120,{specular:0xbfd8ee}),0,0,0,false);}


// ---------- stone ----------
const { sbox, sblock, scyl } = A;
function crenelRect(w,d,x,y,z,m,tint,par){const nx=Math.max(2,Math.round(w/(2*m))),nz=Math.max(2,Math.round(d/(2*m)));
  for(let i=0;i<nx;i++){const px=x-w/2+m/2+i*(w-m)/(nx-1);for(const s of [-1,1])sblock(m,m*1.1,m*0.7,tint,px,y+m*0.55,z+s*(d/2-m*0.35),true,par);}
  for(let i=1;i<nz-1;i++){const pz=z-d/2+m/2+i*(d-m)/(nz-1);for(const s of [-1,1])sblock(m*0.7,m*1.1,m,tint,x+s*(w/2-m*0.35),y+m*0.55,pz,true,par);}}
function crenelRing(r,x,y,z,m,tint,par,n=Math.max(8,Math.round(r*6.283/(2*m)))){for(let i=0;i<n;i++){const a=i/n*Math.PI*2;const o=sblock(m,m*1.1,m*0.7,tint,x+Math.sin(a)*(r-m*0.3),y+m*0.55,z+Math.cos(a)*(r-m*0.3),true,par);o.rotation.y=a;}}
const CORE=A.shade(new THREE.MeshLambertMaterial({color:0x8a7f6c}));
// a fallen piece: jagged stubs of its wall round a heap of core rubble, blocks thrown out, its roof and timbers lying by it
function rubble(p,tint){const round=/^(wb|eb|wt|et)$/.test(p.id),rr=p.w*(p.id[1]==='b'?0.5:0.44),x0=p.x,z0=-p.d,n=round?10:12;
  for(let k=0;k<n;k++){const a=(k+0.5)/n*Math.PI*2,front=Math.cos(a)>0.2;let hh=p.h*(0.07+0.2*rnd())*(front?0.55:1.5);if(p.id==='keep'&&front)hh=Math.min(hh,2.6);
    const ex=round?Math.sin(a)*rr*0.93:Math.max(-1,Math.min(1,Math.sin(a)*1.5))*p.w*0.38,ez=round?Math.cos(a)*rr*0.93:Math.max(-1,Math.min(1,Math.cos(a)*1.5))*p.dp*0.38;
    const o=sbox(round?6.283*rr/n*1.08:p.w*0.76/3.2,hh+2,1.7,x0+ex,p.gy+hh/2-1,z0+ez,tint);o.rotation.y=round?a:(Math.abs(Math.sin(a)*1.5)>=1?Math.PI/2:0);}
  const heap=add(SG,CORE,x0,p.gy+0.2,z0,true);heap.scale.set(rr*0.95,p.h*0.09+1.2,(round?rr:p.dp*0.42)*0.95);
  for(let i=0;i<24;i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*p.w*0.62,q=1.0+rnd()*2.2;const x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r*0.7*p.dp/p.w+2;const o=sblock(q,q*0.7,q*0.9,tint,x,F.ground(x,z)+q*0.25+Math.max(0,2.4-r*0.25),z);o.rotation.set(rnd(),rnd()*3,rnd());}
  if(/^(wt|et|gate)$/.test(p.id)){const rf=roof(p.w*0.34,p.h*0.17,RED,0,0,0),g=new THREE.Group(),sx=p.x<0?-1:1;const kids=S.children.splice(S.children.length-3,3);for(const c of kids){c.parent=null;g.add(c);}g.position.set(x0+sx*(rr+3),F.ground(x0+sx*(rr+3),z0+4)-0.6,z0+4);g.rotation.set(0.3,0,sx*-0.85);S.add(g);}
  for(let i=0;i<4;i++){const o=add(new THREE.BoxGeometry(0.4,0.4,4+rnd()*3),A.DARKM,x0+(rnd()-0.5)*p.w*0.7,p.gy+1.5+rnd()*2.5,z0+2+rnd()*3,true);o.rotation.set(rnd()*0.9-0.3,rnd()*3,rnd()*0.6);}
  for(let i=0;i<5;i++)sph(2.5+rnd()*2.5,SMOKE(0xd8d2c6,0.2),p.x+(rnd()-0.5)*p.w*0.7,p.gy+3+rnd()*5,-p.d+(rnd()-0.5)*4,1,0.8,1,false);}
const roof=(r,h,c,x,y,z,par=S)=>A.roof(r,h,c,x,y,z,par);

// ---------- their fort (red), piece by piece: each fills its box ----------
const TINT=0xfff2e6;
function drawPiece(p,down){
  const x=p.x,z=-p.d,g=p.gy,w=p.w,h=p.h,d=p.dp;
  if(down){rubble(p,TINT);return;}
  if(p.id==='wb'||p.id==='eb'){   // a low drum bastion with a gun deck
    scyl(w/2,h*0.82,x,g+h*0.41,z+0,TINT,S,w/2+1.2);crenelRing(w/2,x,g+h*0.82,z,2.0,TINT,S);A.corbels(w/2+0.2,x,g+h*0.82,z,TINT,S);cyl(w/2-1.4,w/2-1.4,0.3,0x8d8676,x,g+h*0.82,z,24,false);
    for(const a of [-0.62,0.62])A.loop(x+Math.sin(a)*(w/2+0.62),g+h*0.42,z+Math.cos(a)*(w/2+0.62),a,0.95,S);
    if(p.id==='eb')A.ivyRound(w/2+1.2,w/2,h*0.82,x,g-0.5,z,0.75,1.9,0.8,S,3);
    cannon(2.2,x,g+h*0.82,z+w*0.2,Math.PI+(x<0?-0.2:0.2),0.12);flag(x-(x<0?-1:1)*w*0.22,g+h*0.82,z-w*0.2,h*0.62,RED);banner(3.2,5.4,RED,x,g+h*0.44,z+w/2+0.9);
  }else if(p.id==='gate'){        // the gatehouse: two drum turrets and the arch
    sbox(w*0.56,h*0.74,d*0.8,x,g+h*0.37,z,TINT);crenelRect(w*0.56,d*0.8,x,g+h*0.74,z,1.7,TINT,S);
    for(const s of [-1,1]){scyl(w*0.2,h*0.82,x+s*w*0.3,g+h*0.41,z+d*0.28,TINT);crenelRing(w*0.2,x+s*w*0.3,g+h*0.82,z+d*0.28,1.4,TINT,S);roof(w*0.21,h*0.2,RED,x+s*w*0.3,g+h*0.82,z+d*0.28);}
    const a=add(new THREE.PlaneGeometry(w*0.26,h*0.4),B(0x1b1410),x,g+h*0.2,z+d*0.4+0.06,false);const ar=add(new THREE.CircleGeometry(w*0.13,20,0,Math.PI),B(0x1b1410),x,g+h*0.4,z+d*0.4+0.06,false);
    for(let k=-2;k<=2;k++)box(0.22,h*0.46,0.2,IRON,x+k*w*0.05,g+h*0.23,z+d*0.4+0.15,false);
    banner(2.8,4.6,RED,x,g+h*0.6,z+d*0.4+0.2);
    for(const s of [-1,1])A.loop(x+s*w*0.3,g+h*0.5,z+d*0.28+w*0.2+0.04,0,0.8,S);
    const db=A.planks(w*0.3,7,x,g-0.15,z+d*0.4+3.4,S);db.rotation.x=-1.42;for(const s of [-1,1])beam([x+s*w*0.13,g+h*0.36,z+d*0.4+0.2],[x+s*w*0.13,g+0.2,z+d*0.4+6.2],0.07,IRON,S,5);
  }else if(p.id==='wt'||p.id==='et'){   // a tall round tower with a red cap
    scyl(w*0.42,h*0.74,x,g+h*0.37,z,TINT,S,w*0.5);scyl(w*0.5,h*0.05,x,g+h*0.755,z,TINT);crenelRing(w*0.5,x,g+h*0.78,z,1.7,TINT,S);roof(w*0.4,h*0.2,RED,x,g+h*0.78,z);
    A.hoarding(w*0.5+0.3,x,g+h*0.755-2.3,z,2.3,S);
    for(const yy of [0.26,0.5])A.loop(x,g+h*yy,z+w*(0.5-0.108*yy)+0.05,0,1,S);
    if(p.id==='wt')A.ivyRound(w*0.5,w*0.42,h*0.74,x,g-0.5,z,-1.9,-0.5,0.55,S,5);
    flag(x,g+h*0.98,z,h*0.12,RED,S,3.4);banner(2.6,5.0,RED,x,g+h*0.44-4.5,z+w*0.5+0.5);
  }else if(p.id==='keep'){        // the keep: a great square tower with corner turrets
    sbox(w*0.8,h*0.8,d*0.8,x,g+h*0.4,z,TINT);crenelRect(w*0.8,d*0.8,x,g+h*0.8,z,2.2,TINT,S);
    for(const sx of [-1,1])for(const sz of [-1,1]){scyl(w*0.11,h*0.9,x+sx*w*0.39,g+h*0.45,z+sz*d*0.39,TINT);roof(w*0.125,h*0.1,RED,x+sx*w*0.39,g+h*0.9,z+sz*d*0.39);}
    flag(x,g+h*0.8,z,h*0.2,RED,S,5.5);banner(5,8.5,RED,x,g+h*0.5,z+d*0.4+0.2);
    add(new THREE.PlaneGeometry(3.2,2.2),B(0x1b1410),x,g+h*0.19,z+d*0.4+0.1,false);const mz=cyl(0.9,1.1,2.4,P(0x3a3d44,70),x,g+h*0.19,z+d*0.4+0.9,16);mz.rotation.x=Math.PI/2;   // the gun port their cannon fires through
    for(const sx of [-1,1])A.loop(x+sx*w*0.22,g+h*0.62,z+d*0.4+0.03,0,1.15,S);
    A.ivyFlat(w*0.2,h*0.8,x+w*0.28,g-0.5,z+d*0.4,0,0.6,S,7);
  }else if(p.id==='cannon'){      // the great gun on the keep's stump, seen once the keep is down
    sbox(w*1.15,4,d*1.3,x,g-2,z,TINT);cannon(h/1.5,x,g,z+1.5,Math.PI,0.1);for(const sx of [-1,1]){sbox(1.6,h*0.42,d*0.9,x+sx*(w/2-0.8),g+h*0.21,z,TINT);pile(x+sx*w*0.34,g,z+d*0.45,0.8);}sbox(w,h*0.3,1.6,x,g+h*0.15,z-d*0.45,TINT);banner(w*0.3,h*0.62,RED,x,g+h*0.66,z-d*0.45);flag(x+w*0.42,g+h*0.42,z-d*0.3,h*0.7,RED,S,4);flag(x-w*0.42,g+h*0.42,z-d*0.3,h*0.7,RED,S,4);
  }
}

// ---------- trees, the village across the valley, a windmill, the bridge ----------
{const N=1500,trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3,0.45,1,6),L(0x5b4330),N),c1=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,7),new THREE.MeshLambertMaterial({color:0x3f7044}),N),c2=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshLambertMaterial({color:0x5d8f48}),N),M=new THREE.Matrix4(),Qt=new THREE.Quaternion(),V=new THREE.Vector3(),Sc=new THREE.Vector3();let n=0,a=0,b=0;
 const put=(x,z)=>{const y=F.ground(x,z);if(y<F.VALLEY-0.3)return;const h=7+rnd()*8,k=rnd()<0.55;M.compose(V.set(x,y+h*0.15,z),Qt,Sc.set(1,h*0.3,1));trunk.setMatrixAt(n++,M);
   const tone=TC.setScalar(0.78+rnd()*0.44);if(k){M.compose(V.set(x,y+h*0.62,z),Qt,Sc.set(h*0.26,h*0.85,h*0.26));c1.setMatrixAt(a,M);c1.setColorAt(a++,tone);}else{M.compose(V.set(x,y+h*0.7,z),Qt,Sc.set(h*0.36,h*0.42,h*0.36));c2.setMatrixAt(b,M);c2.setColorAt(b++,tone);}};
 let tries=0;while(n<N-2&&tries++<30000){const x=(rnd()-0.5)*1500,z=140-rnd()*1250;const rT=Math.hypot((x-F.HC.x)/F.HC.sx,z-F.HC.z),rO=Math.hypot(x/2.2,z-6);
   const onTheir=rT<92&&rT>44&&!(Math.abs(x)<62&&z>-151), onOurs=rO<80&&rO>24&&Math.abs(x)>26&&z>-40, wood=hash(Math.floor(x/55),Math.floor(z/55))>0.72&&rT>100&&rO>90, bank=Math.abs(Math.abs(z-F.riverZ(x))-13)<3&&rnd()<0.5;
   if(!(onTheir&&rnd()<0.75||onOurs&&rnd()<0.6||wood||bank))continue; if(Math.abs(z-F.riverZ(x))<10)continue; if(Math.abs(x)<10&&z>-30)continue; put(x,z);}
 trunk.count=n;c1.count=a;c2.count=b;for(const m of [trunk,c1,c2]){m.castShadow=true;m.receiveShadow=true;S.add(m);}}
let mill=null;
function house(x,z,w,d,h,ry,wall=0xefe6d2,rf=0xb5553a){const y=F.ground(x,z);const g=new THREE.Group();box(w,h,d,wall,0,h/2-1,0,true,g);const r=add(new THREE.CylinderGeometry(0.01,d*0.72,h*0.55,4,1),rf,0,h-1+h*0.275,0,true,g);r.rotation.y=Math.PI/4;r.scale.x=w/d*1.02;box(0.9,h*0.5,0.9,0x8a7a6a,w*0.25,h+h*0.2,0,true,g);g.position.set(x,y,z);g.rotation.y=ry;S.add(g);}
{const VX=-175,VZ=-305;for(let i=0;i<26;i++){const a=i*2.4,r=14+i*4.6;house(VX+Math.cos(a)*r*1.5,VZ+Math.sin(a)*r*0.8,9+hash(i,3)*6,7+hash(i,4)*3,6+hash(i,5)*4,hash(i,6)*3,[0xefe6d2,0xe6d7b8,0xf4ecd9,0xd9c9a8][i%4],[0xb5553a,0xa3492f,0xc0623f,0x7d6a58][i%4]);}
 const cy=F.ground(VX,VZ);box(13,13,26,0xe9e1cf,VX,cy+5.5,VZ);const rr=add(new THREE.CylinderGeometry(0.01,9.4,8,4,1),0x6f7785,VX,cy+16,VZ);rr.rotation.y=Math.PI/4;rr.scale.z=2;box(8,30,8,0xe9e1cf,VX,cy+14,VZ+15);add(new THREE.ConeGeometry(6,22,4),0x6f7785,VX,cy+40,VZ+15).rotation.y=Math.PI/4;
 // hamlet on the right, and the windmill on its knoll
 for(let i=0;i<9;i++)house(215+hash(i,9)*90,-290-hash(i,8)*70,9+hash(i,3)*5,7,6+hash(i,5)*3,hash(i,6)*3);
 const wx=150,wz=-262,wy=F.ground(wx,wz);cyl(5,8,24,0xe9e1cf,wx,wy+12,wz,14);add(new THREE.ConeGeometry(6,7,14),0x7d4a35,wx,wy+27.5,wz);const hub=new THREE.Group();for(let k=0;k<4;k++){const sgrp=new THREE.Group();box(2.6,19,0.3,0xf3ecdc,0,11,0,true,sgrp);box(0.4,22,0.4,DWOOD,0,11,0.1,true,sgrp);sgrp.rotation.z=k*Math.PI/2+0.4;hub.add(sgrp);}hub.position.set(wx-1.5,wy+24,wz+6.4);hub.rotation.y=-0.3;hub.userData.keep=true;S.add(hub);mill=hub;
 // the stone bridge on the river, and a mill by it
 const bx=-95,bz=F.riverZ(bx);const br=sbox(7,2.2,26,bx,F.VALLEY+0.6,bz,0xe8dcc8);for(const s of [-1,1])sbox(0.7,1.1,26,bx+s*3.3,F.VALLEY+2.2,bz,0xe8dcc8);for(const k of [-6,0,6]){const a=add(new THREE.CircleGeometry(2.4,14,0,Math.PI),B(0x2a3a44),bx+3.52,F.VALLEY-0.4,bz+k,false);a.rotation.y=Math.PI/2;const a2=add(new THREE.CircleGeometry(2.4,14,0,Math.PI),B(0x2a3a44),bx-3.52,F.VALLEY-0.4,bz+k,false);a2.rotation.y=-Math.PI/2;}
 house(bx+24,bz-22,12,9,8,0.4);house(bx-26,bz+26,10,8,7,1.2);house(120,F.riverZ(120)-28,11,8,7,0.2);house(140,F.riverZ(140)-34,9,7,6,2.0);
 // a few sheep-white dots and hay ricks on the far slope
 for(let i=0;i<40;i++){const x=-420+hash(i,11)*840,z=-270-hash(i,12)*220;if(Math.hypot(x-VX,z-VZ)<140)continue;const y=F.ground(x,z);sph(2.4,0xd9c27a,x,y+1.6,z,1,0.8,1);}
 // art pass 1: smoke from the chimneys, sheep, hedges and an orchard, poplars and reeds, a boat, a cart on the bridge, a flock
 A.smoke([2,7,12,18,23].map(i=>{const a=i*2.4,r=14+i*4.6,x=VX+Math.cos(a)*r*1.5,z=VZ+Math.sin(a)*r*0.8;return [x,F.ground(x,z)+13,z];}).concat([[bx+24,F.ground(bx+24,bz-22)+13,bz-22],[240,F.ground(240,-320)+12,-320]]),st.scene);
 A.sheep(-250,-150,26,st.scene);A.greens(st.scene);A.boat(st.scene);A.cart(bx,bz,st.scene);A.flock(70,48,-250,13,st.scene);}


// ---------- your fort (blue): the battery you hit from, its parapet, cannons; your own six pieces, standing and fallen ----------
const PZ=-4.2,TW=0xf2f4ff, mineUp=[], mineDown=[];
{const flagT=A.flagsT;flagT.repeat.set(7.5,3.6);
 const g=new THREE.PlaneGeometry(54,26);g.rotateX(-Math.PI/2);add(g,A.shade(new THREE.MeshLambertMaterial({map:flagT})),0,0.02,3,false).receiveShadow=true;
 box(3.2,0.06,1.6,0x4c8a4f,0,0.05,0,false);
 for(const s of [-1,1])sbox(21,0.9,1.0,s*16.5,0.45,PZ,TW);
 sbox(54,7,1.2,0,-3.55,PZ-0.2,TW);
 cannon(1.05,-5.6,0.02,-1.5,-0.07,0.16);cannon(1.05,5.9,0.02,-1.8,0.09,0.16);pile(-6.9,0.02,-2.6,0.17);pile(7.3,0.02,-2.7,0.17);barrel(-7.6,0.02,-0.9);barrel(-8.4,0.02,-1.6,0.9);barrel(8.2,0.02,-0.6);
 const rm=cyl(0.035,0.035,2.6,DWOOD,-5.9,0.75,-0.6,8);rm.rotation.set(1.2,0,0.1);cyl(0.2,0.16,0.34,WOOD,-3.2,0.19,-2.9,12);
 for(const s of [-1,1]){sbox(1.6,6,26,s*27,0,3,TW);scyl(4,14,s*27,4,16,TW);roof(4.2,5,BLUE,s*27,11,16);}sbox(54,6,1.6,0,0,16,TW);
 for(const sx of [-1,1]){scyl(2.2,20,sx*8,7,17+6,TW);roof(2.5,3.4,BLUE,sx*8,17,17+6);}}
function myTower(s,hit){const x=s*14.5,z=-9,gy=F.ground(x,z),h=hit?4.6:24;
   scyl(4.2,h+8,x,gy+h/2-4,z,TW,S,4.8);
   if(hit){for(let i=0;i<22;i++){const a=rnd()*6.28,r=(i<8?rnd()*3.6:4.5+rnd()*5),q=0.7+rnd()*1.3,bx=x+Math.cos(a)*r,bz=z+Math.sin(a)*r;if(Math.abs(bx)<11.5)continue;const o=sblock(q,q*0.7,q,TW,bx,(i<8?gy+h:Math.max(0,F.ground(bx,bz)))+q*0.3,bz);o.rotation.set(rnd(),rnd(),rnd());}
     for(let i=0;i<9;i++)sph(0.7+rnd()*0.9,SMOKE(0xe6e4e0,0.5),x+(rnd()-0.5)*4+s*1.5,gy+h+0.6+i*0.5,z-2+(rnd()-0.5)*3,1,0.9,1,false);}
   else{scyl(4.9,1.2,x,gy+h+0.6,z,TW);crenelRing(4.9,x,gy+h+1.2,z,1.3,TW,S);roof(4.2,6,BLUE,x,gy+h+1.2,z);flag(x,gy+h+7,z,4,BLUE,S,2.6);}
   banner(1.7,3.2,BLUE,x-s*2.6,gy+4.4,z+4.0).rotation.y=-s*0.6;if(!hit)A.loop(x-s*3.05,gy+11,z+3.05,-s*0.78,0.7,S);}
function myBunting(){const n=21,x0=-10.6,x1=10.6,y0=8.0,z=-8.2;const pts=[];for(let i=0;i<=n;i++){const t=i/n;pts.push(new THREE.Vector3(x0+(x1-x0)*t,y0-4*1.15*t*(1-t),z));}
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,0.035,5),0x3a2a22,0,0,0,false);
  for(let i=1;i<n;i++){const p=pts[i];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-0.3,0,0,0.3,0,0,0,-0.7,0],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,1,0.5,0],2));g.computeVertexNormals();add(g,BUNT[i%3],p.x,p.y-0.03,p.z,false);}}
const BUNT=[0x3f74bd,0xf3e6c0,GOLD].map(c=>{const m=new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,toneMapped:false});m.userData.bunting=true;return m;});
function myWall(s,hit){if(!hit){for(let k=0;k<7;k++)sblock(1.5,1.3,1.0,TW,s*(6.8+k*2.9),1.55,PZ);return;}
  for(let k=0;k<9;k++){const q=0.5+rnd()*0.7,o=sblock(q,q*0.7,q,TW,s*(6.5+rnd()*12),0.95+q*0.3,PZ+rnd()*0.3);o.rotation.set(rnd(),rnd(),rnd());}for(let k=0;k<5;k++){const q=0.4+rnd()*0.6,o=sblock(q,q*0.6,q,TW,s*(7+rnd()*8),q*0.3,PZ+1+rnd()*1.6);o.rotation.set(rnd(),rnd(),rnd());}}
function myKeep(hit){if(hit){for(let i=0;i<24;i++){const q=1+rnd()*2,o=sblock(q,q*0.7,q,TW,(rnd()-0.5)*16,q*0.3+rnd()*3,17+(rnd()-0.5)*10);o.rotation.set(rnd(),rnd(),rnd());}return;}
  sbox(16,18,12,0,6,17,TW);crenelRect(16,12,0,15,17,1.8,TW,S);flag(0,15,17,5,BLUE,S,3.6);}
{const build=[[()=>myTower(-1,false),()=>myTower(-1,true)],[myBunting,()=>{}],[()=>myTower(1,false),()=>myTower(1,true)],[()=>myWall(-1,false),()=>myWall(-1,true)],[()=>myWall(1,false),()=>myWall(1,true)],[()=>myKeep(false),()=>myKeep(true)]];
 build.forEach(([up,down],i)=>{const a=new THREE.Group(),b=new THREE.Group();root.add(a,b);S=a;up();st.merge(a);S=b;down();st.merge(b);b.visible=false;mineUp[i]=a;mineDown[i]=b;});S=root;}
st.merge(root);

// ---------- light ----------
st.light({hemi:[0xdfeaf7,0x7d8060,0.72],key:{color:0xfff0d6,int:0.95,pos:[-260,330,160],target:[0,0,-120],box:[-330,330,300,-300],far:1100}});

// ---------- their fort, built at the player's size: each piece standing and fallen, the walls between ----------
const watch=A.lookouts(st.scene);
const theirs=new THREE.Group();st.scene.add(theirs);let PIECES=[],up=[],down=[],gun=null;
function layout(setup){
  st.clear(theirs);PIECES=setup.pieces;up=[];down=[];
  PIECES.forEach((p,i)=>{const a=new THREE.Group(),b=new THREE.Group();theirs.add(a,b);S=a;drawPiece(p,false);st.merge(a);if(i<6){S=b;drawPiece(p,true);st.merge(b);}b.visible=false;up[i]=a;down[i]=b;});
  gun=up[6];gun.visible=false;
  const works=new THREE.Group();theirs.add(works);S=works;{const DK=0xbfb3a4, by=id=>PIECES.find(p=>p.id===id);
   function wall(a,b,h){const ax=a.x,az=-a.d,bx=b.x,bz=-b.d,n=Math.max(2,Math.round(Math.hypot(bx-ax,bz-az)/4));for(let i=0;i<n;i++){const t=(i+0.5)/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,gy=F.ground(x,z);const o=sbox(Math.hypot(bx-ax,bz-az)/n+0.3,h+3,1.8,x,gy+h/2-1.5,z,DK);o.rotation.y=-Math.atan2(bz-az,bx-ax);if(i%2===0){const m=sblock(1.4,1.3,1.8,DK,x,gy+h+0.65,z);m.rotation.y=o.rotation.y;}}}
   wall(by('wb'),by('gate'),5);wall(by('gate'),by('eb'),5);wall(by('wb'),by('wt'),5.5);wall(by('eb'),by('et'),5.5);wall(by('wt'),by('keep'),6);wall(by('et'),by('keep'),6);
   for(const p of PIECES)if(p.id!=='cannon'){if(/^(wb|eb|wt|et)$/.test(p.id))scyl(p.w*(p.id[1]==='b'?0.5:0.46),16,p.x,p.gy-7.9,-p.d,DK,S,p.w*(p.id[1]==='b'?0.5:0.46)+1.5);else sbox(p.w*0.86,16,p.dp*0.86,p.x,p.gy-7.9,-p.d,DK);}
   const ga=by('gate');for(let i=0;i<22;i++){const t=i/21,x=ga.x+Math.sin(t*3)*10*t-20*t*t,z=-ga.d+ga.dp/2+2+t*60;const o=box(4.2,0.3,3.6,0xc9b78d,x,F.ground(x,z)+0.1,z,false);o.rotation.y=0.3*t;}}
  st.merge(works);S=root;
  const men=[],man=(i,x,y,z,walk=0.7)=>men.push({piece:i,x,y,z,cx:PIECES[i].x,cz:-PIECES[i].d,s:1.3,walk});
  PIECES.forEach((p,i)=>{const x=p.x,z=-p.d,g=p.gy,w=p.w,h=p.h,d=p.dp;
    if(i===0||i===2)for(const a of [-0.9,0.25,1.3])man(i,x+Math.sin(a)*w*0.3,g+h*0.82+0.2,z+Math.cos(a)*w*0.3);
    else if(i===1)for(const s of [-1,1])man(i,x+s*w*0.13,g+h*0.74,z+d*0.2,0.5);
    else if(i===5)for(const k of [-0.28,-0.1,0.1,0.28])man(i,x+k*w,g+h*0.8,z+d*0.28,0.6);});
  watch.place(men);A.cloth(st.scene);st.shadows();
}
function show(duel){const them=duel.sides[1].mask,me=duel.sides[0].mask;
  for(let i=0;i<6;i++){const on=!!(them>>i&1);up[i].visible=on;down[i].visible=!on;const mine=!!(me>>i&1);mineUp[i].visible=mine;mineDown[i].visible=!mine;}
  gun.visible=them===0&&duel.sides[1].gun;watch.show(i=>!!(them>>i&1));st.shadows();}
let gunN=0;
const MINE=[[-14.5,13,-9],[0,6.9,-8.2],[14.5,13,-9],[-12,1.6,PZ],[12,1.6,PZ],[0,12,17]];
return {
  ...st, groundAt:(x,z)=>F.ground(x,z), surfaceAt:()=>'fairway', layout, show, wide:F.wide,
  knock(i){const p=PIECES[i];if(!p)return;watch.knock(i);st.burst(p.x,p.y,-p.d+p.dp/2,i===6?0xffd45a:0xfff0d0,2.6,24);st.dust(p.x,p.gy+p.h*0.3,-p.d,0xd8d2c6,12,p.w*0.3,4);},
  mineHit(i){const m=MINE[i];st.burst(m[0],m[1],m[2],0xffe0c0,0.5,9);st.dust(m[0],Math.max(0.5,m[1]-3),m[2],0xcfcac0,7,1.4,1.5);},
  pieceTop(i){const p=PIECES[i];return [p.x,p.gy+p.h,-p.d];},
  theirGun(mask){const k=PIECES[5],c=PIECES[6];return mask?[k.x,k.gy+k.h*0.19,-k.d+k.dp*0.4+2]:[c.x,c.gy+c.h*0.4,-c.d+3];},
  minePos:i=>MINE[i],
  // the ending: their gun and what is left round it goes up, or your own deck does
  ending(won) { if (won) st.volley(PIECES.map(p => [p.x, p.gy + p.h * 0.4, -p.d]), { n: 18, smoke: 0xd8d2c6, r: 7, size: 2.6 }); else st.volley(MINE, { n: 16, smoke: 0xd8d2c6, r: 2, size: 0.6, speed: 8, hex: 0xff9a50 }); },
  // a puff from your gun as you swing, and from theirs as they answer
  fire(){gunN^=1;st.dust(gunN?-5.5:5.8,1.25,gunN?-3.6:-3.9,0xece8e0,5,0.45,1.2);},
  theyFire(from){st.burst(from[0],from[1],from[2],0xffd9a0,1.2,6);st.dust(from[0],from[1],from[2]+1.5,0xe9e5dc,7,1.8,2.2);},
  animate(clock,dt){st.tick(dt);A.tick(clock,dt);if(mill)mill.rotation.z=clock*0.35;},
};
}
