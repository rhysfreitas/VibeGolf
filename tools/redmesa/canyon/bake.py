# python3 bake.py : the canyon for the game. Writes src/course/canyon.js (each hole's ground, surfaces, tees, pins,
# targets) and assets/canyon/*.bin (what is drawn: walls as grids, the far ground, light and shade, masks, plants).
# About 100 s. The drawn cliffs and the ground the ball meets come from the same height functions (land.py).
import gzip,base64,struct,time,os
import sys;ARGV=sys.argv[1:]
exec(open("land.py").read())
T0_=time.time();ROOT='../../../';AS=ROOT+'assets/canyon/';os.makedirs(AS,exist_ok=True)
say=lambda *a:print(f'{time.time()-T0_:5.0f}s',*a,flush=True)
HM=land(GX[::2,::2],GY[::2,::2]).astype(np.float32);_g=GX[::2,::2],GY[::2,::2];_o=(samp(dM,*_g)<=0)&(samp(dFin,*_g)<=0)&(turf[::2,::2]<20)   # as finished: greens and tees are cut into the land
HM[_o]=fland(_g[0][_o],_g[1][_o])
def hm(x,y): return map_coordinates(HM,[(y-Y0)/(2*R),(x-X0)/(2*R)],order=1,mode='nearest')
SUN=np.array([.58,.56,-.59]);SUN/=np.linalg.norm(SUN)
look=open('light.py').read();exec(look)
say('land');exec(open('walls.py').read())
RIMONLY=(1,2,3,4,8,9)                                   # holes above the gorge: into it is a penalty, not a lie
# ---------- which hole sees what, and how finely ----------
def dens(P,st):
    P=np.array([p[:2] for p in P],float);o=[]
    for a,b in zip(P[:-1],P[1:]): n=max(1,int(np.hypot(*(b-a))/st));o+=[a+(b-a)*t for t in np.linspace(0,1,n,endpoint=False)]
    return np.array(o+[P[-1]])
from scipy.spatial import cKDTree
def dline(h): return np.concatenate([dens(h['line'],8)]+([dens(h['bold'],8)] if h.get('bold') else [])+[np.array([t[:2] for t in h['tees']])])
KT={h['n']:cKDTree(dline(h)) for h in H}
def seen(h,P):    # P: points on something; is any of them in sight from the hole, on foot or in the air over it?
    E=[]
    for a in np.concatenate([dens(h['line'],45)]+([dens(h['bold'],60)] if h.get('bold') else [])):
        z=float(hm(np.array([a[0]]),np.array([a[1]]))[0]);E+=[(a[0],a[1],z+3),(a[0],a[1],z+38)]
    E=np.array(E);P=np.asarray(P,float)
    for e in E:
        t=np.linspace(.03,.97,60)[:,None];X=e[0]+(P[:,0]-e[0])*t;Y=e[1]+(P[:,1]-e[1])*t;Z=e[2]+(P[:,2]-e[2])*t
        if (hm(X.ravel(),Y.ravel()).reshape(X.shape)<Z+4).all(0).any(): return True
    return False
def pack(head,parts):
    j=json.dumps(head,separators=(',',':')).encode();j+=b' '*(-len(j)%4);b=struct.pack('<I',len(j))+j
    for p in parts: b+=p+b'\0'*(-len(p)%4)
    return gzip.compress(b,9)
class Blob:
    def __init__(s): s.p=[];s.n=0
    def add(s,a): a=np.ascontiguousarray(a);b=a.tobytes();o=s.n;s.p.append(b);s.n+=len(b)+(-len(b)%4);return o
