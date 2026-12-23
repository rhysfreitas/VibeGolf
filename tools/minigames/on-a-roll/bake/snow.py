# The Snowfield, place first: "the sunken lake". A warm spring under the glacier melted out a lake; the lake drained and
# its roof of ice sank: a round basin with a broken ice scarp for a rim and cracks round it in arcs. The floor came down
# on a ring of standing stones older than the ice, and their tops are out again. The rock the ice splits round stands at
# the right, its meltwater frozen on its face. python3 snow.py tee out W H spp
from rl import *
view,out,W,H,spp=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]);sc=reset();random.seed(5);np.random.seed(5);rg=np.random.default_rng(8)
# ---- light: the last of dusk low behind the far ledge, a high moon over your left shoulder
world(TEX+'qwantani_dusk_2_puresky.exr',130,(.22,.40,.92),.42);sun((.86,.10,-.40),1.25,(.62,.80,1.),.02);sun((.35,-.93,-.075),1.5,(1.,.40,.26),.03)
# ---- the ice and what the wind did to it
def crev(x,d): # cracks in arcs round the basin, each opening and closing along its way
    p=past(x,d)+3.2*N1(x,d,60,3);z=np.zeros(np.shape(x));gate=ss(-.25,.55,N2(x+500,d,75,2))
    for r,w,k in((13,1.3,3.5),(24,2.4,7),(37,3.4,11),(55,4.4,14),(78,5.,15),(108,6,16)):z=np.maximum(z,k*np.exp(-((p-r)/(w*.55*(.35+gate)))**4)*ss(.05,.5,gate))
    return z
def drift(x,d): # sastrugi: ridges cut by the wind, running across the view from the left
    u=x*.93+d*.36;v=-x*.36+d*.93;r=N1(u*.22,v,6.5,4);nr=ss(62,24,np.minimum(d,FAR-d))*ss(6,14,np.minimum(d,FAR-d));return .55*N2(x,d,34,3)+nr*(.55*np.maximum(0,N1(u*.30,v,3.4,3))**1.3+.5*N3(x,d,13,3))+.32*np.maximum(0,r)**1.2-.05*np.abs(N3(u*.3,v,2.6,3))
def H0(x,d):
    y=ground(x,d);p=past(x,d);inn=ss(0,-6,sdf(x,d));y=y+drift(x,d)*np.where(sdf(x,d)<0,.28,np.where(p<0,.55,1.))
    bank=ss(1,6,sdf(x,d))*ss(0,-3,p);t=(p+3*N1(x,d,30,2))/7.;fr=t-np.floor(t);y=y-bank*(ss(.0,.10,fr)*ss(.5,.1,fr))*.9*ss(-.2,.5,N3(x,d,40,2)) # it sank in slices: a crack at the back of each
    far=ss(8,60,p);near=np.minimum(d,FAR-d)<62;front=near&(np.abs(x)<118);y=y+far*np.where(front,0,1)*(3.5*N1(x,d,95,3)+1.2)
    y=y-np.where(p>7,crev(x,d),0)*np.where(front,.7,1)*ss(6,9,np.minimum(d,FAR-d))*ss(-2,8,np.abs(x)-6+np.where(d<8,0,20))
    y=y-.55*ss(.2,.9,np.minimum(d,FAR-d))*ss(9,5,np.minimum(d,FAR-d))-.3*(np.minimum(d,FAR-d)<=6)
    dk=np.maximum(ss(9.5,8.4,np.abs(x))*ss(-12,-10,d)*(d<.6),ss(9.5,8.4,np.abs(x))*ss(FAR+12,FAR+10,d)*(d>FAR-.6));y=np.where(dk>0,np.minimum(y,-.32),y) # under the decks
    return y
