# ---------- behind the pins: a wall of old tyres, guardrails for kickbacks, the big sign
ty=parts('old_tyre')[0];ts=max(ty['s']);rr=random.Random(4)
def tyre(x,d,z,k,flat_):
    n=ty.copy();n.hide_render=False;link(n);n.rotation_mode='QUATERNION';M=TR(x,d,z)
    n.matrix_world=M@(Matrix.Identity(4) if flat_ else RX(90))@RZ(rr.uniform(0,360))@Matrix.Scale(k/ts,4)
print('tyre',list(ty['s']))
TK=1.72;hz=min(ty['s'])/ts*TK
flatz=ty['s'][2]==min(ty['s'])
rows=int(8.8/hz)
for c in range(19):
    x=(c-9)*TK*1.005
    for r_ in range(rows):
        if rr.random()<.97 or r_<rows-2:
            n=ty.copy();n.hide_render=False;link(n);n.rotation_mode='QUATERNION';base=Matrix.Identity(4) if flatz else (RX(90) if ty['s'][1]==min(ty['s']) else RY(90));M=TR(x+rr.uniform(-.06,.06),DE+2.1+rr.uniform(-.1,.1),GL+r_*hz)@RZ(rr.uniform(0,360));n.matrix_world=M@(base if flatz else TR(0,0,hz/2)@base@TR(0,0,-ty['s'][2]/2*TK/ts))@Matrix.Scale(TK/ts,4)
def wbeam(M,ln,mat): # highway guardrail, local x along
    pr=[(0,0),(.05,.06),(.14,.10),(.14,.20),(.03,.30),(.03,.38),(.14,.48),(.14,.58),(.05,.62),(0,.68)];k=len(pr);n_=int(ln/2)+1;v=[tuple(M@Vector((-ln/2+ln*i/(n_-1),-a*2.0,b*1.75))) for i in range(n_) for a,b in pr];i=np.arange(len(v)).reshape(n_,k);f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);o=mesh('wb',v,f,mat,True);s=o.modifiers.new('s','SOLIDIFY');s.thickness=.03
galv=paintm('galv',(.50,.50,.50),.30,.35,.85)
for s in(-1,1):
    for z in(.10,1.38):wbeam(TR(s*(KX+.32),L-3+dl/2,z)@RZ(90*s if s>0 else -90),dl,galv)
    q=W(dark);[q.box(s*(KX+.72),L-3+.6+i*(dl-1.2)/6,GL,.35,.35,3.0) for i in range(7)];q.done(.03)
    for i in range(0,7,2):lathe((s*(KX+.02),L-3+.6+i*(dl-1.2)/6,1.28),[(0,.05),(.13,.03),(.15,0)],tubeglow(AMB,7.),14,RY(-90*s))
SD=DE+7.5
q=W(dark);[q.box(s*13,SD+1.2,GL,1.1,1.1,26) for s in(-1,1)];[q.beam((-13,SD+1.2,a),(13,SD+1.2,b),.30) for a,b in((2,10),(10,2))];q.box(0,SD+1.2,16.2,27,.8,.8);q.box(0,SD+1.2,9.4,27,.7,.7);q.done(.05)
def panel(M,out,th,mat,edge): # a cut-out sign box from an outline in x,z, front at y=0
    k=len(out);o=mesh('pan',[tuple(M@Vector((x,0,z))) for x,z in out]+[tuple(M@Vector((x,th,z))) for x,z in out],[tuple(range(k)),tuple(range(k,2*k))[::-1]],mat);b=B();b.v=[tuple(v.co) for v in o.data.vertices];b.f=[(i,i+k,(i+1)%k+k,(i+1)%k) for i in range(k)];b.c=[(1,1,1)]*k;b.obj('pe',edge)