def delta(q): d=q.astype(np.int32).copy();d[1:]-=q[:-1].astype(np.int32);return d.astype(np.int16)   # along the wall: small numbers squeeze well
REG=lambda x,y:np.select([samp(dM,x,y)>0,samp(dFin,x,y)>0,(knA(x,y)<0)|(knB(x,y)<0),spd(x,y)<0,samp(dC,x,y)>0,samp(dP,x,y)>0,samp(dBE,x,y)>0],[3,4,5,6,2,7,1],0).astype(np.uint8)
def ground(x,y):
    h=fland(x.ravel(),y.ravel()).reshape(x.shape);m=samp(dM,x,y)>0;h[m]=mesa(x,y)[m];m=samp(dFin,x,y)>0;h[m]=fintop(x,y)[m]
    for fn,z in((knA,86),(knB,80)): m=fn(x,y)<0;h[m]=z
    for a,b,r_,z in SPIRES: h[circ(x,y,a,b,r_)+2.2*(fbm(x/6,y/6,2)-.5)*2<0]=z
    return h
def light(x,y,z,e=.7):
    n=np.stack([-(ground(x+e,y)-ground(x-e,y))/(2*e),np.ones_like(x),-(ground(x,y+e)-ground(x,y-e))/(2*e)],-1);n=np.clip(n,-3,3);n/=np.linalg.norm(n,axis=-1,keepdims=True)
    P=np.stack([x,z,y],-1).reshape(-1,3).astype(np.float32);N=n.reshape(-1,3).astype(np.float32);return np.round(skyvis(P,N,.8)*255).astype(np.uint8).reshape(x.shape),np.round(sunvis(P,N,1.)*255).astype(np.uint8).reshape(x.shape)
enc=lambda d:np.round(np.clip(.5-d/16,0,1)*255).astype(np.uint8)
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
GAP=-32768
def packh(q):   # src/course/field-code.js packHeights
    q=q.astype(np.int32);p=np.zeros_like(q);L=np.zeros_like(q);L[:,1:]=q[:,:-1];U=np.zeros_like(q);U[1:]=q[:-1];UL=np.zeros_like(q);UL[1:,1:]=q[:-1,:-1]
    p[:,1:]=np.where((L==GAP)|(U==GAP)|(UL==GAP),L,L+U-UL)[:,1:];p[0,1:]=L[0,1:];p[1:,0]=U[1:,0];p[0,0]=0
    return np.where((q==GAP)|(p==GAP),q,q-p).astype(np.int16)
CODES=['rough','fairway','fringe','tee','water','sand','desert','void','firstcut','waste']
# ---------- the course module ----------
CELL=1.5;OUTH=[];FR={}
def loops(A,x0,y0,st,lv=0.):
    o=[]
    for c in find_contours(A,lv):
        if len(c)<8: continue
        p=np.c_[c[:,1]*st+x0,c[:,0]*st+y0];d=[p[0]]
        for q in p[1:]:
            if np.hypot(*(q-d[-1]))>.7: d.append(q)
        if len(d)>5: o.append(np.array(d))
    return o
