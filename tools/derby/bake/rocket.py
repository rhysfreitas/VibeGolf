# Lift-off: a launch complex along a barrier island at sunrise. The pads are the game's own (they move with each player's
# distances), so only their light is baked here (padlit), with the fuel spheres and the rockets, bare and frosted.
from pf import *
random.seed(7);R=np.random.default_rng(7);sc=reset();t0=time.time();GR=-14;RZ=262*YD
LAD=[130*YD,155*YD,190*YD];PR=[11*(a/100)**.74*YD for a in(130,155,190)];SLP=[.12,.17,.22];A_,B_=(LAD[0]+LAD[1])/2,(LAD[1]+LAD[2])/2;C_=min(RZ-26,LAD[2]+PR[2]*1.4+8)
rmp=lambda d,a,b,y0,y1:y0+(y1-y0)*np.clip((d-a)/(b-a),0,1)
def hA(d):
    d=np.asarray(d,float);G=GR;return np.where(d<A_+3,rmp(d,A_-3,A_+3,G,G+3),np.where(d<B_+3,rmp(d,B_-3,B_+3,G+3,G+9),np.where(d<C_+14,rmp(d,C_,C_+14,G+9,G+16),np.where(d<RZ+30,G+16,rmp(d,RZ+30,RZ+68,G+16,G)))))
# ---- sunrise, out over the sea and a little to the right
SA,SE=32,9;world(TEX+'belfast_sunset_puresky.exr',263.7,(1,.84,.78),.155)
v=Vector((math.sin(math.radians(SA))*math.cos(math.radians(SE)),math.cos(math.radians(SA))*math.cos(math.radians(SE)),math.sin(math.radians(SE))));l=bpy.data.lights.new('sun','SUN');l.energy=4.2;l.color=(1,.52,.24);l.angle=.012;o=link(bpy.data.objects.new('sun',l));o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
l=bpy.data.lights.new('fill','SUN');l.energy=1.0;l.color=(.70,.74,1);l.angle=1.2;o=link(bpy.data.objects.new('fill',l));o.rotation_euler=Vector((-.4,-.8,.62)).to_track_quat('Z','Y').to_euler()
# ---- a barrier island: old dune ridges, swales that hold water, a beach and the sea behind
inl=lambda x:ss(150,190,np.abs(x-22))
def land(x,d):
    base=hA(d);nat=GR+1.2*vnoise(x,d,60,3,4)+.5*vnoise(x,d,14,4,3)+2.6*ss(.35,1.1,np.sin((x*.35+d)*.042+1.2*vnoise(x,d,120,5,2)))
    e=ss(96,150,np.abs(x-22));w=np.where(d<RZ+70,e,1.);y=base*(1-w)+(nat+ (base-GR)*(1-ss(120,190,np.abs(x-22))))*w
    lag=np.minimum(np.hypot((x+250)/120,(d-215)/44),np.minimum(np.hypot((x-300)/150,(d-300)/50),np.minimum(np.hypot((x+120)/70,(d-380)/22),np.hypot((x-205)/52,(d-118)/20))))+.20*vnoise(x,d,40,7,4)
    y=y-ss(1.25,.75,lag)*3.4*w;y=y+(-19.5-y)*ss(560,760,d+40*vnoise(x,d,160,9,3));y=y+.10*vnoise(x,d,5,6,3)*(1-.5*(1-w));return y
