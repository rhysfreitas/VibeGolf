# The airfield at sunrise. One cause: a river swung away across the valley and left its old bed: a dead-level bench of
# gravel with a slack channel down one side. In the war the flattest ground for miles got a runway, slab by slab; the old
# channel holds the morning mist, the woods stand on the banks the river cut, and the balloon people use the far end now.
from wl import *
eye,out,W,H,SPP=finish_args();LO=W<900;sc=reset();E_=os.environ.get
RY=262. # the runway's far end
def fn(x,d): # level bench; the old channel left; the river's new bed at the far end; cut banks and hills round it
    x=np.asarray(x,float);d=np.asarray(d,float);y=.05*vnoise(x,d,22,3,3)-.06-.6*ss(RW+.5,RW-.8,np.abs(x))*(d<RY+4)
    cx=-92+26*np.sin(d/88+.6);y=y-2.4*np.exp(-((x-cx)/15)**2)*ss(20,70,d)
    far=ss(330,372,d)-ss(420,452,d);y=y-3.2*far
    w=np.hypot(np.maximum(np.abs(x+6)-128-22*vnoise(d*0+np.sign(x)*9,d,120,12,2),0),np.maximum(d-452-30*vnoise(x,d*0,140,13,2),0))
    y=y+15*ss(0,42,w)+.105*np.maximum(w-20,0)*(1+.55*vnoise(x,d,230,14,5))+10*ss(60,200,w)*vnoise(x,d,110,15,5);return y
class G:h=staticmethod(fn)
h1=lambda x,d:float(fn(np.array([float(x)]),np.array([float(d)]))[0])
# ---- the ground: mown verge, rough meadow, wet green in the channel, woods' floor on the banks
n=N('grass');p=n.pos();a=n.img(TEX+'leafy_grass_d.jpg',p,1/3.1);b_=n.img(TEX+'aerial_grass_rock_d.jpg',p,1/17);X,D,Y=sep(n,p)
c=n.mix(.5,hsv(n,a,.50,.80,1.5),n.mix(1,hsv(n,a,.5,.4,2.4),(.17,.25,.055),'MULTIPLY'));c=n.mix(n.ramp(n.noise(.05,5,p),.42,.62),c,n.mix(1,c,(1.18,1.05,.70),'MULTIPLY'))
mow=n.math('PINGPONG',X,3.2);c=n.mix(n.math('MULTIPLY',n.ramp(mow,1.2,1.9),.28),c,n.mix(1,c,(1.30,1.28,1.15),'MULTIPLY'));c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.35,6,p,.7),.55,.72),.32),c,(.13,.13,.045));c=n.mix(n.ramp(Y,-.5,-1.6),c,(.055,.075,.02));c=n.mix(n.math('MULTIPLY',n.ramp(Y,3,16),.75),c,n.mix(n.noise(.02,5,p),(.035,.070,.018),(.10,.135,.035)))
HM=n.bsdf(c,.9,bump=n.math('ADD',bw(n,a),n.noise(3,5,p)),bs=.8,bd=.08)
q=(330,300) if LO else (760,620);polar('land',G,HM,5,1500,q[0],q[1],64,ey=-8);clock('land')
wt=N('water');p=wt.pos();wm=wt.bsdf((.02,.035,.04),.05,bump=wt.noise(1.2,4,wt.scale(p,(.4,1.6,1))),bs=.10,bd=.05);mesh('river',[(-330,300,-1.9),(330,300,-1.9),(330,470,-1.9),(-330,470,-1.9)],[(0,1,2,3)],wm);mesh('slack',[(-150,20,-1.35),(-50,20,-1.35),(-50,330,-1.35),(-150,330,-1.35)],[(0,1,2,3)],wm)
# ---- the runway: slabs six across, poured one by one, patched and tarred; tyre black; rain standing in the low ones
SX=2*RW/7;SD=6.2;NR=int((RY+14)/SD)
n=N('slab');p=n.pos();X,D,Y=sep(n,p);co=n.n('Attribute');co.attribute_name='col';s_=n.n('SeparateColor');n.l(co.outputs[0],s_.inputs[0]);tone_,pat,_b=s_.outputs
cw=n.img(TEX+'concrete_floor_worn_001_d.jpg',p,1/5.3);hf=n.img(TEX+'hangar_concrete_floor_d.jpg',p,1/4.1);as_=n.img(TEX+'worn_asphalt_d.jpg',p,1/3.6)
c=n.mix(.5,hsv(n,cw,.5,.55,1.0),hsv(n,hf,.5,.5,1.05));c=n.mix(.45,c,(.300,.275,.245));c=n.mix(n.ramp(pat,.5,.51),c,hsv(n,as_,.5,.5,.85));g_=n.n('CombineColor');[n.l(tone_,g_.inputs[i]) for i in range(3)];c=n.mix(1,c,g_.outputs[0],'MULTIPLY')
c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.55,7,p,.7),.50,.68),.40),c,n.mix(1,c,(.50,.47,.43),'MULTIPLY')) # stains
ck=n.math('ABSOLUTE',n.math('SUBTRACT',n.noise(.42,6,p,.62),.5));cm=n.ramp(n.noise(.16,3,p),.50,.60);c=n.mix(n.math('MULTIPLY',n.ramp(ck,.0035,.0012),cm),c,(.035,.032,.03));ck2=n.math('ABSOLUTE',n.math('SUBTRACT',n.noise(.075,7,p,.60),.5));c=n.mix(n.math('MULTIPLY',n.math('MULTIPLY',n.ramp(ck2,.0011,.0007),n.ramp(n.noise(.09,2,p),.48,.52)),.8),c,(.028,.026,.025))
sk=n.noise(1.,6,n.scale(p,(1.9,.035,1)),.7);lane=n.math('MULTIPLY',n.ramp(n.math('ABSOLUTE',X),9.5,4.5),n.ramp(n.math('ABSOLUTE',X),.6,2.2));lane=n.math('MULTIPLY',lane,n.math('MULTIPLY',n.ramp(D,14,30),n.ramp(D,120,75)));c=n.mix(n.math('MULTIPLY',n.math('MULTIPLY',lane,n.ramp(sk,.40,.62)),.80),c,(.030,.028,.028))
# paint, worn through where wheels ran and frost lifted it
def step(v,a,w=.03):return n.ramp(v,a-w,a+w)
def band(v,a,b,w=.03):return n.math('MULTIPLY',step(v,a,w),n.math('SUBTRACT',1.,step(v,b,w)))
aX=n.math('ABSOLUTE',X);key=n.math('MULTIPLY',band(D,2.6,9.2),n.math('MULTIPLY',n.math('LESS_THAN',n.math('PINGPONG',n.math('ADD',aX,.75),1.5),.75) if 0 else step(n.math('PINGPONG',aX,1.55),.78),band(aX,1.6,17.2)));edge=band(aX,18.7,19.45);dash=n.math('MULTIPLY',band(aX,-1,.24),n.math('MULTIPLY',step(n.math('PINGPONG',D,9.),4.2),step(D,50.)));bars=0.
for r in RUNGS:
    b1=band(D,r*YD-.25,r*YD+.25);bars=b1 if isinstance(bars,float) else n.math('MAXIMUM',bars,b1)