for h in H:
    n=h['n'];t=h['tees'][0];be=np.pi/2-np.arctan2(h['line'][1][1]-t[1],h['line'][1][0]-t[0]);c,s_=np.cos(be),np.sin(be);base=round(float(t[3]),2)
    def L(x,y,t=t,c=c,s_=s_): X=np.asarray(x,float)-t[0];Zz=-(np.asarray(y,float)-t[1]);return X*c+Zz*s_,-X*s_+Zz*c          # course -> hole frame
    def Wd(x,z,t=t,c=c,s_=s_): return t[0]+x*c-z*s_,t[1]-(x*s_+z*c)                                                        # and back
    FR[n]=(L,Wd,be,base)
    PT=np.concatenate([np.array(h['line'],float),np.array([q[:2] for q in h['tees']])]+([np.array(h['bold'],float)] if h.get('bold') else []));lx,lz=L(PT[:,0],PT[:,1]);m=95
    x0=np.floor((lx.min()-m)/CELL)*CELL;z0=np.floor((lz.min()-m)/CELL)*CELL;nx=int((lx.max()+m-x0)/CELL)+1;nz=int((lz.max()+m-z0)/CELL)+1
    gx_,gz_=np.meshgrid(x0+np.arange(nx)*CELL,z0+np.arange(nz)*CELL);X,Y=Wd(gx_,gz_);z=ground(X,Y);rg=REG(X,Y)
    dg,df,dt,db,dw,dr=[samp(A,X,Y) for A in(dG,dF,dT,dB,dW,dR)];tf=np.minimum(np.minimum(df-6,dg-7),dt-3)
    s=np.full(z.shape,6,np.uint8);s[tf<0]=0;s[(df<2.2)]=8;s[dw<0]=9;s[df<0]=1;s[dg<2.6]=2;s[dt<0]=3;s[db<0]=5
    wet=(rg==2)&(dr<13)&(z<.05);s[wet]=4;hh=z-base
    if n in RIMONLY:                                        # over the edge is gone, except down on the slide
        sl=slide(X,Y);on=(np.abs(X-770)<70)&(np.abs(Y-196)<125)&(sl[1]<3) if n==9 else np.zeros(z.shape,bool);v=(rg==2)&~on;hh=np.where(v,np.nan,hh);s[v]=7
    lo=np.floor(np.nanmin(hh));q=np.where(np.isnan(hh),GAP,np.round((np.nan_to_num(hh)-lo)*50)).astype(np.int32)
    ox,oy=np.mean([g[:2] for g in h['green']],0);st=.4;ax=np.arange(ox-45,ox+45,st);ay=np.arange(oy-45,oy+45,st);AX,AY=np.meshgrid(ax,ay);GD=samp(dG,AX.astype(np.float32),AY.astype(np.float32));lp=max(loops(GD,ax[0],ay[0],st),key=len);r2=lambda v:round(float(v),2)
    outl=lambda p:[[r2(a),r2(b)] for a,b in zip(*L(p[:,0],p[:,1]))]
    # pins: the flattest spots well inside, spread out
    gm=np.argwhere(GD<-3.2);XY=np.c_[ax[gm[:,1]],ay[gm[:,0]]][::5];e=1.;gx1=(ground(XY[:,0]+e,XY[:,1])-ground(XY[:,0]-e,XY[:,1]))/2;gy1=(ground(XY[:,0],XY[:,1]+e)-ground(XY[:,0],XY[:,1]-e))/2;sl_=np.hypot(gx1,gy1)
    for k in range(8):
        a=k/8*6.283;xx=XY[:,0]+1.5*np.cos(a);yy=XY[:,1]+1.5*np.sin(a);sl_=np.maximum(sl_,np.abs(ground(xx,yy)-ground(XY[:,0],XY[:,1]))/1.5)
    ok=XY[sl_<.028];pins=[]
    if len(ok)<4: ok=XY[np.argsort(sl_)[:12]]
    P0=ok[np.argmin(np.hypot(*(ok-np.array(h['line'][-1])).T))];pins=[P0]
    while len(pins)<4:
        d=np.min([np.hypot(*(ok-p).T) for p in pins],0);k=np.argmax(d)
        if d[k]<4: break
        pins.append(ok[k])
    bks=[]
    for b in h['bk']:
        c0=np.mean([l[:2] for l in b],0);bx=np.arange(c0[0]-30,c0[0]+30,.4);by_=np.arange(c0[1]-30,c0[1]+30,.4);BX,BY=np.meshgrid(bx,by_);D=samp(dB,BX.astype(np.float32),BY.astype(np.float32))
        near=np.min([np.hypot(BX-l[0],BY-l[1])-max(l[2],l[3]) for l in b],0);D=np.where(near<4,D,5.)
        for p in loops(D,bx[0],by_[0],.4):
            o=outl(p);cx,cz=np.mean(o,0);bks.append(dict(x=r2(cx),z=r2(cz),rx=r2(np.ptp([v[0] for v in o])/2),rz=r2(np.ptp([v[1] for v in o])/2),outline=o,keepGround=True,lie='sand'))
    pl=[[r2(v) for v in L(*p)] for p in pins];go=np.mean(outl(lp),0)
    rocks=[]
    for f in FIN:
        cc=L(*f['c']);u=np.array(L(f['c'][0]+f['u'][0],f['c'][1]+f['u'][1]))-np.array(cc)
        if (x0-20<cc[0]<x0+nx*CELL+20) and (z0-20<cc[1]<z0+nz*CELL+20): rocks.append(dict(type='arch',x=r2(cc[0]),z=r2(cc[1]),rot=round(float(np.arctan2(u[1],u[0])),3),w=2*f['half'],h=f['open'],t=26 if f.get('bridge') else 15,d=2*f['w'],crown=.6 if f.get('bridge') else .8,y=r2(f['base']-3-base),draw=False))
    H_=dict(n=n,name=h['name'],par=h['par'],heading=int(round(np.degrees(be)))%360,line=[[r2(v) for v in L(*p)] for p in h['line'][:-1]]+[pl[0]],tees={t[4]:[r2(v) for v in L(*t[:2])] for t in h['tees'][:4]},teePads={t[4]:dict(w=9,l=6,h=.03) for t in h['tees'][:4]},yards=h['yards'],pin=pl[0],
        targets=[dict(name=t['name'],x=r2(L(*t['at'])[0]),z=r2(L(*t['at'])[1]),**({'bold':True} if t.get('bold') else {})) for t in h['targets']]+[dict(name='Green',pin=True,**({'bold':True} if h.get('goGreen') else {}))],drops=[],
        tips=dict(tee=[r2(v) for v in L(*h['tees'][4][:2])],yards=h['tipYards']),field=dict(x0=float(x0),z0=float(z0),cell=CELL,nx=nx,nz=nz,y0=float(lo),codes=CODES,pred=1,h=b64(packh(q)),s=b64(s),m=b64(rg)),
        frame=dict(x=t[0],y=t[1],heading=round(float(np.degrees(be)),3),base=base),green=dict(x=r2(go[0]),z=r2(go[1]),outline=outl(lp),keepGround=True,apron=3,pins=pl),bunkers=bks,rocks=rocks,plants=[],idea=h['idea'],voidY=round(-base-6,1) if n in RIMONLY else None)
    if H_['voidY'] is None: del H_['voidY']
    OUTH.append(H_);say('hole',n,nx,'x',nz,'pins',len(pl),'bunkers',len(bks))
