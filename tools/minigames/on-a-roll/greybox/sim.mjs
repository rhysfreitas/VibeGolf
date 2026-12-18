// Big Push with the game's own flight: shield length, roll on the slopes, and endless runs.
import fs from 'fs'; import vm from 'vm';
{const dm=process.argv.find(a=>a.startsWith('--drop='));if(dm)globalThis.BP_DROP=+dm.split('=')[1];}
vm.runInThisContext(fs.readFileSync(new URL('course.js',import.meta.url),'utf8'));
const S=new URL('../../../../src/', import.meta.url).href;
const { simulate } = await import(S+'physics.js'); const { CLUBS:ALL } = await import(S+'world/clubs.js');
const { amateurMiss, toolBall } = await import(S+'minigames/aim.js');
const B=globalThis.BP,{RINGS,MID,FAR,BASE}=B;let R=B.R;{const a=process.argv.find(x=>x.startsWith("--R="));if(a){R=+a.split("=")[1];B.R=R;}}
const CL=['DR','3W','5W','3H','4i','5i','6i','7i','8i','9i','PW','52°','56°','60°'].map(id=>ALL.find(c=>c.id===id));
let sd=17;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
const ARG=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')));
const FLATG=ARG.flat==='1';
// world <-> a tee's own frame (tee 0 = A, tee 1 = B, facing back)
const toW=(t,x,d)=>t?[-x,FAR-d]:[x,d];
const gW=(x,d)=>B.sdf(x,d)<=0?(FLATG?BASE:B.field(x,d)):B.h(x,d);
const groundOf=t=>(x,z)=>{const [wx,wd]=toW(t,x,-z);return gW(wx,wd);};
const fly=(t,ball)=>simulate(ball,{groundAt:groundOf(t),surfaceAt:()=>'rough'}).pts;
const landPt=pts=>(pts.find(p=>p.phase!=='flight')||pts[pts.length-1]).p;
// club and swing length by distance, to ground at field level
const TAB=[];{const g=()=>BASE;const land=b=>{const l=landPt(simulate(b,{groundAt:g,surfaceAt:()=>'rough'}).pts);return Math.hypot(l[0],l[2]);};
 for(let D=40;D<=235;D+=2.5){let e=null;for(let i=CL.length-1;i>=0;i--){if(land(toolBall(CL[i],1,0))<D)continue;let lo=0.3,hi=1;for(let it=0;it<16;it++){const k=(lo+hi)/2;if(land(toolBall(CL[i],k,0))>=D)hi=k;else lo=k;}e={c:CL[i],k:hi};break;}TAB.push(e);}}
const ballFor=(t,wx,wd)=>{const [x,d]=toW(t,wx,wd);const D=Math.hypot(x,d);const e=TAB[Math.max(0,Math.min(TAB.length-1,Math.round((D-40)/2.5)))];return e?toolBall(e.c,e.k,Math.atan2(x,d)*180/Math.PI):null;};
// one swing at the world as it is: what the flight does to the snowball
function strike(t,ball,C){const pts=fly(t,ball);const cy=gW(C[0],C[1])+R*0.94;let prev=null;
  for(const q of pts){const [wx,wd]=toW(t,q.p[0],-q.p[2]);const cur=[wx,q.p[1],wd];
    if(prev){for(let s=0;s<=1;s+=0.25){const px=prev[0]+(cur[0]-prev[0])*s,py=prev[1]+(cur[1]-prev[1])*s,pd=prev[2]+(cur[2]-prev[2])*s;
      if(Math.hypot(px-C[0],py-cy,pd-C[1])<=R){const nx=C[0]-px,nd=C[1]-pd,nl=Math.hypot(nx,nd)||1;const fx=cur[0]-prev[0],fd=cur[2]-prev[2],fl=Math.hypot(fx,fd)||1;
        const along=Math.max(0.5,(nx*fx+nd*fd)/(nl*fl));return{kind:'hit',dir:[nx/nl,nd/nl],dist:B.HIT*along,at:[px,pd]};}}}
    if(q.phase!=='flight'){const m=Math.hypot(C[0]-wx,C[1]-wd);if(m>B.REACH)return{kind:'miss',at:[wx,wd],m};
      const f=m<=B.FLAT?1:(B.REACH-m)/(B.REACH-B.FLAT);const rad=[(C[0]-wx)/m,(C[1]-wd)/m];
      if(MOM){const T=toW(t,0,0);let fl=[wx-T[0],wd-T[1]];const l=Math.hypot(...fl);fl=[fl[0]/l,fl[1]/l];const v=[fl[0]+KR*rad[0],fl[1]+KR*rad[1]],vl=Math.hypot(...v);
        return{kind:'shove',dir:[v[0]/(vl||1),v[1]/(vl||1)],dist:B.SHOVE*f*(FIX?Math.min(1,vl/FIX):vl/(1+KR)),at:[wx,wd],m};}
      return{kind:'shove',dir:rad,dist:B.SHOVE*f,at:[wx,wd],m};}
    prev=cur;}
  return{kind:'miss',at:[0,0],m:999};}
