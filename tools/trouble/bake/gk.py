from build import *
import time
t0=time.time();random.seed(5);EYE,out,W,H,SPP=args();LO='lo' in sys.argv
sc=reset();L=Land('greenkeeper');sp=L.sp;isl=sp[2];WAT=L.J['water']
L.sights(rim(sp,k=1.12))
# ---- the land: a glacier left a step at each halt, a beck has cut down through them to a tarn; the greens sit on the steps
BECK=np.array([(6,300),(2,262),(1,236),(-9,216),(4,190),(15,178),(16.5,160),(8,144),(3,130),(4,118),(6,108)],float)
bt=np.linspace(0,len(BECK)-1,500);from scipy.interpolate import CubicSpline
bk=CubicSpline(range(len(BECK)),BECK)(bt);from scipy.spatial import cKDTree
KB=cKDTree(bk)
bun=[]
for g in sp:
    R0=math.hypot(g['x'],g['d']);tx,td=-g['x']/R0,-g['d']/R0;sx,sd=-td,tx;s_=1 if g['n']%2 else -1
    if g['i']!=2:
        bun.append((g['x']+tx*g['rd']*1.25+sx*g['rx']*.80*s_,g['d']+td*g['rd']*1.25+sd*g['rx']*.80*s_,g['rx']*.46,g['rd']*.40,g['rot']+.5*s_));bun.append((g['x']-sx*g['rx']*1.36*s_,g['d']-sd*g['rx']*1.36*s_-td*2,g['rx']*.30,g['rd']*.52,g['rot']-.4*s_))
def bdist(x,d):
    m=np.full(x.shape,9.)
    for bx,bd,rx,rd,rt in bun:
        c,n=math.cos(rt),math.sin(rt);dx,dd=x-bx,d-bd;u,v=(dx*c+dd*n)/rx,(-dx*n+dd*c)/rd;a=np.arctan2(v,u);m=np.minimum(m,np.hypot(u,v)/(1+.16*np.sin(3*a+bx)+.09*np.sin(5*a+bd)))
    return m
def fn(x,d):
    y0=L.raw(x,d);e=L.e(x,d);r=np.hypot(x*.6,d);w=ss(1.45,2.7,e)*ss(38,60,r)
    q=y0+3.2*vnoise(x,d,60,3,3);st=8.5;k=np.floor(q/st);f=q/st-k;t=(k+ss(.40,.62,f)*.72+.28*f)*st # steps: flats with a rocky riser
    side=ss(26,60,np.abs(x))*.85+.15;y=y0+(t-q)*w*side*1.15+w*(1.5*vnoise(x,d,26,5,4)+.35*vnoise(x,d,6,6,3))
    slope=ss(.42,.5,f)*(1-ss(.6,.68,f))*w*side;y=y+slope*1.5*vnoise(x*1.0,d,5,8,3)
    b,_=KB.query(np.stack([x,d],-1));cw=ss(1.12,1.7,e);y=y-(3.0*np.exp(-(b/4.2)**2)+1.6*np.exp(-(b/13)**2))*cw*ss(104,118,d)
    far=ss(300,420,d)+ss(230,330,np.abs(x));y=y+np.clip(far,0,1)*(40*vnoise(x,d,210,9,5)+18)
    c=CAP(x,d) if CAP else 1e4;y=np.where(w>.02,np.minimum(y,np.maximum(c-.4,y0)),y)
    bb=bdist(x,d);y=y-1.1*(1-ss(.55,1.0,bb))+.38*np.exp(-((bb-1.18)/.16)**2)*(e>1.12)
    return y
