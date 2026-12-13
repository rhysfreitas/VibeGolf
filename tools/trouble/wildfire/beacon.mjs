import fs from 'fs'; import vm from 'vm';
vm.runInThisContext(fs.readFileSync(new URL('course.js',import.meta.url),'utf8'));
const R=new URL('../../../src/', import.meta.url).href;
const { simulate } = await import(R+'physics.js'); const { CLUBS:ALL } = await import(R+'world/clubs.js');
const { amateurMiss, toolBall, landOf } = await import(R+'minigames/aim.js');
const {h}=WF;const CL=['DR','3W','5W','3H','4i'].map(id=>ALL.find(c=>c.id===id));
const land=b=>{const l=landOf(simulate(b,{groundAt:(x,z)=>h(x,-z),surfaceAt:()=>'rough'}));return{x:l[0],d:-l[2]};};
for(const [x,d,r] of [[52,216,6],[50,208,8],[48,200,8],[48,200,9],[46,194,8]]){const D=Math.hypot(x,d),hla=Math.atan2(x,d)*180/Math.PI;let ci=0;
  for(let i=CL.length-1;i>=0;i--){if(Math.hypot(...Object.values(land(toolBall(CL[i],1,hla))))>=D-1){ci=i;break;}}
  let lo=0.3,hi=1,k=1;for(let it=0;it<16;it++){k=(lo+hi)/2;const l=land(toolBall(CL[ci],k,hla));if(Math.hypot(l.x,l.d)>D-1)hi=k;else lo=k;}
  let sd=11;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;let a=0,b=0;const N=400,ball=toolBall(CL[ci],k,hla);
  for(let i=0;i<N;i++){const l=land(amateurMiss(ball,rnd));const e=Math.hypot(l.x-x,l.d-d);if(e<=r)a++;if(e<=r*1.3)b++;}
  console.log(x,d,'r',r,(D/0.9144).toFixed(0)+'yd','y',h(x,d).toFixed(1),CL[ci].id,k.toFixed(2),'A',(100*a/N).toFixed(0),'B',(100*b/N).toFixed(0));}