WL=GR-1.05
class L_:pass
L=L_();L.h=lambda x,d:(lambda q:q if np.ndim(x) else float(q[0]))(land(np.atleast_1d(np.asarray(x,float)),np.atleast_1d(np.asarray(d,float))))
n=N('ground');p=n.pos();sx=n.n('SeparateXYZ');n.l(p,sx.inputs[0]);w=attr(n);g1=n.img(TEX+'sparse_grass_d.jpg',p,.10);g2=n.img(TEX+'aerial_grass_rock_d.jpg',p,.045);sa=n.img(TEX+'coast_sand_01_d.jpg',p,.10);cc=n.img(TEX+'concrete_floor_02_d.jpg',p,.055);cr=n.img(TEX+'cracked_concrete_d.jpg',p,.05)
gr=n.mix(n.ramp(n.noise(.05,7,p,.65),.35,.65),n.mix(1,g1,(.86,.92,.55),'MULTIPLY'),n.mix(1,g2,(.80,.92,.50),'MULTIPLY'));gr=n.mix(n.ramp(n.noise(.02,5,p),.45,.65),gr,n.mix(1,gr,(1.25,1.02,.70),'MULTIPLY'))
c=n.mix(w[0],gr,n.mix(1,sa,(1.02,.94,.82),'MULTIPLY'));con=n.mix(.5,cc,cr);con=n.mix(1,con,n.mix(n.ramp(n.noise(.06,7,p,.65),.35,.7),(.62,.58,.52),(1.0,.96,.88)),'MULTIPLY');c=n.mix(w[1],c,con);wet=w[2];c=n.mix(n.math('MULTIPLY',wet,.55),c,n.mix(1,c,(.35,.33,.30),'MULTIPLY'))
GM=n.bsdf(c,n.math('SUBTRACT',.92,n.math('MULTIPLY',wet,.72)),bump=n.math('ADD',n.math('MULTIPLY',n.noise(.6,8,p,.65),.7),n.math('MULTIPLY',bw(n,g1),.5)),bs=.6,bd=.35)
def wt(x,d,y):
    nx=vnoise(x,d,9,11,4);sand=np.maximum(ss(.30,.95,vnoise(x,d,34,12,4)-.25),ss(1.2,.15,np.abs(y-WL-.35)));sand=np.maximum(sand,ss(500,600,d));crawl=0*x
    for lx in LX:
        a=np.abs(x-lx);crawl=np.maximum(crawl,ss(12.6,12.0,a+.5*nx)*ss(12,18,d)*ss(RZ-10,RZ-24,d)*(1-.78*ss(5.2,4.2,a)*ss(.0,.7,vnoise(x,d,7,13,3)+.6)))
    apron=ss(66,60,np.abs(x-22)-30+2*nx)*ss(RZ-40,RZ-34,d)*ss(RZ+34,RZ+28,d);we=ss(.30,.02,y-WL)+.9*ss(.5,.95,vnoise(x,d,13,14,4)-.35)*np.maximum(crawl,apron);return np.stack([np.clip(sand,0,1),np.clip(np.maximum(crawl,apron),0,1),np.clip(we,0,1)],-1)
polar('g',L,GM,3,980,620,820,66,col=wt,ey=-5.2)
n=N('sea');p=n.pos();SEA=n.bsdf((.035,.065,.085),.07,bump=n.math('ADD',n.noise(1,4,n.scale(p,(.05,.16,.1))),n.math('MULTIPLY',n.noise(1,3,n.scale(p,(.4,1.0,1))),.35)),bs=.35,bd=.6);quad('sea',[(-9000,20,WL),(9000,20,WL),(9000,15000,WL),(-9000,15000,WL)],SEA)
# ---- palmetto, sea oats, scrub
def palmetto(seed,mat):
    rg=np.random.default_rng(seed);v=[];f=[];k=[]
    for i in range(22):
        a=rg.uniform(0,6.28);el=rg.uniform(.35,1.35);ln=rg.uniform(.6,1.0);c=np.array([math.cos(a)*math.cos(el),math.sin(a)*math.cos(el),math.sin(el)])*ln;t=np.array([-math.sin(a),math.cos(a),0]);u=np.cross(c,t);u/=np.linalg.norm(u);dr=c/np.linalg.norm(c);q=rg.uniform(.6,1.2)
        for j in range(17):
            b=(j-8)/8*1.75;e=dr*math.cos(b)+t*math.sin(b);s=np.cross(e,u)*.028;tip=c+e*.52*(1-.25*abs(b)/1.75)-np.array([0,0,.10]);m=c+e*.27;z=len(v);v+=[c,m-s,tip,m+s];f.append((z,z+1,z+2,z+3));k.append((q*rg.uniform(.8,1.15),)*3)
    return (mesh('palm',np.array(v),np.array(f),mat,col=np.array(k)),)
def oats(seed,mat):
    rg=np.random.default_rng(seed);v=[];f=[];k=[]
    for i in range(60):
        x,y=rg.normal(0,.22,2);a=rg.uniform(0,6.28);h=rg.uniform(.5,1.1);l=rg.uniform(.15,.5)*h;p0=np.array([x,y,-.05]);m=p0+np.array([math.cos(a)*l*.3,math.sin(a)*l*.3,h*.6]);e=p0+np.array([math.cos(a)*l,math.sin(a)*l,h]);s=np.array([-math.sin(a),math.cos(a),0])*.014;z=len(v);v+=[p0-s,p0+s,m+s,m-s,e];f+=[(z,z+1,z+2,z+3),(z+3,z+2,z+4,z+4)];k+=[(rg.uniform(.6,1.2),)*3]*2
    return (mesh('oat',np.array(v),[q if q[2]!=q[3] else q[:3] for q in f],mat,col=np.array(k)),)
