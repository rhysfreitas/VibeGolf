# The autumn temple court. One cause: a spring breaks out of the mountain and its river laid a level fan of gravel between two
# spurs. The monks turned the water into a channel down each side, raked what was left, and set a stone sill across it every
# ten paces to hold the gravel. So: the court (level), the channels under it, stone terraces up both sides, the hall at the
# spring, the pagoda on the spur.
from wl import *
eye,out,W,H,SPP=finish_args();LO=W<900;sc=reset()
XE=RW+1.6 # the court's stone edge; channel XE..XE+2.6; terrace walls beyond
hall_d=158.
def side(x,d): # terraces: how high the ground stands by the distance outside the channel
    s=np.abs(x);w=2.5*vnoise(d*0+np.sign(x)*7,d,34,11,2);q=s-(XE+2.8)-0*w;r1=2.2;r2=r1+3.0
    o=q-14-w;t=np.where(q<0,0,r1+.03*q)+3.2*ss(-.05,.05,o)+np.maximum(0,o)*.20
    o2=q-34-2*w;t=t+np.maximum(0,o2)*.42+7*ss(0,46,o2)*(1+.6*vnoise(x,d,30,21,4));return t
def fn(x,d):
    x=np.asarray(x,float);d=np.asarray(d,float);s=np.abs(x);y=np.where(s<XE,0,np.where(s<XE+2.6,-1.15,side(x,d)))
    back=ss(hall_d+26,hall_d+150,d);y=np.where(s<XE+2.8,0*y+(y if np.ndim(y) else y),y);y=y+back*(58+26*vnoise(x,d,70,31,5)+18*np.clip((np.abs(x+20)-20)/90,0,2))
    y=y+ss(XE+30,XE+130,s)*(16+12*vnoise(x,d,60,33,5))*ss(-20,60,d)
    gap=ss(.115,.15,x/np.maximum(d+8,1))*(1-ss(.235,.29,x/np.maximum(d+8,1)))*ss(hall_d-8,hall_d+16,d);y=np.where(s>XE+2.8,y*(1-gap)+gap*np.minimum(y,2.2),y);return y
