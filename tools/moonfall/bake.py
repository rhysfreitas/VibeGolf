# Moonfall into the game: python3 bake.py [module]  ->  src/course/moonfall.js and assets/moonfall/
# land.py is the valley, the fallen moon and the golf; shards.py the pieces as triangles; words.py the card. Needs numpy, scipy,
# opencv, scikit-image, pillow, embreex.
import sys,os,json,gzip,hashlib,pickle,time
from shards import *
from words import *
import cv2
from skimage.measure import find_contours
from embreex import rtcore_scene as rtcs
from embreex.mesh_construction import TriangleMesh
t0=time.time(); ROOT=os.path.abspath('../../')+'/'; AS=ROOT+'assets/moonfall/'; os.makedirs(AS,exist_ok=True); os.makedirs('data',exist_ok=True)
say=lambda *a:print(round(time.time()-t0),*a,flush=True)
r2=lambda v:round(float(v),2); KEY=unit([-.72,.62,.55])
def wr(n,b): open(AS+n,'wb').write(gzip.compress(b,9,mtime=0))
def code(a):      # uint16 heights as gradient-coded low and high bytes (cavern.js heights)
    a=a.astype(np.int64); p=np.zeros_like(a); p[:,1:]=a[:,:-1]; p[0,0]=0; q=p.copy(); q[1:,1:]=a[1:,:-1]+a[:-1,1:]-a[:-1,:-1]; q[1:,0]=a[:-1,0]; d=a-q; z=np.where(d<0,-2*d-1,2*d).astype(np.uint16); return (z&255).astype(np.uint8).tobytes()+(z>>8).astype(np.uint8).tobytes()
cm=lambda Z:np.clip(np.round((Z+40)*100),0,65535)
SETS=['full','gibbous','half','crescent']
# ---------- the ground: a map a hole at 1 m, one of the whole course at 4 m, the mountains at 10 and 50
PT={h:patch(h) for h in HL}; say('holes')
for h,p in PT.items():      # a level spot where the tips tee would go
    T,d,r,LL=fr(h); X,Y=p['X'],p['Y']; u=np.abs((X-T[0])*d[0]+(Y-T[1])*d[1]+TIPS[h]); v=np.abs((X-T[0])*r[0]+(Y-T[1])*r[1]); q=np.maximum(u-7,v-7); k=(1-S(q/9))*S((p['tb']-.8)/4); lv=float(np.median(p['Z'][q<0])); p['Z']=p['Z']*(1-k)+(lv+.012*((X-T[0])*r[0]+(Y-T[1])*r[1]))*k
KC=4; CX0,CY0,CNX,CNY=-1500,-900,851,501; CX,CY=np.meshgrid(CX0+np.arange(CNX)*KC,CY0+np.arange(CNY)*KC); CZ=base(CX,CY)
def codes(p):
    s=np.zeros(p['Z'].shape,'u1'); h=p['h']; s[p['ov']]={2:2,3:5,8:7}.get(h,0); s[(p['fs']<1.8)&(p['fs']>0)&~p['ov']]=9; s[p['fs']<0]=1; s[p['gs']<2]=8; s[p['bs']<0]=3; s[p['tb']<0]=6; s[water(p['X'],p['Y'])>p['Z']]=4; s[p['ck']<0]=10; return s
# 0 heather, 1 fairway, 2 the dish's turf, 3 sand, 4 water, 5 crust, 6 tee, 7 the Turtleback's worn crust, 8 green and collar, 9 first cut, 10 the glow
for p in PT.values(): p['sf']=codes(p)
Ccode=np.where(water(CX,CY)>CZ,4,0).astype('u1'); Ccode[crackd(CX,CY)<0]=10
mn={h:np.minimum.reduce([p['fs'],p['gs'],p['bs'],p['tb']]) for h,p in PT.items()}; best=np.full(CX.shape,1e9)
for h,p in PT.items():      # the course map takes each spot from the hole whose golf is nearest
    i=np.nonzero((CX[0]>=p['x0']+4)&(CX[0]<=p['x0']+p['nx']-5))[0]; j=np.nonzero((CY[:,0]>=p['y0']+4)&(CY[:,0]<=p['y0']+p['ny']-5))[0]; a=(CX[0][i]-p['x0']).astype(int); b=(CY[:,0][j]-p['y0']).astype(int); I=np.ix_(j,i); K=np.ix_(b,a); m=np.where(p['ov'][K],-5,mn[h][K]); t=m<best[I]; best[I]=np.where(t,m,best[I]); CZ[I]=np.where(t,p['Z'][K],CZ[I]); Ccode[I]=np.where(t,p['sf'][K],Ccode[I])
def farz(X,Y):
    Z=base(X,Y); Z=np.where(X<-1500,np.minimum(Z,900)-S((-1500-X)/500)*30*(np.abs(Y)<1500),Z); return Z+S((-7500-X)/3500)*(260+330*ridg(X,Y,1500,5,3))
