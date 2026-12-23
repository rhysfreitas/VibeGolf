# python3 bake.py : Halcyon Ring for the game, after spec.py, land.py and "things.py game". Writes src/course/halcyon.js and
# assets/ring/. "module" writes the module only.
import sys;sys.path.insert(0,'../greens');import greens as GRN
import numpy as np,cv2,json,gzip,os,sys,ctypes as ct,hashlib,shutil
from skimage.measure import find_contours
from scipy.ndimage import map_coordinates
from shapely.geometry import Polygon
from spec import *
SPEC=H;ROOT='../../';AS=ROOT+'assets/ring/';os.makedirs(AS,exist_ok=True)
m=json.load(open('data/meta.json'));X0,Y0,R,w5,h5=m['near'];W,Hh=w5//2,h5//2;N=W*Hh
rd=lambda n,t,*s:np.fromfile('data/'+n,t).reshape(h5,w5,*s)
Z5=rd('Z.f32',np.float32);K5=rd('kind.u8',np.uint8);MK=np.memmap('data/mask.i16',np.int16,'r',shape=(h5,w5,4));dK=np.load('data/dk.npy');GJ=json.load(open('data/greens.json'));DK=json.load(open('data/decks.json'))
SO=json.load(open('data/solids.json'));TR=json.load(open('data/trees.json'));HJ=json.load(open('data/holes.json'))
XX,YY=np.meshgrid(X0+R*np.arange(w5),Y0+R*np.arange(h5));ZT=Z5.copy();DM=np.zeros((h5,w5),bool)      # ZT: with the decks laid over it
def deckz(d,x,y):      # a hung green's own surface over its plane
    if 's' not in d: return 0.
    a,b,w_,h_,v=d['s'];return map_coordinates(np.array(v,np.float32).reshape(h_,w_)/1000,[y-b,x-a],order=1,mode='constant')
for d in DK:
    q=np.zeros((h5,w5),np.uint8);cv2.fillPoly(q,[np.round((np.array(d['p'])-[X0,Y0])/R*8).astype(np.int32)],1,shift=3);q=q>0;ZT[q]=(d['z']+d['gx']*(XX-d['c'][0])+d['gy']*(YY-d['c'][1])+deckz(d,XX,YY))[q];DM|=q
Z=Z5[::2,::2].copy();kind=K5[::2,::2].copy();F,FG,FB,FT=[np.array(MK[::2,::2,k],np.float32)/100 for k in range(4)];dm=DM[::2,::2];dk=dK[::2,::2]
samp=lambda A,x,y:map_coordinates(A,[(np.atleast_1d(np.asarray(y,float))-Y0)/R,(np.atleast_1d(np.asarray(x,float))-X0)/R],order=1,mode='nearest')
# ---------- what each metre plays as: 0 stone, 1 rough, 2 fairway, 3 fringe, 5 tee, 6 sand, 7 first cut, 8 water and glass
k=np.full((Hh,W),1,np.uint8);k[np.isin(kind,[1,6])]=0;k[dm]=1;k[F>-1.6]=7;k[F>0]=2;k[FG>-2.6]=3;k[FT>0]=5;k[FB>0]=6;k[np.isin(kind,[1])&~dm&(F<=0)&(FG<=0)&(FB<=0)]=0;k[(np.isin(kind,[2,3])|(dk>0))&~dm]=8
# what is drawn as clean faces (things.py ringw) is left out of the drawn ground: bit 128 on a square's first corner; 7 is the glass under the chasm
kind[(dk>0)&~np.isin(kind,[0,3,5,9])]=7
# across an edge the ground is two sheets, each cut along the edge itself (lip.png: metres past it, + on the low side)
from scipy.ndimage import distance_transform_edt
Zg=Z.copy();kk=dk>0;Zg[kk]=np.where(YY[::2,::2][kk]>1400,-14,-24);Z=Zg;xs1,ys1=np.meshgrid(X0+np.arange(W,dtype=float),Y0+np.arange(Hh,dtype=float));lip=np.full((Hh,W),-8.,np.float32)
def dseg(a,b,m=9.):
    i0,i1=[int(np.clip(v-X0,0,W-1)) for v in(min(a[0],b[0])-m,max(a[0],b[0])+m)];j0,j1=[int(np.clip(v-Y0,0,Hh-1)) for v in(min(a[1],b[1])-m,max(a[1],b[1])+m)];sl=np.s_[j0:j1+1,i0:i1+1];x,y=xs1[sl]-a[0],ys1[sl]-a[1];d=np.array(b)-a;t=np.clip((x*d[0]+y*d[1])/(d@d),0,1);return sl,np.hypot(x-d[0]*t,y-d[1]*t),x,y