RKX,RKD=-142,FAR+112 # the rock
snow=N('snow');p=snow.pos();ge=snow.n('NewGeometry');sx=snow.n('SeparateXYZ');snow.l(ge.outputs['Normal'],sx.inputs[0]);up=sx.outputs[2];sp=snow.n('SeparateXYZ');snow.l(p,sp.inputs[0]);steep=snow.ramp(snow.math('ADD',up,snow.math('MULTIPLY',snow.math('SUBTRACT',snow.noise(.25,4,p),.5),.35)),.74,.42)
bed=snow.math('ADD',snow.math('MULTIPLY',sp.outputs[2],1.),snow.math('MULTIPLY',snow.noise(.06,3,p),7));lay=snow.noise(1.1,3,snow.scale(p,(.02,.02,1.)));ice=snow.mix(snow.ramp(lay,.35,.68),(.075,.30,.50),(.42,.68,.80));deep=snow.ramp(sp.outputs[2],-5,-17);ice=snow.mix(snow.math('MULTIPLY',snow.ramp(snow.noise(.3,5,p),.45,.7),.6),ice,(.70,.84,.90))
sn=snow.mix(snow.ramp(snow.noise(.05,4,p),.35,.7),(.80,.86,.93),(.90,.93,.96));c=snow.mix(steep,sn,ice);tx=snow.img(TEX+'snow_02_d.jpg',p,1/5.);bw=snow.n('RGBToBW');snow.l(tx,bw.inputs[0])
hgt=snow.math('ADD',snow.math('MULTIPLY',bw.outputs[0],.25),snow.math('ADD',snow.math('MULTIPLY',snow.noise(1.4,4,p,.5),.35),snow.math('MULTIPLY',snow.noise(.5,5,snow.scale(p,(.5,1.4,1))),.8)));SNOW=snow.bsdf(c,snow.mix(steep,(.62,.62,.62),(.22,.22,.22)),bump=hgt,bs=.55,bd=.35);b=[q for q in snow.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Subsurface Weight'].default_value=.22;b.inputs['Subsurface Radius'].default_value=(.5,.9,1.6);b.inputs['Subsurface Scale'].default_value=.8
v,f=grid(-190,190,-14,FAR+30,.62,H0);mesh('g0',v,f,SNOW,True)
def Hf(x,d): # out past the field: the glacier between its mountains
    y=H0(x,d);r=np.hypot(x,d-MID);k=ss(300,900,r);y=y*(1-k)+k*(10*N2(x,d,420,3)-6)
    a=np.arctan2(x,d-MID);side=ss(.30,.62,np.abs(a))*1.;rid=1-np.abs(N1(x+900,d,900,6,.52));rid2=1-np.abs(N3(x,d+400,520,6,.55));m=ss(620,2100,r)*(.05+.95*side)*ss(5600,3300,r)+.62*ss(2500,3900,r)*ss(6300,5200,r)*(1-side)
    return y+m*(np.maximum(0,rid)**2.0*560+np.maximum(0,rid2)**2.*210+120*N2(x,d,1300,3))*1.0
mt=N('mts');p=mt.pos();ge=mt.n('NewGeometry');sx=mt.n('SeparateXYZ');mt.l(ge.outputs['Normal'],sx.inputs[0]);s=mt.ramp(mt.math('ADD',sx.outputs[2],mt.math('MULTIPLY',mt.math('SUBTRACT',mt.noise(.012,6,p,.65),.5),.7)),.56,.74);rock=mt.mix(mt.noise(.02,6,p,.7),(.030,.034,.045),(.12,.115,.12));MTS=mt.bsdf(mt.mix(s,rock,(.84,.88,.94)),.8,bump=mt.noise(.03,8,p,.7),bs=.8,bd=14)
inner=lambda x,d:(np.abs(x)<187)&(d>-11)&(d<FAR+27)
v,f=grid(-700,700,-300,1000,4.2,Hf,inner);mesh('g1',v,f,SNOW,True);v,f=grid(-5600,5600,-300,6600,26,Hf,lambda x,d:(np.abs(x)<690)&(d<990));mesh('g2',v,f,MTS,True)
# ---- the scarp the basin tore from its rim: blue ice in beds, bayed and leaning, snow on its head
IC=N('ice');p=IC.pos();sp=IC.n('SeparateXYZ');IC.l(p,sp.inputs[0]);ge=IC.n('NewGeometry');sx=IC.n('SeparateXYZ');IC.l(ge.outputs['Normal'],sx.inputs[0]);bd=IC.noise(2.6,4,IC.scale(p,(.05,.05,1.)),.6);ic=IC.mix(IC.ramp(bd,.36,.64),(.13,.38,.56),(.52,.75,.85));ic=IC.mix(IC.math('MULTIPLY',IC.ramp(IC.noise(.22,6,p,.65),.40,.60),.85),ic,(.80,.90,.95));cap=IC.ramp(sx.outputs[2],.45,.75);ICE=IC.bsdf(IC.mix(cap,ic,(.80,.86,.93)),IC.mix(cap,(.14,.14,.14),(.65,.65,.65)),bump=IC.math('ADD',IC.math('MULTIPLY',IC.noise(.9,6,p,.55),IC.math('SUBTRACT',1.,IC.math('MULTIPLY',cap,.8))),IC.math('MULTIPLY',bd,.5)),bs=.55,bd=.55);b=[q for q in IC.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Subsurface Weight'].default_value=.35;b.inputs['Subsurface Radius'].default_value=(.25,.8,1.5);b.inputs['Subsurface Scale'].default_value=1.2
n=2600;L=wallline(n,5.);t=np.roll(L,-1,0)-np.roll(L,1,0);t/=np.linalg.norm(t,axis=1)[:,None];nr=np.c_[t[:,1],-t[:,0]];nr*=np.sign((nr*(L-[0,MID])).sum(1))[:,None] # out from the basin
top=walltop(L[:,0],L[:,1]);blk=N2(L[:,0],L[:,1],9,2);cut=np.floor((N1(L[:,0],L[:,1],22,2)+4)*6);jag=np.modf(np.abs(np.sin(cut*77.7))*437)[0];tall=top>1.6;h=top*np.where(tall,.86+.36*jag,1)+np.where(tall,.3*blk,.05*blk);rows=[]
for u,o_ in((-.18,-1.4),(0,-1.95),(.12,-2.05),(.3,-1.85),(.48,-2.05),(.66,-1.8),(.82,-2.0),(.95,-1.95),(1.0,-1.6),(1.03,-.4),(1.0,1.6),(.6,2.2),(-.2,2.6)):
    bay=(.75*N3(L[:,0]*1+u*9,L[:,1],7.5,3)+.5*(jag-.5))*np.where(tall,1,.25)*(o_<0);P=L+nr*(o_+bay)[:,None];rows.append(np.c_[P,ground(P[:,0],P[:,1])+h*u-.25])
V=np.concatenate(rows);k=len(rows);i=np.arange(n);j=(i+1)%n;F=np.concatenate([np.c_[a*n+i,a*n+j,(a+1)*n+j,(a+1)*n+i] for a in range(k-1)]);o=mesh('scarp',V,F,ICE,True);o.data.set_sharp_from_angle(angle=math.radians(50))
def berg(name,seed,sx_,sy_,sz_,sub=5,jag=.26): # a block of ice, split along flat faces
    import bmesh;bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1);g=np.random.default_rng(seed);C=np.array([q.co for q in bm.verts]);N_=g.normal(size=(15,3));N_/=np.linalg.norm(N_,axis=1)[:,None];D_=g.uniform(.52,.86,15)
    for a,b_ in zip(N_,D_):e=C@a-b_;C=C-np.maximum(e,0)[:,None]*a*.97
    C*=1+0.03*N1(C[:,0]*30+seed*7,C[:,1]*30+C[:,2]*47,9,3)[:,None]
    for q,c_ in zip(bm.verts,C):q.co=c_*np.array((sx_,sy_,sz_))
    m=bpy.data.meshes.new(name);bm.to_mesh(m);bm.free();m.materials.append(ICE);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));m.set_sharp_from_angle(angle=math.radians(24));return link(bpy.data.objects.new(name,m))
