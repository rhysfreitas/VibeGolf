from gal import *
LITE='lite' in sys.argv
random.seed(3);R=np.random.default_rng(3);sc=reset();J,Tg=data('backwoods');L=Land('backwoods');see=Sight(J['T'])
# ---------- light: the last of the sun from behind your left shoulder, a warm sky up the valley
world(TEX+'rosendal_park_sunset_puresky.exr',200,(.86,.86,1.05),.62);sky(.17,(1.05,.86,.92))
s=bpy.data.lights.new('sun','SUN');s.energy=4.2;s.color=(1,.58,.30);s.angle=.035;o=link(bpy.data.objects.new('sun',s));o.rotation_euler=Vector((.62,1,-.36)).to_track_quat('-Z','Y').to_euler()
s=bpy.data.lights.new('fill','SUN');s.energy=.55;s.color=(.55,.66,1);s.angle=1.2;o=link(bpy.data.objects.new('fill',s));o.rotation_euler=Vector((-.2,.8,-.9)).to_track_quat('-Z','Y').to_euler()
# ---------- the stone: flat beds, moss where it lies level, wet by the falls
n=N('stone');p=n.pos();a=n.img(TX('mossy_sandstone'),p,.16);b=n.img(TX('cliff_side'),p,.075);z=n.n('SeparateXYZ');n.l(p,z.inputs[0]);nz=n.n('SeparateXYZ');n.l(n.n('NewGeometry').outputs['Normal'],nz.inputs[0])
stone=n.mix(.45,n.mix(1,n.mix(.62,b,(.30,.27,.235)),(1.25,1.2,1.12),'MULTIPLY'),n.mix(1,n.mix(.55,a,(.30,.28,.25)),(1.2,1.15,1.05),'MULTIPLY'))
bed=n.noise(1.0,4,n.scale(p,(.03,.03,.85)),.7);stone=n.mix(.8,stone,n.mix(n.ramp(bed,.32,.68),(.55,.50,.47),(1.4,1.3,1.18)),'MULTIPLY')
stone=n.mix(.5,stone,n.mix(n.ramp(n.noise(.11,5,p),.35,.7),(.7,.62,.6),(1.2,1.1,.98)),'MULTIPLY')
ms=n.img(TX('forrest_ground_01'),p,.20);g2=n.img(TX('aerial_grass_rock'),p,.12);moss=n.mix(n.ramp(n.noise(.25,5,p),.35,.65),n.mix(1,ms,(.75,1.0,.55),'MULTIPLY'),n.mix(1,g2,(.62,.9,.42),'MULTIPLY'))
up=n.ramp(n.math('ADD',nz.outputs[2],n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.7,6,p),.5),.9)),.60,.80)
rk=rock('backwoods',n.bsdf(n.mix(up,stone,moss),.9,bump=n.math('ADD',n.math('MULTIPLY',n.noise(1.6,8,p,.65),.8),n.math('MULTIPLY',b,.5)),bs=.65,bd=.35))
# ---------- the hills behind and beyond, in the same forest
def hill(nm,x0,x1,d0,d1,nx,nd,fn,mat):
    X,D=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(d0,d1,nd),indexing='ij');Z=fn(X,D);i=np.arange(nx*nd).reshape(nx,nd);f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);return mesh(nm,np.stack([X,D,Z],-1).reshape(-1,3),f,mat,True)
def ns(X,D,sc_,seed):
    r=np.random.default_rng(seed);o=0
    for k in range(5):a=r.uniform(0,6.28,6);f=(2**k)/sc_;o=o+sum(np.sin((X*np.cos(q)+D*np.sin(q))*f*6.28*(.7+.1*j)+q*9) for j,q in enumerate(a))/6*.55**k
    return o