FAR=[]
for x0,y0,st,nx,ny in((-3100,-2600,10,641,521),(-14000,-14000,50,561,561)): X,Y=np.meshgrid(x0+np.arange(nx)*st,y0+np.arange(ny)*st); FAR.append((x0,y0,st,nx,ny,farz(X,Y).astype(np.float32)))
MNK={h:np.where(p['ov'],-5,mn[h]).astype('f4') for h,p in PT.items()}
def hz(x,y):      # the height of what shows at a spot, and how far the nearest golf is
    x=np.atleast_1d(np.asarray(x,float)); y=np.atleast_1d(np.asarray(y,float)); z=map_coordinates(CZ,[(y-CY0)/KC,(x-CX0)/KC],order=1,mode='nearest'); m=np.full(x.shape,1e8)
    for h,p in PT.items():
        i,j=x-p['x0'],y-p['y0']; k=(i>3)&(j>3)&(i<p['nx']-4)&(j<p['ny']-4)
        if not k.any(): continue
        q=np.full(x.shape,1e9); q[k]=MNK[h][np.rint(j[k]).astype(int),np.rint(i[k]).astype(int)]; t=q<m; m=np.where(t,q,m); z[t]=map_coordinates(p['Z'],[j[t],i[t]],order=1,mode='nearest')
    return z,m
say('land')
# ---------- the moon's pieces
MS=[shmesh(s,i) for i,s in enumerate(SH)]
pts=[]
for s,m in zip(SH,MS): tr=m[0][m[4]]; pts.append(np.r_[m[0],tr.mean(1),(tr[:,0]+tr[:,1])/2])
STREE=cKDTree(np.concatenate(pts)); say('shards',sum(len(m[4]) for m in MS))
# ---------- what grows and what fell. A tree stands only where its whole crown is clear of every piece of the moon
g=np.random.default_rng(4)
def grid(Z,x0,y0,st,skip=None):
    ny,nx=Z.shape; X,Y=np.meshgrid(x0+np.arange(nx)*st,y0+np.arange(ny)*st); V=np.c_[X.ravel(),Y.ravel(),Z.ravel()].astype(np.float32); i=np.arange(nx*ny).reshape(ny,nx); q=(i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]); k=np.ones(q[0].shape,bool) if skip is None else ~skip[:-1,:-1]; a,b,c,d=[w[k] for w in q]; return V,np.r_[np.c_[a,b,c],np.c_[a,c,d]].astype(np.int32)
rs=rtcs.EmbreeScene(); TriangleMesh(rs,*[np.ascontiguousarray(q,t) for q,t in zip((np.concatenate([m[0] for m in MS]),np.concatenate([m[4]+o for m,o in zip(MS,np.r_[0,np.cumsum([len(m[0]) for m in MS])[:-1]])])),(np.float32,np.int32))])
OB=np.array((-452,532.)); LNS=[fr(h) for h in HL]
def corridor(x,y,near,wide,early):      # in the way of a hole
    for T,d,r,L_ in LNS:
        s=(x-T[0])*d[0]+(y-T[1])*d[1]; l=abs((x-T[0])*r[0]+(y-T[1])*r[1])
        if -40<s<L_+10 and l<(near if s<early else wide): return True
    return False
def skid(x,y): return any(-hw*2<(x-sx)*ux+(y-sy)*uy<Ln*.8 and abs(-(x-sx)*uy+(y-sy)*ux)<hw*1.15 for sx,sy,ux,uy,Ln,hw,de in SK)
def clear(x,y,z,h,lean,wide=.2,gap=1.2):      # metres of air between the tree and the nearest piece, crown and all
    f=np.array([0,.12,.25,.4,.55,.7,.85,1.]); p=np.c_[x+lean[0]*f*h,y+lean[1]*f*h,z+f*h]; d,_=STREE.query(p,distance_upper_bound=40); need=np.where(f<.1,.10*h,wide*h*(1-f)**.75+.3)+gap
    if (d<need+.9).any(): return False      # .9: the points stand up to a couple of metres apart
    return rs.run(np.array([[x,y,z+.5]],np.float32),np.array([[0,0,1.]],np.float32),np.array([h+12],np.float32))[0]<0      # nor under one