pr=[berg('b%d'%i,20+i,1,.8+.3*R(),.9+.5*R(),4) for i in range(6)];P=[];Rt=[];S_=[]
for _ in range(420): # what fell from the scarp, and rubble round the cracks
    a=rg.integers(n);
    if not tall[a] and R()<.45:continue
    o_=-2.5-abs(rg.normal())*2.2 if R()<.55 else 3+abs(rg.normal())*7;q=L[a]+nr[a]*o_;s=.3+1.1*R()**2.5;P.append((*q,float(H0(q[0],q[1]))+.2*s));Rt.append(rg.uniform(0,6.28,3));S_.append(s)
scatter('rub',pr,P,Rt,S_)
# seracs: the plateau's edge broken into towers leaning away from where it sank
ser=[berg('s%d'%i,60+i,.62+.2*R(),.55+.25*R(),1.5+.8*R(),5) for i in range(7)];P=[];Rt=[];S_=[]
for cx,cd,m,sp_,s0 in((-172,92,12,17,9),(-196,140,14,20,12),(-165,188,12,18,9),(-228,110,12,22,14),(-240,185,14,26,16),(-150,236,9,16,8),(-290,240,14,34,19),(-205,285,12,28,13),(196,FAR-52,8,16,14),(222,FAR+20,12,24,22),(158,FAR+40,9,14,13),(-40,FAR+150,10,30,15),(20,FAR+190,10,34,17),(185,FAR+110,14,26,26),(260,FAR+150,16,40,34),(-150,FAR-14,6,10,10)):
    for _ in range(m):
        x,d=cx+rg.normal()*sp_,cd+rg.normal()*sp_
        if past(x,d)<14 or(abs(x)<30 and d>FAR):continue
        s=s0*(.4+.75*R());P.append((x,d,float(H0(x,d))+s*.55));Rt.append(((R()-.5)*.35,(R()-.5)*.35+.12*np.sign(x),R()*6.28));S_.append(s*.55)