class G:h=staticmethod(fn)
# ---- hillsides
n=N('hill');p=n.pos();a=n.img(TEX+'forrest_ground_01_d.jpg',p,1/4);b_=n.img(TEX+'leafy_grass_d.jpg',p,1/4);lf=n.img(TEX+'forest_leaves_03_d.jpg',p,1/3);nn=n.noise(.16,5,p);ms=n.mix(n.noise(.7,4,p),(.055,.085,.018),(.135,.165,.035));c=n.mix(.45,ms,n.mix(1,ms,hsv(n,b_,.5,.6,3.4),'MULTIPLY'));c=n.mix(n.ramp(nn,.46,.60),c,hsv(n,lf,.485,1.25,1.25));c=n.mix(n.ramp(nz(n),.80,.55),c,hsv(n,a,.5,.8,.8));c=n.mix(ao(n,2,.2,.9),n.mix(1,c,(.45,.42,.42),'MULTIPLY'),c);HM=n.bsdf(c,.95,bump=n.math('ADD',bw(n,lf),n.noise(2,5,p)),bs=.8,bd=.12)
q=(420,520) if LO else (900,1100)
for s in(-1,1):
    r=np.concatenate([[XE+2.75],XE+2.8+np.linspace(0,1,q[0]//2)**1.6*230]);dd=np.linspace(-14,430,q[1]);DD,SS_=np.meshgrid(dd,r,indexing='ij');X=s*SS_;Y=fn(X,DD);n_,m_=X.shape;i=np.arange(n_*m_).reshape(n_,m_);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);mesh('side',np.stack([X,DD,Y],-1).reshape(-1,3),f if s>0 else f[:,::-1],HM,True)
xs=np.linspace(-XE-3,XE+3,90);dd=np.linspace(hall_d+17,430,150);DD,X=np.meshgrid(dd,xs,indexing='ij');Y=np.maximum(fn(X,DD),0)+0;i=np.arange(X.size).reshape(X.shape);mesh('back',np.stack([X,DD,Y],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4),HM,True)
clock('land')
# ---- the gravel: raked in long lines down the court, in rings round each island of moss and rock
ISL=[(-12.6,13.5,3.3,2.3,.3),(-7.6,24.5,2.0,1.4,-.2),(13.4,18.5,3.6,2.5,-.35),(15.6,31.0,1.9,1.5,.2),(-16.2,30.5,1.7,1.3,.4)]
def edist(x,d):
    m=np.full(np.shape(x),99.)
    for a,b_,rx,rd,r in ISL:
        c_,s_=math.cos(r),math.sin(r);u=((x-a)*c_+(d-b_)*s_);v=(-(x-a)*s_+(d-b_)*c_);k=np.hypot(u/rx,v/rd)*(1+.10*np.sin(3*np.arctan2(v,u)+a)+.05*np.sin(5*np.arctan2(v,u)));m=np.minimum(m,(k-1)*min(rx,rd))
    return m
def bandz(d): # 1 inside a rung's band
    return np.max([1.*(np.abs(d-r*YD)<YD) for r in RUNGS],0)
def grv(x0,x1,d0,d1,sx,sd,name): # fine near you, coarse far off
    X,D=np.meshgrid(np.arange(x0,x1+sx,sx),np.arange(d0,d1+sd,sd),indexing='xy');e=edist(X,D);ring=ss(2.1,1.7,e)*(e>-.2);pitch=.21;w=np.where(ring>.5,e,X+.0*D);h=np.sin(w/pitch*2*math.pi);b=bandz(D);h=np.where(b>0,np.sin(D/pitch*2*math.pi),h);fade=np.clip(1.5-np.maximum(sx,sd)/pitch*2,0,1)
    Z=.028*h*fade+.010*vnoise(X,D,.30,5,2)*fade;Z=np.where(e<.05,-.05,Z);c=np.stack([np.full(X.shape,b),np.clip(e,0,1),h*.5+.5],-1);i=np.arange(X.size).reshape(X.shape);o=mesh(name,np.stack([X,D,Z],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4),GR,True);A=o.data.attributes.new('w','FLOAT_COLOR','POINT');q=np.ones((X.size,4),np.float32);q[:,:3]=c.reshape(-1,3);A.data.foreach_set('color',q.ravel())
n=N('gravel');p=n.pos();a=n.img(TEX+'clean_pebbles_d.jpg',p,1/.9);b_=n.img(TEX+'gravel_floor_02_d.jpg',p,1/1.6);c=hsv(n,n.mix(.5,a,b_),.5,.30,2.0);c=n.mix(.55,c,(.33,.29,.235));q=n.n('SeparateColor');n.l(at(n,'w'),q.inputs[0]);bd,_,rk=q.outputs[0],q.outputs[1],q.outputs[2];X,D,Y=sep(n,p);wv=n.math('PINGPONG',X,.105);c=n.mix(n.math('MULTIPLY',n.ramp(rk,.55,.05),.42),c,n.mix(1,c,(.55,.51,.47),'MULTIPLY'));c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.10,5,p),.40,.65),.30),c,n.mix(1,c,(.74,.70,.62),'MULTIPLY'));c=n.mix(bd,c,n.mix(1,c,(.40,.415,.43),'MULTIPLY'));GR=n.bsdf(c,.93,bump=bw(n,a),bs=.7,bd=.02)
if LO:grv(-RW,RW,2.1,34,.07,.10,'g1');grv(-RW,RW,34,hall_d-12,.30,.35,'g2')
else:grv(-RW,RW,2.1,20,.030,.034,'g0');grv(-RW,RW,20,42,.042,.10,'g1');grv(-RW,RW,42,hall_d-12,.07,.22,'g2')
clock('gravel')
# ---- stone: sills across at each rung's two edges, the court's kerb, the channels, terrace walls
WALL=texmat('wall','japanese_stone_wall',1/2.6,.75,1.25,(.36,.34,.29),.25,.9,1.,.10);GRAN=texmat('gran','rock_boulder_dry',1/1.1,.28,1.7,(.42,.41,.385),.45,.85,.45,.03,vc=True);st=B()
for s in(-1,1):
    d=-9.
    while d<hall_d+16:l=rg.uniform(1.1,2.1);k=rg.uniform(.75,1.1);st.box(T(s*(RW+.62),d+l/2,-.9,rg.uniform(-.006,.006)),1.25,l*.985,1.02+rg.uniform(-.015,.015),(k,k,k*.98));k2=rg.uniform(.55,.85);st.box(T(s*(XE+2.75),d+l/2,-1.6),.5,l*.985,1.72+rg.uniform(-.1,.12),(k2,k2,k2*.95));d+=l
