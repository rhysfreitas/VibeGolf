from gal import *
LITE='lite' in sys.argv
random.seed(5);R=np.random.default_rng(5);sc=reset();J,Tg=data('oldwest');L=Land('oldwest');see=Sight(J['T']);TT=lambda k,nm,**q:at(Tg,k,nm,**q)
# ---------- a hot, high desert sun over your left shoulder
world(TEX+'kloofendal_43d_clear_puresky.exr',60,(1,.97,.93),.75);sky(.80,(.98,.97,1.0))
s=bpy.data.lights.new('sun','SUN');s.energy=5.2;s.color=(1,.88,.70);s.angle=.012;o=link(bpy.data.objects.new('sun',s));o.rotation_euler=Vector((.62,.80,-.86)).to_track_quat('-Z','Y').to_euler()
# ---------- red beds and white beds, a river's old floor turned to stone, cut by a wash
n=N('stone');p=n.pos();b=n.img(TX('cliff_side'),p,.075);a=n.img(TX('rock_boulder_dry'),p,.13);z=n.n('SeparateXYZ');n.l(p,z.inputs[0]);nz=n.n('SeparateXYZ');n.l(n.n('NewGeometry').outputs['Normal'],nz.inputs[0])
bd=n.noise(1,5,n.scale(p,(.012,.012,.30)),.62);cr=n.n('ValToRGB');n.l(bd,cr.inputs[0]);e=cr.color_ramp.elements;e[0].position=.30;e[0].color=(.27,.105,.055,1);e[1].position=.72;e[1].color=(.62,.40,.24,1)
for ps,c in((.40,(.38,.155,.08)),(.47,(.46,.215,.115)),(.52,(.70,.47,.30)),(.56,(.42,.18,.09)),(.64,(.50,.26,.14))):q=e.new(ps);q.color=(*c,1)
fine=n.noise(1,3,n.scale(p,(.05,.05,1.6)),.6);st=n.mix(1,cr.outputs[0],n.mix(n.ramp(fine,.35,.65),(.70,.66,.62),(1.22,1.18,1.12)),'MULTIPLY');st=n.mix(.55,st,n.mix(1,n.mix(.5,b,(.5,.5,.5)),(1.9,1.8,1.7),'MULTIPLY'),'MULTIPLY')
vr=n.ramp(n.noise(1,5,n.scale(p,(.45,.45,.045)),.6),.56,.72);st=n.mix(n.math('MULTIPLY',vr,.5),st,(.10,.045,.03))
sd=n.img(TX('red_sand'),p,.10);dr=n.img(TX('dry_ground_rocks'),p,.09);dust=n.mix(n.ramp(n.noise(.10,6,p,.6),.40,.62),n.mix(1,n.mix(.35,sd,(.55,.36,.20)),(1.25,1.05,.9),'MULTIPLY'),n.mix(1,dr,(1.25,.95,.68),'MULTIPLY'))
up=n.ramp(n.math('ADD',nz.outputs[2],n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.8,6,p),.5),.7)),.68,.84)
MT=n.bsdf(n.mix(up,st,dust),.92,bump=n.math('ADD',n.math('MULTIPLY',n.noise(1.5,8,p,.65),.8),n.math('MULTIPLY',b,.5)),bs=.6,bd=.35);rock('oldwest',MT)
def hf(nm,x0,x1,d0,d1,nx,nd,fn,mat):
    X,D=np.meshgrid(np.linspace(x0,x1,nx),np.linspace(d0,d1,nd),indexing='ij');Z=fn(X,D);i=np.arange(nx*nd).reshape(nx,nd);f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);return mesh(nm,np.stack([X,D,Z],-1).reshape(-1,3),f,mat,True)
def ns(X,D,sc_,seed):
    r=np.random.default_rng(seed);o=0
    for k in range(5):a=r.uniform(0,6.28,6);f=(2**k)/sc_;o=o+sum(np.sin((X*np.cos(q)+D*np.sin(q))*f*6.28*(.7+.1*j)+q*9) for j,q in enumerate(a))/6*.55**k
    return o
def mesas(X,D): # the same beds left standing: flat tops, a cliff, a skirt of scree
    Z=2+(D-228)*.012+3*ns(X,D,240,4)
    for x,d,r,h,q in((-260,560,120,110,1),(60,900,95,120,2),(330,760,130,105,3),(190,1500,190,190,4),(-130,1350,150,170,5),(620,1250,230,170,6),(-620,1000,240,180,7),(150,520,26,62,8),(440,520,60,70,9),(20,1900,260,210,10)):
        rr=np.hypot(X-x,D-d)*(1+.16*ns(X,D,r*1.5,q+20)+.05*ns(X,D,r*.35,q+40));t=np.clip((r-rr)/(r*.10),0,1);sk=np.clip(1-(rr-r)/(r*.95),0,1)
        Z=np.maximum(Z,2+h*(.40*sk**1.6+.36*t+.24*np.clip((r*.80-rr)/(r*.06),0,1)))
    return Z