PMM=leafmat('palm',(.035,.075,.022),(.08,.12,.035),.30);OM=leafmat('oat',(.26,.20,.07),(.36,.29,.12),.4);BM=leafmat('scr',(.030,.055,.018),(.07,.10,.03),.25);PA=[palmetto(i,PMM) for i in range(5)];OA=[oats(i,OM) for i in range(5)]
sh=[broad(i,BM,flat('bk',(.10,.07,.05)),n=5000,ls=.06,flat_=.7) for i in range(3)];hide(PA);hide(OA);hide(sh)
N_=26000;rr=np.exp(R.uniform(math.log(14),math.log(620),N_));aa=R.uniform(-1.05,1.05,N_);X=rr*np.sin(aa);D=rr*np.cos(aa)-5.2;Y=L.h(X,D);W_=wt(X,D,Y);cl=vnoise(X,D,26,21,3);cnt=0
for x,d,y,w_,q in zip(X,D,Y,W_,cl):
    if w_[1]>.05 or y<WL+.35 or d<14 or min(math.hypot(x-lx,d-a)-r_*1.35 for lx in LX for a,r_ in zip(LAD,PR))<0 or min(abs(x-lx) for lx in LX)<14.5 and d<RZ:continue
    inside=abs(x-22)<100 and 20<d<RZ+30
    if d>RZ-36 and d<RZ+34 and abs(x-22)<98:continue
    s=1+rr[0]*0
    if inside:
        if q>-.2:put(random.choice(OA),x,d,y,random.uniform(.7,1.3));cnt+=1
        continue
    u=random.random()
    if q>.35 and u<.55:put(random.choice(PA),x,d,y,random.uniform(1.4,2.6))
    elif q>.7 and u<.72 and d>60:put(random.choice(sh),x,d,y-.6,random.uniform(5,9),sz=.7)
    elif u<.8:put(random.choice(OA),x,d,y,random.uniform(1.0,1.9))
    cnt+=1
print('plants',cnt)
# ---- steel, concrete, paint
CON=texmat('conc','concrete_wall_006',.05,.8,1.25,rough=.85,bs=.4,bd=.12);CON2=texmat('conc2','concrete_floor_worn_001',.06,.7,1.15,rough=.8,bs=.3,bd=.1);REDS=enamel('reds',(.36,.045,.022),.45,.9,(.13,.06,.035),.35,coat=.1);GREY=enamel('greys',(.42,.43,.44),.45,.7,(.2,.13,.09),.35,metal=.2,coat=.1);WHT=enamel('wht',(.78,.76,.72),.30,.45,(.35,.28,.22),.25,coat=.35);BLK=enamel('blk',(.022,.022,.025),.35,.4,(.2,.18,.16),.3);YEL=enamel('yel',(.72,.42,.03),.4,.8,(.2,.12,.06),.35)
STL=brass('stl',(.52,.52,.53),.32,.5);NOZ=brass('noz',(.32,.27,.23),.35,.7);DK=flat('dk',(.02,.02,.022),.8)
# ---- the pads: a tipped concrete disc on a drum, painted, with its sphere, pipes and lamps
def plain(c,w,h):rgb(c,0xd8d5cd);c.paint()
P0=paint('plain',64,64,plain)
for s in range(3): # the light on a pad's painted face, at each stage's lean: read by the game as a picture (pads.webp)
    d,r,sl=LAD[s],PR[s],SLP[s];yc=float(hA(d))+1.4+sl*r;n=96;v=[(0,d,yc+.05)]+[(r*math.cos(a),d+r*math.sin(a),yc+.05+r*math.sin(a)*sl) for a in np.arange(n)*2*math.pi/n]
    with layer(f'pl{s}_z'):
        o=mesh('pad',v,[(0,1+k,1+(k+1)%n) for k in range(n)],picmat(f'pad{s}',P0,.62,0,.9,(.42,.38,.34),scale=.45));l=o.data.uv_layers.new(name='UVMap')
