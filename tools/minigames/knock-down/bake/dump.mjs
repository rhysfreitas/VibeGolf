// pictures of a chosen build as the game shows it on the Landing-size pad, and everything the renders need: cameras, pieces, poses, ground
import fs from 'fs';import path from 'path';import {createRequire} from 'module';
const require=createRequire(import.meta.url);let chromium;try{({chromium}=require('playwright'))}catch(e){({chromium}=require('/opt/npm-tools/node_modules/playwright'))}
const HERE=path.dirname(new URL(import.meta.url).pathname),REPO=path.resolve(HERE,'../../../..'),OUT=HERE+'/';for(const d of ['out','today'])fs.mkdirSync(OUT+d,{recursive:true});const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
const PICK={mine:['s4-4',1],ice:['s4-6',1],yard:['s4-1',1]};const T=Number(process.env.T||1.1);
const b=await chromium.launch({channel:fs.existsSync('/usr/bin/google-chrome')?'chrome':undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const sc of (process.argv[2]||'mine,ice,yard').split(',')){
  const pg=await b.newPage({viewport:{width:1280,height:720}});pg.setDefaultTimeout(900000);pg.on('pageerror',e=>console.log('ERR',e.message));
  await pg.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname!=='vibegolf.local')return r.fulfill({body:'',contentType:'text/css'});const f=path.join(REPO,decodeURIComponent(u.pathname));try{return r.fulfill({body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'})}catch(e){return r.fulfill({status:404,body:''})}});
  await pg.addInitScript(()=>{window.__lowq=true;window.__testMode=false;try{localStorage.clear()}catch(e){}});
  await pg.goto('http://vibegolf.local/tumble-tower.html?scene='+sc);await pg.waitForFunction(()=>window.__advance&&window.__kit);await pg.waitForTimeout(800);
  await pg.evaluate(()=>[...document.querySelectorAll('.mg-go')].find(x=>/start/i.test(x.textContent)).click());
  await pg.evaluate(async()=>{for(let k=0;k<200&&!(__tt.G.step==='ready'&&__kit.phase==='aim');k++){__advance(.5,0);await new Promise(r=>setTimeout(r,20))}});
  const D=await pg.evaluate(async([id,pi])=>{const {G,TL}=__tt,sm=await import('/src/minigames/tumble/sim.js');G.L=TL.DIFFICULTIES[1];const B=TL.BUILDS.find(x=>x.id===id);G.cur.view.remove();const pad=__world.pads[pi],S=TL.sized(B,G.L),sim=sm.createSim(S),view=__world.build(S,pi);view.pose(sim);view.rise(1);
    G.cur={...G.cur,B,S,sim,view,pad,padIndex:pi,close:__world.closeView(pad,S),balls:0,rise:1,yd:pad.yd,tagAt:TL.toWorld(pad,[0,view.top+2,0])};G.manual=-1;G.target=-1;G.solKey='';G.goblins=S.goblins;__tt.refreshAim();__advance(.2,2);
    window.__cam=()=>{const c=__world.camera;c.updateMatrixWorld();return{m:c.matrixWorld.elements.slice(),fov:c.fov}};
    window.__pose_=()=>G.cur.sim.items.map(it=>{const bq=it.b.quaternion,m=new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(bq.x,bq.y,bq.z,bq.w)).elements;let p=it.b.position;let q=[p.x,p.y,p.z];if(it.arm){const v=new THREE.Vector3(it.arm.com[0],it.arm.com[1],0).applyQuaternion(it.b.quaternion);q=[p.x-v.x,p.y-v.y,p.z-v.z]}return{a:!!it.alive,h:!!it.hung,p:q,r:[m[0],m[4],m[8],m[1],m[5],m[9],m[2],m[6],m[10]],o:!!it.out}});
    const M=__world.pads,g=await import('/src/minigames/tumble/'+__world.sceneId+'.js'),f=g.bare||g.ground,X0=-420,D0=-60,nx=841,nd=761,a=[];for(let j=0;j<nd;j++)for(let i=0;i<nx;i++)a.push(Math.round(f(X0+i,-(D0+j))*100));
    return{scene:__world.sceneId,pad,pi,pads:M,S,X0,D0,nx,nd,h:a,tee:__cam(),stand:__pose_()}},PICK[sc]);
  await pg.screenshot({path:OUT+`today/${sc}_ui.png`});const css=await pg.addStyleTag({content:'body > *:not(#stage){visibility:hidden!important}'});
  await pg.evaluate(()=>{__world.mark(null);__advance(0)});await pg.screenshot({path:OUT+`today/${sc}_tee.png`});
  const E=await pg.evaluate(async T=>{const{G}=__tt;__tt.launch(__tt.solveNow().ball,'Ideal');for(let k=0;k<160&&G.step!=='tumble';k++)__advance(.05,0);__advance(.03);const hit=__pose_();__advance(T,2);const s=G.cur.sim;return{hit,cam:__cam(),fall:__pose_(),ball:s.ball&&s.ball.b?s.ball.b.position.toArray():null,ev:s.events,step:G.step}},T);
  await pg.screenshot({path:OUT+`today/${sc}_fall.png`});
  const F=await pg.evaluate(async()=>{for(let k=0;k<60&&__tt.G.step==='tumble';k++)__advance(.25,0);return __pose_()});
  fs.writeFileSync(OUT+`out/${sc}.json`,JSON.stringify({...D,...E,end:F}));console.log(sc,E.step,E.ball,E.ev.length,'alive',D.stand.filter(q=>q.a).length,E.fall.filter(q=>q.a).length,F.filter(q=>q.a).length,JSON.stringify(D.pad));await pg.close();
}
await b.close();
