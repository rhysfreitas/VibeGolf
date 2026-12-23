from horse import *
from gear import *
import houses
# The horse farm. A spring under the far barn has fed one creek since before the farm. The creek swung to and fro and laid this
# valley floor flat, so the good grass, the lane and the paddocks are all on it; the hay is on the slopes the
# creek left alone, and the woods are on what is too steep to mow. You are in the hay barn at the lane's lower end.
sc=reset();DRAFT=SPP<30
crx=lambda f:-41+7.*np.sin(np.asarray(f,float)/31.+.6)-ss(150,215,f)*2+ss(215,300,f)*22 # the creek
lnx=lambda f:2.2*np.sin(np.asarray(f,float)/38.)*ss(20,60,f)*(1-ss(170,205,f)) # the lane
FL_=30.
def ht(x,f):
    x=np.asarray(x,float);f=np.asarray(f,float);a=np.abs(x);y=G+.05*vn(x,f,9,3,3)*ss(24,30,a);r=ss(58,210,x)*(17+7*vn(x,f,110,5,3));l=ss(62,200,-x)*(14+7*vn(x,f,100,6,3));e=ss(262,470,f)*(15+9*vn(x,f,130,7,3));y=y+r+l+e+ss(420,1100,f)*46*(1+.5*vn(x,f,420,8,3))+ss(330,900,a)*30
    y=y+.55*vn(x,f,26,9,3)*ss(28,48,a);d=np.abs(x-crx(f));return y-2.3*(1-ss(2.6,8.5,d+.9*vn(x,f,7,10,2)))*(f<330)
h1=lambda x,f:float(ht(np.array([x]),np.array([f]))[0])
B_=Bag();WHT=(.74,.73,.69);RED=(.62,.040,.022)
def zones(x,f):
    a=np.abs(x);mown=1-ss(24.2,25.2,a);mown=mown*(1-ss(236,240,f));lane=1-ss(2.1,3.0,np.abs(x-lnx(f))+.5*vn(x,f,3,12,3));lane=np.maximum(lane*(f<214),(1-ss(15,18,np.hypot(x*.8,f-216)+1.5*vn(x,f,5,13,3)))*.95);wood=np.clip(ss(150,190,a)+ss(400,470,f),0,1);return np.stack([mown,lane,wood],-1)
n=N('land');p=n.pos();X,F_,Y=sep(n,p);q=n.n('SeparateColor');n.l(at(n,'w'),q.inputs[0]);mo,la,wo=q.outputs;g=n.img(TEX+'leafy_grass_d.jpg',p,1/3.);gw=n.img(TEX+'withered_grass_d.jpg',p,1/4.);dt=n.img(TEX+'dirt_d.jpg',p,1/4.);gv=n.img(TEX+'gravel_road_d.jpg',p,1/4.)
tf=n.mix(1,hsv(n,g,1.05,1.5,.52),(.66,.84,.36),'MULTIPLY');st=n.math('GREATER_THAN',n.math('SINE',n.math('MULTIPLY',X,1.02)),0);tf=n.mix(n.math('MULTIPLY',st,.34),tf,n.mix(1,tf,(1.55,1.50,1.35),'MULTIPLY'))
ps=n.mix(n.ramp(n.noise(.05,5,p),.38,.64),n.mix(1,hsv(n,g,1.0,1.55,.51),(.78,.86,.36),'MULTIPLY'),hsv(n,gw,1.0,1.15,.5));hay=n.mix(n.ramp(n.noise(.012,2,p),.46,.50),ps,n.mix(1,hsv(n,gw,.9,1.6,.5),(.72,.80,.36),'MULTIPLY'));up=n.ramp(Y,G+3.5,G+6.5);rw=n.math('GREATER_THAN',n.math('SINE',n.math('ADD',n.math('MULTIPLY',X,.8),n.math('MULTIPLY',Y,1.3))),0);hay=n.mix(n.math('MULTIPLY',rw,.16),hay,n.mix(1,hay,(.7,.7,.7),'MULTIPLY'));ps=n.mix(up,ps,hay)
c=n.mix(mo,ps,tf);ln=n.mix(n.ramp(n.noise(.5,5,p),.4,.65),hsv(n,gv,.55,1.9),hsv(n,dt,.6,1.9));c=n.mix(la,c,ln);bk=n.math('SUBTRACT',1,n.ramp(Y,G-1.5,G-.55));c=n.mix(bk,c,hsv(n,dt,.7,.55));c=n.mix(wo,c,(.030,.034,.014));LM=n.bsdf(c,.95,bump=n.math('ADD',bw(n,g),bw(n,gv)),bs=.8,bd=.07)
q_=(300,300) if DRAFT else (760,760);polar('land',ht,LM,20,330,q_[0],int(q_[1]*1.15),48,col=zones);polar('far',ht,LM,328,3200,130,330,48,col=zones);ground('farm',ht);clock('land')
# ---- the creek
WM=N('water');p=WM.pos();WM=WM.bsdf((.018,.030,.022),.05,bump=WM.noise(1.6,4,p),bs=.18,bd=.08);ff=np.linspace(15,330,180);xx=crx(ff);u=np.linspace(-8,8,3);grid('creek',xx[:,None]+u,ff[:,None]+0*u,np.full((180,3),G-1.35),WM)
# ---- chalk on the turf, as on a ball field
def paint(name,col):
    n=N(name);p=n.pos();a=n.ramp(n.math('ADD',n.math('MULTIPLY',n.noise(5,8,p,.72),.7),n.math('MULTIPLY',n.noise(.3,3,p),.4)),.72,.56);return n.bsdf(col,.9,alpha=a)