n=N('far');p=n.pos();far=n.bsdf(n.mix(n.ramp(n.noise(.05,8,p,.7),.35,.65),(.018,.035,.022),(.055,.085,.045)),1,bump=n.noise(.25,6,p,.7),bs=1,bd=5)
hl=lambda X,D:np.clip(np.abs(X-10)-70-D*.03,0,None)*.42+10+np.clip(D-225,0,None)*.10+9*ns(X,D,190,2)
hill('h1',-520,520,226,560,110,40,hl,far);hill('h2',-1500,1500,620,1500,120,40,lambda X,D:20+(D-620)*.17+60*ns(X,D,900,5)+np.abs(X-120)*.05,far)
n=N('far3');p=n.pos();hill('h3',-5200,5200,2400,5200,160,50,lambda X,D:120+np.clip((D-2400)/1500,0,1)*620*(1+.55*ns(X,D,2600,8))-np.clip(D-4000,0,None)*.3+60*ns(X,D,500,9),n.bsdf(n.mix(n.ramp(n.noise(.004,8,p,.7),.4,.6),(.05,.07,.07),(.16,.14,.15)),1))
# ---------- water: pool to pool, down the channel it cut
n=N('water');p=n.pos();wm=n.bsdf((.018,.035,.030),.04,bump=n.math('ADD',n.noise(1.1,3,n.scale(p,(1,.45,1))),n.math('MULTIPLY',n.noise(5,2,p),.25)),bs=.16,bd=.12);wm.pass_index=7;wm.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.9
b=B()
for x0,x1,d0,d1,y in((-60,60,2,64,-6.12),(-1,9.5,63.3,89.3,-3.95),(-3,11,89.3,134,1.62),(-34,34,140,192,11.02)):b.quad((x0,d0,y),(x1,d0,y),(x1,d1,y),(x0,d1,y))
b.obj('water',wm)
n=N('fall');c=n.n('TexCoord').outputs['Object'];st=n.noise(1,6,n.scale(c,(3.2,3.2,.22)),.7);e=n.n('AttributeX') if False else None;fm=n.bsdf((.93,.96,1),.35,emit=(.55,.68,.85),es=.35,bump=st,bs=.6,bd=.2,alpha=n.ramp(st,.36,.60));fm.pass_index=1
def fall(x,d,w,y0,y1,out=.8):
    v=[];f=[];nx,ny=26,20
    for j in range(ny+1):
        t=j/ny
        for i in range(nx+1):u=i/nx-.5;v.append((x+u*w*(1+.22*t)+.10*math.sin(i*2.1),d-out*(t**.5)*(1+.16*math.sin(i*1.7+1))-.1*random.random(),y1+(y0-y1)*t))
    for j in range(ny):
        for i in range(nx):k=j*(nx+1)+i;f.append((k,k+nx+1,k+nx+2,k+1))
    mesh('fall',v,f,fm,True)
    q=N('mist') if 'mist' not in bpy.data.materials else None