cl=[(g.uniform(-1250,1900),g.choice([-1,1])*g.uniform(560,1250),46) for _ in range(150)]+[(*c,50) for c in[(1500,850),(1390,770),(1330,590),(1180,650),(1010,420),(985,170),(690,250),(860,-250),(640,-160),(330,-300),(20,-520),(-60,-370),(-170,-540),(-260,-260),(-640,-190),(-660,30),(-700,180),(-560,150),(-330,480),(-560,610),(-760,540),(-880,330),(-940,60),(-900,-40),(-960,-240),(-1060,-330),(-860,440),(1450,560),(1560,640),(940,560),(1560,900),(1300,850),(-450,-250),(-420,120),(-300,90),(120,-560),(300,-560),(560,120),(880,190),(1010,-130)]]
PINE=[]; no=dict(steep=0,golf=0,moon=0,wet=0); taken=[]
for cx,cy,n in cl:
    for _ in range(int(g.uniform(.3,1)*n)):
        x,y=cx+g.normal()*40,cy+g.normal()*32; z,m=[float(q[0]) for q in hz(x,y)]
        if not(2<z<265) or m<9 or corridor(x,y,24,34,130): no['golf']+=1; continue
        e=4.; q=hz([x+e,x-e,x,x],[y,y,y+e,y-e])[0]; gx,gy=(q[0]-q[1])/2/e,(q[2]-q[3])/2/e
        if np.hypot(gx,gy)>.62 or np.hypot(*(OB-[x,y]))<30 or skid(x,y): no['steep']+=1; continue
        if crackd(np.array([x]),np.array([y]))[0]<7 or max(water(np.array([x+a]),np.array([y+b]))[0] for a in(-4,0,4) for b in(-4,0,4))>z-1.2 or min(np.hypot(x-t[0],y-t[1]) for p in PT.values() for t in p['tees'])<14: no['wet']+=1; continue
        q,i=FT.query([x,y]); aw=np.array([x,y])-FC[i]; aw/=np.hypot(*aw)+1e-6; ln=aw*(g.uniform(.02,.11)*np.exp(-q/700)+g.uniform(0,.03)); h=g.uniform(13,27); snap=g.random()<.14*np.exp(-q/500)+.02
        if taken and np.hypot(*(np.array(taken)-[x,y]).T).min()<h*.13+1.2: continue
        if not clear(x,y,z,h,ln): no['moon']+=1; continue
        taken.append((x,y)); PINE.append((x,y,z-.3,g.uniform(0,6.28),h,snap,ln[0],ln[1]))
say('pines',len(PINE),'turned away',no)
def okxy(x,y,m):
    z,q=[float(v[0]) for v in hz(x,y)]; return None if q<m else z
STONE=[];CHIP=[]
def boulder(x,y,r):
    z=okxy(x,y,r+3)
    if z is None or z<-2 or corridor(x,y,r+16,r+16,0) or STREE.query([x,y,z])[0]<r*1.1 or (taken and np.hypot(*(np.array(taken)-[x,y]).T).min()<r*1.15+3): return
    STONE.append((x,y,z-r*.12,g.uniform(0,6.28),r,r*g.uniform(.55,.95)))
for _ in range(110):
    cx,cy=g.uniform(-1250,1850),g.uniform(-850,900); R0=g.uniform(3,13)
    for k in range(int(g.uniform(4,13))): boulder(cx+g.normal()*R0*1.5,cy+g.normal()*R0*1.3,R0*g.uniform(.12,1)**1.3)