bars=n.math('MULTIPLY',bars,n.math('LESS_THAN',aX,8.3));pt=n.math('MAXIMUM',n.math('MAXIMUM',key,edge),n.math('MAXIMUM',dash,bars));num=n.n('Attribute');num.attribute_name='num'
wear=n.math('MULTIPLY',n.ramp(n.noise(2.6,8,p,.78),.42,.55),n.ramp(n.noise(.35,4,p),.22,.46));wr=wear;c=n.mix(n.math('MULTIPLY',pt,n.math('MULTIPLY',wear,.80)),c,(.70,.67,.60))
pud=n.math('MULTIPLY',n.ramp(n.noise(.125,5,n.scale(p,(1.25,.8,1)),.55),.586,.592),n.ramp(aX,19.6,18.8));wet=n.math('MULTIPLY',n.ramp(n.noise(.125,5,n.scale(p,(1.25,.8,1)),.55),.545,.588),.70);c=n.mix(wet,c,n.mix(1,c,(.34,.32,.31),'MULTIPLY'))
rg_=n.math('ADD',n.math('MULTIPLY',n.math('SUBTRACT',1.,pud),.72),.02);bm=n.math('MULTIPLY',n.math('ADD',bw(n,cw),n.math('MULTIPLY',n.noise(60,4,p),.5)),n.math('SUBTRACT',1.,pud));SL=n.bsdf(c,.7,bump=bm,bs=.22,bd=.012)
pb=[q for q in SL.node_tree.nodes if q.type=='BSDF_PRINCIPLED'][0];n.l(rg_,pb.inputs['Roughness'])
sb=B();gr=[];PATCH={}
for j in range(NR):
    for i in range(7):
        x=-RW+SX*(i+.5);d=-12+SD*(j+.5);k=rg.uniform(.74,1.12);pa=float(rg.random()<.085);z=rg.uniform(-.010,.006);sb.box(T(x,d,-.30+z)@Matrix.Rotation(rg.normal(0,.0010),4,'X')@Matrix.Rotation(rg.normal(0,.0010),4,'Y'),SX-.028,SD-.028,.30,(k,pa,0))
bevel(sb.obj('slabs',SL),.018,2);tb=B();tb.box(T(0,RY/2,-.30),2*RW+.6,RY+30,.262,(1,1,1));TAR=flat('tar',(.030,.027,.024),.65);tb.obj('tar',TAR);clock('slabs')
# painted figures: the runway's number, and each rung's yards in its own zone, both sides
n=N('fig');p=n.pos();tr=n.n('BsdfTransparent');pr=n.n('BsdfPrincipled');pr.inputs['Base Color'].default_value=(.72,.69,.61,1);pr.inputs['Roughness'].default_value=.6;m_=n.n('MixShader');n.l(n.math('MULTIPLY',n.math('MULTIPLY',n.ramp(n.noise(2.6,8,p,.78),.36,.50),n.ramp(n.noise(.35,4,p),.12,.32)),.92),m_.inputs[0]);n.l(tr.outputs[0],m_.inputs[1]);n.l(pr.outputs[0],m_.inputs[2]);n.l(m_.outputs[0],n.out.inputs[0]);FG=n.m
def paint(t,x,d,h,w):o=numeral(t,x,d,.012,h,FG,False,0);o.scale=(w,1,1);return o
paint('2',-3.6,14.2,11.5,.52);paint('7',3.6,14.2,11.5,.52)
for i,r in enumerate(RUNGS):
    for s in(-1,1):paint(str(r),s*11.8,r*YD-2.35,4.7,1.0+.09*i)