CAP=None
xs=np.arange(-140,140.1,1.);ds=np.arange(5,240,1.);DD,XX=np.meshgrid(ds,xs,indexing='ij');cg=np.minimum(L.cap(XX,DD),400.);from scipy.ndimage import minimum_filter;cg=minimum_filter(cg,3)
def CAP(x,d):return map_coordinates(cg,[d-5,x+140],order=1,mode='constant',cval=400.)
L.fn=fn
if 'ground' in sys.argv:ground(L,-200,200,30,380,lambda x,d:ss(1.02,1.10,L.e(x,d))*ss(200,185,np.abs(x))*ss(380,360,d));sys.exit()
def zones(x,d,y):
    e=L.e(x,d);bb=bdist(x,d);px=.10;G=1-ss(.985,1.015,e);nn_=np.clip(.2*vnoise(x,d,22,14,2),-.3,.3);F=1-ss(1.85+nn_,1.91+nn_,e)
    # a mown way between neighbouring greens
    for a,b in((1,3),(2,3),(3,6),(3,7),(6,10),(7,10),(10,11),(10,12),(4,8),(5,9)):
        p,q=[np.array([sp[i-1]['x'],sp[i-1]['d']]) for i in(a,b)];v=q-p;t=np.clip(((x-p[0])*v[0]+(d-p[1])*v[1])/(v@v),0,1);o=5.5*np.sin(t*3.14);ln=np.hypot(*v);dd=np.hypot(x-p[0]-v[0]*t+v[1]/ln*o,d-p[1]-v[1]*t-v[0]/ln*o);wd=(4.2+.02*d)*(1+.22*np.sin(t*9+a));F=np.maximum(F,1-ss(wd,wd+.35,dd))
    sl=np.hypot(L.raw(x+3,d)-L.raw(x-3,d),L.raw(x,d+3)-L.raw(x,d-3))/6;F=F*np.where(e<1.35,1,1-ss(.40,.50,sl+.05*np.clip(vnoise(x,d,9,77,2),-1,1)));b,_=KB.query(np.stack([x,d],-1));F=F*ss(4.5,5.5,b);col=1-ss(1.24,1.26,e);S=1-ss(.93,.965,bb);return np.stack([G,F,S,col],-1)
n=N('ground');p=n.pos();at=n.n('Attribute');at.attribute_name='w';s=n.n('SeparateColor');n.l(at.outputs[0],s.inputs[0]);G,F,S=s.outputs;C=at.outputs['Alpha']
xyz=n.n('SeparateXYZ');n.l(p,xyz.inputs[0]);tg=n.img(TEX+'leafy_grass_d.jpg',p,1/3.5);tb=bw(n,tg);big=n.noise(.035,4,p);mid=n.noise(.22,5,p)
rough=n.mix(n.ramp(mid,.35,.68),(.040,.092,.016),(.105,.150,.030));rough=n.mix(n.ramp(big,.45,.68),rough,(.140,.150,.045));rough=n.mix(.55,rough,n.mix(1,rough,n.mix(0,tg,(1,1,1)),'MULTIPLY'));rough=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.9,4,p),.58,.7),.7),rough,(.02,.045,.01))
def stripe(ang,wd):
    m=n.math('ADD',n.math('MULTIPLY',xyz.outputs[0],math.cos(ang)),n.math('MULTIPLY',xyz.outputs[1],math.sin(ang)));return n.ramp(n.math('SINE',n.math('MULTIPLY',m,math.pi/wd)),-.25,.25)