n=N('mesa');p=n.pos();z=n.n('SeparateXYZ');n.l(p,z.inputs[0]);bb=n.noise(1,5,n.scale(p,(.0015,.0015,.045)),.6);nz=n.n('SeparateXYZ');n.l(n.n('NewGeometry').outputs['Normal'],nz.inputs[0])
c=n.mix(n.ramp(bb,.35,.65),(.36,.12,.055),(.58,.31,.17));c=n.mix(n.ramp(nz.outputs[2],.75,.92),c,n.mix(n.ramp(n.noise(.03,7,p,.7),.4,.6),(.50,.30,.17),(.36,.27,.14)));FM=n.bsdf(c,1,bump=n.noise(.12,7,p,.7),bs=.8,bd=4)
stp=lambda e0,e1,x:(lambda q:q*q*(3-2*q))(np.clip((x-e0)/(e1-e0),0,1));flt=lambda X,D:np.where(X>96,-2.4+np.clip(X-98,0,300)*.025+1.2*ns(X,D,120,4),-7)
ZP=lambda X,D:(lambda k:flt(X,D)*(1-k)+mesas(X,D)*k)(stp(150,250,D))
hf('plain',-1100,1100,225,2400,560,480,ZP,FM);hf('near',96,1100,-10,227,300,80,ZP,FM)
# ---------- timber and iron
wd=wood('weathered_planks',.5,tint=(1.15,1.0,.86));wv=wood('weathered_planks',.42,True,tint=(1.15,1.0,.86));gy=wood('wood_planks_grey',.45,tint=(1.0,.92,.82));dk=wood('dark_wooden_planks',.5,tint=(1.6,1.4,1.2));iron=flat('ironp',(.05,.045,.04),.5,.9);rust=paint((.30,.12,.05),.8,.3,wear=.6);tin=wood('rusty_corrugated_iron',.4);bk=flat('black',(.004,.003,.003),1)
P0=lambda nm:(Tg[nm]['x'],Tg[nm]['d'],Tg[nm]['y'],Tg[nm]['y']-Tg[nm]['h']/2)
# the mine, ledge by ledge
x,d,y,f=P0('Ore bin');grp('Ore bin');q=W(wv);[q.box(x-2.5+i*.72,d+.5,f+1.3,.68,.2,3.0+.1*(i%2)) for i in range(8)];q.box(x-2.7,d+2,f+1.3,.3,3,3);q.box(x+2.7,d+2,f+1.3,.3,3,3);q.done(.03);q=W(dk);[q.beam((x+s*2.6,d+dd,f-.4),(x+s*2.6,d+dd,f+4.5),.34) for s in(-1,1) for dd in(.4,3.2)];[q.box(x,d+.3,f+h_,5.8,.24,.3) for h_ in(1.4,3.9)];q.box(x,d+.35,f+.3,2.2,.2,1.2);q.done(.04)
[put('ph:namaqualand_boulder_0%d'%random.choice((2,3,5)),x+R.uniform(-2,2),d+.6+R.uniform(0,1.4),f+3.7,w=1.7,h=1.3,rot=R.uniform(0,360)) for _ in range(9)];grp()
recolor(TT('mule','Pack mule',yaw=-50,m=1.4,foot=-3.7),.5,1,.5,mul=(1,.62,.36));bpy.context.view_layer.update();[recolor(o,.5,1,1) for o in[]];x,d,y,f=P0('Pack mule')
TT('tnt','Dynamite crate',yaw=-22,m=1.15)
x,d,y,f=P0('Lower adit');grp('Lower adit');lathe((x,d+.3,f+1.7),[(0,0),(2.3,0),(2.35,-.1)],bk,30,FACE);mesh('ab',[(x-2,d+.28,f),(x+2,d+.28,f),(x+2,d+.28,f+2),(x-2,d+.28,f+2)],[(0,1,2,3)],bk);q=W(dk);[q.beam((x+s*2.2,d,f-.3),(x+s*1.95,d,f+3.6),.5) for s in(-1,1)];q.box(x,d,f+3.5,5.4,.55,.55);[q.box(x,d-.6-i*.9,f+.02,2.6,.3,.14) for i in range(3)];q.done(.04);grp();point((x,d+.1,f+2.6),(1,.5,.15),60,.2)
c=J['BOXES'][2];put('westhouse',c['x']-1.0,c['d']-3.6,6.9,w=2*c['hw']+1.0,h=7.4,yaw=0);x,d,y,f=P0('Assay shack door');grp('Assay shack door')
q=W(wv);[q.box(x-1.35+i*.55,d+.2,f,.5,.16,4.0) for i in range(6)];q.done(.02);q=W(dk);[q.box(x,d+.05,f+h_,3.3,.14,.3) for h_ in(.5,3.2)];q.beam((x-1.4,d+.05,f+.7),(x+1.4,d+.05,f+3.3),.26);[q.box(x+s*1.75,d+.1,f,.3,.3,4.3) for s in(-1,1)];q.box(x,d+.1,f+4.2,3.9,.34,.32);q.done(.03);grp()
x,d,y,f=P0('Ore chute');grp('Ore chute');q=W(wv);a,b_=Vector((x+2.9,d+3.2,y+3.6)),Vector((x-4.0,d-6.5,-.2));e=(b_-a).normalized();sd_=Vector((0,0,1)).cross(e).normalized();[q.beam(a+sd_*k,b_+sd_*k,.5,.14) for k in np.linspace(-.9,.9,5)];q.done(.02);q=W(dk);[q.beam(a+sd_*k+Vector((0,0,.4)),b_+sd_*k+Vector((0,0,.4)),.18,.8) for k in(-1.15,1.15)]
for t_ in(.12,.42,.72):c_=a+(b_-a)*t_;g=max(L(c_.x,c_.y),-6);[q.beam(c_+sd_*k,(c_.x+sd_.x*k,c_.y+sd_.y*k,min(g,c_.z)-.4),.3) for k in(-1,1)]
q.done(.03);[put('ph:namaqualand_boulder_03',*(a+(b_-a)*u)[:2],(a+(b_-a)*u).z+.1,w=1.0,h=.9,rot=R.uniform(0,360)) for u in(.05,.13,.2,.33,.45)];grp()
x,d,y,f=P0('Hoist bucket');TT('bucket','Hoist bucket',m=1.0,yaw=20);tube([(x,d+1.6,y+1.8),(x,d+3.5,31)],.07,iron)
x,d,y,f=P0('Tunnel lantern');lathe((x,d+1.2,f+2.4),[(0,0),(3.2,0),(3.3,-.1)],bk,30,FACE);mesh('ab',[(x-3,d+1.18,f-.5),(x+3,d+1.18,f-.5),(x+3,d+1.18,f+2.4),(x-3,d+1.18,f+2.4)],[(0,1,2,3)],bk);q=W(dk);[q.beam((x+s*3.1,d+.9,f-.6),(x+s*2.8,d+.9,f+5),.55) for s in(-1,1)];q.box(x,d+.9,f+4.8,7.2,.6,.6);q.done(.04);TT('ph:Lantern_01','Tunnel lantern',m=1.0);point((x,d+.5,y),(1,.55,.18),120,.15)
# the headframe
x,d,y,f=P0('Headframe wheel');b=W(wood('wood_planks_grey',.4,True,tint=(1.0,.9,.78)));g=21.3
for s in(-1,1):b.beam((x+s*3.4,d+1.4,g-1),(x+s*1.6,d+1.4,y+1.2),.55);b.beam((x+s*3.4,d+9,g-1),(x+s*1.7,d+2,y+1.2),.5);b.beam((x+s*3.0,d+1.4,g+1.8),(x-s*2.4,d+1.4,g+4.6),.24);b.beam((x+s*3.4,d+5.5,g+2),(x+s*2.4,d+1.4,y-1),.24)
b.box(x,d+1.4,y+1.1,5.2,.6,.6);b.box(x,d+1.4,g+1.6,6.6,.4,.4);b.done(.05);w=3.3;hb=(x,d+.7,y+.2);grp('Headframe wheel')
for r_ in(w,w-.35):tube([(hb[0]+math.cos(a)*r_,hb[1],hb[2]+math.sin(a)*r_) for a in np.linspace(0,6.283,65)[:-1]],.15,rust,True)
[tube([(hb[0]+math.cos(a)*.3,hb[1],hb[2]+math.sin(a)*.3),(hb[0]+math.cos(a)*w,hb[1],hb[2]+math.sin(a)*w)],.085,rust) for a in np.arange(12)*math.pi/6];lathe(hb,[(0,-.35),(.45,-.3),(.5,.4),(0,.4)],iron,20,FACE);grp()
x,d,y,f=P0('Town flag');grp('Town flag');tube([(x-1.9,d+.8,f-.5),(x-1.9,d+.8,y+4.8)],.12,wd)
import bmesh
def flag(x,d,y,w,h):
    n=N('flag');u=n.n('TexCoord').outputs['Object'];sp=n.n('SeparateXYZ');n.l(u,sp.inputs[0]);k=n.math('GREATER_THAN',n.math('FRACT',n.math('MULTIPLY',sp.outputs[2],1.2)),.5);m=n.bsdf(n.mix(k,(.50,.05,.04),(.78,.70,.56)),.9)
    X,Z=np.meshgrid(np.linspace(0,w,30),np.linspace(0,h,18),indexing='ij');Y=.32*np.sin(X*1.9+Z*.4)*(X/w)**.6;i=np.arange(30*18).reshape(30,18);fc=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);mesh('flag',np.stack([x+X,d+Y,y+Z-.12*X],-1).reshape(-1,3),fc,m,True)
