// squeezes data/raw into the game's assets/hollowmere/ (chunked meshes in three levels of detail, gzipped volumes and maps)
import fs from 'fs';import zlib from 'zlib';import {MeshoptEncoder as E} from 'meshoptimizer/encoder';import {MeshoptSimplifier as S} from 'meshoptimizer/simplifier';
await E.ready;await S.ready;const OUT=process.env.OUT||'../../assets/hollowmere';fs.mkdirSync(OUT,{recursive:true});const R=n=>fs.readFileSync('data/raw/'+n),f32=n=>{const b=R(n);return new Float32Array(b.buffer,b.byteOffset,b.length/4)},u32=n=>{const b=R(n);return new Uint32Array(b.buffer,b.byteOffset,b.length/4)};
const M=JSON.parse(R('meta.json')),[X0,Y0]=M.map,CS=M.cs,[cx,cy]=M.cn,sizes={};
const gz=(n,b)=>{const z=zlib.gzipSync(b,{level:9});fs.writeFileSync(`${OUT}/${n}`,z);sizes[n]=z.length};
const Q={o:[X0-10,Y0-10,-20],s:[2000/65535,2000/65535,240/65535]};
const oct=(x,y,z)=>{const l=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;x/=l;y/=l;if(z<0){const a=(1-Math.abs(y))*(x<0?-1:1);y=(1-Math.abs(x))*(y<0?-1:1);x=a}return[Math.round(x*127),Math.round(y*127)]};
const ERR={rock:[.25,.9,2.4],ground:[.018,.16,.8],surf:[.018,.16,.8],hills:[.4,1.2,2.6],water:[.02,.05,.08]},parts=[];let off=0;const mesh={};const T={};
const HH=M.holes,seg=(px,py,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-a[0]-dx*t,py-a[1]-dy*t)};
const dist=HH.map(h=>{const L=[h.line,...(h.bold?[h.bold]:[]),...h.tees.map(t=>[t,h.line[1]])],o=[];for(let j=0;j<cy;j++)for(let i=0;i<cx;i++){let d=1e9;for(const P of L)for(let q=1;q<P.length;q++)for(let u=0;u<=4;u++)for(let v=0;v<=4;v++)d=Math.min(d,seg(X0+(i+u/4)*CS,Y0+(j+v/4)*CS,P[q-1],P[q]));o.push(Math.round(d))}return o});
M.dist=dist;const LODD=M.lodd={rock:[45,150],ground:[34,130],surf:[34,130],hills:[60,220],water:[60,200]};const push=b=>{const o=off;const p=Buffer.from(b.buffer,b.byteOffset,b.length);parts.push(p);off+=p.length;return[o,p.length]};
for(const nm of Object.keys(ERR)){const P=f32(nm+'.p'),N=f32(nm+'.n'),L=f32(nm+'.e'),I=u32(nm+'.i');const by=new Map();
 for(let t=0;t<I.length;t+=3){const x=(P[I[t]*3]+P[I[t+1]*3]+P[I[t+2]*3])/3,y=(P[I[t]*3+1]+P[I[t+1]*3+1]+P[I[t+2]*3+1])/3;const c=Math.min(cy-1,Math.max(0,Math.floor((y-Y0)/CS)))*cx+Math.min(cx-1,Math.max(0,Math.floor((x-X0)/CS)));let a=by.get(c);if(!a)by.set(c,a=[]);a.push(I[t],I[t+1],I[t+2]);}
 mesh[nm]={};const tot=[0,0,0];
 for(const [c,ix] of by){const u=[...new Set(ix)],m=new Map(u.map((v,i)=>[v,i])),p=new Float32Array(u.length*3),at=new Float32Array(u.length*4);u.forEach((v,i)=>{for(let k=0;k<3;k++)p[i*3+k]=P[v*3+k];for(let k=0;k<4;k++)at[i*4+k]=L[v*4+k];});const idx=Uint32Array.from(ix,v=>m.get(v));const lods=[];
  const dmin=Math.min(...dist.map(d=>d[c]));ERR[nm].forEach((e,l)=>{let r;if(l<2&&dmin>LODD[nm][l]){lods.push(0);return}if(nm==='rock')[r]=S.simplifyWithAttributes(idx,p,3,at,4,[1.2,1.2,1.2,.5],null,0,e,['LockBorder','ErrorAbsolute']);else [r]=S.simplify(idx,p,3,0,e,['LockBorder','ErrorAbsolute']);tot[l]+=r.length/3;if(!r.length){lods.push(null);return}
   const [re,n]=E.reorderMesh(Uint32Array.from(r),true,true),vb=new Uint8Array(n*12),dv=new DataView(vb.buffer);
   // reorderMesh rewrites the index buffer in place and returns the vertex remap
   const rr=Uint32Array.from(r);const [remap,un]=E.reorderMesh(rr,true,true);for(let i=0;i<remap.length;i++){const j=remap[i];if(j===0xffffffff)continue;const v=u[i],o=j*12;for(let k=0;k<3;k++)dv.setUint16(o+k*2,Math.min(65535,Math.max(0,Math.round((P[v*3+k]-Q.o[k])/Q.s[k]))),true);const [a,b]=oct(N[v*3],N[v*3+1],N[v*3+2]);dv.setInt8(o+6,a);dv.setInt8(o+7,b);for(let k=0;k<4;k++)vb[o+8+k]=Math.round(Math.min(1,Math.max(0,L[v*4+k]))*255);}
   const V=E.encodeVertexBuffer(vb,un,12),X=E.encodeIndexBuffer(new Uint8Array(rr.buffer),rr.length,4);lods.push([un,rr.length,...push(V),...push(X)]);});mesh[nm][c]=lods;}
 T[nm]=tot;}