for r in RUNGS:
    for e in(0,): # one sill, on the number itself; the zone round it is live
        x=-RW
        while x<RW-.05:l=min(rg.uniform(1.0,1.9),RW-x);k=rg.uniform(.50,.72);st.box(T(x+l/2,r*YD,-.3,rg.uniform(-.008,.008)),l*.985,.34,.36+rg.uniform(-.01,.012),(k*.95,k,k*1.02));x+=l
bevel(st.obj('stones',GRAN),.03,1)
for s in(-1,1): # the retaining walls, and a mossy cap on each
    for w,z0,z1 in((XE+2.86,-1.2,2.25),):
        d=np.linspace(-14,hall_d+30,260);v=[];b0=.35
        for q in d:v+=[(s*w,q,z0),(s*(w+b0),q,z1+.05*math.sin(q*1.3))]
        mesh('wall',v,[(2*i,2*i+2,2*i+3,2*i+1)[::s] for i in range(len(d)-1)],WALL)
    d=np.linspace(-14,300,420);w=XE+2.8+14+2.5*vnoise(d*0+s*7,d,34,11,2);v=[]
    for q,x in zip(d,w):v+=[(s*(x-.55),q,2.4),(s*(x+.1),q,fn(np.array([s*(x+.4)]),np.array([q]))[0]+.12)]
    mesh('wall2',v,[(2*i,2*i+2,2*i+3,2*i+1)[::s] for i in range(len(d)-1)],WALL)
wt=N('water');p=wt.pos();wt=kind(wt.bsdf((.012,.030,.022),.04,bump=wt.noise(3,4,wt.scale(p,(2.5,.6,1))),bs=.12,bd=.05),3);[mesh('water',[(s*XE,-14,-.62),(s*(XE+2.7),-14,-.62),(s*(XE+2.7),hall_d+20,-.62),(s*XE,hall_d+20,-.62)],[(0,1,2,3)[::s]],wt) for s in(-1,1)]
# ---- moss islands with scanned rocks
MO=N('moss');p=MO.pos();MO=MO.bsdf(MO.mix(MO.ramp(MO.noise(1.3,6,p,.65),.50,.66),MO.mix(MO.noise(5,5,p),(.035,.060,.010),(.17,.18,.035)),MO.mix(.5,(.16,.115,.06),MO.img(TEX+'forest_leaves_03_d.jpg',p,1/1.6))),.95,bump=MO.noise(18,6,p,.7),bs=1,bd=.10)
RS=model('rock_moss_set_01')+model('rock_moss_set_02');BO=model('boulder_01');FE=model('fern_02');SH=model('shrub_03');GM=model('grass_medium_01')+model('grass_medium_02');print([(o[0].name,round(o[0]['w'],2),round(o[0]['h'],2)) for o in RS+BO+FE+SH+GM])
def rk_(o,x,d,y,w,rot=None,z=1):s=w/o[0]['w'];put(o,x,d,y,s,rot,z)
big=sorted(RS,key=lambda o:-o[0]['w']*o[0]['h'])[:8]+BO
for j,(a,b_,rx,rd,r) in enumerate(ISL):
    m=40;k=12;v=[(a,b_,.30)];c_,s_=math.cos(r),math.sin(r)
    for i in range(k):
        t=(i+1)/k
        for q in range(m):an=q/m*6.283;f=(1.0/(1+.10*math.sin(3*an+a)+.05*math.sin(5*an)))*t*1.03;u,w=rx*f*math.cos(an),rd*f*math.sin(an);v.append((a+u*c_-w*s_,b_+u*s_+w*c_,.32*(1-t**2.4)**.8+.05*math.sin(an*4+t*9)*(1-t)-.02))
    mesh('isl',v,[(0,1+q,1+(q+1)%m) for q in range(m)]+[(1+i*m+q,1+(i+1)*m+q,1+(i+1)*m+(q+1)%m,1+i*m+(q+1)%m) for i in range(k-1) for q in range(m)],MO,True)
    rk_(big[j%len(big)],a-.2*rx,b_+.1,.0,rx*.95,rg.uniform(0,6),1.0);rk_(big[(j+3)%len(big)],a+.5*rx,b_-.25*rd,.05,rx*.55,rg.uniform(0,6),.9);rk_(big[(j+5)%len(big)],a+.15*rx,b_+.5*rd,.05,rx*.5)
    [put(FE[int(rg.integers(len(FE)))],a+rx*.6*math.cos(q),b_+rd*.6*math.sin(q),.18,rg.uniform(.5,.9)) for q in rg.uniform(0,6.28,4)]