for a in((4,63.4,5,-6.1,-3.9,1.5),(4,89,6.5,-3.9,1.7,1.7),(1,140.6,6,1.6,11.1,2.0),(-24.6,62.8,2.0,-6.0,.8,.9),(-26.4,69.2,1.7,.7,6.3,.8)):fall(*a)
# ---------- the props that are targets
TT=lambda k,nm,**q:at(Tg,k,nm,**q)
wd=wood('weathered_planks',.5);wv=wood('weathered_brown_planks',.4,True);dk=wood('dark_wooden_planks',.5,tint=(1.3,1.25,1.2));iron=flat('ironp',(.045,.04,.038),.45,.9);cop=paint((.45,.22,.12),.35,.9)
recolor(TT('bullfrog0','Bullfrog',yaw=-35,foot=-3.7,m=1.25),.66,.75,.55)
t=Tg['Bullfrog'];put('ph:boulder_01',t['x'],t['d']-.6,-6.6,w=5.2,h=3.0)
TT('turtle','Turtle on a log',yaw=70,foot=1.7);t=Tg['Turtle on a log'];grp('Turtle on a log');put('ph:dead_tree_trunk_02',t['x'],t['d']-.2,.45,w=6.6,h=1.7);grp()
TT('hound','Hound dog',yaw=-55);TT('owl','Barn owl',yaw=20,m=1.35);recolor(TT('raccoon','Raccoon',yaw=-60,m=1.3),.5,1,1.9)
t=Tg['Eagle’s nest'];TT('nest','Eagle’s nest',m=1.25,foot=23.2,fit='in');TT('eagle','Eagle’s nest',yaw=10,m=1.25,foot=24.4)
TT('mailbox','Mailbox',yaw=-70,foot=-6.2,m=1.0)
TT('logpile','Woodpile',yaw=90,m=1.15)
TT('pickup','Old pickup',yaw=-65,m=1.45,foot=-6.1)
TT('canoe','Canoe',yaw=75,m=1.6,foot=-6.25);t=Tg['Canoe']
t=Tg['Fishing bobber'];r=1.45;z=-5.0;grp('Fishing bobber');red=paint((.62,.03,.02),.25,wear=.1);wh=paint((.8,.78,.72),.25,wear=.1)
lathe((t['x'],t['d']+1.2,z),[(0,-r),(r*.7,-r*.7),(r,0)],wh);lathe((t['x'],t['d']+1.2,z),[(r,0),(r*.98,.1),(r*.72,r*.7),(.18,r),(.18,r+.7),(0,r+.7)],red);grp()
TT('tent','Tent',yaw=0,m=1.25);point((Tg['Tent']['x'],Tg['Tent']['d']+3,-1.5),(1,.55,.2),260,.5)
TT('campfire','Campfire',yaw=0,m=1.25);t=Tg['Campfire'];point((t['x'],t['d']+.2,-1.6),(1,.36,.08),2600,.5)
def fire(x,d,y,h):
    n=N('fire') if 'fire' not in bpy.data.materials else None
    if n:
        c=n.n('TexCoord').outputs['Generated'];q=n.n('SeparateXYZ');n.l(c,q.inputs[0]);e=n.n('Emission');n.l(n.mix(q.outputs[2],(1,.52,.12),(1,.13,.01)),e.inputs[0]);e.inputs[1].default_value=11;tr=n.n('BsdfTransparent');mx=n.n('MixShader');n.l(n.math('MULTIPLY',n.ramp(n.noise(5,4,c),.3,.62),n.ramp(q.outputs[2],1,.45)),mx.inputs[0]);n.l(tr.outputs[0],mx.inputs[1]);n.l(e.outputs[0],mx.inputs[2]);n.l(mx.outputs[0],n.out.inputs[0])
    for i in range(9):a=random.uniform(0,6.28);r_=random.uniform(0,.55);hh=h*random.uniform(.45,1)*(1-r_*.6);lathe((x+math.cos(a)*r_,d+math.sin(a)*r_,y),[(.02,0),(.26,hh*.18),(.22,hh*.45),(.09,hh*.8),(0,hh)],bpy.data.materials['fire'],12)
grp('Campfire');fire(t['x'],t['d']+1.8,-3.7,3.2);grp()
TT('scarecrow','Scarecrow',m=1.4,foot=1.6)
# the clothesline
t=Tg['Long johns'];q=W(dk);[q.beam((t['x']+s*6.3,t['d']+.6,.8),(t['x']+s*6.3,t['d']+.6,9.9),.32) for s in(-1,1)];[q.beam((t['x']+s*6.3-.9,t['d']+.6,9.5),(t['x']+s*6.3+.9,t['d']+.6,9.5),.2) for s in(-1,1)];q.done()
tube([(t['x']+u*6.3,t['d']+.4,9.3-.35*(1-u*u)) for u in np.linspace(-1,1,15)],.04,wd)
def cloth(x,d,top,outl,mat,th=.35): # a flat garment, padded a little and stirred by the wind
    import bmesh
    bm=bmesh.new();vs=[bm.verts.new((x+a,d,top+b_)) for a,b_ in outl];bm.faces.new(vs);bmesh.ops.triangulate(bm,faces=bm.faces);[bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.45],cuts=1) for _ in range(5)];me=bpy.data.meshes.new('c');bm.to_mesh(me);bm.free()
    for v in me.vertices:v.co.y+=.35*math.sin(v.co.x*1.6+v.co.z*.7)+.25*math.sin(v.co.z*1.3+1)
    o=link(bpy.data.objects.new('c',me));m=o.modifiers.new('s','SOLIDIFY');m.thickness=th;m=o.modifiers.new('sm','SMOOTH');m.iterations=4;me.materials.append(mat);bpy.context.view_layer.objects.active=o;return o