// the roll: a rolling sphere on the slopes with rolling resistance. Returns the path.
function roll(C,dir,dist){const a=B.MU*B.G;let v=Math.sqrt(2*a*dist),vx=dir[0]*v,vd=dir[1]*v,x=C[0],d=C[1];const path=[[x,d]];const dt=0.05;
  for(let i=0;i<1200;i++){const sp=Math.hypot(vx,vd);const g=FLATG?[0,0]:B.grad(x,d);const ax=-B.K*B.G*g[0],ad=-B.K*B.G*g[1];
    if(sp<0.12&&Math.hypot(ax,ad)<a)break;const fx=sp>1e-6?-a*vx/sp:0,fd=sp>1e-6?-a*vd/sp:0;
    vx+=(ax+fx)*dt;vd+=(ad+fd)*dt;if(sp<0.3&&vx*dir[0]+vd*dir[1]<0&&Math.hypot(ax,ad)<a){break;}x+=vx*dt;d+=vd*dt;path.push([x,d]);if(B.sdf(x,d)>0)break;}
  return path;}
// ---- a player's choice of shot
function plan(t,C,G){const T=toW(t,0,0);let u=[G[0]-C[0],G[1]-C[1]];const r=Math.hypot(...u);u=[u[0]/r,u[1]/r];let a=[C[0]-T[0],C[1]-T[1]];const al=Math.hypot(...a);a=[a[0]/al,a[1]/al];
  if(MOM&&KR>1){const cs=a[0]*u[0]+a[1]*u[1];if(cs>0.9&&r>14)return{aim:C,kind:'hit'};
    const lam=cs+Math.sqrt(KR*KR-1+cs*cs);const rr=[(lam*u[0]-a[0])/KR,(lam*u[1]-a[1])/KR];const full=B.SHOVE*lam/(1+KR);const want=Math.min(1,r/full);
    let m=want>0.8?B.STAND:B.FLAT+(B.REACH-B.FLAT)*(1-want);let L=[C[0]-rr[0]*m,C[1]-rr[1]*m];
    const rel=[L[0]-C[0],L[1]-C[1]],along=rel[0]*a[0]+rel[1]*a[1],side=Math.abs(rel[0]*-a[1]+rel[1]*a[0]);
    if(along>-R&&along<SHIELD&&side<R+1.5){m=Math.max(m,SHIELD+5);L=[C[0]-rr[0]*m,C[1]-rr[1]*m];}
    return{aim:L,kind:'push'};}
  if(MOM){const cs=a[0]*u[0]+a[1]*u[1];if(cs>0.9&&r>14)return{aim:C,kind:'hit'};if(cs<+(ARG.minc||-0.5))return null;
    const sn=a[0]*u[1]-a[1]*u[0];const MAXP=Math.asin(KR)*0.92;let phi=Math.atan2(sn,cs);phi=Math.max(-MAXP,Math.min(MAXP,phi));
    const uc=[a[0]*Math.cos(phi)-a[1]*Math.sin(phi),a[0]*Math.sin(phi)+a[1]*Math.cos(phi)],c2=Math.cos(phi);const lam=c2+Math.sqrt(Math.max(0,KR*KR-(1-c2*c2)));
    const rr=[(lam*uc[0]-a[0])/KR,(lam*uc[1]-a[1])/KR];const want=Math.min(1,r/(B.SHOVE*(FIX?Math.min(1,lam/FIX):lam/(1+KR))));const m=want>0.8?B.STAND:B.FLAT+(B.REACH-B.FLAT)*(1-want);
    return{aim:[C[0]-rr[0]*m,C[1]-rr[1]*m],kind:'push'};}
  if(DRIVE){const cs=a[0]*u[0]+a[1]*u[1],sn=a[0]*u[1]-a[1]*u[0];   // sn>0: the ring is to the left of my line (in x,d axes)
    if(cs>0.45&&r>10){const phi=Math.max(-0.7,Math.min(0.7,Math.asin(Math.max(-1,Math.min(1,sn)))));const off=R*Math.sin(phi)*0.9;   // strike the side away from where it should go
      const px=-a[1],pd=a[0];return{aim:[C[0]+px*off*-1*-1*( -1),C[1]+pd*off*-1*-1*(-1)],kind:'hit'};}}
  else if(a[0]*u[0]+a[1]*u[1]>0.8&&r>14)return{aim:C,kind:'hit'};
  for(const deg of [0,15,-15,30,-30,45,-45,60,-60]){const q=deg*Math.PI/180,c=Math.cos(q),s=Math.sin(q),v=[u[0]*c-u[1]*s,u[0]*s+u[1]*c];
    const m=r>B.SHOVE*0.8?B.STAND:B.FLAT+(B.REACH-B.FLAT)*(1-r/B.SHOVE);const L=[C[0]-v[0]*m,C[1]-v[1]*m];
    const rel=[L[0]-C[0],L[1]-C[1]],along=rel[0]*a[0]+rel[1]*a[1],side=Math.abs(rel[0]*-a[1]+rel[1]*a[0]);
    if(along>-R&&along<SHIELD&&side<R+1.5){const m2=SHIELD+PULL;if(PULL>0&&m2<=B.REACH-4){const L2=[C[0]-v[0]*m2,C[1]-v[1]*m2];return{aim:L2,kind:'pull'};}continue;}if(v[0]*u[0]+v[1]*u[1]<0.45)break;return{aim:L,kind:'push'};}
  return null;}