for c in json.load(open('data/cuts.json')):
    q=np.array(c[1])
    if c[0]=='ring':
        D_=np.full((Hh,W),8.,np.float32)
        for a,b in zip(q[:-1],q[1:]): sl,d,_,_=dseg(a,b);D_[sl]=np.minimum(D_[sl],d)
        from_=q[:-1];im=np.zeros((Hh,W),bool);i0,j0=np.maximum(np.floor(q.min(0)-[X0,Y0]).astype(int)-1,0);i1,j1=np.ceil(q.max(0)-[X0,Y0]).astype(int)+2;sl=np.s_[j0:max(j1,0),i0:max(i1,0)];x,y=xs1[sl],ys1[sl];c_=np.zeros(x.shape,bool)
        for a,b in zip(q[:-1],q[1:]):
            if a[1]!=b[1]: c_^=((a[1]>y)!=(b[1]>y))&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])
        im[sl]=c_;lip=np.maximum(lip,np.where(im>0,D_,-D_))
    else: sl,d,x,y=dseg(q[0],q[1],3.);sg=np.where(x*c[2][0]+y*c[2][1]>0,1.,-1.);L_=lip[sl];ok=(d<3)&(d<np.abs(L_));L_[ok]=(d*sg)[ok]
c4=np.stack([np.roll(np.roll(Z,-a,0),-b,1) for a in(0,1) for b in(0,1)]);l4=np.stack([np.roll(np.roll(lip,-a,0),-b,1) for a in(0,1) for b in(0,1)]);two=(l4.min(0)<=0)&(l4.max(0)>0)&(np.ptp(c4,0)>.5)
hi_=distance_transform_edt(lip>-.75,return_indices=True)[1];lo_=distance_transform_edt(lip<.75,return_indices=True)[1];CUTC=[]
kd0=kind.copy()
for j,i in zip(*np.nonzero(two)):
    if i>=W-1 or j>=Hh-1: continue
    cs=[(j,i),(j,i+1),(j+1,i),(j+1,i+1)];up=[Z[hi_[0][q],hi_[1][q]] if lip[q]>-.75 else Z[q] for q in cs];dn=[Z[lo_[0][q],lo_[1][q]] if lip[q]<.75 else Z[q] for q in cs];ku=kd0[hi_[0][cs[0]],hi_[1][cs[0]]];kl=kd0[lo_[0][cs[0]],lo_[1][cs[0]]];CUTC.append([j*W+i,*[int(round((v+40)*100)) for v in up+dn],int(ku),int(kl)])
CUTC=np.array(CUTC);kind.ravel()[CUTC[:,0]]|=128;print('edge squares',len(CUTC));L8=np.clip(lip/16*255+127.5+.5,0,255).astype(np.uint8);nr=(cv2.dilate((np.abs(lip)<1.5).astype(np.uint8),np.ones((3,3),np.uint8))>0)&(np.ptp(np.stack([np.roll(lip,v,a) for a in(0,1) for v in(-1,1)]),0)<3.);cv2.imwrite(AS+'lip.png',np.dstack([np.where(nr,255,0).astype(np.uint8)*0,np.where(nr,255,0).astype(np.uint8),L8]),[cv2.IMWRITE_PNG_COMPRESSION,9])
def code(q):       # cavern.js heights()
    q=q.astype(np.int64);p=np.zeros_like(q);p[:,1:]=q[:,:-1];p[1:,0]=q[:-1,0];p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1];d=((q-p+32768)%65536)-32768
    z=np.where(d<0,-2*d-1,2*d).astype(np.uint32)&0xffff;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