clock('islands')
# ---- your step: the veranda of the gate house, cedar boards worn smooth, a stone step, stepping stones off it
CED=texmat('cedar','japanese_cedar_planks',1/1.7,.8,.75,(.20,.105,.052),.45,.38,.35,.012,vc=True);CEDR=texmat('cedar2','dark_wooden_planks',1/1.5,.7,.9,(.14,.075,.042),.4,.6,.5,.03,vc=True);dk=B();fr=B()
for i in range(56):x=-14+i*.5+.25;k=rg.uniform(.75,1.2);dk.box(T(x,-3.3,-.09+rg.uniform(-.004,.004)),.488,8.9,.09,(k,k,k))
fr.box(T(0,1.18,-.25),28.4,.20,.27);fr.box(T(0,-5,-.42),44,12.2,.06,(.12,.10,.09));fr.box(T(0,1.0,-.75),28,.3,.6,(.5,.5,.5));gt=B();[gt.box(T(x,1.72,-.09+rg.uniform(-.008,.008)),.78,.86,.12,(k,k,k)) for x in np.arange(-20,20,.8) for k in [rg.uniform(.8,1.1)]];bevel(gt.obj('kerb',GRAN),.02,1);bevel(dk.obj('deck',CED),.012,2)
sp=B()
for x,d,w,l in((0,1.75,3.2,.75),):sp.box(T(x,d,-.25),w,l,.38,(1,1,1))
bevel(sp.obj('step',GRAN),.05,2);y=2.95
for i in range(16): # stepping stones, sawn and natural by turns, to the first sill
    x=.32*math.sin(i*1.9);r=rg.uniform(.42,.60);m=16;ph=rg.uniform(0,6);pts=[(x+r*1.25*math.cos(a)*(1+.09*math.sin(3*a+ph)+.05*math.sin(5*a)),y+r*math.sin(a)*(1+.09*math.cos(2*a+ph))) for a in np.linspace(0,6.283,m,False)];v=[(a,b_,-.1) for a,b_ in pts]+[(a,b_,.075) for a,b_ in pts]+[(x+(a-x)*.9,y+(b_-y)*.9,.105) for a,b_ in pts];mesh('ss',v,[(i_,(i_+1)%m,m+(i_+1)%m,m+i_) for i_ in range(m)]+[(m+i_,m+(i_+1)%m,2*m+(i_+1)%m,2*m+i_) for i_ in range(m)]+[tuple(range(2*m,3*m))],GRANP:=texmat('granp%d'%i,'rock_boulder_dry',1/1.1,.28,rg.uniform(1.2,1.7),(.36,.36,.34),.45,.8,.4,.03));y+=r*2+rg.uniform(.35,.55)
# ---- lanterns at every rung's ends: granite, a fire box lit
FI=glow('fire',(1,.55,.20),7);LS=texmat('lstone','mossy_rock',1/1.0,.55,1.25,(.36,.36,.32),.35,.92,.7,.03);ls=B();fb=B()
def lantern(x,d,y,k=1.,lit=1):
    M=T(x,d,y,0)@Matrix.Scale(k,4);ls.lathe(M,[(.62,0),(.62,.16),(.50,.24),(.34,.30),(.25,.36),(.22,.9),(.25,.98),(.22,1.05),(.22,1.42),(.30,1.50),(.55,1.68),(.58,1.80),(.40,1.84)],6 if 0 else 24)
    for a in np.arange(4)*1.571+.785:ls.box(M@T(.36*math.cos(a),.36*math.sin(a),1.82,a),.13,.13,.52)
    ls.box(M@T(0,0,1.82),.62,.62,.05);ls.box(M@T(0,0,2.30),.70,.70,.06);v=6;ls.lathe(M@Matrix.Rotation(.52,4,'Z'),[(.86,2.40),(.90,2.46),(.62,2.58),(.30,2.80),(.14,2.90),(.10,2.93),(.17,3.0),(.16,3.12),(.02,3.26)],6)
    if lit:fb.box(M@T(0,0,1.90),.44,.44,.36)
for i,r in enumerate(RUNGS):
    for s in(-1,1):lantern(s*(RW+.62),r*YD,.12,1.0+.004*r)
