from build import *
import time
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
from scipy.ndimage import minimum_filter
from collections import defaultdict
t0=time.time();random.seed(5);EYE,out,W,H,SPP=args();LO='lo' in sys.argv
sc=reset();L=Land('wildfire');sp=L.sp;WAT=L.J['water'];BC=L.J['beacon'];BC['i']=12
TW=dict(x=1,d=129,rx=17,rd=13,rot=0,y=-23.5)
L.sights(rim(sp,[BC],k=1.05,L=L)+rim([TW],k=1.,L=L)+[(-13,151,-19),(15.5,146,-18),(-20,130,-22),(-17,150,-10)])
# ---- the land: one river sawed the canyon in stages: a high rim, a bench, and the bend the town sits in
RV=np.array([(-150,52),(-104,58),(-66,64),(-38,73),(-22,86),(-10,99),(6,105),(24,108),(38,113),(56,120),(80,121),(106,112),(140,120),(190,112)],float);rv=CubicSpline(range(len(RV)),RV)(np.linspace(0,len(RV)-1,700));KR=cKDTree(rv)
def fn(x,d):
    y0=L.raw(x,d);e=L.e(x,d,[BC]);r=np.hypot(x*.6,d);tw=np.hypot((x-1)/21,(d-129)/17);w=ss(1.3,2.5,e)*ss(38,58,r)*ss(1.,1.5,tw)
    fr_=ss(238,330,d);y1=y0*(1-fr_)+(44+.24*np.abs(x)+16*vnoise(x,d,120,9,3))*fr_
    q=y1+5.*vnoise(x,d,70,3,3)+2.2*vnoise(x,d,19,4,2);st=21.;o=12.;k=np.floor((q+o)/st);f=(q+o)/st-k;t=(k+ss(.40,.47,f)*.50+ss(.53,.60,f)*.34+.16*f)*st-o # flats and cliffs
    hi=ss(-17,-8,y1)*.8+.2;y=y1+(t-q)*w*hi*1.1+w*(1.1*vnoise(x,d,24,5,4)+.35*vnoise(x,d,6,6,3))
    cl=ss(.38,.42,f)*(1-ss(.58,.63,f))*w*hi;y=y+cl*3.4*vnoise(x,d,5,8,3)
    g=np.abs(vnoise(x,d,48,12,2));y=y-w*hi*8*np.exp(-(g/.15)**2)*ss(-14,0,y1) # side gullies
    b,_=KR.query(np.stack([x,d],-1));cw=ss(1.05,1.5,e);riv=WAT-1.4+.9*np.maximum(0,b-4.2)+2.2*np.maximum(0,b-9);y=np.where(cw>.01,y+(np.minimum(y,riv)-y)*cw*ss(40,52,r),y)
    c=CAP(x,d) if CAP else 1e4;return np.where(w>.02,np.minimum(y,np.maximum(c-.4,np.minimum(y0,y))),y)
CAP=None;xs=np.arange(-160,160.1,1.);ds=np.arange(5,240,1.);DD,XX=np.meshgrid(ds,xs,indexing='ij');cg=minimum_filter(np.minimum(L.cap(XX,DD),400.),3)
cg=cg-.35
def CAP(x,d):return map_coordinates(cg,[d-5,x+160],order=1,mode='constant',cval=400.)
L.fn=fn
ROADS=[np.array(p,float) for p in([(-95,118),(-60,122),(-36,128),(-12,131),(14,129),(33,128),(58,116),(76,104),(96,112)],[(-6,131),(-5,148),(-3,160),(-20,180),(-38,190)],[(12,129),(19,104),(13,78),(17,60)],[(-36,128),(-39,108),(-42,96)],[(33,128),(27,138),(30,165),(24,190)],[(58,116),(60,138),(66,148)],[(13,78),(-6,62),(-18,50)])]
rq=np.concatenate([CubicSpline(range(len(p)),p)(np.linspace(0,len(p)-1,len(p)*60)) for p in ROADS]);KD=cKDTree(rq)
if 'ground' in sys.argv:ground(L,-200,200,30,380,lambda x,d:ss(1.02,1.08,L.e(x,d,[BC]))*ss(200,185,np.abs(x))*ss(380,360,d));sys.exit()
def zones(x,d,y):
    e=L.e(x,d,[BC]);rd,_=KD.query(np.stack([x,d],-1));o=.05*np.clip(vnoise(x,d,5,14,2),-1.5,1.5);F=1-ss(.97+o,1.0+o,e);ring=ss(.985+o,1.0+o,e)*(1-ss(1.075+o,1.09+o,e));RD=np.maximum((1-ss(1.35,1.6,rd))*ss(.98,1.02,e),ring*.9);BU=np.zeros_like(x)
    return np.stack([F,RD,BU,np.zeros_like(x)],-1)
