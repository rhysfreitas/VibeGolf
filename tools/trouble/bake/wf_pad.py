# ---- the helipad you hit from
con=texmat('conc','concrete_floor_worn_001',1/2.6,.3,2.3,(.27,.25,.225),.5,.75,.3,.02);q=B();q.box(T(0,-5.3,-.5),26,13,.5);q.box(T(0,1.0,-2.6),26,.5,2.55);q.obj('pad',con)
mk=B();n=N('mark');at=n.n('Attribute');at.attribute_name='col';p=n.pos();n.bsdf(n.mix(n.ramp(n.noise(3,6,p,.7),.60,.72),at.outputs[0],(.20,.18,.16)),.7);MK=n.m
for r0,r1,c_ in((4.25,4.62,(.80,.50,.03)),):
    for i in range(120):a,b2=i*math.pi/60,(i+1)*math.pi/60;mk.quad(*[(r_*math.sin(t_),-3.6+r_*math.cos(t_),.006) for r_,t_ in((r1,a),(r0,a),(r0,b2),(r1,b2))],c_)
for x,w_,l_ in((-1.5,.5,3.6),(1.5,.5,3.6),(0,3,.5)):mk.quad((x-w_/2,-3.6-l_/2,.005),(x+w_/2,-3.6-l_/2,.005),(x+w_/2,-3.6+l_/2,.005),(x-w_/2,-3.6+l_/2,.005),(.85,.84,.80))
mk.obj('marks',MK);ir=B();EM=B()
for i in range(13):
    x=-12+i*2;EM.lathe(T(x,1.02,.02),[(.07,0),(.07,.05),(.045,.10),(.001,.12)],12,(.9,.65,.12));ir.lathe(T(x,1.02,0),[(.10,0),(.10,.03),(.001,.03)],12,(.3,.3,.3))
# the helicopter, nose just into the view on the left, a blade across the top
RD2,WHT,DK=(.60,.025,.012),(.86,.85,.82),(.018,.02,.024);hc_=B();HM=T(-4.75,-.55,0,-.42)
def hcol(j,i):
    a=i/36*360
    if j<=3 and 18<a<162:return(.012,.018,.024)
    if j in(4,5) and (22<a<62 or 118<a<158):return(.012,.018,.024)
    if j<=1:return RD2
    return WHT if (165<a<200 or a>340 or a<14) else RD2
loft(hc_,HM,[(2.55,1.0,.04,.04),(2.42,1.02,.34,.32),(2.05,1.10,.62,.58),(1.5,1.24,.80,.80),(.8,1.38,.90,.95),(.1,1.42,.92,.98),(-.9,1.44,.90,.96),(-1.7,1.60,.66,.72),(-2.5,1.82,.34,.38),(-6.4,2.06,.13,.15)],36,RD2,2.5,hcol)
loft(hc_,HM,[(.9,2.38,.1,.05),(.6,2.44,.34,.22),(-.3,2.48,.38,.28),(-1.5,2.42,.30,.22),(-2.0,2.3,.1,.08)],20,WHT,2.4)
for s_ in(-1,1):
    path(hc_,[tuple(HM@Vector((s_*1.05,y,z))) for y,z in((2.1,.38),(1.95,.16),(1.7,.07),(-1.6,.07))],.045,DK);[path(hc_,[tuple(HM@Vector((s_*u,y,z))) for u,z in((1.05,.08),(.98,.4),(.6,.62))],.04,DK) for y in(1.05,-.9)]
    [rod(hc_,tuple(HM@Vector((s_*.905,y,.75))),tuple(HM@Vector((s_*.86,y,2.05))),.014,DK) for y in(1.05,.0,-.8)];hc_.box(HM@Matrix.Translation((s_*.93,.12,1.25)),.03,.16,.035,(.5,.5,.5))