CH_=paint('chalk',(.80,.80,.75));YD=.9144;Z=[G+.05]
for y in range(25,226,25):
    Z[0]+=.0007
    for a,b in((-23.6,lnx(y*YD)-3.),(lnx(y*YD)+3.,23.6)):w=.17 if y%50 else .25;mesh('ck',[(a,y*YD-w,Z[0]),(b,y*YD-w,Z[0]),(b,y*YD+w,Z[0]),(a,y*YD+w,Z[0])],[(0,1,2,3)],CH_)
def num(s):
    def dr(d,im):f=font(int(im.size[1]*.98));w=d.textlength(s,font=f);d.text(((im.size[0]-w)/2,-im.size[1]*.10),s,font=f,fill=(232,232,220,225))
    return dr
for y in(50,100,150,200):
    m=label('fn%d'%y,num(str(y)),9.4,4.2,40,alpha=True)
    for s in(-1,1):quad(Tr(s*11.5,y*YD+.7,G+.09)@Rx(-math.pi/2),9.4 if y>50 else 6.6,4.2,m)
# ---- fences: four boards on round-topped posts
def fence(P,col=WHT,step=2.6,boards=4,h=1.45):
    P=[np.array(p,float) for p in P];Q=[]
    for a,b in zip(P,P[1:]):L=np.hypot(*(b-a));m=max(1,round(L/step));Q+=[a+(b-a)*i/m for i in range(m)]
    Q.append(P[-1]);H_=[h1(*q) for q in Q]
    for q,y in zip(Q,H_):B_['white'].box(Tr(q[0],q[1],y-.3)@Rz(rg.normal()*.03)@Rx(rg.normal()*.012),.15,.15,h+.42,tuple(v*rg.uniform(.86,1.03) for v in col))
    for (a,ya),(b,yb) in zip(zip(Q,H_),zip(Q[1:],H_[1:])):
        for k in range(boards):z=.28+k*(h-.32)/(boards-1);A_,C_=Vector((*a,ya+z+rg.normal()*.008)),Vector((*b,yb+z+rg.normal()*.008));d=C_-A_;M=Tr(*((A_+C_)/2))@d.to_track_quat('X','Z').to_matrix().to_4x4();B_['white'].box(M@Tr(0,-.09,-.07),d.length*1.01,.03,.145,tuple(v*rg.uniform(.84,1.03) for v in col))
for s in(-1,1):fence([(s*25,24),(s*25,204),(s*21,214)])
fence([(25,78),(74,74)]);fence([(25,146),(98,152)]);fence([(74,40),(74,74),(98,152),(80,214),(22,214)])
fence([(-25,68),(-34,68)]);fence([(-25,152),(-37,152)]);fence([(-58,30),(-60,120),(-66,205)]);fence([(-58,96),(-120,104)])
clock('fences')
# ---- the far barn: the spring rises behind it, and the hoop hangs on it
BF=HF+C['HOOP']['r']+.45+.42;RB=B_['red'];W=B_['white'];PR=[(-10.5,0),(-10.5,8.2),(-7.0,14.2),(0,18.2),(7.0,14.2),(10.5,8.2),(10.5,0)];D_=30.
for y0,rev in((BF,1),(BF+D_,-1)): # gable ends, board by board
    for i in range(70):
        x0,x1=-10.5+21*i/70,-10.5+21*(i+1)/70;t=lambda x:float(np.interp(x,[p[0] for p in PR[1:6]],[p[1] for p in PR[1:6]]));k=rg.uniform(.78,1.12);v=[(x0+.015,y0+rg.uniform(-.012,.012),G-.3),(x1-.015,y0,G-.3),(x1-.015,y0,G+t(x1)),(x0+.015,y0,G+t(x0))];RB.q(v[::rev],[(0,0),(.3,0),(.3,14),(0,14)],tuple(c*k for c in RED))
mesh('back',[(-10.4,BF+.06,G),(10.4,BF+.06,G),(10.4,BF+.06,G+8.2),(7,BF+.06,G+14.1),(0,BF+.06,G+18.1),(-7,BF+.06,G+14.1),(-10.4,BF+.06,G+8.2)],[tuple(range(7))],flat('dk',(.02,.008,.006)))
for s in(-1,1):RB.q([(s*10.5,BF,G-.3),(s*10.5,BF+D_,G-.3),(s*10.5,BF+D_,G+8.2),(s*10.5,BF,G+8.2)][::s],[(0,0),(D_,0),(D_,8),(0,8)],RED)
def slab(a,b,t=.22,o=.9,nm='tin'):
    (x0,z0),(x1,z1)=a,b;P=[(x0,BF-o,G+z0),(x1,BF-o,G+z1),(x1,BF+D_+o,G+z1),(x0,BF+D_+o,G+z0)];L=math.hypot(x1-x0,z1-z0);T2=[(p[0],p[1],p[2]+t) for p in P];B_[nm].q(T2,[(0,0),(0,L),(D_,L),(D_,0)],(.42,.43,.45));W.q(P[::-1],[(0,0)]*4,WHT);W.q((P[0],P[1],T2[1],T2[0]),[(0,0)]*4,WHT)