n=N('flannel');c=n.n('TexCoord').outputs['Object'];lj=n.bsdf(n.mix(n.noise(.5,4,c),(.42,.035,.025),(.60,.07,.05)),.95,bump=n.noise(9,2,c),bs=.3,bd=.05)
grp('Long johns');cloth(t['x'],t['d']+.4,8.95,[(-1.5,0),(1.5,0),(4.3,-2.6),(3.6,-3.4),(1.7,-1.9),(1.8,-4.2),(2.3,-7.0),(1.1,-7.1),(0,-4.6),(-1.1,-7.1),(-2.3,-7.0),(-1.8,-4.2),(-1.7,-1.9),(-3.6,-3.4),(-4.3,-2.6)],lj)
[lathe((t['x'],t['d']-.05,8.2-i*.75),[(0,0),(.12,0),(.12,.06),(0,.06)],wh,12,FACE) for i in range(5)];grp()
# far pond: the dam and the moose
t=Tg['Beaver dam'];b=W(wood('bark_brown_02',.6,tint=(1.25,1.1,.95)));
for i in range(150):
    u=R.uniform(-1,1);v=R.uniform(0,1)*(1-u*u*.65);x=t['x']+u*8.2;y=10.6+v*6.6;d=t['d']+.6+v*2.6+R.uniform(-.7,.7);a=R.normal(0,.55);l=R.uniform(1.6,4.6);b.beam((x-math.cos(a)*l/2,d+R.uniform(-.6,.6),y-math.sin(a)*l/2),(x+math.cos(a)*l/2,d+R.uniform(-.6,.6),y+math.sin(a)*l/2),R.uniform(.16,.42))
grp('Beaver dam');b.done(.05);lathe((t['x'],t['d']+3,9.6),[(8,0),(6.6,3),(3.6,5.6),(0,6.8)],paint((.05,.035,.022),.9,wear=.2),24);put('beaver',t['x']+.6,t['d']+.2,15.2,w=5.6,h=3.6,yaw=-60);grp()
TT('moose','Moose',yaw=-60,m=1.3,foot=10.6)
# the lookout: a timber fire tower
t=Tg['Lookout bell'];x,d=t['x'],t['d']+4.5;b=W(dk);g=16.2;dy=25.4
for sx in(-1,1):
    for sy in(-1,1):b.beam((x+sx*5.2,d+sy*4.6,g-3),(x+sx*4.0,d+sy*3.6,33),.65)
for lv in(g+.6,g+4.6,):
    for sy in(-1,1):b.beam((x-5,d+sy*4.4,lv),(x+4.8,d+sy*4.2,lv+4),.3);b.beam((x+5,d+sy*4.4,lv),(x-4.8,d+sy*4.2,lv+4),.3)