pipe=B();TK=N('tankm');p=TK.pos();fro=TK.ramp(TK.noise(.55,7,p,.6),.45,.62);TK.bsdf(TK.mix(fro,(.74,.73,.70),(.86,.90,.94)),TK.math('ADD',.22,TK.math('MULTIPLY',fro,.55)),bump=fro,bs=.25,bd=.08)
for i,x in enumerate(LX):
    with layer(f'tk{i}_a'): # a fuel sphere on its legs with its pipes, stood where the middle pad's goes; the game puts one beside every pad
        tank=B();leg=B();pp=B();d,r,sl=LAD[1],PR[1],SLP[1];sg=-1 if i%2 else 1;tx=x+sg*(r+6.6);ty=d+2.5;tz=float(hA(ty));q=3.9;sph(tank,(tx,ty,tz+6.6),q,(1,1,1),40,24)
        for a in np.arange(6)*math.pi/3+.3:rod(leg,(tx+3.5*math.cos(a),ty+3.5*math.sin(a),tz-1),(tx+3.55*math.cos(a),ty+3.55*math.sin(a),tz+6.4),.20,n=8);rod(leg,(tx+3.5*math.cos(a),ty+3.5*math.sin(a),tz+.4),(tx+3.5*math.cos(a+math.pi/3),ty+3.5*math.sin(a+math.pi/3),tz+4.6),.09,n=6)
        path(leg,[(tx+q*1.02*math.cos(a),ty+q*1.02*math.sin(a),tz+6.6) for a in np.linspace(0,6.283,41)],.22,n=6);path(leg,[(tx+1.4*math.cos(a),ty+1.4*math.sin(a),tz+10.9) for a in np.linspace(0,6.283,17)],.06,n=6);[rod(leg,(tx+1.4*math.cos(a),ty+1.4*math.sin(a),tz+10.2),(tx+1.4*math.cos(a),ty+1.4*math.sin(a),tz+10.9),.05,n=5) for a in np.arange(6)*math.pi/3]
        for z_,rr_ in((.55,.28),(1.15,.20)):path(pp,[(tx,ty,tz+2.9),(tx,ty-.2,tz+z_+.2),(tx-sg*1.2,ty-.6,tz+z_),(tx-sg*5.6,ty-.8,tz+z_)],rr_,n=10)
        b=B();b.lathe(T(tx,ty,tz+6.6),[(3.93*math.cos(a),3.93*math.sin(a)) for a in np.linspace(-.16,.16,7)],48);smooth(b.obj('bd',enamel(f'bd{i}',COL[i],.35,.3)));smooth(leg.obj('leg',GREY));smooth(pp.obj('pp',WHT),60);smooth(tank.obj('tank',TK.m),80)
    for q in(-1,1):path(pipe,[(x+q*13.6,LAD[0]-12,float(hA(LAD[0]-12))+.5)]+[(x+q*13.6,d,float(hA(d))+.55) for d in(A_-3.5,A_+3.5,B_-3.5,B_+3.5,C_-.5,C_+14.5,RZ-20)]+[(x+q*7,RZ-13,GR+16.5)],.26,n=10)
smooth(pipe.obj('pipe',WHT),60);REDL=Bulbs();WL_=Bulbs();OFFL=Bulbs()
# ---- the rockets, their towers
def skin(c,w,h,i,k): # one stage unrolled: roll pattern, the lane's band, rivets and panel lines
    rgb(c,0xf1eee6);c.paint();r_=random.Random(i*9+k)
    for _ in range(26):rgb(c,r_.choice((0xe4e0d5,0xf8f6f0,0xe9e6dd)),.8);x=r_.randrange(16)*w/16;c.rectangle(x,r_.random()*h,w/16,h*.12);c.fill()
    if k==0:[(rgb(c,0x17171a),c.rectangle(q*w/8,h*.60,w/8,h*.40),c.fill()) for q in range(0,8,2)];rgb(c,0x17171a);c.rectangle(0,h*.17,w,h*.05);c.fill()
    if k==1:[(rgb(c,0x17171a),c.rectangle(q*w/8,h*.05,w/8,h*.22),c.fill()) for q in range(1,8,2)]
    if k==2:rgb(c,0x17171a);c.rectangle(0,h*.86,w,h*.14);c.fill()
    rgb(c,COLH[i]);c.rectangle(0,h*.40,w,h*.13);c.fill();rgb(c,0xf6f2e8);c.select_font_face('DejaVu Sans',0,1);c.set_font_size(h*.115)
    for q in range(4):t=str(i+1);e=c.text_extents(t);c.move_to((q+.5)*w/4-e[2]/2,h*.507);c.show_text(t)
    rgb(c,0x5a564e,.55);c.set_line_width(1.6)
    for q in range(1,12):c.move_to(0,q*h/12);c.line_to(w,q*h/12);c.stroke()
    for q in range(16):c.move_to(q*w/16,0);c.line_to(q*w/16,h);c.stroke()
    for q in range(1,12):
        for z in range(110):c.arc(z*w/110,q*h/12+5,1.5,0,7);c.fill()
def cyl(x,y,z0,r0,r1,h,mat,nn=64,uvs=True):
    v=[];[v.extend([(x+r0*math.cos(a),y+r0*math.sin(a),z0),(x+r1*math.cos(a),y+r1*math.sin(a),z0+h)]) for a in np.linspace(-math.pi/2,1.5*math.pi,nn+1)];o=mesh('cyl',v,[(2*k,2*k+2,2*k+3,2*k+1) for k in range(nn)],mat,True);l=o.data.uv_layers.new(name='UVMap')
    for lp in o.data.loops:q,e=divmod(lp.vertex_index,2);l.data[lp.index].uv=(q/nn,e)
    return o