E_=[(-11.5,7.2),(-7.05,14.35),(0,18.4),(7.05,14.35),(11.5,7.2)]
for a,b in zip(E_,E_[1:]):slab(a,b)
Fb=Tr(0,BF,G)
def bar(a,b,w=.32,col=WHT,y=-.09):a,b=Vector((a[0],y,a[1])),Vector((b[0],y,b[1]));d=b-a;M=Fb@Tr(*((a+b)/2))@Matrix.Rotation(-math.atan2(d.z,d.x),4,'Y');W.box(M@Tr(0,0,-w/2),d.length,.14,w,col)
for a,b in zip(PR,PR[1:]):bar((a[0]*.985,a[1]-.12),(b[0]*.985,b[1]-.12),.42)
bar((-10.3,8.2),(10.3,8.2),.36)
for s in(-1,1): # the big doors, crossed
    x0,x1=s*.15,s*3.4;RB.box(Fb@Tr((x0+x1)/2,-.12,0),3.25,.10,5.6,tuple(c*.85 for c in RED));bar((x0,.2),(x0,5.5),.26,y=-.22);bar((x1,.2),(x1,5.5),.26,y=-.22);bar((x0,.16),(x1,.16),.26,y=-.22);bar((x0,5.5),(x1,5.5),.26,y=-.22);bar((x0,2.85),(x1,2.85),.24,y=-.22);bar((x0,.2),(x1,2.8),.20,y=-.21);bar((x1,2.9),(x0,5.4),.20,y=-.21)
    for zz in(1.5,):
        for q in(5.4,8.3):W.box(Fb@Tr(s*q,-.10,zz-.15),1.75,.14,2.0,WHT);B_['wood'].box(Fb@Tr(s*q,-.16,zz),1.4,.08,1.65,(.012,.010,.010));[W.box(Fb@Tr(s*q,-.22,zz+.8*k),1.4,.04,.06,WHT) for k in(1,)];W.box(Fb@Tr(s*q,-.22,zz),.06,.04,1.65,WHT)
    [B_['iron'].path([Fb@Vector((s*q,-.2,6.6)),Fb@Vector((s*q,-.9,6.9)),Fb@Vector((s*q,-1.0,6.5))],.04,(.02,.02,.02),6) for q in(4.6,)];B_['iron'].lathe(Fb@Tr(s*4.6,-1.0,6.2),[(.42,0),(.12,.30),(.05,.36)],14,col=(.03,.05,.035));B_['bulb'].sph(Fb@Tr(s*4.6,-1.0,6.22),.13,(1,.66,.34),8,6)
W.box(Fb@Tr(0,-.10,14.75),1.9,.14,2.0,WHT);B_['wood'].box(Fb@Tr(0,-.16,14.92),1.55,.08,1.65,(.012,.010,.010));[W.box(Fb@Tr(0,-.20,15.0+.2*k),1.5,.05,.09,WHT) for k in range(8)]
for s in(-1,1): # a painted quilt square each side of the board, a farm's own mark
    M=Fb@Tr(s*6.35,-.16,9.55);W.box(M,2.5,.08,2.5,WHT)
    for i in range(4):
        for j in range(4):
            cx,cz=-.93+i*.62,.32+j*.62;col=((.02,.09,.20),(.62,.36,.04),(.30,.03,.02))[(abs(i-1.5)>1)+(abs(j-1.5)>1)];t3=[(-.29,-.29),(.29,-.29),(.29,.29)] if (i<2)==(j<2) else [(-.29,-.29),(.29,-.29),(-.29,.29)];B_['paint'].q([M@Vector((cx+a,-.06,cz+b)) for a,b in t3+[t3[2]]],[(0,0)]*4,col)