b.box(x,d,dy,11,9.6,.5);[b.box(x,d+s*4.7,dy+2.1,11,.22,.3) for s in(-1,1)];b.done(.05)
b=W(wood('wood_planks_grey',.4,tint=(.6,.55,.5)));v=[(x-7,d-6.4,32.8),(x+7,d-6.4,32.8),(x+7,d+6.4,32.8),(x-7,d+6.4,32.8),(x,d,37)];mesh('lr',v,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],b.m)
TT('bell','Lookout bell',m=1.05);point((x,d-1,30.5),(1,.6,.25),1500,.4)
# the mesa
TT('hut','Smokehouse',yaw=-25,m=1.3,foot=-5.7);TT('beehive','Beehive',yaw=-15,m=1.5);TT('outhouse','Outhouse',yaw=-12,m=1.4);TT('bear','Black bear',yaw=-48,m=1.3);TT('buck','Buck',yaw=-62,m=1.75)
t=Tg['The shy one'];bk=flat('black',(.002,.002,.002),1);b=bpy.data.meshes.new('cave');lathe((t['x'],t['d']-.2,t['y']-.6),[(0,.0),(3.2,0),(3.25,-.05)],bk,40,FACE);ey=glow('eyes',(1,.72,.18),6);grp('The shy one');[lathe((t['x']+s*.75,t['d']-.6,t['y']+.2),[(0,0),(.27,0)],ey,20,FACE) for s in(-1,1)];grp()
[put('ph:boulder_01',t['x']+a,t['d']-.7,-6.6+h0,w=w0,h=h1,rot=ro) for a,h0,w0,h1,ro in((-4.4,0,4.6,5.5,20),(4.2,0,4.8,4.6,80))]
# the treehouse: a shack in a big dead crown
t=Tg['Treehouse'];x,d=t['x'],t['d'];f=t['y']-t['h']/2;tk=wood('bark_brown_02',.5,True,tint=(1.1,1,.9));b=lathe((x+1,d+4.6,2),[(2.0,0),(1.4,4),(1.2,9),(1.0,15),(.6,22)],tk,18)
for a,l,h0 in((.4,7,14),(2.5,7.5,13),(1.5,6,18),(3.6,5,19),(5.6,6,17)):tube([(x+1,d+4.6,h0),(x+1+math.cos(a)*l*.5,d+4.6+math.sin(a)*2,h0+2.2),(x+1+math.cos(a)*l,d+4.6+math.sin(a)*3,h0+5.2)],.34,tk)
grp('Treehouse');q=W(dk);q.box(x,d+2.6,f+.2,9.6,6,.35);[q.beam((x+s*4.2,d+.2,f+.3),(x+s*.9,d+3.2,f-3.8),.28) for s in(-1,1)];q.done();put('shack',x,d+.5,f+.5,w=8.6,h=7.6,yaw=-20);grp();point((x-3,d-1.5,f+5),(1,.55,.2),500,.3)
# the windmill tower
t=Tg['Windmill wheel'];cx,cd=27,59;b=W(wood('wood_planks_grey',.4,True,tint=(1.0,.92,.82)))
C_=lambda sx,sy,y:(cx+sx*(5-3.5*(y+6)/27.5),cd+1+sy*(5-3.5*(y+6)/27.5),y)
for sx in(-1,1):
    for sy in(-1,1):b.beam(C_(sx,sy,-6.4),C_(sx,sy,21.5),.62)
lv=[-6,1.6,7.4,13.2,19];
for y0,y1 in zip(lv,lv[1:]):
    for s1 in(-1,1):
        b.beam(C_(-1,s1,y0),C_(1,s1,y1),.2);b.beam(C_(1,s1,y0),C_(-1,s1,y1),.2);
        b.beam(C_(-1,s1,y1),C_(1,s1,y1),.34);b.beam(C_(s1,-1,y1),C_(s1,1,y1),.34)
b.done(.05);b=W(wd);[b.box(cx+(i-6)*hw/5.6,cd+1,y,hw/6.2,hw*2.1,.22) for y,hw in((1.7,4.7),(7.5,3.9),(13.3,3.0)) for i in range(13)];b.beam((cx+1,cd-3,9.4),(cx+9.6,cd-3,9.4),.42);b.beam((cx+3,cd-2.8,6.6),(cx+6.6,cd-2.9,9.3),.26);b.done(.03)
hub=(t['x'],t['d']-.3,t['y']);tin=paint((.62,.60,.55),.38,.75,wear=.45,k=.8);rd=paint((.50,.06,.035),.42,.3,wear=.4)
grp('Windmill wheel');
for i in range(18):
    a=i/18*2*math.pi+.1;b_=[];M=Matrix.Translation(hub)@Matrix.Rotation(-a,4,'Y')
    v=[M@Vector(q) for q in((-.17,.1,1.5),(.17,-.1,1.5),(.62,-.28,4.7),(-.62,.28,4.7))];o=mesh('bl',v,[(0,1,2,3)],tin if i%6 else rd);m=o.modifiers.new('s','SOLIDIFY');m.thickness=.05