scatter('ser',ser,P,Rt,S_)
# ---- the rock the ice splits round, and its frozen fall
RM=N('rock');p=RM.pos();a=RM.img(TEX+'rock_face_04_d.jpg',p,1/15.);ge=RM.n('NewGeometry');sx=RM.n('SeparateXYZ');RM.l(ge.outputs['Normal'],sx.inputs[0]);sv=RM.ramp(RM.math('ADD',sx.outputs[2],RM.math('MULTIPLY',RM.math('SUBTRACT',RM.noise(.4,5,p),.5),.5)),.42,.62);RKM=RM.bsdf(RM.mix(sv,RM.mix(1,a,(.52,.58,.72),'MULTIPLY'),(.86,.90,.95)),.75,bump=RM.noise(.7,8,p,.7),bs=.8,bd=1.2)
def rk(x,d):
    u,v=(x-RKX),(d-RKD);r=np.hypot(u/84,v/62);base=np.maximum(0,1-r**2.6);st=62*base*(.80+.30*N1(x,d,44,4))
    stp=9.;q=st/stp;fl=np.floor(q);st=stp*(fl+ss(.58,.98,q-fl));return np.where(r<1.05,st+2.4*N2(x,d,11,4)*base**.3-3*(base<=0),-4)
v,f=grid(RKX-90,RKX+90,RKD-66,RKD+66,.8,lambda x,d:np.maximum(ground(x,d)-3,ground(x,d)*0+rk(x,d)),lambda x,d:past(x,d)<11);mesh('crag',v,f,RKM,True)
FL=N('fall');p=FL.pos();fs=FL.noise(1,5,FL.scale(p,(1.1,1.1,.10)),.6);FALL=FL.bsdf(FL.mix(FL.ramp(fs,.35,.62),(.10,.42,.62),(.80,.92,.96)),.16,bump=fs,bs=.7,bd=.8);[setattr(q.inputs['Subsurface Weight'],'default_value',.3) for q in FL.t.nodes if q.type=='BSDF_PRINCIPLED']
q=B()
for _ in range(150): # ropes of ice down the steps
    w=rg.normal()*7.5;x0_=RKX+34+w;zt=38-abs(w)*1.1+rg.uniform(-3,3);x0=None;z=zt;r=.7+1.0*R()
    for zz in np.arange(zt,0,-7.):
        xs=np.arange(RKD-62,RKD,1.);hh=np.maximum(ground(xs*0+x0_,xs)-3,rk(xs*0+x0_,xs));k_=np.argmax(hh>zz-1);xx=xs[k_];ln=7+3*R();q.lathe(T(x0_+rg.normal()*.5,xx-1.0*R(),zz-ln),[(.02,0),(r*.35,ln*.18),(r*.8,ln*.6),(r,ln*.9),(r*.4,ln)],9)