CU=Tr(0,BF+9,G+18.2);W.box(CU@Tr(0,0,-.8),2.6,2.6,3.0,WHT);[B_['wood'].box(CU@Tr(0,-1.32,.5+.2*k),1.7,.06,.10,(.10,.10,.10)) for k in range(7)];B_['tin'].lathe(CU@Tr(0,0,2.1)@Rz(math.pi/4),[(2.35,0),(1.2,.9),(.25,2.2),(.001,2.3)],4,col=(.42,.43,.45));B_['iron'].rod(CU@Vector((0,0,4.2)),CU@Vector((0,0,6.0)),.05,(.03,.03,.03),6);B_['iron'].rod(CU@Vector((-1.2,0,5.4)),CU@Vector((1.2,0,5.4)),.04,(.03,.03,.03),6)
hq=model('horse_statue_01')
for o in hq:o.matrix_world=CU@Tr(0,0,5.7)@Rz(.3)@Matrix.Scale(9,4)@o.matrix_world;o.data.materials.clear();o.data.materials.append(flat('vane',(.30,.17,.05),.35,.8))
for s,w in((-1,7),(1,7)): # stables either side
    x0,x1=s*10.5,s*(10.5+w)
    for y0 in(BF+4,BF+26):RB.q([(x0,y0,G-.3),(x1,y0,G-.3),(x1,y0,G+3.6),(x0,y0,G+6.0)][::s],[(0,0),(w,0),(w,4),(0,6)],RED)
    RB.q([(x1,BF+4,G-.3),(x1,BF+26,G-.3),(x1,BF+26,G+3.6),(x1,BF+4,G+3.6)][::s],[(0,0),(22,0),(22,4),(0,4)],RED);P=[(x0,BF+3.2,G+6.1),(s*(11.2+w),BF+3.2,G+3.35),(s*(11.2+w),BF+27,G+3.35),(x0,BF+27,G+6.1)];B_['tin'].q([(a,b,c+.18) for a,b,c in P][::s],[(0,0),(0,7),(22,7),(22,0)],(.42,.43,.45));W.q((P[0],P[1],(*P[1][:2],P[1][2]+.2),(*P[0][:2],P[0][2]+.2))[::s],[(0,0)]*4,WHT)
    for q in(2.0,5.0):W.box(Tr(s*(10.5+q),BF+3.9,G),1.75,.12,2.75,WHT);B_['wood'].box(Tr(s*(10.5+q),BF+3.83,G+1.35),1.4,.10,1.25,(.012,.01,.01));RB.box(Tr(s*(10.5+q),BF+3.83,G+.1),1.4,.10,1.2,tuple(c*.8 for c in RED))
hoop(B_,HX,HF,HY,G,pole=False,board=label('fbb',boardart,6.3,3.7,130,0));[B_['steel'].rod((s*2.7,BF,HY+q),(s*2.7,HF+1.4,HY+q),.10,(.2,.2,.21),6) for s in(-1,1) for q in(-.3,2.7)]
# ---- silos, windmill, the house on the rise
for x,f,r,h in((-15.5,247,3.4,19),(-23,251,3.0,15.5)):
    y=h1(x,f);B_['conc'].lathe(Tr(x,f,y-1),[(r,0),(r,h)],36,col=(.55,.53,.48));[B_['steel'].lathe(Tr(x,f,y+.7+k*.75),[(r+.03,0),(r+.05,.03),(r+.05,.07),(r+.03,.1)],36,col=(.30,.29,.28)) for k in range(int(h/.75)-1)];B_['tin'].lathe(Tr(x,f,y+h-1),[(r+.12,0)]+[(r*math.cos(a)+.05,r*.8*math.sin(a)) for a in np.linspace(.05,1.5,8)],36,col=(.46,.47,.49));B_['white'].box(Tr(x,f-r-.25,y),.9,.5,h-1,(.5,.49,.46))
x,f=36,226;y=h1(x,f);T_h=17
for a in np.arange(4)*1.5708+.785:B_['steel'].rod((x+2.6*math.cos(a),f+2.6*math.sin(a),y),(x+.35*math.cos(a),f+.35*math.sin(a),y+T_h),.10,(.5,.5,.5),6);[B_['steel'].rod((x+(2.6-2.25*k/5)*math.cos(a+q),f+(2.6-2.25*k/5)*math.sin(a+q),y+T_h*k/5),(x+(2.6-2.25*(k+1)/5)*math.cos(a+1.5708-q),f+(2.6-2.25*(k+1)/5)*math.sin(a+1.5708-q),y+T_h*(k+1)/5),.04,(.5,.5,.5),4) for k in range(5) for q in(0,1.5708)]
# the wheel is the game's: it turns
B_['paint'].box(Tr(x,f-.6,y+T_h+.6)@Rz(.35)@Tr(0,2.6,-.8),.05,2.0,1.6,(.45,.03,.02))
hB=Bag();Hs=houses.House(hB,T(66,196,h1(66,196)+.4,-.42),WHT,roof=(.10,.105,.11),shut=(.02,.05,.035),rs=4);Hs.k=1
Hs.wing(0,5,12,8.5,5.9,ridge='x',pit=.70);Hs.wing(-3.2,3.4,5.2,7.6,5.9,ridge='y',pit=.9);[Hs.win(Hs.face(q,.75,z),1.05,1.7,lit=.5) for q in(1.5,4.4) for z in(1.0,3.8)];[Hs.win(Hs.face(-3.2+q,-.4,z),1.0,1.7,lit=.4) for q in(-1.,1.) for z in(1.0,3.8)];Hs.porch(2.6,.75,7.2,2.6,2.7,5,'col',True,.24,gap=1.2);Hs.door(Hs.face(1.4 if 0 else 2.95,.75,.45),(.20,.02,.015),side=False,lamp=False);Hs.chim(4.6,5,10.6);Hs.chim(-4.8,6,10.6);[Hs.win(Hs.face(-6.,q,z,-math.pi/2),1.0,1.6,lit=.3) for q in(3,7) for z in(1,3.8)]
hm=houses.hmats();hB.done({**hm,**gmats()},SMOOTH);clock('buildings')
# ---- bales, wagon with the board, truck, jumps, trough
def rbale(x,f,a,r=.78,L=1.3):M=T(x,f,h1(x,f)+r-.06,a)@Ry(math.pi/2);B_['straw'].lathe(M@Tr(0,0,-L/2),[(.001,.02),(r*.5,.0),(r*.93,.02),(r,.08),(r,L-.08),(r*.93,L-.02),(r*.5,L),(.001,L-.02)],28,col=(1,.95,.80))
rr=random.Random(3);k=0
while k<46:
    x=rr.choice((-1,1))*rr.uniform(78,190);f=rr.uniform(70,360)
    if abs(x)/(f+7)<.62 and h1(x,f)>G+3:rbale(x,f,rr.uniform(-.4,.4),.85,1.4);k+=1