MS=TR(0,SD,0)
blade=[(-19.5,17.6),(-17.0,24.6)]+[(-17+ (32.5)*t,24.6+1.5*math.sin(t*3.1416)) for t in np.linspace(.05,.95,14)]+[(16.0,24.6),(20.5,22.2),(17.6,20.4),(18.6,16.8)]+[(18.6-38.1*t,16.8+.8*t-.9*math.sin(t*3.1416)) for t in np.linspace(.08,.92,10)]
panel(MS,blade,1.0,navyp,chrome);neon(MS,[(x*.985,20.8+(z-20.8)*.955,-.16) for x,z in blade],.085,CYAN,9.,True)
word(MS@TR(-.6,0,17.9),'STARLITE',5.2,.17,PINK,11.,.20,-.30,0);q=W(dark);q.box(0,DE+3.3,GL,34,.2,9.0);q.done(0)
for i,ch in enumerate('LANES'):
    x=(i-2)*5.3;M=MS@TR(x,-.2,10.2)@RY((-3,2,-1.5,3,-2)[i]);q=W(maroon if i%2==0 else teal);q.mbox(M@TR(0,.5,0),4.5,1.0,5.0);q.done(.18,3);neon(M,[(a,b,-.12) for a,b in((-2.0,.25),(2.0,.25),(2.0,4.75),(-2.0,4.75))],.055,AMB,8.,True);word(M@TR(0,0,1.0),ch,3.0,.15,AMB,12.,.2,-.22)
def star(M,R_,r,col,n_=8,e=10.):
    for k in range(n_):a=k*math.pi*2/n_;l=R_*(1 if k%2==0 else .6);neon(M,[(.22*R_*math.cos(a),.22*R_*math.sin(a),-.1),(l*math.cos(a),l*math.sin(a),-.1)],r,col,e)
