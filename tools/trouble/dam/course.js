// The Dam (Trouble Shooters scene 3) grey-box, round 2: a mirrored canyon with a ledge on each side, the keystone dead
// centre and the cement barge on the centre line. Metres in ledge 1's frame: x right, y up, d downrange. Ledge 2 is its mirror image.
(function(){
const YD=0.9144, sm=(a,b,t)=>{t=Math.max(0,Math.min(1,(t-a)/(b-a)));return t*t*(3-2*t);};
const gauss=(x,d,cx,cd,rx,rd,a)=>a*Math.exp(-(((x-cx)/rx)**2+((d-cd)/rd)**2));
// canyon coordinates: p along the dam's chord from its near end, q downstream of it. A ledge stands TP in from its end of the dam, TQ downstream,
// and faces FACE degrees in from straight up the canyon, so the whole dam is in view.
const CH=158.2,TP=-16,TQ=90,FACE=36*Math.PI/180;      // round 3: the ledges back out beyond the dam's ends, for book 1's range
const U=[Math.cos(FACE),Math.sin(FACE)],N=[Math.sin(FACE),-Math.cos(FACE)];          // U along the chord, N downstream
const A=[-TP*U[0]-TQ*N[0],-TP*U[1]-TQ*N[1]],B=[A[0]+CH*U[0],A[1]+CH*U[1]];
const at=(p,q)=>[A[0]+p*U[0]+q*N[0],A[1]+p*U[1]+q*N[1]];
const pq=(x,d)=>({p:(x-A[0])*U[0]+(d-A[1])*U[1],q:(x-A[0])*N[0]+(d-A[1])*N[1]});
const mirror=(x,d)=>{const {p,q}=pq(x,d);return at(CH-p,q);};
const SAG=16,RAD=((CH/2)**2+SAG*SAG)/(2*SAG),TH0=Math.asin(CH/2/RAD),M=[(A[0]+B[0])/2,(A[1]+B[1])/2],C=[M[0]+N[0]*(RAD-SAG),M[1]+N[1]*(RAD-SAG)];
const CREST=16,RES=13,WATER=-16.2,THICK=7,TAN=1.346,TOE=-19;   // a gravity dam: the face you see slopes at about 53 degrees
const arc=(s,off=0)=>{const th=(2*s-1)*TH0,r=RAD+off;return{x:C[0]+r*(-N[0]*Math.cos(th)+U[0]*Math.sin(th)),d:C[1]+r*(-N[1]*Math.cos(th)+U[1]*Math.sin(th)),th};};
// where (x, d) is against the dam: s along it (0 near end, 1 far end), r = metres downstream of the crest's edge (< 0 is behind it)
const onDam=(x,d)=>{const vx=x-C[0],vd=d-C[1],r=Math.hypot(vx,vd),th=Math.atan2(vx*U[0]+vd*U[1],-(vx*N[0]+vd*N[1]));return{s:(th/TH0+1)/2,r:RAD-r,th};};
const shelfDist=(x,d)=>Math.hypot(Math.max(0,Math.abs(x)-9),Math.max(0,d-1.2));
const ledgeDist=(x,d)=>{const {p}=pq(x,d);if(p>CH/2)[x,d]=mirror(x,d);return shelfDist(x,d);};
function half(x,d,bare){                                       // ledge 1's half of the canyon
  const dd=shelfDist(x,d);if(dd<=0)return 0;
  const {p,q}=pq(x,d),k=onDam(x,d);
  const rough=0.9*Math.sin(x*0.071+d*0.031)+0.7*Math.sin(x*0.043-d*0.057+1.3)+0.3*Math.sin(x*0.13+d*0.11);
  let y=Math.max(-27,-27*(Math.max(p,TP)-TP)/50)+rough*sm(0,25,dd);
  const by=-1.0-0.26*dd,w=sm(125,62,dd);y=by*w+y*(1-w);       // the ledge, then one slope down to the pool
  y=Math.min(y,-21+0.9*Math.max(0,CH/2-p-11)+0.5*Math.max(0,60-q));   // the river's channel between the two ledges
  y=Math.max(y,Math.min(46,0.42*(TP-36-p))+rough-4);              // the canyon wall climbing behind the ledge
  y+=(CREST+4-y)*sm(3,-7,p)*sm(k.r<0?90:34,k.r<0?50:12,Math.abs(k.r))*0.96;        // a rock shoulder where the dam meets the wall
  if(k.r<-THICK)y+=Math.min(70,0.25*(-k.r-THICK))*sm(-10,60,CH/2-p-CH/2+0);         // the shores climb behind the lake
  y+=gauss(p,q,TP-175,60,70,110,42);                              // the canyon's rim
  if(!bare&&k.s>-0.02&&k.s<1.02&&k.r>-THICK-0.01)y=Math.max(y,k.r<0?CREST:CREST-k.r*TAN);     // the dam itself: a flat crest, then the sloping face
  return y;
}
function base(x,d,bare){const {p}=pq(x,d);if(p>CH/2)[x,d]=mirror(x,d);return half(x,d,bare);}
const h=(x,d)=>base(x,d),bare=(x,d)=>base(x,d,true);
// the face in twelve bays: three columns each side of the keystone block, an upper and a lower tier. A bay is a
// spot on the ground like any other scene's (the face slopes, so a ball lands on it): x, d its middle, rx along the dam, rd up the slope (in plan)
const KS=[0.46,0.54],E0=0.025,CW=(KS[0]-E0)/3,COLS=[0,1,2].map(i=>[E0+i*CW,E0+(i+1)*CW]).concat([0,1,2].map(i=>[KS[1]+i*CW,KS[1]+(i+1)*CW])),LEN=2*TH0*RAD;
const NAMES=[['North Abutment','North Drain'],['Gauge Stair','Old Outlet'],['Block Nine','The Sluice'],['Block Twelve','Low Gallery'],['Crane Bay','Turbine Bay'],['South Abutment','South Drain']];
const Z=[];COLS.forEach(([s0,s1],c)=>[0,1].forEach(t=>{const s=(s0+s1)/2,yc=t?-8:8,r=(CREST-yc)/TAN,a=arc(s,-r),th=a.th;
  Z.push({name:NAMES[c][t],col:c,tier:t,s,x:a.x,d:a.d,rx:(s1-s0)*LEN/2*1.0,rd:8/TAN*1.04,rot:Math.atan2(N[1]*Math.sin(th)+U[1]*Math.cos(th),N[0]*Math.sin(th)+U[0]*Math.cos(th)),tilt:0,bench:null});}));
Z.sort((a,b)=>Math.hypot(a.x,a.d)-Math.hypot(b.x,b.d)).forEach((z,i)=>{z.n=i+1;z.y=h(z.x,z.d);});
const bay=(c,t)=>Z.find(z=>z.col===c&&z.tier===t).n;
Z.forEach(z=>{z.twin=bay(5-z.col,z.tier);});                   // the bay ledge 2 sees where ledge 1 sees this one
const LINKS=[];for(const w of [[0,1,2],[5,4,3]]){for(const c of w)LINKS.push([bay(c,0),bay(c,1)]);for(let i=0;i<2;i++)for(const t of [0,1])LINKS.push([bay(w[i],t),bay(w[i+1],t)]);}
const k0=arc(0.5,-12/TAN),KEY={s:0.5,s0:KS[0],s1:KS[1],x:k0.x,d:k0.d,name:'The keystone'};
const GOAL_FROM=[bay(2,0),bay(2,1),bay(3,0),bay(3,1)],ENTRY=[bay(0,0),bay(0,1),bay(5,0),bay(5,1)];
const local=(g,x,d)=>{const dx=x-g.x,dd=d-g.d,c=Math.cos(g.rot),s=Math.sin(g.rot);const a=dx*c+dd*s,b=-dx*s+dd*c;return{a,b,e:Math.hypot(a/g.rx,b/g.rd)};};
// the cement barge, moored mid-stream on the centre line: the same shot from either ledge
const BQ=54,bp=at(CH/2,BQ),BARGE={n:0,name:'Cement barge',x:bp[0],d:bp[1],r:4.5,rot:Math.atan2(N[1],N[0]),deck:1.4,q:BQ};
// ledge 2: where it stands and the way it faces, in ledge 1's frame
const t2=at(CH-TP,TQ),LEDGE2={x:t2[0],d:t2[1],fx:-Math.sin(FACE)*U[0]-Math.cos(FACE)*N[0],fd:-Math.sin(FACE)*U[1]-Math.cos(FACE)*N[1]};
const DAM={A,B,U,N,C,CH,TP,TQ,RAD,TH0,CREST,RES,THICK,TAN,TOE,KS,COLS,LEN,arc,onDam,pq,at,mirror,ledgeDist,KEY,GOAL_FROM,ENTRY,LEDGE2};
const DM={YD,Z,LINKS,BARGE,h,bare,base,local,WATER,DAM,sm};
if(typeof module!=='undefined'&&module.exports)module.exports=DM;globalThis.DM=DM;
})();
