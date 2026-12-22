# ---- the barn you hit from
con=texmat('conc','concrete_floor_worn_001',1/2.6,.4,2.3,(.20,.185,.165),.5,.7,.3,.02);q=B();q.box(T(0,-4.6,-.5),21,11.8,.5);q.box(T(0,1.0,-2.6),21,.5,2.55,(.8,.8,.8));q.obj('slab',con)
st=B()
for x in np.arange(-10,10,.62): # stone footing in courses
    for k in range(5):kc=random.uniform(.7,1.1);st.box(T(x+random.uniform(0,.2),1.28,-2.6+k*.5),.60,.35,.47,(.36*kc,.34*kc,.30*kc))
st.obj('foot',texmat('footm','rock_boulder_dry',1/1.2,.4,1.8,(1,1,1),.3,.9,.4,.05,vc=True))
wd=texmat('timber','weathered_brown_planks',1/1.3,.75,1.7,(.30,.19,.11),.25,.75,.5,.03,vc=True);rd=texmat('redwood','weathered_brown_planks',1/1.6,.6,2.0,(.36,.045,.025),.72,.7,.6,.03,vc=True)
bm=B();RB_=B();ir=B()
for s_ in(-1,1):
    bm.box(T(s_*3.82,.75,0),.30,.36,3.9);bm.box(T(s_*4.08,.74,0),.22,.3,3.9,(.9,.9,.9))
    for i in range(18):RB_.box(T(s_*(4.32+i*.27),.72,0),.262,.06,5.6,(random.uniform(.8,1.1),)*3)
    # the rolled-aside door
    for i in range(12):RB_.box(T(s_*(4.25+i*.29),1.02,.08),.282,.05,3.3,(random.uniform(.8,1.1),)*3)
    for z in(.12,3.2):RB_.box(T(s_*5.85,1.08,z),3.5,.05,.2,(1.9,9,12))
    for z,r_ in((.3,.72),(.3,-.72)):RB_.box(T(s_*5.85,1.08,1.7)@Matrix.Rotation(r_,4,'Y')@Matrix.Translation((0,0,-.1)),4.3,.05,.2,(1.9,9,12))
bm.box(T(0,.75,3.55),20,.40,.42);RB_.box(T(0,.78,3.95),20,.06,2.2)
for i in range(7):bm.box(T(-9+i*3,-4.6,5.0),.2,11,.32,(.7,.7,.7))
rod(ir,(-9.5,1.05,3.52),(9.5,1.05,3.52),.045,(.06,.06,.065))
for i in range(6):x=-7+i*2.8;ir.box(T(x,1.05,3.38),.09,.05,.3,(.06,.06,.065))
# tools on the header: rake, fork, cup cutter, switch, spade, edger
IR=(.13,.13,.14);AS=(.42,.27,.13)
def tool(x,k):
    z=3.5;rod(ir,(x,.5,z),(x,.62,z),.012,IR);b0=z-.06;rod(bm,(x,.5,b0),(x,.5,b0-.62),.017,(1.6,1.6,1.6))
    e=b0-.62
    if k==0:ir.box(T(x,.5,e-.03),.52,.04,.035,IR);[ir.box(T(x-.24+j*.044,.5,e-.12),.010,.012,.10,IR) for j in range(12)]
    if k==1:[rod(ir,(x+j*.05,.5,e),(x+j*.055,.47,e-.30),.008,IR) for j in(-1.5,-.5,.5,1.5)];ir.box(T(x,.5,e-.02),.2,.03,.03,IR)
    if k==2:ir.lathe(T(x,.5,e-.26),[(.055,0),(.055,.26),(.045,.27)],16,(.35,.36,.38))
    if k==3:ir.box(T(x,.5,e-.32),.20,.02,.32,(.30,.31,.33));
    if k==4:ir.lathe(T(x,.5,e-.12)@Matrix.Rotation(math.pi/2,4,'X'),[(.001,.01),(.12,.004),(.12,-.004),(.001,-.01)],20,(.30,.31,.33))