star(MS@TR(-17.2,-.4,22.9),3.2,.09,AMB,12,12.);star(MS@TR(-17.2,-.5,22.9),1.7,.07,WHT,8,14.)
# a neon ball coming down on a neon pin, at the blade's right end
MB=MS@TR(20.6,-.4,18.2);[neon(MB,arc(0,0,q_,q_,0,360,30),.09,RED if i==0 else VIO,10.,True) for i,q_ in enumerate((1.9,1.5))];[neon(MB,[(.25+.5*k,.7-.35*(k%2),-.1),(.26+.5*k,.72-.35*(k%2),-.1),(.27+.5*k,.7-.35*(k%2),-.1)],.17,WHT,12.) for k in range(3)];[neon(MB,[(2.0+t*.5+k*.9,2.0+k*1.25-t*.6,-.1) for t in np.linspace(0,2.2,6)],.06,CYAN,8.) for k in range(2)]
bulbs([tuple(MS@Vector((x,-.35,z))) for x,_,z in along([(-18.6,0,17.2),(0,0,16.0),(17.8,0,16.4)],.75)],.13,WHT,18.)
for x,c_,e in((-9,PINK,2600),(9,PINK,2600),(0,AMB,2200)):l=area((x,SD-3,20 if c_==PINK else 13),(x*.6,L-10,0),c_,e,12,4);l.visible_camera=False;l.visible_glossy=False
# ---------- helpers for buildings; every front faces the lane: local x along the street, -y the front
def front(s,d):return T(s*23.2,d,GL+.24,math.radians(90 if s<0 else -90)) # -y looks at the lane
winm=lambda nm,c,e:_m.get('w'+nm) or _m.setdefault('w'+nm,(lambda n:(n.l((lambda o:(n.l(n.mix(n.ramp(n.noise(.55,3,n.scale(n.pos(),(1,1,.6))),.35,.65),tuple(v*.35 for v in c),c),o.inputs[0]),setattr(o.inputs[1],'default_value',e),o)[2])(n.n('Emission')).outputs[0],n.out.inputs[0]),setattr(n.m.cycles,'emission_sampling','NONE'),n.m)[2])(N('w'+nm)))
warmw=winm('warm',(1,.50,.16),1.25);coolw=winm('cool',(.40,.75,1),.8);redw=winm('red',(1,.18,.08),1.2);stuc=paintm('stuc',(.50,.30,.22),.7,.15);stuc2=paintm('stuc2',(.16,.30,.30),.65,.2)
glassy=pm('gls',(.02,.025,.03),.05,coat=1)
# LEFT, near: the diner, a chrome streamliner
def diner(M,ln=30,dp=9,h=5.2):
    pr=[(0,0),(0,h-1.0)]+[( .0+1.2*(1-math.cos(t)),h-1.0+1.2*math.sin(t)) for t in np.linspace(.2,1.57,6)]+[(dp,h+.25),(dp,0)];k=len(pr);o=mesh('dn',[tuple(M@Vector((x,y,z))) for x in(-ln/2,ln/2) for y,z in pr],[tuple(range(k))[::-1],tuple(range(k,2*k))]+[(i,i+1,i+k+1,i+k) for i in range(k-1)],chrome)
    q=W(steel);[q.mbox(M@TR(0,-.05,.12+i*.16),ln+.1,.10,.07) for i in range(9)];[q.mbox(M@TR(0,-.05,3.6+i*.14),ln+.1,.10,.06) for i in range(4)];q.done(.02);q=W(maroon);q.mbox(M@TR(0,-.03,1.62),ln+.12,.12,.28);q.done(.03)
    n_=9
    for i in range(n_):
        x=(i-(n_-1)/2)*ln/n_
        if i==4:q=W(chrome);q.mbox(M@TR(x,-.10,.05),1.8,.2,3.4);q.done(.06);quad(M@TR(x,-.22,1.95)@RX(90),1.2,2.0,warmw);continue
        q=W(chrome);q.mbox(M@TR(x,-.06,1.95),ln/n_-.35,.16,1.62);q.done(.10,3);quad(M@TR(x,-.155,2.76)@RX(90),ln/n_-.72,1.30,warmw)
        q=W(pm('sil',(.02,.012,.01),.7));q.mbox(M@TR(x-.3,-.17,2.12),.28,.03,.42);q.mbox(M@TR(x-.3,-.17,2.52),.20,.03,.24);(i%3!=1) and (q.mbox(M@TR(x+.7,-.17,2.12),.30,.03,.36),q.mbox(M@TR(x+.7,-.17,2.46),.20,.03,.22));q.done(.03)
        bpy.context.view_layer.update()
    for z,c_ in((h-1.15,PINK),(h-.85,CYAN),(1.45,PINK)):neon(M,[(-ln/2,z,-.16),(ln/2,z,-.16)],.06,c_,9.)
    for s in(-1,1): # the round of the counter shows at each end: ribs, a porthole, the neon carried round
        E_=M@TR(s*(ln/2+.02),0,0)@RZ(90*s);y0=dp/2*(1 if s>0 else -1);F_=E_@TR(y0,0,0)
        q=W(steel);[q.mbox(F_@TR(0,-.05,.12+i*.16),dp,.10,.07) for i in range(9)];[q.mbox(F_@TR(0,-.05,3.6+i*.14),dp-1.6,.10,.06) for i in range(4)];q.done(.02);q=W(maroon);q.mbox(F_@TR(0,-.03,1.62),dp,.12,.28);q.done(.03)
        for x in(-2.4,.2,2.8):q=W(chrome);q.mbox(F_@TR(x,-.06,1.95),2.1,.16,1.55);q.done(.10,3);quad(F_@TR(x,-.155,2.72)@RX(90),1.75,1.25,warmw)
        for z,c_ in((h-1.15,PINK),(1.45,PINK)):neon(F_,[(-dp/2,z,-.16),(dp/2,z,-.16)],.06,c_,9.)
    q=W(dark);q.mbox(M@TR(0,1.4,h),9.6,.5,3.8);[q.mbox(M@TR(s*5,2.2,h),.2,.2,3) for s in(-1,1)];q.done(.05);word(M@TR(0,1.1,h+.55),'DINER',2.6,.11,RED,12.,.26,-.05);neon(M,[(a,b,1.05) for a,b in((-4.6,h+.2),(4.6,h+.2),(4.6,h+3.6),(-4.6,h+3.6))],.05,WHT,7.,True)
    l=area(tuple(M@Vector((0,-1.2,2.8))),tuple(M@Vector((0,-9,-.5))),(1,.55,.25),650,ln*.9,1.4);l.visible_camera=False;l.visible_glossy=False