for r_ in(1.7,3.4,4.5):tube([(hub[0]+math.cos(a)*r_,hub[1]+.25,hub[2]+math.sin(a)*r_) for a in np.linspace(0,6.283,49)[:-1]],.06,iron,True)
[tube([(hub[0],hub[1]+.25,hub[2]),(hub[0]+math.cos(a)*4.6,hub[1]+.3,hub[2]+math.sin(a)*4.6)],.05,iron) for a in np.arange(6)*math.pi/3];lathe(hub,[(0,-.3),(.6,-.2),(.7,.1),(.5,.5),(.5,2.6)],iron,24,FACE.inverted())
q=W(rd);q.beam((hub[0],hub[1]+2,hub[2]),(hub[0]+3.2,hub[1]+6,hub[2]+.2),.18);q.done();grp()
t=Tg['Rain barrel'];TT('ph:wine_barrel_01','Rain barrel',m=1.05,foot=-6.0);put('ph:wooden_bucket_01',t['x']+3.4,t['d']-.5,-6.1,w=1.7,h=1.7)
t=Tg['Tire swing'];grp('Tire swing');TT('ph:old_tyre','Tire swing',m=1.05,tilt=('X',90));[tube([(t['x']+s*.5,t['d']+.6,t['y']+1.6),(t['x']+s*.1,t['d']+.2,9.4)],.06,wd) for s in(-1,1)];grp()
t=Tg['Frying pan'];o,s_=proto('pan',0);TT('ph:brass_pan_01','Frying pan',m=1.2,tilt=('X',90));TT('crow','Crow',yaw=-65,m=1.45,foot=13.5)
t=Tg['Frying pan'];
# ---------- the cabin: logs, a porch, lit windows
c=J['BOXES'][0];cx,cd,rot=c['x'],c['d'],c['rot'];Mc=T(cx,cd,0,rot);hw,hd,y0=c['hw'],c['hd'],2.9;lg=wood('bark_brown_02',.55,tint=(1.5,1.15,.85));P=lambda u,v,z:Mc@Vector((u,v,z))
FT=[(Mc.inverted()@Vector((Tg[k]['x'],Tg[k]['d'],0))).x for k in('Screen door','Right window','Dinner triangle')]
ey0=12.0
for i in range(int((16.4-y0)/.86)):
    z=y0+.43+i*.86;k=hw+.5
    for s in(-1,1):tube([P(-k,s*hd,z),P(k,s*hd,z)],.45,lg)
    for s in(-1,1):tube([P(s*hw,-hd-.6,z+.43),P(s*hw,hd+.6,z+.43)],.45,lg)
rf=wood('wood_planks_grey',.35,tint=(.55,.50,.46));v=[P(-hw-1.6,-hd-3.4,15.2),P(hw+1.6,-hd-3.4,15.2),P(hw+1.6,.6,20.4),P(-hw-1.6,.6,20.4),P(hw+1.6,hd+1.6,16.4),P(-hw-1.6,hd+1.6,16.4)]
for f_ in((0,1,2,3),(3,2,4,5)):
    o=mesh('roof',[v[i] for i in f_],[(0,1,2,3)],rf);m=o.modifiers.new('s','SOLIDIFY');m.thickness=.4;m.offset=0
for i in range(17):
    u=-hw-1.4+i*(2*hw+2.8)/16;a,b_=P(u,-hd-3.5,15.5),P(u,.5,20.7);q=W(rf);q.beam(a,b_,1.68,.10);q.done(.02)