smooth(ls.obj('lant',LS),35);fb.obj('fires',FI)
# ---- upright boards beside each lantern with the yards
WB=texmat('brd','japanese_cedar_planks',1/1.2,.6,1.1,(.50,.36,.21),.5,.7,.4,.01,vc=True);INK=flat('ink',(.012,.010,.010),.7);GO=glow('gold',(1,.62,.16),2.6);bb=B()
for i,r in enumerate(RUNGS):
    k=1+.0065*r
    for s in(-1,1):
        x=s*(RW-1.7-.0*k);d=r*YD+BAND+.75
        if i>=0:
            w,h=1.55*k,1.05*k;bb.box(T(x,d,.42*k),w,.08,h);bb.box(T(x,d,.42*k+h),w*1.14,.26,.07*k,(.45,.4,.38));[bb.box(T(x+q*w*.40,d+.04,0),.10*k,.10,.45*k,(.5,.45,.4)) for q in(-1,1)];numeral(r,x,d-.05,.42*k+h*.17,h*.68,INK,True,.01)
bevel(bb.obj('boards',WB),.012,1)
clock('stonework')
# ---- vermilion gate, the hall over the spring, the pagoda on the spur, a bell tower
VER=vcmat('verm2',.42,0,.45);PLA=texmat('pla','plastered_wall',1/3,.4,1.7,(.80,.74,.62),.6,.9,.2,.01);TM=tilemat('tiles',(.045,.052,.060),(.10,.108,.115));ed=B();RF=Roofs(TM,ed);vm=B();pl=B();gd=B();lit=B();R1=(.56,.050,.016);BK=(.030,.026,.026)
def torii(d,y,k,w):
    for s in(-1,1):vm.lathe(T(s*w,d,y),[(.62*k,0),(.58*k,1.0*k),(.50*k,11.2*k)],24,R1);vm.lathe(T(s*w,d,y),[(.80*k,0),(.80*k,1.1*k),(.62*k,1.2*k)],24,BK)
    vm.box(T(0,d,y+8.3*k),w*2+3.6*k,.42*k,.95*k,R1);vm.box(T(0,d,y+9.2*k),1.3*k,.3*k,1.9*k,(.10,.07,.05));n_=26
    for j in range(n_): # the top beam curves up at its ends
        u0,u1=(-1+2*j/n_),(-1+2*(j+1)/n_);W_=w+3.0*k;f=lambda u:y+11.2*k+1.05*k*abs(u)**3;m=(u0+u1)/2;an=math.atan2(f(u1)-f(u0),(u1-u0)*W_);M=T(m*W_,d,f(m))@Matrix.Rotation(-an,4,'Y');vm.box(M,(u1-u0)*W_*1.03,.62*k,.62*k,R1);vm.box(M@T(0,0,.6*k),(u1-u0)*W_*1.03,.86*k,.40*k,BK)
torii(131,0,.80,14.8)
def shrine(M,w,d,h,bays,rw,rd,rh,lift,wall=True,glowk=1): # posts, white walls, lattice doors lit from inside, brackets, roof
    for i in range(bays+1):
        x=-w/2+w*i/bays
        for y in(-d/2,d/2):vm.lathe(M@T(x,y,0),[(.34,0),(.34,h)],14,R1);[vm.box(M@T(x,y,h+q*.38),1.0+q*.75,1.0+q*.75,.26,R1) for q in range(3)]
    vm.box(M@T(0,-d/2,h-.55),w+1,.34,.42,R1);vm.box(M@T(0,-d/2,.0),w+1,.4,.35,R1);vm.box(M@T(0,-d/2,h*.72),w,.28,.28,R1)
    pl.box(M@T(0,0,.1),w-.5,d-.6,h)
    for i in range(bays):
        x=-w/2+w*(i+.5)/bays;b_=w/bays-.8
        if abs(i-(bays-1)/2)<bays*.36:
            lit.box(M@T(x,-d/2+.22,.35),b_,.06,h*.72-.35,(1,1,1));[fr.box(M@T(x-b_/2+b_*q/7,-d/2+.16,.35),.10,.07,h*.72-.35,(.35,.3,.28)) for q in range(8)];[fr.box(M@T(x,-d/2+.15,.35+(h*.72-.35)*q/6),b_,.07,.10,(.35,.3,.28)) for q in range(7)]
    RF.roof(M@T(0,0,h+1.05),rw,rd,rh,lift)