q.obj('fall',FALL,True)
# spruce in its lee, loaded with snow
SP=N('spruce');at=SP.n('Attribute');at.attribute_name='col';ge=SP.n('NewGeometry');sx=SP.n('SeparateXYZ');SP.l(ge.outputs['Normal'],sx.inputs[0]);ab=SP.math('ABSOLUTE',sx.outputs[2]);SPR=SP.bsdf(SP.mix(SP.math('MULTIPLY',SP.ramp(ab,.35,.6),SP.ramp(SP.noise(1.1,4,SP.pos()),.32,.5)),at.outputs[0],(.82,.88,.94)),.8)
def spruce(seed):
    g=np.random.default_rng(seed);V=[];C=[];hh=11.
    for z in np.arange(.8,hh,.16):
        u=z/hh;l=(1-u)**.8*2.7*(.8+.3*g.random())+.12
        for a in g.uniform(0,6.283,int(5+8*(1-u))):
            c,s=math.cos(a),math.sin(a);n_=7
            for j in range(n_):
                t0=j/n_;t1=(j+1.6)/n_;w=.30*(1-t0*.7)*(l/2+.4);dz=lambda t:-(t**1.4)*l*.42+.10*l*t**3;sd=1 if j%2 else -1
                A=(l*t0*c,l*t0*s,z+dz(t0));E_=(l*t1*c-sd*s*w,l*t1*s+sd*c*w,z+dz(t1)-.10);F_=(l*min(1,t0+.3)*c,l*min(1,t0+.3)*s,z+dz(min(1,t0+.3)));V+=[A,E_,F_];C.append(np.array((.020,.045,.036))*(.5+1.*g.random()))
    o=mesh('sp%d'%seed,V,np.arange(len(V)).reshape(-1,3),SPR,False,col=np.array(C));return o
P=[];S_=[]
for _ in range(700):
    x=RKX+20+rg.normal()*75;d=RKD-34+rg.normal()*30
    if past(x,d)<9 or float(rk(np.array(x),np.array(d)))>16 or (abs(x-(RKX+34))<13 and d<RKD-5):continue
    P.append((x,d,float(np.maximum(H0(x,d)-.3,rk(np.array(x),np.array(d))))));S_.append(.55+.75*R()**1.5)
for _ in range(500):
    x=-330+rg.normal()*60;d=520+rg.normal()*100;P.append((x,d,float(Hf(x,d))));S_.append(.7+.7*R())
for _ in range(700):
    x=260+rg.normal()*90;d=470+rg.normal()*110;P.append((x,d,float(Hf(x,d))));S_.append(.7+.7*R())
print('INPIT',[tuple(np.round(q,1)) for q in P if past(q[0],q[1])<8]);_=[(P.pop(i),S_.pop(i)) for i in range(len(P)-1,-1,-1) if past(P[i][0],P[i][1])<8]
for x,d,k in((-31,24,.62),(-37,28,.9),(-28.5,28,.42),(33,25,.75),(39,29,1.),(29,29,.45)):P.append((x,d,float(H0(x,d))-.2));S_.append(k)
scatter('trees',[spruce(i) for i in range(5)],P,[(0,0,6.28*R()) for _ in P],S_)
# ---- timber: your ledge, theirs, the hall
WD=N('wood');uv=uvn(WD);wd=uimg(WD,TEX+'wood_floor_deck_d.jpg',uv,2.4);ge=WD.n('NewGeometry');sx=WD.n('SeparateXYZ');WD.l(ge.outputs['Normal'],sx.inputs[0]);p=WD.pos();fr=WD.math('MULTIPLY',WD.ramp(WD.noise(1.3,7,p,.68),.52,.62),WD.ramp(sx.outputs[2],.6,.9));WOOD=WD.bsdf(WD.mix(fr,WD.mix(1,vcol(WD,hsv(WD,wd,.8,.55)),(.8,.72,.66),'MULTIPLY'),(.85,.90,.95)),.65,bump=WD.math('ADD',WD.math('MULTIPLY',fr,.4),WD.noise(3,6,WD.scale(p,(5,.4,5)))),bs=.35,bd=.03)
IRON=flat('iron',(.02,.02,.022),.5,.7);FIRE=glow('fire',(1.,.27,.035),9);FIRE2=glow('fire2',(1.,.52,.12),17)
u=U()
for td,s in((0,1),(FAR,-1)):
    for i in range(48):
        x=-8.4+i*.357;k=.75+.5*R();u.box(T(x,td-s*4.9,-.10+.010*R(),0),.335,10.6,.085,(k,k*.97,k*.93))
    u.box(T(0,td+s*.44,-.36),17.2,.16,.34,(.8,.78,.75));[u.box(T(x,td+s*.30,-6),.38,.38,6,(.6,.58,.55)) for x in np.linspace(-8,8,9)]
    for x in(-8.4,8.4):[u.box(T(x,td-s*yy,0),.26,.26,1.15,(.7,.68,.65)) for yy in(.3,2.8,5.3,7.8)];u.box(T(x,td-s*4,1.0),.16,8.6,.12,(.8,.76,.7))