# grass coming up in the joints, thicker at the edges
GM=[q for m in('grass_medium_01','grass_medium_02') for q in model(m)];GB=model('grass_bermuda_01');clock('models')
def gp(q,x,d,y,s):o=q[int(rg.integers(len(q)))];put(o,x,d,y-.02,s)
for k in range(260 if LO else 2600):
    a=rg.random()<.5;d=-6+rg.random()**1.7*66
    if a:x=-RW+SX*int(rg.integers(1,7))+rg.normal(0,.02)
    else:x=rg.uniform(-RW,RW);d=-12+SD*round((d+12)/SD)+rg.normal(0,.02)
    if vnoise(np.array([x]),np.array([d]),4.5,44,3)[0]<.15 or (abs(x)<1.6 and -9<d<3.5):continue
    gp(GM,x,d,-.02,rg.uniform(.35,.95))
for s in(-1,1):
    for k in range(700 if LO else 6500):d=12+rg.random()**1.8*120;x=s*(RW+.15+rg.random()**2.2*16);gp(GM,x,d,h1(x,d),rg.uniform(.8,1.9)*(1+d*.008))
clock('grass')
# ---- shapes for aeroplanes: skins lofted through rings; wings with a real section and round tips
def loft(b,M,R_,col,n=26,band=None): # R_: (along, up, half width, half height)
    k=len(b.v)
    for y,z,w,h in R_:
        for i in range(n):a=2*math.pi*i/n;c,s=math.cos(a),math.sin(a);b.v.append(tuple(M@Vector((w*c,y,z+h*s))))
    for j in range(len(R_)-1):
        for i in range(n):b.f.append((k+j*n+i,k+j*n+(i+1)%n,k+(j+1)*n+(i+1)%n,k+(j+1)*n+i));b.c.append(band(R_[j][0],i/n) if band else col)
def wing(b,M,sp,c0,c1,th,col,tipc=None,dih=0,sweep=0,ell=False,ns=22,ribs=0,cf=None):
    P=[(1,0),(.94,.028),(.75,.072),(.5,.105),(.28,.115),(.12,.092),(.03,.048),(0,0),(.03,-.022),(.12,-.032),(.4,-.030),(.75,-.014)];m=len(P);k=len(b.v);U=np.sin(np.linspace(-math.pi/2,math.pi/2,2*ns+1))
    for u in U:
        a=abs(u);c=(c0+(c1-c0)*a)*(math.sqrt(max(1-a**2.2,.0009)) if ell else (1 if a<.9 else math.sqrt(max(1-((a-.9)/.1)**2,.01))))
        for px,pz in P:b.v.append(tuple(M@Vector((u*sp/2,-(px-.38)*c-sweep*a,pz*c*th/.12+dih*a))))
    for j in range(2*ns):
        for i in range(m):
            um=(U[j]+U[j+1])/2;cc=cf(um,P[i][0],i<6) if cf else (tipc if tipc and abs(um)>.86 else col);b.f.append((k+j*m+i,k+j*m+(i+1)%m,k+(j+1)*m+(i+1)%m,k+(j+1)*m+i));b.c.append(cc)
