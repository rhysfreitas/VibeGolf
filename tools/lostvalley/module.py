# python3 module.py : the course module, src/course/lostvalley.js: each hole's ground and surfaces as the ball meets them, tees,
# pins, targets, and the rock that hangs over the ground (field.over). About a minute, after land.py and ./mesh (build.sh
# runs all of it in order). bake.py makes what is drawn, from the same shapes.
import base64,time,os
exec(open('land.py').read().split("if __name__=='__main__':")[0])
from golf import SETS
from skimage.measure import find_contours
from scipy.spatial import cKDTree
T0_=time.time();ROOT='../../'
say=lambda *a:print(f'{time.time()-T0_:5.0f}s',*a,flush=True)
low=np.where(gorge<0,L0,LF).astype(np.float32);CO=np.fromfile('data/cols.f32',np.float32).reshape(NY,NX,4);WALL=(CO[...,0]>1.5)
def near_(A,x,y): return A[np.clip(np.round(y-Y0).astype(int),0,A.shape[0]-1),np.clip(np.round(x-X0).astype(int),0,A.shape[1]-1)]
def dens(P,st):
    P=np.array([p[:2] for p in P],float);o=[]
    for a,b in zip(P[:-1],P[1:]): n=max(1,int(np.hypot(*(b-a))/st));o+=[a+(b-a)*t for t in np.linspace(0,1,n,endpoint=False)]
    return np.array(o+[P[-1]])
LN=lambda h:[h[k] for k in('line','bold') if h.get(k)]
KT={h['n']:cKDTree(np.concatenate([dens(l,8) for l in LN(h)]+[np.array([t[:2] for t in h['tees']])])) for h in H}
# where a point stands: 0 on low ground, 1 on top of its level, 2 on or in a wall; its height there; rock hanging over it, from and to
def stand(x,y):
    c=near_(CO,x,y);r=c[...,0].astype(np.uint8);z=c[...,1].copy();k=r==1;z[k]=samp(G,x,y)[k] if z.ndim==1 else samp(G,x.ravel(),y.ravel()).reshape(x.shape)[k]
    return r,z.astype(np.float32),c[...,2],c[...,3]
# the grass nearest to each spot, for one hole: how far, and how high it is
OWN=np.zeros((NY,NX),np.uint8)
def own():
    j,i=np.nonzero(turf<0);d=np.stack([KT[h['n']].query(np.c_[i,j])[0] for h in H]);OWN[j,i]=1+d.argmin(0)
