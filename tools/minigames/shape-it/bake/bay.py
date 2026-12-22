from bl import *
sc=reset();random.seed(8);R=random.random;P=TEX
view,out,W,H,SPP=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
CO,AM=(.62,.80,1),(1,.50,.18)
def metal(name,tint,rough=.42,met=.75,tex='metal_plate_02',k=1/3.,val=1.3,bs=.25):
    n=N(name);p=n.pos();a=n.img(P+tex+'_d.jpg',p,k);bw=n.n('RGBToBW');n.l(a,bw.inputs[0]);at=n.n('Attribute');at.attribute_name='col';g=n.ramp(bw.outputs[0],.05,.75)
    c=n.mix(n.ramp(n.noise(.35,5,p),.35,.75),tint,tuple(x*.55 for x in tint));c=n.mix(.55,c,n.mix(1,c,n.mix(g,(.35,.35,.35),(1.5,1.5,1.5)),'MULTIPLY'));c=n.mix(1,c,at.outputs[0],'MULTIPLY')
    r=n.math('ADD',rough-.12,n.math('MULTIPLY',n.noise(1.7,6,p,.7),.34));return n.bsdf(c,r,met,bump=bw.outputs[0],bs=bs,bd=.02)
HULL=metal('hull',(.36,.40,.46));DARK=metal('dark',(.10,.115,.135),.4,.8);WHITE=metal('white',(.74,.76,.78),.34,.35,val=1.5);YEL=metal('yel',(.85,.50,.05),.5,.2)
# ---- asteroid
n=N('rock');p=n.pos();a=n.img(P+'rock_boulder_dry_d.jpg',p,1/13);b=n.img(P+'aerial_rocks_02_d.jpg',p,1/48);c=n.mix(.5,a,b);hs=n.n('HueSaturation');hs.inputs['Saturation'].default_value=.38;hs.inputs['Value'].default_value=1.15;n.l(c,hs.inputs['Color'])
c=n.mix(.35,hs.outputs[0],(.24,.215,.21));v=n.ramp(n.noise(.020,6,n.scale(p,(1,1,2.2)),.62),.585,.635);fine=n.ramp(n.noise(.35,5,p,.7),.35,.6);ice=n.math('MULTIPLY',v,fine);c=n.mix(ice,c,(.42,.78,.92))
bw=n.n('RGBToBW');n.l(a,bw.inputs[0]);h=n.math('ADD',bw.outputs[0],n.math('MULTIPLY',n.noise(.7,8,p,.65),1.1));rg=n.math('SUBTRACT',.93,n.math('MULTIPLY',ice,.75))
ROCK=n.bsdf(c,rg,bump=h,bs=1,bd=1.4,emit=n.mix(ice,(0,0,0),(.06,.42,.62)),es=.35)
r=np.load(OUT+'rock_b.npz');mesh('rock',r['v'],r['f'],ROCK,smooth=True)
top={}
def shelf(side,f,y): # how far out the wall stands at (f,y): march in from the lane
    bv=bpy.data.objects['rock'];ok,loc,nr,_=bv.ray_cast(Vector((0,f,y)),Vector((side,0,0)));return abs(loc.x) if ok else None
bpy.context.view_layer.update()
G,Ma,Mw,Md,Wi=B(),B(),B(),B(),B()
Gc,Ga,Gr,Ge=B(),B(),B(),B()
def panel(M,w,h,n_,mb,depth=.5): # greebles on a face: M's x across, z up, -y out
    for _ in range(n_):
        a=.6+R()*w*.28;b=.4+R()*h*.25;x=(R()-.5)*(w-a);z=R()*(h-b);d=depth*(.25+R());k=.6+.6*R();mb.box(M@Matrix.Translation((x,-d/2,z)),a,d,b,(k,k,k))