cm=lambda a:np.clip(np.round((a+40)*100),0,65535)
wr=lambda n,b:(open(AS+n,'wb').write(gzip.compress(b,9)),print(n,os.path.getsize(AS+n)//1000,'kB',flush=True))
r2=lambda v:round(float(v),2);SETS=['zenith','meridian','horizon','nadir'];OUT=[];LINES=[]
def contour(c,x,y,r):
    i0,j0=int((x-r-X0)/R),int((y-r-Y0)/R);n=int(2*r/R);i0,j0=max(i0,0),max(j0,0);A=np.array(MK[j0:j0+n,i0:i0+n,c],np.float32)
    for q in find_contours(A,0.):
        q=np.c_[q[:,1]*R+X0+i0*R,q[:,0]*R+Y0+j0*R]
        if len(q)<8: continue
        d=[q[0]]
        for v in q[1:]:
            if np.hypot(*(v-d[-1]))>1.1: d.append(v)
        yield np.array(d)
for h,hj in zip(SPEC,HJ):
    n=h['n'];t0=np.array(h['tees'][0],float);g=np.array(h['pin'],float);gl=max(contour(1,*g,42),key=len);gc=gl.mean(0);yb=h['y0'];cz=lambda x,y:samp(ZT,x,y)+circ(np.asarray(y)-yb)
    yy,xx=np.mgrid[gc[1]-34:gc[1]+34:.5,gc[0]-34:gc[0]+34:.5];xx=xx.ravel();yy=yy.ravel();ins=samp(np.array(MK[...,1],np.float32)/100,xx,yy)>3.2;xx=xx[ins];yy=yy[ins];z=cz(xx,yy);sq=np.zeros(len(xx))
    for q in np.arange(8)/8*2*np.pi:
        for e in(1.,2.): sq=np.maximum(sq,abs(cz(xx+e*np.cos(q),yy+e*np.sin(q))-z)/e)
    ok=np.argsort(sq);ok=ok[sq[ok]<.027] if (sq<.027).sum()>30 else ok[:30];C=np.c_[xx,yy][ok];pins=GRN.pins(C,GJ['flags'][str(n)])
    pin=pins[0];u=pin-t0;L=np.hypot(*u);u/=L;base=float(samp(ZT,*t0)[0]);rx,ry=u[1],-u[0];toH=lambda x,y:[r2((x-t0[0])*rx+(y-t0[1])*ry),r2(-((x-t0[0])*u[0]+(y-t0[1])*u[1]))];ol=lambda q:[toH(*v) for v in q]
    bks=[]
    for b in ([[b5((c-2.5)*CS+a*CS,(r-3.5)*CS+e*CS) for a,e in((0,0),(1,0),(1,1),(0,1))] for r,row in enumerate(BOARD) for c,ch in enumerate(row) if ch=='S']+GJ['sand']['5'] if n==5 else hj['bk']):
        c=np.mean(b,0);best=min(contour(2,*c,55),key=lambda q:np.hypot(*(q.mean(0)-c)));o=ol(best);X=[v[0] for v in o];ZZ=[v[1] for v in o];bks.append(dict(x=r2(np.mean(X)),z=r2(np.mean(ZZ)),rx=r2(np.ptp(X)/2),rz=r2(np.ptp(ZZ)/2),outline=o,keepGround=True,lie='sand'))
    tg=[]
    for T in TG[n]:
        x,y=T[1];s=int(k[int(round(y-Y0)),int(round(x-X0))])
        if s!=2: print('!! target not on fairway',n,T,s)
        a,b=toH(x,y);tg.append(dict(name=T[0],x=a,z=b,**({'bold':True} if len(T)>2 else {})))
    tg.append(dict(name='Green',pin=True,**({'bold':True} if n in GO else {})));sh,i0,i1,bl=TXT[n];go=np.mean(ol(gl),0);tip=np.array(TIPS[n-1],float);ty=int(round(h['yds'][0]+np.hypot(*(tip-t0))/YD))
    OUT.append(dict(n=n,name=h['name'],par=h['par'],shape=sh,idea=[i0,i1],blurb=bl,heading=int(round(np.degrees(np.arctan2(u[0],u[1]))))%360,frame=dict(at=[r2(t0[0]),r2(t0[1])],base=round(base,2),dir=[round(float(u[0]),6),round(float(u[1]),6)]),
        tees={s:toH(*t) for s,t in zip(SETS,h['tees'])},teePads={s:dict(w=8,l=10,h=0) for s in SETS},yards=dict(zip(SETS,h['yds'])),tips=dict(tee=toH(*tip),yards=ty),line=[toH(*p) for p in h['line'][:-1]]+[toH(*pin)],pin=toH(*pin),targets=tg,drops=[],
        green=dict(x=r2(go[0]),z=r2(go[1]),outline=ol(gl),keepGround=True,apron=3,pins=[toH(*p) for p in pins]),bunkers=bks,voidY=round(-60-base,1)))
    LINES.append([[r2(v) for v in p] for p in h['line']+(h['bold'] or [])]);print(n,h['name'],h['yds'],'tips',ty,'pins',['%.1f'%(100*sq[ok][np.argmin(np.hypot(*(C-p).T))]) for p in pins],'base',round(base,1),flush=True)
print('total',sum(o['yards']['zenith'] for o in OUT),'tips',sum(o['tips']['yards'] for o in OUT))
def module(sig):
    C=dict(id='halcyon',name='Halcyon Ring',theme='ring',layout=2,altFt=300,fixedLight=True,wallSoak=.45,
        blurb='The builders of this station made its glass hull first, hung a garden inside on white ribs, and never closed the middle. A chasm runs the length of the course with stars at the bottom. A ball on the glass is a stroke and a drop.',
        signature=dict(time='midday',wind='light',windFrom=250,weather='clear',temp='mild'),
        teeSets=[dict(id='zenith',name='Zenith',color='#1f3b5c',minDrive=260),dict(id='meridian',name='Meridian',color='#c9a24a',minDrive=230),dict(id='horizon',name='Horizon',color='#e8e4da',minDrive=200),dict(id='nadir',name='Nadir',color='#8fb3c9',minDrive=0)],
        tipsSet=dict(id='kingfisher',name='Kingfisher',color='#1a7f8e',minDrive=290),files=sig)
    J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
    open(ROOT+'src/course/halcyon.js','w').write('''// Halcyon Ring, land first: nine holes in the garden hung inside a ring space station (course.html?c=halcyon).
// GENERATED by tools/halcyon/bake.py from land.py (the land), things.py (what stands on it) and spec.py (the golf): don't edit by
// hand. One land is shared by all nine holes: assets/ring/, read through ring-land.js (what the ball plays on) and drawn by
// ring-world.js. The ground climbs up the ring from each hole's back tee (ring-land.js circ). A hole carries frame (where it
// stands on the ring) and idea (what its sand is for). The tips tee is in the data and switched off: COURSE.tipsSet is not in
// teeSets, and each hole's tips is not in its tees or yards.
import { loadRing, dressHole } from './ring-land.js';

export const COURSE = %s;
const land = await loadRing(name => new URL('../../assets/ring/' + name, import.meta.url));
Object.defineProperty(COURSE, 'ring3d', { enumerable: false, value: land });
export const HOLES = [
%s
].map(h => dressHole(land, h));
'''%(J(C),',\n'.join('  '+J(o) for o in OUT)))
if 'module' in sys.argv: module(json.load(open('data/sig.json')));sys.exit()
ZF_=ZT[::2,::2]*1.;ZF_[kk&~dm]=Zg[kk&~dm];wr('land.bin',code(cm(Z))+k.tobytes()+kind.tobytes())
# ---------- light ----------
from scene import S
fp=lambda a:a.ctypes.data_as(ct.c_void_p);f=ct.c_float
s=S('data/tris-game.npz');s.bend(860.,True);L=s.L;SUN=__import__('scene').SUN
# the light is worked out on the land laid flat: the ring's curve is gentle enough over a shadow's length
flat=np.ascontiguousarray(Z5.astype(np.float32));t=dict(np.load('data/tris-game.npz'));L.init(fp(flat),w5,h5,f(X0),f(Y0),f(R),fp(s.MK),fp(s.K),fp(SUN),f(860.));q=[np.ascontiguousarray(t[a]) for a in 'PNCM'];L.set_tris(*[fp(a) for a in q],len(q[3]))
top=np.zeros((Hh,W),np.float32);L.grid_top(f(X0),f(Y0),f(1.),W,Hh,fp(top));und=np.zeros((Hh,W),np.float32);L.grid_under(f(X0),f(Y0),f(1.),W,Hh,fp(np.ascontiguousarray(Z)),fp(und))
clear=(top>-50)&(und<399)&(und-Z>2.)&(top>und);solid=np.where((top>-50)&~clear,top,-99.)
open('data/sh.c','w').write('''#include <math.h>
void sweep(const float*H,int w,int h,float dx,float dy,float tn,float far,float*o){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float m=-60;for(float t=.6;t<far;t+=t<40?.7:1.3){float x=i+dx*t,y=j+dy*t;int a=(int)floorf(x),b=(int)floorf(y);if(a<0||b<0||a>=w-1||b>=h-1)break;float u=x-a,v=y-b;const float*p=H+(long)b*w+a;float z=(p[0]*(1-u)+p[1]*u)*(1-v)+(p[w]*(1-u)+p[w+1]*u)*v-tn*t;if(z>m)m=z;}o[(long)j*w+i]=m;}}
void lift(const float*T,const float*L,int w,int h,float dx,float dy,float tn,float far,float*o,float*l){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float m=-60,q=400;for(float t=0;t<far;t+=.7){int a=(int)(i+dx*t+.5f),b=(int)(j+dy*t+.5f);if(a<0||b<0||a>=w||b>=h)break;if(T[(long)b*w+a]>-50){float z=T[(long)b*w+a]-tn*t,e=L[(long)b*w+a]-tn*t;if(z>m)m=z;if(e<q)q=e;}}o[(long)j*w+i]=m;l[(long)j*w+i]=q;}}
''');os.system('gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC data/sh.c -o data/sh.so -lm');Cc=ct.CDLL('./data/sh.so')
sun=SUN.astype(float);hd=np.hypot(sun[0],sun[1]);dx,dy,tn=sun[0]/hd,sun[1]/hd,sun[2]/hd
def sweep(A,far): A=np.ascontiguousarray(A.astype(np.float32));o=np.zeros_like(A);Cc.sweep(fp(A),W,Hh,f(dx),f(dy),f(tn),f(far),fp(o));return o
SH=sweep(np.maximum(Z,solid),130.)
T_=np.where(clear,top,-99.).astype(np.float32);U_=np.where(clear,und,-99.).astype(np.float32);FH=np.zeros_like(T_);FO=np.zeros_like(T_);Cc.lift(fp(T_),fp(U_),W,Hh,f(dx),f(dy),f(tn),f(170.),fp(FH),fp(FO))
KD=['lime','poplar','cedar','blossom'];TS=dict(lime=(13.4,6.6,4.6),poplar=(18.,2.,2.6),cedar=(15.,6.,4.2),blossom=(8.,4.4,3.))       # height, crown radius, the crown's foot, at size 1
tz=np.full((Hh,W),-99.,np.float32);YH,XH=np.mgrid[0:Hh,0:W]
for x,y,kd,sz,z in TR:
    hh,r,_=[v*sz for v in TS[kd]];a,b=x-X0,y-Y0;i0,i1,j0,j1=max(0,int(a-r)),min(W,int(a+r)+2),max(0,int(b-r)),min(Hh,int(b+r)+2);d=np.hypot(XH[j0:j1,i0:i1]-a,YH[j0:j1,i0:i1]-b)/r;q=z+hh-(.35 if kd!='poplar' else .6)*hh*d**2;sub=tz[j0:j1,i0:i1];sub[d<1]=np.maximum(sub,q)[d<1]
TZ_=sweep(tz,60.)
wr('light.bin',code(cm(np.maximum(SH,-40)))+code(cm(np.maximum(TZ_,-40)))+code(cm(np.maximum(FH,-40)))+code(cm(np.clip(FO,-40,300))))
h2,w2=Hh//2,W//2;zz=Z[:h2*2:2,:w2*2:2];gy,gx=np.gradient(cv2.GaussianBlur(Z,(0,0),1.));nn=np.dstack([-gx,-gy,np.ones_like(gx)])[:h2*2:2,:w2*2:2];nn=(nn/np.linalg.norm(nn,axis=2,keepdims=True)).astype(np.float32)
yy,xx=np.mgrid[0:h2,0:w2];pp=np.dstack([xx*2.+X0,yy*2.+Y0,zz+.15]).astype(np.float32).reshape(-1,3).copy();o=np.zeros_like(pp);L.irr(fp(pp),fp(nn.reshape(-1,3).copy()),len(pp),28,fp(o));o=o.reshape(h2,w2,3)
# under a tree's crown the sky is half hidden
cv=np.zeros((Hh,W),np.float32)
for x,y,kd,sz,z in TR: cv2.circle(cv,(int((x-X0)*8),int((y-Y0)*8)),int(TS[kd][1]*sz*8),1.,-1,cv2.LINE_AA,3)
o=cv2.bilateralFilter(o.astype(np.float32),5,.25,1.6)*(1-.5*cv2.resize(cv2.GaussianBlur(cv,(0,0),2.2),(w2,h2),interpolation=cv2.INTER_AREA))[...,None]
enc=lambda c:(np.clip(np.sqrt(np.clip(c,0,2.56))/1.6,0,1)*255+.5).astype(np.uint8);print('irradiance',np.percentile(o.reshape(-1,3),[5,50,95],0).round(2).tolist())
cv2.imwrite(AS+'fill.webp',enc(o)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,93])
# ---------- what stands on it: one vertex each, in one piece a 300 m square ----------
VOL=0
def split(t,mx):
    P_,N_,C_,M_=[],[],[],[];A=t['P'];B=t['N'];c=t['C'];mm=t['M'];keep=~np.isin(mm,[1,8,11])
    for a,b in zip((P_,N_,C_,M_),(A,B,c,mm)): a.append(b[keep])
    A,B,c,mm=A[~keep],B[~keep],c[~keep],mm[~keep]
    while len(A):
        E_=np.linalg.norm(A-np.roll(A,-1,1),axis=2);j=E_.argmax(1);ok=E_.max(1)<mx
        for a,b in zip((P_,N_,C_,M_),(A,B,c,mm)): a.append(b[ok])
        A,B,c,mm,j=A[~ok],B[~ok],c[~ok],mm[~ok],j[~ok];i=np.arange(len(A));sh=lambda Q:np.stack([Q[i,j],Q[i,(j+1)%3],Q[i,(j+2)%3]],1);A,B=sh(A),sh(B);a=(A[:,0]+A[:,1])/2;b=(B[:,0]+B[:,1])/2;A=np.r_[np.stack([A[:,0],a,A[:,2]],1),np.stack([a,A[:,1],A[:,2]],1)];B=np.r_[np.stack([B[:,0],b,B[:,2]],1),np.stack([b,B[:,1],B[:,2]],1)];c=np.r_[c,c];mm=np.r_[mm,mm]
    return dict(P=np.concatenate(P_),N=np.concatenate(N_),C=np.concatenate(C_),M=np.concatenate(M_))
t=split(t,16.);print('triangles',len(t['M']));buf=[];off=0;chunks=[]
def add(a):
    global off
    b=np.ascontiguousarray(a).tobytes();b+=b'\0'*(-len(b)%4);buf.append(b);o=off;off+=len(b);return o
V=t['P'].reshape(-1,3);Nn=t['N'].reshape(-1,3);Cl=np.repeat(t['C'],3,0);Mt=np.repeat(t['M'],3);cen=t['P'].mean(1);see=np.isin(t['M'],[5,6,7]);key=np.where(see,1000+t['M'].astype(int),np.floor((cen[:,0]-X0)/450).astype(int)*20+np.floor((cen[:,1]-Y0)/300).astype(int))
for q in np.unique(key):
    m3=np.repeat(key==q,3);v=V[m3];o=np.floor(v.min(0));sc=float(max(np.ptp(v,0).max()/65000,.003));Q=np.c_[np.round((v-o)/sc).astype(np.int64),np.round(Nn[m3]*127).astype(np.int64),np.round(np.clip(Cl[m3],0,1)*255).astype(np.int64),Mt[m3]];u,first,inv=np.unique(Q,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    pv=v[first].astype(np.float32).copy();nv=Nn[m3][first].astype(np.float32).copy();ir=np.zeros_like(pv);L.irr(fp(pv),fp(nv),len(pv),64,fp(ir))
    order=np.full(len(u),-1);uq,fi=np.unique(inv,return_index=True);order[uq[np.argsort(fi)]]=np.arange(len(u));back=np.argsort(order);idx=order[inv];u=u[back];ir=ir[back]
    chunks.append(dict(k=int(q-1000) if q>=1000 else 0,n=len(u),m=len(idx)//3,o=o.tolist(),s=sc,p=add(u[:,:3].astype(np.uint16).T),b=add(u[:,3:6].astype(np.int8).T),c=add(np.c_[u[:,6:9],u[:,9]].astype(np.uint8).T),l=add(np.c_[enc(ir),np.full(len(ir),255,np.uint8)].T),i=add(np.diff(idx,prepend=0).astype(np.int32))))
cuts=[add(np.diff(CUTC[:,0],prepend=0).astype(np.int32)),len(CUTC),add(CUTC[:,1:9].astype(np.uint16).T),add(CUTC[:,9:].astype(np.uint8).T)];wr('mesh.bin',b''.join(buf))
buf=[];off=0;head={};rng=np.random.default_rng(3)
a=np.array([[x,y,z,rng.uniform(0,6.28),sz,sz*rng.uniform(.93,1.08),KD.index(kd),rng.random()] for x,y,kd,sz,z in TR]);a=a[np.lexsort((a[:,0]//60,a[:,1]//60))]
head['tree']=[add(np.c_[np.round((a[:,0]-X0)*30),np.round((a[:,1]-Y0)*30),np.round((a[:,2]+40)*100),np.round(a[:,3]*10000),np.round(a[:,4]*1000),np.round(a[:,5]*1000)].clip(0,65535).astype(np.uint16).T),len(a),add(np.c_[a[:,6],np.floor(a[:,7]*255)].astype(np.uint8).T)]
wr('props.bin',b''.join(buf))
# ---------- mown edges as distances: a picture a hole at half a metre, one of everything at two ----------
E=lambda a:np.clip((.5+a/16)*255+.5,0,255).astype(np.uint8);boxes=[]
for h,hj in zip(SPEC,HJ):
    q=np.array(h['line']+(h['bold'] or [])+h['tees']+[v for p in hj['fpoly'] for v in p]);a=np.floor(q.min(0)-26);b=np.ceil(q.max(0)+26);a=np.maximum(a,[X0,Y0]);i0,j0=int((a[0]-X0)/R),int((a[1]-Y0)/R);i1,j1=min(w5,int((b[0]-X0)/R)),min(h5,int((b[1]-Y0)/R));M=np.array(MK[j0:j1,i0:i1],np.float32)/100
    cv2.imwrite(AS+f"mown-{h['n']}.png",np.dstack([E(np.maximum(M[...,0],M[...,3])),E(M[...,1]),E(M[...,2])])[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9]);boxes.append([float(a[0]),float(a[1]),(i1-i0)*R,(j1-j0)*R])
M=np.array(MK[::4,::4],np.float32)/100;cv2.imwrite(AS+'mown.png',np.dstack([E(np.maximum(M[...,0],M[...,3])),E(M[...,1]),E(M[...,2])])[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9])
# ---------- pictures: space, Earth, and a stretch of the ring's floor ----------
gm=lambda c:(np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8);sq=lambda c,p:(np.clip(c/p,0,1)**.5*255+.5).astype(np.uint8)
o=np.zeros((512,1024,3),np.float32);L.sky_tex(1024,512,fp(o));cv2.imwrite(AS+'sky.webp',sq(o,.5)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,94])
o=np.zeros((1024,1024,3),np.float32);L.earth_tex(1024,fp(o));cv2.imwrite(AS+'earth.webp',sq(o,2.2)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
NP=14;FS=2320;FL=290*NP;o=np.zeros((FL//2,450,3),np.float32);L.floor_tex(f(FS),f(2.),450,FL//2,NP,fp(o));o2=np.zeros_like(o);L.floor_tex(f(FS+FL),f(2.),450,FL//2,NP,fp(o2));wt=np.clip(np.arange(FL//2)/220.,0,1)[:,None,None];o=o2*(1-wt)+o*wt;print('floor',np.percentile(o,[5,50,99]).round(2));cv2.imwrite(AS+'floor.webp',sq(o,4.)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,88])
shutil.copy(ROOT+'assets/dune/turf.webp',AS+'turf.webp')
ax=np.zeros(10,np.float32);L.earth_axes(fp(ax))
wr('index.bin',json.dumps(dict(map=[X0,Y0,W,Hh],sun=[round(float(v),5) for v in sun],earth=[round(float(v),5) for v in ax],floor=[FS,FL],chunks=chunks,cuts=cuts,props=head,kinds=[dict(name=a,h=TS[a][0],r=TS[a][1],low=TS[a][2]) for a in KD],decks=[dict(p=[[r2(v) for v in q] for q in d['p']],c=[r2(v) for v in d['c']],z=round(d['z'],3),gx=round(d['gx'],5),gy=round(d['gy'],5),th=d['th'],nm=d['nm'],**({'s':d['s']} if 's' in d else {})) for d in DK],
    solids=[[round(float(v),3) for v in b] for b in SO],gate=json.load(open('data/spoke.json'))['gate'],mown=boxes,lines=LINES,tees=[[[r2(v) for v in t] for t in h['tees']]+[[r2(v) for v in tp]] for h,tp in zip(SPEC,TIPS)]),separators=(',',':')).encode())
sig=hashlib.sha1(b''.join(open(AS+n,'rb').read() for n in sorted(os.listdir(AS)) if n.endswith('.bin') or n.endswith('.png') or n=='fill.webp')).hexdigest()[:12];json.dump(sig,open('data/sig.json','w'));module(sig)