flag(x-1.8,d+.8,y-1.5,4.4,3.0);grp()
TT('vulture','Vulture',yaw=-15,m=1.4)
# ---------- the trestle and its train
Tr=J['TRESTLE'];A_,B_=Vector(Tr['a']),Vector(Tr['b']);dv=lambda f:Vector((A_.x+(B_.x-A_.x)*f,A_.z+(B_.z-A_.z)*f,A_.y+(B_.y-A_.y)*f+(Tr['rise']*f/Tr['from'] if f<0 else 0)))
e=(dv(1)-dv(0)).normalized();sd_=Vector((0,0,1)).cross(e).normalized();b=W(dk);r=W(iron)
for f0,f1 in((-1.0,0),(0,.99)):
    for k in(-1.2,1.2):b.beam(dv(f0)+sd_*k-Vector((0,0,.65)),dv(f1)+sd_*k-Vector((0,0,.65)),.42,.6);r.beam(dv(f0)+sd_*k*.72+Vector((0,0,.06)),dv(f1)+sd_*k*.72+Vector((0,0,.06)),.13,.17)
for f_ in np.arange(-1.0,.985,.0135):p_=dv(f_)-Vector((0,0,.22));b.beam(p_-sd_*1.75,p_+sd_*1.75,.34,.2)
b.done(.03);r.done(.01);b=W(wood('wood_planks_grey',.4,True,tint=(.95,.82,.68)))
for f_ in(.0,.17,.33,.50,.665,.80):
    p_=dv(f_)-Vector((0,0,.95));H=p_.z;fs=[]
    for k in(-1,1):
        for u,v in((1.25,3.4),):
            top_=p_+sd_*k*u;gx,gyy=p_.x+sd_.x*k*v,p_.y+sd_.y*k*v;g=max(L(gx,gyy),-6.2)
            if g>H-1:continue
            fs.append((top_,Vector((gx,gyy,g-.4))));b.beam(top_,(gx,gyy,g-.4),.40)
    b.beam(p_-sd_*1.7,p_+sd_*1.7,.5)
    if len(fs)==2:
        nl=max(1,int((H-min(fs[0][1].z,fs[1][1].z))/6))
        for i in range(nl):
            q=lambda j,u:fs[j][0]+(fs[j][1]-fs[j][0])*u;u0,u1=i/nl,(i+1)/nl;b.beam(q(0,u0),q(1,u1),.14);b.beam(q(1,u0),q(0,u1),.14)
            if i:b.beam(q(0,u0),q(1,u0),.3)
