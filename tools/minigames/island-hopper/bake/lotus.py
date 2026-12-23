# The Lotus Pond's surroundings, place first: a stone tank a temple forgot. The rains filled it, the lotus took it over, and
# every leaf climbed for the light, so they stand at every height over the black water; great carp live under them.
# What is played on is live (src/minigames/scenes/hop-lotus.js): this is everything else, kept out of the cone the next
# leaves can stand in (`free`). python3 lotus.py wide|screen name W H spp
from ih import *
import sys
view,out,W,H,spp=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]);sc=reset();random.seed(5);np.random.seed(5);rg=np.random.default_rng(4);WL=-34.
sc.cycles.max_bounces=7;sc.cycles.transmission_bounces=4;sc.cycles.diffuse_bounces=3
SUN=(-.34,-.86,-.36);sun(SUN,7.5,(1.,.78,.50),.02);sky((.24,.42,.62),(1.10,.92,.66),(.12,.20,.14),.85)
# ---- leaves: wax on top, veins from the navel out, light coming through
def leafmat(name,hue=0.,near=False):
    n=N(name);p=n.pos();a=n.n('Attribute');a.attribute_name='lf';s=n.n('SeparateColor');n.l(a.outputs[0],s.inputs[0]);ve,fr,rn=s.outputs[0],s.outputs[1],s.outputs[2]
    c=n.mix(n.ramp(n.noise(.35,4,p),.3,.7),(.045,.16,.055),(.085,.23,.06));c=n.mix(n.ramp(n.noise(2.6,5,p),.4,.7),c,(.06,.20,.085));c=n.mix(n.math('MULTIPLY',ve,.75),c,(.30,.43,.14));c=n.mix(n.math('MULTIPLY',n.ramp(fr,.90,1.),n.ramp(n.noise(.5,3,p),.45,.6)),c,(.38,.26,.05));c=n.mix(1,c,n.mix(rn,(.8,.95,.9),(1.2,1.1,.8)),'MULTIPLY')
    m=n.bsdf(c,.42,bump=n.math('ADD',n.math('MULTIPLY',ve,.5),n.math('MULTIPLY',n.noise(9. if near else 3.,4,p),.10 if near else .2)),bs=.6,bd=.3);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Sheen Weight'].default_value=.35;b.inputs['Sheen Tint'].default_value=(.6,.85,.9,1);b.inputs['Coat Weight'].default_value=.12
    t=n.n('BsdfTranslucent');n.l(n.mix(1,n.mix(n.math('MULTIPLY',ve,.8),(.42,.72,.06),(.16,.30,.03)),n.mix(rn,(.9,1,.9),(1.1,1,.7)),'MULTIPLY'),t.inputs[0]);x=n.n('MixShader');x.inputs[0].default_value=.42;n.l(b.outputs[0],x.inputs[1]);n.l(t.outputs[0],x.inputs[2]);n.l(x.outputs[0],n.out.inputs[0]);return m