def lattice(b,x,y,z0,h,w,step,rs=(.42,.22),col=(1,1,1)):
    w/=2;cs=[(-w,-w),(w,-w),(w,w),(-w,w)];[rod(b,(x+a,y+c,z0),(x+a,y+c,z0+h),rs[0],col,6) for a,c in cs];n=max(1,round(h/step));q=h/n
    for k in range(n):
        for j in range(4):
            a,c=cs[j],cs[(j+1)%4];z=z0+k*q;rod(b,(x+a[0],y+a[1],z+q),(x+c[0],y+c[1],z+q),rs[1]*1.1,col,5);f_=(k+j)%2;rod(b,(x+(a if f_ else c)[0],y+(a if f_ else c)[1],z),(x+(c if f_ else a)[0],y+(c if f_ else a)[1],z+q),rs[1],col,5)
TOP=GR+16;SPEC=((5.0,36),(5.0,25),(3.3,18))
def frosty(m): # the same paint under a coat of rime
    m=m.copy();n=N.__new__(N);n.m=m;n.t=m.node_tree;b=n.t.nodes['Principled BSDF'];src=b.inputs['Base Color'].links[0].from_socket;p=n.pos();f=n.ramp(n.math('ADD',n.noise(.30,8,p,.72),n.math('MULTIPLY',n.noise(1.6,4,p),.18)),.46,.66);n.l(n.mix(n.math('MULTIPLY',f,.92),src,(.84,.90,.97)),b.inputs['Base Color']);return m
def rocket(i,x,fr):
    black=B();wh=B();st=B();nz_=B();tw=B();z=RZ;y=TOP+13
    for k,(r,h) in enumerate(SPEC):
        if k==2:cyl(x,z,y,5.0,3.3,5,frosty(FW_) if fr else WHT);y+=5
        nm=f'sk{i}{k}';m=bpy.data.materials.get(nm) or picmat(nm,paint(nm,1400,int(1400*h/(2*math.pi*r)),lambda c,w,h_:skin(c,w,h_,i,k)),.32,0,.12,(.4,.38,.35),scale=.25);cyl(x,z,y,r,r,h,frosty(m) if fr else m)
        for q in(.0,1.0):wh.lathe(T(x,z,y+q*h-.35),[(r,0),(r+.22,.1),(r+.22,.6),(r,.7)],64)
        for a in(math.pi*.18,math.pi*1.62):rod(wh,(x+(r+.22)*math.cos(a),z+(r+.22)*math.sin(a),y+1),(x+(r+.22)*math.cos(a),z+(r+.22)*math.sin(a),y+h-1),.26,n=8)
        if k==0:
            for f_ in range(4):
                a=f_*math.pi/2+math.pi/4;ca,sa_=math.cos(a),math.sin(a);q=len(black.v);pr=[(4.9,-1.5),(9.2,-3.4),(9.2,1.2),(4.9,11.5)]
                for t in(-.22,.22):black.v+=[(x+u*ca-t*sa_,z+u*sa_+t*ca,y+zz) for u,zz in pr]
                black.f+=[(q,q+1,q+2,q+3),(q+7,q+6,q+5,q+4)]+[(q+j,q+4+j,q+4+(j+1)%4,q+(j+1)%4) for j in range(4)];black.c+=[(1,1,1)]*6
            for a,c in((0,0),(-2.7,-2.7),(2.7,-2.7),(-2.7,2.7),(2.7,2.7)):nz_.lathe(T(x+a,z+c,y-4.9),[(1.95,0),(1.8,.6),(1.35,2.4),(.75,4.0),(.6,5.0)],28)
            black.lathe(T(x,z,y-.5),[(.01,0),(4.9,0),(5.05,.5)],48)
        y+=h
    wh.lathe(T(x,z,y),[(3.3,0),(3.3,.4),(1.25,6.2),(1.2,6.6)],48);st.lathe(T(x,z,y+6.6),[(1.1,0),(1.1,3.6),(.75,4.4),(.3,4.8)],24);[rod(tw,(x+.9*math.cos(a),z+.9*math.sin(a),y+10.6),(x+.25*math.cos(a+.6),z+.25*math.sin(a+.6),y+15),.08,n=5) for a in np.arange(6)*math.pi/3];st.lathe(T(x,z,y+14.6),[(.35,0),(.35,5.2),(.55,5.4),(.3,6.4),(.02,7.6)],14)
    smooth(black.obj('blk',BLK),40);smooth(nz_.obj('noz',NOZ));smooth(wh.obj('wh',WHT));smooth(st.obj('st',STL));tw.obj('tw',REDS)