Rz=lambda a:Matrix.Rotation(a,4,'Z');Rx=lambda a:Matrix.Rotation(a,4,'X');Ry=lambda a:Matrix.Rotation(a,4,'Y')
SK=vcmat('skin',.30,.0,.35);GLS=flat('canopy',(.03,.045,.055),.05,.2);METL=flat('mtl',(.42,.42,.41),.32,.9);RB=vcmat('rub',.7,0,.4)
RED=(.50,.020,.014);CRM=(.80,.70,.50);BLK=(.02,.02,.022)
def biplane(M):
    b=B();g=B();k=B();M=M@T(0,0,1.62)@Rx(math.radians(11));bnd=lambda y,t:CRM if (-.4>y and .42<t<.5 or -.4>y and t<.08) else RED # nose at +y, sitting on her tail
    loft(b,M,[(2.55,.0,.50,.50),(2.45,0,.60,.60),(2.0,0,.62,.62),(1.5,.02,.54,.60),(.8,.04,.50,.60),(0,.05,.48,.60),(-1,.06,.42,.54),(-2.2,.10,.29,.40),(-3.4,.16,.13,.24),(-4.05,.20,.035,.13)],RED,band=bnd);loft(b,M,[(2.62,0,.10,.10),(2.60,0,.46,.46),(2.3,0,.66,.66),(1.85,0,.69,.69),(1.78,0,.60,.60)],(.62,.60,.55))
    cf=lambda u,p,top:CRM if int((abs(u)*7))%2==0 and top and abs(u)>.30 else RED
    wing(b,M@T(0,1.45,1.55),9.6,1.50,1.45,.12,CRM,cf=lambda u,p,top:RED if (abs(u)>.80 or p>.95) else CRM);wing(b,M@T(0,.95,-.38),9.0,1.42,1.36,.12,CRM,cf=lambda u,p,top:RED if (abs(u)>.80) else CRM,dih=.22)
    for s in(-1,1):
        for y in(1.55,.45):rod(b,tuple(M@Vector((s*3.3,y-.25,-.20))),tuple(M@Vector((s*3.4,y+.15,1.52))),.045,CRM,8)
        rod(b,tuple(M@Vector((s*.34,1.75,.45))),tuple(M@Vector((s*.62,1.75,1.52))),.035,CRM,8);rod(b,tuple(M@Vector((s*.34,.95,.45))),tuple(M@Vector((s*.62,1.0,1.52))),.035,CRM,8)
        for a_,c_ in(((.5,1.2,-.25),(3.4,1.5,1.5)),((3.3,1.2,-.2),(.6,1.5,1.5)),((.5,.6,-.25),(3.4,.7,1.5))):rod(g,tuple(M@Vector((s*a_[0],a_[1],a_[2]))),tuple(M@Vector((s*c_[0],c_[1],c_[2]))),.010,(.5,.5,.5),5)
        rod(b,tuple(M@Vector((s*.40,1.55,-.40))),tuple(M@Vector((s*.92,1.85,-1.22))),.06,RED,8);rod(b,tuple(M@Vector((s*.40,.75,-.42))),tuple(M@Vector((s*.92,1.80,-1.22))),.04,RED,8);wheel(k,M@T(s*.98,1.85,-1.22)@Rz(math.pi/2),.40,.17,RED)
    wing(b,M@T(0,-3.45,.22),3.3,1.05,.85,.06,RED,CRM);wing(b,M@T(0,-3.55,.62)@Ry(math.pi/2),1.75,1.25,.75,.06,CRM);loft(b,M,[(.95,.60,.02,.02),(.6,.62,.30,.10),(.1,.60,.34,.10),(-.5,.56,.28,.10),(-.9,.52,.02,.02)],(.10,.05,.03));rod(b,tuple(M@Vector((0,-3.9,.05))),tuple(M@Vector((0,-4.0,-.28))),.05,BLK,6)
    pb_=M@T(0,2.72,0)@Ry(.5);wing(b,pb_@Rx(-math.pi/2+.35),2.7,.22,.13,.10,(.16,.075,.03),(.7,.5,.05),ell=False);sph(g,(0,0,0),.12,(1,1,1),14,8,M@T(0,2.74,0))
    for i in range(9):a=i*6.283/9;rod(g,tuple(M@Vector((.20*math.cos(a),2.56,.20*math.sin(a)))),tuple(M@Vector((.43*math.cos(a),2.56,.43*math.sin(a)))),.085,(1,1,1),8)
    smooth(b.obj('bip',SK),38);smooth(g.obj('bipm',METL),40);smooth(k.obj('bipw',RB),40)
def fighter(M,body,spin,band_): # a low-wing piston fighter of no particular make
    b=B();g=B();k=B();gl=B();M=M@T(0,0,1.95)@Rx(math.radians(10));GR=(.36,.37,.36)
    loft(b,M,[(4.35,-.05,.36,.36),(3.6,-.03,.45,.56),(2.4,0,.48,.66),(1.0,.02,.50,.74),(-.4,.04,.48,.74),(-2,.10,.37,.56),(-3.8,.18,.20,.34),(-5.0,.24,.05,.18)],body,band=lambda y,t:band_ if -3.6<y<-3.0 else (GR if t>.58 and t<.92 else body));loft(b,M,[(5.0,-.05,.01,.01),(4.85,-.05,.16,.16),(4.55,-.05,.31,.31),(4.35,-.05,.37,.37)],spin)
    wing(b,M@T(0,.95,-.42),11.4,2.65,1.35,.13,body,dih=.62,ell=False,cf=lambda u,p,top:(band_ if .52<abs(u)<.58 and top else (body if top else GR)));wing(b,M@T(0,-4.2,.30),3.9,1.25,.8,.08,body);wing(b,M@T(0,-4.35,.78)@Ry(math.pi/2),2.3,1.55,.8,.07,band_);loft(gl,M,[(1.15,.62,.03,.03),(.7,.74,.28,.26),(.1,.80,.33,.36),(-.6,.76,.30,.32),(-1.5,.62,.08,.08)],(1,1,1))
    for s in(-1,1):
        rod(g,tuple(M@Vector((s*1.75,1.35,-.45))),tuple(M@Vector((s*1.75,1.65,-1.50))),.07,(1,1,1),8);wheel(k,M@T(s*1.75,1.68,-1.52)@Rz(math.pi/2),.42,.20,GR)
        for i in range(5):sph(g,(s*.46,2.4+i*.32,.20),(.07,.10,.05),(1,1,1),8,6,M)
    for i in range(4):wing(b,M@T(0,4.55,-.05)@Ry(i*math.pi/2+.35)@T(0,0,.85)@Ry(math.pi/2)@Rx(-math.pi/2+.5),1.7,.26,.22,.08,(.03,.03,.03))
    smooth(b.obj('ftr',SK),38);smooth(g.obj('ftrm',METL),40);smooth(k.obj('ftrw',RB),40);smooth(gl.obj('ftrc',GLS),40)
