# python3 bake.py : Cloudrest, land first, for the game, after land.py, pins.py and things.py. Writes src/course/cloudfold.js and
# assets/fold/. "module" writes the module only; "tex" the scanned pictures and the sky too (needs data/tex.npz from tex.py).
import numpy as np,cv2,json,gzip,os,sys,ctypes as ct,hashlib
from skimage.measure import find_contours
from scipy.ndimage import map_coordinates
from spec import H as SPEC,TIPS
from words import TG,GO,TXT
YD=.9144;ROOT='../../../';AS=ROOT+'assets/fold/';os.makedirs(AS,exist_ok=True)
m=json.load(open('data/meta.json'));X0,Y0,R,w5,h5=m['near'];W,Hh=w5//2,h5//2;N=W*Hh
rd=lambda n,t:np.fromfile('data/'+n,t).reshape(h5,w5)
Z=rd('Z.f32',np.float32)[::2,::2].copy();kind=rd('kind.u8',np.uint8)[::2,::2].copy();MK=np.memmap('data/mask.i16',np.int16,'r',shape=(h5,w5,4))
F,FG,FB,FT=[np.array(MK[::2,::2,k],np.float32)/100 for k in range(4)]
SO=json.load(open('data/solids.json'));PL=json.load(open('data/plants.json'));CN=json.load(open('data/count.json'));VA=json.load(open('data/vault.json'));H=sorted(json.load(open('data/holes.json')),key=lambda h:h['no'])
samp=lambda A,x,y:map_coordinates(A,[np.atleast_1d(np.asarray(y,float)-Y0),np.atleast_1d(np.asarray(x,float)-X0)],order=1,mode='nearest')
# ---------- what each metre plays as: 0 rock, 1 rough, 2 fairway, 3 fringe, 5 tee, 6 sand, 7 first cut, 8 water, 9 gravel, 10 hillside, 11 tea, 12 raked gravel, 14 the cloud (13 is a hole's own: too far over or under it)
gy,gx=np.gradient(Z);sl=np.hypot(gx,gy);mown=np.maximum(np.maximum(F,FG),FT);k=np.full((Hh,W),10,np.uint8)
k[mown>-9]=1;k[kind==3]=11;k[np.isin(kind,[5,8])]=9;k[(sl>1.1)|(kind==1)]=0
ok7=~np.isin(kind,[1,4]);k[(F>-1.6)&(sl<.8)&ok7&(k!=0)]=7;k[(F>0)&(sl<1.1)&ok7]=2;k[FG>-2.6]=3;k[FT>0]=5
k[FB>0]=np.where(kind==7,12,6)[FB>0];k[kind==4]=8;k[kind==9]=14
def code(q):       # cavern.js heights()
    q=q.astype(np.int64);p=np.zeros_like(q);p[:,1:]=q[:,:-1];p[1:,0]=q[:-1,0];p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1];d=((q-p+32768)%65536)-32768
    z=np.where(d<0,-2*d-1,2*d).astype(np.uint32)&0xffff;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