n=N('ground');p=n.pos();at=n.n('Attribute');at.attribute_name='w';s=n.n('SeparateColor');n.l(at.outputs[0],s.inputs[0]);F,RD_,BU=s.outputs
xyz=n.n('SeparateXYZ');n.l(p,xyz.inputs[0]);tg=n.img(TEX+'grass_path_2_d.jpg',p,1/4);big=n.noise(.03,4,p);mid=n.noise(.25,6,p)
wild=n.mix(n.ramp(mid,.34,.66),(.115,.092,.038),(.265,.195,.085));wild=n.mix(n.ramp(big,.46,.66),wild,(.105,.115,.040));wild=n.mix(.45,wild,n.mix(1,wild,n.mix(0,hsv(n,tg,.5,.6,2.2),(1,1,1)),'MULTIPLY'))
mead=n.mix(n.ramp(n.noise(.5,5,n.scale(p,(1,.4,1))),.3,.7),(.42,.315,.115),(.56,.44,.185));dirt=n.mix(n.ramp(mid,.3,.7),(.30,.215,.135),(.40,.30,.20))
wb=n.math('ADD',xyz.outputs[2],n.math('MULTIPLY',n.noise(.02,3,p),9));band=n.noise(1,4,n.scale(p,(.004,.004,.42)),.7);v3=n.n('CombineXYZ');n.l(wb,v3.inputs[2]);band=n.noise(.34,3,v3.outputs[0],.7)
rk=n.mix(n.ramp(band,.36,.62),(.52,.255,.125),(.62,.43,.26));rk=n.mix(n.ramp(n.noise(.9,2,v3.outputs[0]),.55,.63),rk,(.30,.15,.085));tr_=n.img(TEX+'rock_face_03_d.jpg',p,1/10);tc=n.img(TEX+'cliff_side_d.jpg',p,1/14);rk=n.mix(.62,rk,hsv(n,n.mix(.5,tr_,tc),.5,.75,1.7));rk=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.35,5,n.scale(p,(1,1,.12))),.55,.72),.55),rk,(.11,.075,.055))
steep=n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.7,5,p),.5),.28)),.80,.70)
c=n.mix(steep,wild,rk);c=n.mix(F,c,mead);c=n.mix(RD_,c,dirt);c=n.mix(n.ramp(xyz.outputs[2],WAT+.9,WAT+.2),c,(.22,.17,.11));c=n.mix(BU,c,n.mix(n.ramp(n.noise(1.5,5,p),.4,.65),(.010,.009,.008),(.055,.048,.042)))
h=n.math('ADD',n.math('MULTIPLY',bw(n,tr_),1.2),n.math('MULTIPLY',n.noise(1.5,7,p,.65),1.1));k_=n.math('SUBTRACT',1,n.math('MULTIPLY',F,.75));GM=n.bsdf(c,.92,bump=n.math('MULTIPLY',h,k_),bs=1,bd=.9)
R_=700 if LO else 1500;
if EYE=='screen':polar('close',L,GM,1.3,40,420,900,60,col=zones,ey=0) # the slope under the tee: only the projector's eye sees it
polar('near',L,GM,38,335,R_,R_,58,col=zones);polar('far',L,GM,333,1000,260,600,62,col=lambda x,d,y:np.zeros(x.shape+(4,)));print('land',time.time()-t0)
def mesa(f0,base,amp,seed): # flat-topped ranges in the smoke
    X=np.linspace(-2200,2200,700);sk=vnoise(X,X*0,500,seed,4,.5);q=np.clip(np.round(sk*1.5)/1.5*.75+.25*sk,-1.2,1.6);v=[]
    for k,(u,hh) in enumerate(((0,-.3),(90,.30),(150,.42),(165,.72),(230,.80),(240,1.),(900,1.))):v.append(np.stack([X,f0+u+60*vnoise(X,X*0+k*0,150,seed+1,3),-40+(base+amp*q)*hh+5*vnoise(X,X*0+u*3,60,seed+20,4)],1))
    a=np.arange(len(v)*700).reshape(-1,700);mesh('mesa',np.concatenate(v),np.stack([a[:-1,:-1],a[:-1,1:],a[1:,1:],a[1:,:-1]],-1).reshape(-1,4),GM,False)
