# python3 bake.py : Wrecker's Reach for the game, after spec.py, land.py and things.py. Writes src/course/reach.js and
# assets/reach/. "module" writes the module only; "tex" the scanned pictures and the sky too (needs data/tex.npz from tex.py).
import numpy as np,cv2,json,gzip,os,sys,ctypes as ct,hashlib
from skimage.measure import find_contours
from scipy.ndimage import map_coordinates
from spec import H as SPEC,TIPS
from words import TG,GO,TXT
YD=.9144;ROOT='../../../';AS=ROOT+'assets/reach/';os.makedirs(AS,exist_ok=True)
m=json.load(open('data/meta.json'));X0,Y0,R,w5,h5=m['near'];W,Hh=w5//2,h5//2;N=W*Hh
rd=lambda n,t:np.fromfile('data/'+n,t).reshape(h5,w5)
Z=rd('Z.f32',np.float32)[::2,::2].copy();kind=rd('kind.u8',np.uint8)[::2,::2].copy();MK=np.memmap('data/mask.i16',np.int16,'r',shape=(h5,w5,4))
F,FG,FB,FT=[np.array(MK[::2,::2,k],np.float32)/100 for k in range(4)]
SO=json.load(open('data/solids.json'));P=json.load(open('data/props.json'));H=json.load(open('data/holes.json'))
samp=lambda A,x,y:map_coordinates(A,[np.atleast_1d(np.asarray(y,float)-Y0),np.atleast_1d(np.asarray(x,float)-X0)],order=1,mode='nearest')
# the harbour's pits and the hatch: at a metre a cell the drop would start outside the timber, so the turf is carried up to it
PIT=[]
for h in H:
    for b in h['bk']:
        if b['k']!='board': continue
        p=np.array(b['p']);x0_,y0_=np.floor(p.min(0)).astype(int)-6;n_=int(np.ptp(p,0).max())+13;m_=np.zeros((n_*8,n_*8),np.uint8);cv2.fillPoly(m_,[np.round(((p-[x0_,y0_])*8)*16).astype(np.int32)],1,shift=4)
        d=(cv2.distanceTransform(m_,cv2.DIST_L2,5)-cv2.distanceTransform(1-m_,cv2.DIST_L2,5))[::8,::8]/8;j0,i0=int(y0_-Y0),int(x0_-X0);z=Z[j0:j0+n_,i0:i0+n_].copy();PIT.append((slice(j0,j0+n_),slice(i0,i0+n_),d>-1.6));yy,xx=np.nonzero(d<-1.35)
        for j,i in zip(*np.nonzero((d>=-1.35)&(d<-.15))): w_=1/((yy-j)**2+(xx-i)**2)**2;Z[j0+j,i0+i]=(z[yy,xx]*w_).sum()/w_.sum()
# ---------- what each metre plays as: 0 rock, stone, timber; 1 fescue, 2 fairway, 3 fringe, 4 pot, 5 tee, 6 sand, 7 first cut, 8 water, 9 bare dune, 10 beach, 11 dune grass
gy,gx=np.gradient(Z);sl=np.hypot(gx,gy);k=np.full((Hh,W),9,np.uint8);mown=np.maximum(np.maximum(F,FG),FT)
tn=np.array([[p[0],p[1]] for p in P['tuft'] if p[6]==0]);cnt,_,_=np.histogram2d(tn[:,1],tn[:,0],bins=[np.arange(Hh+1)+Y0-.5,np.arange(W+1)+X0-.5]);thick=cv2.blur(cnt.astype(np.float32),(5,5));print('tussocks a square metre',np.percentile(thick[thick>0],[10,50,90]).round(2).tolist())
k[Z<3.0]=10;k[np.isin(kind,[3,5])]=10;k[(mown>-12)&(Z>3)&(k==9)]=1;k[(thick>.42)&(kind==0)&(mown<-7)]=11;k[np.isin(kind,[1,2,7])]=0
ok7=~np.isin(kind,[1,2]);k[(F>-1.6)&(sl<.75)&ok7&(k!=0)]=7;k[(F>0)&(sl<1.1)&ok7]=2;k[(FG>-2.6)&(kind!=2)]=3;k[FT>0]=5
pm=np.zeros((Hh,W),np.uint8)
for h in H:
    for b in h['bk']:
        if b['k']=='pot': cv2.fillPoly(pm,[np.round((np.array(b['p'])-[X0,Y0])*16).astype(np.int32)],1,shift=4)
