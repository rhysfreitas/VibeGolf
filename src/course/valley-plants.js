// Shapes for the Lost Valley's plants, made once from numbers: a monkey-puzzle (candelabra crown and trunk) and a tree fern
// (fronds and trunk), each one metre tall. The jungle's crowns are karst-plants.js's. Used by valley-world.js near the play
// and by tools/lostvalley/atlas.mjs, which photographs them for the far ones. Global THREE.
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const geo = (P, N, U, C, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (C) g.setAttribute('sh', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); g.userData.keep = true; return g; };
export function puzzleGeo() {
  const P=[],N=[],I=[],Rr=rng(71);const rib=(a,b,c,w0,w1)=>{const ax=[0,1,2].map(i=>b[i]-a[i]),n1=[-ax[2],0,ax[0]],l=Math.hypot(...n1)||1;for(const[ux,uy,uz]of[[n1[0]/l,0,n1[2]/l],[0,1,0]]){const k=P.length/3;for(const[p,w]of[[a,w0],[b,(w0+w1)/2],[c,w1]])for(const s of[-1,1]){P.push(p[0]+ux*w*s,p[1]+uy*w*s,p[2]+uz*w*s);N.push(p[0]*.5,.8+p[1]*.3,p[2]*.5)}I.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4,k+4,k+3,k+5)}};
    for(const[h,reach,n]of[[.02,.92,11],[.16,1,12],[.32,.94,12],[.47,.82,11],[.60,.66,10],[.72,.48,9],[.83,.30,7]])for(let i=0;i<n;i++){const an=(i+Rr()*.6)/n*6.283+h*9,rc=reach*(.8+Rr()*.3),Q=(t,o)=>[Math.cos(an+o)*rc*t,h-.10*t+.34*t**2.6,Math.sin(an+o)*rc*t];rib(Q(.02,0),Q(.35,0),Q(.68,0),.018,.03);for(const o of[-.30,-.1,.12,.32])rib(Q(.52,0),Q(.78,o*.55),Q(1-.25*Math.abs(o),o),.026,.034)}
    
  const C = []; for (let i = 0; i < P.length; i += 3) { const r = Math.hypot(P[i], P[i + 2]); C.push(.42 + .58 * Math.min(1, r)); P[i] *= .30; P[i + 2] *= .30; P[i + 1] = .56 + P[i + 1] * .44; }
  const t = new THREE.CylinderGeometry(.0154, .028, .93, 7, 1, true).translate(0, .465, 0); t.userData.keep = true; return { fronds: geo(P, N, null, C, I), trunk: t };
}
export function fernGeo() {
  const rn = rng(91), P=[],N=[],U=[],C=[],I=[],B=t=>new THREE.Vector3(.05*t*t,t,0);const TP=[],TN=[],TI=[];for(let i=0;i<=9;i++){const c=B(i/9),r=0.045*(1.5-.8*i/9)+(i===0?.012:0);for(let k=0;k<6;k++){const a=k/6*6.283;TP.push(c.x+r*Math.cos(a),c.y,c.z+r*Math.sin(a));TN.push(Math.cos(a),.1,Math.sin(a));}if(i<9)for(let k=0;k<6;k++){const a=i*6+k,b=i*6+(k+1)%6;TI.push(a,a+6,b,b,a+6,b+6)}}
 const o=B(1);for(let f=0;f<17;f++){const a=f*2.39996,el=.75-.75*(f/17),L=.62+.10*rn(),dr=new THREE.Vector3(Math.cos(a),0,Math.sin(a)),sd=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));let p=o.clone(),an=el;const b=P.length/3;for(let i=0;i<=5;i++){const w=.13;for(const s of[-1,1]){const v=p.clone().addScaledVector(sd,s*w);v.y-=w*.45;P.push(v.x,v.y,v.z);N.push(dr.x*.4+s*sd.x*.25,1,dr.z*.4+s*sd.z*.25);U.push(s<0?0:1,i/5);C.push(.75+.35*(1-f/17))}if(i<5){I.push(b+i*2,b+i*2+1,b+i*2+2,b+i*2+2,b+i*2+1,b+i*2+3)}p.addScaledVector(dr,Math.cos(an)*L/5);p.y+=Math.sin(an)*L/5;an-=.33}}
  return { fronds: geo(P, N, U, C, I), trunk: geo(TP, TN, null, null, TI) };
}
