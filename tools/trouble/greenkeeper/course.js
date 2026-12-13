// Greenkeeper's Nightmare grey-box: terrain, greens and tunnels. Tee-relative metres: x right, y up, d downrange.
(function(){
const YD=0.9144, sm=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t);};
const gauss=(x,d,cx,cd,rx,rd,a)=>a*Math.exp(-(((x-cx)/rx)**2+((d-cd)/rd)**2));
// hills: [cx, cd, rx, rd, height]
const HILLS=[[-62,70,26,30,13],[-92,150,24,40,24],[66,84,26,30,14],[96,158,24,42,26],[-30,236,46,30,16],[40,246,50,30,20],[0,300,120,40,34],
  [-112,60,34,60,30],[116,70,34,60,30],[-128,190,40,70,40],[132,200,40,70,42],
  [20,131,10,7,3.2],[-16,122,9,6,2.4],[-6,172,15,7,3.5],[-41,206,16,8,4],[34,217,17,8,4.5],[-47,89,9,6,2.6],[45,99,9,6,2.8],[-64,144,11,7,3],[68,151,11,7,3]];
function rectDist(x,d){const ex=Math.max(0,Math.abs(x)-10.5),ed=Math.max(0,d-1.2);return Math.hypot(ex,ed);}
function base(x,d){
  let y=-22+0.045*Math.max(0,d-150);                  // valley floor, rising at the far end
  y+=0.0052*Math.max(0,Math.abs(x)-18)**2*sm(0,60,d); // the sides rise
  y=Math.min(y,60);
  y+=gauss(x,d,3,101,30,17,-6);                     // the pond's hollow
  for(const [cx,cd,rx,rd,a] of HILLS) y+=gauss(x,d,cx,cd,rx,rd,a);
  y+=0.9*Math.sin(x*0.071+d*0.031)+0.7*Math.sin(x*0.043-d*0.057+1.3)+0.35*Math.sin(x*0.13+d*0.11);
  const dd=rectDist(x,d); if(dd<=0)return 0;          // the barn's shelf, then one long slope down in front of it
  const by=-1.5-0.24*dd, w=sm(95,40,dd);
  return by*w+y*(1-w);
}
// greens: n, name, x, d, lift above the natural ground, half-width, half-depth, turn (rad)
const G=[
 [1,'The Nursery',-17,43,1.0,6.0,5.2,0.3],
 [2,'Cart Barn',16,52,1.0,6.4,5.6,-0.25],
 [3,'The Island',3,101,3.1,8.4,7.2,0.1],
 [4,'The Shelf',-45,82,1.2,8.4,6.8,0.35],
 [5,'The Knob',43,92,1.4,8.4,6.8,-0.3],
 [6,'Creekside',-15,114,0.8,10.0,8.0,0.15],
 [7,'The Oak',21,123,1.0,10.4,8.4,-0.15],
 [8,'High Terrace',-60,134,1.0,10.8,8.4,0.4],
 [9,"Crow's Nest",64,141,1.0,11.2,8.8,-0.4],
 [10,'The Saddle',-5,163,1.0,13.6,10.0,0],
 [11,'Home Green',-40,196,1.0,14.4,10.8,0.25],
 [12,'The Summit',34,206,1.0,15.2,11.2,-0.2],
].map(([n,name,x,d,lift,rx,rd,rot])=>({n,name,x,d,rx,rd,rot,tilt:d<60?0.05:d<130?0.085:0.12,y:0}));
for(const g of G){const row=[[1,1.0],[2,1.0],[3,6.2],[4,2.5],[5,2.5],[6,0.8],[7,1.0],[8,3.0],[9,1.5],[10,1.0],[11,3.5],[12,3.5]].find(r=>r[0]===g.n);g.y=base(g.x,g.d)+row[1];}
const LINKS=[[1,3],[1,4],[2,3],[2,5],[3,6],[3,7],[4,6],[4,8],[5,7],[5,9],[6,10],[7,10],[8,11],[9,12],[10,11],[10,12],[6,8],[7,9]];
// position inside a green's own frame: (a, b) with a across, b away from the tee; e = 1 on the edge
function local(g,x,d){const dx=x-g.x,dd=d-g.d,c=Math.cos(g.rot),s=Math.sin(g.rot);const a=dx*c+dd*s,b=-dx*s+dd*c;return{a,b,e:Math.hypot(a/g.rx,b/g.rd)};}
function h(x,d){let y=base(x,d);
  for(const g of G){if(Math.abs(x-g.x)>g.rx*2.2||Math.abs(d-g.d)>g.rx*2.2)continue;const L=local(g,x,d);if(L.e>=1.7)continue;
    const R=Math.hypot(g.x,g.d),along=(x*g.x+d*g.d)/R-R;const pad=g.y+g.tilt*along;const w=1-sm(1.0,1.7,L.e);y=y*(1-w)+pad*w;}
  return y;}
const onGreen=(g,x,d,scale=1)=>local(g,x,d).e<=scale;
const WATER=-24.1;
const GK={YD,G,LINKS,h,base,onGreen,local,WATER};
if(typeof module!=='undefined'&&module.exports)module.exports=GK;globalThis.GK=GK;
})();