const DRIVE=ARG.mode==='drive',MOM=ARG.model==='mom',KR=+(ARG.kr||0.8),FIX=+(ARG.fix||0);if(ARG.hit)B.HIT=+ARG.hit;if(ARG.shove)B.SHOVE=+ARG.shove;const SHIELD=+(ARG.shieldLen||26),PULL=+(ARG.pull||0);if(ARG.flatR)B.FLAT=+ARG.flatR;if(ARG.reach)B.REACH=+ARG.reach;if(ARG.R){B.R=+ARG.R;}if(ARG.stand)B.STAND=+ARG.stand;
function run({bonus=30,start=180,players=[0,1],gap=20,log=false}={}){let C=[RINGS[0].x,RINGS[0].d],last=C.slice(),cur=0,hist=[0];const pick=()=>{let o;do{o=Math.floor(rnd()*RINGS.length);}while(hist.slice(-2).includes(o));return o;};
  let live=pick();hist.push(live);let clock=start,t=0,rings=0;const st={sw:0,hit:0,shove:0,miss:0,wait:0,fall:0,good:0};const events=[];
  const next=players.map((p,i)=>gap*(i+1)/players.length);
  while(clock>0&&t<1500){let i=0;for(let k=1;k<next.length;k++)if(next[k]<next[i])i=k;const dt=next[i]-t;clock-=dt;t=next[i];next[i]+=gap;if(clock<=0)break;
    const tee=players[i],G=[RINGS[live].x,RINGS[live].d];const p=plan(tee,C,G);if(!p){st.wait++;continue;}
    const s=strike(tee,amateurMiss(ballFor(tee,p.aim[0],p.aim[1]),rnd),C);st.sw++;st[s.kind]++;
    if(s.kind==='miss'){if(log)events.push({t,tee,kind:'miss',at:s.at});continue;}
    const u=[G[0]-C[0],G[1]-C[1]],ul=Math.hypot(...u);if((s.dir[0]*u[0]+s.dir[1]*u[1])/ul>Math.cos(35*Math.PI/180))st.good++;
    const path=roll(C,s.dir,s.dist);let got=false;for(const q of path)if(Math.hypot(q[0]-G[0],q[1]-G[1])<15){got=true;break;}
    const end=path[path.length-1];if(log)events.push({t,tee,kind:s.kind,at:s.at,path:path.filter((_,j)=>j%6===0).concat([end]),got});
    if(B.sdf(end[0],end[1])>0){st.fall++;C=last.slice();}else C=end;
    if(got){rings++;clock+=bonus;last=G.slice();live=pick();hist.push(live);}}
  return{rings,t,st,events};}
