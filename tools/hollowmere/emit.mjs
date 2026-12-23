// node emit.mjs : writes src/course/hollowmere.js and assets/hollowmere/props.bin from the packed cave. Run after pack.mjs.
import fs from 'fs';import zlib from 'zlib';import crypto from 'crypto';
const REPO=process.env.REPO||'../..',OUT=`${REPO}/assets/hollowmere`;const M=JSON.parse(fs.readFileSync('data/raw/meta.json')),P=JSON.parse(fs.readFileSync('data/props.json')),POSE=JSON.parse(fs.readFileSync('data/poses.json'));
const r1=v=>Math.round(v*10)/10,r2=v=>Math.round(v*100)/100,ID=['eagle','hawk','swift','wren'];
const W={
1:{shape:'Into the mouth of the cave',idea:'Go in where the river goes in',b:'A river ran across the jungle until it found a crack. Tee off in daylight and drive into the mouth of the cave, with the creek down the right. It drops into a hole beside the landing area; a long bunker between them saves what would have been lost.',t:[['Inside',[288,566]]]},
2:{shape:'Long, uphill, into a crystal cavern',idea:'Through the passage into the geode',b:'A long shot through the passage into a bubble in the rock lined with crystal. The floor curves up toward the walls and the crystal throws a ball back, so a shot that runs through comes back to you.',t:[]},
3:{shape:'Off a ledge, round the chasm or over it',idea:'Down into the Hollow',b:'The gallery just stops, 40 m up the wall of the biggest room in the cave. Drive off the ledge toward the pool of sunlight, then go round the chasm in two, or straight over its bend.',t:[['Shelf',[735,500]],['The bend',[890,428]]],go:1},
4:{shape:'Short, up onto the garden',idea:'The heap the roof left',b:'When the roof fell it landed in a heap, and sun through the hole it left grew a garden on it. Play round to the right and pitch up, or go straight at the green and try to hold the shelf below it.',t:[['Right side',[944,684]]],go:1},
5:{shape:'Down the steps to the river',idea:'Rimstone steps, pool by pool',b:'Water full of lime built these steps on its way down to the river. The fairway comes down 39 m in level treads between turquoise pools; the approach plays over a narrow last pool.',t:[['Mid step',[1092,905]]]},
6:{shape:'Across the last piece of roof',idea:'The strip between the holes',b:'Back in the open air. The cave roof has fallen in on both sides and one strip is left, with the river 80 m underneath. Lay up on the strip, or fly the corner of the pit and go for the green in two.',t:[['Near side',[1206,666]],['The strip',[1342,626]]],go:1},
7:{shape:'Through a hole in the roof, 79 m down',idea:'Drop a wedge through the roof',b:'You stand at the rim of the first hole in the roof. Drop a wedge through it: the front of the green is in the open, the back is tucked under the strip you just crossed. It plays far shorter than the yardage.',t:[]},
8:{shape:'Bends right round the Black Lake',idea:'Under the glowworms',b:'The river spreads into a lake no sun ever reaches, so the roof belongs to the glowworms. The lake bites into the left side the whole way round. Cut off as much as you dare.',t:[['Safe side',[1434,385]],['Over lake',[1421,356],1]]},
9:{shape:'Through the eye, out to the cenote',idea:'Through the eye, into the light',b:'The last wall before daylight has an eye worn through it. Round the wall is the simple way; straight through the eye is the short way to a green in the cenote, under the open sky.',t:[['The corner',[1535,102]]],go:1}};
// ---- what the plants and stones are, packed: x y z (3 cm), turn, width, height (mm-ish), kind
const KIND=['tree','fern','vine','fall','rock'],parts=[],head={};let off=0;const Q={o:[-110,10,-20],s:[2000/65535,2000/65535,240/65535]};
for(const k of KIND){const L=P[k],b=Buffer.alloc(L.length*12);L.forEach((p,i)=>{const o=i*12;for(let a=0;a<3;a++)b.writeUInt16LE(Math.max(0,Math.min(65535,Math.round((p[a]-Q.o[a])/Q.s[a]))),o+a*2);b.writeUInt8(Math.round(((p[3]%6.2832+6.2832)%6.2832)/6.2832*255),o+6);b.writeUInt8(k==='tree'||k==='fern'?p[6]:0,o+7);b.writeUInt16LE(Math.round(p[4]*500),o+8);b.writeUInt16LE(Math.round(p[5]*500),o+10)});head[k]=[off,L.length];parts.push(b);off+=b.length}
{const L=P.crystal,b=Buffer.alloc(L.length*16);L.forEach((p,i)=>{const o=i*16;for(let a=0;a<3;a++)b.writeUInt16LE(Math.round((p[a]-Q.o[a])/Q.s[a]),o+a*2);b.writeUInt16LE(Math.round(p[3]*1000),o+6);for(let a=0;a<3;a++)b.writeInt16LE(Math.round(p[4+a]*1000),o+8+a*2);b.writeUInt16LE(Math.round(p[7]*65535),o+14)});head.crystal=[off,L.length];parts.push(b);off+=b.length}
const hj=Buffer.from(JSON.stringify({head,q:Q})),len=Buffer.alloc(4);len.writeUInt32LE(hj.length);fs.writeFileSync(`${OUT}/props.bin`,zlib.gzipSync(Buffer.concat([len,hj,...parts]),{level:9}));
// ---- the holes
const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),segd=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)};
const HOLES=M.holes.map(h=>{const t0=h.tees[0],pin=h.pins[0],l=D(t0,pin),f=[(pin[0]-t0[0])/l,(pin[1]-t0[1])/l],r=[f[1],-f[0]],base=h.tz['0'],L=q=>[r2((q[0]-t0[0])*r[0]+(q[1]-t0[1])*r[1]),r2(-((q[0]-t0[0])*f[0]+(q[1]-t0[1])*f[1]))],w=W[h.n];
 const targets=[...w.t.map(([name,q,b])=>({name,x:L(q)[0],z:L(q)[1],...(b?{bold:true}:{})})),{name:'Green',pin:true,...(w.go?{bold:true}:{})}];
 const G=h.gout.map(L),bk=h.bout.map(o=>{const q=o.map(L),x=q.reduce((s,p)=>s+p[0],0)/q.length,z=q.reduce((s,p)=>s+p[1],0)/q.length;return{x:r1(x),z:r1(z),outline:q,keepGround:true,lie:'sand'}});
 const path=[h.line,...(h.bold?[h.bold]:[]),...h.tees.map(t=>[t,h.line[1]])],near=q=>Math.min(...path.flatMap(p=>p.slice(1).map((b,i)=>segd(q,p[i],b))));
 const top=h.n===6||h.n===7,lvl=q=>h.n===7?(q[1]>700?q[2]>60:q[2]<40):top?q[2]>60:q[2]<base+35;
 const rocks=P.rock.filter(p=>p[4]>.9&&lvl(p)&&!(h.n===6)&&near(p)<60).map(p=>{const q=L(p);return{type:'boulder',x:q[0],z:q[1],y:r2(p[2]-base-p[4]*.2),r:r2(p[4]*.95),h:r2(p[4]*1.35),rot:0,pe:2.6,draw:false}});
 const plants=P.tree.filter(p=>p[5]>2.4&&lvl(p)&&near(p)<55).map(p=>{const q=L(p);return{type:'cavetree',x:q[0],z:q[1],h:r1(p[5]),cr:r1(p[4]*.36),low:.25,tr:.1}});
 const light=['t','a','s'].map(k=>POSE[h.n+k]).filter(Boolean).map(p=>[...p.pos.map(r1),p.ex,h.n===9?.0005:p.den,h.n===9?.4:p.bmk]);if(h.n===7)light.push([1340,650,10,1.25,.0006,.5]);if(h.n===9)light.push([1600,200,14,.95,.0005,.5]);if(h.n===1)light.push([420,600,72,2.6,.0009,1]);
 const o={name:h.name,par:h.par,shape:w.shape,idea:w.idea,blurb:w.b,heading:Math.round((Math.atan2(f[0],f[1])*180/Math.PI+360)%360),frame:{at:t0,base:r2(base),dir:f.map(v=>+v.toFixed(6))},
  tees:Object.fromEntries(h.tees.map((t,i)=>[ID[i],L(t)])),teePads:Object.fromEntries(ID.map((k,i)=>[k,i?{w:5.6,l:7,h:0}:{w:6.6,l:9,h:0}])),yards:Object.fromEntries(h.tees.map((t,i)=>{const q=[t,...h.line.slice(1,-1),pin];return[ID[i],Math.round(q.slice(1).reduce((s,p,j)=>s+D(q[j],p),0)/.9144)]})),line:[...h.line.slice(0,-1),pin].map(L),pin:L(pin),targets,drops:[],
  green:{x:r1(G.reduce((s,p)=>s+p[0],0)/G.length),z:r1(G.reduce((s,p)=>s+p[1],0)/G.length),outline:G,keepGround:true,apron:3,pins:h.pins.map(L)},bunkers:bk,rocks,plants,light};
 if(top){o.top=true;if(h.n===6)o.below=false;else{o.levels={y:700,split:60};o.stance={up:5.2,back:4.2,tees:['eagle','hawk']}}}if(h.n===8)o.dark=2.3;if(h.n===2)o.lively=[466,848,54];return o});
