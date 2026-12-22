import fs from 'fs';import {simulate} from '../../src/physics.js';
const M=JSON.parse(fs.readFileSync('data/land.json')),L=new Float32Array(fs.readFileSync('data/land.f32').buffer.slice(0)),K=fs.readFileSync('data/surf.u8'),H=JSON.parse(fs.readFileSync('holes.json'));
export const g=(x,y)=>{const i=x-M.x0,j=y-M.y0,a=Math.floor(i),b=Math.floor(j),u=i-a,v=j-b,q=(m,n)=>L[n*M.w+m];return(q(a,b)*(1-u)+q(a+1,b)*u)*(1-v)+(q(a,b+1)*(1-u)+q(a+1,b+1)*u)*v};
const NM=['rough','fairway','green','sand','LAVA'];const sf=(x,y)=>NM[K[Math.round(y-M.y0)*M.w+Math.round(x-M.x0)]];
const SH={dr:{Speed:167,VLA:10.9,TotalSpin:2686},dm:{Speed:150,VLA:12,TotalSpin:3000},ds:{Speed:132,VLA:13,TotalSpin:3300},w3:{Speed:158,VLA:9.2,TotalSpin:3655},w3m:{Speed:142,VLA:11,TotalSpin:3900},h:{Speed:146,VLA:10.2,TotalSpin:4437},i4:{Speed:137,VLA:11,TotalSpin:4836},i5:{Speed:132,VLA:12.1,TotalSpin:5361},i6:{Speed:127,VLA:14.1,TotalSpin:6231},i7:{Speed:120,VLA:16.3,TotalSpin:7097},i8:{Speed:115,VLA:18.1,TotalSpin:7998},i9:{Speed:109,VLA:20.4,TotalSpin:8647},pw:{Speed:102,VLA:24.2,TotalSpin:9304},i7m:{Speed:106,VLA:18,TotalSpin:6500},i5m:{Speed:118,VLA:14,TotalSpin:5200},gw:{Speed:94,VLA:27,TotalSpin:9700}};
const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),yd=m=>Math.round(m/.9144);
const shoot=(a,b,s)=>{const y0=g(...a),l=D(a,b),ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,w=(lx,lz)=>[a[0]+ux*-lz+uy*lx,a[1]+uy*-lz-ux*lx];
 const r=simulate({HLA:0,SpinAxis:0,...SH[s]},{groundAt:(x,z)=>g(...w(x,z))-y0,surfaceAt:(x,z)=>{const v=sf(...w(x,z));return v==='LAVA'?'water':v},altFt:200});
 const P=r.pts.map(p=>({d:Math.hypot(p.p[0],p.p[2]),h:p.p[1]+y0,g:g(...w(p.p[0],p.p[2]))})),c=P.findIndex((p,i)=>i>8&&p.h-p.g<.15),e=r.pts.at(-1).p,q=w(e[0],e[2]);
 return{P,carry:P[c<0?P.length-1:c].d,end:P.at(-1).d,at:q.map(Math.round),surf:sf(...q),apex:Math.max(...P.map(p=>p.h))-y0,at_:d=>{const k=P.find(p=>p.d>=d);return k?+(k.h-k.g).toFixed(0):null},min:(a,b)=>Math.min(...P.filter(p=>p.d>a&&p.d<b).map(p=>p.h-p.g))}};
const pin=n=>H[n-1].n===4?[H[3].line[1][0]-17,H[3].line[1][1]+4]:H[n-1].line.at(-1);
const say=(t,a,b,ss,n,ex)=>{console.log(t,yd(D(a,b))+'yd','h',g(...a).toFixed(0),'>',g(...b).toFixed(0));for(const s of ss){const r=shoot(a,b,s);console.log('   ',s.padEnd(4),'carry',yd(r.carry),'end',yd(r.end),r.surf,r.at.join(','),'left',yd(D(r.at,pin(n))),ex?ex(r):'')}};
for(const h of H){if(h.par>3){for(let i=0;i<4;i++)say(`${h.n} ${h.name} tee ${i}`,h.tees[i],h.line[1],i<2?['dr','dm']:['dm','ds'],h.n);if(h.bold)say('  BOLD',h.tees[0],h.bold[1],['dr','dm','w3'],h.n)}}
console.log('\n1 cape carry: water on bold');say('2 left of holes',H[1].tees[0],[603,405],['dr','dm'],2);say('2 right',H[1].tees[0],[572,386],['dr','dm'],2);
say('3 second usual',[772,866],[936,822],['i5','i7','i7m'],3);if(0)say('3 second bold',[772,866],pin(3),['dr','w3','h'],3);
say('4 left of vent',H[3].tees[0],[1432,602],['i6','i7','i8','i9'],4);say('4 right',H[3].tees[0],[1468,600],['i7','i8','i9'],4);say('4 back',H[3].tees[0],[1450,622],['i6','i7','i8'],4);
say('5 second from A',[1755,554],pin(5),['i5','i7','i7m','i5m'],5);say('5 second from B',[1842,602],pin(5),['pw','i9'],5);
say('6 across',[1812,1218],pin(6),['w3m','h','i4','i5','i6','i7'],6,r=>'over pit min '+r.min(40,170).toFixed(0));say('6 round 2nd',[1812,1218],[1786,1326],['pw','i9'],6);say('6 3rd from arc',[1752,1358],pin(6),['pw','i9','i7m'],6);
say('7 second',[1296,1060],pin(7),['i7','i8','i9'],7);
say('8',H[7].tees[0],pin(8),['i5','i6','i7','i5m'],8);
say('9 from high',[1668,986],pin(9),['i5','i6','i7','i7m'],9);say('9 high further',[1715,976],pin(9),['i8','i9','pw'],9);say('9 from low',[1660,732],pin(9),['i5','i6','i7','i5m'],9);

console.log('BLADE: room over the wall by aim, metres left of the bold line');for(const o of[-40,-25,-10,0,15,30,45]){const a=H[6].tees[0],b=[1300,1012+o*1.15];let t=[];for(const s of['dr','dm','ds','w3']){const r=shoot(a,b,s);t.push(s+' '+Math.min(...r.P.filter(p=>p.d>95&&p.d<185).map(p=>p.h-p.g)).toFixed(0)+' '+r.surf+' left '+yd(D(r.at,pin(7))))}
 let top=0;for(let d=95;d<185;d++){const l=D(a,b),x=a[0]+(b[0]-a[0])*d/l,y=a[1]+(b[1]-a[1])*d/l;top=Math.max(top,g(x,y))}console.log(o,'wall top',(top-64).toFixed(0),t.join(' | '))}