mesh('gable',[P(-hw,-hd,15.4),P(-hw,hd,16.2),P(-hw,.6,20.1)],[(0,1,2)],wv)
q=W(wd);q.b.box(Mc@Matrix.Translation((0,-hd-2.0,2.6)),2*hw+1.6,4.2,.4);[q.beam(P(u,-hd-3.7,2.9),P(u,-hd-3.7,15.4),.42) for u in(-hw-.3,-4.6,4.2,hw+.3)];q.beam(P(-hw-1,-hd-3.7,15.0),P(hw+1,-hd-3.7,15.0),.4)
[q.beam(P(a,-hd-3.7,5.3),P(b_,-hd-3.7,5.3),.2) for a,b_ in((4.4,hw+.2),)];[q.beam(P(a,-hd-3.7,3),P(a,-hd-3.7,5.3),.13) for a in np.arange(5,hw,.85)];q.done()
warm=glow('win',(1,.50,.16),5);warm.pass_index=6;point((25.6,54.2,17.6),(1,.72,.45),900,.5);point((29.2,54.5,6.2),(1,.62,.3),700,.4)
def win(u,z,w,h,panes=2,sh=True):
    v=-hd-.55;mesh('g',[P(u-w/2,v,z-h/2),P(u+w/2,v,z-h/2),P(u+w/2,v,z+h/2),P(u-w/2,v,z+h/2)],[(0,1,2,3)],warm);q=W(wd);F=lambda a,b_,c_,d_,t_=.26:q.beam(P(a,v-.1,b_),P(c_,v-.1,d_),t_)
    F(u-w/2-.1,z-h/2,u+w/2+.1,z-h/2);F(u-w/2-.1,z+h/2,u+w/2+.1,z+h/2);F(u-w/2,z-h/2,u-w/2,z+h/2);F(u+w/2,z-h/2,u+w/2,z+h/2);F(u,z-h/2,u,z+h/2,.14);F(u-w/2,z,u+w/2,z,.14);q.done(.02)
    if sh:
        g_=W(paint((.06,.14,.09),.6,wear=.7));[g_.b.box(Mc@Matrix.Translation((u+s*(w/2+1.05),v-.12,z-h/2-.15)),1.7,.16,h+.3) for s in(-1,1)];g_.done(.03)
t=Tg['Screen door'];u=FT[0];mesh('dr',[P(u-2.6,-hd-.5,3),P(u+2.6,-hd-.5,3),P(u+2.6,-hd-.5,11),P(u-2.6,-hd-.5,11)],[(0,1,2,3)],glow('win2',(1,.45,.14),2.4));grp('Screen door');q=W(paint((.10,.22,.13),.55,wear=.7));v=-hd-.75
for a,b_,c_,d_ in((-2.7,3,-2.7,11.2),(2.7,3,2.7,11.2),(-2.7,11,2.7,11),(-2.7,3.3,2.7,3.3),(-2.7,6.6,2.7,6.6),(-2.7,3.3,2.7,6.6)):q.beam(P(u+a,v,b_),P(u+c_,v,d_),.42,.2)
q.done(.03);grp();n=N('mesh');c_=n.n('TexCoord').outputs['Object']
t=Tg['Right window'];grp('Right window');win(FT[1]-.6,13.3,5.0,4.3);put('bear',t['x']-.2,t['d']-1.2,11.6,w=5.2,h=4.4,yaw=-12);grp()
win(-8.8,12.6,4.4,3.8)
t=Tg['Dinner triangle'];x,d,y=t['x'],t['d']-2.6,t['y'];grp('Dinner triangle');tube([(x-1.9,d,y-1.7),(x+1.7,d,y-1.7),(x,d,y+1.6),(x-1.75,d,y-1.35)],.17,flat('steel',(.75,.72,.66),.22,1));tube([(x,d,y+1.6),(x,d+.4,y+2.8)],.05,iron);grp()
TT('rocking','Rocking chair',yaw=30,m=1.25)
b=B();t=Tg['Chimney'];st=bpy.data.materials['stone'];grp('Chimney');q=W(st);x,d=t['x'],t['d']+1.6
for i in range(13):
    for j in range(3):q.box(x-1.35+j*1.35+R.uniform(-.1,.1),d+R.uniform(-.12,.12),13+i*.78,1.3,3.3,.74,R.uniform(-.05,.05))