own();NEAR={}
for h in H: d,(a,b)=edt(OWN!=h['n'],return_indices=True);NEAR[h['n']]=(d.astype(np.float32),G[a,b].astype(np.float32))
CODES=['rough','fairway','fringe','tee','water','sand','desert','void','firstcut','waste']
PAINT=['floor','rock','gravel','tar','slab','top']
S2=lambda A,x,y:samp(A,x.ravel(),y.ravel()).reshape(x.shape)
def surfs(n,x,y,r,z):
    dg,df,dt,db,wt,tr,g=[S2(A,x,y) for A in(dG,dF,dT,dB,wat,TAR,gorge)];L=near_(lev,x,y);tf=np.minimum(np.minimum(df-6,dg-6),dt-2.5);D,Zn=[S2(A,x,y) for A in NEAR[n]]
    s=np.full(x.shape,6,np.uint8);p=np.where(L==0,2,np.where(L==1,0,np.where(L==2,5,4))).astype(np.uint8);p[r==2]=1
    s[(L==1)&(tf<16)]=0;s[(L==0)&(tf>=0)]=9;s[tf<0]=0;s[df<2]=8;s[df<0]=1;s[dg<2.6]=2;s[dt<0]=3;s[db<0]=5
    s[r==2]=6;m=(L==0)&(wt<0)&(r==0)&(tf>0);s[m]=4;m=(L==1)&(tr<0)&(r!=2);s[m]=4;p[m]=3;s[(L==1)&(S2(LAKE,x,y)<0)]=4
    s[(D>2)&((z<Zn-10)|(z>Zn+13)|((r==2)&(z>Zn+7)))&(n!=8)]=7                                       # over an edge, or up on the cliffs: gone
    if n==8: s[(D>2)&((z>20)|((y>560)&(z>-14)))]=7
    return s,p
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
CELL=1.5;OC=2.;OUTH=[];FR={};r2=lambda v:round(float(v),2)
for h in H:
    n=h['n'];t=h['tees'][0];be=np.pi/2-h['tz'][0][2];c,s_=np.cos(be),np.sin(be);base=r2(t[2])
    def L(x,y,t=t,c=c,s_=s_): X=np.asarray(x,float)-t[0];Zz=-(np.asarray(y,float)-t[1]);return X*c+Zz*s_,-X*s_+Zz*c          # course -> hole frame
    def Wd(x,z,t=t,c=c,s_=s_): return t[0]+x*c-z*s_,t[1]-(x*s_+z*c)                                                        # and back
    FR[n]=(L,Wd,be,base)
    PT=np.concatenate([np.array(h[k],float) for k in('line','bold') if h.get(k)]+[np.array([q[:2] for q in h['tees']])]);lx,lz=L(PT[:,0],PT[:,1]);m=95
    x0=np.floor((lx.min()-m)/CELL)*CELL;z0=np.floor((lz.min()-m)/CELL)*CELL;nx=int((lx.max()+m-x0)/CELL)+1;nz=int((lz.max()+m-z0)/CELL)+1
    gx_,gz_=np.meshgrid(x0+np.arange(nx)*CELL,z0+np.arange(nz)*CELL);X,Y=Wd(gx_,gz_);r,z,_,_=stand(X,Y);s,pt=surfs(n,X,Y,r,z);hh=z-base
    lo=np.floor(hh.min());q=np.round((hh-lo)*50).astype(np.int32)
    ox=np.arange(x0,x0+nx*CELL,OC);oz=np.arange(z0,z0+nz*CELL,OC);gx_,gz_=np.meshgrid(ox,oz);_,_,ol,oh=stand(*Wd(gx_,gz_));en=lambda a:np.where(a<-90,GAP,np.round((a-base)*10)).astype(np.int32)
    gc=np.mean(h['green'],0);st=.4;ax=np.arange(gc[0]-45,gc[0]+45,st);ay=np.arange(gc[1]-45,gc[1]+45,st);AX,AY=np.meshgrid(ax,ay);GD=samp(dG,AX,AY);lp=max(loops(GD,ax[0],ay[0],st),key=len)
    outl=lambda p:[[r2(a),r2(b)] for a,b in zip(*L(p[:,0],p[:,1]))]
    # pins: the flattest spots well inside, spread out
    gm=np.argwhere(GD<-(2.6 if n==5 else 3.));XY=np.c_[ax[gm[:,1]],ay[gm[:,0]]][::5];zf=lambda x,y:samp(G,x,y);sl=np.zeros(len(XY))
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
        bq_=np.array(b);bx=np.arange(bq_[:,0].min()-5,bq_[:,0].max()+5,.4);by=np.arange(bq_[:,1].min()-5,bq_[:,1].max()+5,.4);BX,BY=np.meshgrid(bx,by);D=samp(dB,BX,BY);D=np.where((BX>bq_[:,0].min()-3)&(BX<bq_[:,0].max()+3)&(BY>bq_[:,1].min()-3)&(BY<bq_[:,1].max()+3),D,5.)
        for p in loops(D,bx[0],by[0],.4):
            o=outl(p);cx_,cz_=np.mean(o,0);bks.append(dict(x=r2(cx_),z=r2(cz_),rx=r2(np.ptp([v[0] for v in o])/2),rz=r2(np.ptp([v[1] for v in o])/2),outline=o,keepGround=True,lie='sand'))
    pl=[[r2(v) for v in L(*p)] for p in pins];go=np.mean(outl(lp),0);ids=SETS;yd_=dict(zip(ids,h['ty'][:4]))
    tg=lambda A:[dict(name=t_['name'],x=r2(L(*t_['at'])[0]),z=r2(L(*t_['at'])[1]),**({'bold':True} if t_.get('bold') else {})) for t_ in A]+[dict(name='Green',pin=True,**({'bold':True} if h['goGreen'] else {}))]
    ln=h['line']
    H_=dict(n=n,name=h['name'],par=h['par'],blurb=h['blurb'],heading=int(round(np.degrees(be)))%360,line=[[r2(v) for v in L(*p[:2])] for p in ln[:-1]]+[pl[0]],tees={k:[r2(v) for v in L(*t_[:2])] for k,t_ in zip(ids,h['tees'])},teePads={k:dict(w=7.4,l=4.8 if n==8 else 6,h=.03) for k in ids},yards=yd_,pin=pl[0],
        targets=tg(h['targets']),drops=[],tips=dict(tee=[r2(v) for v in L(*h['tees'][4][:2])],yards=h['ty'][4]),
        field=dict(x0=float(x0),z0=float(z0),cell=CELL,nx=nx,nz=nz,y0=float(lo),codes=CODES,pred=1,h=b64(packh(q)),s=b64(s),m=b64(pt),over=dict(cell=OC,nx=len(ox),nz=len(oz),lo=b64(packh(en(ol))),hi=b64(packh(en(oh))))),
        frame=dict(x=t[0],y=t[1],heading=round(float(np.degrees(be)),3),base=base),green=dict(x=r2(go[0]),z=r2(go[1]),outline=outl(lp),keepGround=True,apron=2.6,pins=pl),bunkers=bks,rocks=[],plants=[],idea=list(h['idea']))
    if n in(6,8): H_['stance']=dict(up=3.1 if n==8 else 3.6,back=4.4,tees=['titan','rex'])   # the eye stands higher on these tees, or the pad would hide what is far below
    if n==6: H_['perch']=[r2(v) for v in L(789,882)]+[r2(CO[882-1:882+2,789-1:789+2,1].min()-base-.3)]        # where the pterosaur sits (ptero-flight.js)
    OUTH.append(H_);say('hole',n,nx,'x',nz,'pins',len(pl),'bunkers',len(bks),'roofed cells',int((ol>-90).sum()))