FW_=N('white2');FW_.bsdf(FW_.mix(FW_.noise(.4,5,FW_.pos()),(.78,.76,.72),(.70,.68,.64)),.3);FW_=FW_.m
for i,x in enumerate(LX):
    for t,fr in(('a',0),('f',1)):
        with layer(f'rk{i}_{t}'):rocket(i,x,fr)
tw=B();twg=B();ped=B();black=B();wh=B();st=B();nz_=B()
for i,x in enumerate(LX):
    z=RZ;by=TOP+3;ped.lathe(T(x,z,TOP-1.2),[(27,0),(23.5,4.2),(.01,4.2)],8);ped.box(T(x,z,by),23,23,3)
    black.box(T(x,z-14,TOP-1),9,28,4.3);[ped.box(T(x+a,z+c,by+3),3.2,3.2,7) for a in(-8.6,8.6) for c in(-8.6,8.6)];[tw.box(T(x+a*5.4,z,by+9.4),7,3.4,1.1) for a in(-1,1)]
    y=by+10;spec=((5.0,36),(5.0,25),(3.3,18))
    for k,(r,h) in enumerate(spec):
        if k==2:y+=5
        lm=[(x+10.7,z-5.4,y+h*.18+q*h*.2) for q in range(4)]
        [OFFL.add(*pt,.62) for pt in lm] # lit by the game as the fuel goes in
        ya=y+h*.72;[rod(tw,(x+r+.3,z+q*.9,ya+e*2.0),(x+11.2,z+q*.9,ya+e*2.0),.20,n=6) for q in(-1,1) for e in(0,1)];[rod(tw,(x+r+.3+u*(11-r)/4,z-.9,ya+(u%2)*2),(x+r+.3+(u+1)*(11-r)/4,z-.9,ya+((u+1)%2)*2),.12,n=5) for u in range(4)];path(st,[(x+11,z-1.3,ya+.4),(x+9,z-1.5,ya-1.6),(x+r+1.2,z-1.4,ya-1.2),(x+r+.1,z-1.0,ya+.6)],.26,n=8)
        y+=h
    gx=x+15.6;lattice(tw,gx,z,TOP+2.5,112,9,8)
    for k in range(1,14):zz=TOP+2.5+k*8;tw.box(T(gx,z,zz-.12),10.6,10.6,.28);[path(tw,[(gx+a*5.3,z-5.3,zz+e),(gx+a*5.3,z+5.3,zz+e)],.07,n=4) for a in(-1,1) for e in(.6,1.2)];[path(tw,[(gx-5.3,z+c*5.3,zz+e),(gx+5.3,z+c*5.3,zz+e)],.07,n=4) for c in(-1,1) for e in(.6,1.2)];WL_.add(gx-4.9,z-5.4,zz+2.1,.24);WL_.add(gx+4.9,z-5.4,zz+2.1,.24)
    twg.box(T(gx+1.4,z+1,TOP+3),3.4,3.4,112);tw.box(T(gx,z,TOP+114.5),11,11,.6);tw.box(T(gx,z,TOP+115),4.5,4.5,4);rod(tw,(gx-13,z,TOP+120),(gx+8,z,TOP+120),.55,n=8);[rod(tw,(gx,z,TOP+125),(gx+u,z,TOP+120.4),.12,n=5) for u in(-12,7)];rod(tw,(gx,z,TOP+119),(gx,z,TOP+125.5),.3,n=6);rod(st,(gx-12,z,TOP+120),(gx-12,z,TOP+112),.07,n=5);twg.box(T(gx+7,z,TOP+117.6),2.6,2.4,2.2);rod(st,(gx,z,TOP+125),(gx,z,TOP+141),.14,n=6);REDL.add(gx,z,TOP+141.4,.8)
    pn=B();M=T(x-16,z-25.5,TOP+1.2)@Matrix.Rotation(-.35,4,'X');pn.box(M,9,.5,9);bevel(pn.obj('np',enamel(f'np{i}',COL[i],.35,.4)),.12);text(str(i+1),tuple(M@Vector((0,-.35,4.4))),8.4,WHT,'alfa-slab-one',.06,rot=(math.pi/2-.35,0,0),bev=.02)
    for q in(-1,1): # floodlights, and their beams in the damp air
        fx=x+q*21.5;fz=z-27;st.box(T(fx,fz,TOP),2.6,2.6,1.4);WL_.add(fx,fz-.3,TOP+2.4,.9)