if(ARG.runs){const N=+ARG.runs;const out={};
  const SETS=ARG.four?[['four +30',{bonus:30,players:[0,1,0,1]}],['four +15',{bonus:15,players:[0,1,0,1]}]]:ARG.quick?[['pair +30',{bonus:30}],['same side +30',{bonus:30,players:[0,0]}]]:[['pair +30',{bonus:30}],['pair +25',{bonus:25}],['pair +20',{bonus:20}],['same side +30',{bonus:30,players:[0,0]}],['four +30',{bonus:30,players:[0,1,0,1]}]];
  for(const [name,o] of SETS){
    const r=[];const tot={sw:0,hit:0,shove:0,miss:0,wait:0,fall:0,good:0};for(let i=0;i<N;i++){const q=run(o);r.push(q);for(const k in tot)tot[k]+=q.st[k];}
    const rs=r.map(q=>q.rings).sort((a,b)=>a-b),ts=r.map(q=>q.t/60).sort((a,b)=>a-b),pc=(a,p)=>a[Math.floor((a.length-1)*p)];
    out[name]={rings:rs.reduce((a,b)=>a+b)/N,r10:pc(rs,.1),r50:pc(rs,.5),r90:pc(rs,.9),min:ts.reduce((a,b)=>a+b)/N,m10:pc(ts,.1),m50:pc(ts,.5),m90:pc(ts,.9),
      perRing:tot.sw/Math.max(1,rs.reduce((a,b)=>a+b)),hit:tot.hit/tot.sw,shove:tot.shove/tot.sw,miss:tot.miss/tot.sw,good:tot.good/tot.sw,fall:tot.fall/N,wait:tot.wait/N};
    console.log(name,JSON.stringify(out[name],(k,v)=>typeof v==='number'?+v.toFixed(2):v));}
  fs.writeFileSync((ARG.out||'runs')+'.json',JSON.stringify(out));}
if(ARG.sample){sd=+ARG.sample;const q=run({log:true});fs.writeFileSync('sample.json',JSON.stringify(q));console.log('sample',q.rings,'rings',(q.t/60).toFixed(1),'min',JSON.stringify(q.st));}

// ---- the shield: an Ideal shot aimed m metres straight behind the ball, from tee A
if(ARG.shield){for(const cd of [96,MID,160]){const C=[0,cd];let out=[];for(let m=12;m<=44;m+=2){const b=ballFor(0,0,cd+m);const s=strike(0,b,C);out.push(m+':'+(s.kind==='hit'?'HIT':'ok'));}console.log('ball at',Math.round(cd/B.YD),'yd',out.join(' '));}
  for(const cd of [MID]){for(const off of [0,6,10,12,14]){let out=[];for(let m=12;m<=44;m+=4){const s=strike(0,ballFor(0,off,cd+m),[0,cd]);out.push(m+':'+(s.kind==='hit'?'HIT':'ok'));}console.log(' side offset',off,out.join(' '));}}}