diner(front(-1,50))
# LEFT, further: the motel and its pylon
def pylon(M): # a tall blade with an arrow swinging down to the drive
    q=W(cream);q.mbox(M@TR(0,.5,0),1.0,.9,18.5);q.done(.08);q=W(teal);q.mbox(M@TR(-.2,0,7.2),3.0,.9,10.6);q.done(.15,3)
    for i,ch in enumerate('MOTEL'):word(M@TR(-.2,0,15.5-i*2.05),ch,1.55,.10,PINK,12.,.2,-.62)
    neon(M,[(a,b,-.55) for a,b in((-1.55,7.35),(1.15,7.35),(1.15,17.65),(-1.55,17.65))],.05,CYAN,8.,True)
    A=[(-3.6,18.2)]+arc(1.0,17.0,3.4,2.4,110,-60,16)+[(2.0,13.2)];A2=arc(1.2,16.4,3.6,3.0,120,-75,20);neon(M,[(a,b,-.5) for a,b in A2],.10,AMB,12.);x,z=A2[-1];neon(M,[(x+1.5,z+.5,-.5),(x-.6,z-1.3,-.5),(x-.1,z+1.5,-.5)],.10,AMB,12.);star(M@TR(1.1,-.3,19.6),1.6,.07,WHT,12,13.)
    q=W(maroon);q.mbox(M@TR(-.2,.1,4.9),3.8,.6,1.5);q.done(.1);word(M@TR(-.2,0,5.25),'VACANCY',.62,.045,GRN,10.,.22,-.25);l=point(tuple(M@Vector((-.2,-2,12))),PINK,700,1.)
pylon(T(-19.6,71,GL+.24,math.radians(-14)))
def motel(M,ln=34):
    q=W(stuc);q.mbox(M@TR(0,4.5,0),ln,8,7.0);q.done(.05);q=W(cream);q.mbox(M@TR(0,.2,3.3),ln+.4,2.0,.28);q.mbox(M@TR(0,.6,6.9),ln+1,3.2,.35);[q.mbox(M@TR(-ln/2+i*ln/8,-.65,0),.18,.18,7) for i in range(9)];q.done(.03);q=W(teal);[q.mbox(M@TR(-ln/2+(i+.5)*ln/8-1.1,.46,z),1.1,.1,2.3) for i in range(8) for z in(0,3.6)];q.done(.03);q=W(steel);[q.mbox(M@TR(0,-.7,3.58+z),ln,.05,.05) for z in(.35,.7,1.0)];q.done(0)
    for i in range(8):
        for z in(0,3.6):
            m=(warmw,glassy,coolw,redw,warmw,glassy,warmw,glassy)[(i*3+int(z))%8];quad(M@TR(-ln/2+(i+.5)*ln/8+.65,.44,z+1.5)@RX(90),1.7,1.25,m)
    bulbs([tuple(M@Vector((-ln/2+(i+.5)*ln/8-.35,.2,z+2.6))) for i in range(8) for z in(0,3.6)],.10,WHT,22.);neon(M,[(-ln/2,7.15,-1.05),(ln/2,7.15,-1.05)],.05,VIO,9.);l=area(tuple(M@Vector((0,-1.4,5))),tuple(M@Vector((0,-7,0))),(1,.6,.32),260,ln*.9,2);l.visible_camera=False;l.visible_glossy=False
motel(front(-1,96)@TR(0,3.5,0))
# RIGHT, near: the filling station
def gas(M):
    q=W(cream);q.mbox(M@TR(2,10,0),18,7,4.4);q.done(.1);[quad(M@TR(x,6.42,1.9)@RX(90),3.6,2.2,warmw) for x in(-3.4,.6)];q=W(teal);q.mbox(M@TR(6.8,6.45,0),4.6,.1,3.5);q.done(.04)
    q=W(cream);q.mbox(M@TR(0,2.4,4.6),19,8.6,.75);q.done(.25,3);q=W(maroon);q.mbox(M@TR(0,2.4,4.75),19.15,8.75,.28);q.done(.05);q=W(steel);[q.mbox(M@TR(x,3,0),.3,.3,4.7) for x in(-6.4,6.4)];q.done(.05)
    for z,c_ in((4.62,RED),(5.38,WHT)):neon(M,[(-9.55,z,6.6),(-9.55,z,-1.98),(9.55,z,-1.98),(9.55,z,6.6)],.055,c_,9.)
    [quad(M@TR(x,2.4,4.58)@RX(180),2.6,.8,tubeglow((1,.86,.66),9.)) for x in(-5.6,0,5.6)];l=area(tuple(M@Vector((0,2,4.4))),tuple(M@Vector((0,2,0))),(1,.82,.60),1500,17,7);l.visible_camera=False;l.visible_glossy=False
    for x in(-3.2,-1.2):
        q=W(maroon);q.mbox(M@TR(x,1.6,.15),.75,.55,1.55);q.done(.12,3);q=W(chrome);q.mbox(M@TR(x,1.6,1.7),.62,.45,.12);q.mbox(M@TR(x,1.6,.0),1.0,.8,.18);q.done(.03);lathe((0,0,0),[(0,-.18),(.42,-.15),(.46,0),(.42,.15),(0,.18)],tubeglow((1,.80,.55),4.),28,M@TR(x,1.6,2.28)@RX(90));quad(M@TR(x,1.31,1.25)@RX(90),.5,.4,tubeglow((1,.9,.7),2.5))
    q=W(dark);q.mbox(M@TR(-1,3.6,5.35),6.6,.35,3.2);q.done(.05);word(M@TR(-1,3.35,5.8),'GAS',2.3,.11,AMB,12.,.26,-.05)
