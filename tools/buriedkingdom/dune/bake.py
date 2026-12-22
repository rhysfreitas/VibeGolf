# python3 bake.py : the Buried Kingdom for the game, after spec.py, land.py and things.py. Writes src/course/buriedkingdom.js and
# assets/dune/. "module" writes the module only; "tex" the pictures too (needs data/tex.npz from tex.py).
import numpy as np,cv2,json,gzip,os,sys,ctypes as ct,hashlib
from skimage.measure import find_contours
from scipy.ndimage import map_coordinates
from spec import H as SPEC,TG,GO,TXT,TIPS,YD,seg
ROOT='../../../';AS=ROOT+'assets/dune/';os.makedirs(AS,exist_ok=True)
m=json.load(open('data/meta.json'));X0,Y0,R,w5,h5=m['near'];W,Hh=w5//2,h5//2;N=W*Hh
rd=lambda n,t,*s:np.fromfile('data/'+n,t).reshape(h5,w5,*s)
Z5=rd('Z.f32',np.float32);Z=Z5[::2,::2].copy();kind=rd('kind.u8',np.uint8)[::2,::2].copy();MK=np.memmap('data/mask.i16',np.int16,'r',shape=(h5,w5,4))
F,FG,FB,FT=[np.array(MK[::2,::2,k],np.float32)/100 for k in range(4)]
SO=json.load(open('data/solids.json'));P=json.load(open('data/props.json'));H=json.load(open('data/holes.json'))
samp=lambda A,x,y:map_coordinates(A,[np.atleast_1d(np.asarray(y,float)-Y0),np.atleast_1d(np.asarray(x,float)-X0)],order=1,mode='nearest')
# ---------- what each metre plays as: 0 rock and stone, 1 rough, 2 fairway, 3 fringe, 5 tee, 6 sand, 7 first cut, 8 water, 9 firm sand
k=np.full((Hh,W),9,np.uint8);hard=np.isin(kind,[1,2,4,5]);gy,gx=np.gradient(Z);sl=np.hypot(gx,gy)
k[hard]=0;k[kind==3]=1;ed=np.where(np.isin(kind,[2,4,6]),1.8,6.2);t=np.maximum(np.maximum(F+ed,FG+ed),FT+1.5);k[(t>0)&(sl<.75)]=1;k[(F>-1.6)&(sl<.75)]=7;k[(F>0)&(sl<.85)]=2;k[FG>-2.6]=3;k[FT>0]=5;k[FB>0]=6;k[Z<0]=8
def code(q):       # cavern.js heights()
    q=q.astype(np.int64);p=np.zeros_like(q);p[:,1:]=q[:,:-1];p[1:,0]=q[:-1,0];p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1];d=((q-p+32768)%65536)-32768
    z=np.where(d<0,-2*d-1,2*d).astype(np.uint32)&0xffff;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