u.obj('deck',WOOD);hitmat()
def fire(x,d,y,s=1.,w=1.): # flames in an iron basket
    q=B();q.lathe(T(x,d,y),[(.25*s,0),(.62*s,.55*s)],10);[q.lathe(T(x,d,y+k*s),[(r*s,0),(r*s,.06*s)],14) for k,r in((0,.3),(.28,.47),(.55,.65))];q.obj('basket',IRON)
    f_=B();g_=B()
    for i in range(15):a=R()*6.283;r=.42*s*R()**.5;h_=(.7+1.5*R())*s*(1-.5*r/(.42*s));M=T(x+r*math.cos(a),d+r*math.sin(a),y+.3*s,R()*6)@Matrix.Rotation((R()-.5)*.35,4,'X');(f_ if i%3 else g_).lathe(M,[(.02,0),(.20*s,h_*.22),(.15*s,h_*.5),(.06*s,h_*.8),(.0,h_)],7)
    f_.obj('fl',FIRE,True);g_.obj('fl2',FIRE2,True);point((x,d,y+1.4*s),(1.,.46,.14),900*s*s*w,.4*s)
for x in(-8.4,8.4):fire(x,FAR+.6,1.3,1.5,2.5)
for x in(-8.4,8.4):fire(x,-.9,1.15,.7,.12)
# a lantern on your lip
q=B();LX,LD=-2.55,.12;q.box(T(LX,LD,0),.24,.24,.03,(1,1,1));q.box(T(LX,LD,.34),.26,.26,.03);[q.box(T(LX+a*.1,LD+b_*.1,.03),.018,.018,.31) for a in(-1,1) for b_ in(-1,1)];q.lathe(T(LX,LD,.37),[(.13,0),(.03,.1),(.02,.13)],8);q.obj('lant',IRON);q=B();q.lathe(T(LX,LD,.05),[(.0,0),(.028,.03),(.02,.1),(0,.2)],8);q.obj('lf',FIRE2,True);point((LX,LD,.2),(1.,.55,.22),14,.04)
q=B() # icicles along your lip and theirs
for td,s in((0,1),(FAR,-1)):
    for _ in range(90):l=.12+.7*R()**2;q.lathe(T(-8.5+17*R(),td+s*.53,-.34-l),[(0,0),(.02,l*.6),(.045,l)],6)
q.obj('icl',FALL,True)
# the hall, lit, up on the shelf behind the far ledge: turf-dark timber, steep roof under snow
HX_,HD_=92,FAR+78;HZ=float(H0(HX_,HD_))-.6;u=U();M=T(HX_,HD_,HZ,-.35);u.box(M,40,14,7,(.55,.5,.48))
for x in np.arange(-19,20,4.75):u.box(M@Matrix.Translation((x,-7.1,0)),.5,.5,7.2,(.45,.42,.4))
u.obj('hall',WOOD);rf=B()
for s in(-1,1):
    for i in range(20):
        a,b_=-21+i*2.1,-21+(i+1)*2.1;rf.quad(*[tuple(M@Vector(p_)) for p_ in((a,s*8.6,5.9),(b_,s*8.6,5.9),(b_,0,16.6),(a,0,16.6))][::s])
        rf.quad(*[tuple(M@Vector(p_)) for p_ in((a,s*8.7,5.4),(b_,s*8.7,5.4),(b_,s*8.7,6.3),(a,s*8.7,6.3))][::s])
    [rf.v.append(tuple(M@Vector(p_))) for p_ in((s*20,-7,7),(s*20,7,7),(s*20,0,16))];rf.f.append((len(rf.v)-3,len(rf.v)-2,len(rf.v)-1));rf.c.append((1,1,1))