def sbale(M,q=1.,fz=0):
    B_['straw'].box(M,1.02,.48,.40,(q,q*.95,q*.80));[B_['twine'].path([M@Vector(v) for v in((s,-.245,.0),(s,-.247,.405),(s,.247,.405),(s,.245,0))],.006,(.55,.28,.08),4) for s in(-.24,.24)]
    if fz:
        for _ in range(fz):
            u,v=rg.uniform(-.5,.5,2);fa=rg.integers(3);p=(u,-.24,.2+v*.4) if fa==0 else (u,v*.48,.40) if fa==1 else (.51*np.sign(v),u*.46,.2+v*.38);d=rg.standard_normal(3)*.05+np.array([0,-.03,0] if fa==0 else [0,0,.03] if fa==1 else [.03*np.sign(v),0,0]);a_=M@Vector(p);B_['strand'].rod(a_,M@(Vector(p)+Vector(d)),.0022,tuple(np.array((.62,.46,.19))*rg.uniform(.6,1.3)),3)
x,f=29.4,92.;y=h1(x,f);yaw=-math.atan2(x,f+7)*.8;M=T(x,f,y,yaw) # a hay wagon carries the board that shows the call
B_['wood'].box(M@Tr(0,.6,1.0),8.6,2.4,.16,(.55,.42,.30));[B_['wood'].box(M@Tr(0,.6+s*.8,.82),8.4,.16,.2,(.40,.30,.2)) for s in(-1,1)]
for a in(-2.9,2.9):
    for s in(-1,1):
        Q=M@Tr(a,.6+s*1.05,.60)@Rx(math.pi/2);B_['dark'].lathe(Q,[(.60,-.06),(.60,.06),(.50,.06),(.50,-.06),(.60,-.06)],26,col=(.03,.028,.026));[B_['paint'].rod(Q@Vector((.09*math.cos(t),.09*math.sin(t),0)),Q@Vector((.52*math.cos(t),.52*math.sin(t),0)),.028,(.42,.03,.018),5) for t in np.arange(12)*.5236];B_['paint'].lathe(Q,[(.001,-.12),(.11,-.12),(.11,.12),(.001,.12)],12,col=(.42,.03,.018))
for a,b,c_ in((-3.6,.9,0),(-3.6,.9,.41),(-2.5,1.0,0),(3.4,.9,0),(3.5,.95,.41),(2.4,1.05,0),(3.3,.9,.82)):sbale(M@Tr(a,b,1.16+c_)@Rz(rg.normal()*.08),rg.uniform(.85,1.1))
w,hh=7.4,4.2;z=2.35;[B_['wood'].box(M@Tr(s*3.0,.35,1.1),.26,.26,z+hh-.9,(.35,.25,.17)) for s in(-1,1)];B_['wood'].box(M@Tr(0,.22,z),w,.14,hh,(.22,.15,.10));[W.box(M@Tr(0,.08,z+q),w+.35,.22,.26,WHT) for q in(-.18,hh-.08)];[W.box(M@Tr(s*w/2,.08,z-.18),.26,.22,hh+.36,WHT) for s in(-1,1)];quad(M@Tr(0,.10,z+.06),w-.2,hh-.12,flat('scr',(.004,.004,.005)),'scr')
car(B_,T(17.0,202.,G+.02,2.5),(.055,.16,.20),'pickup')
for x,f,a,c1 in((52,96,.3,(.05,.18,.42)),(43,116,-.5,(.50,.04,.02)),(60,122,1.1,(.55,.36,.03))): # jumps out in the paddock
    M=T(x,f,h1(x,f),a)
    for s in(-1,1):W.box(M@Tr(s*1.9,0,0),.12,.12,1.5,WHT);W.box(M@Tr(s*1.9,0,0),.12,.9,.10,WHT);[W.box(M@Tr(s*(1.9+.18*i),0,.15),.08,.05,1.15-.1*i,WHT) for i in range(1,4)]
    for z in(.35,.70,1.05):[B_['pole'].rod(M@Vector((-1.9+3.8*j/7,0,z)),M@Vector((-1.9+3.8*(j+1)/7,0,z)),.055,c1 if j%2==0 else (.8,.79,.74),7) for j in range(7)]