for q in range(150,540,7):
    for l,rr0 in((-27.5,2.2),(47,4.5),(54,3.)): p_=T4[q//3]+N4[q//3]*(l+g.normal()*2.2); boulder(p_[0],p_[1],rr0*g.uniform(.25,1))
for cx,cy,R0 in((-352,455,9),(-360,400,7),(-430,475,6),(1690,740,11),(1610,850,10),(1560,700,8),(-880,470,10),(-890,360,8),(-560,560,7),(-1010,300,8),(-900,230,9),(-70,-500,9),(-10,-370,8),(980,300,9),(840,290,8),(1140,480,9),(1010,500,8),(1130,390,10)):
    for k in range(12): boulder(cx+g.normal()*R0*1.5,cy+g.normal()*R0*1.3,R0*g.uniform(.15,1)**1.2)
for s in SH:
    for _ in range(int(np.clip(s['B'].max()*.45,6,50))):
        a=g.uniform(0,6.28); d=s['B'].max()*g.uniform(.3,1.5); x,y=s['c'][0]+np.cos(a)*d,s['c'][1]+np.sin(a)*d; z=okxy(x,y,7)
        if z is None or z<.3 or taken and np.hypot(*(np.array(taken)-[x,y]).T).min()<3: continue
        r=min(.5*g.pareto(1.7)+.5,s['B'].max()*.09,2.4)
        if min(np.hypot(x-t[0],y-t[1]) for p in PT.values() for t in p['tees'])<16: continue
        if r>.7 and taken and np.hypot(*(np.array(taken)-[x,y]).T).min()<r*1.15+3.2: continue
        CHIP.append((x,y,z+r*.1,g.uniform(0,6.28),r,r*g.uniform(.5,.9)))
say('stones',len(STONE),len(CHIP))
# ---------- light: the moonlight (hard), the open sky and the glow of the crystal (soft), worked out against everything that stands
def scene(parts):
    s=rtcs.EmbreeScene(); own=[]
    for i,(V,F) in enumerate(parts): TriangleMesh(s,np.ascontiguousarray(V,np.float32),np.ascontiguousarray(F,np.int32))
    return s
inpatch=np.zeros(CZ.shape,bool)
for p in PT.values(): inpatch|=(CX>p['x0']+3)&(CX+KC<p['x0']+p['nx']-4)&(CY>p['y0']+3)&(CY+KC<p['y0']+p['ny']-4)
LANDP=[]
for h,p in PT.items():
    ow=np.zeros(p['Z'].shape,bool)      # where another hole's golf is nearer, that one is drawn
    for o,q in PT.items():
        if o==h: continue
        i=(p['x0']-q['x0'])+np.arange(p['nx']);j=(p['y0']-q['y0'])+np.arange(p['ny']);I=(i>=3)&(i<q['nx']-4);J=(j>=3)&(j<q['ny']-4)
        if I.any() and J.any(): a=np.where(p['ov'],-5,mn[h])[np.ix_(J,I)];b=np.where(q['ov'],-5,mn[o])[np.ix_(j[J].astype(int),i[I].astype(int))]; ow[np.ix_(J,I)]|=(b<a)|((a==b)&(o<h))
    LANDP.append(grid(p['Z'],p['x0'],p['y0'],1,ow))
FZ1=FAR[0]; fx=FZ1[0]+np.arange(FZ1[3])*10; fy=FZ1[1]+np.arange(FZ1[4])*10; inn=((fx>CX0+5)&(fx+10<CX0+(CNX-1)*4-5))[None]&((fy>CY0+5)&(fy+10<CY0+(CNY-1)*4-5))[:,None]
cones=[]
c6=np.arange(7)*2*np.pi/7
for x,y,z,a,h,sn,lx,ly in PINE:
    if sn: continue
    for zz,r in((.12,.15),(.38,.115),(.62,.08)): b=np.c_[x+lx*zz*h+np.cos(c6)*r*h,y+ly*zz*h+np.sin(c6)*r*h,np.full(7,z+zz*h)]; t=[x+lx*h,y+ly*h,z+min(zz+.42,1)*h]; cones.append(np.r_[b,[t]])
CV=np.concatenate(cones);k=np.arange(len(cones))[:,None,None]*8;i=np.arange(7);CF=(np.stack([i,(i+1)%7,np.full(7,7)],1)[None]+k).reshape(-1,3)
FV,FF=grid(FZ1[5]-1.0,FZ1[0],FZ1[1],10,inn); GV,GF=grid(CZ,CX0,CY0,KC,inpatch)
SV=np.concatenate([m[0] for m in MS]);SF=np.concatenate([m[4]+o for m,o in zip(MS,np.r_[0,np.cumsum([len(m[0]) for m in MS])[:-1]])]); em=np.concatenate([(m[3][:,0]*(.12+1.0*np.clip(m[3][:,1],0,1.1)**1.6))[m[4]].mean(1) for m in MS])
parts=[(SV,SF)]+LANDP+[(GV,GF),(FV,FF),(CV,CF)]; W=scene(parts); say('scene',sum(len(p[1]) for p in parts))
def run(o,d,far=4000.): return W.run(np.ascontiguousarray(o,np.float32),np.ascontiguousarray(d,np.float32),np.full(len(o),far,np.float32),output=1)
def sunl(P,N,n=5,spread=.02,lift=.25):      # how much of the moonlight gets there: n rays over its disc
    o=P+N*lift+KEY*.1; v=np.zeros(len(P),np.float32); a=unit(np.cross(KEY,UP)); b=np.cross(KEY,a); r=np.random.default_rng(1)
    for i in range(n):
        for k in range(0,len(P),400000): q=slice(k,k+400000); m=len(o[q]); t=r.uniform(0,6.28,m);w=np.sqrt(r.uniform(0,1,m))*spread; d=KEY+np.outer(np.cos(t)*w,a)+np.outer(np.sin(t)*w,b); v[q]+=(W.run(np.ascontiguousarray(o[q],np.float32),np.ascontiguousarray(d,np.float32),np.full(m,5000,np.float32))<0)/n
    return v
def soft(P,N,n=40,lift=.3):      # (open sky, glow) over the half sphere a face looks into
    o=P+N*lift; A=np.zeros(len(P),np.float32);G=np.zeros(len(P),np.float32); r=np.random.default_rng(2)
    for i in range(n):
        for k in range(0,len(P),400000):
            q=slice(k,k+400000); m=len(o[q]); v=r.normal(size=(m,3)); v/=np.linalg.norm(v,axis=1)[:,None]; d=N[q]+v*.999; d/=np.linalg.norm(d,axis=1)[:,None]; R=run(o[q],d); hit=R['primID']>=0; A[q]+=np.where(hit,.16,1)/n; s=hit&(R['geomID']==0); G[q][s]+=em[R['primID'][s]]/n
    return A,G
def norms(Z,st): gy,gx=np.gradient(Z,st); n=np.stack([-gx,-gy,np.ones_like(Z)],-1); return (n/np.linalg.norm(n,axis=-1)[...,None])
def light(Z,X,Y,st,tag):
    N=norms(gaussian_filter(Z,.7),st).reshape(-1,3); P=np.c_[X.ravel(),Y.ravel(),Z.ravel()]; v=sunl(P,N).reshape(Z.shape); k=2 if st==1 else 1; sub=(slice(None,None,k),)*2
    a,gl=soft(P.reshape(*Z.shape,3)[sub].reshape(-1,3),N.reshape(*Z.shape,3)[sub].reshape(-1,3)); sh=Z[sub].shape; a,gl=[cv2.resize(cv2.GaussianBlur(cv2.medianBlur(q.reshape(sh),3),(0,0),1.6),(Z.shape[1],Z.shape[0]),interpolation=cv2.INTER_LINEAR) for q in(a,gl)]
    ck=crackd(X,Y); gl=gl+.9*np.exp(-np.maximum(ck,0)/7)*(ck<70); nz=fbm(X,Y,60,4,2); gy,gx=np.gradient(Z,st); dd,_=FT.query(np.c_[X.ravel(),Y.ravel()],distance_upper_bound=260); dd=np.where(np.isfinite(dd),dd,400).reshape(Z.shape); dust=.55*S((nz-.05)/.3)*S((np.hypot(gx,gy)-.25)/.3)*S((210-dd)/90)
    im=np.concatenate([cv2.GaussianBlur(v,(0,0),.6),a,np.sqrt(np.clip(gl,0,2.)/2),dust]); cv2.imwrite(AS+f'light{tag}.webp',(np.clip(im,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90]); return v,a,gl
p=PT[2]; q=[k for k in SH if k['name']=='dish'][0]; p['ov']=p['ov'].astype('u1'); p['ov'][(p['ov']>0)&(p['Z']-topz('dish',p['X'],p['Y'])[0]<.06)]=2      # 2: the dish's own bare face shows
if 'module' not in sys.argv:
    LC=light(CZ,CX,CY,KC,'')
    for h,p in PT.items(): p['lt']=light(p['Z'],p['X'],p['Y'],1,f'-{h}'); say('light',h)
# ---------- files
E8=lambda a,w:np.clip((.5+a/w)*255+.5,0,255).astype(np.uint8)
def png(n,*c): cv2.imwrite(AS+n,np.dstack(c)[...,::-1],[cv2.IMWRITE_PNG_COMPRESSION,9])
def mown(h):      # the mown edges at half a metre, from the outlines themselves
    p=PT[h];st=.25;T,d,r,LL=fr(h);nx,ny=int((p['nx']-1)/st)+1,int((p['ny']-1)/st)+1;up=lambda a,o=0:cv2.resize(a.astype(np.float32),(p['nx']*4,p['ny']*4),interpolation=cv2.INTER_LINEAR)[:ny,:nx]
    m=np.zeros((ny,nx),bool)
    for t in HO[h]['fw']: m|=ras(track(h,t),p['x0'],p['y0'],nx,ny,st)
    keep=cv2.dilate((p['fs']<0).astype('u1'),np.ones((3,3),'u1')); m&=cv2.resize(keep,(nx,ny),interpolation=cv2.INTER_LINEAR)>.5
    G=HO[h]['g'];gc=P(h,G[0],G[1]);ga=np.arctan2(d[1],d[0])-np.radians(G[4]);gp=blob(*gc,G[2]/2,G[3]/2,ga,40+h,.10,G[5]);gm=ras(gp,p['x0'],p['y0'],nx,ny,st);gs=sdf(gm,st);sm=np.zeros_like(m)
    for i,(s,l,r1,r2_,ro,de) in enumerate(HO[h]['sand']): sm|=ras(blob(*P(h,s,l),r1,r2_,np.arctan2(d[1],d[0])-np.radians(ro),h*100+i,.2),p['x0'],p['y0'],nx,ny,st)&(gs>1.6)
    q=[gaussian_filter(sdf(a,st),1.5)[::2,::2] for a in(m,gm,sm)]; p['ol']=dict(g=gp,gc=gc); return q
SDFS={h:mown(h) for h in HL}; say('mown')
if 'module' not in sys.argv:
    for h,p in PT.items():
        png(f'mown-{h}.png',*[E8(-q,24) for q in SDFS[h]]); wr(f'land-{h}.bin',code(cm(p['Z']))+p['sf'].tobytes()+p['ov'].astype('u1').tobytes()+(code(cm(np.where(p['ov'],base(p['X'],p['Y'])-.25,p['Z']))) if p['ov'].any() else b''))
        png(f'kind-{h}.png',E8(-p['ck'],32),(p['ov']*255).astype(np.uint8) if h in(3,8) else np.zeros(p['ov'].shape,'u1'),E8(-p['tb'],12))
    c=[np.full(CX.shape,30.) for _ in range(4)]; best=np.full(CX.shape,1e9)
    for h,p in PT.items():
        i=np.nonzero((CX[0]>=p['x0']+4)&(CX[0]<=p['x0']+p['nx']-5))[0]; j=np.nonzero((CY[:,0]>=p['y0']+4)&(CY[:,0]<=p['y0']+p['ny']-5))[0]; a=(CX[0][i]-p['x0']).astype(int); b=(CY[:,0][j]-p['y0']).astype(int); I=np.ix_(j,i); K=np.ix_(b,a); t=mn[h][K]<best[I]; best[I]=np.where(t,mn[h][K],best[I])
        for q,k in zip(c,('fs','gs','bs','tb')): q[I]=np.where(t,p[k][K],q[I])
    png('mown.png',*[E8(-q,24) for q in c[:3]]); png('kind.png',E8(-crackd(CX,CY),32),np.isin(Ccode,(5,7)).astype('u1')*255,E8(-c[3],12)); wr('land.bin',code(cm(CZ))+Ccode.tobytes())
    fb=b''
    for x0,y0,st,nx,ny,Z in FAR: N=norms(Z,st).reshape(-1,3); X,Y=np.meshgrid(x0+np.arange(nx)*st,y0+np.arange(ny)*st); fb+=code(np.clip(np.round((Z+100)*20),0,65535)); v=np.zeros(Z.size) ; k=np.zeros(Z.shape,np.float32)
    # the mountains' own shade on each other, stepped along the light
    fb=b''; ux,uy=KEY[0]/np.hypot(*KEY[:2]),KEY[1]/np.hypot(*KEY[:2]); tn=KEY[2]/np.hypot(*KEY[:2])
    for x0,y0,st,nx,ny,Z in FAR:
        jj,ii=np.mgrid[0:ny,0:nx]; top=np.full(Z.shape,-99.,np.float32)
        for q in range(1,90): t=q*1.2; top=np.maximum(top,cv2.remap(Z,(ii+ux*t).astype(np.float32),(jj+uy*t).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)-tn*t*st)
        fb+=code(np.clip(np.round((Z+100)*20),0,65535))+(np.clip((Z-top)/st*1.5+.5,0,1)*31+.5).astype(np.uint8).tobytes()
    wr('far.bin',fb); say('maps')
    # the pieces: positions in 16 bits of each piece's box, normals, where on the piece, what it is, the light on it
    buf=[];off=0;chunks=[]
    def add(a):
        global off
        b=np.ascontiguousarray(a).tobytes();b+=b'\0'*(-len(b)%4);buf.append(b);o=off;off+=len(b);return o
    grp={}
    for i,s in enumerate(SH): grp.setdefault(s['name'] if s['name'] not in('wood','stray') else (int(s['c'][0]//620),int(s['c'][1]//620)),[]).append(i)
    for key,L_ in grp.items():
        V=np.concatenate([MS[i][0] for i in L_]);N=np.concatenate([MS[i][1] for i in L_]);UV=np.concatenate([MS[i][2] for i in L_]);A=np.concatenate([MS[i][3] for i in L_]);sz=np.concatenate([np.full(len(MS[i][0]),MS[i][5]) for i in L_]);oo=np.r_[0,np.cumsum([len(MS[i][0]) for i in L_])];F=np.concatenate([MS[i][4]+o for i,o in zip(L_,oo)]); un=np.concatenate([np.full(len(MS[i][0]),(SH[i]['seed']*.37)%1) for i in L_])
        gz_=hz(V[:,0],V[:,1])[0]; low=(V[:,2]<gz_-2.5) if key not in('dish','crust') else np.zeros(len(V),bool); F=F[~low[F].all(1)]; u,inv=np.unique(F,return_inverse=True);F=inv.reshape(-1,3);V,N,UV,A,sz,un=[q[u] for q in(V,N,UV,A,sz,un)]
        sv=sunl(V,N,4,lift=.8); a,gl=soft(V,N,32,lift=.8); o=np.floor(V.min(0)); sc=float((V.max(0)-o).max()/65000); n=len(V)
        if sz.max()/3>327: raise SystemExit('size')
        chunks.append(dict(k=str(key) if isinstance(key,str) else 'wood',n=n,m=len(F),o=o.tolist(),s=sc,p=add(np.round((V-o)/sc).astype(np.uint16).T),b=add(np.round(N*127).astype(np.int8).T),u=add((UV+un[:,None]).astype(np.float32).T),a=add(np.round(np.c_[A[:,0],np.clip(A[:,1]/1.2,0,1),np.clip(sz/330,0,1)**.5,sv]*255).astype(np.uint8).T),l=add(np.round(np.c_[a,np.sqrt(np.clip(gl,0,2)/2)]*255).astype(np.uint8).T),i=add(np.diff(F.ravel(),prepend=0).astype(np.int32))))
    wr('mesh.bin',b''.join(buf)); say('pieces',len(chunks),sum(c['m'] for c in chunks))
    # things that stand in numbers: x, y, z, turn, size, second size, lean x, lean y | kind, light, sky, glow
    buf=[];off=0;head={}
    for kd,L_ in(('pine',PINE),('stone',STONE),('chip',CHIP)):
        a=np.array([list(q)+[0]*(8-len(q)) for q in L_],float); a=a[np.lexsort((a[:,0]//90,a[:,1]//90))]; up=np.zeros((len(a),3));up[:,2]=1; hh=a[:,4]*(.55 if kd=='pine' else .9); P_=a[:,:3]+up*hh[:,None]; sv=sunl(P_,up,8,.05,.1); lo=sunl(a[:,:3]+up*(hh*.35)[:,None],up,8,.05,.1) if kd=='pine' else sv; s_,g_=soft(P_,up,40,.2)
        if kd=='pine': # its own cone is in the light: ask from beside it, on the lit side
            q=P_+np.outer(a[:,4]*.13,KEY); sv=sunl(q,up,8,.05,.1); q=a[:,:3]+up*(a[:,4]*.22)[:,None]+np.outer(a[:,4]*.24,KEY); lo=sunl(q,up,8,.05,.1); s_,g_=soft(q,up,40,.2)
        kind=a[:,5] if kd=='pine' else np.zeros(len(a)); sz2=a[:,4] if kd=='pine' else a[:,5]
        head[kd]=[add(np.c_[(a[:,0]-CX0+400)*15,(a[:,1]-CY0+400)*15,(a[:,2]+40)*100,(a[:,3]%6.28319)*10000,a[:,4]*1000,sz2*1000].round().clip(0,65535).astype(np.uint16).T),len(a),add(np.c_[kind,sv*255,s_*255,np.sqrt(np.clip(g_,0,2)/2)*255,a[:,6]*400+128,a[:,7]*400+128,lo*255].round().clip(0,255).astype(np.uint8).T)]
        if kd=='pine': pickle.dump(a,open('data/pine.pkl','wb'))
    B=add(np.round(np.array([s['B'][::2] for s in SH])*100).astype(np.uint16)); Hh=add(np.round(np.array([s['H'][::2] for s in SH if s['H'].max()>0])*100).astype(np.uint16)); wr('props.bin',b''.join(buf))
    json.dump(dict(chunks=chunks,head=head,B=B,H=Hh),open('data/head.json','w'))
# ---------- the course module
OUT=[];LINES=[];TEES=[]
for h in range(1,10):
    p=PT[h];T,d,r,LL=fr(h);Z=p['Z'];toH=lambda X,Y:[r2((X-T[0])*r[0]+(Y-T[1])*r[1]),r2(-((X-T[0])*d[0]+(Y-T[1])*d[1]))]; zat=lambda q:float(map_coordinates(Z,[[q[1]-p['y0']],[q[0]-p['x0']]],order=1)[0]); base_=p['tees'][0][2]
    gy,gx=np.gradient(Z);sl=np.hypot(gx,gy);sl=np.maximum.reduce([np.roll(sl,(a,b),(0,1)) for a in(-1,0,1) for b in(-1,0,1)]);pins=[p['pin'][:2]]; gc=p['ol']['gc']; cand=np.argwhere((p['gs']<-3.6)&(sl<.026)&(p['bs']>4))
    while len(pins)<4:      # the calmest spots, as far apart as they go
        q=cand[:,::-1]+[p['x0'],p['y0']]; e=np.min([np.hypot(*(q-a).T) for a in pins],0)-140*sl[cand[:,0],cand[:,1]]; pins.append(q[e.argmax()].tolist())
    th=lambda pol,n=1.:[toH(*q) for q in pol]
    gol=th(p['ol']['g']); bks=[]
    for c in find_contours(np.pad(SDFS[h][2],1,constant_values=9),0.):
        q=(c-1)*.5+[p['y0'],p['x0']]
        if len(q)<14: continue
        q=q[::2][:,::-1]; o=th(q[:-1] if np.allclose(q[0],q[-1]) else q); X=[v[0] for v in o];ZZ=[v[1] for v in o]; bks.append(dict(x=r2(np.mean(X)),z=r2(np.mean(ZZ)),rx=r2(np.ptp(X)/2),rz=r2(np.ptp(ZZ)/2),outline=o,keepGround=True,lie='sand'))
    tg=[]
    for q in TG[h]:
        w=P(h,q[1],q[2]); s=p['sf'][int(round(w[1]-p['y0'])),int(round(w[0]-p['x0']))]
        if s!=1: print('  TARGET off the fairway',h,q,s)
        tg.append(dict(name=q[0],x=r2(q[2]),z=r2(-q[1]),**({'bold':True} if len(q)>3 else {})))
    tg.append(dict(name='Green',pin=True,**({'bold':True} if h in GO else {}))); tees=[toH(*t[:2]) for t in p['tees']]; yds=[int(round((LL-s)/.9144)) for s in HO[h]['tees']]; tip=TIPS[h]; tw=P(h,-tip,0); sh,i0,i1,bl=TXT[h]
    main=[P(h,*q[1:3]) for q in TG[h]][:1]; line=[toH(*p['tees'][0][:2])]+[toH(*q) for q in main]+[toH(*pins[0])]
    OUT.append(dict(n=h,name=NAME[h],par=PAR[h-1],shape=sh,idea=[i0,i1],blurb=bl,heading=int(round(np.degrees(np.arctan2(d[0],d[1]))))%360,frame=dict(at=[r2(T[0]),r2(T[1])],base=r2(base_),dir=[round(float(d[0]),6),round(float(d[1]),6)]),
        tees=dict(zip(SETS,tees)),teePads={s:dict(w=8,l=11,h=0) for s in SETS},yards=dict(zip(SETS,yds)),tips=dict(tee=[0,r2(tip)],yards=int(round((LL+tip)/.9144))),line=line,pin=toH(*pins[0]),targets=tg,drops=[],
        green=dict(x=toH(*gc)[0],z=toH(*gc)[1],outline=gol,keepGround=True,apron=2,pins=[toH(*q) for q in pins]),bunkers=bks,voidY=round(-60-base_,1)))
    rt=[[T.tolist(),*[P(h,*q[:2]).tolist() for q in t[0 if t[0]!='w' else 1:]],] if t[0]!='w' else [T.tolist()]+[[float(v) for v in q[:2]] for q in t[1:]] for t in HO[h]['fw']] or [[T.tolist()]]
    LINES.append([[[r2(a),r2(b)] for a,b in t+[list(pins[0])]] for t in rt]); TEES.append([[r2(t[0]),r2(t[1])] for t in p['tees']]+[[r2(tw[0]),r2(tw[1])]])
    print(h,NAME[h],yds,'tips',OUT[-1]['tips']['yards'],'pins',[round(100*float(sl[int(q[1]-p['y0']),int(q[0]-p['x0'])]),1) for q in pins],'sand',len(bks),'base',round(base_,1),flush=True)
print('total',sum(o['yards']['full'] for o in OUT),'tips',sum(o['tips']['yards'] for o in OUT))
HD=json.load(open('data/head.json')); SHJ=[dict(c=[r2(v) for v in s['c']],n=[round(float(v),5) for v in s['n']],a=[round(float(v),5) for v in s['a']],R=s['R'],t=r2(s['t']),name=s['name']) for s in SH]
for c in CR:
    if c[7]: pass
POOLS=[[r2(c[0]),r2(c[1]),r2(max(c[2],c[3])*1.12),r2(float(z0(c[0]))-c[7])] for c in CR if c[7]]+[[r2(POND[0]),r2(POND[1]),110,2.6],[r2(P6[0]),r2(P6[1]),52,r2(F6-1.2)]]
wr('index.bin',json.dumps(dict(map=[CX0,CY0,CNX,CNY,KC],patch=[[p['x0'],p['y0'],p['nx'],p['ny'],int(p['ov'].any())] for p in PT.values()],far=[f[:5] for f in FAR],key=[round(float(v),5) for v in KEY],moon=[round(float(v),5) for v in unit([-1,-.13,.315])],pools=POOLS,shards=SHJ,chunks=HD['chunks'],props=HD['head'],B=HD['B'],Hb=HD['H'],obs=[-452,532,r2(float(hz(-452,532)[0][0]))],lines=LINES,tees=TEES),separators=(',',':'),default=float).encode())
sig=hashlib.sha1(b''.join(open(AS+n,'rb').read() for n in sorted(os.listdir(AS)))).hexdigest()[:12]
C=dict(id='moonfall',name='Moonfall',theme='moon',altFt=500,fixedLight=True,wallSoak=.35,
    blurb='The moon broke apart, and some of it came down in a high mountain valley. That was centuries ago. Heather and pine have grown back round the pieces, and they still glow on the broken side. Play round them, over them, under them and through one.',
    signature=dict(time='night',wind='light',windFrom=250,weather='clear',temp='cool'),voidText=['Into the glow','Ends in the glow'],
    teeSets=[dict(id='full',name='Full',color='#e9eef6',minDrive=260),dict(id='gibbous',name='Gibbous',color='#6fb7f2',minDrive=230),dict(id='half',name='Half',color='#8a78c8',minDrive=200),dict(id='crescent',name='Crescent',color='#d8b45a',minDrive=0)],
    tipsSet=dict(id='eclipse',name='Eclipse',color='#22262e',minDrive=290),files=sig)
J=lambda o:json.dumps(o,separators=(',',':'),ensure_ascii=False)
open(ROOT+'src/course/moonfall.js','w').write('''// Moonfall: nine holes through the pieces of a broken moon, in a high valley at night (course.html?c=moonfall).
// GENERATED by tools/moonfall/bake.py from land.py (the valley, the fallen pieces, the golf laid into them), shards.py and
// words.py: don't edit by hand. Each hole has its own map at 1 m (assets/moonfall/land-N.bin) on one of the whole valley at 4 m,
// read through moon-land.js (what the ball plays on) and drawn by moon-world.js. A hole carries frame (where it stands in the
// valley) and idea (what its sand is for). The tips tee is in the data and switched off: COURSE.tipsSet is not in teeSets, and
// each hole's tips is not in its tees or yards.
import { loadMoon, dressHole } from './moon-land.js';

export const COURSE = %s;
const land = await loadMoon(name => new URL('../../assets/moonfall/' + name, import.meta.url));
Object.defineProperty(COURSE, 'moon3d', { enumerable: false, value: land });
export const HOLES = [
%s
].map(h => dressHole(land, h));
'''%(J(C),',\n'.join('  '+J(o) for o in OUT)))
say('done',sig,round(sum(os.path.getsize(AS+n) for n in os.listdir(AS))/1e6,2),'MB')
