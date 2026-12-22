# python3 module.py : the course module, src/course/karst.js: each hole's ground and surfaces as the ball meets them, tees,
# pins, targets, the tide's versions, and the rock that hangs over the ground (field.over). About a minute, after
# land.py and ./mesh (build.sh runs all of it in order). bake.py makes what is drawn, from the same shapes.
import base64,time,os
exec(open('land.py').read().split("if __name__=='__main__':")[0])
from skimage.measure import find_contours
from scipy.spatial import cKDTree
T0_=time.time();ROOT='../../../'
say=lambda *a:print(f'{time.time()-T0_:5.0f}s',*a,flush=True)
low=lowG().astype(np.float32);CO=np.fromfile('data/cols.f32',np.float32).reshape(NY//2,NX//2,4)
SEA=dict(low=.35,high=2.4)
def near_(A,x,y,s=2): return A[np.clip(np.round((y-Y0)/s).astype(int),0,A.shape[0]-1),np.clip(np.round((x-X0)/s).astype(int),0,A.shape[1]-1)]
topturf=edt(~((turf<3)&top)).astype(np.float32)          # metres from mown ground that is up on the rock
lowplay=edt(~((low>-1.2)&~(top&(topturf<6)))).astype(np.float32)
# where a point stands: 0 on the low ground, 1 up on the rock, 2 inside or on top of a wall; and its height there
def stand(x,y):
    c=near_(CO,x,y);tp_=near_(top.astype(np.uint8),x,y,1)>0;zt=samp(G,x,y);zl=samp(low,x,y);solid=c[...,0]>0
    up=tp_&((samp(topturf,x,y)<9)|solid|(zl<-1.2)|(c[...,2]<-90))
    r=np.where(up,1,np.where(solid,2,0)).astype(np.uint8);z=np.where(up,zt,np.where(solid,np.maximum(c[...,1],zl+3),zl))
    lo=np.where((r==0)&(c[...,2]>zl+2.),c[...,2],np.where((r==2)&(c[...,2]>c[...,1]+2),c[...,2],-99.));hi=np.where(lo>-90,np.maximum(c[...,3],lo+1.5),-99.)
    return r,z.astype(np.float32),lo,hi
CODES=['rough','fairway','fringe','tee','water','sand','desert','void','firstcut','waste','beach']
def surfs(x,y,r,z):
    dg,df,dt,db=[samp(A,x,y) for A in(dG,dF,dT,dB)];tf=np.minimum(np.minimum(df-6,dg-6),dt-2.5)
    s=np.where(r>0,6,np.where(z<1.9,10,9)).astype(np.uint8)                                       # rock; wet sand; dry sand
    s[(r==0)&(z>8)]=6
    s[tf<0]=0;s[df<2]=8;s[df<0]=1;s[dg<2.6]=2;s[dt<0]=3;s[db<0]=5
    m=(r==2)|((r==1)&(tf>14));s[m]=6;far=((r==2)&(z>9))|((r==1)&(tf>22));s[far]=7                    # up in the jungle, or on top of a tower: gone
    s[(r==0)&(z<SEA['low'])]=4
    return s
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode();GAP=-32768
def packh(q):   # src/course/field-code.js packHeights
    q=q.astype(np.int32);p=np.zeros_like(q);L=np.zeros_like(q);L[:,1:]=q[:,:-1];U=np.zeros_like(q);U[1:]=q[:-1];UL=np.zeros_like(q);UL[1:,1:]=q[:-1,:-1]
    p[:,1:]=np.where((L==GAP)|(U==GAP)|(UL==GAP),L,L+U-UL)[:,1:];p[0,1:]=L[0,1:];p[1:,0]=U[1:,0];p[0,0]=0
    return np.where((q==GAP)|(p==GAP),q,q-p).astype(np.int16)
def loops(A,x0,y0,st,lv=0.):
    o=[]
    for c in find_contours(A,lv):
        if len(c)<8: continue
        p=np.c_[c[:,1]*st+x0,c[:,0]*st+y0];d=[p[0]]
        for q in p[1:]:
            if np.hypot(*(q-d[-1]))>.7: d.append(q)
        if len(d)>5: o.append(np.array(d))
    return o
CELL=1.5;OC=3.;OUTH=[];FR={};r2=lambda v:round(float(v),2)
for h in H:
    n=h['n'];t=h['tees'][0];be=np.pi/2-h['tz'][0][2];c,s_=np.cos(be),np.sin(be);base=r2(t[2])
    def L(x,y,t=t,c=c,s_=s_): X=np.asarray(x,float)-t[0];Zz=-(np.asarray(y,float)-t[1]);return X*c+Zz*s_,-X*s_+Zz*c          # course -> hole frame
    def Wd(x,z,t=t,c=c,s_=s_): return t[0]+x*c-z*s_,t[1]-(x*s_+z*c)                                                        # and back
    FR[n]=(L,Wd,be,base)
    PT=np.concatenate([np.array(h[k],float) for k in('line','bold','bold2') if h.get(k)]+[np.array([q[:2] for q in h['tees']])]);lx,lz=L(PT[:,0],PT[:,1]);m=95
    x0=np.floor((lx.min()-m)/CELL)*CELL;z0=np.floor((lz.min()-m)/CELL)*CELL;nx=int((lx.max()+m-x0)/CELL)+1;nz=int((lz.max()+m-z0)/CELL)+1
    gx_,gz_=np.meshgrid(x0+np.arange(nx)*CELL,z0+np.arange(nz)*CELL);X,Y=Wd(gx_,gz_);r,z,_,_=stand(X,Y);s=surfs(X,Y,r,z);hh=z-base
    lo=np.floor(hh.min());q=np.round((hh-lo)*50).astype(np.int32)
    ox=np.arange(x0,x0+nx*CELL,OC);oz=np.arange(z0,z0+nz*CELL,OC);gx_,gz_=np.meshgrid(ox,oz);_,_,ol,oh=stand(*Wd(gx_,gz_));en=lambda a:np.where(a<-90,GAP,np.round((a-base)*10)).astype(np.int32)
    gc=np.mean([g[:2] for g in h['green']],0);st=.4;ax=np.arange(gc[0]-45,gc[0]+45,st);ay=np.arange(gc[1]-45,gc[1]+45,st);AX,AY=np.meshgrid(ax,ay);GD=samp(dG,AX,AY);lp=max(loops(GD,ax[0],ay[0],st),key=len)
    outl=lambda p:[[r2(a),r2(b)] for a,b in zip(*L(p[:,0],p[:,1]))]
    # pins: the flattest spots well inside, spread out
    gm=np.argwhere(GD<-3.2);XY=np.c_[ax[gm[:,1]],ay[gm[:,0]]][::5];zf=lambda x,y:samp(G,x,y);sl=np.zeros(len(XY))
    for a in np.arange(8)/8*6.283:
        for q_ in(1.,1.6): sl=np.maximum(sl,np.abs(zf(XY[:,0]+q_*np.cos(a),XY[:,1]+q_*np.sin(a))-zf(XY[:,0],XY[:,1]))/q_)
    ok=XY[sl<.026]
    if len(ok)<4: ok=XY[np.argsort(sl)[:12]]
    pins=[ok[np.argmin(np.hypot(*(ok-np.array(h['line'][-1])).T))]]
    while len(pins)<4:
        d=np.min([np.hypot(*(ok-p).T) for p in pins],0);k=np.argmax(d)
        if d[k]<4: break
        pins.append(ok[k])
    bks=[]
    for b in h['bk']:
        c0=np.mean([l[:2] for l in b],0);bx=np.arange(c0[0]-40,c0[0]+40,.4);by=np.arange(c0[1]-40,c0[1]+40,.4);BX,BY=np.meshgrid(bx,by);D=samp(dB,BX,BY);D=np.where(np.min([np.hypot(BX-l[0],BY-l[1])-max(l[2],l[3]) for l in b],0)<4,D,5.)
        for p in loops(D,bx[0],by[0],.4):
            o=outl(p);cx_,cz_=np.mean(o,0);bks.append(dict(x=r2(cx_),z=r2(cz_),rx=r2(np.ptp([v[0] for v in o])/2),rz=r2(np.ptp([v[1] for v in o])/2),outline=o,keepGround=True,lie='sand'))
    pl=[[r2(v) for v in L(*p)] for p in pins];go=np.mean(outl(lp),0);ids=SETS;yd_=dict(zip(ids,h['ty'][:4]))
    tg=lambda A:[dict(name=t_['name'],x=r2(L(*t_['at'])[0]),z=r2(L(*t_['at'])[1]),**({'bold':True} if t_.get('bold') else {})) for t_ in A]+[dict(name='Green',pin=True,**({'bold':True} if h['goGreen'] else {}))]
    ln=h['line'] if n!=5 else h['line'][::2]+[h['line'][-1]]
    H_=dict(n=n,name=h['name'],par=h['par'],heading=int(round(np.degrees(be)))%360,line=[[r2(v) for v in L(*p)] for p in ln[:-1]]+[pl[0]],tees={k:[r2(v) for v in L(*t_[:2])] for k,t_ in zip(ids,h['tees'])},teePads={k:dict(w=7.4,l=4.8 if n==8 else 6,h=.03) for k in ids},yards=yd_,pin=pl[0],
        targets=tg(h['targets']),drops=[],tips=dict(tee=[r2(v) for v in L(*h['tees'][4][:2])],yards=h['ty'][4]),
        field=dict(x0=float(x0),z0=float(z0),cell=CELL,nx=nx,nz=nz,y0=float(lo),codes=CODES,pred=1,h=b64(packh(q)),s=b64(s),m=b64(r),over=dict(cell=OC,nx=len(ox),nz=len(oz),lo=b64(packh(en(ol))),hi=b64(packh(en(oh))))),
        frame=dict(x=t[0],y=t[1],heading=round(float(np.degrees(be)),3),base=base),green=dict(x=r2(go[0]),z=r2(go[1]),outline=outl(lp),keepGround=True,apron=2.6,pins=pl),bunkers=bks,rocks=[],plants=[],idea=list(h['idea']))
    if n==3: H_['versionBy']='tide';H_['versions']=[dict(id='low',note='Low tide: the sandbar is one piece from tee to green.',targets=H_['targets'],yards=yd_),dict(id='high',note='High tide: the sea has cut the sandbar into three islands.',targets=tg(TG3HIGH),yards=yd_)]
    OUTH.append(H_);say('hole',n,nx,'x',nz,'pins',len(pl),'bunkers',len(bks),'roofed cells',int((ol>-90).sum()))
if os.path.exists('data/bodies.json'):                   # the jungle and palms near the play, from bake.py
    for o,p in zip(OUTH,json.load(open('data/bodies.json'))):
        L=FR[o['n']][0];o['plants']=[dict(type='karst',x=r2(L(a,b)[0]),z=r2(L(a,b)[1]),h=hh,cr=cr,low=lw,tr=tr,dy=round(z-float(stand(np.array([a]),np.array([b]))[1][0]),2)) for a,b,z,hh,cr,lw,tr in p]
COURSE=dict(id='karst',name='Emerald Bay Karst',theme='karst',altFt=0,wallSoak=.45,
  blurb='One slab of limestone. Rain rotted it full of holes and caves, then the sea came up and drowned it. Play along what is left: a stack, a sandbar, a ring of sand round a blue hole, a cave with no roof. Sand always plays; the sea is a stroke.',
  voidText=['Lost up on the rock','Ends up on the rock'],signature=dict(time='midday',wind='light',windFrom='random',weather='clear',temp='hot'),
  teeSets=[dict(id='marlin',name='Marlin',color='#1f4e79',minDrive=260),dict(id='manta',name='Manta',color='#2a8c8c',minDrive=230),dict(id='turtle',name='Turtle',color='#5f8f3a',minDrive=200),dict(id='clownfish',name='Clownfish',color='#e8772e',minDrive=0)],
  tipsSet=dict(id='shark',name='Shark',color='#5b6670',minDrive=290),
  rolls=[dict(id='tide',name='Tide',options=[dict(id='low',name='Low tide',sea=SEA['low']),dict(id='high',name='High tide',sea=SEA['high'])])])
js='''// Emerald Bay Karst: nine holes laid into one drowned limestone tableland, the land drawn first. GENERATED by
// tools/emeraldbay/karst/ (land.py is the land, golf.py the golf, module.py writes this): don't edit by hand. Each hole's
// ground is a sampled field (terrain.js prepField); rock that hangs over it (cave roofs, the keyhole, leaning walls) is
// field.over: for each 3 m column, where rock starts over the ground and where it ends. Ground under the round's sea is
// water (COURSE.rolls, versions.js: the 3rd plays another way at high tide). karst-world.js draws it from assets/karst/.
// The tips tee is in the data, switched off (COURSE.tipsSet is not in teeSets).
export const COURSE = %s;
export const HOLES = %s;
'''%(json.dumps(COURSE,separators=(',',':'),ensure_ascii=False),json.dumps(OUTH,separators=(',',':'),ensure_ascii=False,default=float))
open(ROOT+'src/course/karst.js','w').write(js);say('module',round(len(js)/1e6,2),'MB')
