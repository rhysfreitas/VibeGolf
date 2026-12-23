# python3 bake.py : Rimeholm Glacier for the game, after spec.py, land.py and things.py. Writes src/course/glacier.js and
# assets/glacier/. "module" writes the module only; "tex" the scanned pictures too (needs data/tex.npz from tex.py).
import numpy as np,cv2,json,gzip,os,sys,ctypes as ct,hashlib
from skimage.measure import find_contours
from scipy.ndimage import map_coordinates
from spec import H as SPEC,TIPS
from words import TG,GO,TXT
YD=.9144;ROOT='../../../';AS=ROOT+'assets/glacier/';os.makedirs(AS,exist_ok=True)
m=json.load(open('data/meta.json'));X0,Y0,R,w5,h5=m['near'];W,Hh=w5//2,h5//2;N=W*Hh
rd=lambda n,t,*s:np.fromfile('data/'+n,t).reshape(h5,w5,*s)
Z=rd('Z.f32',np.float32)[:Hh*2:2,:W*2:2].copy();kind=rd('kind.u8',np.uint8)[:Hh*2:2,:W*2:2].copy();TOP=rd('top.f32',np.float32)[:Hh*2:2,:W*2:2].copy();GC=rd('gc.u8',np.uint8)[:Hh*2:2,:W*2:2]>0;MK=np.memmap('data/mask.i16',np.int16,'r',shape=(h5,w5,4))
F,FG,FB,FT=[np.array(MK[:Hh*2:2,:W*2:2,k],np.float32)/100 for k in range(4)]
SO=json.load(open('data/solids.json'));P=json.load(open('data/props.json'));H=json.load(open('data/holes.json'))
samp=lambda A,x,y:map_coordinates(A,[np.atleast_1d(np.asarray(y,float)-Y0),np.atleast_1d(np.asarray(x,float)-X0)],order=1,mode='nearest')
# ---------- what each metre plays as: 0 rock, 1 snow, 2 fairway, 3 fringe, 4 bay ice, 5 tee, 6 black grit, 7 first cut, 8 water, 9 down a crevasse
Z=np.where(Z<-.3,-1.,Z).astype(np.float32);gy,gx=np.gradient(Z);sl=np.hypot(gx,gy);k=np.ones((Hh,W),np.uint8);k[np.isin(kind,[1,6])]=0;k[np.isin(kind,[3,7])]=4
YY,XX=np.mgrid[0:Hh,0:W];XX=XX+X0;YY=YY+Y0
moat=np.hypot(XX-985,YY-1590)<75
lost=(TOP-Z>8.5)&~GC&~moat&np.isin(kind,[0,2])&(Z>2)&(np.maximum(np.maximum(F,FG),FT)<-4)&(YY>250);bed=cv2.erode((TOP-Z>8.5).astype(np.uint8),np.ones((3,3),np.uint8));k[lost]=9
k[(F>-1.6)&(sl<.75)]=7;k[(F>0)&(sl<.95)]=2;k[(FG>-2.6)]=3;k[FT>0]=5;k[FB>0]=6;k[(Z<-.3)|(kind==4)]=8
def code(q):       # cavern.js heights()
    q=q.astype(np.int64);p=np.zeros_like(q);p[:,1:]=q[:,:-1];p[1:,0]=q[:-1,0];p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1];d=((q-p+32768)%65536)-32768
    z=np.where(d<0,-2*d-1,2*d).astype(np.uint32)&0xffff;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
