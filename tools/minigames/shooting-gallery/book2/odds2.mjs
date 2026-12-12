import fs from 'fs';
const R=new URL('../../../../src/', import.meta.url).pathname;
const { simulate } = await import(R+'physics.js');
const { CLUBS } = await import(R+'minigames/shape-it-logic.js');
const { amateurMiss, toolBall } = await import(R+'minigames/aim.js');
const sim=b=>simulate(b,{groundAt:()=>-40,flightOnly:true});
const hAt=(P,D)=>{for(let j=1;j<P.length;j++){const a=Math.hypot(P[j-1].p[0],P[j-1].p[2]),b=Math.hypot(P[j].p[0],P[j].p[2]);if(b>=D){const f=(D-a)/((b-a)||1);return P[j-1].p[1]+(P[j].p[1]-P[j-1].p[1])*f;}}return -1e9;};
function solve(t){const D=Math.hypot(t.x,t.d),hla=Math.atan2(t.x,t.d)*180/Math.PI;let ci=-1,best=1e9;
  for(let i=0;i<CLUBS.length;i++){const h=hAt(sim(toolBall(CLUBS[i],1,hla)).pts,D);if(h>=t.y-0.3&&h-t.y<best){best=h-t.y;ci=i;}}
  if(ci<0)return null;let lo=0.3,hi=1,k=1;if(best>0.3){for(let it=0;it<18;it++){k=(lo+hi)/2;if(hAt(sim(toolBall(CLUBS[ci],k,hla)).pts,D)>t.y)hi=k;else lo=k;}}
  return{club:ci,k,ball:toolBall(CLUBS[ci],k,hla)};}
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const ts=JSON.parse(fs.readFileSync('camp.json')).targets;const order=[...ts].sort((a,b)=>a.d-b.d);const N=250;const out={};
for(const sc of [1,1.3]){const per={};
  for(const t of ts){const sol=solve(t);if(!sol){per[t.n]={own:0,any:0,club:'none',k:0};continue;}let own=0,any=0;
    for(let i=0;i<N;i++){const P=sim(amateurMiss(sol.ball,rnd)).pts;let got=null,j=1;
      for(const q of order){while(j<P.length&&-P[j].p[2]<q.d)j++;if(j>=P.length)break;const f=(q.d+P[j-1].p[2])/((-P[j].p[2]+P[j-1].p[2])||1);const x=P[j-1].p[0]+(P[j].p[0]-P[j-1].p[0])*f,y=P[j-1].p[1]+(P[j].p[1]-P[j-1].p[1])*f;
        if(y<-6)break;if(Math.abs(x-q.x)<=q.w*sc/2&&Math.abs(y-q.y)<=q.h*sc/2){got=q;break;}}
      if(got===t)own++;if(got)any++;}
    per[t.n]={own:own/N,any:any/N,club:CLUBS[sol.club].name,k:+sol.k.toFixed(2)};}
  const a=Object.values(per);out['s'+sc]={per,own:a.reduce((p,c)=>p+c.own,0)/a.length,any:a.reduce((p,c)=>p+c.any,0)/a.length};
  console.log('scale',sc,'aimed',(100*out['s'+sc].own).toFixed(0),'anything',(100*out['s'+sc].any).toFixed(0));}
const p=out.s1.per;console.log('none',ts.filter(t=>p[t.n].club==='none').map(t=>t.n+' '+t.name).join(', '));
console.log('k>=0.9:',ts.filter(t=>p[t.n].k>=0.9).length,' k<0.75:',ts.filter(t=>p[t.n].k<0.75).map(t=>t.n+' '+t.name+' '+p[t.n].club+' '+p[t.n].k).join('; '));
const cl={};for(const t of ts){cl[p[t.n].club]=(cl[p[t.n].club]||0)+1;}console.log(JSON.stringify(cl));
fs.writeFileSync('odds2.json',JSON.stringify(out));
