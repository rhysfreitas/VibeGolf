# ---- the survey ledge you hit from: planed granite, a levelled pad, the surveyors' kit
n=N('slab');p=n.pos();ta=n.img(TEX+'rock_boulder_dry_d.jpg',p,1/3.4);tb=n.img(TEX+'rock_face_03_d.jpg',p,1/5);c=hsv(n,n.mix(.35,ta,tb),.5,.25,.66);c=n.mix(.35,c,(.26,.255,.25));ck=n.n('TexVoronoi',feature='DISTANCE_TO_EDGE');n.l(n.scale(p,(.17,.12,.2)),ck.inputs['Vector']);cr=n.ramp(n.math('ADD',ck.outputs[0],n.math('MULTIPLY',n.noise(3,4,p),.03)),.006,.022);c=n.mix(cr,n.mix(1,c,(.38,.38,.34),'MULTIPLY'),c);SLM=n.bsdf(c,.8,bump=n.math('ADD',bw(n,ta),n.math('MULTIPLY',cr,.5)),bs=.6,bd=.05)
X,Y=np.meshgrid(np.linspace(-13,13,320),np.linspace(-12,1.9,190),indexing='ij');flat_=ss(1.1,2.6,np.hypot(np.maximum(0,np.abs(X)-.2),np.maximum(0,np.abs(Y+.1)-.2)));ed=1.35+.45*vnoise(X,X*0,3.5,90,3);Z=.012+flat_*(.055*vnoise(X,Y,2.4,91,4)+.02*vnoise(X,Y,.6,92,3))-2.4*ss(0,1,np.maximum(0,Y-ed)/.9)-.004;Z=np.where(flat_<.02,-.002,Z);i=np.arange(X.size).reshape(X.shape);mesh('ledge',np.stack([X,Y,Z],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4),SLM,True)
kt=B()
def cone(x,y,k=1.,r=0):
    M=T(x,y,.05,r)@Matrix.Scale(k,4);kt.box(M,.40,.40,.035,(.03,.03,.032));kt.lathe(M@Matrix.Translation((0,0,.035)),[(.155,0),(.118,.20)],28,(.85,.13,.015));kt.lathe(M@Matrix.Translation((0,0,.035)),[(.118,.20),(.088,.36)],28,(.88,.87,.84));kt.lathe(M@Matrix.Translation((0,0,.035)),[(.088,.36),(.030,.68),(.018,.70),(.001,.70)],28,(.85,.13,.015))
cone(-2.45,.55);cone(3.35,.75);cone(-3.4,.95)
def tripod(x,y,h,rot):
    top=Vector((x,y,h));WD=(.72,.42,.05)
    for a in range(3):
        q=rot+a*2.094;f_=Vector((x+.52*math.cos(q),y+.52*math.sin(q),.03));sd=Vector((-math.sin(q),math.cos(q),0))
        for s_ in(-1,1):rod(kt,tuple(top+sd*.055*s_+Vector((math.cos(q),math.sin(q),0))*.09),tuple(top.lerp(f_,.58)+sd*.03*s_),.017,WD,8)
        kt.box(Matrix.Translation(top.lerp(f_,.56))@(f_-top).to_track_quat('Z','Y').to_matrix().to_4x4(),.10,.05,.07,DK);rod(kt,tuple(top.lerp(f_,.45)),tuple(f_),.018,WD,8,.010)
    kt.lathe(T(x,y,h-.03),[(.10,0),(.10,.04),(.001,.04)],24,DK);M=T(x,y,h+.01,-.55);kt.lathe(M,[(.085,0),(.085,.05),(.001,.05)],24,DK);kt.box(M@Matrix.Translation((0,0,.05)),.19,.15,.07,YL);[kt.box(M@Matrix.Translation((s_*.095,0,.10)),.045,.12,.24,YL) for s_ in(-1,1)];kt.box(M@Matrix.Translation((0,0,.31)),.23,.04,.035,DK)
    R9=M@Matrix.Translation((0,0,.22))@Matrix.Rotation(-math.pi/2,4,'X');kt.lathe(R9,[(.001,-.12),(.030,-.12),(.034,-.04),(.055,-.02),(.058,.10),(.050,.115),(.048,.10),(.001,.09)],24,(.80,.80,.78));kt.lathe(R9,[(.001,.102),(.046,.102)],24,(.03,.05,.09));kt.box(M@Matrix.Translation((0,-.08,.065)),.12,.012,.045,(.10,.22,.16))