gas(front(1,46))
# RIGHT, further: the picture house
def roxy(M):
    q=W(stuc2);q.mbox(M@TR(0,5,0),22,10,9.2);q.mbox(M@TR(0,4.6,9.2),9,9,2.2);q.done(.12,3);q=W(cream);[q.mbox(M@TR(x,-.12,5.6),.7,.4,5.6-abs(x)*.12) for x in(-3.6,-2.4,2.4,3.6)];q.done(.08)
    q=W(maroon);q.mbox(M@TR(0,-1.7,4.0),12.6,3.6,1.9);q.done(.15,3)
    def mq(c,w,h):
        c.set_source_rgb(1,.93,.78);c.paint();[(c.set_source_rgb(.75,.66,.5),c.rectangle(0,h*y,w,h*.012),c.fill()) for y in(.06,.5,.94)];txt(c,'TONIGHT ON MAIN ST',w/2,h*.40,h*.30,(.08,.05,.05),'DejaVu Sans');txt(c,'THE TEN GIANTS',w/2,h*.86,h*.34,(.62,.04,.05),'DejaVu Sans')
    im=paint(1200,170,mq);cv2.imwrite(OUT+'mq.png',im[:,:,::-1]);n=N('mqm');t=n.n('TexImage');t.image=bpy.data.images.load(OUT+'mq.png');u=n.n('UVMap');n.l(u.outputs[0],t.inputs[0]);e=n.n('Emission');n.l(t.outputs[0],e.inputs[0]);e.inputs[1].default_value=2.4;n.l(e.outputs[0],n.out.inputs[0]);quad(M@TR(0,-3.53,4.95)@RX(90),11.6,1.5,n.m);[quad(M@TR(s*6.33,-1.7,4.95)@RZ(90*s)@RX(90),3.2,1.5,n.m) for s in(-1,1)]
    P=along([(-6.4,1.9*0-3.6,4.08),(6.4,-3.6,4.08),(6.4,0,4.08)],.42)+along([(-6.4,0,4.08),(-6.4,-3.6,4.08)],.42)+along([(-6.4,-3.6,5.85),(6.4,-3.6,5.85),(6.4,0,5.85)],.42)+along([(-6.4,0,5.85),(-6.4,-3.6,5.85)],.42);bulbs([tuple(M@Vector(p)) for p in P],.085,WHT,18.);bulbs([tuple(M@Vector((x,y,3.96))) for x in np.arange(-5.6,5.7,.9) for y in(-3,-2,-1)],.09,WHT,16.)
    [quad(M@TR(x,-.03,1.55)@RX(90),2.0,2.9,warmw) for x in(-3.4,-1.1,1.1,3.4)];[quad(M@TR(x,-.03,1.9)@RX(90),1.5,2.1,redw) for x in(-8,8)]
    MV=M@TR(0,-1.4,6.4)@RZ(90 if False else 0);q=W(navyp)
    for s in(1,):q.mbox(M@TR(0,-1.5,6.0),.8,2.6,9.4)
    q.done(.12,3)
    for s in(-1,1):
        F=M@TR(s*.42,-1.5,0)@RZ(90*s)
        for i,ch in enumerate('ROXY'):word(F@TR(0,0,13.0-i*2.1),ch,1.55,.10,CYAN if i%2 else RED,12.,.2,-.08)
        neon(F,[(a,b,-.05) for a,b in((-1.2,6.15),(1.2,6.15),(1.2,15.2),(-1.2,15.2))],.05,AMB,8.,True)
    l=area(tuple(M@Vector((0,-2,3.9))),tuple(M@Vector((0,-4,0))),(1,.72,.42),900,11,3.4);l.visible_camera=False;l.visible_glossy=False