fair=n.mix(stripe(.62,5.),(.060,.135,.020),(.092,.178,.030));fair=n.mix(n.ramp(mid,.3,.75),fair,(.085,.145,.026))
col_=n.mix(stripe(.62,5.),(.050,.120,.020),(.066,.145,.026))
gr=n.mix(stripe(-.5,1.9),(.135,.262,.052),(.172,.308,.066));gr=n.mix(n.math('MULTIPLY',n.ramp(big,.4,.7),.35),gr,(.19,.28,.07))
rk=hsv(n,n.mix(.4,n.img(TEX+'rock_face_03_d.jpg',p,1/9),n.img(TEX+'rock_boulder_dry_d.jpg',p,1/5)),.5,.40,.92);rk=n.mix(.35,rk,(.20,.185,.155));rk=n.mix(n.ramp(n.noise(.5,5,p),.52,.64),rk,n.mix(1,rk,(.42,.52,.28),'MULTIPLY'))
steep=n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.7,5,p),.5),.30)),.76,.66)
c=n.mix(F,n.mix(steep,rough,rk),fair);c=n.mix(C,c,col_);c=n.mix(G,c,gr);sand=n.mix(n.ramp(n.noise(1.2,5,p),.3,.7),(.66,.58,.43),(.80,.73,.58));c=n.mix(S,c,sand)
mud=n.ramp(xyz.outputs[2],WAT+.75,WAT+.15);c=n.mix(mud,c,(.10,.085,.055))
h=n.math('ADD',n.math('MULTIPLY',tb,.5),n.math('MULTIPLY',n.noise(1.6,6,p,.65),1.0));fl=n.math('SUBTRACT',1,n.math('MULTIPLY',F,.88));GM=n.bsdf(c,.86,bump=n.math('MULTIPLY',h,fl),bs=.9,bd=.55)
wc=time.time();
if EYE=='screen':polar('close',L,GM,1.3,40,420,900,60,col=zones,ey=0) # the slope under the tee: only the projector's eye sees it
polar('near',L,GM,38,335,1500 if not LO else 700,1500 if not LO else 700,58,col=zones);polar('far',L,GM,333,900,220,500,62,col=lambda x,d,y:np.zeros(x.shape+(4,)));print('land',time.time()-wc)
# distant fells: two more depths
def ridge(f0,base,amp,seed,m):
    X=np.linspace(-1900,1900,500);sk=vnoise(X,X*0,420,seed,6,.55);v=[];
    for k,(u,hh) in enumerate(((0,-.3),(60,.15),(150,.45),(260,.78),(380,1.),(700,.9))):v.append(np.stack([X,f0+u+40*vnoise(X,X*0+u,130,seed+k,3),-40+(base+amp*sk)*hh+18*hh*vnoise(X,X*0+u*3,90,seed+20,5)],1))
    a=np.arange(len(v)*500).reshape(-1,500);mesh('fell',np.concatenate(v),np.stack([a[:-1,:-1],a[:-1,1:],a[1:,1:],a[1:,:-1]],-1).reshape(-1,4),m,True)
fm=N('fell');pp=fm.pos();FM=fm.bsdf(fm.mix(fm.ramp(fm.noise(.012,6,pp),.42,.62),(.07,.105,.035),(.16,.145,.085)),.95,bump=fm.noise(.03,7,pp),bs=.9,bd=14)
ridge(760,150,85,41,FM);ridge(1300,300,130,42,FM)
# ---- water: the tarn, and the beck coming down
wn=N('water');wp=wn.pos();WM=wn.bsdf((.012,.045,.045),.05,bump=wn.noise(1.4,3,wn.scale(wp,(1,.45,1))),bs=.10,bd=.12);mesh('tarn',[(-60,72,WAT),(70,72,WAT),(70,128,WAT),(-60,128,WAT)],[(0,1,2,3)],WM)
wn=N('beck');wp=wn.pos();f_=wn.ramp(wn.noise(1.1,6,wn.scale(wp,(1,.5,.35)),.7),.42,.62);BM=wn.bsdf(wn.mix(f_,(.05,.10,.10),(.80,.88,.90)),wn.mix(f_,(.1,.1,.1),(.7,.7,.7)),bump=wn.noise(3,4,wp),bs=.4,bd=.2)
b=B();yb=np.array(L.h(bk[:,0],bk[:,1]))+.75;yb=np.minimum.accumulate(gf(yb,2));sel=[i for i in range(len(bk)) if bk[i,1]>106]
tn=np.gradient(bk,axis=0);tn/=np.linalg.norm(tn,axis=1,keepdims=True)
for i in sel:
    w=1.7+.5*math.sin(i*.21)
    for q in(-1,-.33,.33,1):b.v.append((bk[i,0]-tn[i,1]*w*q,bk[i,1]+tn[i,0]*w*q,yb[i]-.05*abs(q)))
for i in range(len(sel)-1):
    for q in range(3):k=i*4+q;b.f.append((k,k+1,k+5,k+4));b.c.append((1,1,1))