cm=lambda a:np.clip(np.round((a+40)*100),0,65535)
wr=lambda n,b:(open(AS+n,'wb').write(gzip.compress(b,9)),print(n,os.path.getsize(AS+n)//1000,'kB',flush=True))
EYE={2:(2.3,3.7),3:(2.3,3.7),4:(2.3,3.7),5:(2.6,3.8),6:(3.6,4.2)}      # a high tee's eye, metres up and back, or its lip hides what lies below
r2=lambda v:round(float(v),2);SETS=['summit','ridge','ledge','terrace'];OUT=[];LINES=[]
def contour(c,x,y,r):
    i0,j0=max(int((x-r-X0)/R),0),max(int((y-r-Y0)/R),0);n=int(2*r/R);A=np.array(MK[j0:j0+n,i0:i0+n,c],np.float32)
    for q in find_contours(A,0.):
        q=np.c_[q[:,1]*R+X0+i0*R,q[:,0]*R+Y0+j0*R]
        if len(q)<8: continue
        d=[q[0]]
        for v in q[1:]:
            if np.hypot(*(v-d[-1]))>.8: d.append(v)
        yield np.array(d)
for h in H:
    n=h['no'];t0=np.array(h['tees'][0],float);pins=h['pins'];pin=np.array(pins[0]);gl=max(contour(1,*h['pin'],44),key=len)
    u=pin-t0;L=np.hypot(*u);u/=L;base=float(samp(Z,*t0)[0]);rx,ry=u[1],-u[0];toH=lambda x,y:[r2((x-t0[0])*rx+(y-t0[1])*ry),r2(-((x-t0[0])*u[0]+(y-t0[1])*u[1]))];ol=lambda q:[toH(*v) for v in q]
    bks=[];seen=[]
    for bk in h['bk']:
        c=np.mean(bk['p'],0);cs=list(contour(2,*c,55))
        if not cs: continue
        best=min(cs,key=lambda q:np.hypot(*(q.mean(0)-c)));cc=best.mean(0)
        if any(np.hypot(*(cc-s))<1 for s in seen): continue
        seen.append(cc);o=ol(best);X=[v[0] for v in o];ZZ=[v[1] for v in o];bks.append(dict(x=r2(np.mean(X)),z=r2(np.mean(ZZ)),rx=r2(np.ptp(X)/2),rz=r2(np.ptp(ZZ)/2),outline=o,keepGround=True,lie='sand'))
    tg=[]
    for T in TG[n]:
        x,y=T[1];s=int(k[int(round(y-Y0)),int(round(x-X0))]);assert s==2,(n,T,s);a,b=toH(x,y);tg.append(dict(name=T[0],x=a,z=b,**({'bold':True} if len(T)>2 else {})))
    tg.append(dict(name='Green',pin=True,**({'bold':True} if n in GO else {})));sh,i0,i1,bl=TXT[n];go=np.mean(ol(gl),0);tip=TIPS[h['n']]
    line=[toH(*p) for p in h['line'][:-1]]+[toH(*pin)]
    OUT.append(dict(n=n,name=h['name'],par=h['par'],shape=sh,idea=[i0,i1],blurb=bl,heading=int(round(np.degrees(np.arctan2(-u[0],-u[1]))))%360,frame=dict(at=[r2(t0[0]),r2(t0[1])],base=round(base,2),dir=[round(float(u[0]),6),round(float(u[1]),6)]),
        tees={s:toH(*t) for s,t in zip(SETS,h['tees'])},teePads={s:dict(w=5.6,l=7.8,h=0) for s in SETS},yards=dict(zip(SETS,h['yds'])),tips=dict(tee=toH(*tip),yards=h['tips']),line=line,pin=toH(*pin),targets=tg,drops=[],**({'stance':dict(up=EYE[n][0],back=EYE[n][1],tees=SETS+['pinnacle'])} if n in EYE else {}),
        green=dict(x=r2(go[0]),z=r2(go[1]),outline=ol(gl),keepGround=True,apron=3,pins=[toH(*p) for p in pins]),bunkers=bks,voidY=round(-60-base,1)))
    ex=[[96,300],h['tees'][0]] if h['n']==3 else [p for q in (h['routes'] or []) for p in q];LINES.append([[r2(v) for v in p] for p in h['line']+ex]);print(n,h['name'],h['yds'],'tips',h['tips'],'pins',len(pins),'sand',len(bks),'base',round(base,1),flush=True)
print('total',sum(o['yards']['summit'] for o in OUT),'tips',sum(o['tips']['yards'] for o in OUT))
def module(sig):
    C=dict(id='cloudfold',name="Cloudrest: The Fold",theme='fold',altFt=8500,fixedLight=True,turf='damp',wallSoak=.45,
        blurb="One bed of stone, folded back and forth like a ribbon and stood on its edge above the clouds. A river has sawn a gate through every fold, old rice fields still hold water between them, and a monastery fills the end of the last valley. The air is thin at 8,500 ft: the ball flies about a tenth further.",
        signature=dict(time='midday',wind='light',windFrom=250,weather='haze',temp='cool'),voidText=['Into the clouds','Ends in the clouds'],
        teeSets=[dict(id='summit',name='Summit',color='#7b2d26',minDrive=260),dict(id='ridge',name='Ridge',color='#c8962e',minDrive=230),dict(id='ledge',name='Ledge',color='#2f6f6a',minDrive=200),dict(id='terrace',name='Terrace',color='#e8e2d0',minDrive=0)],
        tipsSet=dict(id='pinnacle',name='Pinnacle',color='#4a4f57',minDrive=290),files=sig)
    J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
    open(ROOT+'src/course/cloudfold.js','w').write('''// Cloudrest, land first: nine holes between the folds of one bed of stone (course.html?c=cloudfold).
// GENERATED by tools/cloudrest/fold/bake.py from land.py (the fold, the river, the terraces), things.py (the arch, the monastery),
// spec.py and words.py (the golf): don't edit by hand. One land is shared by all nine holes: assets/fold/, read through
// fold-land.js (what the ball plays on) and drawn by fold-world.js. A hole carries frame (where it stands in the land) and idea
// (what its sand is for). The tips tee is in the data and switched off: COURSE.tipsSet is not in teeSets, and each hole's tips
// is not in its tees or yards.
import { loadFold, dressHole } from './fold-land.js';

export const COURSE = %s;
const land = await loadFold(name => new URL('../../assets/fold/' + name, import.meta.url));
Object.defineProperty(COURSE, 'fold3d', { enumerable: false, value: land });
export const HOLES = [
%s
].map(h => dressHole(land, h));
'''%(J(C),',\n'.join('  '+J(o) for o in OUT)))
if 'module' in sys.argv: module(json.load(open('data/sig.json')));sys.exit()
wr('land.bin',code(cm(Z))+k.tobytes()+kind.tobytes())
# ---------- light ----------
from scene import S
s=S();L=s.L;fp=lambda a:a.ctypes.data_as(ct.c_void_p);f=ct.c_float;t=dict(np.load('data/tris.npz'));nb=CN['n'];hard=np.nonzero(t['M'][:nb]!=7)[0];sub=[np.ascontiguousarray(t[q][hard]) for q in 'PNCM'];every=[np.ascontiguousarray(t[q]) for q in 'PNCM']
L.set_tris(*[fp(q) for q in sub],len(hard));top=np.zeros((Hh,W),np.float32);L.grid_top(f(X0),f(Y0),f(1.),W,Hh,fp(top));und=np.zeros((Hh,W),np.float32);L.grid_under(f(X0),f(Y0),f(1.),W,Hh,fp(np.ascontiguousarray(Z)),fp(und));L.set_tris(*[fp(q) for q in every],len(every[3]))
clear=(top>-50)&(und<399)&(und-Z>2.5)&(top>und);solid=np.where((top>-50)&~clear,top,-99.)      # clear: hangs over the ground (the arch, bridges, flags)
open('data/sh.c','w').write('''#include <math.h>
void sweep(const float*H,int w,int h,float dx,float dy,float tn,float far,float*o){
 #pragma omp parallel for schedule(dynamic,8)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){float m=-60;for(float t=.6;t<far;t+=t<50?.7:1.3){float x=i+dx*t,y=j+dy*t;int a=(int)floorf(x),b=(int)floorf(y);if(a<0||b<0||a>=w-1||b>=h-1)break;float u=x-a,v=y-b;const float*p=H+(long)b*w+a;float z=(p[0]*(1-u)+p[1]*u)*(1-v)+(p[w]*(1-u)+p[w+1]*u)*v-tn*t;if(z>m)m=z;}o[(long)j*w+i]=m;}}
''');os.system('gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC data/sh.c -o data/sh.so -lm');Cc=ct.CDLL('./data/sh.so')
sun=s.sun.astype(float);hd=np.hypot(sun[0],sun[1]);dx,dy,tn=sun[0]/hd,sun[1]/hd,sun[2]/hd
def sweep(A,far): A=np.ascontiguousarray(A.astype(np.float32));o=np.zeros_like(A);Cc.sweep(fp(A),A.shape[1],A.shape[0],f(dx),f(dy),f(tn),f(far),fp(o));return o
SH=sweep(np.maximum(Z,solid),300.);roof=clear&(und-Z>16);SH=np.where(roof,np.maximum(SH,und),SH);print('sweep',flush=True)      # under the arch: shade up to the roof
# at ground level: how much of the sun each metre sees past everything, the pines too (four spots a metre, averaged)
gy,gx=np.gradient(cv2.GaussianBlur(Z,(0,0),.8));nn=np.dstack([-gx,-gy,np.ones_like(gx)]);nn=(nn/np.linalg.norm(nn,axis=2,keepdims=True)).astype(np.float32).reshape(-1,3).copy();yy,xx=np.mgrid[0:Hh,0:W];VS=np.zeros(N,np.float32)
for ox,oy in((-.25,-.25),(.25,-.25),(-.25,.25),(.25,.25)):
    px,py=(xx+X0+ox).ravel(),(yy+Y0+oy).ravel();pp=np.c_[px,py,cv2.remap(Z,(xx+ox).astype(np.float32),(yy+oy).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).ravel()+.05].astype(np.float32).copy();o=np.zeros(N,np.float32);L.sunv(fp(pp),fp(nn),N,fp(o));VS+=o/4
VS=cv2.GaussianBlur(VS.reshape(Hh,W),(0,0),.55);print('sun on the ground',flush=True)
wr('light.bin',code(cm(np.maximum(SH,-40)))+(np.clip(VS,0,1)*63+.5).astype(np.uint8).tobytes())
# all the light but the sun's, every 2 m
h2,w2=Hh//2,W//2;zz=Z[:h2*2:2,:w2*2:2];gy,gx=np.gradient(cv2.GaussianBlur(Z,(0,0),1.));nn=np.dstack([-gx,-gy,np.ones_like(gx)])[:h2*2:2,:w2*2:2];nn=(nn/np.linalg.norm(nn,axis=2,keepdims=True)).astype(np.float32)
yy,xx=np.mgrid[0:h2,0:w2];pp=np.dstack([xx*2.+X0,yy*2.+Y0,zz+.15]).astype(np.float32).reshape(-1,3).copy();o=np.zeros_like(pp);L.irr(fp(pp),fp(nn.reshape(-1,3).copy()),len(pp),36,fp(o));I=cv2.bilateralFilter(o.reshape(h2,w2,3),7,.2,2.)
enc=lambda c:(np.clip(np.sqrt(np.clip(c,0,2.56))/1.6,0,1)*255+.5).astype(np.uint8);print('irradiance',np.percentile(o,[5,50,95],0).round(2).tolist(),flush=True)
cv2.imwrite(AS+'fill.webp',enc(I)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,92])
# ---------- the arch, the monastery and the rest: one vertex each, in 300 m squares; long flat faces cut so their corners carry the shade ----------
A=sub[0].reshape(-1,3,3);B=sub[1].reshape(-1,3,3);c=sub[2];mm=sub[3];ce=A.mean(1)
from scipy.spatial import cKDTree
ln=np.concatenate([np.array(h['line'][i],float)+(np.array(h['line'][i+1],float)-np.array(h['line'][i],float))*np.linspace(0,1,40)[:,None] for h in SPEC for i in range(len(h['line'])-1)]);dl=cKDTree(ln).query(ce[:,:2])[0];mx=np.where(dl<120,3.2,np.where(dl<250,6.,14.));mx=np.where(mm==1,np.maximum(mx,5.),mx);done=[]
while len(A):
    E_=np.linalg.norm(A-np.roll(A,-1,1),axis=2);j=E_.argmax(1);ok=(E_.max(1)<mx)|(mm==0);done.append((A[ok],B[ok],c[ok],mm[ok]));A,B,c,mm,j,mx=A[~ok],B[~ok],c[~ok],mm[~ok],j[~ok],mx[~ok];i=np.arange(len(A));sh=lambda Q:np.stack([Q[i,j],Q[i,(j+1)%3],Q[i,(j+2)%3]],1);A,B=sh(A),sh(B);mA=(A[:,0]+A[:,1])/2;mB=(B[:,0]+B[:,1])/2;A=np.r_[np.stack([A[:,0],mA,A[:,2]],1),np.stack([mA,A[:,1],A[:,2]],1)];B=np.r_[np.stack([B[:,0],mB,B[:,2]],1),np.stack([mB,B[:,1],B[:,2]],1)];c=np.r_[c,c];mm=np.r_[mm,mm];mx=np.r_[mx,mx]
A,B,c,mm=[np.concatenate(q) for q in zip(*done)];low=A[:,:,2].max(1);cen=A.mean(1);keep=low>samp(Z,cen[:,0],cen[:,1])-.35;A,B,c,mm,cen=A[keep],B[keep],c[keep],mm[keep],cen[keep]      # nothing that is inside the ground
V=A.reshape(-1,3);Nn=B.reshape(-1,3);Cl=np.repeat(c,3,0);Mt=np.repeat(mm,3);key=np.floor((cen[:,0]+900)/300).astype(int)*20+np.floor((cen[:,1]+900)/300).astype(int);print('triangles',len(A),'from',len(keep),flush=True)
fl=B.mean(1);fl/=np.linalg.norm(fl,axis=1,keepdims=True)+1e-9;pc=cen.astype(np.float32).copy();a1=np.zeros_like(pc);a2=np.zeros_like(pc);L.irr(fp(pc),fp(fl.astype(np.float32).copy()),len(pc),16,fp(a1));L.irr(fp(pc),fp((-fl).astype(np.float32).copy()),len(pc),16,fp(a2));turn=a2.sum(1)>a1.sum(1)*1.02;roc=np.nonzero(mm==1)[0];near_=cKDTree(cen[roc]).query(cen[roc],k=25)[1];same=np.einsum('ik,ijk->ij',fl[roc],fl[roc][near_])>.3;turn[roc]=(turn[roc][near_]*same).sum(1)>same.sum(1)*.5;turn&=np.isin(mm,[1,6]);Nn=np.where(np.repeat(turn,3)[:,None],-Nn,Nn)      # cloth and the arch's layers have two sides: light them on the one that faces out, a layer as its neighbours are
buf=[];off=0;chunks=[]
def add(a):
    global off
    b=np.ascontiguousarray(a).tobytes();b+=b'\0'*(-len(b)%4);buf.append(b);o=off;off+=len(b);return o
for q in np.unique(key):
    m3=np.repeat(key==q,3);v=V[m3];o=np.floor(v.min(0));sc=float(max(np.ptp(v,0).max()/65000,.003));Q=np.c_[np.round((v-o)/sc).astype(np.int64),np.round(Nn[m3]*127).astype(np.int64),np.round(np.clip(Cl[m3]/1.3,0,1)*255).astype(np.int64),Mt[m3]];u,first,inv=np.unique(Q,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    nv=Nn[m3][first].astype(np.float32).copy();pv=(v[first]+nv*.2).astype(np.float32).copy();      # a little out from the wall, past its window frames
    ir=np.zeros_like(pv);L.irr(fp(pv),fp(nv),len(pv),40,fp(ir));sv=np.zeros(len(pv),np.float32);L.sunv(fp(pv),fp(nv),len(pv),fp(sv));sv=np.round(sv*255).astype(np.uint8)
    order=np.full(len(u),-1);uq,fi=np.unique(inv,return_index=True);order[uq[np.argsort(fi)]]=np.arange(len(u));back=np.argsort(order);idx=order[inv];u=u[back];ir=ir[back];sv=sv[back]
    chunks.append(dict(n=len(u),m=len(idx)//3,o=o.tolist(),s=sc,p=add(u[:,:3].astype(np.uint16).T),b=add(u[:,3:6].astype(np.int8).T),c=add(np.c_[u[:,6:9],u[:,9]].astype(np.uint8).T),l=add(np.c_[enc(ir),sv].T),i=add(np.diff(idx,prepend=0).astype(np.int32))))
print('things',[c['m'] for c in chunks],flush=True);wr('mesh.bin',b''.join(buf))
# ---------- the folds beyond: 8 m out to 3.6 km, 16 m to 7.2 km; heights, what is cloud, and how much sun each sees ----------
fx,fy,fr,fw,fh=m['far'];ZF=np.fromfile('data/ZF.f32',np.float32).reshape(fh,fw);KF=np.fromfile('data/kindF.u8',np.uint8).reshape(fh,fw);SF=np.zeros_like(ZF);A=np.ascontiguousarray(ZF/fr);Cc.sweep(fp(A),fw,fh,f(dx),f(dy),f(tn),f(100.),fp(SF));lit=cv2.GaussianBlur(np.clip((ZF-SF*fr+4)/8,0,1),(0,0),.7);a=450;In=np.s_[a:a+900,a:a+900];far=[]
fb=b''
for q,(zf,kf,li) in enumerate(((ZF[In],KF[In],lit[In]),(cv2.resize(ZF,(900,900),interpolation=cv2.INTER_AREA),(cv2.resize(KF,(900,900),interpolation=cv2.INTER_AREA)>4)*9,cv2.resize(lit,(900,900),interpolation=cv2.INTER_AREA)))):
    fb+=code(np.clip(np.round((zf+100)*4),0,65535))+(kf>0).astype(np.uint8).tobytes()+(li*15+.5).astype(np.uint8).tobytes()
far=[[fx+a*fr,fy+a*fr,fr],[fx+fr/2,fy+fr/2,fr*2]];wr('far.bin',fb)
# ---------- plants ----------
buf=[];off=0;head={}
for kd in('pine','face','bush'):
    a=np.array(PL[kd],float);a=a[(a[:,0]>X0)&(a[:,1]>Y0)&(a[:,0]<X0+W-1)&(a[:,1]<Y0+Hh-1)];a=a[np.lexsort((a[:,0]//40,a[:,1]//40))]
    head[kd]=[add(np.c_[np.round((a[:,0]-X0)*30),np.round((a[:,1]-Y0)*30),np.round((a[:,2]+40)*100),np.round((a[:,3]%6.28319)*10000),np.round(a[:,4]*1000),np.round(a[:,5]*1000)].clip(0,65535).astype(np.uint16).T),len(a),add(np.c_[a[:,6],np.clip(a[:,7]/1.8,0,1)*255].astype(np.uint8).T)]
print({q:head[q][1] for q in head});wr('props.bin',b''.join(buf))
# ---------- mown edges as distances: a picture a hole at half a metre, one of everything at two; the water's edge at one ----------
E=lambda a:np.clip((.5+a/24)*255+.5,0,255).astype(np.uint8);boxes=[]
for h in H:
    q=np.array(h['line']+h['tees']+[list(TIPS[h['n']])]+[v for p in h['fpoly'] for v in p]+h['green']);a=np.maximum(np.floor(q.min(0)-26),[X0,Y0]);b=np.ceil(q.max(0)+26);i0,j0=int((a[0]-X0)/R),int((a[1]-Y0)/R);i1,j1=min(w5,int((b[0]-X0)/R)),min(h5,int((b[1]-Y0)/R));M=np.array(MK[j0:j1,i0:i1],np.float32)/100
    cv2.imwrite(AS+f"mown-{h['no']}.png",np.dstack([E(np.maximum(M[...,0],M[...,3])),E(M[...,1]),E(M[...,2])])[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9]);boxes.append([float(a[0]),float(a[1]),(i1-i0)*R,(j1-j0)*R])
M=np.array(MK[::4,::4],np.float32)/100;cv2.imwrite(AS+'mown.png',np.dstack([E(np.maximum(M[...,0],M[...,3])),E(M[...,1]),E(M[...,2])])[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9])
wt=(rd('kind.u8',np.uint8)==4).astype(np.uint8);wd=cv2.distanceTransform(wt,cv2.DIST_L2,5)-cv2.distanceTransform(1-wt,cv2.DIST_L2,5);wd=cv2.GaussianBlur((wd-np.sign(wd)*.5)*R,(0,0),1.2)[::2,::2];cv2.imwrite(AS+'wet.png',np.clip((.5+wd/16)*255+.5,0,255).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
# ---------- pictures ----------
if 'tex' in sys.argv:
    T=np.load('data/tex.npz');lum=np.array([.35,.5,.15],np.float32);gm=lambda c:(np.clip(c,0,1)**(1/2.2)*255+.5).astype(np.uint8)
    cv2.imwrite(AS+'grain.webp',gm(np.dstack([T['0']@lum,T['1']@lum,T['2']@lum])/1.5),[cv2.IMWRITE_WEBP_QUALITY,86])     # r cliff, g rock, b fine rock
    cv2.imwrite(AS+'turf.webp',gm(np.dstack([T['4']@lum/1.5,T['5'][...,1],T['6']@lum/1.5])),[cv2.IMWRITE_WEBP_QUALITY,86])     # r moss, g turf, b gravel (b and r swap in the file)
    cv2.imwrite(AS+'sky.webp',gm(cv2.resize(T['sky'][:512],(3072,768),interpolation=cv2.INTER_CUBIC)/4.)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
wr('index.bin',json.dumps(dict(map=[X0,Y0,W,Hh],sun=[round(float(v),5) for v in sun],chunks=chunks,far=far,props=head,falls=CN['falls'],vault=VA,boxes=[[r2(b[0]),r2(b[1]),r2(b[3]),r2(b[4]),round(float(b[2]),4),r2(b[5])] for b in SO['box']],mown=boxes,lines=LINES,tees=[[[r2(v) for v in t] for t in h['tees']]+[[r2(v) for v in TIPS[h['n']]]] for h in H]),separators=(',',':')).encode())
sig=hashlib.sha1(b''.join(open(AS+n,'rb').read() for n in sorted(os.listdir(AS)))).hexdigest()[:12];json.dump(sig,open('data/sig.json','w'));module(sig)