for i,k in enumerate((0,3,1,4,2,0,3)):tool(-3.7+i*1.23,k)
ir.lathe(T(0,-1.4,3.1),[(.02,1.6),(.02,.45),(.05,.42),(.06,.3),(.24,.06),(.25,0),(.235,0),(.05,.27)],24,(.05,.16,.09));sph(ir,(0,-1.4,3.1),.06,(1,.9,.7))
# the mower on the right: a triplex greens mower, reels out front
GN=(.018,.115,.030);YL=(.80,.52,.03);BL=(.02,.02,.022);M=T(3.42,-.55,0,2.60)@Matrix.Scale(.92,4);mw=B()
mw.box(M@Matrix.Translation((0,0,.36)),.62,1.55,.16,GN);mw.box(M@Matrix.Translation((0,.42,.5)),.66,.72,.42,GN);mw.box(M@Matrix.Translation((0,.80,.54)),.52,.06,.32,BL)
for i in range(6):mw.box(M@Matrix.Translation((0,.84,.57+i*.045)),.5,.03,.018,(.10,.10,.10))
mw.box(M@Matrix.Translation((0,-.05,.62)),.50,.46,.12,BL);mw.box(M@Matrix.Translation((0,.20,.70))@Matrix.Rotation(-.18,4,'X'),.48,.10,.46,BL);mw.box(M@Matrix.Translation((0,-.05,.745)),.44,.40,.03,YL)
rod(mw,tuple(M@Vector((0,-.62,.5))),tuple(M@Vector((0,-.44,.98))),.028,BL);mw.lathe(M@Matrix.Translation((0,-.43,.99))@Matrix.Rotation(.45,4,'X'),[(.175,-.014),(.19,0),(.175,.014),(.16,0),(.175,-.014)],28,BL)
for a in range(3):v=Matrix.Rotation(a*2.094,4,'Z');rod(mw,tuple(M@Matrix.Translation((0,-.43,.99))@Matrix.Rotation(.45,4,'X')@v@Vector((0,0,0))),tuple(M@Matrix.Translation((0,-.43,.99))@Matrix.Rotation(.45,4,'X')@v@Vector((.17,0,0))),.011,BL)
for s_ in(-1,1):rod(mw,tuple(M@Vector((s_*.3,.38,.7))),tuple(M@Vector((s_*.3,.38,1.62))),.024,BL)
rod(mw,tuple(M@Vector((-.3,.38,1.62))),tuple(M@Vector((.3,.38,1.62))),.024,BL)
for s_ in(-1,1):wheel(mw,M@Matrix.Translation((s_*.52,-.35,.25))@Matrix.Rotation(math.pi/2,4,'Z'),.25,.24,YL)
wheel(mw,M@Matrix.Translation((0,.72,.22))@Matrix.Rotation(math.pi/2,4,'Z'),.22,.24,YL)
for x,y in((-.50,-.95),(.50,-.95),(0,.12)):
    C_=M@Matrix.Translation((x,y,.17));mw.box(C_@Matrix.Translation((0,-.12,.0)),.72,.05,.2,GN);[mw.box(C_@Matrix.Translation((s_*.36,0,-.1)),.03,.34,.24,GN) for s_ in(-1,1)]
    Q=C_@Matrix.Rotation(math.pi/2,4,'Y')
    for j in range(9):
        P_=[]
        for t in np.linspace(-.34,.34,9):a=j*.698+t*2.2;P_.append(tuple(Q@Vector((.105*math.cos(a),.105*math.sin(a),t))))
        path(mw,P_,.008,(.45,.46,.48),4)
    mw.lathe(Q@Matrix.Translation((0,-.17,0))@Matrix.Translation((.05,0,0)),[(.001,-.34),(.05,-.34),(.05,.34),(.001,.34)],14,(.3,.3,.32))
    if y<-.5:mw.box(C_@Matrix.Translation((0,-.42,-.02))@Matrix.Rotation(.12,4,'X'),.66,.46,.24,(.60,.40,.03))
smooth(mw.obj('mower',vcmat('paint',.28,0,.25)),35)
# hay, flag rack, buckets, a coil of hose, bags of seed
hy=N('hay');pp=hy.pos();HY=hy.bsdf(hy.mix(hy.noise(26,3,hy.scale(pp,(.35,1,3))),(.26,.17,.055),(.62,.47,.19)),.95,bump=hy.noise(30,3,hy.scale(pp,(.3,1,3))),bs=.9,bd=.05)
hb=B();hb.box(T(6.6,-.5,0,.2),1.15,.55,.45);hb.box(T(6.8,-1.15,0,.1),1.15,.55,.45);hb.box(T(6.65,-.75,.45,-.1),1.15,.55,.45);hb.obj('bales',HY)
bm.box(T(-3.55,-.35,.28,-.15),.09,1.75,.07,(1.3,1.3,1.3));bm.box(T(-3.35,-.35,1.0,-.15),.09,1.75,.07,(1.3,1.3,1.3));[bm.box(T(-3.45+(.12 if y<0 else -.12),-.35+y,0,-.15),.08,.08,1.1,(1.3,1.3,1.3)) for y in(-.8,.8)]
fl2=B()
for i in range(6):y=-1.25+i*.28;y+=.2;b0=(-3.62,y,.03);t1=(-3.12,y+.05,2.0);rod(ir,b0,t1,.013,(.85,.85,.8));c_=[(.55,.02,.015),(.80,.52,.02),(.85,.85,.82),(.02,.12,.45)][i%4];k=len(fl2.v);[fl2.v.extend([(t1[0]+u*.42,t1[1]+.05*math.sin(u*6+i),t1[2]-.02-u*u*.10),(t1[0]-.075+u*.42,t1[1]+.05*math.sin(u*6+i),t1[2]-.30-u*u*.10)]) for u in np.linspace(0,1,7)];fl2.f+=[(k+2*j,k+2*j+1,k+2*j+3,k+2*j+2) for j in range(6)];fl2.c+=[c_]*6
fl2.obj('rackflags',n.m)
for x,y,c_ in((-2.72,.30,(.03,.09,.25)),(3.0,.62,(.35,.36,.37))):ir.lathe(T(x,y,0),[(.001,.01),(.12,.01),(.165,.30),(.175,.31),(.16,.30),(.115,.03)],24,c_);path(ir,[(x-.165*math.cos(a),y,.30+.16*math.sin(a)) for a in np.linspace(0,math.pi,12)],.005,(.4,.4,.4),5)
bevel(bm.obj('beams',wd),.012);RB_.obj('boards',rd);smooth(ir.obj('iron',vcmat('ironm',.4,.3,.3)))