LM=leafmat('leaf');LN=leafmat('leafn',near=True);ST=N('stalk');p_=ST.pos();STM=ST.bsdf(ST.mix(ST.ramp(ST.noise(1.2,4,ST.scale(p_,(1,1,.1))),.35,.65),(.10,.22,.06),(.20,.26,.09)),.55,bump=ST.noise(3.,2,p_),bs=.5,bd=.3)
def leaf(I,mat,na=720,nr=60,cup=1.,rules=True,nv=21,tilt=(0,0),stalk=True):
    x,d,y,r,s=I;g=np.random.default_rng(int(s*1e4));th=np.linspace(0,2*np.pi,na,endpoint=False);fr=np.linspace(0,1,nr)**.85;F,A=np.meshgrid(fr,th,indexing='ij');Re=r*wob(A,s)
    X=x+Re*F*np.cos(A);D=d-Re*F*np.sin(A);z=(top(X,D,I)[0] if rules else y+.0*X)
    # veins: main ribs that fork on the way to the edge
    va=(np.arange(nv)+g.uniform(-.22,.22,nv))*2*np.pi/nv;df=np.abs((A[...,None]-va+np.pi)%(2*np.pi)-np.pi);ve=np.exp(-((df*(F[...,None]*r+.02))/(.06+.20*(1-F[...,None])*r/18))**2).max(-1)*ss(1.02,.2,F)**.5
    for q,k,w in((.45,1,.13),(.68,2,.08)):
        for sg in(-1,1):
            off=sg*np.clip(F-q,0,1)*(.27 if k==1 else .22)*21/nv+(0 if k==1 else 0);base=va if k==1 else np.r_[va+.062*21/nv,va-.062*21/nv];df=np.abs((A[...,None]-off[...,None]-base+np.pi)%(2*np.pi)-np.pi);ve=np.maximum(ve,.75*np.exp(-((df*(F[...,None]*r))/(w*r/18))**2).max(-1)*(F>q))
    ed=ss(.80,1.,F);wv=np.sin(A*7+s*3)*.6+np.sin(A*13+s)*.35+np.sin(A*3+s*5)*.7;z=z+ed*(wv*.055*r*(1 if not rules else .9)-.03*r)*cup+ (0 if rules else (-.10*r*np.exp(-(F/.35)**2)+.16*r*F**2*cup))
    z=z-.10*ve*(r/18)*0+.07*(1-ve)*np.abs(np.sin(A*nv/2))*F*r/18-(.35*np.exp(-(F*r/1.0)**2) if rules else 0)
    if not rules:z=z+(X-x)*tilt[0]+(D-d)*tilt[1]
    v=np.c_[X.ravel(),D.ravel(),z.ravel()];i=np.arange((nr-1)*na).reshape(-1,na);j=np.roll(i,-1,1);f=np.stack([i,i+na,j+na,j],-1).reshape(-1,4);o=mesh('leaf',v,f,mat,True);a=o.data.attributes.new('lf','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[ve.ravel(),F.ravel(),np.full(ve.size,g.random()),np.ones(ve.size)].astype(np.float32).ravel())
    if stalk:
        cz=float(z[0,0]);bx,bd_=x+g.normal(0,.35)*r,d+g.normal(0,.35)*r;P=[(x+(bx-x)*u**1.6,d+(bd_-d)*u**1.6,cz-.02*r-(cz-WL+3)*u) for u in np.linspace(0,1,14)];tube(P,r*.030,STM)
        # prickles
    return o
# ---- the rest of the bed: leaves at every height, buds, flowers, seed heads
PET=N('petal');a=PET.n('Attribute');a.attribute_name='pt';s_=PET.n('SeparateColor');PET.l(a.outputs[0],s_.inputs[0]);c=PET.mix(PET.ramp(s_.outputs[0],.15,1.),(.95,.80,.62),(.88,.16,.34));c=PET.mix(PET.math('MULTIPLY',s_.outputs[1],.35),c,(.62,.06,.22));PM=PET.bsdf(c,.45);b=[q for q in PET.t.nodes if q.type=='BSDF_PRINCIPLED'][0];t=PET.n('BsdfTranslucent');PET.l(PET.mix(.4,c,(1.,.45,.45)),t.inputs[0]);x=PET.n('MixShader');x.inputs[0].default_value=.5;PET.l(b.outputs[0],x.inputs[1]);PET.l(t.outputs[0],x.inputs[2]);PET.l(x.outputs[0],PET.out.inputs[0])
def flower(R_,op,seed):
    """op 0 a bud, 1 full open. petals in whorls, each a cupped spoon with a point"""
    g=np.random.default_rng(seed);V=[];F_=[];C=[];nu,nv=22,13;U,Vv=np.meshgrid(np.linspace(0,1,nu),np.linspace(-1,1,nv),indexing='ij');k=0
    for w,(m,ln,el) in enumerate(((8,1.0,.18),(8,.98,.5),(7,.9,.85),(5,.75,1.15))):
        for i in range(m):
            a=(i+.5*(w%2)+g.uniform(-.1,.1))*2*np.pi/m;e=(1.42-(1.42-el)*op)+g.uniform(-.09,.09);L=R_*ln*g.uniform(.92,1.05);wd=L*.33*np.sin(np.pi*np.minimum(U**.72,1))**.8*(1-.15*U);bend=1.05*(1 if op<.5 else .75);ang=e+bend*(U-.45)*.9*(1 if op>.4 else 1.1)
            du=1/(nu-1);rr=np.cumsum(np.cos(ang)*du,0)*L;zz=np.cumsum(np.sin(ang)*du,0)*L;cup=(Vv**2)*wd*.62;X=rr-cup*np.sin(ang)*(1)+R_*.10;Z=zz+cup*np.cos(ang);Y=Vv*wd*(.95)
            V.append(np.c_[(X*np.cos(a)-Y*np.sin(a)).ravel(),(X*np.sin(a)+Y*np.cos(a)).ravel(),Z.ravel()]);C.append(np.c_[U.ravel(),(np.abs(np.sin(Vv*14))**6*(U>.1)).ravel(),U.ravel()*0,U.ravel()*0+1]);ii=(np.arange((nu-1)*nv).reshape(-1,nv)[:,:-1]).ravel()+k;F_.append(np.c_[ii,ii+1,ii+nv+1,ii+nv]);k+=nu*nv
    o=mesh('flower',np.concatenate(V),np.concatenate(F_).astype(np.int32),PM,True);at=o.data.attributes.new('pt','FLOAT_COLOR','POINT');at.data.foreach_set('color',np.concatenate(C).astype(np.float32).ravel());return o
SEED=flat('seed',(.34,.42,.08),.6);SEEDB=flat('seedb',(.62,.50,.06),.6)
def head(R_,M_):
    b=B();b.lathe(M_,[(R_*.05,-.75*R_),(R_*.30,-.25*R_),(R_*.42,.0),(R_*.40,.05*R_),(0,.06*R_)],28);o=b.obj('head',SEED,True);q=B()
    for i in range(17):r_=R_*.33*math.sqrt((i+.5)/17);a=i*2.4;q.lathe(M_@Matrix.Translation((r_*math.cos(a),r_*math.sin(a),.05*R_)),[(R_*.035,0),(R_*.03,.03*R_),(0,.04*R_)],8)
    q.obj('sd',SEEDB,True)
def bloom(x,d,y,R_,op,seed,lean=0.):
    o=flower(R_,op,seed);o.location=(x,d,y);o.rotation_euler=(lean,lean*.5,seed*1.3)
    if op>.5:head(R_*.62,T(x,d,y+R_*.40));q=[];g=np.random.default_rng(seed);[q.append([(x+R_*.16*math.cos(a),d+R_*.16*math.sin(a),y+R_*.05),(x+R_*w*math.cos(a),d+R_*w*math.sin(a),y+R_*h)]) for a,w,h in zip(g.uniform(0,6.28,150),g.uniform(.28,.42,150),g.uniform(.22,.42,150))];tubes(q,R_*.012,flat('stam',(.95,.62,.10),.6))
    g=np.random.default_rng(seed);bx,by=g.normal(0,6,2);tube([(x+bx*u*u,d+by*u*u,y-(y-WL+3)*u) for u in np.linspace(0,1,12)],R_*.055,STM)
for x,d,y,R_,op,sd,ln in((-62,58,-4,12,1.,3,.1),(-96,150,13,14,.75,8,0),(-76,92,8,8,.02,11,0),(84,112,8,13,.92,5,-.12),(62,60,-10,8,.02,17,0),(118,170,16,14,.7,14,0),(-150,215,20,15,1.,12,.05),(34,300,17,15,1.,9,.1),(-52,330,16,16,1.,19,0),(110,345,24,18,.95,21,0),(-150,360,26,18,.9,23,0),(6,390,22,17,.4,26,0),(-20,285,8,10,.0,27,0),(190,330,26,18,1.,29,0),(74,275,9,9,.03,31,0),(-100,290,14,13,.6,33,0)):bloom(x,d,y,R_,op,sd,ln)
for x,d,y,R_ in((-84,120,16,7),(104,140,17,8),(-34,310,18,9),(66,330,22,9)):head(R_,T(x,d,y)@Matrix.Rotation(.35,4,'X'));tube([(x+3*u*u,d,y-.6*R_-(y-WL+3)*u) for u in np.linspace(0,1,10)],R_*.09,STM)
def free(x,d,r,y): # not in the way of any leaf the rules could send up (island-logic.js: up to 30 degrees either side, 215 m out)
    return y<-25 or d>262+r or math.degrees(math.atan2(abs(x),d))-math.degrees(math.asin(min(1,r*.8/math.hypot(x,d))))>33
n=0;L_=[]
for i in range(9000):
    d=rg.uniform(20,560);x=rg.uniform(-1,1)*(26+d*1.05);r=rg.uniform(9,21)*(1+.0006*d)
    y=WL+rg.uniform(1,17)*(1+d/330.) ; y=min(y,-11+max(0,d-215)*.10+max(0,abs(x)-52-d*.13)*.30)
    y=y if d<250 else y+rg.uniform(0,9)
    if not free(x,d,r,y):
        if rg.random()<.93:continue
        y=WL+rg.uniform(.8,3);r=rg.uniform(4,7.5)
    if any(math.hypot(x-a,d-b)<(r+q)*.66 and abs(y-c)<5 for a,b,c,q in L_):continue
    L_.append((x,d,y,r));leaf((x,d,y,r,rg.uniform(0,10)),LM,240 if d>120 else 420,26 if d>120 else 40,cup=rg.uniform(.3,1.6),rules=False,nv=17 if d>200 else 21,tilt=rg.normal(0,.16,2));n+=1
    if n>190:break
for i in range(90): # and flat on the water
    d=rg.uniform(14,420);x=rg.uniform(-1,1)*(30+d);r=rg.uniform(6,15) if free(x,d,12,-20) else rg.uniform(2.5,6.5);leaf((x,d,WL+.25,r,rg.uniform(0,10)),LM,160,14,cup=.0,rules=True,stalk=False)
# ---- the water, black with leaf mould
wt=N('water');p=wt.pos();m=wt.bsdf((.012,.030,.020),.03,bump=wt.math('ADD',wt.noise(.16,3,p),wt.math('MULTIPLY',wt.noise(.9,3,p),.10)),bs=.10,bd=1.2);m.pass_index=8;g=B();g.quad((-3000,-200,WL),(3000,-200,WL),(3000,3000,WL),(-3000,3000,WL));g.obj('water',m)
# ---- the tank: steps down to the water on the far side, a pavilion, trees beyond
SN=N('stone');p=SN.pos();a=SN.img(TEX+'mossy_rock_d.jpg',p,1/60);SM=SN.bsdf(SN.mix(.4,hsv(SN,a,.7,1.5),(.40,.36,.30)),.9,bump=SN.noise(.05,6,p),bs=.6,bd=5);b=B()
for i in range(16):b.box(T(0,900+i*24+12,WL-4),4200,24,5+i*13)
PV=T(-330,1300,WL+215)@Matrix.Scale(.8,4)
b.box(PV,300,260,26);
for sx in(-1,-.33,.33,1):
    for sy in(-1,1):b.lathe(PV@Matrix.Translation((sx*118,sy*95,26)),[(16,0),(16,10),(11,16),(11,150),(17,160),(17,170)],20)
b.box(PV@Matrix.Translation((0,0,196)),300,260,18)
b.obj('steps',SM);rf=[]
for k,(w,h,z) in enumerate(((230,70,214),(150,60,290),(80,70,350))):
    nn=48;prev=[]
    for q in range(9):
        u=q/8;s=(1-u)**1.7*w+8;zz=z+h*u;prev.append([(s*(1+.10*math.cos(4*t)*-1*(1-u))*math.cos(t),s*(1+.10*math.cos(4*t)*-1*(1-u))*math.sin(t),zz+(1-u)**3*16*max(0,-math.cos(4*t))) for t in np.linspace(0,2*math.pi,nn,endpoint=False)])
    v=[tuple(PV@Vector(p)) for r in prev for p in r];mesh('roof',v,[(r*nn+i,r*nn+(i+1)%nn,(r+1)*nn+(i+1)%nn,(r+1)*nn+i) for r in range(8) for i in range(nn)],flat('tile',(.30,.12,.06),.7),True)
b=B();b.lathe(PV@Matrix.Translation((0,0,415)),[(8,0),(16,12),(6,26),(10,36),(0,70)],20,(1,1,1));b.obj('fin',flat('gold',(.8,.5,.12),.3,1.))
t1=proto(model('tree_small_02'),'tr');t2=proto(model('island_tree_02'),'tr2')
for i in range(46):x=rg.uniform(-1500,1500);o=(t1,t2)[i%2];instance(o,(x,rg.uniform(1250,1500),WL+190+rg.uniform(0,30)),rg.uniform(0,6),rg.uniform(260,480)/o['h'])
for i in range(150):x=rg.uniform(-1700,1700);instance(t2,(x,rg.uniform(1240,1290),WL+196),rg.uniform(0,6),rg.uniform(70,130)/t2['h'])
t1.location=t2.location=(0,-9000,-4000)
eye(view);shoot(OUT+out,W,H,spp)