roxy(front(1,82)@TR(0,.6,0))
# far ends: a hardware store and a low bar, mostly dark
for s,d,w,h,m in((-1,130,24,6,stuc2),(1,112,26,6.5,stuc),(1,142,20,5,cream),(-1,156,20,7,stuc)):
    M=front(s,d)@TR(0,3,0);q=W(m);q.mbox(M@TR(0,5,0),w,10,h);q.mbox(M@TR(0,.3,h),w,.6,1.4);q.done(.06);[quad(M@TR((i-1.5)*w/4.4,-.03,1.7)@RX(90),w/5.4,2.1,(coolw,glassy,warmw,glassy)[(i+d)%4]) for i in range(4)]
M=front(1,112)@TR(0,2.6,0);word(M@TR(0,0,4.6),'BAIT',1.5,.08,GRN,10.,.26,-.1);neon(M,arc(0,5.4,4.2,1.5,0,360,40),.05,VIO,8.,True)
# ---------- the county, parked up to watch: nose to the lane, lamps on
C10=vehicle('c10');WAG=vehicle('wagon');[setattr(o,'hide_render',True) for o in(C10,WAG)];print([m.name for m in C10.data.materials])
def tint(o,col): # the same body in another paint
    n=o.copy();n.data=o.data.copy()
    for i,m in enumerate(n.data.materials):
        if m and any(q in m.name for q in('Body','RO2')):
            m=m.copy();n.data.materials[i]=m;b=bsd(m);t=m.node_tree;L_=b.inputs['Base Color'].links
            if L_:src=L_[0].from_socket;h=t.nodes.new('ShaderNodeHueSaturation');h.inputs['Hue'].default_value=col[0];h.inputs['Saturation'].default_value=col[1];h.inputs['Value'].default_value=col[2];t.links.new(src,h.inputs['Color']);t.links.new(h.outputs[0],b.inputs['Base Color'])
            b.inputs['Coat Weight'].default_value=.8;b.inputs['Coat Roughness'].default_value=.04
    return n
def park(o,x,d,rot,lamps=True,kind='c10'):
    n=o.copy();n.hide_render=False;link(n);M=T(x,d,GL+.02+(.0 if abs(x)<17 or abs(x)>23.3 else .24),math.radians(rot));n.matrix_world=M
    if lamps:
        lx,ly,lz=(2.44,.66,.86) if kind=='c10' else (2.05,.55,1.0)
        for s in(-1,1):p=M@Vector((lx,ly*s,lz));lathe(tuple(p),[(0,.05),(.10,.04),(.12,0)],tubeglow((1,.86,.62),40.),16,M.to_3x3().to_4x4()@RY(90))
        spot(tuple(M@Vector((lx+.15,0,lz))),tuple(M@Vector((lx+14,0,0))),(1,.82,.58),900,70,.25)
c2=tint(C10,(.97,1.5,.75));c3=tint(C10,(.5,.25,1.5));c4=tint(WAG,(.42,.9,.8));bpy.data.objects.remove(bpy.data.objects.new('x',None))
park(C10,24.6,42.0,95,False);park(c2,-20.2,80.5,8);park(WAG,-20.4,86.5,-4,True,'w');park(c3,-20.0,92.4,5);park(c4,20.4,96.2,184,True,'w');park(c2,20.2,101.8,176);park(C10,20.5,107.6,186);park(c3,-20.6,104.5,-6);park(WAG,-20.2,111,3,True,'w')
# ---------- strings of lamps over the street, poles and wires, a water tower, Joshua trees, mesas
P=[]
for k,(d0,d1,z) in enumerate(((38,42,13.6),(52,61,17.2))):
    a,b=Vector((-22.5,d0,z)),Vector((22.5,d1,z));pts=[a.lerp(b,t)-Vector((0,0,3.0*4*t*(1-t))) for t in np.linspace(0,1,60)];tubeo([tuple(p) for p in pts],.025,dark);P+=[tuple(p-Vector((0,0,.16))) for p in pts[2:-2:2]]
    q=W(dark);[q.box(x,d,GL,.22,.22,z-GL+.2) for x,d in((-22.5,d0),(22.5,d1))];q.done(.02)