YH=2.6;hb=B();[hb.box(T(0,hall_d+3+q*.0,q*.52),62-q*2.0,33-q*2.0,.54,(.8-.03*(q%2),)*3) for q in range(5)];[hb.box(T(0,hall_d-15.2+q*.62,0),15,.64,.17*(q+1)*.98+.02,(1,1,.97)) for q in range(15)];bevel(hb.obj('podium',GRAN),.04,1)
shrine(T(0,hall_d+3,YH),36,15,5.0,9,46,26,6.9,1.6);gd.lathe(T(0,hall_d-9.5,YH),[(.9,0),(1.15,.9),(1.0,1.3),(.7,1.4),(.75,1.5)],20)
for s in(-1,):shrine(T(s*39,hall_d+8,YH+.2),17,10,4.4,5,24,17,5.2,1.1)
px,pd=-54.,176.;py=fn(np.array([px]),np.array([pd]))[0]-.5;hb2=B();hb2.box(T(px,pd,py-3),15,15,4.2);hb2.obj('pp',GRAN);py+=1.2
for f in range(5):w=8.6-f*1.05;M=T(px,pd,py+f*5.0);shrine(M,w,w,3.0,3,w*1.95,w*1.95,1.75 if f<4 else 3.4,.8);[vm.box(M@T(q*(w/2+1.0) if ax==0 else 0,q*(w/2+1.0) if ax else 0,.55),.14 if ax==0 else w+2,.14 if ax else w+2,.14,R1) for q in(-1,1) for ax in(0,1)]
gd.lathe(T(px,pd,py+5*5+2.4),[(.7,0),(.7,.6),(.2,.8),(.16,8.2),(.02,8.8)],14);[gd.lathe(T(px,pd,py+5*5+4+q*.62),[(.16,0),(.85-.06*q,.05),(.85-.06*q,.16),(.16,.2)],20) for q in range(8)]
smooth(vm.obj('verm',VER),35);pl.obj('plaster',PLA);bevel(fr.obj('frames',CEDR),.01,1);smooth(ed.obj('eaves',vcmat('eave',.6,0,.3)),40);smooth(gd.obj('gilt',flat('gilt',(.62,.38,.10),.30,.95)),40);lit.obj('shoji',glow('shoji',(1,.62,.30),1.7));clock('halls')
# little red bridges over the channel by the third rung, both sides
bg=B()
for s in(-1,1):
    for j in range(13):
        t=j/12;x=s*(XE-1.1+4.9*t);z=.15+.75*math.sin(t*math.pi);bg.box(T(x,63.5*YD,z),.42,2.3,.10,(.30,.15,.08))
        for q in(-1.15,1.15):
            if j%3==0:bg.box(T(x,63.5*YD+q,z),.15,.15,1.05,R1)
    for q in(-1.15,1.15):path(bg,[(s*(XE-1.1+4.9*t),63.5*YD+q,1.05+.75*math.sin(t*math.pi)) for t in np.linspace(0,1,13)],.07,R1,8)
bg.obj('bridges',VER)
# ---- the snow peak far off, over the right-hand spur
def cone(cx,cd,R_,h):
    A,Rr=np.meshgrid(np.linspace(0,6.283,260),np.linspace(0,1,120));z=h*((1-Rr)**1.75*.75+(1-Rr)*.25);z=z*(1+.0*A)-h*.05*np.abs(vnoise(A*9,Rr*2,1.2,71,4))*(Rr*(1-Rr)*4);z=np.where(Rr<.045,h*.90+0*z,z);z=np.minimum(z,h*.90+h*.012*np.sin(A*5));X=cx+R_*Rr*np.cos(A);D=cd+R_*Rr*np.sin(A);i=np.arange(A.size).reshape(A.shape);n=N('fuji');p=n.pos();_,_,Y=sep(n,p);g=n.math('ADD',Y,n.math('MULTIPLY',n.noise(.0035,7,n.scale(p,(1,1,.25)),.62),h*.75));c=n.mix(n.ramp(g,h*.86,h*.98),(.10,.13,.20),(.92,.93,1.0));mesh('fuji',np.stack([X,D,z],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)[:,::-1],n.bsdf(c,.9),True)
