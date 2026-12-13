// Wildfire (Team Triage scene 2) grey-box: terrain, fire sectors, spread links, the air-drop beacon. Tee-relative metres: x right, y up, d downrange.
(function(){
const YD=0.9144, sm=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t);};
const gauss=(x,d,cx,cd,rx,rd,a)=>a*Math.exp(-(((x-cx)/rx)**2+((d-cd)/rd)**2));
// spurs and mountains: [cx, cd, rx, rd, height]
const HILLS=[[-58,94,22,13,12],[56,98,20,13,11],[-70,150,24,17,14],[74,154,24,17,15],[-6,170,19,10,6.5],
  [-120,70,36,60,34],[124,80,36,60,36],[-140,200,44,70,50],[146,210,44,70,54],[0,340,170,46,70],[52,216,15,10,5]];
function rectDist(x,d){const ex=Math.max(0,Math.abs(x)-12),ed=Math.max(0,d-1.2);return Math.hypot(ex,ed);}
function base(x,d){
  let y=-24+0.03*Math.max(0,d-120);                    // canyon floor
  y+=0.006*Math.max(0,Math.abs(x)-20)**2*sm(0,60,d);   // canyon walls
  y+=0.0035*Math.max(0,d-140)**2;                      // the mountain face beyond the town
  y=Math.min(y,85);
  y+=gauss(x,d,36,112,17,11,-5);                       // the lake
  for(const [cx,cd,rx,rd,a] of HILLS) y+=gauss(x,d,cx,cd,rx,rd,a);
  y+=0.6*Math.sin(x*0.071+d*0.031)+0.5*Math.sin(x*0.043-d*0.057+1.3)+0.25*Math.sin(x*0.13+d*0.11);
  const dd=rectDist(x,d); if(dd<=0)return 0;           // the helipad's shelf, then one long slope down
  const by=-1.5-0.24*dd, w=sm(95,40,dd);
  return by*w+y*(1-w);
}
// sectors: n, name, x, d, half-width, half-depth, turn, bench (flattened shelf, lift)
const Z=[
 [1,'Trailhead',-19,46,6.5,5.6,0.3,1.0],
 [2,'Picnic Ground',17,55,7,6,-0.25,1.0],
 [3,"Miner's Spur",-52,92,10,8,0.35,null],
 [4,'The Orchard',-25,114,11,9,0.15,null],
 [5,'The Ranch',50,96,10,8,-0.3,null],
 [6,'Mill Road',25,140,12,9.5,-0.15,null],
 [7,'Powerline Cut',-62,146,12.5,10,0.4,null],
 [8,'The Quarry',66,150,13,10,-0.4,null],
 [9,'Church Hill',-6,168,14,10.5,0,null],
 [10,'Deer Saddle',-38,198,15.5,11.5,0.25,null],
 [11,'High Meadow',26,202,16,12,-0.2,null],
 [12,'Summit Trail',-4,214,17,12,0,null],
].map(([n,name,x,d,rx,rd,rot,bench])=>({n,name,x,d,rx,rd,rot,bench,tilt:0.05,y:0}));
const BEACON={n:0,name:'Air-attack beacon',x:52,d:216,rx:6,rd:6,rot:0,bench:0.5,tilt:0,y:0};
const PADS=[...Z.filter(z=>z.bench!=null),BEACON];
for(const z of PADS)z.y=base(z.x,z.d)+z.bench;
const LINKS=[[1,3],[1,4],[2,5],[2,6],[3,4],[3,7],[4,7],[4,9],[5,6],[5,8],[6,8],[6,9],[7,10],[8,11],[9,10],[9,11],[10,12],[11,12]];
function local(g,x,d){const dx=x-g.x,dd=d-g.d,c=Math.cos(g.rot),s=Math.sin(g.rot);const a=dx*c+dd*s,b=-dx*s+dd*c;return{a,b,e:Math.hypot(a/g.rx,b/g.rd)};}
function h(x,d){let y=base(x,d);
  for(const g of PADS){if(Math.abs(x-g.x)>g.rx*2.2||Math.abs(d-g.d)>g.rx*2.2)continue;const L=local(g,x,d);if(L.e>=1.7)continue;
    const R=Math.hypot(g.x,g.d),along=(x*g.x+d*g.d)/R-R;const pad=g.y+g.tilt*along;const w=1-sm(1.0,1.7,L.e);y=y*(1-w)+pad*w;}
  return y;}
for(const z of Z)z.y=h(z.x,z.d);
const inZone=(g,x,d,scale=1)=>local(g,x,d).e<=scale;
const WATER=-25.7;
const WF={YD,Z,BEACON,LINKS,h,base,inZone,local,WATER};
if(typeof module!=='undefined'&&module.exports)module.exports=WF;globalThis.WF=WF;
})();