bulbs(P,.12,WHT,20.)
q=W(paintm('pole',(.07,.045,.03),.6,.1,0,.1));PP=[(s*(28.5+k*0),16+k*34) for s in(1,) for k in range(3)]+[(34+k*3,150+k*42) for k in range(8)]
for x,d in PP:q.box(x,d,GL,.34,.34,11.5);q.box(x,d,GL+10.2,2.8,.16,.2);q.box(x,d,GL+9.0,2.2,.16,.2)
q.done(.03)
for (x0,d0),(x1,d1) in zip(PP[3:],PP[4:]):
    for o_ in(-1.2,-.4,.4,1.2):tubeo([(x0+o_+(x1-x0)*t,d0+(d1-d0)*t,GL+10.45-1.1*4*t*(1-t)) for t in np.linspace(0,1,12)],.03,dark)
WTm=TR(-52,205,GL);q=W(steel);[q.beam(tuple(WTm@Vector((a*4.4,b*4.4,0))),tuple(WTm@Vector((a*3,b*3,24))),.4) for a in(-1,1) for b in(-1,1)];q.done(.03);tank=paintm('tank',(.34,.40,.40),.4,.5);lathe((-52,205,GL+23.6),[(0,0),(4.6,1.0),(5.2,2.6),(5.2,8.6),(5.4,8.7),(0,12.2)],tank,40);point((-52,199,GL+36.5),RED,500,.3);bulbs([(-52,205,GL+36.1)],.4,RED,40.)
jt=[parts('quiver_tree_01')[0],parts('quiver_tree_02')[0]];r=random.Random(8)
for x,d,h in((-34,20+100,6),(-40,146,8),(34,128,7),(46,160,9),(-62,170,8),(-30,176,6),(64,190,9),(28,186,7),(-90,260,10),(80,280,10),(-46,232,8),(40,240,8)):o=jt[r.random()<.4];inst(o,(x,d,GL-.1),h/o['s'][2])
def mesa(x,d,w,dp,h,seed): # a butte: flat top, banded cliff, talus skirt
    rg=np.random.default_rng(seed);na,nz=260,44;A=np.linspace(0,2*math.pi,na,endpoint=False);w1=gf(rg.standard_normal(na),7,mode='wrap')*2.4;w2=gf(rg.standard_normal(na),1.6,mode='wrap')*1.0;zs=np.linspace(0,1,nz);v=[]
    for z in zs:
        cl=.42;f=1+.75*max(0,(cl-z)/cl)**1.15;bd=(.010*math.sin(z*31)+.012*math.sin(z*13+1))*(z>cl);R=(1+.10*w1+.055*w2*(1 if z>cl else .5+z)+bd)*f;v.append(np.stack([x+w*R*np.cos(A),d+dp*R*np.sin(A),np.full(na,z*h)+GL-2+(rg.standard_normal(na)*.004*h if z>.97 else 0)],1))
    v=np.concatenate(v+[np.array([[x,d,h+GL-1]])]);i=np.arange(na*nz).reshape(nz,na);j=np.roll(i,-1,1);f=[tuple(q) for q in np.stack([i[:-1],j[:-1],j[1:],i[1:]],-1).reshape(-1,4)]+[(int(i[-1,k]),int(j[-1,k]),na*nz) for k in range(na)];mesh('mesa',v,f,mesam,True)
n=N('mesam');c=n.pos();z=n.n('SeparateXYZ');n.l(c,z.inputs[0]);bnd=n.noise(.09,4,n.scale(c,(.05,.05,1)));i=n.img(TX('red_sandstone_wall'),c,1/60.);mesam=n.bsdf(n.mix(.4,n.mix(n.ramp(bnd,.35,.65),(.20,.065,.045),(.42,.17,.10)),n.mix(1,i,(1.3,1.0,.9),'MULTIPLY'),'MULTIPLY'),.9,bump=i,bs=.6,bd=2.)
for a in((-330,1000,120,80,105,1),(-560,1250,170,90,120,2),(250,1080,70,60,120,3),(420,1000,110,70,92,4),(640,1300,190,90,130,5),(-140,1450,110,70,70,6)):mesa(*a)