tripod(-3.05,-.15,1.32,.5)
# core boxes, a crate, hard hats, rolled drawings, a rope coil, a generator
for k,(x,y,z,r) in enumerate(((3.0,-.55,.03,.25),(3.06,-.5,.17,.12))):
    M=T(x,y,z,r);kt.box(M,1.05,.42,.02,(.42,.27,.13));[kt.box(M@Matrix.Translation((0,q,0)),1.05,.018,.13,(.50,.33,.17)) for q in(-.21,-.105,0,.105,.21)];[kt.box(M@Matrix.Translation((q,0,0)),.018,.42,.13,(.50,.33,.17)) for q in(-.52,.52)]
    for q in(-.157,-.052,.053,.158):
        a=-.5
        while a<.42:l_=random.uniform(.08,.26);g_=random.uniform(.32,.62);rod(kt,tuple(M@Vector((a,q,.075))),tuple(M@Vector((min(a+l_,.5),q,.075))),.043,(g_,g_*.98,g_*.95),14);a+=l_+.012
def hat(x,y,z,c_,r=0):M=T(x,y,z,r);kt.lathe(M,[(.165,0),(.168,.012),(.132,.018),(.130,.06),(.112,.105),(.07,.135),(.001,.145)],30,c_);kt.box(M@Matrix.Translation((0,-.15,.002)),.17,.10,.012,c_);kt.box(M@Matrix.Translation((0,0,.10)),.028,.20,.048,c_)
hat(3.35,-.95,.31,(.82,.80,.76),.4);kt.box(T(3.75,-1.0,.0,.3),.9,.6,.32,(.34,.22,.11));kt.box(T(3.75,-1.0,.32,.3),.94,.64,.03,(.46,.30,.15));hat(-2.60,-.35,.05,(.80,.48,.02),1.2)
for q in range(3):rod(kt,(-3.75+.08*q,-1.0,.10+.0*q),(-3.35+.08*q,-.35,.10),.032,(.80,.82,.80),14)
GE=T(4.35,.0,.03,-.35);kt.box(GE@Matrix.Translation((0,0,.08)),.72,.44,.30,DK);kt.box(GE@Matrix.Translation((0,0,.38)),.66,.42,.20,RD);[path(kt,[tuple(GE@Vector((a*.40,b*.26,z))) for a,b,z in((-1,s_,0),(-1,s_,.62),(1,s_,.62),(1,s_,0))],.017,(.75,.75,.72),8) for s_ in(-1,1)];kt.lathe(GE@Matrix.Translation((.1,0,.58)),[(.05,0),(.05,.03),(.001,.035)],16,DK)
for k in range(6):path(kt,[(-1.85+(.15+.03*(k%3))*math.cos(a),.72+(.15+.03*(k%3))*.9*math.sin(a),.06+.022*k) for a in np.linspace(0,6.283,24)],.013,(.75,.30,.04),6)
for x in(-6.6,-5.3,-4.1,4.1,5.3,6.6): # stanchions and wire at the lip, clear of the shot
    rod(kt,(x,1.0,-.05),(x,1.0,1.08),.024,YL,10);kt.lathe(T(x,1.0,1.08),[(.036,0),(.036,.03),(.001,.045)],12,YL)
for s_ in(-1,1):[path(kt,[(s_*(4.1+2.5*t),1.0,z-.05*math.sin(t*2*3.14)**2) for t in np.linspace(0,1,15)],.008,(.55,.56,.57),5) for z in(.55,1.02)]
smooth(kt.obj('kit',vcmat('kitm',.45,0,.3)),35)