if os.path.exists('data/bodies.json'):                   # the jungle and palms near the play, from bake.py
    for o,p in zip(OUTH,json.load(open('data/bodies.json'))):
        L=FR[o['n']][0];o['plants']=[dict(type=kd,x=r2(L(a,b)[0]),z=r2(L(a,b)[1]),h=hh,cr=cr,low=lw,tr=tr,dy=round(z-float(stand(np.array([a]),np.array([b]))[1][0]),2)) for kd,a,b,z,hh,cr,lw,tr in p]
COURSE=dict(id='lostvalley',name='The Lost Valley',theme='valley',altFt=1320,wallSoak=.45,layout='cracks',
  blurb='A tableland of old sandstone, cracked and weathered, and the Great Falls that have been walking backwards through it. Play the valley floor, up a fallen slab, over a crossing of canyons on the tabletop, down a broken stair, across the gorge, then into it and home under the falls. Over an edge is a stroke and a drop, and so is the tar.',
  voidText=['Over the edge','Goes over the edge'],signature=dict(time='golden',wind='calm',windFrom='random',weather='clear',temp='mild'),
  teeSets=[dict(id='titan',name='Titan',color='#2f3a26',minDrive=260),dict(id='rex',name='Rex',color='#a3432a',minDrive=230),dict(id='raptor',name='Raptor',color='#d8b25a',minDrive=200),dict(id='compy',name='Compy',color='#9cc879',minDrive=0)],
  tipsSet=dict(id='brachio',name='Brachio',color='#5b4a3a',minDrive=290))
js='''// The Lost Valley: nine holes laid into one cracked tableland and the gorge the Great Falls have cut back through it, the
// land drawn first. GENERATED by tools/lostvalley/ (land.py is the land, golf.py the golf, module.py writes this): don't edit
// by hand. Each hole's ground is a sampled field (terrain.js prepField); rock that hangs over it (leaning blades, undercut
// walls) is field.over. 'void' is over an edge or up on the cliffs: a stroke and a drop. The field's paint byte m: 0 valley
// floor, 1 rock wall, 2 gorge gravel, 3 tar, 4 slab and blocks, 5 the bare tabletop. valley-world.js draws it from assets/valley/.
// The tips tee is in the data on every hole, switched off (COURSE.tipsSet is not in teeSets).
export const COURSE = %s;
export const HOLES = %s;
'''%(json.dumps(COURSE,separators=(',',':'),ensure_ascii=False),json.dumps(OUTH,separators=(',',':'),ensure_ascii=False,default=float))
open(ROOT+'src/course/lostvalley.js','w').write(js);say('module',round(len(js)/1e6,2),'MB')