# rocks the ball can meet and everything planted
exec(open('plants.py').read())
COURSE=dict(id='canyon',name='Red Mesa Canyon',theme='canyon',altFt=5200,wallSoak=.3,
  blurb='One river cut this place. Three holes on the rim, three on an old river bed halfway down, three with the river itself. Over the edge is a stroke and a drop.',
  voidText=['Into the canyon','Ends in the canyon'],signature=dict(time='morning',wind='light',windFrom='random',weather='clear',temp='mild'),
  teeSets=[dict(id='canyon',name='Canyon',color='#b5532f',minDrive=260),dict(id='mesa',name='Mesa',color='#d9a521',minDrive=220),dict(id='sage',name='Sage',color='#6f9a5a',minDrive=185),dict(id='lizard',name='Lizard',color='#dcc79c',minDrive=0)],
  tipsSet=dict(id='butte',name='Butte',color='#6b2a1a',minDrive=290))
js='''// Red Mesa Canyon: nine holes laid into one river canyon, the land drawn first. GENERATED by tools/redmesa/canyon/bake.py
// from land.py (the land) and spec.mjs (the golf): don't edit by hand. Each hole's ground is a sampled field
// (terrain.js prepField); on the holes above the gorge the canyon is open air (a stroke and a drop), on 5, 6 and 7 its
// floor is the hole. Greens and bunkers are outlines over the field; the two arches are rocks. canyon-world.js draws it
// from assets/canyon/. The tips tee is in the data, switched off (COURSE.tipsSet is not in teeSets).
export const COURSE = %s;
export const HOLES = %s;
'''%(json.dumps(COURSE,separators=(',',':'),ensure_ascii=False),json.dumps(OUTH,separators=(',',':'),ensure_ascii=False))
open(ROOT+'src/course/canyon.js','w').write(js);say('module',round(len(js)/1e6,2),'MB')
if 'module' in ARGV: raise SystemExit
exec(open('assets.py').read())
