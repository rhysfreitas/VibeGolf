import fs from 'fs';
// each scene's own ground before the bake reshapes it, and its spots, for the Python side:  node dump.mjs
const O=new URL('./out/',import.meta.url).pathname;fs.mkdirSync(O,{recursive:true});
for(const s of ['greenkeeper','wildfire','dam']){
  const S=await import(new URL(`../../../src/minigames/trouble/${s}.js`,import.meta.url));
  const X0=-420,D0=-40,nx=841,nd=761,a=new Float32Array(nx*nd),b=new Float32Array(nx*nd),f=S.shapesAt;
  for(let j=0;j<nd;j++)for(let i=0;i<nx;i++){a[j*nx+i]=f(X0+i,D0+j);b[j*nx+i]=S.heightAt(X0+i,D0+j)}
  fs.writeFileSync(O+s+'.f32',Buffer.from(a.buffer));fs.writeFileSync(O+s+'_play.f32',Buffer.from(b.buffer));
  const J={X0,D0,nx,nd,spots:S.SPOTS,water:S.WATER,beacon:S.BEACON,goal:S.GOAL};
  if(s==='dam'){J.barge=S.BARGE;J.U=S.U;J.N=S.N;J.c={CH:S.CH,TP:S.TP,TQ:S.TQ,RAD:S.RAD,TH0:S.TH0,SAG:S.SAG,CREST:S.CREST,RES:S.RES,THICK:S.THICK,TAN:S.TAN,TOE:S.TOE,LEN:S.LEN,KS:S.KS};J.at0=S.at(0,0);J.C=(()=>{const m=S.at(S.CH/2,0);return [m[0]+S.N[0]*(S.RAD-S.SAG),m[1]+S.N[1]*(S.RAD-S.SAG)]})();J.cols=S.COLS;J.l2=S.LEDGE2}
  fs.writeFileSync(O+s+'.json',JSON.stringify(J));
}