cm=lambda a:np.clip(np.round((a+40)*100),0,65535)
wr=lambda n,b:(open(AS+n,'wb').write(gzip.compress(b,9)),print(n,os.path.getsize(AS+n)//1000,'kB',flush=True))
r2=lambda v:round(float(v),2);SETS=['falcon','jackal','ibis','scarab'];OUT=[];LINES=[];PIN={}
def contour(c,x,y,r):
    i0,j0=int((x-r-X0)/R),int((y-r-Y0)/R);n=int(2*r/R);i0,j0=max(i0,0),max(j0,0);A=np.array(MK[j0:j0+n,i0:i0+n,c],np.float32)
    for q in find_contours(A,0.):
        q=np.c_[q[:,1]*R+X0+i0*R,q[:,0]*R+Y0+j0*R]
        if len(q)<8: continue
        d=[q[0]]
        for v in q[1:]:
            if np.hypot(*(v-d[-1]))>.8: d.append(v)
        yield np.array(d)
for h,sp in zip(H,SPEC):
    n=h['n'];t0=np.array(h['tees'][0],float);g=np.array(h['_c'] if '_c' in h else h['pin'],float);gl=max(contour(1,*g,42),key=len);gc=gl.mean(0)
    yy,xx=np.mgrid[gc[1]-22:gc[1]+22:.5,gc[0]-22:gc[0]+22:.5];xx=xx.ravel();yy=yy.ravel();ins=samp(FG,xx,yy)>3.2;xx=xx[ins];yy=yy[ins];z=samp(Z,xx,yy);sq=np.zeros(len(xx))
    for q in np.arange(8)/8*2*np.pi:
        for e in(1.,2.): sq=np.maximum(sq,abs(samp(Z,xx+e*np.cos(q),yy+e*np.sin(q))-z)/e)
    ok=np.argsort(sq);ok=ok[sq[ok]<.026] if (sq<.026).sum()>30 else ok[:30];C=np.c_[xx,yy][ok];pins=[C[np.argmin(np.hypot(*(C-g).T))]]
    while len(pins)<4:
        d=np.min([np.hypot(*(C-p).T) for p in pins],0);pins.append(C[np.argmax(d)])
    pin=pins[0];u=pin-t0;L=np.hypot(*u);u/=L;base=float(samp(Z,*t0)[0]);rx,ry=u[1],-u[0];toH=lambda x,y:[r2((x-t0[0])*rx+(y-t0[1])*ry),r2(-((x-t0[0])*u[0]+(y-t0[1])*u[1]))];ol=lambda q:[toH(*v) for v in q]
    bks=[]
    for b in h['bk']:
        c=np.mean(b,0);best=min(contour(2,*c,55),key=lambda q:np.hypot(*(q.mean(0)-c)));o=ol(best);X=[v[0] for v in o];ZZ=[v[1] for v in o];bks.append(dict(x=r2(np.mean(X)),z=r2(np.mean(ZZ)),rx=r2(np.ptp(X)/2),rz=r2(np.ptp(ZZ)/2),outline=o,keepGround=True,lie='sand'))
    tg=[]
    for T in TG[n]:
        x,y=T[1];s=int(k[int(round(y-Y0)),int(round(x-X0))]);assert s==2,(n,T,s);a,b=toH(x,y);tg.append(dict(name=T[0],x=a,z=b,**({'bold':True} if len(T)>2 else {})))
    tg.append(dict(name='Green',pin=True,**({'bold':True} if n in GO else {})));sh,i0,i1,bl=TXT[n];go=np.mean(ol(gl),0)
    line=[toH(*p) for p in (h.get('safe') or h['line'])[:-1]]+[toH(*pin)];tip=TIPS[n];L1=np.array(h['line'][1]);ty=int(round(h['yds'][0]+np.hypot(*(tip-t0))/YD))
    OUT.append(dict(n=n,name=h['name'],par=h['par'],shape=sh,idea=[i0,i1],blurb=bl,heading=int(round(np.degrees(np.arctan2(u[0],u[1]))+180))%360,frame=dict(at=[r2(t0[0]),r2(t0[1])],base=round(base,2),dir=[round(float(u[0]),6),round(float(u[1]),6)]),
        tees={s:toH(*t) for s,t in zip(SETS,h['tees'])},teePads={s:dict(w=5.6,l=7.8,h=0) for s in SETS},yards=dict(zip(SETS,h['yds'])),tips=dict(tee=toH(*tip),yards=ty),**({'wrap':True} if n==3 else {}),line=line,pin=toH(*pin),targets=tg,drops=[],
        green=dict(x=r2(go[0]),z=r2(go[1]),outline=ol(gl),keepGround=True,apron=3,pins=[toH(*p) for p in pins]),bunkers=bks,voidY=round(-60-base,1)))
    PIN[n]=pin;LINES.append([[r2(v) for v in p] for p in h['line']+(h['bold'] or [])+(h.get('safe') or [])]);print(n,h['name'],h['yds'],'tips',ty,'pins',['%.1f'%(100*sq[ok][np.argmin(np.hypot(*(C-p).T))]) for p in pins],'base',round(base,1),flush=True)
print('total',sum(o['yards']['falcon'] for o in OUT),'tips',sum(o['tips']['yards'] for o in OUT))
def module(sig):
    C=dict(id='buriedkingdom',name='The Buried Kingdom',theme='dune',layout=2,altFt=250,fixedLight=True,wallSoak=.45,
        blurb='One great dune has been marching across this kingdom for three thousand years. What it has passed is coming back out of the sand; what lies ahead is about to go under. Off the grass is firm sand you can always play from.',
        signature=dict(time='midday',wind='light',windFrom=90,weather='clear',temp='hot'),
        teeSets=[dict(id='falcon',name='Falcon',color='#1f3f73',minDrive=260),dict(id='jackal',name='Jackal',color='#262626',minDrive=230),dict(id='ibis',name='Ibis',color='#f4f1e6',minDrive=200),dict(id='scarab',name='Scarab',color='#2f9c84',minDrive=0)],
        tipsSet=dict(id='cobra',name='Cobra',color='#c2912e',minDrive=290),files=sig)
    J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
    open(ROOT+'src/course/buriedkingdom.js','w').write('''// The Buried Kingdom, land first: nine holes across a kingdom one great dune is marching over (course.html?c=buriedkingdom).
// GENERATED by tools/buriedkingdom/dune/bake.py from land.py (the land), things.py (the ruins) and spec.py (the golf): don't edit
// by hand. One land is shared by all nine holes: assets/dune/, read through dune-land.js (what the ball plays on) and drawn by
// dune-world.js. A hole carries frame (where it stands in the land) and idea (what its sand is for). The tips tee is in the data
// and switched off: COURSE.tipsSet is not in teeSets, and each hole's tips is not in its tees or yards.
import { loadDune, dressHole } from './dune-land.js';

export const COURSE = %s;
const land = await loadDune(name => new URL('../../assets/dune/' + name, import.meta.url));
Object.defineProperty(COURSE, 'land3d', { enumerable: false, value: land });
export const HOLES = [
%s
].map(h => dressHole(land, h));
'''%(J(C),',\n'.join('  '+J(o) for o in OUT)))
if 'module' in sys.argv: module(json.load(open('data/sig.json')));sys.exit()
wr('land.bin',code(cm(Z))+k.tobytes()+kind.tobytes())
# ---------- light ----------
from scene import S
s=S(tris='data/tris.npz');L=s.L;fp=lambda a:a.ctypes.data_as(ct.c_void_p);f=ct.c_float
top=np.zeros((Hh,W),np.float32);L.grid_top(f(X0),f(Y0),f(1.),W,Hh,fp(top));und=np.zeros((Hh,W),np.float32);L.grid_under(f(X0),f(Y0),f(1.),W,Hh,fp(np.ascontiguousarray(Z)),fp(und))
clear=(top>-50)&(und<399)&(und-Z>2.5)&(top>und)          # hangs clear of the ground: beams, awnings, capitals
solid=np.where((top>-50)&~clear,top,-99.)
open('data/sh.c','w').write('''#include <math.h>
void sweep(const float*H,int w,int h,float dx,float dy,float tn,float far,float*o){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float m=-60;for(float t=.6;t<far;t+=t<40?.7:1.3){float x=i+dx*t,y=j+dy*t;int a=(int)floorf(x),b=(int)floorf(y);if(a<0||b<0||a>=w-1||b>=h-1)break;float u=x-a,v=y-b;const float*p=H+(long)b*w+a;float z=(p[0]*(1-u)+p[1]*u)*(1-v)+(p[w]*(1-u)+p[w+1]*u)*v-tn*t;if(z>m)m=z;}o[(long)j*w+i]=m;}}
void lift(const float*T,const float*L,int w,int h,float dx,float dy,float tn,float far,float*o,float*l){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float m=-60,q=400;for(float t=0;t<far;t+=.7){int a=(int)(i+dx*t+.5f),b=(int)(j+dy*t+.5f);if(a<0||b<0||a>=w||b>=h)break;if(T[(long)b*w+a]>-50){float z=T[(long)b*w+a]-tn*t,e=L[(long)b*w+a]-tn*t;if(z>m)m=z;if(e<q)q=e;}}o[(long)j*w+i]=m;l[(long)j*w+i]=q;}}
''');os.system('gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC data/sh.c -o data/sh.so -lm');Cc=ct.CDLL('./data/sh.so')
sun=s.sun.astype(float);hd=np.hypot(sun[0],sun[1]);dx,dy,tn=sun[0]/hd,sun[1]/hd,sun[2]/hd
def sweep(A,far): A=np.ascontiguousarray(A.astype(np.float32));o=np.zeros_like(A);Cc.sweep(fp(A),W,Hh,f(dx),f(dy),f(tn),f(far),fp(o));return o
SH=sweep(np.maximum(Z,solid),180.)
T_=np.where(clear,top,-99.).astype(np.float32);U_=np.where(clear,und,-99.).astype(np.float32);FH=np.zeros_like(T_);FO=np.zeros_like(T_);Cc.lift(fp(T_),fp(U_),W,Hh,f(dx),f(dy),f(tn),f(60.),fp(FH),fp(FO))
tz=np.full((Hh,W),-99.,np.float32);YY,XX=np.mgrid[0:Hh,0:W]
for t in P['palm']:
    r=2.9*t[5];a,b=t[0]-X0,t[1]-Y0;i0,i1,j0,j1=int(a-r),int(a+r)+2,int(b-r),int(b+r)+2
    if i0<0 or j0<0: continue
    d=np.hypot(XX[j0:j1,i0:i1]-a,YY[j0:j1,i0:i1]-b)/r;q=t[2]+t[4]+.9-1.6*d;sub=tz[j0:j1,i0:i1];sub[d<1]=np.maximum(sub,q)[d<1]
TS=sweep(tz,45.)
wr('light.bin',code(cm(np.maximum(SH,-40)))+code(cm(np.maximum(TS,-40)))+code(cm(np.maximum(FH,-40)))+code(cm(np.clip(FO,-40,300))))
# all the light but the sun's, every 2 m: a wall of the canyon glows from the sand in front of it
h2,w2=Hh//2,W//2;zz=Z[:h2*2:2,:w2*2:2];gy,gx=np.gradient(cv2.GaussianBlur(Z,(0,0),1.));nn=np.dstack([-gx,-gy,np.ones_like(gx)])[:h2*2:2,:w2*2:2];nn=(nn/np.linalg.norm(nn,axis=2,keepdims=True)).astype(np.float32)
yy,xx=np.mgrid[0:h2,0:w2];pp=np.dstack([xx*2.+X0,yy*2.+Y0,zz+.15]).astype(np.float32).reshape(-1,3).copy();o=np.zeros_like(pp);L.irr(fp(pp),fp(nn.reshape(-1,3).copy()),len(pp),28,fp(o));I=cv2.bilateralFilter(o.reshape(h2,w2,3),5,.25,1.6)
enc=lambda c:(np.clip(np.sqrt(np.clip(c,0,2.56))/1.6,0,1)*255+.5).astype(np.uint8);print('irradiance',np.percentile(o,[5,50,95],0).round(2).tolist())
cv2.imwrite(AS+'fill.webp',enc(I)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,93])
# ---------- the ruins: one vertex each, in 300 m squares ----------
t=dict(np.load('data/tris.npz'))
def split(t,k,mx):     # big flat faces cut small enough for their corners to carry the shadows
    a={q:t[q][t['M']==k] for q in t};rest={q:t[q][t['M']!=k] for q in t};A=a['P'].reshape(-1,3,3);B=a['N'].reshape(-1,3,3);c=a['C'];mm=a['M'];done=[]
    while len(A):
        E_=np.linalg.norm(A-np.roll(A,-1,1),axis=2);j=E_.argmax(1);ok=E_.max(1)<mx;done.append((A[ok],B[ok],c[ok],mm[ok]));A,B,c,mm,j=A[~ok],B[~ok],c[~ok],mm[~ok],j[~ok];i=np.arange(len(A));sh=lambda Q:np.stack([Q[i,j],Q[i,(j+1)%3],Q[i,(j+2)%3]],1);A,B=sh(A),sh(B);mA_=(A[:,0]+A[:,1])/2;mB=(B[:,0]+B[:,1])/2;A=np.r_[np.stack([A[:,0],mA_,A[:,2]],1),np.stack([mA_,A[:,1],A[:,2]],1)];B=np.r_[np.stack([B[:,0],mB,B[:,2]],1),np.stack([mB,B[:,1],B[:,2]],1)];c=np.r_[c,c];mm=np.r_[mm,mm]
    P_,N_,C_,M_=[np.concatenate(q) for q in zip(*done)];print('split',len(P_));return dict(P=np.r_[rest['P'],P_.reshape(-1,*rest['P'].shape[1:])],N=np.r_[rest['N'],N_.reshape(-1,*rest['N'].shape[1:])],C=np.r_[rest['C'],C_],M=np.r_[rest['M'],M_])
_q=t['P'].reshape(-1,3,3);_h=np.linalg.norm((_q-np.roll(_q,-1,1))[...,:2],axis=2).max(1);t['M']=np.where((t['M']==4)&(_h>9),9,t['M']);t=split(split(t,5,1.5),9,2.5);V=t['P'].reshape(-1,3);Nn=t['N'].reshape(-1,3);Cl=np.repeat(t['C'],3,0);Mt=np.repeat(t['M'],3);cen=t['P'].reshape(-1,3,3).mean(1);key=np.floor((cen[:,0]-X0)/300).astype(int)*20+np.floor((cen[:,1]-Y0)/300).astype(int)
e1=V[1::3]-V[0::3];e2=V[2::3]-V[0::3];inv3=np.repeat((np.cross(e1,e2)[:,None]*Nn.reshape(-1,3,3)).sum(2).mean(1)<0,3)   # the carved shapes come with their normals turned in
Nn=np.where(inv3[:,None],-Nn,Nn);print('carved',inv3.mean().round(2))
inv3=inv3|(Mt==5)|(Mt==9);Mt=np.where(Mt==9,4,Mt)
buf=[];off=0;chunks=[]
def add(a):
    global off
    b=np.ascontiguousarray(a).tobytes();b+=b'\0'*(-len(b)%4);buf.append(b);o=off;off+=len(b);return o
for q in np.unique(key):
    m3=np.repeat(key==q,3);v=V[m3];o=np.floor(v.min(0));sc=float(max(np.ptp(v,0).max()/65000,.003));Q=np.c_[np.round((v-o)/sc).astype(np.int64),np.round(Nn[m3]*127).astype(np.int64),np.round(np.clip(Cl[m3],0,1)*255).astype(np.int64),Mt[m3],inv3[m3]];u,first,inv=np.unique(Q,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    pv=v[first].astype(np.float32).copy();nv=Nn[m3][first].astype(np.float32).copy();ir=np.zeros_like(pv);L.irr(fp(pv),fp(nv),len(pv),40,fp(ir));sv=np.zeros(len(pv),np.float32);L.sunv(fp(pv),fp(nv),len(pv),fp(sv));sv=np.where(inv3[m3][first],np.round(sv*200),255).astype(np.uint8)
    # number the corners as the triangles meet them
    order=np.full(len(u),-1);uq,fi=np.unique(inv,return_index=True);order[uq[np.argsort(fi)]]=np.arange(len(u));back=np.argsort(order);idx=order[inv];u=u[back];ir=ir[back];sv=sv[back]
    chunks.append(dict(n=len(u),m=len(idx)//3,o=o.tolist(),s=sc,p=add(u[:,:3].astype(np.uint16).T),b=add(u[:,3:6].astype(np.int8).T),c=add(np.c_[u[:,6:9],u[:,9]].astype(np.uint8).T),l=add(np.c_[enc(ir),sv].T),i=add(np.diff(idx,prepend=0).astype(np.int32))))
# ---------- the desert out to the horizon ----------
fx,fy,fr,fw,fh=m['far'];ZF=np.fromfile('data/ZF.f32',np.float32).reshape(fh,fw);KF=np.fromfile('data/kindF.u8',np.uint8).reshape(fh,fw)
def ax(lo,hi,a,b):
    g=[0.];st=22.
    while g[-1]<max(a-lo,hi-b)+1: g.append(g[-1]+st);st*=1.085
    g=np.array(g);return np.unique(np.round(np.r_[a-g[g<a-lo-20],np.linspace(a,b,80),b+g[g<hi-b-20]],1))
ex,ey=ax(fx,fx+fw*fr,X0,X0+W-1),ax(fy,fy+fh*fr,Y0,Y0+Hh-1);GX,GY=np.meshgrid(ex,ey);blur=cv2.GaussianBlur(ZF,(0,0),2.2);d=np.maximum(np.maximum(X0-GX,GX-X0-W+1),np.maximum(Y0-GY,GY-Y0-Hh+1));ij=[(GY-fy)/fr,(GX-fx)/fr]
zf=np.where(d>420,map_coordinates(blur,ij,order=1),map_coordinates(ZF,ij,order=1));near=(d<=0);zf=np.where(near,samp(Z,GX.ravel(),GY.ravel()).reshape(GX.shape),zf);inn=d<-8;kf=map_coordinates(KF,ij,order=0);zf=np.where(inn,zf-40,zf)
far=dict(nx=len(ex),ny=len(ey),x=ex.tolist(),y=ey.tolist(),z=add(np.clip(np.round(zf*20)+2000,0,65535).astype(np.uint16)),k=add(kf.astype(np.uint8)),h=add(inn.astype(np.uint8)));print('far',len(ex),len(ey))
wr('mesh.bin',b''.join(buf))
# ---------- things drawn many times ----------
buf=[];off=0;head={}
for kd in('palm','tuft','bush','rock','block'):
    a=np.array(P[kd],float);a=a[(a[:,0]>X0)&(a[:,1]>Y0)&(a[:,0]<X0+W-1)&(a[:,1]<Y0+Hh-1)];a=a[np.lexsort((a[:,0]//40,a[:,1]//40))]
    head[kd]=[add(np.c_[np.round((a[:,0]-X0)*30),np.round((a[:,1]-Y0)*30),np.round((a[:,2]+40)*100),np.round((a[:,3]%6.28319)*10000),np.round(a[:,4]*1000),np.round(a[:,5]*1000)].clip(0,65535).astype(np.uint16).T),len(a),add(np.c_[a[:,6],np.floor(a[:,7]*255)].astype(np.uint8).T)]
wr('props.bin',b''.join(buf))
# ---------- mown edges as distances: a picture a hole at half a metre, one of everything at two ----------
E=lambda a:np.clip((.5+a/16)*255+.5,0,255).astype(np.uint8);boxes=[]
for h in H:
    q=np.array(h['line']+(h['bold'] or [])+h['tees']+[v for p in h['fpoly'] for v in p]);a=np.floor(q.min(0)-26);b=np.ceil(q.max(0)+26);a=np.maximum(a,[X0,Y0]);i0,j0=int((a[0]-X0)/R),int((a[1]-Y0)/R);i1,j1=min(w5,int((b[0]-X0)/R)),min(h5,int((b[1]-Y0)/R));M=np.array(MK[j0:j1,i0:i1],np.float32)/100
    cv2.imwrite(AS+f"mown-{h['n']}.png",np.dstack([E(np.maximum(M[...,0],M[...,3])),E(M[...,1]),E(M[...,2])])[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9]);boxes.append([float(a[0]),float(a[1]),(i1-i0)*R,(j1-j0)*R])
M=np.array(MK[::4,::4],np.float32)/100;cv2.imwrite(AS+'mown.png',np.dstack([E(np.maximum(M[...,0],M[...,3])),E(M[...,1]),E(M[...,2])])[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9])
# ---------- pictures ----------
if 'tex' in sys.argv:
    T=np.load('data/tex.npz');gm=lambda c:(np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8);lum=np.array([.35,.5,.15],np.float32)
    for a,b in(('0','cliff-a'),('1','cliff-b')): cv2.imwrite(AS+b+'.webp',gm(T[a])[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,82])
    cv2.imwrite(AS+'grain.webp',gm(np.dstack([T['4']@lum,T['3']@lum,T['2']@lum])),[cv2.IMWRITE_WEBP_QUALITY,84])     # r rock, g sand, b blocks
    cv2.imwrite(AS+'turf.webp',gm(T['5'])[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,80]);cv2.imwrite(AS+'relief.webp',(np.clip(T['6'],0,1)*255).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,84])
    cv2.imwrite(AS+'sky.webp',gm(cv2.resize(T['sky'],(3072,768),interpolation=cv2.INTER_AREA)/2.6)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
bx=[[r2(b[0]),r2(b[1]),r2(b[3]),r2(b[4]),round(float(b[2]),4),r2(b[5])] for b in SO['box']]
wr('index.bin',json.dumps(dict(map=[X0,Y0,W,Hh],sun=[round(float(v),5) for v in sun],srot=float(s.rot),chunks=chunks,far=far,props=head,boxes=bx,cols=[[r2(v) for v in c] for c in SO['cyl']],mown=boxes,lines=LINES,tees=[[[r2(v) for v in t] for t in h['tees']]+[[r2(v) for v in TIPS[h['n']]]] for h in H]),separators=(',',':')).encode())
sig=hashlib.sha1(b''.join(open(AS+n,'rb').read() for n in sorted(os.listdir(AS)) if n.endswith('.bin') or n.endswith('.png') or n=='fill.webp')).hexdigest()[:12];json.dump(sig,open('data/sig.json','w'));module(sig)
