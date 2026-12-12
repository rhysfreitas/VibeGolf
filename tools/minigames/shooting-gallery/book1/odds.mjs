import fs from 'fs';
const R=new URL('../../../../src/', import.meta.url).pathname;
const { simulate } = await import(R+'physics.js');
const { CLUBS } = await import(R+'minigames/shape-it-logic.js');
const { amateurMiss } = await import(R+'minigames/aim.js');
const { toolBall } = await import(R+'minigames/aim.js');
const hAt=(P,D)=>{for(let j=1;j<P.length;j++){const a=Math.hypot(P[j-1].p[0],P[j-1].p[2]),b=Math.hypot(P[j].p[0],P[j].p[2]);if(b>=D){const f=(D-a)/((b-a)||1);return P[j-1].p[1]+(P[j].p[1]-P[j-1].p[1])*f;}}return -1e9;};
function solveAim(sim,clubs,aim){const D=Math.hypot(aim.x,aim.z),hla=Math.atan2(aim.x,-aim.z)*180/Math.PI;let ci=0;for(let i=clubs.length-1;i>=0;i--){if(hAt(sim(toolBall(clubs[i],1,hla)).pts,D)>=aim.y){ci=i;break;}}let lo=0.3,hi=1,k=1;for(let it=0;it<18;it++){k=(lo+hi)/2;if(hAt(sim(toolBall(clubs[ci],k,hla)).pts,D)>aim.y)hi=k;else lo=k;}return{club:ci,k,ball:toolBall(clubs[ci],k,hla)};}
const sim=b=>simulate(b,{groundAt:()=>-40,flightOnly:true});
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
function run(ts, floor, N, scale=1){
  const planes=[...new Set(ts.map(t=>t.d))].sort((a,b)=>a-b);
  const per={};
  for(const t of ts){ const sol=solveAim(sim,CLUBS,{x:t.x,y:t.y,z:-t.d}); let own=0,any=0;
    for(let i=0;i<N;i++){ const P=sim(amateurMiss(sol.ball,rnd)).pts; let got=null;
      for(const D of planes){ let p=null; for(let j=1;j<P.length;j++){ if(-P[j].p[2]>=D){const f=(D+P[j-1].p[2])/((-P[j].p[2]+P[j-1].p[2])||1); p=[0,1].map(k=>P[j-1].p[k]+(P[j].p[k]-P[j-1].p[k])*f); break; } }
        if(!p||p[1]<floor(D)) break;
        for(const q of ts){ if(q.d===D&&Math.abs(p[0]-q.x)<=q.w*scale/2&&Math.abs(p[1]-q.y)<=q.h*scale/2){got=q;break;} }
        if(got) break; }
      if(got===t) own++; if(got) any++; }
    per[t.n]={own:own/N,any:any/N,club:CLUBS[sol.club].name,k:+sol.k.toFixed(2)}; }
  return per; }
const ts=JSON.parse(fs.readFileSync('targets.json'));
const floorNew=D=>-27+ (D-68)*0.2; // rising ground, well under every target
const out={};
for(const sc of [1,1.3]){ const per=run(ts,floorNew,200,sc); const tiers={};
  for(const t of ts){ (tiers[t.tier]??=[]).push(per[t.n]); }
  out['new'+sc]={per,tiers:Object.fromEntries(Object.entries(tiers).map(([k,a])=>[k,{own:a.reduce((p,c)=>p+c.own,0)/a.length,any:a.reduce((p,c)=>p+c.any,0)/a.length}]))};
  console.log('scale',sc); for(const [k,v] of Object.entries(out['new'+sc].tiers)) console.log(' tier',k,'aimed',(100*v.own).toFixed(0)+'%','anything',(100*v.any).toFixed(0)+'%');
  const all=Object.values(per); console.log(' all aimed',(100*all.reduce((p,c)=>p+c.own,0)/all.length).toFixed(0),'anything',(100*all.reduce((p,c)=>p+c.any,0)/all.length).toFixed(0)); }
// today's Tin Gallery (Amateur sizes; ducks frozen mid-rail; squares of equal area for the round ones)
const Y=0.9144, e=0.886; let n=100;
const tin=[...[-27,-9,9,27].map(x=>({n:n++,row:'cans',x,y:3.6,d:75*Y,w:4,h:5.4})),...[-18,18].map(x=>({n:n++,row:'boards',x,y:10,d:120*Y,w:10.8*e,h:10.8*e})),...[0,1,2,3,4].map(i=>({n:n++,row:'ducks',x:-40+20*i,y:14,d:150*Y,w:7.5*e,h:6*e})),{n:n++,row:'bell',x:0,y:26,d:210*Y,w:6.8*e,h:6.8*e}];
const pt=run(tin,()=>0,300); const rows={};
for(const t of tin){ (rows[t.row]??=[]).push(pt[t.n]); }
out.tin=Object.fromEntries(Object.entries(rows).map(([k,a])=>[k,{own:a.reduce((p,c)=>p+c.own,0)/a.length,any:a.reduce((p,c)=>p+c.any,0)/a.length}]));
console.log('tin',JSON.stringify(out.tin));
const ta=Object.values(pt); console.log('tin all aimed',(100*ta.reduce((p,c)=>p+c.own,0)/ta.length).toFixed(0),'anything',(100*ta.reduce((p,c)=>p+c.any,0)/ta.length).toFixed(0));
out.clubs=Object.fromEntries(ts.map(t=>[t.n,out.new1.per[t.n].club+' '+Math.round(out.new1.per[t.n].k*100)+'%']));fs.writeFileSync('odds.json',JSON.stringify(out));