console.log('triangles by level',T);HH.forEach((h,k)=>{const o={};let n=0,ch=0;for(const nm in mesh){o[nm]=0;for(const c in mesh[nm]){if(!M.seen[k][c])continue;const d=dist[k][c],l=mesh[nm][c][d<=LODD[nm][0]?0:d<=LODD[nm][1]?1:2];if(l){o[nm]+=l[1]/3;ch++}}n+=o[nm]}console.log(h.n,Math.round(n),ch,JSON.stringify(o))});gz('mesh.bin',Buffer.concat(parts));
// heights: difference from the neighbour west, then split into low and high bytes
const hd=n=>{const b=R(n),a=new Uint16Array(b.buffer,b.byteOffset,b.length/2),W=M.map[2],o=new Uint8Array(a.length*2);for(let i=0;i<a.length;i++){const w=i%W?a[i-1]:i>=W?a[i-W]:0,nn=i>=W?a[i-W]:w,nw=i%W&&i>=W?a[i-W-1]:nn;let d=(a[i]-(i%W?w+nn-nw:nn)+65536)&65535;d=d&32768?((65535-d)*2+1)&65535:d*2;o[i]=d&255;o[a.length+i]=d>>8}return Buffer.from(o)};
gz('land.bin',Buffer.concat([hd('G.u16'),hd('S.u16'),R('kG.u8'),R('kS.u8'),R('open.u8')]));
gz('vol.bin',R('vol.u8'));gz('air.bin',Buffer.concat([R('flu.u8'),R('beam.u8')]));gz('light.bin',Buffer.concat([R('lmG.u8'),R('lmS.u8'),R('sun.u8')]));
for(const n of['maskC','maskS'])fs.copyFileSync(`data/raw/${n}.png`,`${OUT}/${n}.png`);
M.q=Q;M.mesh=mesh;delete M.holes;fs.writeFileSync('data/raw/index.json',JSON.stringify(M));gz('index.bin',Buffer.from(JSON.stringify(M)));console.log(sizes,Object.values(sizes).reduce((a,b)=>a+b)/1e6);