# ---- the yard on its shelves: modules, tanks, pipes, lit windows
for side in(-1,1):
    for y0 in(15.6,54):
        f=64+R()*10
        while f<430:
            w=shelf(side,f,y0+3);l=9+R()*16
            if w and w<130 and not(side>0 and y0>40):
                rot=math.pi/2 if side<0 else -math.pi/2;hh=5+R()*9;dp=9+R()*5;x=side*(w+dp*.25);M=T(x,f+l/2,y0-2,rot);k=.7+.5*R()
                (Mw if R()<.4 else Ma).box(M,l,dp,hh+2,(k,k,k));face=M@Matrix.Translation((0,-dp/2*1,2));panel(face,l,hh,int(l*1.1),Ma,.7)
                for q in range(int(l/1.6)):
                    for z in np.arange(1.5,hh-1,3.1):
                        if R()<.55:
                            u=-l/2+.9+q*1.6;e=.4+R();cc=(e,e*.72,e*.38) if R()<.6 else (e*.55,e*.85,e);A=face@Vector((u-.5,-.03-.0,z));Bp=face@Vector((u+.5,-.03,z));Cc=face@Vector((u+.5,-.03,z+1.1));Dd=face@Vector((u-.5,-.03,z+1.1));Wi.quad(*[tuple(face@Vector((g[0],-.76,g[1]))) for g in((u-.5,z),(u+.5,z),(u+.5,z+1.1),(u-.5,z+1.1))],cc)
                if R()<.5:Mw.lathe(T(x-side*1,f+l+3,y0-1),[(2.4,0),(2.4,7),(1.6,8.4),(.01,8.8)],18)
                Md.box(M@Matrix.Translation((0,-dp/2-2.2,1.2)),l+7,4,.35)
                for q in np.arange(-l/2-3,l/2+3,3.2):Ga.box(M@Matrix.Translation((q,-dp/2-4.2,1.5)),.22,.22,.22)
                p=M@Vector((0,-dp/2-3,hh+1.5));point(tuple(p),AM if R()<.65 else CO,2600*(.6+R()),.4)
                if R()<.6: # a floodlight raking the rock
                    spot(tuple(M@Vector((0,-dp/2-3,1))),tuple(M@Vector((2,4,30))),CO if R()<.5 else AM,190000,85)
            f+=l+5+R()*22
# bridges over the lane, high clear of the flight
def bridge(f,y,x0,x1):
    for dy in(-2.2,2.2):
        for dz in(0,4):Md.box(T((x0+x1)/2,f+dy,y+dz),x1-x0,.5,.5)
        for x in np.arange(x0,x1-3,4):
            for a,b in(((x,0),(x+4,4)),((x+4,0),(x,4))):
                v0=Vector((a[0],f+dy,y+a[1]+.25));v1=Vector((b[0],f+dy,y+b[1]+.25));d=v1-v0;Md.box(Matrix.Translation(v0)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),.22,.22,d.length)
    Ma.box(T((x0+x1)/2,f,y-.3),x1-x0,4.4,.4);Mw.box(T((x0+x1)/2-14,f,y-3.6),9,5,3.4);Gc.box(T((x0+x1)/2-14,f-2.55,y-2.3),8,.05,.5)
    for x in np.arange(x0+2,x1,5):Ga.box(T(x,f-2.6,y-.25),.4,.1,.25)
    for x in(-16,16):Gr.box(T(x,f-2.5,y+4.5),.5,.5,.5)
bridge(172,60,-88,96);bridge(300,66,-120,130)
# ---- the flight deck
DK=metal('deck',(.17,.185,.21),.36,.55,'metal_plate_02',1/4.2);FL=metal('floor',(.30,.33,.37),.30,.5,'metal_plate_02',1/4.2,bs=.3)
D=B();D.box(T(0,9,-.5),70,72,.12,(.05,.05,.05));D.box(T(0,217.5,-1.2),46,345,1.2)
Fl_=B()
for i in range(-9,9):
    for j in range(-7,12):
        k=.82+.3*R();Fl_.box(T(i*4+2,j*4+1,-.3),3.97,3.97,.3,(k,k,k))
D.obj('deck',DK);Fl_.obj('floor',FL)
for f in np.arange(56,388,11):
    for s in(-1,1):
        Md.box(T(s*22.4,f,-4.6),1.2,1.2,3.6);v0=Vector((s*22.4,f,-4.5));d=Vector((-s*22.4,5.5,-4));Md.box(Matrix.Translation(v0)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),.5,.5,d.length)
        Ma.box(T(s*22.7,f,-1.3),.9,8,1.7)