rf.obj('hroof',SNOW);WINL=glow('wl',(1.,.55,.20),11);w=B();[w.box(M@Matrix.Translation((x,-7.06,2.3)),1.7,.1,2.6) for x in(-16.6,-11.9,-7.1,-2.4,2.4,7.1,11.9,16.6)];w.box(M@Matrix.Translation((-20.1,0,.2)),.1,3,4.4);w.obj('hw',WINL);[point(tuple(M@Vector((x,-10,3))),(1,.5,.2),3500,1) for x in(-12,0,12)]
# ---- the seven rings of stones: what was here before the ice
ST=N('stone');p=ST.n('TexCoord').outputs['Object'];a=ST.img(TEX+'rock_boulder_dry_d.jpg',p,1/3.);ge=ST.n('NewGeometry');sx=ST.n('SeparateXYZ');ST.l(ge.outputs['Normal'],sx.inputs[0]);cp=ST.ramp(ST.math('ADD',sx.outputs[2],ST.math('MULTIPLY',ST.math('SUBTRACT',ST.noise(1.5,4,p),.5),.5)),.45,.62);STONE=ST.bsdf(ST.mix(cp,ST.mix(1,a,(.62,.68,.80),'MULTIPLY'),(.88,.92,.96)),.8,bump=ST.noise(2.5,7,p,.65),bs=.6,bd=.15)
def stone(seed): 
    bm_=__import__('bmesh').new();bm=__import__('bmesh');bm.ops.create_cube(bm_,size=2);bm.ops.subdivide_edges(bm_,edges=bm_.edges,cuts=22,use_grid_fill=True);C=np.array([q.co for q in bm_.verts]);g=np.random.default_rng(seed)
    l=(np.abs(C)**7).sum(1)**(1/7.);C=C/l[:,None];C[:,2]+=.22*C[:,0]*(g.random()-.3)*(C[:,2]>0);C[:,:2]*=(1-.16*(C[:,2:]+1)/2);C[:,0]+=.10*N1(C[:,2]*9+seed*9,C[:,1]*4,8,3);C[:,1]+=.12*N2(C[:,0]*9+seed*5,C[:,2]*9,8,4);C*=np.array((.80+.2*g.random(),.42,1.85+.35*g.random()))
    for q,c_ in zip(bm_.verts,C):q.co=c_
    m=bpy.data.meshes.new('st');bm_.to_mesh(m);bm_.free();m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));o=link(bpy.data.objects.new('st%d'%seed,m));o.data.materials.append(STONE);return o
sts=[stone(200+i) for i in range(6)];P=[];Rt=[];S_=[]
for k in range(7):
    for i,(x,d,a) in enumerate(ringpts(k,8)):P.append((x,d,-DROP+1.35));Rt.append(((R()-.5)*.14,(R()-.5)*.14,a+math.pi/2));S_.append(1.+.18*R())
scatter('stones',sts,P,Rt,S_)
RUT=N('rut');RUTM=RUT.bsdf((.42,.55,.70),.6,bump=RUT.noise(1.2,5,RUT.pos()),bs=.6,bd=.4)
for k in range(7):annulus('rut%d'%k,k,13.5,14.9,.10,RUTM)
FIRE.pass_index=6;FIRE2.pass_index=6;GR=glow('gr',(1.,.22,.02),5.);GB=glow('gb',(.16,.70,1.),3.2);RL_=glow('rl',(1.,.42,.10),20);RB_=glow('rb',(.25,.80,1.),13)
def runes(k,seed): # cut in the stones' faces
    b_=B();g=random.Random(seed)
    for i,(x,d,a) in enumerate(ringpts(k,8)):
        M=T(x,d,-DROP+.9,a+math.pi/2)
        for z in(0,.75,1.5):
            for s in(-1,1):
                for j in range(3):b_.box(M@Matrix.Translation(((g.random()-.5)*.5,s*.40,z+g.random()*.3))@Matrix.Rotation((g.random()-.5)*1.8,4,'Y'),.09,.16,.55)
    return b_
for k in(range(7) if BAKE else(LIT,)):
    with state(k,'lit'):
        annulus('lit%d'%k,k,13.5,14.9,.16,GR);x,d=RINGS[k];[point((x+8*math.cos(a),d+8*math.sin(a),-DROP+2.2),(1.,.36,.08),2600,3) for a in np.arange(0,6.2,1.57)];runes(k,k).obj('rl',RL_)
        for i,(x,d,a) in enumerate(ringpts(k,8)):
            if i%2==0:fire(x,d,-DROP+3.0,1.75,1.1)
for k in(range(7) if BAKE else(NEXT,)):
    with state(k,'next'):annulus('nxt%d'%k,k,13.5,14.9,.16,GB);runes(k,k).obj('rb',RB_);[point((x,d,-DROP+2.2),(.2,.65,1.),260,.6) for x,d,a in ringpts(k,8)]