const hash=crypto.createHash('sha1');for(const n of fs.readdirSync(OUT).filter(f=>f.endsWith('.bin')||f.startsWith('mask')).sort())hash.update(n).update(fs.readFileSync(`${OUT}/${n}`));
const src=`// Hollowmere: nine holes that follow a river which sank through the rock level by level (course.html?c=hollowmere).
// GENERATED by tools/hollowmere/emit.mjs from the cave itself (land.py and the rest of that folder): don't edit by hand.
// The place was drawn first and the golf laid into it. The cave is one solid volume shared by all nine holes:
// assets/hollowmere/*.bin, read here through cavern.js (the ground, what each metre plays as, the rock for the ball) and
// drawn by cavern-world.js. A hole carries frame (where it stands in the cave), top (it plays on the plateau above),
// levels (the 7th: a green under a roof you can land on),
// dark (the eye opens no wider than this: the glowworms' hole stays dark), lively (stone that gives the ball back: the geode) and light (haze round its views),
// stance (the 7th's rim: the eye stands higher on those tees, or the ledge would hide the green 79 m below).
import { loadCavern, cavernField } from './cavern.js';

export const COURSE = {
  id: 'hollowmere', name: 'Hollowmere', theme: 'cave', layout: 2, altFt: 0,   // layout: a saved round from an older routing isn't offered back
  fixedLight: true,   // its light is worked out ahead of time: no time of day or weather to pick
  wallSoak: 0.45,
  blurb: 'A river ran across a jungle, found a crack, and sank. It cut its way down level by level and left every old level dry behind it. Follow it from where it goes in to where it comes back out.',
  signature: { time: 'midday', wind: 'calm', windFrom: 'random', weather: 'clear', temp: 'cool' },
  voidText: ['Into the Deep', 'Lost in the Deep'],
  teeSets: [
    { id: 'eagle', name: 'Eagle', color: '#2f5fa8', minDrive: 260 },
    { id: 'hawk', name: 'Hawk', color: '#f2efe6', minDrive: 220 },
    { id: 'swift', name: 'Swift', color: '#c94a3a', minDrive: 185 },
    { id: 'wren', name: 'Wren', color: '#e0b84a', minDrive: 0 },
  ],
  files: '${hash.digest('hex').slice(0,12)}',   // the cave's files, as they were when this was written
};
const cavern = await loadCavern(name => new URL('../../assets/hollowmere/' + name, import.meta.url));
COURSE.cavern = cavern;
export const HOLES = [
${HOLES.map(h=>'  '+JSON.stringify(h)).join(',\n')},
].map(h => {
  h.cavern = cavern; let field = null;
  Object.defineProperty(h, 'field', { enumerable: true, get: () => (field ||= cavernField(cavern, h)) });
  return h;
});
`;
fs.writeFileSync(`${REPO}/src/course/hollowmere.js`,src);console.log((src.length/1e3).toFixed(0)+' kB',HOLES.map(h=>`${h.rocks.length}r ${h.plants.length}p ${h.bunkers.length}b`).join(', '),fs.statSync(`${OUT}/props.bin`).size);