rod(hc_,tuple(HM@Vector((0,-.2,2.6))),tuple(HM@Vector((0,-.2,3.12))),.075,(.35,.35,.36));hc_.lathe(HM@Matrix.Translation((0,-.2,3.05)),[(.001,-.06),(.22,-.05),(.24,.05),(.001,.10)],16,(.3,.3,.32))
for a in(.02,.02+math.pi/2,.02+math.pi,.02-math.pi/2):foil(hc_,HM@Matrix.Translation((0,-.2,3.10))@Matrix.Rotation(a,4,'Z'),(.25,.13,0),(6.6,.13,-.10),.30,.28,.10,DK);foil(hc_,HM@Matrix.Translation((0,-.2,3.10))@Matrix.Rotation(a,4,'Z'),(6.1,.13,-.094),(6.62,.13,-.10),.30,.28,.12,(.80,.52,.03))
foil(hc_,HM@Matrix.Rotation(-math.pi/2,4,'Y'),(2.0,-5.9,0),(3.3,-6.6,0),.8,.5,.1,RD2);smooth(hc_.obj('heli',PNT),32)
# the bucket: orange fabric on a ring, its lines and hook
bk=B();BX,BY=-2.62,.42
k=len(bk.v)
for j,(z,r_) in enumerate(((0,.24),(.03,.32),(.18,.385),(.36,.42),(.55,.44),(.66,.43))):
    for i in range(40):a=i*math.pi/20;rr=r_*(1+.022*math.sin(a*10)*(j>0)*(j<5));bk.v.append((BX+rr*math.cos(a),BY+rr*math.sin(a),z))
for j in range(5):[(bk.f.append((k+j*40+i,k+j*40+(i+1)%40,k+(j+1)*40+(i+1)%40,k+(j+1)*40+i)),bk.c.append((.85,.20,.02))) for i in range(40)]
bk.obj('bucket',PNT,True);path(ir,[(BX+.435*math.cos(a),BY+.435*math.sin(a),.67) for a in np.linspace(0,6.283,30)],.02,(.03,.03,.03))
for i in range(8):a=i*.785;path(ir,[(BX+.43*math.cos(a),BY+.43*math.sin(a),.67),(BX+.50*math.cos(a)-.05,BY+.5*math.sin(a),.35),(BX-.62+.03*i,BY-.30+.04*math.sin(i),.03)],.006,(.75,.73,.65),4)
ir.lathe(T(BX-.62,BY-.3,.02),[(.001,0),(.07,0),(.07,.05),(.001,.07)],12,(.4,.4,.4));bk2=B();bk2.lathe(T(BX,BY,.52),[(.001,0),(.42,0)],30);bk2.obj('bw',WM)
# the windsock, drums, hoses, a tank trailer on the right
sx,sy=3.02,.52;rod(ir,(sx,sy,0),(sx,sy,3.05),.032,(.88,.87,.84),12);ir.lathe(T(sx,sy,0),[(.16,0),(.16,.04),(.05,.08),(.001,.08)],16,(.3,.3,.3))
dr_=[(.0,0),(.285,0),(.295,.02),(.285,.04),(.285,.29),(.298,.305),(.285,.32),(.285,.57),(.298,.585),(.285,.60),(.285,.85),(.295,.88),(.27,.88),(.265,.86),(.001,.86)]
for x,y,c_ in((3.62,.35,(.03,.13,.30)),(4.22,.52,(.60,.03,.015)),(3.95,-.20,(.03,.13,.30))):ir.lathe(T(x,y,0),dr_,28,c_)
for k in range(5):path(ir,[(3.02+(.17+.045*(k%2)+.04*(k%3))*math.cos(a),-.35+(.17+.045*(k%2)+.04*(k%3))*math.sin(a),.03+.045*k) for a in np.linspace(0,6.283,26)],.024,(.72,.55,.20))
TM=T(5.0,-1.4,0,.35);loft(ir,TM@Matrix.Translation((0,0,1.02)),[(1.55,0,.05,.05),(1.5,0,.45,.42),(1.35,0,.62,.55),(-1.35,0,.62,.55),(-1.5,0,.45,.42),(-1.55,0,.05,.05)],28,(.70,.71,.70),2);[wheel(ir,TM@Matrix.Translation((s_*.72,0,.34))@Matrix.Rotation(math.pi/2,4,'Z'),.34,.2,(.5,.5,.5)) for s_ in(-1,1)]
smooth(ir.obj('gear',vcmat('gearm',.42,0,.3)),35);EM.obj('padlights',vcmat('lens',.2))
