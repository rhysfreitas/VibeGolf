// Big Push, the snowball scene: the field, its slopes, the rune rings and the two tee ledges.
// Frame: player A's ball at the origin, x to the right, d metres downrange, y up (the tee decks are y = 0).
(function(root){
const YD=0.9144, BASE=-(root.BP_DROP||14), MID=140*YD, FAR=2*MID;            // field level under the tees; the middle; tee B's ball
const HALF=[78,62], CORNER=30, MOAT=22, R=10;                 // field half-sizes, corner radius, crevasse width, snowball radius
const BUMPS=[[-36,104,3.2,34],[30,152,2.8,30],[46,100,-2.4,28],[-34,158,-2.6,30],[0,MID,1.0,42]];   // [x, d, height, radius]
const RINGS=[[0,MID],[-46,100],[44,96],[-44,FAR-96],[46,FAR-100],[-2,FAR-90],[2,90]].map((p,i)=>({n:i+1,x:p[0],d:p[1],r:15}));
const sdf=(x,d)=>{const qx=Math.abs(x)-(HALF[0]-CORNER),qd=Math.abs(d-MID)-(HALF[1]-CORNER);return Math.hypot(Math.max(qx,0),Math.max(qd,0))+Math.min(Math.max(qx,qd),0)-CORNER;};   // <0 on the field
const field=(x,d)=>{let y=BASE;for(const [bx,bd,a,r] of BUMPS)y+=a*Math.exp(-((x-bx)**2+(d-bd)**2)/(2*r*r));return y;};
const sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const n2=(x,d)=>Math.sin(x*0.043+1.3)*Math.sin(d*0.037+0.4)+0.5*Math.sin(x*0.11-d*0.083);
// the ground everywhere: field, the crevasse round it, the glacier beyond, the two ice ledges
function h(x,d){const e=sdf(x,d);if(e<=0)return field(x,d);
  const out=BASE+1.2*n2(x,d)+sm((e-MOAT)/60)*3;                         // the glacier outside
  const lip=2.6*Math.exp(-((e-MOAT-3)**2)/18)*(0.6+0.4*Math.sin(x*0.5+d*0.37)); // a jagged raised lip on the far side of the crevasse
  let y=e<MOAT?BASE-34*sm(e/5)*sm((MOAT-e)/5):out+lip;
  for(const [td,s] of [[0,1],[FAR,-1]]){const k=(d-td)*s;               // the ledges: level decks, an ice cliff at 40-46 m
    if(k<5&&Math.abs(x)<150){const top=sm((5-k)/3.6)*sm((150-Math.abs(x))/30);y=y*(1-top);}}
  return y;}
const grad=(x,d)=>[(field(x+0.5,d)-field(x-0.5,d)),(field(x,d+0.5)-field(x,d-0.5))];
root.BP={YD,BASE,MID,FAR,HALF,CORNER,MOAT,R,BUMPS,RINGS,sdf,field,h,grad,
  REACH:50,FLAT:34,STAND:24,SHOVE:15,HIT:20,MU:0.12,K:5/7,G:9.81};
})(typeof window!=='undefined'?window:globalThis);