cm=lambda a:np.clip(np.round((a+40)*100),0,65535)
wr=lambda n,b:(open(AS+n,'wb').write(gzip.compress(b,9)),print(n,os.path.getsize(AS+n)//1000,'kB',flush=True))
r2=lambda v:round(float(v),2);SETS=['mammoth','raven','lynx','hare'];OUT=[];LINES=[]
def contour(c,x,y,r):
    i0,j0=int((x-r-X0)/R),int((y-r-Y0)/R);n=int(2*r/R);i0,j0=max(i0,0),max(j0,0);A=np.array(MK[j0:j0+n,i0:i0+n,c],np.float32)
    for q in find_contours(A,0.):
        q=np.c_[q[:,1]*R+X0+i0*R,q[:,0]*R+Y0+j0*R]
        if len(q)<8: continue
        d=[q[0]]
        for v in q[1:]:
            if np.hypot(*(v-d[-1]))>.8: d.append(v)
        yield np.array(d)
sys.path.insert(0,'../../greens');import greens as GRN;GJ=json.load(open('data/greens.json'))['flags'];SJ=json.load(open('data/sand.json'))
for h in H:
    n=h['n'];t0=np.array(h['tees'][0],float);g=np.array(h['pin'],float);gl=max(contour(1,*g,42),key=len);gc=gl.mean(0)
    yy,xx=np.mgrid[gc[1]-26:gc[1]+26:.5,gc[0]-26:gc[0]+26:.5];xx=xx.ravel();yy=yy.ravel();ins=samp(FG,xx,yy)>3.0;xx=xx[ins];yy=yy[ins];z=samp(Z,xx,yy);sq=np.zeros(len(xx))
    for q in np.arange(8)/8*2*np.pi:
        for e in(1.,2.): sq=np.maximum(sq,abs(samp(Z,xx+e*np.cos(q),yy+e*np.sin(q))-z)/e)
    ok=np.argsort(sq);ok=ok[sq[ok]<.026] if (sq<.026).sum()>30 else ok[:30];C=np.c_[xx,yy][ok];pins=GRN.pins(C,GJ.get(str(n)),first=g)
    pin=pins[0];u=pin-t0;L=np.hypot(*u);u/=L;base=float(samp(Z,*t0)[0]);rx,ry=u[1],-u[0];toH=lambda x,y:[r2((x-t0[0])*rx+(y-t0[1])*ry),r2(-((x-t0[0])*u[0]+(y-t0[1])*u[1]))];ol=lambda q:[toH(*v) for v in q]
    bks=[]
    for b in SJ[str(n)]:
        c=np.mean(b,0);best=min(contour(2,*c,55),key=lambda q:np.hypot(*(q.mean(0)-c)));o=ol(best);X=[v[0] for v in o];ZZ=[v[1] for v in o];bks.append(dict(x=r2(np.mean(X)),z=r2(np.mean(ZZ)),rx=r2(np.ptp(X)/2),rz=r2(np.ptp(ZZ)/2),outline=o,keepGround=True,lie='sand'))
    tg=[]
    for T in TG[n]:
        x,y=T[1];s=int(k[int(round(y-Y0)),int(round(x-X0))]);assert s==2,(n,T,s);a,b=toH(x,y);tg.append(dict(name=T[0],x=a,z=b,**({'bold':True} if len(T)>2 else {})))
    tg.append(dict(name='Green',pin=True,**({'bold':True} if n in GO else {})));sh,i0,i1,bl=TXT[n];go=np.mean(ol(gl),0)
    line=[toH(*p) for p in h['line'][:-1]]+[toH(*pin)];tip=TIPS[n][:2]
    OUT.append(dict(n=n,name=h['name'],par=h['par'],shape=sh,idea=[i0,i1],blurb=bl,heading=int(round(np.degrees(np.arctan2(u[0],u[1]))))%360,frame=dict(at=[r2(t0[0]),r2(t0[1])],base=round(base,2),dir=[round(float(u[0]),6),round(float(u[1]),6)]),
        tees={s:toH(*t) for s,t in zip(SETS,h['tees'])},teePads={s:dict(w=5.6,l=7.8,h=0) for s in SETS},yards=dict(zip(SETS,h['yds'])),tips=dict(tee=toH(*tip),yards=h['tips']),line=line,pin=toH(*pin),targets=tg,drops=[],
        green=dict(x=r2(go[0]),z=r2(go[1]),outline=ol(gl),keepGround=True,apron=3,pins=[toH(*p) for p in pins]),bunkers=bks,voidY=round(-60-base,1)))
    LINES.append([[r2(v) for v in p] for p in h['line']+(h['bold'] or [])+(h.get('safe') or [])]);print(n,h['name'],h['yds'],'tips',h['tips'],'pins',['%.1f'%(100*sq[ok][np.argmin(np.hypot(*(C-p).T))]) for p in pins],'base',round(base,1),flush=True)
print('total',sum(o['yards']['mammoth'] for o in OUT),'tips',sum(o['tips']['yards'] for o in OUT))
def module(sig):
    C=dict(id='glacier',name='Rimeholm Glacier',theme='glacier',altFt=200,fixedLight=True,wallSoak=.3,
        blurb='A glacier squeezes down between two mountains, breaks over a cliff and ends in a wall of ice above a bay. Start on top of it, play down inside it, and finish at the ship it caught. A ball down a crevasse is a stroke and a drop; bay ice lets it skate.',
        signature=dict(time='golden',wind='light',windFrom=0,weather='clear',temp='cool'),
        teeSets=[dict(id='mammoth',name='Mammoth',color='#2f5fa8',minDrive=260),dict(id='raven',name='Raven',color='#f2efe6',minDrive=230),dict(id='lynx',name='Lynx',color='#c94a3a',minDrive=200),dict(id='hare',name='Hare',color='#e0b84a',minDrive=0)],
        tipsSet=dict(id='bear',name='Bear',color='#1d2530',minDrive=290),files=sig)
    J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
    open(ROOT+'src/course/glacier.js','w').write('''// Rimeholm Glacier (Rimeholm, land first): nine holes from the top of a glacier down to the ship it caught (course.html?c=glacier).
// GENERATED by tools/rimeholm/glacier/bake.py from land.py (the ice), things.py (the ship, the mammoth, the camp), spec.py and
// words.py (the golf): don't edit by hand. One land is shared by all nine holes: assets/glacier/, read through glacier-land.js
// (what the ball plays on) and drawn by glacier-world.js. A hole carries frame (where it stands in the land) and idea (what its
// sand is for). The tips tee is in the data and switched off: COURSE.tipsSet is not in teeSets, and each hole's tips is not in
// its tees or yards.
import { loadGlacier, dressHole } from './glacier-land.js';

export const COURSE = %s;
const land = await loadGlacier(name => new URL('../../assets/glacier/' + name, import.meta.url));
Object.defineProperty(COURSE, 'ice3d', { enumerable: false, value: land });
export const HOLES = [
%s
].map(h => dressHole(land, h));
'''%(J(C),',\n'.join('  '+J(o) for o in OUT)))
if 'module' in sys.argv: module(json.load(open('data/sig.json')));sys.exit()
wr('land.bin',code(cm(Z))+k.tobytes()+kind.tobytes())
# ---------- light ----------
from scene import S
s=S();L=s.L;fp=lambda a:a.ctypes.data_as(ct.c_void_p);f=ct.c_float
top=np.zeros((Hh,W),np.float32);L.grid_top(f(X0),f(Y0),f(1.),W,Hh,fp(top));und=np.zeros((Hh,W),np.float32);L.grid_under(f(X0),f(Y0),f(1.),W,Hh,fp(np.ascontiguousarray(Z)),fp(und))
clear=(top>-50)&(und<399)&(und-Z>2.5)&(top>und);solid=np.where((top>-50)&~clear,top,-99.)
open('data/sh.c','w').write('''#include <math.h>
void sweep(const float*H,int w,int h,float dx,float dy,float tn,float far,float*o){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float m=-60;for(float t=.6;t<far;t+=t<60?.7:t<300?1.3:2.6){float x=i+dx*t,y=j+dy*t;int a=(int)floorf(x),b=(int)floorf(y);if(a<0||b<0||a>=w-1||b>=h-1)break;float u=x-a,v=y-b;const float*p=H+(long)b*w+a;float z=(p[0]*(1-u)+p[1]*u)*(1-v)+(p[w]*(1-u)+p[w+1]*u)*v-tn*t;if(z>m)m=z;}o[(long)j*w+i]=m;}}
void lift(const float*T,const float*L,int w,int h,float dx,float dy,float tn,float far,float*o,float*l){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float m=-60,q=400;for(float t=0;t<far;t+=.7){int a=(int)(i+dx*t+.5f),b=(int)(j+dy*t+.5f);if(a<0||b<0||a>=w||b>=h)break;if(T[(long)b*w+a]>-50){float z=T[(long)b*w+a]-tn*t,e=L[(long)b*w+a]-tn*t;if(z>m)m=z;if(e<q)q=e;}}o[(long)j*w+i]=m;l[(long)j*w+i]=q;}}
''');os.system('gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC data/sh.c -o data/sh.so -lm');Cc=ct.CDLL('./data/sh.so')
sun=s.sun.astype(float);hd=np.hypot(sun[0],sun[1]);dx,dy,tn=sun[0]/hd,sun[1]/hd,sun[2]/hd
def sweep(A,far): A=np.ascontiguousarray(A.astype(np.float32));o=np.zeros_like(A);Cc.sweep(fp(A),W,Hh,f(dx),f(dy),f(tn),f(far),fp(o));return o
SH=sweep(np.maximum(Z,solid),1500.)
T_=np.where(clear,top,-99.).astype(np.float32);U_=np.where(clear,und,-99.).astype(np.float32);FH=np.zeros_like(T_);FO=np.zeros_like(T_);Cc.lift(fp(T_),fp(U_),W,Hh,f(dx),f(dy),f(tn),f(380.),fp(FH),fp(FO))
wr('light.bin',code(cm(np.maximum(SH,-40)))+code(cm(np.maximum(FH,-40)))+code(cm(np.clip(FO,-40,300))))
# all the light but the sun's, every 2 m (the sky, the ice's own glow, light off lit walls), and how high the ice's top stands (for the blue)
h2,w2=Hh//2,W//2;zz=Z[:h2*2:2,:w2*2:2];gy,gx=np.gradient(cv2.GaussianBlur(Z,(0,0),1.));nn=np.dstack([-gx,-gy,np.ones_like(gx)])[:h2*2:2,:w2*2:2];nn=(nn/np.linalg.norm(nn,axis=2,keepdims=True)).astype(np.float32)
yy,xx=np.mgrid[0:h2,0:w2];pp=np.dstack([xx*2.+X0,yy*2.+Y0,np.maximum(zz,0)+.15]).astype(np.float32).reshape(-1,3).copy();o=np.zeros_like(pp);L.irr(fp(pp),fp(nn.reshape(-1,3).copy()),len(pp),30,fp(o));I=cv2.bilateralFilter(o.reshape(h2,w2,3),7,.2,2.2)
enc=lambda c:(np.clip(np.sqrt(np.clip(c,0,1.44))/1.2,0,1)*255+.5).astype(np.uint8);print('irradiance',np.percentile(o,[5,50,95],0).round(2).tolist())
cv2.imwrite(AS+'fill.webp',enc(I)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,92]);cv2.imwrite(AS+'top.webp',(np.clip(TOP[:h2*2:2,:w2*2:2]/.75,0,255)+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,95])
# ---------- the ship, the mammoth, the camp, the bergs: one vertex each, in 400 m squares; the clear ice apart ----------
t=dict(np.load('data/tris.npz'));V=t['P'].reshape(-1,3);Nn=t['N'].reshape(-1,3);Cl=np.repeat(t['C'],3,0);Mt=np.repeat(t['M'],3);cen=t['P'].reshape(-1,3,3).mean(1);key=np.floor((cen[:,0]+3000)/400).astype(int)*40+np.floor((cen[:,1]+4000)/400).astype(int);key=np.where(t['M']==7,-1,np.where(cen[:,1]<Y0,-2,key))
# a plank has two sides: light it on the one that faces out (the brighter), but for the carved mammoth, whose sides are known
fl=Nn.reshape(-1,3,3).mean(1);fl/=np.linalg.norm(fl,axis=1,keepdims=True)+1e-9;pc=cen.astype(np.float32).copy();a1=np.zeros_like(pc);a2=np.zeros_like(pc);L.irr(fp(pc),fp(fl.astype(np.float32).copy()),len(pc),24,fp(a1));L.irr(fp(pc),fp((-fl).astype(np.float32).copy()),len(pc),24,fp(a2))
turn=(a2.sum(1)>a1.sum(1)*1.02)&(t['M']!=10)&(t['M']!=7);Nn=np.where(np.repeat(turn,3)[:,None],-Nn,Nn);print('turned',turn.sum(),'of',len(turn))
buf=[];off=0;chunks=[]
def add(a):
    global off
    b=np.ascontiguousarray(a).tobytes();b+=b'\0'*(-len(b)%4);buf.append(b);o=off;off+=len(b);return o
for q in np.unique(key):
    m3=np.repeat(key==q,3);v=V[m3];o=np.floor(v.min(0));sc=float(max(np.ptp(v,0).max()/65000,.003));Q=np.c_[np.round((v-o)/sc).astype(np.int64),np.round(Nn[m3]*127).astype(np.int64),np.round(np.clip(Cl[m3],0,1)*255).astype(np.int64),Mt[m3]];u,first,inv=np.unique(Q,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    pv=v[first].astype(np.float32).copy();nv=Nn[m3][first].astype(np.float32).copy();ir=np.zeros_like(pv);L.irr(fp(pv),fp(nv),len(pv),48,fp(ir));sv=np.zeros(len(pv),np.float32);L.sunv(fp(pv),fp(nv),len(pv),fp(sv));sv=np.round(sv*255).astype(np.uint8)
    order=np.full(len(u),-1);uq,fi=np.unique(inv,return_index=True);order[uq[np.argsort(fi)]]=np.arange(len(u));back=np.argsort(order);idx=order[inv];u=u[back];ir=ir[back];sv=sv[back]
    chunks.append(dict(n=len(u),m=len(idx)//3,k=int(q),o=o.tolist(),s=sc,p=add(u[:,:3].astype(np.uint16).T),b=add(u[:,3:6].astype(np.int8).T),c=add(np.c_[u[:,6:9],u[:,9]].astype(np.uint8).T),l=add(np.c_[enc(ir),sv].T),i=add(np.diff(idx,prepend=0).astype(np.int32))))
print('things',[(c['k'],c['m']) for c in chunks])
# ---------- the mountains out to the horizon: a coarse mesh, its slopes and shade in a picture ----------
fx,fy,fr,fw,fh=m['far'];ZF=np.fromfile('data/ZF.f32',np.float32).reshape(fh,fw);KF=np.fromfile('data/kindF.u8',np.uint8).reshape(fh,fw)
def ax(lo,hi,a,b,st0=16.):
    g=[0.];st=st0
    while g[-1]<max(a-lo,hi-b)+1: g.append(g[-1]+st);st=min(st*1.045,95)
    g=np.array(g);return np.unique(np.round(np.r_[a-g[g<a-lo-20],np.linspace(a,b,int((b-a)/22)),b+g[g<hi-b-20]],1))
ex,ey=ax(fx,fx+fw*fr,X0,X0+W-1),ax(fy,fy+fh*fr,Y0,Y0+Hh-1);GX,GY=np.meshgrid(ex,ey);d=np.maximum(np.maximum(X0-GX,GX-X0-W+1),np.maximum(Y0-GY,GY-Y0-Hh+1));ij=[(GY-fy)/fr,(GX-fx)/fr]
b1,b2=cv2.GaussianBlur(ZF,(0,0),1.2),cv2.GaussianBlur(ZF,(0,0),2.6);zf=np.where(d>1500,map_coordinates(b2,ij,order=1),np.where(d>350,map_coordinates(b1,ij,order=1),map_coordinates(ZF,ij,order=1)));near=(d<=0);zf=np.where(near,samp(Z,GX.ravel(),GY.ravel()).reshape(GX.shape),zf);inn=d<-8;zf=np.where(inn,zf-60,zf);sea=map_coordinates(KF,ij,order=0)==5
far=dict(nx=len(ex),ny=len(ey),x=ex.tolist(),y=ey.tolist(),z=add(np.clip(np.round(zf*20)+4000,0,65535).astype(np.uint16)),h=add((inn|(sea&(zf<-6))).astype(np.uint8)),map=[fx,fy,fw*fr,fh*fr]);print('far',len(ex),len(ey))
g1,g0=np.gradient(ZF,fr);l=np.sqrt(1+g0*g0+g1*g1);SF=np.zeros_like(ZF);A=np.ascontiguousarray(ZF/fr);Cc.sweep(fp(A),fw,fh,f(dx),f(dy),f(tn),f(400.),fp(SF));lit=np.clip((ZF-SF*fr+6)/14,0,1)
cv2.imwrite(AS+'far.webp',(np.dstack([-g0/l*.5+.5,-g1/l*.5+.5,lit])[...,::-1]*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
wr('mesh.bin',b''.join(buf))
# ---------- things drawn many times ----------
buf=[];off=0;head={}
for kd in('flag','rock'):
    a=np.array(P[kd],float);a=a[np.lexsort((a[:,0]//40,a[:,1]//40))]
    head[kd]=[add(np.c_[np.round((a[:,0]-X0)*30),np.round((a[:,1]-Y0)*30),np.round((a[:,2]+40)*100),np.round((a[:,3]%6.28319)*10000),np.round(a[:,4]*1000),np.round(a[:,5]*1000)].clip(0,65535).astype(np.uint16).T),len(a),add(np.c_[a[:,6],np.floor(a[:,7]*255)].astype(np.uint8).T)]
wr('props.bin',b''.join(buf))
# ---------- mown edges as distances: a picture a hole at half a metre, one of everything at two ----------
E=lambda a:np.clip((.5+a/16)*255+.5,0,255).astype(np.uint8);boxes=[]
for h in H:
    q=np.array(h['line']+(h['bold'] or [])+h['tees']+[v for p in h['fair']+[h['green']] for v in p]);a=np.maximum(np.floor(q.min(0)-26),[X0,Y0]);b=np.ceil(q.max(0)+26);i0,j0=int((a[0]-X0)/R),int((a[1]-Y0)/R);i1,j1=min(w5,int((b[0]-X0)/R)),min(h5,int((b[1]-Y0)/R));M=np.array(MK[j0:j1,i0:i1],np.float32)/100
    cv2.imwrite(AS+f"mown-{h['n']}.png",np.dstack([E(np.maximum(M[...,0],M[...,3])),E(M[...,1]),E(M[...,2])])[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9]);boxes.append([float(a[0]),float(a[1]),(i1-i0)*R,(j1-j0)*R])
M=np.array(MK[:Hh*2:4,:W*2:4],np.float32)/100;cv2.imwrite(AS+'mown.png',np.dstack([E(np.maximum(M[...,0],M[...,3])),E(M[...,1]),E(M[...,2])])[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9])
if 'tex' in sys.argv:
    T=np.load('data/tex.npz');lum=np.array([.35,.5,.15],np.float32);gm=lambda c:(np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8);cv2.imwrite(AS+'grain.webp',gm(np.dstack([T['5'][...,1],T['1']@lum,T['0']@lum])),[cv2.IMWRITE_WEBP_QUALITY,84])     # r rock, g gravel, b turf
wr('index.bin',json.dumps(dict(map=[X0,Y0,W,Hh],sun=[round(float(v),5) for v in sun],chunks=chunks,far=far,props=head,boxes=[[r2(b[0]),r2(b[1]),r2(b[3]),r2(b[4]),round(float(b[2]),4),r2(b[5])] for b in SO['box']],caps=[[r2(v) for v in c] for c in SO['cap']],mown=boxes,lines=LINES,tees=[[[r2(v) for v in t] for t in h['tees']]+[[r2(v) for v in TIPS[h['n']][:2]]] for h in H]),separators=(',',':')).encode())
sig=hashlib.sha1(b''.join(open(AS+n,'rb').read() for n in sorted(os.listdir(AS)))).hexdigest()[:12];json.dump(sig,open('data/sig.json','w'));module(sig)