biplane(T(-26.6,36.5,h1(-26,36))@Rz(math.radians(-118)));fighter(T(29.5,45.5,h1(29,45))@Rz(math.radians(122)),(.115,.125,.060),(.55,.36,.05),(.78,.74,.64));fighter(T(37.5,63.5,h1(37,63))@Rz(math.radians(122)),(.30,.33,.36),(.45,.02,.014),(.45,.02,.014));clock('planes')
# ---- buildings: the watch office with its glass cab, two arched hangars, a row of huts
WL=texmat('render','plastered_wall',1/3,.4,1.5,(.74,.69,.58),.55,.9,.25,.01,vc=True);BRK=texmat('brick','red_brick_03',1/2.2,.8,.9,None,.5,.85,.4,.02);COR=texmat('cor','corrugated_iron_02',1/3.2,.7,.95,(.20,.24,.17),.55,.6,.5,.04,vc=True);TRM=vcmat('trim',.5,0,.4);GLW=glow('lit',(1,.60,.25),2.2);wl_=B();tr_=B();gw=B();gs=B();co_=B()
def tower(M):
    wl_.box(M,13,10,3.6);wl_.box(M@T(0,.4,3.6),11,8.4,3.5);tr_.box(M@T(0,0,3.45),14.6,11.6,.30,(.55,.50,.42));tr_.box(M@T(0,.4,7.0),11.8,9.2,.34,(.55,.50,.42));cab=M@T(1.2,.4,7.3)
    gs.lathe(cab,[(2.7,.8),(3.15,3.0)],8,(1,1,1));wl_.lathe(cab,[(2.65,0),(2.75,.85)],8);tr_.lathe(cab,[(3.2,2.95),(3.9,3.05),(3.7,3.35),(.3,3.9),(.01,3.9)],8,(.42,.40,.36))
    for i in range(8):a=i*math.pi/4;rod(tr_,tuple(cab@Vector((2.72*math.cos(a),2.72*math.sin(a),.8))),tuple(cab@Vector((3.17*math.cos(a),3.17*math.sin(a),3.0))),.07,(.8,.76,.66),6)
    gw.lathe(cab,[(1.6,.9),(1.6,1.5)],8)
    for z,ww in((1.0,1.7),(4.5,1.9)):
        for x in(-4.6,-1.6,1.6,4.6):
            if z>4 and abs(x)>4:x*=.86
            y=-5.0 if z<4 else -3.8;l=(x>0)==(z>4);(gw if l else gs).box(M@T(x,y-.02,z),ww,.10,1.6);tr_.box(M@T(x,y-.06,z-.12),ww+.3,.2,.12,(.8,.76,.66));[tr_.box(M@T(x+q*ww/2,y-.09,z),.09,.08,1.6,(.8,.76,.66)) for q in(-1,0,1)];tr_.box(M@T(x,y-.09,z+.8),ww,.08,.08,(.8,.76,.66));tr_.box(M@T(x,y-.09,z+1.6),ww+.2,.12,.12,(.8,.76,.66))
    for i in range(15):x=-7.1+14.2*i/14;rod(tr_,tuple(M@Vector((x,-5.6,3.75))),tuple(M@Vector((x,-5.6,4.8))),.03,(.8,.76,.66),5)
    for z in(4.3,4.8):[path(tr_,[tuple(M@Vector(v)) for v in((-7.1,5.5,z),(-7.1,-5.6,z),(7.1,-5.6,z),(7.1,5.5,z))],.04,(.8,.76,.66),6)]
    rod(tr_,tuple(cab@Vector((0,0,3.8))),tuple(cab@Vector((0,0,8.2))),.06,(.62,.03,.02),6);tr_.box(M@T(-3.4,-5.04,.0),0.01,.01,.01)
tower(T(-43,140,h1(-43,140)+.1)@Rz(math.radians(-10)))
def hangar(M,w,h,L,no,open_=.62):
    n_=40;k=len(co_.v)
    for y in(-L/2,L/2):
        for i in range(n_+1):a=math.pi*i/n_;co_.v.append(tuple(M@Vector((-w/2*math.cos(a),y,h*math.sin(a)**.86))))
    for i in range(n_):co_.f.append((k+i,k+i+1,k+n_+2+i,k+n_+1+i));co_.c.append((.9,.95,.9))
    for y,f in((L/2,0),(-L/2+.6,1)):
        k=len(co_.v)
        for i in range(n_+1):a=math.pi*i/n_;x=-w/2*math.cos(a);z=h*math.sin(a)**.86;co_.v+=[tuple(M@Vector((x,y,max(z-(0 if f==0 else 0),h*.70 if f and abs(x)<w*.40 else 0)))) ,tuple(M@Vector((x,y,(h*.62 if f and abs(x)<w*.41 else 0))))]
        for i in range(n_):co_.f.append((k+2*i,k+2*i+2,k+2*i+3,k+2*i+1));co_.c.append((.72,.78,.70))
    for s in(-1,1):
        for q in(0,1):co_.box(M@T(s*(w*.41*(open_+.12*q)+w*.41*(1-open_)*.5),-L/2-.2-.2*q,0),w*.41*(1-open_)*1.1,.14,h*.63,(.55,.60,.50))
    tr_.box(M@T(0,-L/2-.4,h*.625),w*.95,.7,.40,(.30,.31,.28));path(tr_,[tuple(M@Vector((-w/2*math.cos(a),-L/2-.05,h*math.sin(a)**.86+.05))) for a in np.linspace(0,math.pi,30)],.22,(.62,.60,.52),6);gw.box(M@T(0,L/2-1.5,2.2),w*.55,.1,2.6);[gw.box(M@T(x,-L/2+6,h*.60),1.3,.5,.15) for x in(-5,0,5)]
    fl=B();fl.box(M@T(0,0,-.1),w,L+3,.14,(1,1,1));fl.obj('hf',CNF);numeral(no,0,0,0,2.6,TRW,True,.03).matrix_world=M@T(0,-L/2-.1,h*.69)@Rx(math.pi/2)