k[FB>0]=np.where(cv2.dilate(pm,np.ones((3,3),np.uint8))>0,4,6)[FB>0];k[Z<0]=8
def code(q):       # cavern.js heights()
    q=q.astype(np.int64);p=np.zeros_like(q);p[:,1:]=q[:,:-1];p[1:,0]=q[:-1,0];p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1];d=((q-p+32768)%65536)-32768
    z=np.where(d<0,-2*d-1,2*d).astype(np.uint32)&0xffff;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
cm=lambda a:np.clip(np.round((a+40)*100),0,65535)
wr=lambda n,b:(open(AS+n,'wb').write(gzip.compress(b,9)),print(n,os.path.getsize(AS+n)//1000,'kB',flush=True))
r2=lambda v:round(float(v),2);SETS=['galleon','frigate','brig','lugger'];OUT=[];LINES=[]
def contour(c,x,y,r):
    i0,j0=int((x-r-X0)/R),int((y-r-Y0)/R);n=int(2*r/R);i0,j0=max(i0,0),max(j0,0);A=np.array(MK[j0:j0+n,i0:i0+n,c],np.float32)
    for q in find_contours(A,0.):
        q=np.c_[q[:,1]*R+X0+i0*R,q[:,0]*R+Y0+j0*R]
        if len(q)<8: continue
        d=[q[0]]
        for v in q[1:]:
            if np.hypot(*(v-d[-1]))>.8: d.append(v)
        yield np.array(d)
for h in H:
    n=h['n'];t0=np.array(h['tees'][0],float);g=np.array(h['pin'],float);gl=max(contour(1,*g,125 if n in(1,8) else 42),key=len);gc=g if n in(1,8) else gl.mean(0)
    yy,xx=np.mgrid[gc[1]-26:gc[1]+26:.5,gc[0]-26:gc[0]+26:.5];xx=xx.ravel();yy=yy.ravel();ins=samp(FG,xx,yy)>3.0;xx=xx[ins];yy=yy[ins];z=samp(Z,xx,yy);sq=np.zeros(len(xx))
    for q in np.arange(8)/8*2*np.pi:
        for e in(1.,2.): sq=np.maximum(sq,abs(samp(Z,xx+e*np.cos(q),yy+e*np.sin(q))-z)/e)
    ok=np.argsort(sq);ok=ok[sq[ok]<.026] if (sq<.026).sum()>30 else ok[:30];C=np.c_[xx,yy][ok];pins=[C[np.argmin(np.hypot(*(C-g).T))]]
    while len(pins)<4: d=np.min([np.hypot(*(C-p).T) for p in pins],0);pins.append(C[np.argmax(d)])
    pin=pins[0];u=pin-t0;L=np.hypot(*u);u/=L;base=float(samp(Z,*t0)[0]);rx,ry=u[1],-u[0];toH=lambda x,y:[r2((x-t0[0])*rx+(y-t0[1])*ry),r2(-((x-t0[0])*u[0]+(y-t0[1])*u[1]))];ol=lambda q:[toH(*v) for v in q]
    bks=[]
    for bk in h['bk']:
        b=bk['p'];c=np.mean(b,0);best=min(contour(2,*c,55),key=lambda q:np.hypot(*(q.mean(0)-c)));o=ol(best);X=[v[0] for v in o];ZZ=[v[1] for v in o];bks.append(dict(x=r2(np.mean(X)),z=r2(np.mean(ZZ)),rx=r2(np.ptp(X)/2),rz=r2(np.ptp(ZZ)/2),outline=o,keepGround=True,lie='pot' if bk['k']=='pot' else 'sand'))
    tg=[]
    for T in TG[n]:
        x,y=T[1];s=int(k[int(round(y-Y0)),int(round(x-X0))]);assert s==2,(n,T,s);a,b=toH(x,y);tg.append(dict(name=T[0],x=a,z=b,**({'bold':True} if len(T)>2 else {})))
    tg.append(dict(name='Green',pin=True,**({'bold':True} if n in GO else {})));sh,i0,i1,bl=TXT[n];go=np.mean(ol(gl),0)
    line=[toH(*p) for p in h['line'][:-1]]+[toH(*pin)];tip=TIPS[n][:2]
    OUT.append(dict(n=n,name=h['name'],par=h['par'],shape=sh,idea=[i0,i1],blurb=bl,heading=int(round(np.degrees(np.arctan2(u[0],u[1]))))%360,frame=dict(at=[r2(t0[0]),r2(t0[1])],base=round(base,2),dir=[round(float(u[0]),6),round(float(u[1]),6)]),
        tees={s:toH(*t) for s,t in zip(SETS,h['tees'])},teePads={s:dict(w=5.6,l=7.8,h=0) for s in SETS},yards=dict(zip(SETS,h['yds'])),tips=dict(tee=toH(*tip),yards=h['tips']),line=line,pin=toH(*pin),targets=tg,drops=[],
        green=dict(x=r2(go[0]),z=r2(go[1]),outline=ol(gl),keepGround=True,apron=3,pins=[toH(*p) for p in pins]),bunkers=bks,voidY=round(-60-base,1)))
    LINES.append([[r2(v) for v in p] for p in h['line']+(h['bold'] or [])+(h.get('safe') or [])]);print(n,h['name'],h['yds'],'tips',h['tips'],'pins',['%.1f'%(100*sq[ok][np.argmin(np.hypot(*(C-p).T))]) for p in pins],'base',round(base,1),flush=True)
print('total',sum(o['yards']['galleon'] for o in OUT),'tips',sum(o['tips']['yards'] for o in OUT))
def module(sig):
    C=dict(id='reach',name="Wrecker's Reach",theme='coast',altFt=20,fixedLight=True,turf='links',wallSoak=.45,
        blurb="A spit of sand grew behind a reef of tilted rock, and the reef has been taking ships ever since. Play over the rock at low tide, across the decks of buried ships and into the old harbour. The turf runs, the pots are deep, and the wind comes off the sea.",
        signature=dict(time='golden',wind='sea',windFrom=308,weather='clear',temp='cool'),
        teeSets=[dict(id='galleon',name='Galleon',color='#1d2e4a',minDrive=260),dict(id='frigate',name='Frigate',color='#8c2f1e',minDrive=230),dict(id='brig',name='Brig',color='#ece6d4',minDrive=200),dict(id='lugger',name='Lugger',color='#2f7f8c',minDrive=0)],
        tipsSet=dict(id='manofwar',name='Man-of-War',color='#b8862b',minDrive=290),files=sig)
    J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
    open(ROOT+'src/course/reach.js','w').write('''// Wrecker's Reach, land first: nine holes on a spit of dunes behind a reef that takes ships (course.html?c=reach).
// GENERATED by tools/wreckersreach/reef/bake.py from land.py (the spit, the reef, the harbour), things.py (the ships and
// buildings), spec.py and words.py (the golf): don't edit by hand. One land is shared by all nine holes: assets/reach/, read
// through reach-land.js (what the ball plays on) and drawn by reach-world.js. A hole carries frame (where it stands in the land)
// and idea (what its sand is for). The tips tee is in the data and switched off: COURSE.tipsSet is not in teeSets, and each
// hole's tips is not in its tees or yards.
import { loadReach, dressHole } from './reach-land.js';

export const COURSE = %s;
const land = await loadReach(name => new URL('../../assets/reach/' + name, import.meta.url));
Object.defineProperty(COURSE, 'coast3d', { enumerable: false, value: land });
export const HOLES = [
%s
].map(h => dressHole(land, h));
'''%(J(C),',\n'.join('  '+J(o) for o in OUT)))
if 'module' in sys.argv: module(json.load(open('data/sig.json')));sys.exit()
for a,b,q in PIT: kind[a,b][q]=8      # drawn by things.py: the ground is cut away inside the timber
wr('land.bin',code(cm(Z))+k.tobytes()+kind.tobytes())
# ---------- light ----------
from scene import S
s=S();L=s.L;fp=lambda a:a.ctypes.data_as(ct.c_void_p);f=ct.c_float
top=np.zeros((Hh,W),np.float32);L.grid_top(f(X0),f(Y0),f(1.),W,Hh,fp(top));und=np.zeros((Hh,W),np.float32);L.grid_under(f(X0),f(Y0),f(1.),W,Hh,fp(np.ascontiguousarray(Z)),fp(und))
clear=(top>-50)&(und<399)&(und-Z>2.5)&(top>und);solid=np.where((top>-50)&~clear,top,-99.)      # clear: hangs over the ground (yards, bowsprits)
open('data/sh.c','w').write('''#include <math.h>
void sweep(const float*H,int w,int h,float dx,float dy,float tn,float far,float*o){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float m=-60;for(float t=.6;t<far;t+=t<50?.7:1.3){float x=i+dx*t,y=j+dy*t;int a=(int)floorf(x),b=(int)floorf(y);if(a<0||b<0||a>=w-1||b>=h-1)break;float u=x-a,v=y-b;const float*p=H+(long)b*w+a;float z=(p[0]*(1-u)+p[1]*u)*(1-v)+(p[w]*(1-u)+p[w+1]*u)*v-tn*t;if(z>m)m=z;}o[(long)j*w+i]=m;}}
''');os.system('gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC data/sh.c -o data/sh.so -lm');Cc=ct.CDLL('./data/sh.so')
sun=s.sun.astype(float);hd=np.hypot(sun[0],sun[1]);dx,dy,tn=sun[0]/hd,sun[1]/hd,sun[2]/hd
def sweep(A,far): A=np.ascontiguousarray(A.astype(np.float32));o=np.zeros_like(A);Cc.sweep(fp(A),W,Hh,f(dx),f(dy),f(tn),f(far),fp(o));return o
SH=sweep(np.maximum(Z,solid),260.)
# at ground level: how much of the sun each metre sees past everything, rigging too (four spots a metre, averaged)
gy,gx=np.gradient(cv2.GaussianBlur(Z,(0,0),.8));nn=np.dstack([-gx,-gy,np.ones_like(gx)]);nn=(nn/np.linalg.norm(nn,axis=2,keepdims=True)).astype(np.float32).reshape(-1,3).copy();yy,xx=np.mgrid[0:Hh,0:W];VS=np.zeros(N,np.float32)
for ox,oy in((-.25,-.25),(.25,-.25),(-.25,.25),(.25,.25)):
    px,py=(xx+X0+ox).ravel(),(yy+Y0+oy).ravel();pp=np.c_[px,py,np.maximum(cv2.remap(Z,(xx+ox).astype(np.float32),(yy+oy).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE),0).ravel()+.05].astype(np.float32).copy();o=np.zeros(N,np.float32);L.sunv(fp(pp),fp(nn),N,fp(o));VS+=o/4
VS=cv2.GaussianBlur(VS.reshape(Hh,W),(0,0),.55)
tz=np.full((Hh,W),-99.,np.float32);tf=np.array(P['tuft']);tf=tf[tf[:,5]>.55];a=np.round(tf[:,0]-X0).astype(int);b=np.round(tf[:,1]-Y0).astype(int);np.maximum.at(tz,(b.clip(0,Hh-1),a.clip(0,W-1)),(tf[:,2]+tf[:,5]*.8).astype(np.float32));TS=sweep(tz,7.)
wr('light.bin',code(cm(np.maximum(SH,-40)))+code(cm(np.maximum(TS,-40)))+code(cm(VS))+code(cm(Z)))
# all the light but the sun's, every 2 m
h2,w2=Hh//2,W//2;zz=Z[:h2*2:2,:w2*2:2];gy,gx=np.gradient(cv2.GaussianBlur(Z,(0,0),1.));nn=np.dstack([-gx,-gy,np.ones_like(gx)])[:h2*2:2,:w2*2:2];nn=(nn/np.linalg.norm(nn,axis=2,keepdims=True)).astype(np.float32)
yy,xx=np.mgrid[0:h2,0:w2];pp=np.dstack([xx*2.+X0,yy*2.+Y0,np.maximum(zz,0)+.15]).astype(np.float32).reshape(-1,3).copy();o=np.zeros_like(pp);L.irr(fp(pp),fp(nn.reshape(-1,3).copy()),len(pp),36,fp(o));I=cv2.bilateralFilter(o.reshape(h2,w2,3),7,.2,2.)
enc=lambda c:(np.clip(np.sqrt(np.clip(c,0,2.56))/1.6,0,1)*255+.5).astype(np.uint8);print('irradiance',np.percentile(o,[5,50,95],0).round(2).tolist(),flush=True)
cv2.imwrite(AS+'fill.webp',enc(I)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,92])
# ---------- the ships and the harbour: one vertex each, in 300 m squares; long flat faces cut so their corners carry the shade ----------
t=dict(np.load('data/tris.npz'));A=t['P'].reshape(-1,3,3);B=t['N'].reshape(-1,3,3);c=t['C'];mm=t['M'];ce=A.mean(1)
from scipy.spatial import cKDTree
ln=np.concatenate([np.array(h['line'][i],float)+(np.array(h['line'][i+1],float)-np.array(h['line'][i],float))*np.linspace(0,1,40)[:,None] for h in SPEC for i in range(len(h['line'])-1)]);dl=cKDTree(ln).query(ce[:,:2])[0];mx=np.where(dl<120,3.2,np.where(dl<250,6.,14.));done=[]
while len(A):
    E_=np.linalg.norm(A-np.roll(A,-1,1),axis=2);j=E_.argmax(1);ok=(E_.max(1)<mx)|(mm==0);done.append((A[ok],B[ok],c[ok],mm[ok]));A,B,c,mm,j,mx=A[~ok],B[~ok],c[~ok],mm[~ok],j[~ok],mx[~ok];i=np.arange(len(A));sh=lambda Q:np.stack([Q[i,j],Q[i,(j+1)%3],Q[i,(j+2)%3]],1);A,B=sh(A),sh(B);mA=(A[:,0]+A[:,1])/2;mB=(B[:,0]+B[:,1])/2;A=np.r_[np.stack([A[:,0],mA,A[:,2]],1),np.stack([mA,A[:,1],A[:,2]],1)];B=np.r_[np.stack([B[:,0],mB,B[:,2]],1),np.stack([mB,B[:,1],B[:,2]],1)];c=np.r_[c,c];mm=np.r_[mm,mm];mx=np.r_[mx,mx]
A,B,c,mm=[np.concatenate(q) for q in zip(*done)];low=A[:,:,2].max(1);cen=A.mean(1);keep=low>np.minimum(samp(Z,cen[:,0],cen[:,1]),9e9)-.35;keep|=(cen[:,0]<X0)|(cen[:,1]<Y0);A,B,c,mm,cen=A[keep],B[keep],c[keep],mm[keep],cen[keep]      # nothing that is under the sand
V=A.reshape(-1,3);Nn=B.reshape(-1,3);Cl=np.repeat(c,3,0);Mt=np.repeat(mm,3);key=np.floor((cen[:,0]+600)/300).astype(int)*20+np.floor((cen[:,1]+200)/300).astype(int);print('triangles',len(A),'from',len(keep),flush=True)
# a plank has two sides: light it on the one that faces out (the brighter)
fl=B.mean(1);fl/=np.linalg.norm(fl,axis=1,keepdims=True)+1e-9;pc=cen.astype(np.float32).copy();a1=np.zeros_like(pc);a2=np.zeros_like(pc);L.irr(fp(pc),fp(fl.astype(np.float32).copy()),len(pc),16,fp(a1));L.irr(fp(pc),fp((-fl).astype(np.float32).copy()),len(pc),16,fp(a2));turn=a2.sum(1)>a1.sum(1)*1.02;Nn=np.where(np.repeat(turn,3)[:,None],-Nn,Nn)
buf=[];off=0;chunks=[]
def add(a):
    global off
    b=np.ascontiguousarray(a).tobytes();b+=b'\0'*(-len(b)%4);buf.append(b);o=off;off+=len(b);return o
for q in np.unique(key):
    m3=np.repeat(key==q,3);v=V[m3];o=np.floor(v.min(0));sc=float(max(np.ptp(v,0).max()/65000,.003));Q=np.c_[np.round((v-o)/sc).astype(np.int64),np.round(Nn[m3]*127).astype(np.int64),np.round(np.clip(Cl[m3],0,1)*255).astype(np.int64),Mt[m3]];u,first,inv=np.unique(Q,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    pv=v[first].astype(np.float32).copy();nv=Nn[m3][first].astype(np.float32).copy();ir=np.zeros_like(pv);L.irr(fp(pv),fp(nv),len(pv),40,fp(ir));sv=np.zeros(len(pv),np.float32);L.sunv(fp(pv),fp(nv),len(pv),fp(sv));sv=np.round(sv*255).astype(np.uint8)
    order=np.full(len(u),-1);uq,fi=np.unique(inv,return_index=True);order[uq[np.argsort(fi)]]=np.arange(len(u));back=np.argsort(order);idx=order[inv];u=u[back];ir=ir[back];sv=sv[back]
    chunks.append(dict(n=len(u),m=len(idx)//3,o=o.tolist(),s=sc,p=add(u[:,:3].astype(np.uint16).T),b=add(u[:,3:6].astype(np.int8).T),c=add(np.c_[u[:,6:9],u[:,9]].astype(np.uint8).T),l=add(np.c_[enc(ir),sv].T),i=add(np.diff(idx,prepend=0).astype(np.int32))))
print('ships and harbour',[c['m'] for c in chunks],flush=True)
# ---------- the coast out to the horizon: a coarse mesh, its slopes and shade in a picture ----------
fx,fy,fr,fw,fh=m['far'];ZF=np.fromfile('data/ZF.f32',np.float32).reshape(fh,fw)
def ax(lo,hi,a,b,st0=16.):
    g=[0.];st=st0
    while g[-1]<max(a-lo,hi-b)+1: g.append(g[-1]+st);st=min(st*1.06,150)
    g=np.array(g);return np.unique(np.round(np.r_[a-g[g<a-lo-20],np.linspace(a,b,int((b-a)/22)),b+g[g<hi-b-20]],1))
ex,ey=ax(fx,fx+fw*fr,X0,X0+W-1),ax(fy,fy+fh*fr,Y0,Y0+Hh-1);GX,GY=np.meshgrid(ex,ey);d=np.maximum(np.maximum(X0-GX,GX-X0-W+1),np.maximum(Y0-GY,GY-Y0-Hh+1));ij=[(GY-fy)/fr,(GX-fx)/fr]
b1,b2=cv2.GaussianBlur(ZF,(0,0),1.5),cv2.GaussianBlur(ZF,(0,0),4.);zf=np.where(d>1500,map_coordinates(b2,ij,order=1),np.where(d>350,map_coordinates(b1,ij,order=1),map_coordinates(ZF,ij,order=1)));near=(d<=0);zf=np.where(near,samp(Z,GX.ravel(),GY.ravel()).reshape(GX.shape),zf);inn=d<-8;zf=np.where(inn,zf-60,zf)
far=dict(nx=len(ex),ny=len(ey),x=ex.tolist(),y=ey.tolist(),z=add(np.clip(np.round(zf*20)+4000,0,65535).astype(np.uint16)),h=add((inn|(zf<-3)).astype(np.uint8)),map=[fx,fy,fw*fr,fh*fr]);print('far',len(ex),len(ey))
g1,g0=np.gradient(ZF,fr);l=np.sqrt(1+g0*g0+g1*g1);SF=np.zeros_like(ZF);A=np.ascontiguousarray(ZF/fr);Cc.sweep(fp(A),fw,fh,f(dx),f(dy),f(tn),f(100.),fp(SF));lit=np.clip((ZF-SF*fr+3)/6,0,1)
q4=lambda a:cv2.resize(a,(fw//2,fh//2),interpolation=cv2.INTER_AREA);cv2.imwrite(AS+'far.webp',(np.dstack([q4(-g0/l*.5+.5),q4(-g1/l*.5+.5),q4(lit)])[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
wr('mesh.bin',b''.join(buf))
# ---------- things drawn many times ----------
buf=[];off=0;head={}
for kd in('tuft','rock','gull'):
    a=np.array(P[kd],float);a=a[(a[:,0]>X0)&(a[:,1]>Y0)&(a[:,0]<X0+W-1)&(a[:,1]<Y0+Hh-1)];a=a[np.lexsort((a[:,0]//40,a[:,1]//40))]
    head[kd]=[add(np.c_[np.round((a[:,0]-X0)*30),np.round((a[:,1]-Y0)*30),np.round((a[:,2]+40)*100),np.round((a[:,3]%6.28319)*10000),np.round(a[:,4]*1000),np.round(a[:,5]*1000)].clip(0,65535).astype(np.uint16).T),len(a),add(np.c_[a[:,6],np.floor(a[:,7]*255)].astype(np.uint8).T)]
wr('props.bin',b''.join(buf))
# ---------- mown edges as distances: a picture a hole at half a metre, one of everything at two ----------
E=lambda a:np.clip((.5+a/16)*255+.5,0,255).astype(np.uint8);boxes=[]
for h in H:
    q=np.array(h['line']+(h['bold'] or [])+h['tees']+[v for p in h['fpoly'] for v in p]+h['green']);a=np.maximum(np.floor(q.min(0)-26),[X0,Y0]);b=np.ceil(q.max(0)+26);i0,j0=int((a[0]-X0)/R),int((a[1]-Y0)/R);i1,j1=min(w5,int((b[0]-X0)/R)),min(h5,int((b[1]-Y0)/R));M=np.array(MK[j0:j1,i0:i1],np.float32)/100
    cv2.imwrite(AS+f"mown-{h['n']}.png",np.dstack([E(np.maximum(M[...,0],M[...,3])),E(M[...,1]),E(M[...,2])])[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9]);boxes.append([float(a[0]),float(a[1]),(i1-i0)*R,(j1-j0)*R])
M=np.array(MK[::4,::4],np.float32)/100;cv2.imwrite(AS+'mown.png',np.dstack([E(np.maximum(M[...,0],M[...,3])),E(M[...,1]),E(M[...,2])])[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9])
# ---------- pictures ----------
if 'tex' in sys.argv:
    T=np.load('data/tex.npz');lum=np.array([.35,.5,.15],np.float32);gm=lambda c:(np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8)
    cv2.imwrite(AS+'grain.webp',gm(np.dstack([T['1']@lum,T['3']@lum,T['0']@lum])/1.5),[cv2.IMWRITE_WEBP_QUALITY,84])     # r rock, g sand, b flat rock
    cv2.imwrite(AS+'turf.webp',gm(T['5'])[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,80])
    cv2.imwrite(AS+'sky.webp',gm(cv2.resize(T['sky'][:512],(3072,768),interpolation=cv2.INTER_CUBIC)/4.)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
wr('index.bin',json.dumps(dict(map=[X0,Y0,W,Hh],sun=[round(float(v),5) for v in sun],chunks=chunks,far=far,props=head,boxes=[[r2(b[0]),r2(b[1]),r2(b[3]),r2(b[4]),round(float(b[2]),4),r2(b[5])] for b in SO['box']],caps=[[r2(v) for v in c] for c in SO['cap']],mown=boxes,lines=LINES,tees=[[[r2(v) for v in t] for t in h['tees']]+[[r2(v) for v in TIPS[h['n']][:2]]] for h in H]),separators=(',',':')).encode())
sig=hashlib.sha1(b''.join(open(AS+n,'rb').read() for n in sorted(os.listdir(AS)))).hexdigest()[:12];json.dump(sig,open('data/sig.json','w'));module(sig)
