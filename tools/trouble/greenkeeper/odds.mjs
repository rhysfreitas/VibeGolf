import fs from 'fs'; import vm from 'vm';
vm.runInThisContext(fs.readFileSync(new URL('course.js',import.meta.url),'utf8'));
const R=new URL('../../../src/', import.meta.url).href;
const { simulate } = await import(R+'physics.js'); const { CLUBS:ALL } = await import(R+'world/clubs.js');
const { amateurMiss, toolBall, landOf } = await import(R+'minigames/aim.js');
const {G,h,onGreen,local}=GK;
const CL=['DR','3W','5W','3H','4i','5i','6i','7i','8i','9i','PW','52°','56°','60°'].map(id=>ALL.find(c=>c.id===id));
const ground=(x,z)=>h(x,-z), surf=(x,z)=>G.some(g=>onGreen(g,x,-z))?'green':'fairway';
const sim=b=>simulate(b,{groundAt:ground,surfaceAt:surf});
const land=b=>{const r=sim(b),l=landOf(r),e=r.pts[r.pts.length-1].p;return{x:l[0],d:-l[2],ex:e[0],ed:-e[2],r};};
function solve(g){const D=Math.hypot(g.x,g.d),hla=Math.atan2(g.x,g.d)*180/Math.PI;let ci=0;
  for(let i=CL.length-1;i>=0;i--){const l=land(toolBall(CL[i],1,hla));if(Math.hypot(l.x,l.d)>=D-1.5){ci=i;break;}}
  let lo=0.3,hi=1,k=1,l=land(toolBall(CL[ci],1,hla));
  if(Math.hypot(l.x,l.d)>D-1.5){for(let it=0;it<16;it++){k=(lo+hi)/2;l=land(toolBall(CL[ci],k,hla));if(Math.hypot(l.x,l.d)>D-1.5)hi=k;else lo=k;}}
  return{ci,k,ball:toolBall(CL[ci],k,hla),l};}
let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;const N=300,out={};
for(const g of G){const s=solve(g);const L0=local(g,s.l.x,s.l.d);let a=0,b=0,any=0,stay=0,gop=0,prox=0,np=0;
  for(let i=0;i<N;i++){const l=land(amateurMiss(s.ball,rnd));const e=local(g,l.x,l.d).e;if(e<=1){a++;prox+=Math.hypot(l.x-g.x,l.d-g.d);np++;}if(e<=1.3)b++;if(G.some(q=>onGreen(q,l.x,l.d)))any++;if(local(g,l.ex,l.ed).e<=1)stay++;
    // the gopher: an upright 3 x 3.6 m figure at the middle of the green, hit in flight
    const P=l.r.pts;for(let j=1;j<P.length;j++){if(-P[j].p[2]>=g.d){const f=(g.d+P[j-1].p[2])/((-P[j].p[2]+P[j-1].p[2])||1);const x=P[j-1].p[0]+(P[j].p[0]-P[j-1].p[0])*f,y=P[j-1].p[1]+(P[j].p[1]-P[j-1].p[1])*f;if(Math.abs(x-g.x)<=1.5&&y>=g.y&&y<=g.y+3.6)gop++;break;}}}
  out[g.n]={club:CL[s.ci].id,k:+s.k.toFixed(2),ideal:+L0.e.toFixed(2),A:a/N,B:b/N,any:any/N,stay:stay/N,gopher:gop/N,prox:np?prox/np:0,y:+g.y.toFixed(1)};
  console.log(String(g.n).padStart(2),g.name.padEnd(13),(Math.hypot(g.x,g.d)/0.9144).toFixed(0).padStart(4)+'yd','y',g.y.toFixed(1).padStart(6),CL[s.ci].id.padEnd(3),s.k.toFixed(2),'ideal e',L0.e.toFixed(2),'A',(100*a/N).toFixed(0),'B',(100*b/N).toFixed(0),'any',(100*any/N).toFixed(0),'stay',(100*stay/N).toFixed(0),'gopher',(100*gop/N).toFixed(0));}
const v=Object.values(out),av=k=>v.reduce((p,c)=>p+c[k],0)/v.length;out.all={A:av('A'),B:av('B'),any:av('any'),gopher:av('gopher'),stay:av('stay')};
console.log('ALL A',(100*out.all.A).toFixed(0),'B',(100*out.all.B).toFixed(0),'any',(100*out.all.any).toFixed(0),'gopher',(100*out.all.gopher).toFixed(0),'stay',(100*out.all.stay).toFixed(0));
fs.writeFileSync(new URL('odds.json',import.meta.url),JSON.stringify(out));