CNF=texmat('cf','hangar_concrete_floor',1/4,.5,1.1,(.32,.30,.27),.4,.6);TRW=flat('trw',(.80,.76,.66),.6)
hangar(T(63,150,h1(63,150)+.05)@Rz(math.radians(-24)),32,12.5,34,'1');hangar(T(76,205,h1(76,205)+.05)@Rz(math.radians(-24)),32,12.5,34,'2')
for i in range(4):hangar(T(-66+3*i,166+i*17,h1(-66+3*i,166+i*17))@Rz(math.radians(62)),7,3.6,13,'',.3)
fighter(T(60.5,136,h1(60,136)+.05)@Rz(math.radians(155)),(.45,.44,.42),(.55,.36,.05),(.55,.36,.05))
smooth(wl_.obj('walls',WL),20);bevel(tr_.obj('trims',TRM),.01,1);gw.obj('litw',GLW);gs.obj('dark',GLS);smooth(co_.obj('tin',COR),40)
# the apron and a taxiway to the runway
ap=N('apron');p=ap.pos();a=ap.img(TEX+'concrete_floor_worn_001_d.jpg',p,1/6);c=ap.mix(.5,hsv(ap,a,.5,.5,.95),(.27,.25,.22));Xa,Da,_=sep(ap,p);j_=ap.math('MAXIMUM',ap.math('LESS_THAN',ap.math('PINGPONG',Xa,3.),.06),ap.math('LESS_THAN',ap.math('PINGPONG',Da,3.),.06));c=ap.mix(j_,c,(.05,.05,.04));AP=ap.bsdf(c,.75);[mesh('ap',[(x0,d0,.035),(x1,d0,.035),(x1,d1,.035),(x0,d1,.035)],[(0,1,2,3)],AP) for x0,x1,d0,d1 in((RW+.4,48,70,82),(40,92,82,190),(-56,-RW-.4,122,131),(24,48,38,70))]
clock('buildings')
# ---- things about the field: the fuel lorry, drums, crates, windsock, boards, lamps
fb_=B();kb=B();OD=(.13,.15,.07);M=T(47,58,h1(47,58)+.03)@Rz(math.radians(24));fb_.box(M@T(0,0,.62),2.1,6.6,.22,(.05,.05,.05));fb_.box(M@T(0,-2.35,.8),2.15,1.5,1.45,OD);fb_.box(M@T(0,-3.4,.8),1.5,1.0,.85,OD);gs2=B();gs2.box(M@T(0,-3.13,1.55),1.8,.04,.55);[gs2.box(M@T(s*1.09,-2.4,1.55),.03,1.0,.55) for s in(-1,1)];gs2.obj('cabg',GLS)
loft(fb_,M@T(0,0,1.95),[(-1.4,0,.05,.05),(-1.38,0,1.02,.82),(3.1,0,1.02,.82),(3.12,0,.05,.05)],OD,28,band=lambda y,t:(.62,.40,.05) if .8<y<1 else OD)
for s in(-1,1):
    fb_.box(M@T(s*.95,-3.35,.75),.5,1.3,.15,OD);[wheel(kb,M@T(s*.95,y,.48)@Rz(math.pi/2),.48,.30,OD) for y in(-3.35,1.1,2.4)]
smooth(fb_.obj('bowser',SK),35);smooth(kb.obj('bw',RB),40)
def prop(m,L):
    q=model(m)
    for x,d,s,r in L:put(q[0],x,d,h1(x,d)+(.05 if x>24 and 38<d<70 else 0),s,r)
