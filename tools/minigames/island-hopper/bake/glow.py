# The Glowwood's surroundings, place first: the oldest tree in the wood came down one winter, and by summer the ring had come up
# where it fell. You are an inch high, it is the middle of the night, and the only lights are the ones that grow. What is
# played on is live (src/minigames/scenes/hop-glow.js); this is the rest. python3 glow.py wide|screen name W H spp
from ih import *
import sys
view,out,W,H,spp=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]);sc=reset();random.seed(5);np.random.seed(5);rg=np.random.default_rng(6);FL=-58.
sc.cycles.diffuse_bounces=3;sc.cycles.sample_clamp_indirect=6
sun((.52,.42,-.62),1.7,(.55,.74,1.),.02);sky((.02,.05,.13),(.015,.045,.075),(.02,.09,.09),.9)
TEAL,VIO,AMB=(.16,1.,.52),(.22,.42,1.),(1.,.52,.16)
def gl(name,col,e):n=N(name);x=n.n('Emission');x.inputs[0].default_value=(*col,1);x.inputs[1].default_value=e;n.l(x.outputs[0],n.out.inputs[0]);return n.m
def capmat(name,c0,c1,glo):
    n=N(name);p=n.pos();a=n.n('Attribute');a.attribute_name='cp';s=n.n('SeparateColor');n.l(a.outputs[0],s.inputs[0]);f=s.outputs[0];c=n.mix(n.ramp(f,.1,.95),c0,c1);c=n.mix(n.ramp(n.noise(.5,5,p),.35,.7),c,n.mix(1,c,(.55,.55,.6),'MULTIPLY'));c=n.mix(n.math('MULTIPLY',s.outputs[1],.8),c,(.34,.27,.19));ms=n.math('MULTIPLY',n.ramp(n.noise(.28,5,p),.55,.66),s.outputs[2]);c=n.mix(ms,c,(.07,.13,.03))
    e=n.math('ADD',n.math('MULTIPLY',n.ramp(f,.94,1.),.30),n.math('MULTIPLY',s.outputs[1],.012));return n.bsdf(c,.36,bump=n.math('ADD',n.math('MULTIPLY',s.outputs[1],1.2),n.math('MULTIPLY',n.noise(3.,5,p),.35)),bs=.7,bd=.25,emit=glo,es=e)
def gillmat(name,glo,e):
    n=N(name);a=n.n('Attribute');a.attribute_name='cp';s=n.n('SeparateColor');n.l(a.outputs[0],s.inputs[0]);return n.bsdf((.5,.5,.45),.6,emit=glo,es=n.math('MULTIPLY',n.math('ADD',n.math('MULTIPLY',s.outputs[1],.9),.12),e))