smooth(ped.obj('ped',CON),40);smooth(black.obj('blk',BLK),40);smooth(st.obj('st',STL));tw.obj('tw',REDS);twg.obj('twg',GREY)
b=B();[lattice(b,x,RZ+44,TOP-6,158,4.5,9,(.32,.15)) for x in(-100,-22,66,146)];b.obj('light',GREY);[REDL.add(x,RZ+44,TOP+153,.9) for x in(-100,-22,66,146)]
# ---- the site beyond: the assembly building, a water tower, dishes, camera mounds, the gate sign
b=B();ab=T(-300,520,GR);b.box(ab,150,110,122);b.box(ab@Matrix.Translation((100,10,0)),70,90,54);b.box(ab@Matrix.Translation((-20,-62,0)),60,20,24);b.obj('vab',texmat('vab','beige_wall_001',.02,.5,1.1,(.62,.60,.56),.6,rough=.8));g=B();[g.box(ab@Matrix.Translation((-48+k*32,-55.4,6)),20,1.2,100,(.30,.32,.35)) for k in range(4)];[g.box(ab@Matrix.Translation((-48+k*32,-56.0,6+q*12.5)),20,.6,.7,(.5,.5,.5)) for k in range(4) for q in range(8)];g.box(ab@Matrix.Translation((0,-55.4,112)),148,1,5,(.10,.16,.34));g.obj('vd',vcmat('vd',.5,.2))
b=B();wx,wd=196,350;b.lathe(T(wx,wd,GR+50),[(.01,-1),(4,0),(10,3.5),(12.5,9),(12.5,11),(10,16),(4,19.6),(.01,20.6)],40);b.lathe(T(wx,wd,GR),[(2.6,-2),(1.7,6),(1.6,50)],24);smooth(b.obj('wt',WHT));b=B();[rod(b,(wx+13*math.cos(a),wd+13*math.sin(a),GR-2),(wx+11.5*math.cos(a),wd+11.5*math.sin(a),GR+59),.55,n=8) for a in np.arange(6)*math.pi/3];[path(b,[(wx+12.4*math.cos(a),wd+12.4*math.sin(a),GR+q) for a in np.linspace(0,6.283,33)],.25,n=6) for q in(20,40)];b.obj('wl',GREY);REDL.add(wx,wd,GR+72,.9)
def dish(x,d,y,r,az,el):
    b=B();M=T(x,d,y+r*1.05,az)@Matrix.Rotation(math.pi/2-el,4,'X');b.lathe(M,[(r*math.sin(a),r*.9*(1-math.cos(a))) for a in np.linspace(0.01,1.05,16)],48);o=b.obj('dish',WHT);o.modifiers.new('s','SOLIDIFY').thickness=r*.03;smooth(o,80);b=B();[rod(b,tuple(M@Vector((r*.82*math.cos(a),r*.82*math.sin(a),r*.42))),tuple(M@Vector((0,0,r*.95))),r*.018,n=6) for a in np.arange(3)*2.094];b.lathe(M@Matrix.Translation((0,0,r*.92)),[(.01,0),(r*.07,0),(r*.07,r*.14),(.01,r*.14)],16);b.lathe(T(x,d,y-r*.2),[(r*.34,0),(r*.24,r*.5),(r*.18,r*1.1)],20);smooth(b.obj('dl',GREY))
dish(-132,150,L.h(-132,150),7,-2.3+math.pi,.75);dish(-158,176,L.h(-158,176),9,-2.3+math.pi,.75)
# ---- your end: the blockhouse roof
b=B();b.box(T(22,-6.2,GR-1),230,16.4,-GR+.86);b.obj('bh',CON);b=B();b.box(T(22,-6.2,-.16),229.6,16,.14);b.obj('roof',texmat('roof','concrete_floor_02',.16,.7,1.1,rough=.85,bs=.4,bd=.02))
def hz(c,w,h):
    rgb(c,0xe9b92c);c.paint();rgb(c,0x1a191b)
    for k in range(-2,42):c.move_to(k*w/40,h);c.line_to((k+.5)*w/40,h);c.line_to((k+1)*w/40,0);c.line_to((k+.5)*w/40,0);c.close_path();c.fill()