q.box(x,d,23.1,4.9,4.2,.5);q.done(.12);lathe((x,d,23.6),[(.9,0),(.9,1.4),(.75,1.4)],paint((.35,.12,.06),.8,wear=.3),20);grp()
TT('vane','Weathervane',yaw=0,m=1.35,foot=20.2)
grp('Weathervane');lathe((Tg['Weathervane']['x'],Tg['Weathervane']['d']+1.5,18.5),[(.16,0),(.16,2.4)],iron,10);grp()
for u in(-4.6,4.2):
    p_=P(u,-hd-3.4,13.6);point(p_,(1,.55,.2),420,.25);put('ph:Lantern_01',p_[0],p_[1]-.5,p_[2]-.7,w=1.6,h=1.8)
# ---------- the forest: firs on every slope, kept out of the line to a target
print('trees');fir=variants('fir_sapling_medium');fh=[f.dimensions[2] for f in fir];cnt=0
def tree(x,d,h,y=None,chk=True):
    global cnt
    g=L(x,d) if d<228 else None;y=(g if g is not None else 0) if y is None else y
    if chk and see.hides(x,y-.3,d,h,h*.24):return False
    i=random.randrange(3);inst(fir[i],x,d,y-.25,h/fh[i]);cnt+=1;return True
for x,d,h in((-41,56,9),(-26.6,74,7),(-40,72,8),(-45,70,13),(47,117,12),(28,127,11),(-35,130,18),(-7.5,127,17),(-13,168,16),(17,172,18),(-22,150,20),(24,152,17),(-31,84,6),(52,132,16),(-47,52,15),(-51,60,19),(45,66,17),(41,58,13),(50,74,21),(-44,40,14),(40,40,11),(12,120,10),(-3,122,12)):tree(x,d,h)
for _ in range(2600):
    d=R.uniform(28,226);x=R.uniform(-1,1)*(24+d*.62)
    if cnt>(230 if LITE else 520):break
    if abs(x-3)<15+d*.05 or L.flat(x,d,1.2)>2.6:continue
    if abs(x)<52 and 60<d<135 and R.random()<.85:continue
    tree(x,d,R.uniform(9,24))
for _ in range(450 if LITE else 1500):
    x=R.uniform(-1,1)*430;d=R.uniform(228,520)
    if abs(x)>d*.86:continue
    tree(x,d,R.uniform(16,30),float(hl(np.array(x),np.array(d))),False)
print(cnt,'firs')
# ---------- the undergrowth: ferns, grass, moss stones, fallen wood
fern=variants('fern_02');gr=variants('grass_medium_01');sh=variants('shrub_02');ml=variants('rock_moss_set_01')+variants('rock_moss_set_02');br=variants('dry_branches_medium_01')
def cover(vs,n_,s0,s1,near=(12,140),spread=.62,fl=1.2,hmax=1.2,sink=.05):
    k=0
    for _ in range(n_*6):
        if k>=n_:break
        d=near[0]+(near[1]-near[0])*R.random()**1.5;x=R.uniform(-1,1)*(9+d*spread);y=L(x,d)
        if L.flat(x,d,.7)>fl:continue
        if y<-5.95 or (-4.9<y<-3.9 and abs(x-4)<3.5):continue
        s=R.uniform(s0,s1)
        if see.hides(x,y,d,hmax*s,.6):continue
        inst(random.choice(vs),x,d,y-sink*s,s);k+=1
    return k
q=.4 if LITE else 1
print(cover(fern,int(2600*q),1.0,2.6,(10,110)),cover(gr,int(5200*q),2.6,6.0,(9,90),hmax=.25),cover(sh,int(420*q),.8,1.7,(14,150)),cover(ml,int(420*q),.5,1.5,(9,130),hmax=1.4,sink=.25),cover(br,int(200*q),1.5,3,(10,100),hmax=.3))
for i in range(60): # stones along the water's edge
    d=R.uniform(16,60);s=R.choice([-1,1]);x=2+s*(4+13*max(0,1-abs(d-50)/14)+R.uniform(0,3));y=min(L(x,d),-5.6);k=R.uniform(.5,1.3)
    if not see.hides(x,y,d,1.3*k,1):inst(random.choice(ml),x,d,y-.4*k,k)
if sys.argv[1]=='wide':booth()
finish('backwoods',.55,J['T'])