b.done(.04)
MV={'Ore cart 1':(-5,21.5,76)};t=Tg['Ore cart 1'];x,y,d=MV['Ore cart 1'];grp('Ore cart 1') # one picture for all four; its foot on the rail at y
put('cart',x,d-1.4,y-.25,w=t['w']*1.0,h=t['h']*1.0);[put('ph:namaqualand_boulder_0%d'%random.choice((2,3,5)),x+R.uniform(-1.2,1.2),d+R.uniform(-.8,.6),y+t['h']*.68,w=1.5,h=1.2,rot=R.uniform(0,360)) for _ in range(8)];grp()
p_=dv(.93);q=W(wv);[q.box(p_.x-3+i*.9,p_.y-2.4,p_.z-.4,.86,.22,6.4) for i in range(8)];q.done(.02);mesh('shed',[(p_.x-4.2,p_.y-3.4,p_.z+5.6),(p_.x+4.6,p_.y-3.4,p_.z+5.6),(p_.x+4.6,p_.y+4,p_.z+7.6),(p_.x-4.2,p_.y+4,p_.z+7.6)],[(0,1,2,3)],tin);mesh('sh2',[(p_.x-3.5,p_.y-2.3,p_.z),(p_.x-3.5,p_.y+3,p_.z),(p_.x-3.5,p_.y+3,p_.z+7),(p_.x-3.5,p_.y-2.3,p_.z+6)],[(0,1,2,3)],bk)
# ---------- the corral and the range
recolor(TT('cactus','Cactus',m=1.6,foot=-6.2,keep=lambda o:'cactus_4' in o.name),.5,.8,.7);TT('coach','Stagecoach',yaw=12,m=2.3,foot=-6.75);TT('detonator','Dynamite plunger',yaw=-20,m=1.45,foot=-6.3)
x,d,y,f=P0('Dynamite plunger');tube([(x-1,d+.8,-5.9),(x-6,d+8,-6.3),(-9,48,-6.1),(-15,54,1)],.05,iron)
TT('tumble','Tumbleweed',m=1.25,foot=-6.0);TT('steer','Longhorn steer',yaw=-55,m=1.5,foot=-6.7)
x,d,y,f=P0('Longhorn steer')
TT('well','Town well',yaw=-15,m=1.2,foot=-4.0);TT('wagon','Hay wagon',yaw=65,m=1.25,foot=-4.0)
x,d,y,f=P0('Hay wagon');grp('Hay wagon');hay=N('hay');c_=hay.n('TexCoord').outputs['Object'];hm=hay.bsdf(hay.mix(hay.noise(1.6,6,hay.scale(c_,(1,1,3))),(.42,.27,.08),(.80,.60,.25)),1,bump=hay.noise(7,5,hay.scale(c_,(1,1,2.5))),bs=1,bd=.25)
v=[];X,Z=np.meshgrid(np.linspace(-1,1,40),np.linspace(-1,1,24),indexing='ij');Y=np.sqrt(np.clip(1-(X**4+Z**4)*.95,0,1))*(1.9+.3*np.sin(X*9+Z*5)+.2*np.sin(X*17-Z*11));i=np.arange(960).reshape(40,24);mesh('hay',np.stack([x+X*3.0,d+2.2+Z*1.6,f+2.0+Y],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4),hm,True)
n_=26000 if not LITE else 9000;u=R.uniform(-1,1,n_);w_=R.uniform(-1,1,n_);yy=np.sqrt(np.clip(1-(u**4+w_**4)*.95,0,1))*2.0;a=R.uniform(0,6.28,n_);e_=R.uniform(-.3,1.1,n_);l=R.uniform(.2,.6,n_);p_=np.stack([x+u*3.05,d+2.2+w_*1.65,f+2+yy*R.uniform(.85,1.02,n_)],1);dvv=np.stack([np.cos(a)*np.cos(e_),np.sin(a)*np.cos(e_),np.sin(e_)],1)*l[:,None];s_=np.stack([-np.sin(a),np.cos(a),0*a],1)*.022;mesh('straw',np.stack([p_-s_,p_+s_,p_+dvv],1).reshape(-1,3),np.arange(3*n_).reshape(n_,3),hm);grp()
q=W(gy) # the corral's fence
for i in range(11):
    x_=-16+i*2.6
    if x_<9:q.beam((x_,43+abs(i-5)*.2,-6.6),(x_+R.uniform(-.1,.1),43+abs(i-5)*.2,-4.4),.24);
    if x_<7:[q.beam((x_-.2,42.8+abs(i-5)*.2,h_+R.uniform(-.08,.08)),(x_+2.8,42.8+abs(i-4)*.2,h_+R.uniform(-.08,.08)),.15) for h_ in(-5.7,-4.9)]
