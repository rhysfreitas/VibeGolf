import fs from 'fs'; import vm from 'vm';
vm.runInThisContext(fs.readFileSync(new URL('course.js',import.meta.url),'utf8'));
const R=new URL('../../../src/', import.meta.url).href;
const { simulate } = await import(R+'physics.js'); const { CLUBS:ALL } = await import(R+'world/clubs.js');
const { amateurMiss, toolBall, landOf } = await import(R+'minigames/aim.js');
const {Z,BEACON,h,local}=WF;
const CL=['DR','3W','5W','3H','4i','5i','6i','7i','8i','9i','PW','52°','56°','60°'].map(id=>ALL.find(c=>c.id===id));
const ground=(x,z)=>h(x,-z);
// only the flight matters: the fix is counted where the ball lands, so stop the run-out early with sticky ground
const land=b=>{const r=simulate(b,{groundAt:ground,surfaceAt:()=>'rough'}),l=landOf(r);return{x:l[0],d:-l[2]};};
function solve(g){const D=Math.hypot(g.x,g.d),hla=Math.atan2(g.x,g.d)*180/Math.PI;let ci=0;
  for(let i=CL.length-1;i>=0;i--){const l=land(toolBall(CL[i],1,hla));if(Math.hypot(l.x,l.d)>=D-1){ci=i;break;}}
  let lo=0.3,hi=1,k=1,l=land(toolBall(CL[ci],1,hla));const reach=Math.hypot(l.x,l.d);
  if(reach>D-1){for(let it=0;it<16;it++){k=(lo+hi)/2;l=land(toolBall(CL[ci],k,hla));if(Math.hypot(l.x,l.d)>D-1)hi=k;else lo=k;}}
  return{ci,k,ball:toolBall(CL[ci],k,hla),l,reach};}
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;const N=300,out={};
for(const g of [...Z,BEACON]){const s=solve(g);const L0=local(g,s.l.x,s.l.d);let a=0,b=0;
  for(let i=0;i<N;i++){const l=land(amateurMiss(s.ball,rnd));const e=local(g,l.x,l.d).e;if(e<=1)a++;if(e<=1.3)b++;}
  out[g.n]={club:CL[s.ci].id,k:+s.k.toFixed(2),ideal:+L0.e.toFixed(2),A:a/N,B:b/N,y:+g.y.toFixed(1)};
  console.log(String(g.n).padStart(2),g.name.padEnd(18),(Math.hypot(g.x,g.d)/0.9144).toFixed(0).padStart(4)+'yd','y',g.y.toFixed(1).padStart(6),CL[s.ci].id.padEnd(3),s.k.toFixed(2),'reach',(s.reach/0.9144).toFixed(0),'ideal e',L0.e.toFixed(2),'A',(100*a/N).toFixed(0),'B',(100*b/N).toFixed(0));}
const v=Z.map(z=>out[z.n]),av=k=>v.reduce((p,c)=>p+c[k],0)/v.length;out.all={A:av('A'),B:av('B')};
console.log('ALL A',(100*out.all.A).toFixed(0),'B',(100*out.all.B).toFixed(0));
fs.writeFileSync(new URL('odds.json',import.meta.url),JSON.stringify(out));
