// do the banks and ledges that are meant to help really help?
import fs from 'fs';process.argv[2]='none';const l=console.log;console.log=()=>{};const {shoot,SH}=await import('./shots.mjs');console.log=l;
const H=JSON.parse(fs.readFileSync('data/holes.json')),h=n=>H.find(q=>q.n==n),yd=m=>Math.round(m/.9144);
const go=(t,a,p,c,A)=>{for(const x of A){const r=shoot(a,p,c,{HLA:x});console.log(t,c,(x>0?'right ':'left ')+Math.abs(x),'deg ->',r.surf,'z',r.z.toFixed(0),yd(Math.hypot(r.at[0]-p[0],r.at[1]-p[1])),'yd from the pin')}};
go('Wafer',h(6).tees[0],h(6).flag,'i9',[-6,-5,-4,-3,-2,2,3,4,5,6,8]);
go('Parting ridge',h(7).tees[0],[-186,-388],'dm',[-5,-4,-3,-2,-1,1,2,3,4,5]);
for(const [sp] of [[.94],[.97],[1.03],[1.06]]){const q=h(1),r=shoot([-306,290],q.flag,'pw',{Speed:102*sp});console.log('Pass pw x',sp,r.surf,yd(Math.hypot(r.at[0]-q.flag[0],r.at[1]-q.flag[1])))}