BM.pass_index=3;b.obj('beck',BM,True)
# ---- trees and stone
BK=flat('bark',(.13,.10,.075),.9);L1=leafmat('leaf1',(.075,.150,.026),(.150,.205,.040));L2=leafmat('leaf2',(.050,.112,.026),(.085,.155,.036));LF=leafmat('fir',(.028,.070,.026),(.052,.102,.034),.15);LH=leafmat('heath',(.045,.080,.018),(.10,.11,.035))
br=[broad(i,(L1,L2)[i%2],BK,9000 if LO else 26000,.05 if LO else .032) for i in range(5)];fr=[fir(i,LF,BK,30,(.15,.19,.13)[i]) for i in range(3)];bs=[bush(i,LH) for i in range(4)];RKM=N('stone');pp=RKM.n('TexCoord').outputs['Object'];RKM=RKM.bsdf(RKM.mix(RKM.ramp(RKM.noise(1.6,5,pp),.45,.6),(.27,.26,.23),(.13,.15,.09)),.9,bump=RKM.noise(4,6,pp),bs=.7,bd=.15);rs=[rockm(i,RKM) for i in range(5)]
hide(br+fr+bs+rs);P=[]
gx_=np.arange(-420,421.);gd_=np.arange(5,520.);GD_,GX_=np.meshgrid(gd_,gx_,indexing='ij');gH=L.h(GX_,GD_);gE=L.e(GX_,GD_);gB=bdist(GX_,GD_);gK=KB.query(np.stack([GX_,GD_],-1))[0];gF=zones(GX_,GD_,None)[...,1];gC=CAP(GX_,GD_)
def at_(g,x,d):return float(g[min(max(int(round(d-5)),0),514),min(max(int(round(x+420)),0),840)])
def ok(x,d,pad):return at_(gE,x,d)>1.75 and at_(gB,x,d)>1.7 and at_(gK,x,d)>4+pad*.3 and at_(gF,x,d)<.05
def hh_(x,d):return at_(gH,x,d)
def isl_free(x,d):return not(abs(x-4)<44 and 262<d<306) and not(abs(x-2)<30 and 215<d<264)
from collections import defaultdict
cell=defaultdict(list);nt=0;random.seed(9)
def far_(x,d,r):
    a,b=int(x//10),int(d//10)
    return all((x-q[0])**2+(d-q[1])**2>(r+q[2])**2 for i in range(-1,2) for j in range(-1,2) for q in cell[a+i,b+j])
XY=[]
for _ in range(26000):
    d=random.uniform(18,430);x=random.uniform(-1,1)*(75+d*.75)
    if math.hypot(x*.6,d)<36 or not isl_free(x,d):continue
    XY.append((x,d))
A=np.array(XY);Yg=L.h(A[:,0],A[:,1]);cp=np.minimum(CAP(A[:,0],A[:,1]),400);cl=vnoise(A[:,0],A[:,1],38,33,3)
for (x,d),y,cc,q in zip(XY,Yg,cp,cl):
    if y<WAT+1 or q<-.15+.5*(abs(x)<45 and d<235):continue
    hh=random.uniform(9,17)*(1.0 if d<250 else 1.15);rad=hh*.30
    if hh>cc-y-.3:hh=cc-y-.3
    if hh<5:
        if hh>1.2 and random.random()<.5 and far_(x,d,1.5) and ok(x,d,1):put(random.choice(bs),x,d,y-.2,min(hh,random.uniform(1.2,2.6)));cell[int(x//10),int(d//10)].append((x,d,.8))
        continue
    # the crown's sides must clear the lines too
    if min(at_(gC,x-rad,d),at_(gC,x+rad,d))<y+hh*.8:continue
    if not far_(x,d,rad*.72) or not ok(x,d,rad):continue
    isf=(y>12 and random.random()<.75) or random.random()<.22
    put(random.choice(fr) if isf else random.choice(br),x,d,y-.25,hh*(1.2 if isf else 1.0),None,random.uniform(.9,1.1));cell[int(x//10),int(d//10)].append((x,d,rad*.72));nt+=1
for _ in range(5200):
    d=random.uniform(40,300);x=random.uniform(-1,1)*(45+d*.6);y=hh_(x,d)
    if y<WAT+.4:continue
    s_=random.uniform(.25,1.1)*(1+d/250)
    if at_(gC,x,d)<y+s_ or not ok(x,d,0) or not far_(x,d,.8):continue
    if random.random()<.72:put(random.choice(bs),x,d,y-.12*s_,s_)
    elif vnoise(np.array([x]),np.array([d]),20,51,2)[0]>.2:put(random.choice(rs),x,d,y-.2*s_,s_*.8,None,.7)
for i in range(6,len(bk),3): # boulders in the beck
    for s_ in(-1,1):
        x,d=bk[i]+np.array([-tn[i,1],tn[i,0]])*s_*random.uniform(1.8,3.6)
        if d>108:q=random.uniform(.4,1.1);put(random.choice(rs),x,d,L.h(x,d)-.1,q,None,.7)
if EYE=='screen':tufts(L,(.055,.115,.022),(.13,.17,.04),15000)
print('trees',nt,time.time()-t0)
# ---- buildings
hs=Houses();fl=B();pl=B()
F_=T(4,290,L.h(4,280)-1.5,-.10);WH=(.86,.83,.76);SL=(.115,.135,.155)
hs.house(F_,58,15,10.5,6.5,WH,SL,fl=3,bay=3.6);
for sx,w in((-23,17),(23,17)):hs.house(F_@Matrix.Translation((sx,-3,0))@Matrix.Rotation(math.pi/2,4,'Z'),20,w,11.5,8.5,WH,SL,fl=3,bay=3.4)
hs.house(F_@Matrix.Translation((2,-6,0)),8,8,25,.01,WH,SL,fl=6,bay=2.8);hs.house(F_@Matrix.Translation((2,-6,25)),9.4,9.4,1,9.5,WH,SL,win=False,hip=True)
pl.lathe(F_@Matrix.Translation((2,-10.15,20.5))@Matrix.Rotation(math.pi/2,4,'X'),[(.001,.0),(2.2,0),(2.4,-.1),(2.4,-.4)],32,(.02,.02,.025));pl.lathe(F_@Matrix.Translation((2,-10.2,20.5))@Matrix.Rotation(math.pi/2,4,'X'),[(.001,.02),(1.95,.02)],32,(.9,.88,.8))
for a,l in((.9,1.1),(-.5,1.6)):pl.box(F_@Matrix.Translation((2,-10.35,20.5))@Matrix.Rotation(a,4,'Y'),.22,.06,l,(.02,.02,.02))
for i in range(13):
    x=-14+i*2.33 # veranda
    pl.box(F_@Matrix.Translation((x,-11,0)),.35,.35,3.6,WH)
hs.house(F_@Matrix.Translation((0,-9.6,3.5)),30,3.4,.3,1.2,WH,SL,win=False)
def hut(x,d,rot,w,dp,h,rc,wc=(.55,.47,.36)):hs.house(T(x,d,min(L.h(x+a,d+b) for a in(-2,2) for b in(-2,2))-.1,rot),w,dp,h,2.3,wc,rc,chim=1)
hut(33,112,-.4,6,4.6,3.2,SL);hut(-33,104,.5,7,4.8,3.1,(.30,.10,.06))
# the Island's stand, tables, bunting; the footbridge
def wof(g,u,v):c,s_=math.cos(g['rot']),math.sin(g['rot']);a,b_=u*g['rx'],v*g['rd'];return g['x']+a*c-b_*s_,g['d']+a*s_+b_*c
ax,ad=wof(isl,1.62,.55);ay=L.h(ax,ad)-.4;F2=T(ax,ad,ay,-.55)
for k in range(5):
    pl.box(F2@Matrix.Translation((0,k*.95,0)),8.4,.95,.5+k*.55,(.40,.41,.42));pl.box(F2@Matrix.Translation((0,k*.95-.1,.62+k*.55)),8.4,.42,.07,(.05,.12,.30) if k%2 else (.72,.72,.70))
for sx in(-1,1):rod(pl,tuple(F2@Vector((sx*4.2,4.4,0))),tuple(F2@Vector((sx*4.2,4.4,6))),.07,(.8,.8,.8));rod(pl,tuple(F2@Vector((sx*4.2,-.4,0))),tuple(F2@Vector((sx*4.2,-.4,4.9))),.06,(.8,.8,.8))
fl.quad(*[tuple(F2@Vector(q)) for q in((-4.7,-1.,4.8),(4.7,-1.,4.8),(4.7,4.8,6.1),(-4.7,4.8,6.1))],(.88,.87,.83))
tx,td=wof(isl,-1.35,.1);ty=L.h(tx,td);pl.box(T(tx,td,ty,.4),2.2,1.0,.95,(.88,.87,.84));pl.lathe(T(tx,td,ty+.95),[(.26,0),(.26,.1),(.08,.18),(.07,.42),(.28,.62),(.36,1.0),(.33,1.2),(.30,1.18),(.05,.7)],20,(.75,.50,.10))
for k in range(12):
    a=k/12*6.283;q=wof(isl,math.cos(a)*1.30,math.sin(a)*1.30);flagpole(pl,fl,*q,L.h(*q),2.7,[(.55,.02,.015),(.80,.55,.03),(.85,.85,.82),(.02,.13,.5)][k%4],.2,ph=k)
a_,b_=np.array([-12.5,92.5]),np.array([-5.0,97.5]);dr=b_-a_;ln=np.hypot(*dr);an=math.atan2(dr[1],dr[0])
for i in range(24):t=(i+.5)/24;q=a_+dr*t;z=WAT+.9+1.1*math.sin(t*math.pi);pl.box(T(*q,z,an),ln/24-.05,1.6,.1,(.34,.25,.16))
for s_ in(-.75,.75):
    pr=[(a_[0]+dr[0]*t-dr[1]/ln*s_,a_[1]+dr[1]*t+dr[0]/ln*s_,WAT+1.9+1.1*math.sin(t*math.pi)) for t in np.linspace(0,1,14)];path(pl,pr,.06,(.34,.25,.16))
    for q in pr[::2]:rod(pl,(q[0],q[1],q[2]-1),q,.05,(.34,.25,.16))
# flags on the greens (as big as today's, so they read from the tee)
for g in sp:
    R0=math.hypot(g['x'],g['d']);tx,td=-g['x']/R0,-g['d']/R0;s_=1 if g['n']%2 else -1;x=g['x']-td*g['rx']*.35*s_-tx*g['rd']*.3;d=g['d']+tx*g['rx']*.35*s_-td*g['rd']*.3;flagpole(pl,fl,x,d,L.h(x,d),max(3.2,R0*.042),(.62,.02,.012) if g['i']==2 else (.85,.56,.02),.15,ph=g['i'])
# dry stone walls up the fell sides
def wall(P):
    P=np.array(P,float);t=np.linspace(0,len(P)-1,int(np.hypot(*np.diff(P,axis=0).T).sum()/.75));q=CubicSpline(range(len(P)),P)(t);y=L.h(q[:,0],q[:,1]);g=np.gradient(q,axis=0)
    for (x,d),yy,(gx,gd) in zip(q,y,g):
        if CAP(np.array([x]),np.array([d]))[0]<yy+1.3 or L.e(np.array([x]),np.array([d]))[0]<1.6:continue
        for k in range(3):kc=random.uniform(.8,1.2);WB.box(T(x+random.uniform(-.1,.1),d,yy-.15+k*.42,math.atan2(gd,gx)+random.uniform(-.1,.1)),.82,.62-.08*k,.42,(.30*kc,.29*kc,.26*kc))
WB=B();wall([(-52,108),(-74,118),(-84,140),(-82,170),(-66,214),(-58,250)]);wall([(56,112),(82,124),(92,152),(80,186),(66,226),(60,256)]);wall([(-84,140),(-110,150),(-135,146)]);wall([(92,152),(120,160),(150,150)])
hs.obj(texmat('render','concrete_floor_worn_001',1/3,.2,2.6,(1,1,1),.35,.85,.15,.03,vc=True),texmat('slate','weathered_brown_planks',1/2.2,.25,2.4,(.9,.9,.9),.35,.6,.5,.05,vc=True),vcmat('trim',.6),glass());pm=vcmat('parts',.55);pl.obj('parts',pm);WB.obj('walls',texmat('drystone','rock_boulder_dry',1/1.5,.4,1.6,(1,1,1),.3,.95,.5,.08,vc=True))
n=N('cloth');at=n.n('Attribute');at.attribute_name='col';t_=n.n('BsdfTranslucent');d_=n.n('BsdfDiffuse');n.l(at.outputs[0],t_.inputs[0]);n.l(at.outputs[0],d_.inputs[0]);m_=n.n('MixShader');m_.inputs[0].default_value=.4;n.l(d_.outputs[0],m_.inputs[1]);n.l(t_.outputs[0],m_.inputs[2]);n.l(m_.outputs[0],n.out.inputs[0]);fl.obj('cloth',n.m)
exec(open(paths.HERE+'gk_barn.py').read())
world(TEX+'kloofendal_48d_partly_cloudy_puresky.exr',float(os.environ.get('ROT','0')),(1,1,1),.85);sun(42,40,(1,.93,.80),3.4,.7)
cam(EYE,0.86)
hitmat();print('built',time.time()-t0);exr(out,W,H,SPP);print('done',time.time()-t0)