STN=N('stem');p=STN.pos();q=STN.scale(p,(1.4,1.4,.06));STM=STN.bsdf(STN.mix(STN.ramp(STN.noise(1.,4,q),.35,.65),(.30,.27,.23),(.58,.54,.46)),.6,bump=STN.noise(1.,4,q),bs=.7,bd=.3)
TY=dict(t=(capmat('ct',(.12,.085,.06),(.05,.075,.065),TEAL),gillmat('gt',TEAL,1.25),TEAL),v=(capmat('cv',(.13,.075,.055),(.06,.05,.075),VIO),gillmat('gv',VIO,2.0),VIO),a=(capmat('ca',(.30,.085,.03),(.34,.14,.04),AMB),gillmat('ga',AMB,1.35),AMB))
def shroom(I,ty,rules=True,na=360,nr=60,dome=0.,lit=True,base=None,ng=None):
    x,d,y,r,s=I;g=np.random.default_rng(int(s*1e4));A,F=np.meshgrid(np.linspace(0,2*np.pi,na,endpoint=False),np.linspace(0,1,nr)**.8);Re=r*wob(A,s);X=x+Re*F*np.cos(A);D=d-Re*F*np.sin(A);z=top(X,D,I)[0] if rules else y+dome*r*(1-F**2.2)-.05*r*ss(.8,1,F)
    th=.10*r;ns=int(150*(1 if rules else .5));a_=g.uniform(0,6.28,ns);q_=np.sqrt(g.uniform(.30 if rules else .02,.92,ns));sr=g.gamma(3,.0040,ns)+.004;sp=np.zeros_like(X)
    for a,q,k in zip(a_,q_,sr):dd=np.hypot(F*np.cos(A)-q*np.cos(a),F*np.sin(A)-q*np.sin(a))/k;sp=np.maximum(sp,ss(1.1,.75,dd*(1+.15*np.sin(A*30))))
    if rules and I is ISL['own']:sp=sp*ss(9,15,np.hypot(X,D+3))
    z=z+sp*(.12 if rules else .02*r);V=[np.c_[X.ravel(),D.ravel(),z.ravel()]];cp=[np.c_[F.ravel(),sp.ravel(),ss(.2,.6,F).ravel(),F.ravel()*0+1]]
    o=mesh('cap',np.concatenate(V),(lambda i:np.stack([i,i+na,np.roll(i,-1,1)+na,np.roll(i,-1,1)],-1).reshape(-1,4))(np.arange((nr-1)*na).reshape(-1,na)),TY[ty][0],True);a=o.data.attributes.new('cp','FLOAT_COLOR','POINT');a.data.foreach_set('color',cp[0].astype(np.float32).ravel())
    # underneath: a rolled lip and gills down to the stem
    ng=ng or (110 if rules else 60);n2=ng*4;m2=16;A,F=np.meshgrid(np.linspace(0,2*np.pi,n2,endpoint=False),np.linspace(0,1,m2));Re=r*wob(A,s);rim=(top(x+Re*np.cos(A),d-Re*np.sin(A),I)[0] if rules else y-.05*r);w=np.where(np.arange(n2)%4<2,1,0)[None]*ss(.02,.12,F)*ss(1.,.8,F);R_=Re*(1.0+.012*np.sin(F*20)*(F<.15)-F*.86);Z=rim-th*.55*ss(0,.10,F)-.24*r*F**1.5-w*.055*r;o=mesh('gill',np.c_[(x+R_*np.cos(A)).ravel(),(d-R_*np.sin(A)).ravel(),Z.ravel()],(lambda i:np.stack([i,np.roll(i,-1,1),np.roll(i,-1,1)+n2,i+n2],-1).reshape(-1,4))(np.arange((m2-1)*n2).reshape(-1,n2)),TY[ty][1]);a=o.data.attributes.new('cp','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[F.ravel(),(1-w).ravel(),F.ravel(),F.ravel()*0+1].astype(np.float32).ravel())
    b0=FL if base is None else base;zt=y-.05*r-th*.5-.22*r;bx,bd_=g.normal(0,.35,2)*r;n3=28;P=[]
    for j in range(24):
        u=j/23;c=(x+bx*u*u,d+bd_*u*u,zt+(b0-zt)*u);rr=r*(.15+.02*math.sin(u*9)+.10*ss(.72,1.,u)+.10*ss(.14,0,u));P+=[(c[0]+rr*math.cos(t)*(1+.05*math.sin(5*t+s)),c[1]+rr*math.sin(t)*(1+.05*math.sin(5*t+s)),c[2]) for t in np.linspace(0,2*np.pi,n3,endpoint=False)]
    mesh('stem',P,[(j*n3+i,(j+1)*n3+i,(j+1)*n3+(i+1)%n3,j*n3+(i+1)%n3) for j in range(23) for i in range(n3)],STM,True)
    # a torn skirt on the stem
    zz=zt-.42*r;V=[];K=60
    for j,(k,h) in enumerate(((.17,0),(.27,-.07),(.33,-.18))):V+=[(x+r*k*math.cos(t)*(1+.05*math.sin(9*t)),d+r*k*math.sin(t),zz+r*h+(.03*r*math.sin(t*13+s) if j==2 else 0)) for t in np.linspace(0,2*np.pi,K,endpoint=False)]
    mesh('skirt',V,[(j*K+i,(j+1)*K+i,(j+1)*K+(i+1)%K,j*K+(i+1)%K) for j in range(2) for i in range(K)],STM,True)
    if lit:point((x,d-0*r,zt-.12*r),TY[ty][2],(9e3 if rules else 4e3)*(r/20)**2,r*.25)
# ---- the rest of the ring
for x,d,y,r,t,h in((-84,92,12,17,'v',.5),(96,118,18,19,'t',.45),(-70,60,-20,10,'a',.7),(62,54,-16,9,'a',.8),(-150,176,34,24,'t',.4),(150,190,34,26,'v',.4),(-40,300,24,22,'t',.5),(38,320,36,26,'v',.45),(-110,330,44,28,'a',.5),(108,310,20,20,'a',.6),(-190,320,56,36,'v',.4),(190,350,60,38,'t',.35),(0,390,52,30,'t',.45),(-6,290,-2,12,'a',.7),(70,400,60,30,'a',.5),(-74,420,66,34,'t',.4)):shroom((x,d,y,r,(x*7.3+d)%10),t,False,240,36,h)
# little ones in crowds
for i in range(130):
    d=rg.uniform(24,300);x=rg.uniform(-1,1)*(30+d*.9);r=rg.uniform(1.6,5);shroom((x,d,FL+rg.uniform(6,18),r,rg.uniform(0,10)),'tva'[i%3],False,60,12,rg.uniform(.6,1.1),i%5==0,None,18)
# ---- trunks like towers, their roots over the floor, and the fallen one
BK=N('bark');p=BK.pos();a=BK.img(TEX+'bark_brown_02_d.jpg',p,1/26);wb=BK.n('RGBToBW');BK.l(a,wb.inputs[0]);nz=BK.n('SeparateXYZ');gg=BK.n('NewGeometry');BK.l(gg.outputs['Normal'],nz.inputs[0]);c=BK.mix(.3,hsv(BK,a,.8,1.3),(.16,.12,.09));c=BK.mix(BK.ramp(BK.math('ADD',nz.outputs[2],BK.noise(.06,5,p)),.62,.95),c,(.055,.12,.03));BKM=BK.bsdf(c,.9,bump=wb.outputs[0],bs=1.,bd=3.)
LITE={k:gl('l'+k,c,1.) for k,c in(('t',TEAL),('v',VIO),('a',AMB))}
def trunk(x,d,r,s,h=420):
    na,nr=260,150;A,U=np.meshgrid(np.linspace(0,2*np.pi,na,endpoint=False),np.linspace(0,1,nr)**1.6);z=FL-3+U*h;ro=np.exp(-(z-FL)/(1.3*r));k=5+int(s)%3;R_=r*(1+.55*ro+ro*1.5*np.maximum(0,np.cos(A*k/1+s))**4+.05*np.sin(A*17+s+z*.02)+.035*np.sin(A*31-z*.05))+r*.05*N1(A*r*3,z,r*.7,4);mesh('trunk',np.c_[(x+R_*np.cos(A)).ravel(),(d+R_*np.sin(A)).ravel(),z.ravel()],(lambda i:np.stack([i,np.roll(i,-1,1),np.roll(i,-1,1)+na,i+na],-1).reshape(-1,4))(np.arange((nr-1)*na).reshape(-1,na)),BKM,True)
    for i in range(4): # brackets up the bark
        a=-math.pi/2+rg.normal(0,.8);z=FL+rg.uniform(30,170);q=r*rg.uniform(.10,.24);t='tva'[int(rg.integers(3))];zc=z;V=[];n=22
        for w_,h_ in((0,.10),(.6,.12),(1.,.0),(.6,-.10),(0,-.16)):V+=[(x+math.cos(a)*r*1.02+q*w_*(math.cos(a)*math.sin(u)*1.2-math.sin(a)*math.cos(u)*1.5),d+math.sin(a)*r*1.02+q*w_*(math.sin(a)*math.sin(u)*1.2+math.cos(a)*math.cos(u)*1.5),zc+h_*q*2) for u in np.linspace(0,math.pi,n)]
        f=[(j*n+i_,j*n+i_+1,(j+1)*n+i_+1,(j+1)*n+i_) for j in range(4) for i_ in range(n-1)];mesh('br',V,f[:2*(n-1)],STM,True);mesh('brg',V,f[2*(n-1):],LITE[t],True)

for x,d,r,s in((-196,190,30,1.),(205,215,34,2.6),(-62,470,40,4.),(92,500,46,5.2),(-250,420,60,3.3),(250,470,60,6.1),(10,640,60,7.),(-190,700,70,8.2),(190,760,80,9.),(-420,800,90,2.),(420,860,90,4.4),(-120,40,15,3.)):trunk(x,d,r,s)
# floor, leaf litter, moss
lt=N('litter');p=lt.pos();a=lt.img(TEX+'forest_leaves_02_d.jpg',p,1/70);LTM=lt.bsdf(lt.mix(lt.ramp(lt.noise(.03,5,p),.4,.6),hsv(lt,a,.8,1.2),(.05,.11,.03)),.9,bump=lt.noise(.12,6,p),bs=.8,bd=4.)
xs=np.arange(-900,900,6.);ds=np.arange(-80,1400,6.);X,D=np.meshgrid(xs,ds);Z=FL+7*N1(X,D,120,4)+2.*N2(X,D,22,3);n=len(xs);i=np.arange((len(ds)-1)*n).reshape(-1,n)[:,:-1].ravel();mesh('floor',np.c_[X.ravel(),D.ravel(),Z.ravel()],np.c_[i,i+1,i+n+1,i+n],LTM,True)
fe=each('fern_02',3)
for i in range(150):
    d=rg.uniform(16,420);x=rg.uniform(-1,1)*(40+d);h=rg.uniform(16,46)
    if math.degrees(math.atan2(abs(x),d))<38 and d<262:h=min(h,28)
    instance(fe[i%3],(x,d,FL-1),rg.uniform(0,6),h/fe[i%3]['h'])
for o in fe:o.location=(0,-5000,0)
eye(view);shoot(OUT+out,W,H,spp)