prop('barrel_03',[(-22.6,30.8,1.05,0),(-23.4,31.4,1.05,2),(-22.9,32.0,1.0,4),(25.2,53,1.05,1),(26.1,53.4,1.05,2)]);prop('old_military_crate',[(-24.4,30.6,1.2,.4),(25.0,51.4,1.2,2.8),(-24.2,29.4,1.2,1.2)]);prop('metal_jerrycan_green',[(-22.4,29.9,1.1,.3),(-22.1,30.1,1.1,1.1)]);prop('metal_toolbox',[(-21.9,33.4,1.3,.4)]);prop('wooden_ladder_02',[])
ws=B();wx,wd=-24.6,62.;rod(ws,(wx,wd,0),(wx,wd,6.6),.07,(.85,.82,.75),10,.05)
smooth(ws.obj('sock',SK),40)
WB=texmat('brd','weathered_brown_planks',1/1.6,.5,1.5,(.62,.58,.48),.55,.75,.4,.01,vc=True);INK=flat('ink',(.015,.014,.013),.7);YEL=glow('yel',(1,.62,.10),1.5);bb=B();sg=B();sd=B()
for i,r in enumerate(RUNGS):
    for s in(-1,1):
        d=r*YD;k=1.0+.62*(r-40)/80;x=s*(RW+1.7+.2*i);w,h=1.75*k,1.12*k;y=h1(x,d);c=(1,1,1);sg.box(T(x,d,y+.42*k),w,.22,h,(.035,.035,.036));sd.box(T(x,d-.115,y+.42*k+.07*k),w-.14*k,.02,h-.14*k);[sg.box(T(x,d-.12,y+.42*k+z_),w,.05,.055*k,(.62,.40,.05)) for z_ in(0,h-.055*k)];[sg.box(T(x+q_*(w/2-.03*k),d-.12,y+.42*k),.055*k,.05,h,(.62,.40,.05)) for q_ in(-1,1)];[bb.box(T(x+q*w*.38,d+.07,y-.1),.10*k,.10,.45*k+h+.15,(.6,.55,.45)) for q in(-1,1)];numeral(r,x,d-.14,y+.42*k+h*.17,h*.66,YEL,True,.008)
bevel(bb.obj('boards',WB),.012,1);bevel(sg.obj('signs',SK),.01,1);sd.obj('signd',flat('signd',(.012,.012,.013),.4))
lp=B();lm=B();d=-2.
while d<RY:
    for s in(-1,1):x=s*(RW+.45);lp.lathe(T(x,d,-.02),[(.16,0),(.14,.10),(.07,.16),(.07,.26)],12,(.70,.45,.05));lm.lathe(T(x,d,.24),[(.085,0),(.095,.08),(.06,.17),(.001,.19)],12)
    d+=15.24
