import fs from 'fs';
const R=new URL('../../../../src/', import.meta.url).pathname;
const { simulate } = await import(R+'physics.js');
const { CLUBS } = await import(R+'minigames/shape-it-logic.js');
const { toolBall } = await import(R+'minigames/aim.js');
const sim=b=>simulate(b,{groundAt:()=>-40,flightOnly:true});
const hAt=(P,D)=>{for(let j=1;j<P.length;j++){const a=-P[j-1].p[2],b=-P[j].p[2];if(b>=D){const f=(D-a)/((b-a)||1);return P[j-1].p[1]+(P[j].p[1]-P[j-1].p[1])*f;}}return -1e9;};
const ts=JSON.parse(fs.readFileSync('targets.json'));const out={};
for(const n of [4,19,25,32,47]){const t0=ts.find(q=>q.n===n);const t={...t0,d:Math.hypot(t0.x,t0.d)};let ci=0;for(let i=CLUBS.length-1;i>=0;i--){if(hAt(sim(toolBall(CLUBS[i],1,0)).pts,t.d)>=t.y){ci=i;break;}}let lo=.3,hi=1,k=1;for(let it=0;it<18;it++){k=(lo+hi)/2;if(hAt(sim(toolBall(CLUBS[ci],k,0)).pts,t.d)>t.y)hi=k;else lo=k;}
 const P=sim(toolBall(CLUBS[ci],k,0)).pts;out[n]={club:CLUBS[ci].name,k,name:t.name,d:t.d,y:t.y,pts:P.filter(p=>-p.p[2]<=t.d+0.5).map(p=>[+(-p.p[2]).toFixed(1),+p.p[1].toFixed(1)])};console.log(n,t.name,CLUBS[ci].name,k.toFixed(2),out[n].pts.length);}
fs.writeFileSync('flights.json',JSON.stringify(out));
