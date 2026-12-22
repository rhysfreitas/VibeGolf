# python3 bake.py : Emberfell for the game, after spec.py, land.py and paint.py. Writes src/course/emberfell.js (tees, pins, targets,
# outlines, words) and assets/emberfell/* (what the ball plays on and what is drawn, from the same height map). "module": the module only.
import numpy as np,cv2,json,gzip,os,sys,ctypes,hashlib
from skimage.measure import find_contours
from scipy.ndimage import map_coordinates,minimum_filter
from scipy.spatial import Voronoi
from land_lib import fbm,ss
from spec import H,TG,GO,TXT,SETS
ROOT='../../';AS=ROOT+'assets/emberfell/';os.makedirs(AS,exist_ok=True);F=np.float32
X0,Y0,W,Hh=-200,-60,2600,1720;SUN_AZ,SUN_EL=np.radians(197.),np.radians(17.)
l=lambda n:np.load(f'data/{n}.npy').astype(F)
dF,dG,dB,dT,turf,lav,LL,crk,vent,dK,dSea,col,cinder,dC,dRf=[l(n) for n in('dF','dG','dB','dT','turf','lav','LL','crk','vent','dK','dSea','col','cinder','dC','dRf')]
Z=l('Z1');G=np.load('data/H.npy')[::2,::2].copy();K0=np.load('data/kids.npy')
gx,gy=np.meshgrid(np.arange(W)+X0,np.arange(Hh)+Y0)
samp=lambda A,x,y:map_coordinates(A,[np.atleast_1d(np.asarray(y,float)-Y0),np.atleast_1d(np.asarray(x,float)-X0)],order=1,mode='nearest')
# ---------- the columns: every steep honeycomb cell is one ----------
cel,inv=np.unique(np.round(K0[:2].reshape(2,-1).T*50).astype(np.int64),axis=0,return_index=True);cen=K0[:2].reshape(2,-1).T[inv].astype(float);cz=K0[2].ravel()[inv];cm_=K0[3].ravel()[inv]>.6
isc=K0[3]>.6;G[isc]=K0[2][isc]
# ---------- what each metre plays as ----------
# 0 rock, 1 rough, 2 fairway, 3 fringe, 4 green, 5 tee, 6 sand, 7 first cut, 8 lava, 9 sea, 10 skylight, 11 black beach, 12 the vent
k=np.zeros((Hh,W),np.uint8);k[(turf<0)&~isc]=1;k[(dSea>0)&(dSea<60)&(Z<5.2)&(gx<460)&(abs(gy-300)<150)&(k==0)&~isc]=11;k[(dF<1.6)&(turf<0)]=7;k[dF<0]=2;k[dG<2.6]=3;k[dG<0]=4;k[dT<0]=5;k[dB<0]=6
k[(lav<.35)|(crk<-.1)]=8;k[vent<.6]=12;k[(dSea<0)&(Z<-.12)]=9;k[dK<-.6]=10;k[(np.hypot(gx-1450,gy-602)<11)&(vent>=.6)]=0
# ---------- packing ----------
def code(q):       # cavern.js heights(): differences from left + below - below-left, low bytes then high
    q=q.astype(np.int64);p=np.zeros_like(q);p[:,1:]=q[:,:-1];p[1:,0]=q[:-1,0];p[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1];d=((q-p+32768)%65536)-32768
    z=np.where(d<0,-2*d-1,2*d).astype(np.uint32)&0xffff;return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
