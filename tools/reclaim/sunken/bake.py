# python3 bake.py : the sunken city for the game, after spec.py, land.py and city.py.
# Writes src/course/sunken.js (tees, pins, targets, outlines) and assets/sunken/*.bin (what the ball plays on and what is
# drawn, from the same height maps). About a minute. "module" writes the module only.
import numpy as np,cv2,json,gzip,struct,os,sys,ctypes,hashlib,shutil
from skimage.measure import find_contours
from scipy.ndimage import map_coordinates,distance_transform_edt
from spec import H as SPEC,TG,GO,TXT,TIPS,arc
ROOT='../../../';AS=ROOT+'assets/sunken/';os.makedirs(AS,exist_ok=True)
X0,Y0,W,Hh=-420,-60,1640,1320;N=W*Hh
Z=np.load('data/land.npz');G=np.fromfile('data/G.f32',np.float32).reshape(Hh,W);DT=Z['DT'];DS=Z['DS'];S=Z['S'];RR=Z['RIV'];F1=Z['F'];FG=Z['FG'];WZ=Z['WZ'];TOPB=np.fromfile('data/TOPB.f32',np.float32).reshape(Hh,W)
H=json.load(open('data/holes2.json'));geo=json.load(open('data/geo.json'));so=json.load(open('data/solids.json'));P=json.load(open('data/props.json'))
gx,gy=np.meshgrid(np.arange(W)+X0,np.arange(Hh)+Y0)
TOP=np.where(np.isnan(DT),G,DT)
samp=lambda A,x,y:map_coordinates(A,[np.atleast_1d(np.asarray(y,float)-Y0),np.atleast_1d(np.asarray(x,float)-X0)],order=1,mode='nearest')
surf=np.fromfile('data/surf.u8',np.uint8).reshape(Hh,W)
mask=cv2.imread('data/mask.png');BA=(.5-mask[::2,::2,0]/255.)*16
# ---------- what each metre plays as ----------
# 0 street, 1 rough, 2 fairway, 3 fringe, 4 green, 5 tee, 6 sand, 7 first cut, 8 water, 9 the gorge
k=np.zeros((Hh,W),np.uint8);k[np.minimum(F1-5.4,FG-6.4)<0]=1;k[F1<2]=7;k[F1<0]=2;k[FG<2.6]=3;k[FG<0]=4;k[BA<0]=6
gorge=(RR<-1.2)&(G<S-6);kG=k.copy();kG[~np.isnan(DT)]=0;kG[gorge]=9;kG[~np.isnan(WZ)]=8
kT=np.where(np.isnan(DT),kG,k)
DTH=np.zeros((Hh,W),np.uint8)
for i,d in enumerate(geo['decks']): DTH[DS==i]=min(255,int(d['t']*10))
solidroof=TOPB>-50
def code(q):       # cavern.js heights(): differences from left + below - below-left, low bytes then high
    q=q.astype(np.int64);p=np.zeros_like(q);p[:,1:]=q[:,:-1];p[1:,0]=q[:-1,0];p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1];d=((q-p+32768)%65536)-32768
    z=np.where(d<0,-2*d-1,2*d).astype(np.uint32)&0xffff;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