M=T(30.5,66,h1(30.5,66),.2);B_['steel'].lathe(M@Matrix.Diagonal((1.7,.75,1,1)),[(.001,.05),(.92,.05),(.98,.62),(1.02,.64),(.98,.66),(.94,.50),(.001,.50)],26,col=(.40,.42,.43))
M=T(-41.5,128,G,.0);x0=float(crx(128)) # a plank bridge on stone
for s in(-1,1):B_['conc'].box(Tr(x0+s*6.6,128,G-2.6),2.2,4.6,2.75,(.50,.46,.40))
[B_['wood'].box(Tr(x0-7.2+i*.36,128,G+.12),.33,4.2,.12,tuple(np.array((.55,.43,.32))*rg.uniform(.8,1.2))) for i in range(41)]
for s in(-1,1):[B_['wood'].box(Tr(x0-7+i*2.0,128+s*2.0,G),.16,.16,1.35,(.5,.4,.3)) for i in range(8)];[B_['wood'].box(Tr(x0,128+s*2.0,G+z),14.6,.09,.13,(.55,.43,.32)) for z in(.72,1.2)]
clock('gear')
# ---- horses
HS=horses();hide(list(HS.values()))
def horse(k,x,f,a,s=1.):
    y=h1(x,f)
    for o in HS[k]:instance(o,(x,f,y),a,(s,s,s))
for k,x,f,a,s in(('gry',26.9,60.5,3.1,1.02),('bay',27.0,64.,-2.95,1),('chg',-27.8,55,.05,1),('chg',33.,68,2.6,1),('blk',27.6,71.5,3.0,1.02),('pal',-32,60,.5,1),('bayg',-30.5,84,-.6,1),('blk',-28.6,103,.4,1.03),('bay',-29.8,100.6,.9,.62),('chg',-32.5,120,2.4,1),('pal',35,135,.4,1),('gry',31,163,2.4,1),('bayg',39,172,.7,1),('bay',46,161,-1.4,1),('chg',-52,150,.7,1),('blk',-56,96,-.4,1),('pal',30,190,1.7,1),('gry',-31.5,176,.9,1),('bayg',-29,186,-.3,1),('chg',66,132,1.9,1),('bay',84,176,2.2,1),('gry',-76,140,.4,1),('pal',-84,160,2.4,1)):horse(k,x,f,a,s)
clock('horses')
# ---- trees: along the creek, one in each field, the woods on the steep ground
BK=tex('bark','bark_brown_02',1.2,.6,1.1,uv=True,vc=False);LF=leafm('lf',(.055,.105,.016),(.115,.145,.026),.38);LF2=leafm('lf2',(.17,.13,.02),(.26,.13,.022),.38);N_=26000 if DRAFT else 105000
OK=[oak(i,LF,BK,13,[1,1.2,.9,1.25,1.1][i],n=N_) for i in range(5)]+[oak(9,LF2,BK,12,1.,n=N_)];hide(OK);acc=[];rn=random.Random(8)
def tree(x,f,H,k=None):put(OK[k if k is not None else (5 if rn.random()<.14 else rn.randrange(5))],x,f,h1(x,f)-.2,H/13);acc.append((x,f))
for x,f,H,k in((-31.5,42,13,1),(46,58,17,3),(-36,142,16,0),(59,108,15,1),(-28.5,215,14,2),(33,205,14,4),(80,190,19,3),(54,206,15,0),(74,212,17,1),(-52,212,17,2),(27.5,128,9.5,2),(-34,108.5,11,4)):tree(x,f,H,k)
for f in np.arange(24,325,8.):
    for s in(-1,1):
        x=float(crx(f))+s*rn.uniform(7.5,11);g_=f+rn.uniform(-3,3)
        if s>0 and x>-29 and g_<212 or rn.random()<(.45 if s>0 else .15):continue
        if abs(g_-128)<7:continue
        tree(x,g_,rn.uniform(8,15))
for _ in range(40000): # hedgerows and woods
    f=rn.uniform(60,1000)*rn.random()**.35;x=rn.uniform(-1,1)*(f*.66+30);a=abs(x);wood=a>165+18*math.sin(f/40) or f>380+40*math.sin(x/50);hedge=a>75 and (abs((f+x*.12)%118-8)<4 or abs(a-122)<4)
    if not(wood or hedge) or f<60 or a/(f+7)>.66:continue
    if len(acc)>(420 if DRAFT else 2100):break
    dm=6.5 if f<420 else 9.5
    if any((x-p)**2+(f-q)**2<dm*dm for p,q in acc):continue
    tree(x,f,rn.uniform(11,18) if wood else rn.uniform(7,12))
for _ in range(20000): # and out to the sides, as far as a phone or the projector sees
    f=rn.uniform(60,1000)*rn.random()**.35;x=rn.choice((-1,1))*rn.uniform((f+7)*.66,max((f+7)*.90,f*1.1+4));a=abs(x);wood=a>165+18*math.sin(f/40) or f>380+40*math.sin(x/50);hedge=a>75 and (abs((f+x*.12)%118-8)<4 or abs(a-122)<4)
    if not(wood or hedge) or f<60:continue
    if len(acc)>(600 if DRAFT else 2900):break
    dm=6.5 if f<420 else 9.5
    if any((x-p)**2+(f-q)**2<dm*dm for p,q in acc):continue
    tree(x,f,rn.uniform(11,18) if wood else rn.uniform(7,12))
clock(f'trees {len(acc)}')
HG=leafm('hg',(.05,.085,.018),(.09,.11,.025),.3);FL=leafm('fl',(.75,.72,.60),(.80,.55,.06),.3);SH=[shrub(i,HG,3600,.055) for i in range(2)]+[shrub(5,HG,3000,.055,FL,.35,.6)];hide(SH)
for i in range(330):
    s=rn.choice((-1,1));f=rn.uniform(26,215);x=s*(25+rn.uniform(.5,1.6)) if i%3 else float(crx(f))+rn.choice((-1,1))*rn.uniform(5,7)
    put(SH[rn.randrange(3)],x,f,h1(x,f)-.05,rn.uniform(.35,.85) if i%3 else rn.uniform(.7,1.6))