cone(2950,16500,4300,1330)
# ---- trees
BARK=texmat('bark','japanese_zelkova_bark',1/1.2,.6,.8,(.10,.075,.06),.5,.95,.8,.03);RED=lmat('red',[(.50,.018,.008),(.62,.045,.010),(.72,.11,.012),(.40,.012,.012),(.78,.20,.018)]);YEL=lmat('yel',[(.80,.36,.025),(.86,.48,.04),(.78,.24,.02)]);GRN=lmat('grn',[(.055,.11,.016),(.09,.14,.02),(.16,.18,.025)],.3)
q=9000 if LO else 26000;mr=[maple(i,RED,BARK,q,.040) for i in range(4)];my=[maple(10+i,YEL,BARK,q,.040,.42) for i in range(2)];mg=[maple(20+i,GRN,BARK,q,.036,.46) for i in range(2)];CB=texmat('cbark','japanese_cedar_bark' if os.path.exists(TEX+'japanese_cedar_bark_d.jpg') else 'japanese_zelkova_bark',1,.7,.8);fr_=[fir(40+i,leafmat('ced%d'%i,(.012,.035,.014),(.035,.062,.018),.1),CB,30,.15,.30,.16) for i in range(3)];hide(mr+my+mg+fr_)
def tree(x,d,s,kind=None):
    k=rg.random();m=mr if k<.58 else my if k<.80 else mg;m=kind or m;put(m[int(rg.integers(len(m)))],x,d,fn(np.array([x]),np.array([d]))[0]-.1,s,rg.uniform(0,6.28))
# the front row leans out over the channel, spaced by eye
for s,L_ in((-1,[(9,7.0,1),(30,7.6,0),(38,6.8,1),(46,8.2,0),(59,7.4,0),(72,8.6,1),(85,8,0),(99,9,0),(113,9,1),(127,9.6,0)]),(1,[(12,7.2,0),(31,6.8,1),(42,7.9,0),(51,7.2,0),(66,8.4,1),(79,8.3,0),(92,8.8,0),(106,9.2,1)])):
    for d,h,y in L_:tree(s*(XE+5.0+rg.uniform(-.4,1.6)),d,h,(my if y else mr))
for s,d,h,m in((-1,21.5,7.8,mr[1]),(1,23.5,7.2,mr[2])): # two old ones lean over the court's edge, one each side
    for o in m:q=instance(o,(s*(XE+3.4),d,2.0),1.2*s,(h*1.12,h*1.12,h*.92));q.rotation_euler=(rg.uniform(-.05,.05),-s*.26,1.2*s)
acc=[]
for i in range(5200):
    s=-1 if i%2 else 1;u=rg.random()**1.5*190;x=s*(XE+9+u);d=rg.uniform(-8,330)
    if d>hall_d-14 and abs(x)<54 and d<hall_d+30:continue
    if abs(x-px)<13 and abs(d-pd)<14 or (abs(x-px)<9+0*u and 130<d<pd):continue
    if abs(abs(x)-(XE+16.8))<2.2:continue
    if .10<x/(d+8)<.25 and d>104:continue
    if any((x-a)**2+(d-b_)**2<g for a,b_,g in acc[-900:]):continue
    ced=rg.random()<ss(24,90,u)*.55+.05;acc.append((x,d,16 if ced else 27))
    if ced:put(fr_[i%3],x,d,fn(np.array([x]),np.array([d]))[0]-.3,rg.uniform(13,22),rg.uniform(0,6))
    else:tree(x,d,rg.uniform(7,11.5))
for i in range(900):
    x=rg.uniform(-120,120);d=rg.uniform(hall_d+30,420)
    if .10<x/(d+8)<.25:continue
    if any((x-a)**2+(d-b_)**2<g for a,b_,g in acc[-500:]):continue
    acc.append((x,d,24));y=fn(np.array([x]),np.array([d]))[0];(put(fr_[i%3],x,d,y-.3,rg.uniform(14,24)) if rg.random()<.45 else tree(x,d,rg.uniform(8,12)))
clock(f'trees {len(acc)}')
# clipped azaleas, ferns and grasses on the first terrace and along the walls' tops
AZ=leafmat('aza',(.05,.085,.018),(.11,.13,.03),.25);az=[bush(i,AZ,9000,.05) for i in range(3)];hide(az)
for s in(-1,1):
    d=2.
    while d<hall_d-10:put(az[int(rg.integers(3))],s*(XE+3.9+rg.uniform(0,.7)),d,2.15,rg.uniform(.7,1.25),None,.8);d+=rg.uniform(1.6,4.6)
    for i in range(420):x=s*(XE+3.1+rg.random()**1.6*12);d=rg.uniform(1,120);put((FE if i%3==0 else GM)[int(rg.integers(len(FE if i%3==0 else GM)))],x,d,fn(np.array([x]),np.array([d]))[0]-.03,rg.uniform(.8,1.5))
    for i in range(46):x=s*(XE+rg.uniform(.15,2.4));rk_(RS[int(rg.integers(len(RS)))],x,rg.uniform(3,140),-.98,rg.uniform(.6,1.7))