q.done(.03)
# ---------- the saloon: a tall false front, a balcony, a porch
c=J['BOXES'][0];ff=J['BOXES'][1];Mc=T(ff['x'],ff['d'],0,-ff['rot']*-1);rot=c['rot'];Mc=T(ff['x'],ff['d'],0,rot);hw=ff['hw'];y0=2.9;P=lambda u,v,z:Mc@Vector((u,v,z));pk=wood('distressed_painted_planks',.45,tint=(1.0,.62,.42));tr=paint((.78,.70,.55),.6,wear=.8);gn=paint((.09,.22,.19),.55,wear=.7)
q=W(pk);nb=int((22.6-y0)/.5)
for i in range(nb):
    z=y0+i*.5;k=hw if z<19.2 else hw*.62 if z<21.6 else hw*.40
    q.b.box(Mc@Matrix.Translation((0,.1,z)),2*k,.32,.47)
q.done(.03);q=W(pk);q.b.box(Mc@Matrix.Translation((0,5.2,y0)),2*hw-1,9.4,14.4);q.done()
q=W(tr);[q.b.box(Mc@Matrix.Translation((s*hw,-.1,y0)),.5,.55,16.4) for s in(-1,1)];[q.b.box(Mc@Matrix.Translation((u,-.15,z)),w,.8,.55) for u,z,w in((0,22.7,hw*.8+1.0),(-hw*.81,19.2,hw*.40),(hw*.81,19.2,hw*.40),(-hw*.51,21.5,hw*.24),(hw*.51,21.5,hw*.24))];q.done(.05)
q=W(wd);q.b.box(Mc@Matrix.Translation((0,-2.6,2.55)),2*hw+1.5,5.4,.4);q.b.box(Mc@Matrix.Translation((0,-2.4,10.7)),2*hw+1.0,4.9,.34);q.done(.03)
q=W(tr);us=np.linspace(-hw,hw,6)
for u in us:q.beam(P(u,-4.6,2.9),P(u,-4.6,10.8),.36);q.beam(P(u,-4.6,11),P(u,-4.6,12.9),.26)
[q.beam(P(-hw-.3,-4.6,z),P(hw+.3,-4.6,z),w) for z,w in((10.5,.34),(12.8,.2),(11.35,.16))];[q.beam(P(u,-4.6,11.4),P(u,-4.6,12.8),.09) for u in np.arange(-hw,hw,.62)];q.done(.02)
gl=N('glass');gm=gl.bsdf((.03,.04,.05),.06);warm=glow('win',(1,.55,.2),1.6)
def win(u,z,w,h,lit=False):
    v=-.18;mesh('g',[P(u-w/2,v,z-h/2),P(u+w/2,v,z-h/2),P(u+w/2,v,z+h/2),P(u-w/2,v,z+h/2)],[(0,1,2,3)],warm if lit else gm);q=W(tr);F=lambda a,b_,c_,d_,t_=.3:q.beam(P(a,v-.12,b_),P(c_,v-.12,d_),t_);F(u-w/2-.25,z-h/2,u+w/2+.25,z-h/2,.36);F(u-w/2-.25,z+h/2,u+w/2+.25,z+h/2,.42);F(u-w/2,z-h/2,u-w/2,z+h/2);F(u+w/2,z-h/2,u+w/2,z+h/2);F(u,z-h/2,u,z+h/2,.12);F(u-w/2,z,u+w/2,z,.12);q.done(.02)
    g=W(gn);[g.b.box(Mc@Matrix.Translation((u+s*(w/2+1.0),v-.1,z-h/2)),1.4,.16,h) for s in(-1,1)];g.done(.03)