HZ=picmat('hz',paint('hz',4000,100,hz),.5,wear=.9,under=(.33,.31,.28),scale=1.8);[quad('hz',[(x0,1.55,.0+z),(x0+16,1.55,z),(x0+16,1.55+a,z+c),(x0,1.55+a,z+c)],HZ) for x0 in(-24,-8,8) for z,a,c in((-.02,0,.12),(.10,.36,0))];b=B();b.box(T(0,1.76,-.3),48,.36,.395);b.obj('par',CON2)
n=N('pad');p=n.pos();a=n.img(TEX+'rough_linen_d.jpg',p,1.6);b=B();b.box(T(0,-.2,-.03),3,3.4,.06);bevel(b.obj('padm',n.bsdf(n.mix(1,a,(.05,.30,.09),'MULTIPLY'),.95,bump=bw(n,a),bs=.6,bd=.01)),.02);b=B();[b.box(T(s*1.58,-.2,-.03),.13,3.55,.085) for s in(-1,1)];[b.box(T(0,-.2+s*1.72,-.03),3.28,.13,.085) for s in(-1,1)];bevel(b.obj('padrim',GREY),.02)
TH=B();M=T(5.75,1.05,-.02,-.35)@Matrix.Scale(.72,4) # a tracking telescope on its tripod
for a in(.5,2.6,4.7):rod(TH,tuple(M@Vector((.52*math.cos(a),.52*math.sin(a),0))),tuple(M@Vector((.06*math.cos(a),.06*math.sin(a),.98))),.030,n=8)
TH.lathe(M@Matrix.Translation((0,0,.95)),[(.10,0),(.12,.05),(.12,.12),(.06,.16),(.06,.24)],20);G=M@Matrix.Translation((0,-.05,1.27))@Matrix.Rotation(math.radians(-74),4,'X');TH.lathe(G,[(.01,-.42),(.045,-.42),(.05,-.30),(.075,-.26),(.085,-.1),(.085,.45),(.11,.50),(.115,.74),(.10,.75),(.095,.70),(.01,.68)],28);smooth(TH.obj('scope',WHT))
b=B();sph(b,(0,0,.0427),.0427,(1,1,1));smooth(b.obj('ball',flat('ball',(.85,.85,.85),.2)))
# ---- the floodlights' beams, the lamps
bm=N('beam');e=bm.n('Emission');e.inputs[0].default_value=(1,.90,.72,1);tr=bm.n('BsdfTransparent');ad=bm.n('AddShader');at=bm.n('Attribute');at.attribute_name='w';lw=bm.n('LayerWeight');lw.inputs[0].default_value=.5;bm.l(bm.math('MULTIPLY',bm.math('MULTIPLY',at.outputs[0],bm.math('POWER',bm.math('SUBTRACT',1,lw.outputs['Facing']),2.2)),.10),e.inputs[1]);bm.l(tr.outputs[0],ad.inputs[0]);bm.l(e.outputs[0],ad.inputs[1]);bm.l(ad.outputs[0],bm.out.inputs[0])
for x in LX:
    for q in(-1,1):
        a,c=Vector((x+q*21.5,RZ-27,TOP+2.4)),Vector((x+q*1,RZ+6,TOP+170));zz=(c-a).normalized();u=zz.orthogonal().normalized();w_=zz.cross(u);v=[];cl_=[]
        for t in(0,.33,.66,1):
            for k in range(33):an=k*2*math.pi/32;r=.9+t*8;v.append(a+(c-a)*t+(u*math.cos(an)+w_*math.sin(an))*r);cl_.append((1-t)**1.3*.6)
        o=mesh('beam',v,[(j*33+k,j*33+k+1,(j+1)*33+k+1,(j+1)*33+k) for j in range(3) for k in range(32)],bm.m,True);cc_=np.ones((len(v),4),np.float32);cc_[:,:3]=np.array(cl_)[:,None];A=o.data.attributes.new('w','FLOAT_COLOR','POINT');A.data.foreach_set('color',cc_.ravel());o.visible_shadow=False
        spot(a,(x,RZ,TOP+60),(1,.88,.70),620000,24,1).visible_glossy=False
OFFL.obj('offl',(.05,.05,.05),.3);REDL.obj('redl',(1,.05,.03),14,4);WL_.obj('wl_',(1,.80,.52),10)
print('built',round(time.time()-t0),flush=True)
SEA.pass_index=2
bake('rocket',tuple(f'rk{i}_a' for i in range(4)),1.8,-.05)
if 'w' not in sys.argv and (not any(q.startswith('only=') for q in sys.argv) or 'only=padlit' in sys.argv): # square on to each pad's face
    for s in range(3):
        c=bpy.data.cameras.new('o');c.type='ORTHO';c.ortho_scale=2*PR[s]*math.hypot(1,SLP[s]);o=link(bpy.data.objects.new('o',c));nn=Vector((0,-SLP[s],1)).normalized();p=Vector((0,LAD[s],float(hA(LAD[s]))+1.4+SLP[s]*PR[s]));o.location=p+nn*40;o.rotation_euler=(-math.atan(-SLP[s]),0,0);bpy.context.scene.camera=o
        for k,v in LAY.items():
            for q in v:q.hide_render=q.visible_camera=False;q.hide_render=k!=f'pl{s}_z';q.visible_camera=k==f'pl{s}_z'
        r=sc.render;r.use_border=False;r.film_transparent=True;r.resolution_x=r.resolution_y=640;sc.cycles.samples=96;bpy.ops.render.render();i=r.image_settings;i.file_format='PNG';i.color_mode='RGBA';bpy.data.images['Render Result'].save_render(OUT+f'bake/padlit{s}.png')