smooth(lp.obj('lamps',SK),40);lm.obj('lampg',glow('lampg',(1,.78,.42),14))
clock('field')
# ---- balloons: two standing at the far end, one filling on its side, others away already
n=N('env');cl=at(n);p_=n.n('BsdfPrincipled');n.l(cl,p_.inputs['Base Color']);p_.inputs['Roughness'].default_value=.45;t_=n.n('BsdfTranslucent');n.l(cl,t_.inputs[0]);m_=n.n('MixShader');m_.inputs[0].default_value=.55;n.l(p_.outputs[0],m_.inputs[1]);n.l(t_.outputs[0],m_.inputs[2]);n.l(m_.outputs[0],n.out.inputs[0]);ENV=n.m;ENVB=kind(ENV.copy(),7)
WK=vcmat('wicker',.8,0,.4)
PR=[(1.6,0),(2.2,1.6),(3.6,4.2),(5.4,7.0),(7.2,10.0),(8.2,12.6),(8.5,14.8),(8.1,17.2),(6.8,19.4),(4.6,21.1),(2.2,22.0),(.05,22.3)]
def balloon(M,pal,pat,burn=0,basket=True):
    from scipy.interpolate import PchipInterpolator as PI
    t=np.linspace(0,1,len(PR));R2=PI(t,[q[0] for q in PR]);Z2=PI(t,[q[1] for q in PR]);m=46;ng=24;ps=5;V=[];C=[];F=[];b=B()
    for j in range(m+1):
        r,z=float(R2(j/m)),float(Z2(j/m))
        for g in range(ng):
            for q in range(ps):u=q/ps;a=(g+u)*6.2832/ng;k=1+.034*math.sin(u*math.pi)*min(1,r/4);V.append(tuple(M@Vector((r*k*math.cos(a),r*k*math.sin(a),z+3.6))))
    N_=ng*ps
    for j in range(m):
        for i in range(N_):b.f.append((j*N_+i,j*N_+(i+1)%N_,(j+1)*N_+(i+1)%N_,(j+1)*N_+i));b.c.append(pat(i//ps,j/m,pal))
    b.v=V;smooth(b.obj('env',ENVB if burn else ENV),60)
    if basket:
        k=B();k.box(M,1.5,1.2,1.15,(.30,.17,.07));k.box(M@T(0,0,1.10),1.62,1.32,.10,(.12,.06,.03));[rod(k,tuple(M@Vector((sx*.7,sy*.55,1.1))),tuple(M@Vector((sx*1.35,sy*1.1,3.7))),.025,(.15,.12,.1),5) for sx in(-1,1) for sy in(-1,1)];k.box(M@T(0,0,2.35),.5,.4,.35,(.35,.35,.36));k.obj('bask',WK)
        if burn:f=B();f.lathe(M@T(0,0,2.7),[(.12,0),(.26,.5),(.20,1.3),(.01,2.4)],10);f.obj('flame',kind(glow('flame',(1,.42,.10),30),7));l=bpy.data.lights.new('b','POINT');l.energy=60000;l.color=(1,.55,.2);l.shadow_soft_size=.6;o=link(bpy.data.objects.new('b',l));o.location=M@Vector((0,0,8))
gore=lambda g,t,p:p[g%len(p)] if t<.93 else p[0]
def zig(g,t,p):k=int((t*9+ (g%4 if g%4<3 else 1)*.5));return p[k%len(p)]
def ringp(g,t,p):return p[1] if .42<t<.56 else (p[2] if .56<=t<.60 or .38<t<=.42 else p[0])
Rd,Yl,Bl,Cr,Gn,Or,Pu=(.60,.022,.014),(.80,.44,.03),(.020,.085,.32),(.80,.72,.56),(.03,.24,.12),(.78,.20,.02),(.17,.035,.20)
BAL=[(-9,236,0,.86,[Rd,Rd,Yl,Yl],gore,1),(12.5,262,0,.86,[Bl,Cr],zig,0),(34,300,1.5,.95,[Or,Cr,Pu],ringp,1),(-33,292,5,1.0,[Gn,Yl,Cr],zig,0),(-80,360,17,1.05,[Cr,Rd,Bl],ringp,0),(66,395,26,1.05,[Rd,Cr],gore,0),(6,430,46,1.1,[Yl,Or,Rd],zig,1),(-130,470,52,1.1,[Bl,Yl],gore,0),(124,520,64,1.15,[Pu,Or,Yl],zig,0),(-40,640,92,1.2,[Rd,Yl],zig,0),(205,640,88,1.2,[Gn,Cr],gore,0)]
for x,d,y,s,pal,pat,bn in BAL:balloon(T(x,d,max(h1(x,d),-1.6)+y)@Rz(x)@Matrix.Rotation(math.radians(rg.uniform(-2,2)),4,'X')@Matrix.Scale(s,4),pal,pat,bn)
balloon(T(-26,243,3.0)@Rz(math.radians(-60))@Rx(math.radians(-82))@T(0,0,-3)@Matrix.Scale(.80,4),[Pu,Cr,Or],gore,0,False)
for x,d,r in((-15,232,.3),(19,254,-.4),(-24,226,1.9)): # the chase vans
    v=B();w_=B();M=T(x,d,.0)@Rz(r);v.box(M@T(0,0,.45),1.9,4.4,1.0,(.72,.70,.64));v.box(M@T(0,.35,1.4),1.75,3.3,.75,(.72,.70,.64));bevel(v.obj('van',SK),.12,3);g2=B();g2.box(M@T(0,.35,1.48),1.79,2.9,.50);g2.obj('vg',GLS);[wheel(w_,M@T(a*.88,b*1.35,.36)@Rz(math.pi/2),.36,.24,(.4,.4,.4)) for a in(-1,1) for b in(-1,1)];w_.obj('vw',RB)
clock('balloons')
# ---- the woods on the cut banks, willows down the old channel, hedges
BK=texmat('bark','japanese_zelkova_bark',1/.7,.6,.8);L1=leafmat('l1',(.035,.080,.014),(.10,.15,.028),.35);L2=leafmat('l2',(.065,.10,.018),(.15,.155,.030),.4);L3=leafmat('l3',(.020,.045,.018),(.045,.075,.025),.2);nl=9000 if LO else 22000
br=[broad(i,L1 if i%2 else L2,BK,nl,.036 if not LO else .055,.8+.1*(i%3)) for i in range(6)];hide(br);fi=[fir(i+20,L3,BK,26 if LO else 34,.19) for i in range(3)];hide(fi);acc=[];TN=np.random.default_rng(3)
def far_ok(x,d,g):
    for a,b,q in acc[-500:]:
        if (x-a)**2+(d-b)**2<min(g,q):return False
    return True
XX=TN.uniform(-560,560,60000);DD=60+TN.random(60000)**.8*900;YY=fn(XX,DD);DN=vnoise(XX,DD,95,51,4)
for x,d,y,dn in zip(XX,DD,YY,DN):
    if abs(x)/(d+8)>1.15 or y<2.5 or dn<-1.15:continue
    r=34 if d<350 else 46
    if not far_ok(x,d,r):continue
    acc.append((x,d,r));con=TN.random()<(.18+.35*(y>38));put(fi[int(TN.integers(3))] if con else br[int(TN.integers(6))],x,d,y-.4,TN.uniform(13,22) if con else TN.uniform(10,17),TN.uniform(0,6.28))
    if len(acc)>(2600 if LO else 5200):break
for d in np.arange(95,330,9.5):
    for s in(-1,1):
        x=-92+26*math.sin(d/88+.6)+s*TN.uniform(15,20)
        if TN.random()<.62 and not(-75<x and 120<d<235):put(br[int(TN.integers(6))],x,d+TN.uniform(-4,4),h1(x,d)-.3,TN.uniform(6,10))
for k in range(60):
    x=TN.uniform(-125,125);d=TN.uniform(318,335)
    if abs(x)>48:put(br[int(TN.integers(6))],x,d,h1(x,d)-.3,TN.uniform(5,9))
clock(f'woods {len(acc)}')
sun(float(E_('AZ','152')),float(E_('EL','10')),(1,.70,.42),6.2,.7);world(TEX+E_('SKYF','kloppenheim_06_puresky')+'.exr',float(E_('ROT','265')),(.98,.93,.90),float(E_('SKY','.50')));wcam(eye);exr(out,W,H,SPP);clock('done')