# ---- grass you can see: short on the mown strip, long and seeding in the pasture
GR=leafm('gr',(.205,.255,.070),(.245,.285,.085),.45);GL=leafm('gl',(.20,.26,.06),(.36,.31,.12),.45);GP=[blades('gs%d'%i,GR,2.5,1500 if DRAFT else 4600,.045,.015,i,.5,.8) for i in range(3)];LP=[blades('gt%d'%i,GL,2.5,900 if DRAFT else 2600,.42,.013,10+i,.75) for i in range(3)];hide(GP+LP)
nor=lambda x,f:not any(abs(math.hypot(x-t[0],f-t[1])-t[2])<1.9 for t in TG)
scatter(LP,ht,np.arange(-115,116,2.4),np.arange(24,60 if DRAFT else 125,2.4),lambda x,f:abs(x)>26.4 and abs(x)<max((f+7)*.86,f*1.03+3) and abs(x-float(crx(f)))>5.5);clock('grass')
# ---- your hayloft
DK=C['DECK'];LW_=.6;dw=DK['x']+LW_ # the loft stands wider than the rules' deck, so a phone, which is wide, isn't walled in
for i in range(int(2*dw/.235)):x=-dw+(i+.5)*.235;q=rg.uniform(.72,1.25);m=rg.uniform(-4,-1);[B_['plank'].box(Tr(x,(a+b)/2,-.05+rg.uniform(-.003,.003)),.229,b-a-.006,.05,(q,q*.96,q*.9)) for a,b in((-8.5,m),(m,1.6+rg.uniform(0,.04)))]
B_['beam'].box(Tr(0,1.45,-.42),2*dw+1,.32,.36,(.9,.8,.7));B_['iron'].box(Tr(0,1.63,-.10),2*dw,.03,.10,(.10,.09,.085))
for s in(-1,1):
    B_['beam'].box(Tr(s*4.62,1.35,-.4),.34,.34,7.2,(.95,.85,.74));B_['beam'].box(Tr(s*4.32,1.37,2.75)@Ry(s*.72),.20,.22,1.7,(.85,.76,.66));B_['beam'].box(Tr(s*4.62,-2.6,-.1),.34,.34,7,(.95,.85,.74))
    [RB.box(Tr(s*4.72,1.2-i*.30,-.05),.05,.285,6.5,tuple(np.array((.30,.21,.14))*rg.uniform(.7,1.2))) for i in range(12)]
    D0=Tr(s*4.86,1.72,-.25)@Rz(-s*.10) # a door leaf swung back flat outside
    for i in range(7):RB.box(D0@Tr(s*(.12+i*.24),0,0),.23,.05,5.6,tuple(c*rg.uniform(.85,1.15)*1.1 for c in RED))
    for z in(.05,2.7,5.4):W.box(D0@Tr(s*.85,-.05,z),1.7,.05,.20,WHT)
    W.box(D0@Tr(s*.08,-.05,0),.17,.05,5.6,WHT);[B_['iron'].box(D0@Tr(s*.25,-.085,z),.75,.02,.07,(.03,.03,.03)) for z in(.15,2.8)]
for x,f,z,a in((-3.25,.95,0,.05),(-3.3,.42,0,-.04),(-3.22,.70,.405,1.62),(-3.55,-.35,0,1.50),(3.3,1.0,0,-.06),(3.42,.46,0,.10),(3.62,-.42,0,1.62)):sbale(Tr(x+math.copysign(LW_,x),f,z)@Rz(a),rg.uniform(.92,1.08),130 if not DRAFT else 40)
for _ in range(1500 if DRAFT else 5200): # loose straw, thick by the bales, swept from where you stand
    s=rg.choice((-1,1));x=s*(3.7+LW_-abs(rg.normal())*.75);f=rg.uniform(-1.6,1.55)
    if abs(x)<1.25:continue
    a=rg.uniform(0,6.28);l=rg.uniform(.05,.17);p=Vector((x,f,.004+rg.random()*.035*(abs(x)>2.4)));B_['strand'].rod(p,p+Vector((l*math.cos(a),l*math.sin(a),rg.uniform(-.004,.02))),.0021,tuple(np.array((.62,.46,.19))*rg.uniform(.55,1.35)),3)
M=Tr(3.36+LW_,.74,.42)@Rz(-1.15)@Matrix.Scale(.78,4) # a saddle on the bales
P=[];nx,ny=22,16
for i in range(nx+1):
    u=i/nx*2-1;row=[]
    for j in range(ny+1):v=j/ny*2-1;w=(.24-.05*u+.03*u*u) if abs(v)<.4 else .24+.10*(1-abs(u)**2);x=u*.27*(1-.12*abs(v));y=math.sin(v*1.45)*w*1.05;z=.30*math.cos(v*1.45)-.02+.10*(max(0,-u-.35)/.65)**1.5*(abs(v)<.55)+.085*(max(0,u-.5)/.5)**1.3*(abs(v)<.4)-.03*math.exp(-(u*2)**2)*(abs(v)<.4);row.append(M@Vector((x,y,z)))
    P.append(row)