# ---- the snowball: rolled up in sheets, with what it picked up; its track
import bmesh
LAYB=set(bpy.data.objects);bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=8,radius=1);C=np.array([q.co for q in bm.verts]);
th=np.arctan2(C[:,1],C[:,2]);ax=C[:,0];wr=ax*3.2+.35*N1(C[:,0]*20,C[:,1]*20+C[:,2]*31,7,3);e=wr+th/6.283*1.;fr=e-np.floor(e);n1=N2(C[:,0]*24+C[:,2]*11,C[:,1]*24,9,4,.45);n2=N3(C[:,0]*40,C[:,1]*40+C[:,2]*55,5,4);rr=Rb*(.975+.007*ss(0,.90,fr)*ss(1,.90,fr)+.012*n1+.0022*n2)
for q,c_,r_ in zip(bm.verts,C,rr):q.co=c_*r_
m=bpy.data.meshes.new('ball');bm.to_mesh(m);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
BL=N('ballm');p=BL.n('TexCoord').outputs['Object'];g=BL.img(TEX+'snow_02_d.jpg',p,1/6.);bw=BL.n('RGBToBW');BL.l(g,bw.inputs[0]);BALL=BL.bsdf(BL.mix(BL.ramp(BL.noise(.16,6,p,.6),.40,.70),(.86,.90,.95),(.50,.66,.84)),.6,bump=BL.math('ADD',BL.math('MULTIPLY',bw.outputs[0],.8),BL.noise(1.1,6,p,.55)),bs=.45,bd=.3);[(setattr(q.inputs['Subsurface Weight'],'default_value',.2),setattr(q.inputs['Subsurface Scale'],'default_value',.8)) for q in BL.t.nodes if q.type=='BSDF_PRINCIPLED'];m.materials.append(BALL);bo=link(bpy.data.objects.new('ball',m));bo.location=(0,MID,-DROP+Rb*.94);bo.rotation_euler=(.4,.5,.6)
LAY['ball']=[bo]
# aurora: curtains of light, brightest at their hem
def curtain(pts,y0,hh,seed,e,nm):
    P=dense_(pts,9);n_=len(P);k=22;V=[];C=[]
    s=np.arange(n_);ray=.5+.5*np.clip(N1(s*1.,s*0+seed*50,16,4,.55),-1.6,1.6)/1.6;env=np.sin(np.pi*s/(n_-1))**.6;br=(.15+.95*clip(N2(s*3.,s*0+seed*90,70,2)*.5+.5,0,1))
    for j in range(k+1):
        u=j/k;V.append(np.c_[P[:,0],P[:,1],y0+hh*u*(.7+.5*ray)]);a=(np.exp(-u*3.0)*ss(0,.07,u)*.9+.10*np.exp(-((u-.6)/.3)**2))*env*br*(.25+.95*ray**1.4);t=ss(.15,.75,u)[...,None] if np.ndim(u) else ss(.15,.75,u);C.append(a[:,None]*(np.array((.10,1.,.42))*(1-t)+np.array((.42,.16,.95))*t))
    V=np.concatenate(V);C=np.concatenate(C);i=(np.arange(k)[:,None]*n_+np.arange(n_-1)).ravel();o=mesh(nm,V,np.c_[i,i+1,i+n_+1,i+n_],None);a=o.data.attributes.new('g','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[C,np.ones(len(C))].astype(np.float32).ravel())
    A=N(nm);at=A.n('Attribute');at.attribute_name='g';E_=A.n('Emission');A.l(at.outputs[0],E_.inputs[0]);E_.inputs[1].default_value=e;tr=A.n('BsdfTransparent');ad=A.n('AddShader');A.l(E_.outputs[0],ad.inputs[0]);A.l(tr.outputs[0],ad.inputs[1]);A.l(ad.outputs[0],A.out.inputs[0]);A.m.cycles.emission_sampling='NONE';o.data.materials.append(A.m);o.visible_shadow=False;return o
def dense_(P,st):
    from scipy.interpolate import splprep,splev;P=np.array(P,float);t,_=splprep(P.T,s=0,k=3);l=np.hypot(*np.diff(P,axis=0).T).sum();return np.array(splev(np.linspace(0,1,int(l/st)),t)).T
curtain([(-3900,6900),(-2300,5200),(-1500,6900),(-600,5000),(-100,6600),(900,5300),(1300,7200),(2300,5400),(3900,7000)],210,1700,1,.95,'au1');curtain([(-3800,7600),(-1800,8600),(-300,7500),(900,8600),(2600,7700),(4600,8800)],330,2300,2,.6,'au2')
if BAKE:bake('snow',.12);sys.exit()
go(view,out,W,H,spp,float(next((a[4:] for a in sys.argv if a.startswith('exp=')),.12)))