cm=lambda a:np.clip(np.round((a+40)*100),0,65535)
wr=lambda n,b:(open(AS+n,'wb').write(gzip.compress(b,9)),print(n,os.path.getsize(AS+n)//1000,'kB'))
far=np.ones((Hh,W),bool)
def segd(x,y,P):
    d=np.full(np.shape(x),1e9)
    for a,b in zip(P,P[1:]): a=np.array(a,float);u=np.array(b,float)-a;t=np.clip(((x-a[0])*u[0]+(y-a[1])*u[1])/(u@u),0,1);d=np.minimum(d,np.hypot(x-a[0]-u[0]*t,y-a[1]-u[1]*t))
    return d
qx,qy=gx[::8,::8],gy[::8,::8];dl=np.full(qx.shape,1e9)
for h in H:
    for L in [h['line'],h['bold'] or h['line']]+[[t,h['line'][1]] for t in h['tees']]: dl=np.minimum(dl,segd(qx,qy,L))
dline=cv2.resize(dl.astype(F),(W,Hh),interpolation=cv2.INTER_LINEAR)
q=np.where((turf<3)&(k>0),1,np.where(dline<120,4,np.where(dline<300,8,16)));G=np.clip(G,-12,None);Gc=np.where(isc,np.round(cm(G)/10)*10,np.round(cm(G)/q)*q);G=(Gc/100-40).astype(F)
# ---------- the holes ----------
r2=lambda v:round(float(v),2);OUT=[]
def contours(A,cx,cy,r):
    i0,j0=int(cx-r-X0),int(cy-r-Y0);a=A[j0:j0+2*r,i0:i0+2*r]
    for c in find_contours(a,0.):
        q=np.c_[c[:,1]+i0+X0,c[:,0]+j0+Y0]
        if len(q)<7: continue
        d=[q[0]]
        for v in q[1:]:
            if np.hypot(*(v-d[-1]))>.8: d.append(v)
        yield np.array(d)
area=lambda q:abs(np.sum(q[:,0]*np.roll(q[:,1],1)-q[:,1]*np.roll(q[:,0],1)))/2
for h in H:
    n=h['n'];t0=np.array(h['tees'][0],float);g=np.array(h['line'][-1] if n==4 else h['green'][0][:2],float);cs=sorted(contours(dG,*g,42),key=area)[::-1];gl=cs[0]
    if n==4:   # the ring: out round the edge, in along a cut, round the hole the other way
        inn=next(c for c in cs[1:] if np.hypot(*(c.mean(0)-g))<4);D=np.hypot(gl[:,None,0]-inn[None,:,0],gl[:,None,1]-inn[None,:,1]);i,j=np.unravel_index(D.argmin(),D.shape);a=np.roll(gl[:-1],-i,0);b=np.roll(inn[:-1],-j,0);sg=lambda q:np.sum(q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1))
        if sg(a)*sg(b)>0: b=np.r_[b[:1],b[1:][::-1]]
        gl=np.r_[a,a[:1],b,b[:1]]
    yy,xx=np.mgrid[g[1]-28:g[1]+28:.5,g[0]-28:g[0]+28:.5];xx=xx.ravel();yy=yy.ravel();ins=samp(dG,xx,yy)<-3.4;xx=xx[ins];yy=yy[ins];z=samp(G,xx,yy);sl=np.zeros(len(xx))
    for a in np.arange(8)/8*2*np.pi:
        for e in(1.,2.): sl=np.maximum(sl,abs(samp(G,xx+e*np.cos(a),yy+e*np.sin(a))-z)/e)
    ok=np.argsort(sl);ok=ok[sl[ok]<.027] if (sl<.027).sum()>12 else ok[:12];C=np.c_[xx,yy][ok];first=g+([-17,4] if n==4 else [0,0]);pins=[C[np.argmin(np.hypot(*(C-first).T))]]
    while len(pins)<4:
        d=np.min([np.hypot(*(C-p).T) for p in pins],0);j=np.argmax(d)
        if d[j]<3.5: break
        pins.append(C[j])
    pin=pins[0];u=pin-t0;L=np.hypot(*u);u/=L;base=float(samp(G,*t0)[0]);rx,ry=u[1],-u[0]
    toH=lambda x,y:[r2((x-t0[0])*rx+(y-t0[1])*ry),r2(-((x-t0[0])*u[0]+(y-t0[1])*u[1]))]
    ol=lambda q:[toH(*v) for v in q];bks=[];seen=[]
    for grp in h['bk']:
        for c in grp:
            for q in contours(dB,c[0],c[1],24):
                m=q.mean(0)
                if any(np.hypot(*(m-s))<1 for s in seen) or np.hypot(*(m-c[:2]))>14: continue
                seen.append(m);o=ol(q);X=[v[0] for v in o];ZZ=[v[1] for v in o];bks.append(dict(x=r2(np.mean(X)),z=r2(np.mean(ZZ)),rx=r2(np.ptp(X)/2),rz=r2(np.ptp(ZZ)/2),outline=o,keepGround=True,lie='sand'))
    tg=[]
    for T in TG[n]: x,z=toH(T[1],T[2]);tg.append(dict(name=T[0],x=x,z=z,**({'bold':True} if len(T)>3 else {})))
    tg.append(dict(name='Green',pin=True,**({'bold':True} if n in GO else {})));sh,i0,i1,bl=TXT[n];go=toH(*g)
    extra=dict(low={4:84,6:94.6}[n]) if n in(4,6) else {}
    if n==4: extra.update(vent=dict(zip('xz',toH(*h['line'][-1])),r=12.4),stance=dict(up=2.8,back=3.4,tees=SETS[:2]))
    OUT.append(dict(n=n,name=h['name'],par=h['par'],shape=sh,idea=[i0,i1],blurb=bl,heading=int(round(np.degrees(np.arctan2(u[0],u[1]))))%360,frame=dict(at=[float(t0[0]),float(t0[1])],base=round(base,2),dir=[round(float(u[0]),6),round(float(u[1]),6)]),
        tees={s:toH(*t) for s,t in zip(SETS,h['tees'])},teePads={s:dict(w=7,l=6,h=0) for s in SETS},yards=dict(zip(SETS,h['yds'])),tips=dict(tee=toH(*h['tips']),yards=h['tipyd']),line=[toH(*p) for p in h['line'][:-1]]+[toH(*pin)],pin=toH(*pin),targets=tg,drops=[],
        green=dict(x=go[0],z=go[1],outline=ol(gl),keepGround=True,apron=3,pins=[toH(*p) for p in pins]),bunkers=bks,**extra,voidY=round(-40-base,1)))
    print(n,h['name'],'pins',len(pins),'slope %.1f'%(100*sl[ok][:1][0]),'bunkers',len(bks),'base',round(base,1),[(T[0],int(k[int(round(T[2]-Y0)),int(round(T[1]-X0))])) for T in TG[n]])
def module(sig):
    C=dict(id='emberfell',name='Emberfell',theme='ember',altFt=200,layout='land2',fixedLight=True,wallSoak=.45,
        blurb='A lava lake once filled this volcano to the brim. Then the mountain split and the lake drained out to the sea, and it left a mark at every level where it paused. Nine holes walk back up the way the lava came out, from the black beach to what is left of the lake. Lava and sea are a stroke and a drop.',
        voidText=['Into the lava','Ends in the lava'],signature=dict(time='golden',wind='light',windFrom='random',weather='clear',temp='warm'),
        teeSets=[dict(id='obsidian',name='Obsidian',color='#1d1b22',minDrive=260),dict(id='basalt',name='Basalt',color='#3f6290',minDrive=230),dict(id='pumice',name='Pumice',color='#efe8d6',minDrive=200),dict(id='ash',name='Ash',color='#9a958d',minDrive=0)],tipsSet=dict(id='magma',name='Magma',color='#8a2414',minDrive=290),files=sig)
    J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
    open(ROOT+'src/course/emberfell.js','w').write('''// Emberfell: nine holes laid into a volcano whose lava lake drained out through a split in its side (course.html?c=emberfell).
// GENERATED by tools/emberfell/bake.py from land.py (the land) and spec.py (the golf): don't edit by hand. The place was drawn
// first. One volcano is shared by all nine holes: assets/emberfell/*, read through ember-land.js (the ground and what each metre
// plays as) and drawn by ember-world.js. A hole carries frame (where it stands on the mountain), idea (what its sand is for) and
// tips (a tee further back, in the data and switched off: COURSE.tipsSet).
import { loadEmber, dressHole } from './ember-land.js';

export const COURSE = %s;
const land = await loadEmber(name => new URL('../../assets/emberfell/' + name, import.meta.url));
Object.defineProperty(COURSE, 'mountain', { enumerable: false, value: land });
export const HOLES = [
%s
].map(h => dressHole(land, h));
'''%(J(C),',\n'.join('  '+J(o) for o in OUT)))
if 'module' in sys.argv: module(json.load(open('data/sig.json')));sys.exit()
wr('land.bin',code(Gc)+k.tobytes()+isc.astype(np.uint8).tobytes())
# ---------- column shapes ----------
V=Voronoi(cen);zn=np.where(cm_,cz,samp(Z,cen[:,0],cen[:,1]));poly={i:[] for i in np.where(cm_)[0]}
for (a,b),rv in zip(V.ridge_points,V.ridge_vertices):
    if -1 in rv: continue
    for p,q in((a,b),(b,a)):
        if p in poly: poly[p].append((rv[0],rv[1],zn[q],cm_[q]))
rows=[];vb=[]
for i,E in poly.items():
    c=cen[i]
    if len(E)<3 or c[0]<X0+8 or c[1]<Y0+8 or c[0]>X0+W-9 or c[1]>Y0+Hh-9: continue
    # order the edges round the cell
    ring=[];cur=E[0][0];left=list(E)
    while left:
        j=next((j for j,e in enumerate(left) if cur in e[:2]),None)
        if j is None: break
        e=left.pop(j);nx=e[1] if e[0]==cur else e[0];ring.append((cur,e[2],e[3]));cur=nx
    P=np.array([V.vertices[r[0]]-c for r in ring]);P=np.clip(P,-6.3,6.3);n=len(P)
    if n>10 or n<3: continue
    if np.sum(P[:,0]*np.roll(P[:,1],-1)-P[:,1]*np.roll(P[:,0],-1))<0: P=np.r_[P[:1],P[1:][::-1]];ring=[ring[(-1-m)%n] for m in range(n)]
    lo=[(r[1]-(1.5 if r[2] else 3.)) for r in ring];bits=sum(1<<m for m in range(n) if lo[m]<cz[i]-.02)
    rows.append([round((c[0]-X0)*25),round((c[1]-Y0)*25),round((cz[i]+40)*100),round((max(-39,min(lo))+40)*100),n,bits]);vb.append(np.round(P*20).astype(np.int8))
R=np.array(rows);o=np.lexsort((R[:,0]//2500,R[:,1]//2500));R=R[o];vb=np.concatenate([vb[i] for i in o]);print(len(R),'columns',len(vb),'corners');wr('cols.bin',R.astype(np.uint16).T.tobytes()+vb.T.tobytes())
# ---------- what grows and what lies about ----------
rs=np.random.RandomState(8);f=lambda A,x,y:samp(A,x,y)
n=30000;tx=rs.uniform(300,1190,n);ty=rs.uniform(-40,1640,n);g=fbm(tx/70+4,ty/70,3);ok=(g>.53)&(f(turf,tx,ty)>7)&(f(dC,tx,ty)<-12)&(f(dRf,tx,ty)<-6)&(f(dSea,tx,ty)>34)&(f(lav,tx,ty)>10)&(f(col,tx,ty)<.2)
for h in H[:3]:
    for L in [h['line'],h['bold'] or h['line']]+[[t,h['line'][1]] for t in h['tees']+[h['tips']]]: ok&=segd(tx,ty,L)>30
tx,ty,g=tx[ok],ty[ok],g[ok];keep=[];cellk={}
for i in range(len(tx)):
    a=(int(tx[i]//4.5),int(ty[i]//4.5))
    if a in cellk: continue
    cellk[a]=1;keep.append(i)
tx,ty,g=tx[keep],ty[keep],g[keep];N=len(tx);hs=rs.uniform(4.2,8.5,N)*(.75+.5*(g-.5)*3);tree=np.c_[tx,ty,f(G,tx,ty)-.15,rs.uniform(0,6.28,N),hs,hs*rs.uniform(1.0,1.45,N),rs.randint(0,3,N),rs.rand(N)]
n=1500000;x=rs.uniform(300,2380,n);y=rs.uniform(-40,1640,n);d=map_coordinates(dl.astype(F),[(y-Y0)/8,(x-X0)/8],order=1,mode='nearest');tu=f(turf,x,y);g=fbm(x/8,y/8,3)
ok=(d<150)&(tu>-.8)&(tu<11)&(g>.40+.022*np.maximum(tu,0))&(f(lav,x,y)>3)&(f(crk,x,y)>3)&(f(col,x,y)<.2)&(f(dB,x,y)>.8)&(f(dT,x,y)>1.6)&(f(dK,x,y)>1)&(f(vent,x,y)>8)&(f(dSea,x,y)>8)&(f(dF,x,y)>1.8)&(f(dG,x,y)>5)
for h in H:     # nothing tall right in front of a tee
    for t in h['tees']:
        for a in [h['line'][1]]+([h['bold'][1]] if h['bold'] else []):
            u=np.array(a,float)-t;u/=np.hypot(*u);p=(x-t[0])*u[0]+(y-t[1])*u[1];s=abs(-(x-t[0])*u[1]+(y-t[1])*u[0]);ok&=~((p>-9)&(p<26)&(s<5+.2*np.clip(p,0,99)))
x,y=x[ok],y[ok];keep=np.unique((x//.9).astype(np.int64)*100000+(y//.9).astype(np.int64),return_index=True)[1];x,y=x[keep],y[keep];N=len(x);s=rs.uniform(.38,.95,N);tuft=np.c_[x,y,f(G,x,y)-.06,rs.uniform(0,3.14,N),s*1.5,s,rs.randint(0,4,N),rs.rand(N)]
n=260000;x=rs.uniform(250,2350,n);y=rs.uniform(-40,1640,n);e=1.5;sl=np.hypot(f(Z,x+e,y)-f(Z,x-e,y),f(Z,x,y+e)-f(Z,x,y-e))/(2*e);d=map_coordinates(dl.astype(F),[(y-Y0)/8,(x-X0)/8],order=1,mode='nearest');tu=f(turf,x,y)
ok=(d<230)&(tu>2)&(sl<.9)&(f(lav,x,y)>1.5)&(f(crk,x,y)>2)&(f(dK,x,y)>3)&(f(dSea,x,y)>2)&(f(cinder,x,y)<.4)&(f(col,x,y)<.4)&(rs.rand(n)<.05+.6*ss(.16,.5,sl))
for h in H:
    for t in h['tees']:
        for a in [h['line'][1]]+([h['bold'][1]] if h['bold'] else []):
            u=np.array(a,float)-t;u/=np.hypot(*u);p=(x-t[0])*u[0]+(y-t[1])*u[1];s=abs(-(x-t[0])*u[1]+(y-t[1])*u[0]);ok&=~((p>-14)&(p<130)&(s<14+.16*np.clip(p,0,99)))
x,y,sl=x[ok],y[ok],sl[ok];N=len(x);s=(rs.rand(N)**3*3.4+.4)*(1+.5*(sl>.3));rock=np.c_[x,y,f(G,x,y)+.1*s,rs.uniform(0,6.28,N),s,s*rs.uniform(.65,1.1,N),rs.randint(0,3,N),rs.rand(N)]
head={};blk=[];off=0
for kd,a in(('tree',tree),('tuft',tuft),('rock',rock)):
    a=a[np.lexsort((a[:,0]//40,a[:,1]//40))];b1=np.c_[np.round((a[:,0]-X0)*25),np.round((a[:,1]-Y0)*25),np.round((a[:,2]+40)*100),np.round((a[:,3]%6.28319)*10000),np.round(a[:,4]*1000),np.round(a[:,5]*1000)].clip(0,65535).astype(np.uint16).T.tobytes();b2=np.c_[a[:,6],np.floor(a[:,7]*255)].astype(np.uint8).T.tobytes();b2+=b'\0'*(-len(b2)%2);head[kd]=[off,len(a),off+len(b1)];blk+=[b1,b2];off+=len(b1)+len(b2);print(kd,len(a))
B=json.load(open('boulders.json'));bl=[]
for q in('03','04','06'):
    P=np.array(B[q]['p'],F).reshape(-1,3)[:,[0,2,1]]*[1,-1,1];P=(P-P.mean(0))/np.ptp(P,0).max();bl.append(dict(p=np.round(P,3).ravel().tolist(),i=np.array(B[q]['i']).ravel().tolist()))
wr('props.bin',b''.join(blk));wr('rocks.bin',json.dumps(bl,separators=(',',':')).encode())
# ---------- light ----------
C=ctypes.CDLL('./light.so');fl=ctypes.c_float;ptr=lambda a:a.ctypes.data_as(ctypes.c_void_p);dx,dy,tn=np.cos(SUN_AZ),np.sin(SUN_AZ),np.tan(SUN_EL)
Gs=np.ascontiguousarray(np.where(k==8,np.maximum(G,LL),G).astype(F));SH=np.zeros_like(Gs);C.sweep(ptr(Gs),W,Hh,fl(dx),fl(dy),fl(tn),fl(560.),fl(Gs.max()),ptr(SH))
tz=np.full((Hh//2,W//2),-99.,F)
for t in tree:
    r=t[5]*.42;i0,i1,j0,j1=int((t[0]-r-X0)/2),int((t[0]+r-X0)/2)+2,int((t[1]-r-Y0)/2),int((t[1]+r-Y0)/2)+2
    if i0<0 or j0<0: continue
    s=tz[j0:j1,i0:i1];d=np.hypot(gx[::2,::2][j0:j1,i0:i1]-t[0],gy[::2,::2][j0:j1,i0:i1]-t[1])/r;s[d<1]=np.maximum(s,t[2]+t[4]*(.5+.42*np.sqrt(np.clip(1-d*d,0,1))))[d<1]
TS=np.zeros_like(tz);C.sweep(ptr(tz),W//2,Hh//2,fl(dx),fl(dy),fl(tn*2),fl(40.),fl(tz.max()),ptr(TS))
G2=np.ascontiguousarray(cv2.resize(Gs,(W//2,Hh//2),interpolation=cv2.INTER_AREA));AO=np.zeros_like(G2);C.sky(ptr(G2),W//2,Hh//2,fl(2.),ptr(AO))
for t in tree:      # under a crown
    i,j=int((t[0]-X0)/2),int((t[1]-Y0)/2);AO[max(0,j-1):j+2,max(0,i-1):i+2]*=.8
lv=((lav<0)|(crk<0)|(vent<0)|(dK<-1.5))[2::4,2::4];lev=np.where(crk<0,57.9,np.where(vent<0,78.,np.where(dK<0,24.,LL)))[2::4,2::4];pw=np.where(crk<0,1.3,np.where(vent<0,2.2,np.where(dK<0,2.2,1.)))[2::4,2::4]
Ls=np.c_[gx[2::4,2::4][lv],gy[2::4,2::4][lv],lev[lv],pw[lv]].astype(F);fx,fy=np.meshgrid(np.linspace(-9,9,5),np.linspace(56,90,7));Ls=np.r_[Ls,np.c_[1716+fx.ravel(),0*fx.ravel()+1337,fy.ravel(),0*fx.ravel()+7.]].astype(F)   # and the lavafall
gw,gh=W//4,Hh//4;GL=np.zeros((gh,gw,4),F);C.glow(ptr(np.ascontiguousarray(Ls)),len(Ls),gw,gh,fl(X0+2),fl(Y0+2),fl(4.),ptr(GL));print('glow',np.percentile(GL[...,0],[50,90,99,100]))
g8=np.dstack([np.clip(np.sqrt(GL[...,0]/1.2)*255,0,255),np.clip(GL[...,1]*2+4,0,255),GL[...,2]*127+128,GL[...,3]*127+128]).round().astype(np.uint8)
wr('light.bin',code(np.round(cm(np.maximum(SH,-40))/8)*8)+code(np.round(cm(np.maximum(TS,-40))/10)*10)+np.round(np.clip(AO,0,1)*255).astype(np.uint8).tobytes()+g8.transpose(2,0,1).tobytes())
# ---------- molten: 4 m squares, each corner knows how far in from the bank it is ----------
Q=[]
def sheet(m,lvl,dist,kind,st=4,out=1.6):
    M=(m<out);c=M[:Hh//st*st,:W//st*st].reshape(Hh//st,st,W//st,st).any((1,3));j,i=np.where(c)
    for a,b in zip(i,j):
        P=[(a*st,b*st),((a+1)*st,b*st),((a+1)*st,(b+1)*st),(a*st,(b+1)*st)];P=[(min(p,W-1),min(q,Hh-1)) for p,q in P];Q.append([v for p,q in P for v in(p+X0,q+Y0,float(lvl[q,p]) if hasattr(lvl,'shape') else lvl,float(np.clip(-dist[q,p],-3,28)),kind)])
from scipy.ndimage import gaussian_filter as gf
LLn=LL.copy();lake=l('lake');sheet(np.where(lake<=lav+.5,lav,99),55.,lav,0);sheet(np.where(lake>lav+.5,lav,99),LLn,lav,1);sheet(np.where(lav>2,crk,99),57.9,crk,2,2,1.2);sheet(np.where(vent<3,vent,99),77.,vent,3,2,1.);sheet(np.where(dK<4,dK,99),21.,dK,4,2,1.)
Q=np.array(Q,F).reshape(-1,20);print(len(Q),'lava squares');b=Q.reshape(-1,5);wr('lava.bin',np.c_[(b[:,0]-X0)*20,(b[:,1]-Y0)*20,(b[:,2]+40)*100,(b[:,3]+4)*500,b[:,4]].round().astype(np.uint16).T.tobytes())
# the sea near the shore, 8 m squares with metres to land
S=[];st=8;c=(dSea[:Hh//st*st,:W//st*st].reshape(Hh//st,st,W//st,st).min((1,3))<4);j,i=np.where(c&(np.arange(W//st)[None]*st+X0<520))
sd=lambda p,q:float(np.clip(dSea[min(q,Hh-1),min(p,W-1)],-120,20))
for a,b in zip(i,j): S.append([v for p,q in((a*st,b*st),((a+1)*st,b*st),((a+1)*st,(b+1)*st),(a*st,(b+1)*st)) for v in(p,q,sd(p,q)*10+2000)])
S=np.array(S).reshape(-1,3);wr('sea.bin',S.round().astype(np.uint16).T.tobytes())
idx=dict(map=[X0,Y0,W,Hh],sun=[round(float(v),5) for v in(np.cos(SUN_AZ)*np.cos(SUN_EL),np.sin(SUN_AZ)*np.cos(SUN_EL),np.sin(SUN_EL))],props=head,cols=len(R),corners=len(vb),lava=len(Q),sea=len(S)//4,lines=[[[r2(v) for v in p] for p in h['line']+(h['bold'] or [])] for h in H],tees=[[[r2(v) for v in t] for t in h['tees']+[h['tips']]] for h in H])
wr('index.bin',json.dumps(idx,separators=(',',':')).encode())
# ---------- pictures ----------
enc=lambda d:np.clip(np.round((.5-d/16)*255),0,255).astype(np.uint8);dm=np.minimum(dF,dT);cv2.imwrite(AS+'mask.png',np.dstack([enc(dm),enc(dG),enc(dB)]))    # B, G, R on disk
A=np.load('data/albedo.npy');dP=np.min([np.hypot(gx-h['tips'][0],gy-h['tips'][1])-8 for h in H],0);w=(ss(1,-1,dP+1.5*(fbm(gx/3.,gy/3.,2)-.5))*.9)[...,None];A=A*(1-w)+np.array([.036,.060,.016])*w
cv2.imwrite(AS+'albedo.webp',np.round(np.clip(A/.32,0,1)**(1/2.2)*255).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,82])
sig=hashlib.sha1(b''.join(open(AS+n,'rb').read() for n in sorted(os.listdir(AS)) if n.endswith('.bin'))).hexdigest()[:12];json.dump(sig,open('data/sig.json','w'));module(sig)
print('total',sum(os.path.getsize(AS+n) for n in os.listdir(AS))//1000,'kB')