for s in(-1,0,1):Md.box(T(s*14,217,-6),1.4,344,1.4)
paint=N('paint');at=paint.n('Attribute');at.attribute_name='col';wr=paint.ramp(paint.noise(2.2,7,paint.pos(),.75),.36,.5);PAINT=paint.bsdf(at.outputs[0],.5,alpha=wr)
Pt=B();Yc,Wc=(.85,.47,.03),(.72,.75,.78)
def stripe(x0,x1,f0,f1,c,y=.012):Pt.quad((x0,f0,y),(x1,f0,y),(x1,f1,y),(x0,f1,y),c)
for s in(-1,1):
    stripe(s*6.4-.22,s*6.4+.22,-6,44,Yc);stripe(s*21.2-.2,s*21.2+.2,47,389,Wc)
    for (cx,cf) in((16,20),(14,35)):
        a,b=6,6.6;x=s*cx
        for u0,u1,f0,f1 in((-a,a,-b,-b+.35),(-a,a,b-.35,b),(-a,-a+.35,-b,b),(a-.35,a,-b,b)):stripe(x+u0,x+u1,cf+f0,cf+f1,Yc)
for f in np.arange(50,388,12):stripe(-.3,.3,f,f+6,Wc)
for i in range(34):
    x=-23+i*1.4;Pt.quad((x,43.2,.013),(x+.7,43.2,.013),(x+1.6,44.8,.013),(x+.9,44.8,.013),Yc)
Pt.obj('paint',PAINT)
for yd in(100,150,200,250,300,350,400):
    for s in(-1,1):
        c=bpy.data.curves.new('t','FONT');c.body=str(yd);c.size=6;c.align_x='CENTER';c.materials.append(PAINT_:=flat('num',(.7,.74,.78),.5));o=link(bpy.data.objects.new('t',c));o.location=(s*14.5,yd*.9144-2,.02);o.scale=(1,1.7,1)
for f in np.arange(48,390,8):
    for s in(-1,1):Ge.box(T(s*22.7,f,.0),.35,.9,.16)
# ---- the hangar: chamfered frames, panelled walls, a chamfered door
sec=[(-34,0),(-34,24),(-24,35),(24,35),(34,24),(34,0)]
def frame(f,dp,inn,mb,col=(1,1,1)):
    o=[Vector(q) for q in sec];cn=Vector((0,14));i_=[q+(cn-q).normalized()*inn*1.25 for q in o]
    for a in range(5):
        A,Bb,C,Dd=o[a],o[a+1],i_[a+1],i_[a]
        for ff,flip in((f-dp/2,0),(f+dp/2,1)):mb.quad(*[(q.x,ff,q.y) for q in(A,Bb,C,Dd)],col)
        mb.quad((Dd.x,f-dp/2,Dd.y),(C.x,f-dp/2,C.y),(C.x,f+dp/2,C.y),(Dd.x,f+dp/2,Dd.y),col)
for k,f in enumerate(np.arange(-22,42,8)):
    frame(f,1.5,1.7,Ma);frame(f,.5,2.1,Md)
for a in range(5):
    A,Bb=Vector(sec[a]),Vector(sec[a+1]);d=Bb-A;ln=d.length;ang=math.atan2(d.y,d.x)
    Ma.quad((A.x,-26,A.y),(Bb.x,-26,Bb.y),(Bb.x,45,Bb.y),(A.x,45,A.y))
    nrm_=Vector((d.y,-d.x)).normalized() 
    for f in np.arange(-22,42,8):
        for q in range(26):
            u=R()*.92+.04;g=f+1.4+R()*5;w1=.8+R()*3;w2=.5+R()*1.6;dd=.15+.7*R()**2;p=A+d*u;p=p+nrm_*dd/2;k=.55+.7*R();Mt=Matrix.Translation((p.x,g+.8,p.y))@Matrix.Rotation(-ang,4,'Y')
            (Ma if R()<.7 else Md).v+= [tuple(Mt@Vector((sx*w1/2,sy*w2/2,sz*dd/2))) for sz in(-1,1) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))]
            mb=Ma if len(Ma.v)%8==0 and False else None
    # recessed light bars