loc=lambda nm:(Mc.inverted()@Vector((Tg[nm]['x'],Tg[nm]['d'],0))).x
uw=loc('Right balcony window');grp('Right balcony window');win(uw,14.9,3.6,4.6);grp();win(-uw+.4,14.9,3.6,4.6);win(uw,6.8,4.2,4.0,True)
ud=loc('Swinging doors');mesh('dd',[P(ud-2.6,-.2,3),P(ud+2.6,-.2,3),P(ud+2.6,-.2,10.2),P(ud-2.6,-.2,10.2)],[(0,1,2,3)],bk);q=W(tr);[q.b.box(Mc@Matrix.Translation((ud+s*2.8,-.35,3)),.5,.5,7.4) for s in(-1,1)];q.b.box(Mc@Matrix.Translation((ud,-.35,10.2)),6.2,.55,.5);q.done(.04)
q=W(wood('raw_plank_wall',.5,True,tint=(1.1,.62,.34)));grp('Swinging doors')
for s in(-1,1):
    M=Mc@Matrix.Translation((ud+s*2.55,-.7,4.3))@Matrix.Rotation(s*-.32,4,'Z');[q.b.box(M@Matrix.Translation((-s*(.18+i*.38),0,-.0)),.34,.16,3.7+.5*math.sin(i/5*math.pi)) for i in range(6)];[q.b.box(M@Matrix.Translation((-s*1.1,-.08,z)),2.2,.14,.3) for z in(.2,3.0)]
q.done(.03);grp();TT('piano','Piano',yaw=-10,m=1.1)
x,d,y,f=P0('Saloon sign');grp('Saloon sign');q=W(wood('distressed_painted_planks',.4,tint=(.30,.12,.08)));q.b.box(T(x,d-.6,y-1.45,rot),11,.35,2.9);q.done(.05);text('SALOON',(x,d-.86,y),2.35,paint((.95,.72,.25),.35,.6,wear=.2),rot=(math.pi/2,0,rot));q=W(tr);[q.b.box(T(x,d-.68,y+z,rot),11.4,.4,.22) for z in(-1.6,1.4)];q.done(.03);[tube([(x+s*4.6,d-.6,y+1.5),(x+s*4.6,d+.6,y+3.4)],.06,iron) for s in(-1,1)];grp()
TT('rooster','Rooster',yaw=-65,m=1.5,foot=22.9 if False else 21.4,dd=-4.2)
# more of the town, up the street and out on the flat
put('saloon2',-19.0,133,2.9,w=13,h=14,yaw=15);put('ph:wooden_barrels_01',4.4,111.6,2.9,w=3.4,h=2.6);put('ph:wooden_crate_02',7.6,112,2.9,w=2.6,h=2.4,rot=15)
# ---------- the bank and the jail
TT('safe','Bank safe',yaw=0,m=1.15,foot=-5.0)
c=J['BOXES'][3];jx,jd=c['x'],c['d'];Mj=T(jx,jd,0,c['rot']);sb=wood('mossy_sandstone',.22,tint=(1.5,1.25,1.0));q=W(sb);z=3.3;i=0
while z<10.4:
    o_=.9*(i%2);[q.b.box(Mj@Matrix.Translation((u+o_,0,z)),1.74,5.2,.82) for u in np.arange(-6.4,5.8,1.8)];z+=.86;i+=1