# ---- fallen leaves: on the gravel under the trees' reach, drifted at the kerbs, in the water, a few on the boards
def leaves(name,n_,fx,sz=.075):
    x,d,z=fx(n_);m=len(x);a=rg.uniform(0,6.28,m);s=rg.uniform(.6,1.25,m)*sz;V=[];pr=[(0,-1),(.30,-.42),(.95,-.35),(.42,.05),(.62,.80),(0,.38),(-.62,.80),(-.42,.05),(-.95,-.35),(-.30,-.42)];pr=np.array(pr);t1,t2=rg.normal(0,.28,(2,m));C=np.stack([x,d,z],1)
    u=pr[None,:,0]*np.cos(a)[:,None]-pr[None,:,1]*np.sin(a)[:,None];w=pr[None,:,0]*np.sin(a)[:,None]+pr[None,:,1]*np.cos(a)[:,None];zz=(u*t1[:,None]+w*t2[:,None])*s[:,None]+np.abs(pr[None,:,0])*s[:,None]*.25;V=np.stack([x[:,None]+u*s[:,None],d[:,None]+w*s[:,None],z[:,None]+np.maximum(zz,-.0)+.012],-1).reshape(-1,3);pal=np.array([(.55,.022,.008),(.66,.075,.010),(.76,.17,.015),(.80,.36,.03),(.38,.018,.012),(.42,.13,.03)]);mesh(name,V,np.arange(10*m).reshape(m,10),LF,col=pal[rg.integers(0,6,m)]*rg.uniform(.7,1.15,m)[:,None])
n=N('leaf');p_=n.n('BsdfPrincipled');n.l(at(n),p_.inputs['Base Color']);p_.inputs['Roughness'].default_value=.55;t_=n.n('BsdfTranslucent');n.l(at(n),t_.inputs[0]);m_=n.n('MixShader');m_.inputs[0].default_value=.3;n.l(p_.outputs[0],m_.inputs[1]);n.l(t_.outputs[0],m_.inputs[2]);n.l(m_.outputs[0],n.out.inputs[0]);LF=n.m
def f1(k):x=np.sign(rg.uniform(-1,1,k))*(RW-np.abs(rg.normal(0,1,k))**1.5*4.2);d=rg.uniform(2,130,k);q=(np.abs(x)<RW)&((vnoise(x,d,3.5,81,3)>-.2)|(np.abs(x)>RW-1.2));return x[q],d[q],np.where(edist(x,d)[q]<0,.25,.03)
def f2(k):x=rg.uniform(-RW,RW,k);d=2+rg.random(k)**1.3*110;q=vnoise(x,d,5,82,3)>.55;return x[q],d[q],np.where(edist(x,d)[q]<0,.25,.03)
def f3(k):x=np.sign(rg.uniform(-1,1,k))*rg.uniform(XE,XE+2.6,k);d=rg.uniform(0,120,k);q=vnoise(x*2,d,2.5,83,3)>.1;return x[q],d[q],x[q]*0-.615
def f4(k):x=np.sign(rg.uniform(-1,1,k))*rg.uniform(RW,RW+1.2,k);return x,rg.uniform(0,120,k),x*0+.12
def f5(k):x=rg.uniform(-7,7,k);return x,rg.uniform(-2.5,1.2,k),x*0+.005
K_=.4 if LO else 1;leaves('l1',int(30000*K_),f1,.085);leaves('l2',int(26000*K_),f2,.08);leaves('l3',int(16000*K_),f3,.09);leaves('l4',int(5000*K_),f4,.09);leaves('l5',70,f5,.07);clock('leaves')
sv=sun(float(os.environ.get('AZ','241')),float(os.environ.get('EL','35')),(1,.83,.60),6.0,.6);world(TEX+'evening_road_01_puresky.exr',float(os.environ.get('ROT','60')),(1,.98,.98),float(os.environ.get('SKY','.55')));wcam(eye);exr(out,W,H,SPP);clock('done')