Ma.v=Ma.v;Md.v=Md.v
def fix(b): # faces for boxes appended as raw vertices
    used=set(i for f in b.f for i in f);k=0;free=[i for i in range(len(b.v)) if i not in used]
    for j in range(0,len(free)-7,8):
        n=free[j];
        for q in((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):b.f.append(tuple(n+i for i in q));k=.7;b.c.append((k,k,k))
fix(Ma);fix(Md)
for f in np.arange(-18,42,8):
    for s in(-1,1):
        Gc.box(T(s*32.9,f,7),.12,.5,7);Ga.box(T(s*32.7,f+1.7,15.5),.3,1.3,.35);spot((s*32.2,f+1.7,15.4),(s*33.5,f+1.7,0),AM,5200,75,.3);area((s*32.3,f,10),(0,f,3),CO,420,.6,7)
        Gc.box(T(s*12,f,34.2),1.0,5.6,.15)
area((0,8,33.5),(0,8,0),CO,15000,44,60)
# the door: a heavy chamfered frame
dr=[(-24,0),(-24,24),(-18.5,30),(18.5,30),(24,24),(24,0)];
for off,ff,wd_,mb in((0,44.4,2.2,YEL),(2.2,44.0,1.4,DARK),(3.6,45,9.5,HULL)):
    b=B()
    for a in range(5):
        A,Bb=Vector(dr[a]),Vector(dr[a+1]);cn=Vector((0,13));ex=lambda q,k:Vector((q.x+math.copysign(k,q.x),q.y+(k*.8 if q.y>5 else 0)))
        A0,B0,A1,B1=ex(A,off),ex(Bb,off),ex(A,off+wd_),ex(Bb,off+wd_)
        for g in(ff-1.2,ff+1.2):b.quad(*[(q.x,g,q.y) for q in(A0,B0,B1,A1)])
        for u,v_ in((A0,B0),(A1,B1)):b.quad((u.x,ff-1.2,u.y),(v_.x,ff-1.2,v_.y),(v_.x,ff+1.2,v_.y),(u.x,ff+1.2,u.y))
    b.obj('door',mb)
hz=B()
for s in(-1,1): # hazard bars on the frame, warning lamps, rams
    for k in range(13):y=.4+k*1.85;hz.quad((s*24.05,43.15,y),(s*26.1,43.15,y+.9),(s*26.1,43.15,y+1.75),(s*24.05,43.15,y+.85))
    Ga.box(T(s*25,43,24.6),.7,.5,.7);point((s*24,42,24.8),AM,900,.3);WR=B();WR.lathe(T(s*28.6,43,1),[(.62,0),(.62,12),(.4,12.05),(.4,22)],16);WR.obj('ram',flat('chrome',(.7,.72,.75),.18,1),True)
hz.obj('haz',flat('blk',(.015,.015,.017),.5))
# crates, a tug, pipes
for cx,cf in((-29,2),(-28,12),(29,4),(28,-2),(-29,27),(29,29)):
    for q in range(5):
        s=1.3+R()*1.3;M=T(cx+(R()-.5)*4,cf+(R()-.5)*5,0 if q<3 else 1.9,R()*.5);b=(Mw,Ma,Md)[int(R()*3)];b.box(M,s*1.3,s,s);b.box(M@Matrix.Translation((0,0,s*.45)),s*1.36,s*1.06,s*.1,(.4,.4,.4));Ga.box(M@Matrix.Translation((s*.3,-s*.52,s*.7)),.18,.04,.08)
for s,m in((-1,(.36,.07,.03)),(1,(.04,.15,.32))):
    for q in range(3):
        o=B();o.lathe(Matrix.Translation((s*32.6,-26,20.5+q*.95))@Matrix.Rotation(-math.pi/2,4,'X'),[(.36,0),(.36,70)],14);o.obj('pipe',flat('p',m if q==0 else (.3,.32,.35),.35,.6),True)
# launch pad ring you hit from
rg=B()
for r0,r1,y in((3.15,3.35,.02),(2.1,2.14,.02)):
    for i in range(128):a,b_=i*math.pi/64,(i+1)*math.pi/64;rg.quad(*[(r_*math.cos(q),r_*math.sin(q)-.4,y) for r_,q in((r0,a),(r1,a),(r1,b_),(r0,b_))])
rg.obj('ring',glow('ring',(.12,.75,1),5));pd=B();pd.lathe(T(0,-.4,0),[(3.6,-.2),(3.6,.0),(3.5,.012),(.001,.012)],128);pd.obj('pad',metal('padm',(.075,.085,.10),.26,.6),False);area((0,3.4,.5),(0,0,0),(.2,.8,1),30,6,.3)
# ---- ships
SHIPS=[]
def ship(x,f,acc):
    before=set(bpy.data.objects);SG=B()
    A=flat('acc',acc,.3,.2);b=B();secs=[(-5.2,.55,.45,.1),(-4.6,1.25,.85,.1),(-2.5,1.6,1.05,.12),(0,1.55,1.05,.05),(2.6,1.15,.8,-.1),(4.8,.65,.48,-.22),(6.4,.22,.18,-.3),(6.9,.02,.02,-.32)];m=28;M=T(x,f,1.75,(.06 if x<0 else -.06)*-1)
    for y,a,h,z in secs:
        for i in range(m):t=i*2*math.pi/m;c,s=math.cos(t),math.sin(t);b.v.append(tuple(M@Vector((a*math.copysign(abs(c)**.75,c),y,z+h*math.copysign(abs(s)**.8,s)))))
    for j in range(len(secs)-1):
        for i in range(m):b.f.append((j*m+i,j*m+(i+1)%m,(j+1)*m+(i+1)%m,(j+1)*m+i));b.c.append((1,1,1))
    o=b.obj('fus',WHITE,True);mo=o.modifiers.new('s','SUBSURF');mo.levels=mo.render_levels=2
    can=B();can.lathe(M@Matrix.Translation((0,1.7,.55))@Matrix.Diagonal((.72,2.2,.62,1)),[(1,0),(.94,.35),(.75,.66),(.45,.88),(.001,1)],28);can.obj('can',flat('glass',(.01,.018,.03),.05,.6),True)
    w=B();a_=B();dk=B()
    for s in(-1,1):
        pl=[(1.2,1.6),(6.3,-2.4),(6.5,-4.2),(1.2,-4.0)]
        for z,k in((.02,1),(.26,1)):w.v+=[tuple(M@Vector((s*q[0],q[1],z-.05*q[0]))) for q in pl]
        n=len(w.v)-8;fs_=[(0,1,2,3),(4,5,6,7)]+[(i,(i+1)%4,4+(i+1)%4,4+i) for i in range(4)];w.f+=[tuple(n+i for i in q) for q in fs_];w.c+=[(1,1,1)]*6
        a_.v+=[tuple(M@Vector((s*q[0],q[1],.275-.05*q[0]))) for q in((3.4,-.25),(4.5,-1.1),(4.5,-4.05),(3.4,-4.02))];n=len(a_.v)-4;a_.f.append((n,n+1,n+2,n+3));a_.c.append((1,1,1))
        for q in((s*.95,-3.4),):
            n=len(a_.v);a_.v+=[tuple(M@Vector(g)) for g in((s*.9,-1.9,.8),(s*.9,-4.9,.7),(s*1.75,-5.3,2.9),(s*1.62,-4.1,2.9),(s*1.05,-1.9,.8),(s*1.05,-4.9,.7),(s*1.9,-5.3,2.9),(s*1.77,-4.1,2.9))];a_.f+=[tuple(n+i for i in g) for g in fs_];a_.c+=[(1,1,1)]*6
        E=M@Matrix.Translation((s*2.05,-5.6,.12))@Matrix.Rotation(-math.pi/2,4,'X');w.lathe(E,[(.80,.5),(.86,.9),(.86,3.4),(.6,4.6),(.5,4.7)],26);dk.lathe(E,[(.66,-.15),(.80,.0),(.82,.5),(.70,.5),(.60,.9)],26);dk.lathe(E,[(.70,.12),(.001,.7)],26)
        g=B();g.lathe(E,[(.56,.55),(.001,.5)],22);g.obj('eng',glow('eng',(.16,.55,1),16));point(tuple(M@Vector((s*2.05,-6.1,.12))),(.3,.65,1),70,.3)
        dk.box(M@Matrix.Translation((s*2.0,-1.8,-1.75)),.22,.22,1.7);dk.box(M@Matrix.Translation((s*2.0,-1.8,-1.75)),.7,1.1,.14);SG.box(M@Matrix.Translation((s*6.4,-3.4,-.1)),.16,.3,.16)
    dk.box(M@Matrix.Translation((0,3.6,-1.75)),.2,.2,1.4);dk.box(M@Matrix.Translation((0,3.6,-1.75)),.6,.9,.14);dk.box(M@Matrix.Translation((0,-5.35,-.25)),2.2,.7,.6)
    w.obj('wing',WHITE,True).data.shade_flat() if hasattr(bpy.types.Mesh,'shade_flat') else None;a_.obj('acc',A);dk.obj('sd',DARK,False);SG.obj('sg',glow('sg',(1,.06,.03),25))
    SHIPS.append([o for o in bpy.data.objects if o not in before])
for x,f,c in((-16,20,(.72,.11,.03)),(16,20,(.03,.20,.62)),(-14,35,(.04,.42,.13)),(14,35,(.80,.48,.03))):ship(x,f,c)
Ma.obj('ma',HULL);Mw.obj('mw',WHITE);Md.obj('md',DARK)
Wm=N('win');at=Wm.n('Attribute');at.attribute_name='col';e=Wm.n('Emission');Wm.l(at.outputs[0],e.inputs[0]);e.inputs[1].default_value=5;Wm.l(e.outputs[0],Wm.out.inputs[0]);Wm.m.cycles.emission_sampling='NONE';Wi.obj('wi',Wm.m)
Gc.obj('gc',glow('gc',(.55,.78,1),9));Ga.obj('ga',glow('ga',(1,.45,.12),16));Gr.obj('gr',glow('gr',(1,.06,.03),25));Ge.obj('ge',glow('ge',(.55,.78,1),9));bpy.data.materials['gr'].pass_index=4;bpy.data.materials['ge'].pass_index=5;bpy.data.materials['ring'].pass_index=6
# ---- space: a ringed giant over the right wall, its moon, stars, the violet nebula
pc=Vector((math.sin(math.radians(15.5)),math.cos(math.radians(15.5)),math.tan(math.radians(9.5))))*9000;PR=1380
bpy.ops.mesh.primitive_uv_sphere_add(segments=128,ring_count=96,radius=PR,location=pc);o=bpy.context.object;bpy.ops.object.shade_smooth();o.rotation_euler=(math.radians(-20),math.radians(27),0)
n=N('planet');tc=n.n('TexCoord');q=n.scale(tc.outputs['Object'],1/PR);sp=n.n('SeparateXYZ');n.l(q,sp.inputs[0]);wa=n.noise(3.2,8,n.scale(q,(1,1,3)),.6);z=n.math('ADD',sp.outputs[2],n.math('MULTIPLY',n.math('SUBTRACT',wa,.5),.09));cx=n.n('CombineXYZ');n.l(z,cx.inputs[2]);bd=n.noise(4.2,7,cx.outputs[0],.62)
rp=n.n('ValToRGB');n.l(bd,rp.inputs[0]);E=rp.color_ramp.elements;E[0].position=.3;E[0].color=(.30,.10,.035,1);E[1].position=.72;E[1].color=(.86,.66,.42,1);[setattr(E.new(x),'color',c) for x,c in((.42,(.62,.30,.11,1)),(.5,(.82,.52,.27,1)),(.58,(.48,.21,.08,1)))];o.data.materials.append(n.bsdf(rp.outputs[0],.95));
rn=N('rings');tc=rn.n('TexCoord');ln=rn.n('VectorMath',operation='LENGTH');rn.l(tc.outputs['Object'],ln.inputs[0]);cx=rn.n('CombineXYZ');rn.l(rn.math('DIVIDE',ln.outputs['Value'],PR),cx.inputs[0]);rr=rn.noise(9,9,cx.outputs[0],.75);RM=rn.bsdf(rn.mix(rr,(.45,.34,.24),(.92,.82,.68)),.9,emit=rn.mix(rr,(.30,.19,.12),(.85,.68,.50)),es=.55,alpha=rn.math('MULTIPLY',rn.ramp(rr,.30,.52),.95));v_=[];f_=[]
for i in range(257):
    a=i*2*math.pi/256
    for r_ in(1.35,2.35):v_.append((PR*r_*math.cos(a),PR*r_*math.sin(a),0))
for i in range(256):f_.append((2*i,2*i+1,2*i+3,2*i+2))
rgm=mesh('rings',v_,f_,RM);rgm.location=pc;rgm.rotation_euler=(math.radians(-20),math.radians(27),0)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;t=w.node_tree;t.nodes.clear();nn=lambda k,**kw:[t.nodes.new('ShaderNode'+k),][0]
tc=nn('TexCoord');n1=nn('TexNoise');n1.inputs['Scale'].default_value=2.1;n1.inputs['Detail'].default_value=12;n1.inputs['Roughness'].default_value=.62;n1.inputs['Distortion'].default_value=.7;n2_=nn('TexNoise');n2_.inputs['Scale'].default_value=3.7;n2_.inputs['Detail'].default_value=8
r1=nn('ValToRGB');e=r1.color_ramp.elements;e[0].position=.42;e[0].color=(.0012,.0015,.004,1);e[1].position=.80;e[1].color=(.70,.34,.80,1);x=e.new(.55);x.color=(.045,.02,.11,1);x=e.new(.66);x.color=(.22,.08,.38,1)
r2=nn('ValToRGB');e=r2.color_ramp.elements;e[0].position=.45;e[0].color=(1,1,1,1);e[1].position=.68;e[1].color=(.25,1.1,1.25,1);m1=nn('MixRGB');m1.blend_type='MULTIPLY';m1.inputs[0].default_value=1
vo=nn('TexVoronoi');vo.inputs['Scale'].default_value=130;vr=nn('ValToRGB');e=vr.color_ramp.elements;e[0].position=.0;e[0].color=(1,1,1,1);e[1].position=.085;e[1].color=(0,0,0,1);vm=nn('MixRGB');vm.blend_type='MULTIPLY';vm.inputs[0].default_value=1;cr=nn('ValToRGB');e=cr.color_ramp.elements;e[0].position=.62;e[0].color=(0,0,0,1);e[1].position=1;e[1].color=(7,7.4,9,1);bw=nn('RGBToBW');ad=nn('MixRGB');ad.blend_type='ADD';ad.inputs[0].default_value=1;bg=nn('Background');bg.inputs[1].default_value=1;ow=nn('OutputWorld');L=t.links.new
L(tc.outputs['Generated'],n1.inputs['Vector']);L(tc.outputs['Generated'],n2_.inputs['Vector']);L(n1.outputs[0],r1.inputs[0]);L(n2_.outputs[0],r2.inputs[0]);L(r1.outputs[0],m1.inputs[1]);L(r2.outputs[0],m1.inputs[2]);L(tc.outputs['Generated'],vo.inputs['Vector']);L(vo.outputs['Distance'],vr.inputs[0]);L(vo.outputs['Color'],bw.inputs[0]);L(bw.outputs[0],cr.inputs[0]);L(vr.outputs[0],vm.inputs[1]);L(cr.outputs[0],vm.inputs[2]);L(m1.outputs[0],ad.inputs[1]);L(vm.outputs[0],ad.inputs[2]);L(ad.outputs[0],bg.inputs[0]);L(bg.outputs[0],ow.inputs[0])
sun=bpy.data.lights.new('sun','SUN');sun.energy=5.5;sun.angle=.008;sun.color=(1,.90,.76);so=link(bpy.data.objects.new('sun',sun));so.rotation_euler=Vector((.80,.30,-.52)).to_track_quat('-Z','Y').to_euler()
fl=bpy.data.lights.new('fill','SUN');fl.energy=.95;fl.angle=.6;fl.color=(.55,.42,.95);fo=link(bpy.data.objects.new('fill',fl));fo.rotation_euler=Vector((-.5,-.6,-.35)).to_track_quat('-Z','Y').to_euler();fl.use_shadow=False
if view in EYES:platecam(view)
elif view=='tee':gamecam(1280,720)
else:viewcam((44,40,74),(-10,250,6),62)
if 'export' in sys.argv: # the ships as live meshes: geometry once, each one's own light in the hangar baked to its corners
    for m in bpy.data.materials: # a bake sees only what light lands, not what a polished hull mirrors: bake them as paint
        if m.name.split('.')[0] in('white','acc','dark','glass'):
            p=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED')
            for k,v_ in(('Metallic',0),('Roughness',.55)):
                for l in list(p.inputs[k].links):m.node_tree.links.remove(l)
                p.inputs[k].default_value=v_
    sc.view_settings.exposure=.55
    X=[(-16,20),(16,20),(-14,35),(14,35)]
    bakemesh(SHIPS,[T(x,f,1.75,(.06 if x<0 else -.06)*-1) for x,f in X],out,SPP,lambda tri:(tri[:,:,2].max(1)<-.62)&(np.abs(tri[:,:,1].mean(1)+5.35)>1));sys.exit()
NO='noships' in sys.argv # the ships are drawn live; their shade and shine stay in the picture
for g in SHIPS:
    for o in g:
        o.visible_camera=False
        if NO:o.hide_render=True
render(out,W,H,SPP,passes='exr' in sys.argv)