[B_['leather'].q((P[i][j],P[i+1][j],P[i+1][j+1],P[i][j+1]),[(0,0)]*4,(.16,.055,.018)) for i in range(nx) for j in range(ny)];[B_['leather'].path([M@Vector((.05,s*.27,.14)),M@Vector((.05,s*.31,-.10))],.013,(.13,.045,.016),5) for s in(-1,1)];[B_['steel'].path([M@Vector((.05+.055*math.sin(a),s*.31,-.165+.065*math.cos(a))) for a in np.linspace(0,6.283,15)],.007,(.6,.6,.6),5) for s in(-1,1)]
def lantern(M,k=1.,e=0): # a barn lantern hung from M
    B_['iron'].path([M@Vector((.10*k*math.cos(a),0,-.14*k+.14*k*math.sin(a))) for a in np.linspace(-.2,math.pi+.2,12)],.006*k,(.03,.03,.03),5);B_['iron'].lathe(M@Tr(0,0,-.24*k),[(.05*k,.10*k),(.085*k,.03*k),(.09*k,0)],16,col=(.05,.045,.04));B_['glassl'].lathe(M@Tr(0,0,-.42*k),[(.055*k,0),(.08*k,.06*k),(.075*k,.13*k),(.05*k,.18*k)],16);B_['iron'].lathe(M@Tr(0,0,-.54*k),[(.10*k,0),(.105*k,.07*k),(.06*k,.12*k)],16,col=(.05,.045,.04));B_['bulb'].sph(M@Tr(0,0,-.35*k),.026*k,(1.2,.60,.20),8,6);[B_['iron'].rod(M@Vector((s*.095*k,0,-.50*k)),M@Vector((s*.095*k,0,-.18*k)),.006*k,(.04,.04,.04),5) for s in(-1,1)]
    if e:point(tuple(M@Vector((0,-.12,-.35*k))),(1,.55,.22),e,.05)
B_['iron'].path([(-4.44,1.2,2.2),(-4.05,1.05,2.28),(-4.00,1.03,2.20)],.012,(.03,.03,.03),6);lantern(Tr(-4.00,1.03,2.20),1.25,14)
a,b=Vector((-3.15,1.50,.02)),Vector((-3.65,1.30,1.72));B_['plank'].rod(a.lerp(b,.0),b,.017,(1.2,1.05,.8),8);[B_['steel'].path([b+Vector((s*.10,0,0)),b+Vector((s*.105,-.02,.14)),b+Vector((s*.10-.02,-.06,.36))],.007,(.45,.45,.46),5) for s in(-1.1,-.35,.35,1.1)];B_['steel'].path([b+Vector((-.11,0,.0)),b+Vector((.11,0,0))],.008,(.45,.45,.46),5)
for j in range(5):B_['rope'].path([(3.02+(.20+.02*(j%2))*math.cos(t),1.12+(.20+.02*(j%2))*math.sin(t),.022+.036*j) for t in np.linspace(0,6.283,26)],.019,(1,.9,.7),7)
hitmat();mm={**gmats(),'white':vc('fwht',.6,0,.28),'red':tex('redb','weathered_plank_siding',2.2,.0,2.6,bs=.4,bd=.01),'tin':tex('tin','corrugated_iron_02',2.6,.15,1.5,rough=.42,metal=.35,bs=.5),'wood':vc('fwood',.8,0,.35),'conc':vc('fconc',.9,0,.4),'straw':tex('straw','reed_roof_03',1.0,.85,1.5,tint=(.95,.72,.32),tf=.45,rough=.9,bs=1.,bd=.03,dirt=.2),'twine':vc('twine',.8),'strand':vc('strand',.6,0,0),'bulb':emi('fbulb',8,False),'iron':vc('firon',.5,.6),'plank':tex('fplank','wood_planks_grey',2.1,.9,1.15,tint=(.75,.52,.32),tf=.5,bs=.6,bd=.012,rough=.75),'beam':tex('fbeam','rough_wood',1.6,.8,1.1,tint=(.62,.42,.25),tf=.5,bs=.7,bd=.02),'leather':vc('leather',.32,0,.2,.15,.3),'rope':vc('fr',.9,0,.3)}
n=N('gls');gl=n.n('BsdfGlass');gl.inputs['Roughness'].default_value=.03;gl.inputs['IOR'].default_value=1.15;n.l(gl.outputs[0],n.out.inputs[0]);mm['glassl']=n.m
B_.done(mm,SMOOTH+('straw','leather','conc','rope','glassl'));clock('props')
sunl((-.84,-.40,.36),(1,.74,.44),5.2,.8);world(TEX+os.environ.get('SKY','kloppenheim_06_puresky')+'_4k.hdr',float(os.environ.get('ROT','118')),(1,.97,.95),float(os.environ.get('SKYE','.62')))
kinds(fbulb=6,water=2);shoot('farm',{'barn':((-14,150,2),(2,226,-1),46),'horses':((12,52,-5.5),(38,84,-9.5),50),'left':((-6,40,-3),(-44,110,-9),58),'air':((-50,-50,60),(0,130,-10),50)})