q.done(.09);q=W(wd);q.b.box(Mj@Matrix.Translation((0,-1.6,10.5)),15,8.6,.4);q.b.box(Mj@Matrix.Translation((0,-4.6,3.2)),14,4,.3);[q.b.box(Mj@Matrix.Translation((u,-5.6,3.4)),.4,.4,7.2) for u in(-6.4,0,6.4)];q.done(.03)
x,d,y,f=P0('Jail door');mesh('jd',[(x-2.3,d+3.8,f),(x+2.3,d+3.8,f),(x+2.3,d+3.8,f+6.2),(x-2.3,d+3.8,f+6.2)],[(0,1,2,3)],bk);grp('Jail door');[tube([(x+i*.62,d+1,f),(x+i*.62,d+1,f+6)],.11,iron) for i in range(-4,5)];q=W(iron);[q.box(x,d+1,f+z,5.6,.26,.3) for z in(.2,2.9,5.7)];[q.box(x+s*2.7,d+1,f,.34,.34,6.1) for s in(-1,1)];q.done(.03);grp()
x,d,y,f=P0('Sheriff’s star');gold=flat('gold',(.85,.55,.14),.24,1)
def star(x,d,y,r,k=.52,n=6,mat=gold,th=.35):
    v=[(x,d-th,y)];[v.append((x+math.sin(i*math.pi/n)*r*(1 if i%2==0 else k),d,y+math.cos(i*math.pi/n)*r*(1 if i%2==0 else k))) for i in range(2*n)];v.append((x,d+th,y));m=2*n
    return mesh('star',v,[(0,1+(i+1)%m,1+i) for i in range(m)]+[(m+1,1+i,1+(i+1)%m) for i in range(m)],mat)
grp('Sheriff’s star');star(x,d+.6,y,3.0);[lathe((x+math.sin(i*math.pi/3)*3.1,d+.6,y+math.cos(i*math.pi/3)*3.1),[(0,-.28),(.2,-.2),(.28,0),(.2,.2),(0,.28)],gold,14) for i in range(6)];q=W(dk);q.beam((x,d+1.0,f-.4),(x,d+1.0,y+1),.4);q.done();grp()
x,d,y,f=P0('The shy one');lathe((x,d-1.1,y-.5),[(0,0),(2.1,0),(2.1,-.02)],bk,40,FACE);[put('ph:namaqualand_boulder_0%d'%k_,x+math.cos(a_)*3.0,d-2.4,y-.5+math.sin(a_)*2.8-1.7,w=4.4,h=3.4,rot=k_*70+a_*50) for a_,k_ in((-.25,2),(.5,3),(1.2,5),(1.9,2),(2.65,3),(3.35,5),(4.0,2),(5.5,3))];ey=glow('eyes',(1,.72,.18),5);grp('The shy one');[lathe((x+s*.8,d-1.6,y+.1),[(0,0),(.30,0)],ey,20,FACE) for s in(-1,1)];grp()
# ---------- far right
x,d,y,f=P0('Ranch gate');q=W(dk);[q.beam((x+s*6.4,d+.6,-2.2),(x+s*6.2,d+.6,y+5.6),.85) for s in(-1,1)];q.beam((x-7.6,d+.6,y+4.6),(x+7.6,d+.6,y+4.8),.75);q.done(.06);q=W(gy);[q.beam((x-5.7,d+.3,-1+i*1.15),(x+5.7,d+.3,-1+i*1.15),.34,.2) for i in range(5)];q.beam((x-5.6,d+.1,-.9),(x+5.6,d+.1,3.6),.34,.2);[q.box(x+s*5.6,d+.3,-1.3,.4,.3,5.4) for s in(-1,1)];grp('Ranch gate');q.done(.03);grp();q=W(gy)
for i in range(16):
    a=x-6.4-i*3.6
    if a>30:q.beam((a,d+.6,L(a,d)-.3),(a,d+.6,L(a,d)+2.7),.32);[q.beam((a,d+.5,L(a,d)+h_),(a+3.6,d+.5,L(a+3.6,d)+h_),.2) for h_ in(1.2,2.3)]