cm=lambda a:np.clip(np.round((a+40)*100),0,65535)
wr=lambda n,b:(open(AS+n,'wb').write(gzip.compress(b,9)),print(n,os.path.getsize(AS+n)//1000,'kB'))
# ---------- the holes ----------
CELL=1.;r2=lambda v:round(float(v),2);OUT=[]
SETS=['roof','street','ivy','moss']
def contour(A,x0,y0,st,seed):
    best=None
    for c in find_contours(A,0.):
        q=np.c_[c[:,1]*st+x0,c[:,0]*st+y0]
        if len(q)<8: continue
        d=[q[0]]
        for v in q[1:]:
            if np.hypot(*(v-d[-1]))>.8: d.append(v)
        yield np.array(d)
mg=lambda A,cx,cy,r:(A[int((cy-r-Y0)*2):int((cy+r-Y0)*2),int((cx-r-X0)*2):int((cx+r-X0)*2)],int((cx-r-X0)*2)/2+X0,int((cy-r-Y0)*2)/2+Y0)
dec=lambda c:(.5-mask[...,c].astype(np.float32)/255.)*16   # 0 sand, 1 green, 2 fairway
DG,DB=dec(1),dec(0)
for h in H:
    n=h['n'];t0=np.array(h['tees'][0],float);g=np.array(h['green'][0][:2],float)
    a,x0,y0=mg(DG,*g,38);gl=max(contour(a,x0,y0,.5,0),key=len)
    # pins: the flattest spots well inside, spread out
    yy,xx=np.mgrid[g[1]-20:g[1]+20:.5,g[0]-20:g[0]+20:.5];xx=xx.ravel();yy=yy.ravel();ins=samp(FG,xx,yy)<-3.4;xx=xx[ins];yy=yy[ins];z=samp(TOP,xx,yy);sl=np.zeros(len(xx))
    for q in np.arange(8)/8*2*np.pi:
        for e in(1.,2.): sl=np.maximum(sl,abs(samp(TOP,xx+e*np.cos(q),yy+e*np.sin(q))-z)/e)
    ok=np.argsort(sl);ok=ok[sl[ok]<.027] if (sl<.027).sum()>12 else ok[:12];C=np.c_[xx,yy][ok];pins=[C[np.argmin(np.hypot(*(C-g).T))]]
    while len(pins)<4:
        d=np.min([np.hypot(*(C-p).T) for p in pins],0);j=np.argmax(d)
        if d[j]<3.5: break
        pins.append(C[j])
    pin=pins[0];u=pin-t0;L=np.hypot(*u);u/=L;base=float(samp(TOP,*t0)[0]);rx,ry=u[1],-u[0]
    toH=lambda x,y:[r2((x-t0[0])*rx+(y-t0[1])*ry),r2(-((x-t0[0])*u[0]+(y-t0[1])*u[1]))]
    ol=lambda q:[toH(*v) for v in q]
    bks=[];seen=[]
    for grp in h['bk']+([[(w[0],w[1],2.5,2.5,0)] for w in h.get('wells',[])]):
        for c in grp:
            a,x0,y0=mg(DB,c[0],c[1],22)
            for q in contour(a,x0,y0,.5,0):
                m=q.mean(0)
                if any(np.hypot(*(m-s))<1 for s in seen) or np.hypot(*(m-c[:2]))>14: continue
                seen.append(m);o=ol(q);X=[v[0] for v in o];ZZ=[v[1] for v in o];bks.append(dict(x=r2(np.mean(X)),z=r2(np.mean(ZZ)),rx=r2(np.ptp(X)/2),rz=r2(np.ptp(ZZ)/2),outline=o,keepGround=True,lie='sand'))
    line=[toH(*p) for p in h['line'][:-1]]+[toH(*pin)];tg=[]
    if n==8: line=[toH(*arc(q)) for q in np.linspace(-75,-262,14)]+[toH(*pin)]
    for T in TG[n]:
        if T[-1]==2: continue
        x,z=toH(T[1],T[2]);tg.append(dict(name=T[0],x=x,z=z,**({'bold':True} if len(T)>3 else {})))
    tg.append(dict(name='Green',pin=True,**({'bold':True} if n in GO else {})))
    sh,i0,i1,bl=TXT[n];go=np.mean(ol(gl),0)
    tp=TIPS[n];tl=[(tp[0],tp[1])]+([tuple(h['line'][-1])] if n==7 else [tuple(p) for p in h['line'][1:]])
    ty=h['yds'][0]+round(np.hypot(tp[0]-t0[0],tp[1]-t0[1])/.9144) if n==8 else round(sum(np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(tl,tl[1:]))/.9144)
    OUT.append(dict(n=n,name=h['name'],par=h['par'],shape=sh,idea=[i0,i1],blurb=bl,heading=int(round(np.degrees(np.arctan2(u[0],u[1]))))%360,frame=dict(at=[float(t0[0]),float(t0[1])],base=round(base,2),dir=[round(float(u[0]),6),round(float(u[1]),6)]),
        tees={s:toH(*t) for s,t in zip(SETS,h['tees'])},teePads={s:dict(w=7,l=6,h=0) for s in SETS},yards=dict(zip(SETS,h['yds'])),tips=dict(tee=toH(*tp[:2]),yards=int(ty),**({'pad':{'h':tp[2]}} if tp[2] else {})),line=line,pin=toH(*pin),targets=tg,drops=[],
        green=dict(x=r2(go[0]),z=r2(go[1]),outline=ol(gl),keepGround=True,apron=3,pins=[toH(*p) for p in pins]),bunkers=bks,voidY=round(-60-base,1)))
    print(n,h['name'],'pins',len(pins),'slope %.1f'%(100*sl[ok][:1][0]),'bunkers',len(bks),'base',round(base,1),'targets',[ (t['name'],int(kT[int(T[2]-Y0),int(T[1]-X0)])) for t,T in zip(tg,TG[n]) if T[-1]!=2])
def module(sig):
    C=dict(id='sunken',name='The Reclaim: Sunken City',theme='sunken',altFt=0,fixedLight=True,wallSoak=.45,
        blurb='The city was built on top of its own river. When the pumps stopped the river came back up, ate the ground from under the streets and took the middle of town down with it. Buildings are solid, rooftops play, and a fall into the gorge is a stroke and a drop.',
        voidText=['Into the gorge','Ends in the gorge'],signature=dict(time='morning',wind='light',windFrom='random',weather='clear',temp='mild'),
        teeSets=[dict(id='roof',name='Rooftop',color='#c8553a',minDrive=260),dict(id='street',name='Street',color='#e0b84a',minDrive=220),dict(id='ivy',name='Ivy',color='#4f8a4a',minDrive=185),dict(id='moss',name='Moss',color='#d9dcc6',minDrive=0)],tipsSet=dict(id='skyline',name='Skyline',color='#2f3338',minDrive=290),files=sig)
    J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
    open(ROOT+'src/course/sunken.js','w').write('''// The Reclaim: Sunken City. Nine holes laid into a city its own buried river has undermined (course.html?c=sunken).
// GENERATED by tools/reclaim/sunken/bake.py from land.py (the land), city.py (the buildings) and spec.py (the golf): don't edit
// by hand. The place was drawn first. One city is shared by all nine holes: assets/sunken/*.bin, read through sunken-land.js
// (the ground, the decks, the roofs, what each metre plays as) and drawn by sunken-world.js. A hole carries frame (where it
// stands in the city) and idea (what its sand is for).
import { loadSunken, dressHole } from './sunken-land.js';

export const COURSE = %s;
const city = await loadSunken(name => new URL('../../assets/sunken/' + name, import.meta.url));
Object.defineProperty(COURSE, 'city3d', { enumerable: false, value: city });
export const HOLES = [
%s
].map(h => dressHole(city, h));
'''%(J(C),',\n'.join('  '+J(o) for o in OUT)))
if 'module' in sys.argv: module(json.load(open('data/sig.json')));sys.exit()
wr('land.bin',code(cm(G))+code(cm(TOP))+code(np.where(solidroof,cm(np.maximum(TOPB,-39)),0))+kG.tobytes()+kT.tobytes()+DTH.tobytes())
# ---------- light: how high the shade reaches over each metre, and the open sky ----------
open('data/sh.c','w').write('''#include <math.h>
void sweep(const float*H,int w,int h,float dx,float dy,float tn,float far,float*o){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float m=-60;for(float t=.6;t<far;t+=.8){float x=i+dx*t,y=j+dy*t;int a=(int)floorf(x),b=(int)floorf(y);if(a<0||b<0||a>=w-1||b>=h-1)break;float u=x-a,v=y-b;const float*p=H+b*w+a;float z=(p[0]*(1-u)+p[1]*u)*(1-v)+(p[w]*(1-u)+p[w+1]*u)*v-tn*t;if(z>m)m=z;}o[j*w+i]=m;}}
void lift(const float*T,const float*L,int w,int h,float dx,float dy,float tn,float far,float*o,float*l){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float m=-60,q=400;for(float t=0;t<far;t+=.8){int a=(int)(i+dx*t+.5f),b=(int)(j+dy*t+.5f);if(a<0||b<0||a>=w||b>=h)break;if(T[b*w+a]>-50){float z=T[b*w+a]-tn*t,e=L[b*w+a]-tn*t;if(z>m)m=z;if(e<q)q=e;}}o[j*w+i]=m;l[j*w+i]=q;}}
''');os.system('gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC data/sh.c -o data/sh.so -lm');C=ctypes.CDLL('./data/sh.so')
sun=np.array([-.60,-.66,.60]);sun/=np.linalg.norm(sun);hd=np.hypot(sun[0],sun[1]);dx,dy,tn=sun[0]/hd,sun[1]/hd,sun[2]/hd
f=ctypes.c_float;ptr=lambda a:a.ctypes.data_as(ctypes.c_void_p)
def sweep(A,far=290.): A=np.ascontiguousarray(A.astype(np.float32));o=np.zeros_like(A);C.sweep(ptr(A),W,Hh,f(dx),f(dy),f(tn),f(far),ptr(o));return o
SH=sweep(np.maximum(G,TOPB))
# what stands clear of the ground: decks, the tower on its columns, the billboard
FT=np.full((Hh,W),-99.,np.float32);FL=np.full((Hh,W),-99.,np.float32);m=~np.isnan(DT);FT[m]=DT[m];FL[m]=(DT-DTH/10.)[m]
def slab(b):
    cx,cy,w,d,a,t,lo=b;c,s=np.cos(a),np.sin(a);q=(abs((gx-cx)*c+(gy-cy)*s)<=max(w,1.6)/2)&(abs(-(gx-cx)*s+(gy-cy)*c)<=d/2);FT[q]=t;FL[q]=lo
SL=[b for b in so['B'] if len(b)>6]
for b in SL: slab(b)
FH=np.zeros_like(FT);FO=np.zeros_like(FT);C.lift(ptr(FT),ptr(FL),W,Hh,f(dx),f(dy),f(tn),f(290.),ptr(FH),ptr(FO))
TR=np.array([t for t in P['tree'] if t[4]>3]);tz=np.full((Hh,W),-99.,np.float32);gt=samp(TOP,TR[:,0],TR[:,1])
for t,g_ in zip(TR,gt):
    if t[2]>g_+3: continue      # on a roof
    r=t[5]*.42;i0,i1,j0,j1=int(t[0]-r-X0),int(t[0]+r-X0)+2,int(t[1]-r-Y0),int(t[1]+r-Y0)+2;i0=max(0,i0);j0=max(0,j0)
    d=np.hypot(gx[j0:j1,i0:i1]-t[0],gy[j0:j1,i0:i1]-t[1])/r;q=t[2]+t[4]*(.52+.42*np.sqrt(np.clip(1-d*d,0,1)));sub=tz[j0:j1,i0:i1];sub[d<1]=np.maximum(sub,q)[d<1]
TS=sweep(tz,60.)
ao=np.fromfile('data/ao.u8',np.uint8)
wr('light.bin',code(cm(np.maximum(SH,-40)))+code(cm(np.maximum(FH,-40)))+code(cm(np.clip(FO,-40,300)))+code(cm(np.maximum(TS,-40)))+ao.tobytes()+np.clip(np.round((S[::8,::8]+10)*10),0,255).astype(np.uint8).tobytes())
# ---------- the buildings, in blocks ----------
rd=lambda n,t,w:np.fromfile('data/'+n,t).reshape(-1,w)
class B:
    def __init__(s): s.b=[];s.n=0
    def add(s,a): b=np.ascontiguousarray(a).tobytes();b+=b'\0'*(-len(b)%4);o=s.n;s.b.append(b);s.n+=len(b);return o
Bm=B();V,Nn,U_,Bb,I=rd('city.p',np.float32,3),rd('city.n',np.float32,3),rd('city.u',np.float32,3),rd('city.b',np.float32,3),rd('city.i',np.uint32,3)
c=V[I].mean(1);far=Bb[I[:,0],2]==6;key=np.where(far,9999,((c[:,1]-Y0)//165).astype(int)*20+((c[:,0]-X0)//164).astype(int));chunks=[]
oct_=lambda n:np.round(n*127).astype(np.int8)
for q in np.unique(key):
    T=I[key==q];u,inv=np.unique(T,return_inverse=True);inv=inv.reshape(-1,3);v=V[u];o=np.floor(v.min(0));s=float(max(np.ptp(v,0).max()/65000,.002));uo=np.floor(U_[u].min(0));us=float(max(np.ptp(U_[u],0).max()/65000,.0005))
    chunks.append(dict(n=len(u),m=len(T),o=o.tolist(),s=s,uo=uo.tolist(),us=us,p=Bm.add(np.round((v-o)/s).astype(np.uint16).T),u=Bm.add(np.round((U_[u]-uo)/us).astype(np.uint16).T),b=Bm.add(np.c_[oct_(Nn[u]),np.round(Bb[u,0]*30).astype(np.int8),np.round(Bb[u,1]*127).astype(np.int8),np.round(Bb[u,2]*10).astype(np.int8)].T),i=Bm.add(np.diff(inv.ravel(),prepend=0).astype(np.int32)),far=int(q==9999)))
dv,di=rd('deck.p',np.float32,3),rd('deck.i',np.uint32,3);dn=rd('deck.n',np.float32,3);o=np.floor(dv.min(0));deck=dict(n=len(dv),m=len(di),o=o.tolist(),s=.005 if np.ptp(dv,0).max()<320 else .025,p=0,b=Bm.add(oct_(dn).T),i=Bm.add(np.diff(di.ravel().astype(np.int64),prepend=0).astype(np.int32)));deck['p']=Bm.add(np.round((dv-o)/[.025,.025,.002]).astype(np.uint16).T)
wv=rd('water.p',np.float32,3)[::4];wd=rd('water.d',np.float32,1).reshape(-1,4);water=dict(n=len(wv),p=Bm.add(np.round((wv-[X0,Y0,-40])*10).astype(np.uint16).T),d=Bm.add(np.clip(np.round(wd*8),0,255).astype(np.uint8)))
wr('mesh.bin',b''.join(Bm.b))
# ---------- what grows and what was left ----------
Pm=B();head={}
for kd in('tree','shrub','tuft','rock','car','flag'):
    a=np.array(P[kd],float);a=a[a[:,4]>.05];a=a[np.lexsort((a[:,0]//40,a[:,1]//40))]
    head[kd]=[Pm.add(np.c_[np.round((a[:,0]-X0)*39),np.round((a[:,1]-Y0)*39),np.round((a[:,2]+40)*100),np.round((a[:,3]%6.28319)*10000),np.round(a[:,4]*1000),np.round(a[:,5]*1000)].clip(0,65535).astype(np.uint16).T),len(a),Pm.add(np.c_[a[:,6],np.floor(a[:,7]*255)].astype(np.uint8).T)]
wr('props.bin',b''.join(Pm.b))
cab=[[[r2(v) for v in p] for p in L] for L in P['cable']]
idx=dict(map=[X0,Y0,W,Hh],sun=sun.round(5).tolist(),street=[len(range(0,W,8)),len(range(0,Hh,8))],ao=geo['ao'],h2=geo['h2'],chunks=chunks,deck=deck,water=water,props=head,cable=cab,slabs=[[r2(v) for v in b] for b in SL],cols=[[r2(v) for v in b] for b in so['COL']],
    lines=[[[r2(v) for v in p] for p in h['line']+(h['bold'] or [])] for h in H],tees=[[[r2(v) for v in t] for t in h['tees']] for h in H])
wr('index.bin',json.dumps(idx,separators=(',',':')).encode())
shutil.copy('data/mask.png',AS+'mask.png')
sig=hashlib.sha1(b''.join(open(AS+n,'rb').read() for n in sorted(os.listdir(AS)) if n.endswith('.bin'))).hexdigest()[:12];json.dump(sig,open('data/sig.json','w'));module(sig)