mesa(1050,190,75,5);mesa(1900,360,120,6)
wn=N('water');wp=wn.pos();WM=wn.bsdf((.035,.075,.062),.06,bump=wn.noise(1.2,3,wp),bs=.12,bd=.1);mesh('river',[(-260,38,WAT),(260,38,WAT),(260,128,WAT),(-260,128,WAT)],[(0,1,2,3)],WM)
# ---- trees
BK=flat('bark',(.17,.10,.065),.9);LP=leafmat('pine',(.030,.062,.022),(.065,.100,.034),.15);LS=leafmat('scrub',(.075,.095,.030),(.155,.150,.055));LO_=leafmat('orch',(.070,.135,.028),(.115,.180,.040));LC=leafmat('cott',(.10,.16,.03),(.19,.22,.05))
pn=[fir(i,LP,BK,24,(.17,.14,.20)[i],.18,(.24,.16,.30)[i]) for i in range(3)];bs=[bush(i,LS) for i in range(4)];orch=[broad(20,LO_,BK,5000,.07)];cot=[broad(21+i,LC,BK,9000,.05) for i in range(2)]
RKM=N('stone');pp=RKM.n('TexCoord').outputs['Object'];RKM=RKM.bsdf(RKM.mix(RKM.ramp(RKM.noise(1.6,5,pp),.4,.65),(.44,.29,.17),(.26,.17,.11)),.9,bump=RKM.noise(4,6,pp),bs=.7,bd=.15);rs=[rockm(i,RKM) for i in range(5)];hide(pn+bs+orch+cot+rs)
gx_=np.arange(-460,461.);gd_=np.arange(5,560.);GD_,GX_=np.meshgrid(gd_,gx_,indexing='ij');gH=L.h(GX_,GD_);gE=L.e(GX_,GD_,[BC]);gK=KR.query(np.stack([GX_,GD_],-1))[0];gR=KD.query(np.stack([GX_,GD_],-1))[0];gC=CAP(GX_,GD_);gT=np.hypot((GX_-1)/19,(GD_-129)/15.5);sl_=np.hypot(*np.gradient(gH));gN=vnoise(GX_,GD_,34,41,3)
def at_(g,x,d):return float(g[min(max(int(round(d-5)),0),554),min(max(int(round(x+460)),0),920)])
def hh_(x,d):return at_(gH,x,d)
cell=defaultdict(list);nt=0
def far_(x,d,r):
    a,b=int(x//10),int(d//10);return all((x-q[0])**2+(d-q[1])**2>(r+q[2])**2 for i in range(-1,2) for j in range(-1,2) for q in cell[a+i,b+j])
def add_(x,d,r):cell[int(x//10),int(d//10)].append((x,d,r))
random.seed(9)
for _ in range(42000):
    d=random.uniform(18,540);x=random.uniform(-1,1)*(80+d*.8)
    if abs(x)>450 or math.hypot(x*.6,d)<36 or at_(gE,x,d)<1.25 or at_(gT,x,d)<1.15 or at_(gR,x,d)<3 or at_(gK,x,d)<6 or at_(sl_,x,d)>.85:continue
    y=hh_(x,d);q=at_(gN,x,d)+ss(-16,12,y)*.9
    if y<WAT+1 or random.random()>.06+.62*ss(.1,1.1,q):continue
    hh=random.uniform(9,18);cc=at_(gC,x,d)-y-.3;hh=min(hh,cc);rad=hh*.14
    if hh<5 or min(at_(gC,x-rad,d),at_(gC,x+rad,d))<y+hh*.7 or not far_(x,d,rad*1.15):continue
    put(random.choice(pn),x,d,y-.2,hh,None,random.uniform(.95,1.15));add_(x,d,rad*1.15);nt+=1
for _ in range(14000):
    d=random.uniform(40,330);x=random.uniform(-1,1)*(45+d*.65);y=hh_(x,d);s_=random.uniform(.5,1.7)*(1+d/400)
    if at_(gE,x,d)<1.12 or at_(gT,x,d)<1.1 or at_(gR,x,d)<2.2 or at_(gK,x,d)<4.5 or y<WAT+.4 or at_(gC,x,d)<y+s_ or not far_(x,d,.7) or at_(sl_,x,d)>1.3:continue
    if random.random()<.75:put(random.choice(bs),x,d,y-.12*s_,s_)
    else:put(random.choice(rs),x,d,y-.2*s_,s_*random.uniform(.4,.9),None,.7)
    add_(x,d,s_*.35)
for i in range(0,700,3): # cottonwoods and willows by the river
    x,d=rv[i]+np.random.default_rng(i).uniform(-1,1,2)*8
    if at_(gK,x,d)<4.6 or at_(gE,x,d)<1.3 or d<42 or at_(gR,x,d)<2.5:continue
    y=hh_(x,d);hh=min(random.uniform(4,9),at_(gC,x,d)-y-.2)
    if hh>1.5 and far_(x,d,hh*.2):put(random.choice(cot),x,d,y-.2,hh);add_(x,d,hh*.2)
if EYE=='screen':tufts(L,(.30,.21,.075),(.48,.36,.15),15000)
print('trees',nt,time.time()-t0)
# ---- the town, and the thing that names each sector
hs=Houses();pl=B();fl=B();WL=[(.78,.70,.56),(.70,.60,.46),(.62,.33,.22),(.84,.80,.70),(.52,.56,.55)];RF=[(.30,.105,.065),(.17,.18,.19),(.36,.17,.09),(.22,.20,.18)]
random.seed(4);hc=[]
for row,(oy) in enumerate((-10.5,-5.2,5.2,10.2)):
    for i in range(9):
        x=-14.5+i*3.9+random.uniform(-.5,.5);d=130.5+oy+random.uniform(-.5,.5);
        if math.hypot((x-1)/17.5,(d-129.5)/14)>1 or at_(gR,x,d)<2.3 or at_(gE,x,d)<1.1:continue
        w=random.uniform(3.0,3.7);dp=random.uniform(2.8,3.4);h_=random.choice((2.4,2.5,4.2));hs.house(T(x,d,hh_(x,d)-.3,random.choice((0,math.pi/2))+.06),w,dp,h_+.3,random.uniform(1.3,1.9),WL[(i*3+row)%5],RF[(i+row*2)%4],fl=2 if h_>4 else 1,bay=1.4,over=.25,chim=i%2);hc.append((x,d))
for i in range(60):
    x=random.uniform(-19,21);d=random.uniform(114,145)
    if all((x-a)**2+(d-b)**2>5.6 for a,b in hc) and at_(gR,x,d)>1.9 and at_(gE,x,d)>1.15:put(random.choice(cot),x,d,hh_(x,d)-.1,random.uniform(2.5,4.6));hc.append((x,d))
def church(x,d,rot,k=1):
    M=T(x,d,hh_(x,d)-.3,rot)@Matrix.Scale(k,4);WH=(.90,.88,.82);hs.house(M,12,6.5,5.6,4.2,WH,(.13,.14,.15),bay=2.6,over=.3);Q=M@Matrix.Translation((-7,0,0));hs.house(Q,3.4,3.4,12.5,.01,WH,(.13,.14,.15),fl=3,bay=2);hs.house(Q@Matrix.Translation((0,0,12.5)),3.8,3.8,.4,8.5,WH,(.13,.14,.15),win=False,hip=True,over=.1);v=Q@Vector((0,0,20.8));rod(pl,tuple(v),tuple(v+Vector((0,0,1.6))),.07,(.7,.6,.3));rod(pl,tuple(v+Vector((-.5,0,1.1))),tuple(v+Vector((.5,0,1.1))),.06,(.7,.6,.3))
church(-13,151,-1.25)
def tower(x,d): # the town's water tower
    y=hh_(x,d);[rod(pl,(x+a*1.7,d+b*1.7,y),(x+a*1.1,d+b*1.1,y+9.4),.13,(.42,.44,.46)) for a in(-1,1) for b in(-1,1)]
    for z in(3,6):[rod(pl,(x+a*1.5,d+b*1.5,y+z),(x+c_*1.5,d+e_*1.5,y+z),.06,(.42,.44,.46)) for (a,b),(c_,e_) in(((-1,-1),(1,-1)),((1,-1),(1,1)),((1,1),(-1,1)),((-1,1),(-1,-1)))]
    pl.lathe(T(x,d,y+9.2),[(.01,-1.0),(1.6,-.3),(2.7,.6),(2.75,.8),(2.75,4.0),(2.9,4.05),(.1,5.8),(.01,5.8)],28,(.70,.69,.64));pl.lathe(T(x,d,y+9.2),[(2.77,1.7),(2.79,1.7),(2.79,2.9),(2.77,2.9)],28,(.45,.10,.06));rod(pl,(x,d,y),(x,d,y+9),.22,(.5,.5,.5))
tower(15.5,146)
def wof(g,u,v):c_,s_=math.cos(g['rot']),math.sin(g['rot']);a,b_=u*g['rx'],v*g['rd'];return g['x']+a*c_-b_*s_,g['d']+a*s_+b_*c_
for u in np.arange(-.78,.8,.26): # the Orchard
    for v in np.arange(-.72,.75,.29):
        if .60<math.hypot(u,v)<.93:x,d=wof(sp[3],u,v);put(orch[0],x,d,hh_(x,d)-.1,1.5)
for k,(u,v) in enumerate(((-.4,.2),(.35,.35),(0,-.35))): # picnic tables; cars at the trailhead
    x,d=wof(sp[1],u,v);y=L.h(x,d);M=T(x,d,y,k);pl.box(M@Matrix.Translation((0,0,.72)),1.9,.8,.07,(.45,.28,.14));[pl.box(M@Matrix.Translation((0,s_*.75,.42)),1.9,.28,.06,(.45,.28,.14)) for s_ in(-1,1)];[pl.box(M@Matrix.Translation((a,0,0)),.08,1.5,.72,(.3,.2,.1)) for a in(-.6,.6)]
def car(x,d,rot,col,k=1.):
    M=T(x,d,L.h(x,d),rot)@Matrix.Scale(k,4);pl.box(M@Matrix.Translation((0,0,.35)),4.2,1.75,.55,col);pl.box(M@Matrix.Translation((-.3,0,.9)),2.2,1.6,.55,(.03,.04,.05));pl.box(M@Matrix.Translation((-.3,0,1.42)),2.0,1.5,.06,col);[wheel(pl,M@Matrix.Translation((a,b,.34)),.34,.22,(.4,.4,.4)) for a in(-1.3,1.3) for b in(-.8,.8)]
for i,c_ in enumerate(((.5,.05,.03),(.75,.75,.72),(.05,.12,.25))):x,d=wof(sp[0],-.55+.42*i,.80);car(x,d,1.3,c_)
def ranch(x,d,r):
    M=T(x,d,min(hh_(x+a,d+b) for a in(-4,4) for b in(-3,3))-.2,r);hs.house(M,10,6,3.4,2.6,(.80,.76,.66),(.30,.105,.065),bay=2.4,chim=1);hs.house(M@Matrix.Translation((14,6,1.0)),13,8,5.2,3.8,(.36,.07,.04),(.20,.21,.22),win=False);[pl.lathe(M@Matrix.Translation((23,7,1)),[(1.8,0),(1.8,8.5),(1.5,9.4),(.8,10),(.01,10.2)],20,(.62,.63,.62))]
ranch(58,97,.35)
for k in range(40): # paddock rail
    a,b=[wof(sp[4],math.cos(q)*1.03,math.sin(q)*1.03) for q in(k/40*6.283,(k+1)/40*6.283)];ya,yb_=L.h(*a),L.h(*b);rod(pl,(*a,ya),(*a,ya+1.25),.09,(.50,.40,.28));[rod(pl,(*a,ya+z),(*b,yb_+z),.05,(.50,.40,.28),5) for z in(.6,1.1)]
if True: # the mine on Miner's Spur
    x,d=-56,93;y=hh_(x,d)-.3;WD=(.30,.20,.12);[rod(pl,(x+a*2.6,d+b*1.6,y),(x+a*.8,d+b*.9,y+13),.22,WD) for a in(-1,1) for b in(-1,1)];[rod(pl,(x+a*6,d,y),(x+a*.6,d,y+12.6),.2,WD) for a in(1,)]
    for z in(3.5,7,10):q=1-z/13*.68;[rod(pl,(x-2.6*q,d+b*1.6*q,y+z),(x+2.6*q,d+b*1.6*q,y+z),.12,WD) for b in(-1,1)]
    for b in(-.5,.5):path(pl,[(x+1.25*math.cos(a),d+b,y+13.6+1.25*math.sin(a)) for a in np.linspace(0,6.283,22)],.09,(.12,.11,.10));[rod(pl,(x,d+b,y+13.6),(x+1.25*math.cos(a),d+b,y+13.6+1.25*math.sin(a)),.035,(.12,.11,.10)) for a in np.arange(6)*1.047]
    hs.house(T(x+8,d+2,y,.3),6,4.5,3.8,2.2,(.33,.24,.16),(.34,.17,.09),bay=2.4)
py=[(-49,124),(-79,152),(-101,178),(-124,206)];PT=[]
for x,d in py: # pylons along the Powerline Cut
    y=hh_(x,d)-.3;G_=(.40,.42,.44);r_=math.atan2(26,-26)+math.pi/2;M=T(x,d,y,r_);P=lambda a,b,z:tuple(M@Vector((a,b,z)));hw=lambda z:2.3*(1-z/22)+.35
    for a in(-1,1):
        for b in(-1,1):rod(pl,P(a*hw(0),b*hw(0),0),P(a*hw(21),b*hw(21),21),.12,G_,5)
    for k in range(7):
        z0,z1=k*3,k*3+3
        for a,b,c_,e_ in((-1,-1,1,-1),(1,-1,1,1),(1,1,-1,1),(-1,1,-1,-1)):rod(pl,P(a*hw(z0),b*hw(z0),z0),P(c_*hw(z1),e_*hw(z1),z1),.06,G_,4);rod(pl,P(c_*hw(z0),e_*hw(z0),z0),P(a*hw(z1),b*hw(z1),z1),.06,G_,4)
    q=[]
    for z,w_ in((14,5.4),(17.5,4.4),(20.6,3.2)):
        for a in(-1,1):rod(pl,P(0,0,z+.9),P(a*w_,0,z),.08,G_,5);rod(pl,P(a*w_,0,z),P(a*w_,0,z-1.1),.09,(.25,.13,.08),6);q.append(Vector(P(a*w_,0,z-1.1)))
        rod(pl,P(-w_,0,z),P(w_,0,z),.10,G_,5)
    PT.append(q)
for A_,B__ in zip(PT,PT[1:]):
    for a,b in zip(A_,B__):path(pl,[tuple(a.lerp(b,t)-Vector((0,0,5*4*t*(1-t)*.45))) for t in np.linspace(0,1,12)],.055,(.05,.05,.05),4)
QB=B() # the Quarry's sawn benches behind its floor
for i in range(4):
    for j in range(9-i):x,d=80+i*2.4-j*2.2*.35+i,151+j*2.6-9+i*1.5;k=random.uniform(.8,1.15);QB.box(T(x,d,hh_(80,151)-2+i*2.6,-.35),4.4,2.5,2.6,(.62*k,.52*k,.40*k))
bevel(QB.obj('quarry',texmat('sawn','rock_boulder_dry',1/4,.4,1.5,(1,1,1),.4,.9,.4,.1,vc=True)),.08)
# ---- the beacon and its tanker
b=BC;by=b['y'];pl.lathe(T(b['x'],b['d'],by-.6),[(8.15,-1),(8.15,.68),(8,.72),(.01,.72)],56,(.52,.50,.46))
for r1,r0,c_ in((7.9,5.3,(.92,.90,.86)),(5.3,2.7,(.62,.02,.015)),(2.7,.01,(.92,.90,.86))):pl.lathe(T(b['x'],b['d'],by+.17),[(r1,0),(r0,.001)],56,c_)
mx,md=b['x']+11,b['d']+5;my=hh_(mx,md);[rod(pl,(mx,md,my+i*1.7),(mx,md,my+i*1.7+1.7),.32,(.62,.02,.015) if i%2 else (.88,.87,.83)) for i in range(9)]
M=T(mx,md,my+15,-math.atan2(mx,md+4.5))@Matrix.Rotation(math.pi/2,4,'X')
for r1,r0,c_,z in((5.2,3.6,(.92,.90,.86),0),(3.6,1.9,(.62,.02,.015),.06),(1.9,.8,(.92,.90,.86),.12),(.8,.01,(.62,.02,.015),.18)):pl.lathe(M,[(r1,-.25),(r1,z+.3),(r0,z+.3)],48,c_)
from wf_parts import *
PNT=vcmat('paint',.30,0,.22);
hs.obj(texmat('stucco','concrete_floor_worn_001',1/2.5,.2,2.6,(1,1,1),.4,.85,.15,.03,vc=True),texmat('roof','corrugated_iron_02',1/2.2,.3,2.9,(1,1,1),.35,.6,.6,.06,vc=True),vcmat('trim',.6),glass());pl.obj('parts',vcmat('partm',.55))
exec(open(paths.HERE+'wf_pad.py').read())
# ---- late afternoon through smoke
w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;t=w.node_tree;t.nodes.clear();g=t.nodes.new('ShaderNodeTexCoord');s_=t.nodes.new('ShaderNodeSeparateXYZ');r=t.nodes.new('ShaderNodeValToRGB');bg=t.nodes.new('ShaderNodeBackground');o=t.nodes.new('ShaderNodeOutputWorld');K=t.links.new
K(g.outputs['Generated'],s_.inputs[0]);K(s_.outputs[2],r.inputs[0]);e=r.color_ramp.elements;e[0].position=0;e[0].color=(.98,.66,.36,1);e[1].position=.75;e[1].color=(.36,.40,.46,1);q=e.new(.16);q.color=(.84,.64,.42,1);q=e.new(.36);q.color=(.55,.50,.45,1);K(r.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=.85;K(bg.outputs[0],o.inputs[0])
sun(302,24,(1,.72,.42),4.6,1.2);cam(EYE,0.88)
hitmat();print('built',time.time()-t0);exr(out,W,H,SPP);print('done',time.time()-t0)