q.done(.03);TT('covered','Covered wagon',yaw=-28,m=1.2,foot=-1.7);TT('hawk','Perched hawk',yaw=25,m=1.45)
x,d,y,f=P0('Water tank');o,s_=proto('watertower');grp('Water tank');put('watertower',x,d+.4,-1.9,h=y+8.6+1.9,yaw=0);grp()
c=J['BOXES'][5];put('church',c['x']+.5,c['d']-10,10.3,h=25,w=26,yaw=0);x,d,y,f=P0('Church bell');q=W(tr);[q.box(x+a,d+b__,f-4.5,.6,.6,14) for a in(-3.6,3.6) for b__ in(0,6)];[q.box(x,d+3,z,8.6,7.6,.5) for z in(f-.8,f+9.6)];q.box(x,d+3.4,f-9,7.4,6.6,8.4);q.done(.05);v=[(x-4.8,d-1.3,f+10.1),(x+4.8,d-1.3,f+10.1),(x+4.8,d+7.6,f+10.1),(x-4.8,d+7.6,f+10.1),(x,d+3,f+18)];mesh('sp',v,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],wood('wood_planks_grey',.4,tint=(.7,.6,.52)));TT('bell','Church bell',m=1.0)
# ---------- brush, stones, saguaros
KE=lambda o:'cactus_6' in o.name
cac=proto('cactus',keep=KE);recolor(cac[0],.5,.75,.62)
def cact(x,d,h,chk=True):
    y=L(x,d) if d<228 else float(mesas(np.array(x),np.array(d)))
    if chk and see.hides(x,y,d,h,h*.2):return
    o=cac[0].copy();k=h/cac[1][2];o.hide_render=False;link(o);o.location=(x,d,y-.2);o.scale=(k,k,k);o.rotation_euler[2]=R.uniform(0,6.28)
for x,d,h in((17,36,7),(22,44,6),(29,60,8),(34,72,9),(20,70,6.5),(40,84,9),(48,100,10),(13.5,92,7),(17,64,5.5),(38,58,8),(56,118,9),(-9,62,4.5),(27,84,8),(60,100,9)):cact(x,d,h)
for _ in range(150):
    d=R.uniform(120,520);cact(R.uniform(-.1,.95)*d*.8,d,R.uniform(5,10),d<228)
sh=leafcol(variants('wild_rooibos_bush'),(.10,.115,.06),(.30,.29,.17));s2=leafcol(variants('shrub_02'),(.09,.11,.05),(.24,.25,.13));s4=leafcol(variants('searsia_lucida'),(.06,.085,.03),(.17,.20,.08));bl_=[variants('namaqualand_boulder_0%d'%i)[0] for i in(2,3,5)];br=variants('dry_branches_medium_01');gr=variants('grass_medium_01')
def cover(vs,n_,s0,s1,near=(8,170),fl=1.0,hmax=.5,sink=.04,clump=None):
    k=0
    for _ in range(n_*5):
        if k>=n_:break
        d=near[0]+(near[1]-near[0])*R.random()**1.4;x=R.uniform(-1,1)*(9+d*.8);y=L(x,d)
        if L.flat(x,d,.7)>fl or (clump and math.sin(x*.23+1)*math.sin(d*.19)+R.normal(0,.3)<clump):continue
        if abs(x+1-d*.03)<4.2 and d<110:continue
        s=R.uniform(s0,s1)
        if see.hides(x,y,d,hmax*s,.4):continue
        inst(random.choice(vs),x,d,y-sink*s,s);k+=1
    return k
q=.5 if LITE else 1
print(cover(sh,int(1500*q),1.6,3.6,clump=.05),cover(s2,int(260*q),.5,1.0,(20,170),hmax=1.5),cover(s4,int(70*q),1.2,2.4,(96,200),hmax=2.6),cover(bl_,int(420*q),.25,1.2,(9,170),hmax=1.2,sink=.2),cover(br,int(160*q),1.4,3,hmax=.3),cover(gr,int(2200*q),2.6,5.0,(8,90),hmax=.2,clump=.15))
for _ in range(1200 if LITE else 3500):
    d=R.uniform(200,620);x=R.uniform(-.6,1)*d*.8;inst(random.choice(sh+s2[:1]),x,d,(L(x,d) if d<226 and abs(x)<104 else float(mesas(np.array(x),np.array(d))))-.1,R.uniform(2.2,4.2))
if sys.argv[1]=='wide':booth(on=False,dark=(1.1,1.0,.88),planks='weathered_planks')
finish('oldwest',-.15,J['T'],MV)
