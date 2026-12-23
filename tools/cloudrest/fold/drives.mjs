// 100 amateur-spread drives from each tee at each target: which fairway bunkers catch them?
import fs from 'fs';process.argv[2]='none';const l=console.log;console.log=()=>{};const {shoot,SH}=await import('./shots.mjs');console.log=l;
const H=JSON.parse(fs.readFileSync('data/holes.json')),h=n=>H.find(q=>q.n==n),yd=m=>Math.round(m/.9144);let sd=9;const rnd=()=>{sd=(sd*1664525+1013904223)%4294967296;return sd/4294967296},gs=()=>Math.sqrt(-2*Math.log(rnd()+1e-9))*Math.cos(6.2832*rnd());
const inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!=(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const CL=['dm','ds','ds2','ds2'];
const AIM={1:{gap:[-316,298]},3:{usual:[156,392],bold:[96,300]},4:{edge:[614,330],inside:[602,330],pocket:[592,330],deep:[584,330]},5:{usual:[424,66],right:[440,62]},7:{east:[-108,-262],west:[-262,-274],ridge:[-186,-388]},8:{left:[-250,36],middle:[-250,14],right:[-250,3]},9:{middle:[122,-290],left:[128,-290],right:[108,-290]}};
const SEC={3:[[[150,378],[76,250]]],8:[[[-246,34],[-60,-22]],[[-246,34],[-60,-28]],[[-246,34],[-60,-1]]]};
const run=(n,a,p,c)=>{const q=h(n),C={},B={};for(let i=0;i<100;i++){const s=SH[c],r=shoot(a,p,c,{Speed:s.Speed*(1+.03*gs()-.008),HLA:2.6*gs(),VLA:s.VLA+1.0*gs(),SpinAxis:5*gs()});C[r.surf]=(C[r.surf]||0)+1;if(r.surf=='bunker'){let k=q.bk.findIndex(b=>inside(b.p,...r.at));B[k]=(B[k]||0)+1}}return JSON.stringify(C)+'  bunker# '+JSON.stringify(B)};
for(const n of (process.env.N||'1 3 4 5 7 8 9').split(' ').map(Number)){const q=h(n);l('\n'+q.no,q.name,'bunkers',q.bk.map((b,i)=>{const c=[0,1].map(k=>b.p.reduce((s,p)=>s+p[k],0)/b.p.length);return i+':'+yd(Math.hypot(c[0]-q.tees[0][0],c[1]-q.tees[0][1]))+'/'+yd(Math.hypot(c[0]-q.pin[0],c[1]-q.pin[1]))}).join(' '));
 for(const [k,p] of Object.entries(AIM[n]))for(const i of [0,1,2,3]){const clubs=(n==3&&k=='usual'||n==7&&k!='ridge')?(n==3?['i5','i7','i8','i9']:['i7','i7','i8','i9']):CL;l(' ',k,'tee',i,clubs[i],run(n,q.tees[i],p,clubs[i]))}
 for(const [a,p] of SEC[n]||[])for(const c of ['i5','i7'])l('  second',c,run(n,a,p,c))}
