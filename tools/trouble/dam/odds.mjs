// Hit odds for the dam grey-box with the game's physics and amateurMiss. The face slopes, so a ball lands on it:
// a bay is a landing area like any other scene's. The barge's hopper is landed in too.
import fs from 'fs'; import vm from 'vm';
vm.runInThisContext(fs.readFileSync(new URL('course.js',import.meta.url),'utf8'));
const R=new URL('../../../src/', import.meta.url).href;
const { simulate } = await import(R+'physics.js'); const { CLUBS:ALL } = await import(R+'world/clubs.js');
const { amateurMiss, toolBall, landOf } = await import(R+'minigames/aim.js');
const {Z,BARGE,h,local,WATER,DAM}=DM;
const CL=['DR','3W','5W','3H','4i','5i','6i','7i','8i','9i','PW','52°','56°','60°'].map(id=>ALL.find(c=>c.id===id));
const ground=(x,z)=>Math.max(h(x,-z),WATER);
const land=(b,g=ground)=>{const l=landOf(simulate(b,{groundAt:g,surfaceAt:()=>'rough'}));return{x:l[0],d:-l[2],y:l[1]};};
// the swing that lands on (x, d): the shortest club that gets there, trimmed. Past the bay means further up the face or over the top.
function solve(g,gr=ground,clubs=CL){const D=Math.hypot(g.x,g.d),hla=Math.atan2(g.x,g.d)*180/Math.PI;const far=l=>Math.hypot(l.x,l.d)>=D;
  for(let i=clubs.length-1;i>=0;i--){if(!far(land(toolBall(clubs[i],1,hla),gr)))continue;let lo=0.3,hi=1;
    for(let it=0;it<18;it++){const k=(lo+hi)/2;if(far(land(toolBall(clubs[i],k,hla),gr)))hi=k;else lo=k;}
    return{c:clubs[i],k:hi,ball:toolBall(clubs[i],hi,hla)};}
  return null;}
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;const N=300,out={};const why={bay:0,face:0,key:0,water:0,over:0,rock:0};
for(const g of Z){const s=solve(g);if(!s){console.log('NO',g.n,CL.map(c=>{const l=land(toolBall(c,1,Math.atan2(g.x,g.d)*57.2958));return c.id+':'+Math.hypot(l.x,l.d).toFixed(0)}).join(' '));continue;}const l0=land(s.ball),L0=local(g,l0.x,l0.d);let a=0,b=0,any=0;
  for(let i=0;i<N;i++){const l=land(amateurMiss(s.ball,rnd));const e=local(g,l.x,l.d).e;if(e<=1)a++;if(e<=1.3)b++;const k=DAM.onDam(l.x,l.d);
    if(Z.some(z=>local(z,l.x,l.d).e<=1)){any++;why.bay++;}else if(k.r<0)why.over++;else if(l.y<=WATER+0.05)why.water++;else if(k.r<26&&k.s>DAM.KS[0]&&k.s<DAM.KS[1])why.key++;else if(k.r<26&&k.s>0&&k.s<1)why.face++;else why.rock++;}
  out[g.n]={club:s.c.id,k:+s.k.toFixed(2),A:a/N,B:b/N,any:any/N};
  console.log(String(g.n).padStart(2),g.name.padEnd(16),(Math.hypot(g.x,g.d)/0.9144).toFixed(0).padStart(4)+'yd','y',g.y.toFixed(0).padStart(3),s.c.id.padEnd(3),s.k.toFixed(2),'ideal e',L0.e.toFixed(2),'A',(100*a/N).toFixed(0),'B',(100*b/N).toFixed(0),'any',(100*any/N).toFixed(0));}
const v=Z.map(z=>out[z.n]),av=k=>v.reduce((p,c)=>p+c[k],0)/v.length;out.all={A:av('A'),B:av('B'),any:av('any')};
out.why=Object.fromEntries(Object.entries(why).map(([k,n])=>[k,n/(N*Z.length)]));
console.log('ALL A',(100*out.all.A).toFixed(0),'B',(100*out.all.B).toFixed(0),'any bay',(100*out.all.any).toFixed(0),JSON.stringify(out.why));
// the barge's hopper: [yd, radius m]
const CS=['9i','PW','52°','56°','60°'].map(id=>ALL.find(c=>c.id===id));out.barge=[];const brg=Math.atan2(BARGE.x,BARGE.d),top=WATER+BARGE.deck;
const BY=Math.round(Math.hypot(BARGE.x,BARGE.d)/0.9144);for(const [yd,r] of [[BY,3],[BY,4],[BY,4.5],[BY,5]]){const D=yd*0.9144,x=D*Math.sin(brg),d=D*Math.cos(brg);
  const g2=(px,pz)=>Math.hypot(px-x,-pz-d)<9?top:ground(px,pz);const s=solve({x,d},g2,CS);let a=0,b=0;
  for(let i=0;i<500;i++){const l=land(amateurMiss(s.ball,rnd),g2);const e=Math.hypot(l.x-x,l.d-d);if(e<=r)a++;if(e<=r*1.3)b++;}
  out.barge.push({yd,r,club:s.c.id,k:+s.k.toFixed(2),A:a/500,B:b/500});
  console.log('barge',yd+'yd','hopper',(2*r).toFixed(1)+' m',s.c.id,s.k.toFixed(2),'A',(100*a/500).toFixed(0),'B',(100*b/500).toFixed(0));}
fs.writeFileSync(new URL('odds.json',import.meta.url),JSON.stringify(out));
