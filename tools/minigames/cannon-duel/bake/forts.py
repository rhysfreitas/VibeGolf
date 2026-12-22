# The hill forts, place first: the river's bend left one steep spur, and the forts are quarried from what they stand on.
#   python3 forts.py <tee|wide|screen|air|...> out W H spp [exr]
from dl import *
import land,time
sc=reset();random.seed(7);R=random.random;t0=time.time();view=sys.argv[1]
P={'wb':(-30,118,20,12,12),'gate':(0,125,16,15,10),'eb':(30,132,20,12,12),'wt':(-21,145,12,24,12),'et':(22,155,12,24,12),'keep':(0,165,22,20,14),'cannon':(0,166,16,11,10)}
P={k:(x,y*.9144,w,h,d,float(land.rule(x,y*.9144))+(3 if k=='cannon' else 0)) for k,(x,y,w,h,d) in P.items()}
WARM=(1,.86,.66)
# ---- stone: the pale gold limestone of the cliffs, sawn and laid
def wallmat(name,k=4.4,tint=(1,1,1),sat=.62,val=1.35,tex='medieval_blocks_05',moss=.5,g0=None):
    n=N(name);uv=uvn(n);p=n.pos();c=hsv(n,uimg(n,TEX+tex+'_d.jpg',uv,k),sat,val);c=n.mix(1,n.mix(.42,c,(.72,.56,.36)),tint,'MULTIPLY')
    w=n.ramp(n.noise(.10,5,p),.36,.66);c=n.mix(w,c,n.mix(1,c,(.70,.66,.60),'MULTIPLY'))                       # weather in broad patches
    st=n.ramp(n.noise(1,5,n.scale(p,(1.1,1.1,.07)),.6),.55,.72);c=n.mix(n.math('MULTIPLY',st,.45),c,n.mix(1,c,(.45,.42,.38),'MULTIPLY')) # rain down the face
    c=vcol(n,c);mo=n.n('Attribute');mo.attribute_name='moss';m=n.math('MULTIPLY',n.ramp(n.noise(.55,6,p,.7),.42,.6),moss*.0+0) if moss==0 else None
    b=n.n('RGBToBW');n.l(uimg(n,TEX+tex+'_d.jpg',uv,k),b.inputs[0]);mt=n.bsdf(c,.9,bump=b.outputs[0],bs=.35,bd=.06);nrm(n,TEX+tex+'_n.jpg',uv,k,None,1.3);return mt
STONE=wallmat('stone');OURS=wallmat('ours',2.5,(.98,.98,1.0),.5,1.3);TRIM=wallmat('trim',9,(1.05,1,.92),.4,1.25,'medieval_blocks_03')
def tilemat(name,tint,sat,val,k=3.4):
    n=N(name);uv=uvn(n);c=n.mix(1,hsv(n,uimg(n,TEX+'clay_roof_tiles_02_d.jpg',uv,k),sat,val),tint,'MULTIPLY');c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.5,5,n.pos()),.4,.7),.5),c,n.mix(1,c,(.5,.45,.42),'MULTIPLY'));c=vcol(n,c);m=n.bsdf(c,.75);nrm(n,TEX+'clay_roof_tiles_02_n.jpg',uv,k,None,1.4);return m
REDT=tilemat('redtile',(1,.62,.55),1.0,1.05);n=N('bluetile');uv=uvn(n);c=n.mix(1,hsv(n,uimg(n,TEX+'roof_slates_02_d.jpg',uv,2.4),.5,1.0),(.40,.55,.85),'MULTIPLY');BLUET=n.bsdf(c,.6);nrm(n,TEX+'roof_slates_02_n.jpg',uv,2.4,None,1.2)
def woodmat(name,tint,val=1,k=2.2):
    n=N(name);uv=uvn(n);c=n.mix(1,hsv(n,uimg(n,TEX+'oak_d.jpg',uv,k),.8,val),tint,'MULTIPLY');return n.bsdf(vcol(n,c),.8,bump=n.noise(8,5,n.scale(n.pos(),(1,1,1))),bs=.2,bd=.02)
TIM=woodmat('timber',(.55,.42,.32),1);DTIM=woodmat('dtimber',(.28,.20,.15),1);DARK=flat('dark',(.012,.011,.012),.9);GOLD=flat('gold',(.80,.52,.16),.28,1);IRON=flat('iron',(.05,.05,.055),.5,.8)
def clothmat(name,a,b):
    n=N(name);uv=uvn(n);sp=n.n('SeparateXYZ');n.l(uv,sp.inputs[0]);c=n.mix(n.ramp(n.noise(2.2,4,n.pos()),.3,.7),a,tuple(q*.72 for q in a));e=n.math('ABSOLUTE',n.math('SUBTRACT',sp.outputs[0],.5));e2=n.math('ABSOLUTE',n.math('SUBTRACT',sp.outputs[1],.5));ed=n.ramp(n.math('MAXIMUM',e,n.math('MULTIPLY',e2,1.02)),.405,.415);c=n.mix(ed,c,b)
    # the device: a ring and a dot
    d=n.n('VectorMath',operation='DISTANCE');n.l(n.scale(uv,(1,1.7,0)),d.inputs[0]);d.inputs[1].default_value=(.5,.92,0);q=d.outputs['Value'];ring=n.math('MULTIPLY',n.ramp(q,.225,.215),n.ramp(q,.135,.145));c=n.mix(ring,c,b);return n.bsdf(c,.85)
RED=clothmat('red',(.55,.035,.025),(.85,.55,.14));BLUE=clothmat('blue',(.045,.13,.50),(.86,.66,.26))
MOUNT=lambda x,f,y,a=0:T(x,f,y,a)
def banner(x,f,y,w,h,mat,a=0): # hung from a pole, its foot stirring
    M=T(x,f,y,a);u=U();nx,ny=6,10
    g=lambda i,j:M@Vector(((i/nx-.5)*w,-.12-.10*math.sin(i*1.1+j*.5)*(1-j/ny)-.15*(1-j/ny)**2*math.sin(j),h*(j/ny-1)))
    for i in range(nx):
        for j in range(ny):u.q((g(i,j),g(i+1,j),g(i+1,j+1),g(i,j+1)),[(i/nx,j/ny),((i+1)/nx,j/ny),((i+1)/nx,(j+1)/ny),(i/nx,(j+1)/ny)])
    u.obj('banner',mat,True);tube([tuple(M@Vector((-w*.58,-.1,.05))),tuple(M@Vector((w*.58,-.1,.05)))],.09,GOLD)
def flagat(x,f,y,h,w,hh,mat,s=1): # pole and flying flag
    tube([(x,f,y),(x,f,y+h)],.09,DTIM);k=B2=FB();k.lathe(T(x,f,y+h),[(.01,-.15),(.2,.05),(.01,.25)],10);k.obj('fin',GOLD,True);u=U();n=10
    g=lambda i,j:Vector((x+s*(i/n*w*.96),f+.35*math.sin(i*1.0)*(i/n)**.6,y+h-.2-hh*(1-j)-.12*math.sin(i*.8)*i/n-.25*(i/n)**2))
    for i in range(n):u.q((g(i,0),g(i+1,0),g(i+1,1),g(i,1)),[(i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1)])
    flagrec(u.obj('flag',mat,True),x,f,y+h-.2,w,hh,s)
def loop(u,M,h=2.0,w=.28): # an arrow loop in a dressed surround
    u[1].box(M@Matrix.Translation((0,-.05,-h/2-.35)),1.15,.3,h+.7,(1.05,1.03,.98));u[2].box(M@Matrix.Translation((0,-.16,-h/2)),w,.14,h);u[2].box(M@Matrix.Translation((0,-.16,-.2)),w*3,.14,.32)
def merlons(S,Tr,fn,n,w,h,t): # fn(i) -> matrix at the wall's top, facing out along -y
    for i in range(n):
        k=.9+.2*R();M=fn(i);S.box(M,w,t,h,(k,k,k));Tr.box(M@Matrix.Translation((0,0,h)),w+.22,t+.22,.2,(1,1,1))
ringM=lambda x,f,y,r,a:T(x,f,y)@Matrix.Rotation(a,4,'Z')@Matrix.Translation((0,-r,0))
def drum(S,Tr,D,x,f,y0,h,r0,r1,batter=1.0,col=(1,1,1),mer=1.7,par=1.25,mach=True,depth=6):
    """a round tower: a battered foot, courses to a string, corbels carrying a parapet, merlons"""
    M=T(x,f,y0);S.lathe(M,[(r0+batter,-depth),(r0+batter*.8,0),(r0+batter*.15,h*.16),(r0,h*.22),(r1,h-par-.9)],44,col=col)
    Tr.lathe(M,[(r1+.02,h*.60),(r1+.22,h*.60+.08),(r1+.22,h*.60+.36),(r1+.02,h*.60+.44)],44)
    R1=r1+(.75 if mach else .25);nn=int(r1*6.283/1.5)
    if mach:
        for i in range(nn):
            m=ringM(x,f,y0+h-par-1.6,r1+.28,i*6.283/nn)
            for q in range(3):Tr.box(m@Matrix.Translation((0,-.18*q+.1,q*.36)),.52,.5+.2*q,.38)
    S.lathe(M,[(R1,h-par-.55),(R1,h),(R1-.8,h),(R1-.8,h-par)],44,col=col);S.lathe(M,[(R1-.8,h-par),(.01,h-par)],44,col=(.7,.7,.7));Tr.lathe(M,[(R1,h-par-.75),(R1+.18,h-par-.68),(R1+.18,h-par-.45),(R1,h-par-.38)],44)
    n=max(9,round(R1*6.283/(mer*2)));merlons(S,Tr,lambda i:ringM(x,f,y0+h,R1-.4,(i+.5)*6.283/n),n,mer,mer*.95,.8)
    return R1
def cone(x,f,y,r,h,mat,n=36): # a tiled cap with a bell-cast skirt
    u=U();u.lathe(T(x,f,y),[(r*1.12,-.25),(r*.92,h*.10),(r*.62,h*.36),(r*.30,h*.70),(.12,h)],n,rr=r*.8);u.obj('cap',mat,True,60);k=FB();k.lathe(T(x,f,y+h-.15),[(.16,0),(.10,.3),(.30,.62),(.10,.95),(.03,1.9)],12);k.obj('fin',GOLD,True);d=U();d.lathe(T(x,f,y),[(r*1.12,-.3),(.1,-.25)],n);d.obj('soffit',DTIM)
class PC: # stone, trim, dark for one piece
    def __enter__(s):s.S,s.T,s.D=U(),U(),U();return s.S,s.T,s.D
    def __init__(s,m=None):s.mat=m
    def __exit__(s,*a):
        s.S.obj('wall',s.mat or STONE,True);s.T.obj('trim',TRIM,False)
        if s.D.v:s.D.obj('dk',DARK)
def gun(x,f,y,s=1.,a=0,el=0): # the scanned cannon, its muzzle downrange
    M=T(x,f,y,math.pi+a)@Matrix.Scale(s,4);r=[]
    for o in GUN0:d=o.copy();link(d);d.matrix_world=M@o.matrix_world;d.hide_render=False;r.append(d)
    return r
GUN0=model('cannon_01',lambda n:'ball' not in n);[setattr(o,'location',o.location) for o in GUN0]
for o in GUN0:o.hide_render=True
# ---- their fort, piece by piece; every one fills the box the game knocks down
def hoard(x,f,y,r,h=2.4): # a timber gallery slung out under the parapet
    u=U();n=30
    for i in range(n):k=.7+.6*R();a=i*6.283/n;m=ringM(x,f,y,r+.75,a);u.box(m,(r+.75)*6.283/n-.05,.12,h,(k,k,k))
    for i in range(12):a=i*6.283/12;q=ringM(x,f,y,r,a);p0=q@Vector((0,.1,-1.6));p1=q@Vector((0,-.95,.0));d=p1-p0;u.box(Matrix.Translation(p0)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),.22,.22,d.length,(.7,.7,.7));u.box(q@Matrix.Translation((0,-.4,-.15)),.26,1.6,.22,(.7,.7,.7))
    u.lathe(T(x,f,y),[(r-.1,-.02),(r+.85,-.02),(r+.85,.12)],n,col=(.6,.6,.6));u.lathe(T(x,f,y+h),[(r+1.15,-.35),(r+.05,.55)],n,col=(.6,.5,.45));u.obj('hoard',TIM)
    d=U();[d.box(ringM(x,f,y+h*.45,r+.83,(i+.5)*6.283/15),.55,.06,.5) for i in range(15)];d.obj('dk',DARK)
def up_wb(id):
    x,f,w,h,d,g=P[id];r=w/2-.75
    with PC() as (S,Tr,D):
        R1=drum(S,Tr,D,x,f,g,h*.84,r+.35,r,1.1)
        for a in(-.95,-.42,.42,.95):loop((S,Tr,D),ringM(x,f,g+h*.42,r+.18,a),1.9)
    gun(x+(-3.2 if x<0 else 3.2),f-3.6,g+h*.84-1.2,3.0,math.pi);gun(x+(3.4 if x<0 else -3.4),f-3.2,g+h*.84-1.2,3.0,math.pi)
    banner(x,f-r-.55,g+h*.62,3.0,5.0,RED);flagat(x-(-1 if x<0 else 1)*w*.2,f+3,g+h*.8,h*.62,4.4,2.6,RED)
def up_gate(id):
    x,f,w,h,d,g=P[id]
    with PC() as (S,Tr,D):
        S.box(T(x,f+.6,g-6),w*.56,d*.72,6+h*.70)
        merlons(S,Tr,lambda i:T(x-w*.2+i*w*.133,f-d*.30+.6,g+h*.70),4,1.25,1.3,.7)
        for i in range(7):[Tr.box(T(x-w*.23+i*w*.0767,f-d*.36+.45-.17*q,g+h*.70-1.2+q*.36),.5,.6+.2*q,.38) for q in range(3)]
        for s in(-1,1):
            drum(S,Tr,D,x+s*w*.32,f-d*.12,g,h*.80,w*.165,w*.155,.6,mer=1.15,par=1.0);loop((S,Tr,D),ringM(x+s*w*.32,f-d*.12,g+h*.5,w*.165+.05,s*.15),1.6)
        # the arch: a dressed ring round a scanned oak door and a raised portcullis
        aw,ah=2.5,5.2
        for i in range(15):a=-math.pi/2+i*math.pi/14;Tr.box(T(x+aw*math.sin(a),f-d*.36+.5,g+ah*.62+aw*math.cos(a))@Matrix.Rotation(a,4,'Y')@Matrix.Translation((0,0,-.1)),.62,.7,.85)
        for s in(-1,1):[Tr.box(T(x+s*(aw+.25),f-d*.36+.5,g+k*.8),.8,.7,.76) for k in range(4)]
        D.box(T(x,f-d*.36+.62,g),aw*2,.3,ah*.62);[D.box(T(x,f-d*.36+.62,g+ah*.62+aw*math.sin(q*.1)),2*aw*math.cos(q*.1),.3,.27) for q in range(15)]
    dr=model('large_castle_door',M=T(x,f-d*.36+.35,g)@Matrix.Diagonal((2.35,2.35,1.72,1)))
    b=U();b.box(T(x,f-d*.36-3.4,g-.15),4.6,7.4,.3);b.obj('bridge',TIM)
    for s in(-1,1):tube([(x+s*2.0,f-d*.36+.4,g+h*.42),(x+s*2.0,f-d*.36-6.6,g+.25)],.07,IRON);cone(x+s*w*.32,f-d*.12,g+h*.80-.1,w*.135,h*.22,REDT)
    banner(x,f-d*.36+.15,g+h*.64,2.5,3.6,RED)
def up_tower(id):
    x,f,w,h,d,g=P[id];r=w*.40
    with PC() as (S,Tr,D):
        R1=drum(S,Tr,D,x,f,g,h*.76,r+.25,r,.75,mach=False,mer=1.35);[loop((S,Tr,D),ringM(x,f,g+h*q,r+.12,a),1.9) for q,a in((.26,.25),(.46,-.3))]
    hoard(x,f,g+h*.76-3.4,r+.25,2.5);cone(x,f,g+h*.76+.35,r*.93,h*.22,REDT);banner(x,f-r-.25,g+h*.50,2.4,4.6,RED);flagat(x,f,g+h*.96,h*.12,3.2,1.8,RED)
def up_keep(id):
    x,f,w,h,d,g=P[id];W,Dp=w*.78,d*.78
    with PC() as (S,Tr,D):
        S.box(T(x,f,g-6),W,Dp,6+h*.80);S.box(T(x,f,g-6),W+1.6,Dp+1.6,6+h*.10);Tr.box(T(x,f,g+h*.10),W+1.7,Dp+1.7,.35);Tr.box(T(x,f,g+h*.46),W+.4,Dp+.4,.4)
        for i in range(11):[Tr.box(T(x-W/2+.8+i*(W-1.6)/10,f-Dp/2-.1-.17*q,g+h*.80-1.3+q*.4),.6,.6+.2*q,.42) for q in range(3)]
        S.box(T(x,f,g+h*.80),W+1.3,Dp+1.3,1.0);merlons(S,Tr,lambda i:T(x-W/2+1.7+i*(W-3.4)/4,f-Dp/2-.25,g+h*.80+1.0),5,1.7,1.7,.8)
        for sx in(-1,1):
            for sy in(-1,1):drum(S,Tr,D,x+sx*W/2,f+sy*Dp/2,g,h*.88,2.05,1.95,.5,mer=1.0,par=.9)
        for sx in(-1,1):loop((S,Tr,D),T(x+sx*W*.27,f-Dp/2-.02,g+h*.68),2.3);loop((S,Tr,D),T(x+sx*W*.27,f-Dp/2-.02,g+h*.36),1.7)
        Tr.box(T(x,f-Dp/2+.1,g+h*.13),4.2,.8,2.9);D.box(T(x,f-Dp/2-.32,g+h*.13+.35),3.1,.12,2.1)
    gun(x,f-Dp/2+.6,g+h*.13+.1,3.4,math.pi)
    for sx in(-1,1):
        for sy in(-1,1):cone(x+sx*W/2,f+sy*Dp/2,g+h*.88,1.7,h*.13,REDT)
    banner(x,f-Dp/2-.2,g+h*.62,4.4,7.2,RED);flagat(x,f,g+h*.84,h*.22,5.6,3.4,RED)
def up_cannon(id):
    x,f,w,h,d,g=P[id]
    with PC() as (S,Tr,D):
        S.box(T(x,f,g-9),w*1.1,d*1.25,9)
        for s in(-1,1):S.box(T(x+s*(w/2-.9),f,g),1.8,d*.9,h*.40);merlons(S,Tr,lambda i:T(x+s*(w/2-.9),f-d*.3+i*d*.3,g+h*.40),3,1.8,1.2,1.4)
        S.box(T(x,f+d*.45,g),w,1.6,h*.30)
    gun(x,f+.5,g,h/1.05,math.pi,0);ball=FB()
    for s in(-1,1):
        for (a,b_,c) in((0,0,0),(.9,0,0),(.45,.8,0),(.45,.27,.75)):ball.lathe(T(x+s*w*.33+a-.45,f-d*.36+b_,g+.45+c),[(.45*math.cos(t),.45*math.sin(t)) for t in np.linspace(-1.55,1.55,9)],14)
        flagat(x+s*w*.44,f+3,g,h*.98,4.2,2.6,RED,s)
    ball.obj('balls',IRON,True)
# a piece brought down: what is left of its wall, jagged, round its own heap
from mathutils import noise as mn
ST=[]
for i in range(6):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;m=o.modifiers.new('b','BEVEL');m.width=.09;m.segments=2;s=o.modifiers.new('s','SUBSURF');s.subdivision_type='SIMPLE';s.levels=s.render_levels=2;dt=bpy.data.textures.new('t%d'%i,'CLOUDS');dt.noise_scale=.5+.1*i;q=o.modifiers.new('d','DISPLACE');q.texture=dt;q.strength=.22;o.scale=(1,.8,.62);bpy.context.view_layer.update();o.location=(0,-900,-900);ST.append(o)
n=N('rubble');p=n.pos();c=n.mix(.5,hsv(n,n.img(TEX+'rock_face_03_d.jpg',p,1/2.2),.5,1.35),(.52,.40,.26));oi=n.n('ObjectInfo');c=n.mix(n.ramp(oi.outputs['Random'],0,1),c,n.mix(1,c,(.62,.60,.56),'MULTIPLY'));RUB=n.bsdf(c,.95,bump=n.noise(3,6,p),bs=.4,bd=.1);[o.data.materials.append(RUB) for o in ST]
def stones(x,f,y,rx,rf,n,s0,s1,pile):
    for i in range(n):
        a=R()*6.283;r=R()**.6;px,pf=x+rx*r*math.cos(a),f+rf*r*math.sin(a);s=s0+(s1-s0)*R()**2;o=ST[int(R()*6)].copy();link(o);o.location=(px,pf,y(px,pf)+pile*(1-r)**1.2*(.4+.6*R())+s*.2);o.rotation_euler=(R()*6,R()*6,R()*6);o.scale=(s*(.8+.6*R()),s*(.7+.4*R()),s*(.5+.4*R()))
def down(id):
    x,f,w,h,d,g=P[id];round_=id in('wb','eb','wt','et');rr={'w':w/2-.4,'e':w/2-.4}.get(id[0],w*.36) if id[1]=='b' else w*.42;n=40;S=U();sd=hash(id)%97
    if id=='gate':rr=w*.42
    if id=='keep':rr=w*.44
    hh=lambda i:max(.5,h*(.14+.28*(mn.noise(Vector((i*.33,ord(id[0])*3.7,0)))+.5)+.12*(mn.noise(Vector((i*1.3,9,ord(id[1])*1.1)))+.4))*(.55 if math.cos(i*6.283/n)>.35 else 1.35))
    for i in range(n):
        a,b=i*6.283/n,(i+1)*6.283/n;ql=1 if round_ else .8/max(abs(math.sin(a+3.14/n)),abs(math.cos(a+3.14/n)));ya=round(hh(i%n)/.55)*.55
        for r in(rr*ql,):
            g3=lambda rad,t,z:Vector((x+rad*math.sin(t),f-rad*math.cos(t)*(d/w if not round_ else 1),g+z));u0,u1=a*r,b*r
            S.q((g3(r,a,-5),g3(r,b,-5),g3(r,b,ya),g3(r,a,ya)),[(u0,-5),(u1,-5),(u1,ya),(u0,ya)]);S.q((g3(r-1.5,b,-5),g3(r-1.5,a,-5),g3(r-1.5,a,ya),g3(r-1.5,b,ya)),[(u1,-5),(u0,-5),(u0,ya),(u1,ya)],(.8,.78,.74));S.q((g3(r,a,ya),g3(r,b,ya),g3(r-1.5,b,ya),g3(r-1.5,a,ya)),[(u0,0),(u1,0),(u1,1.5),(u0,1.5)],(1.15,1.1,1.0))
            for t in(a,b):S.q((g3(r,t,-5),g3(r-1.5,t,-5),g3(r-1.5,t,ya),g3(r,t,ya)),[(0,-5),(1.5,-5),(1.5,ya),(0,ya)],(.95,.9,.82))
    S.obj('stub',STONE);gy=lambda a,b:max(float(land.rule(a,b)),g-1.2) if math.hypot(a-x,b-f)>rr else g
    stones(x,f,lambda a,b:g,rr*.95,rr*.8,150,.5,1.7,h*.17+1);stones(x,f-rr*1.0,gy,rr*1.25,4.5,60,.4,1.6,.4)
    t=U()
    for i in range(9):M=T(x+(R()-.5)*w*.7,f-1-R()*4,g+.8+R()*h*.16,R()*3)@Matrix.Rotation(1.1+R()*.7,4,'X');t.box(M,.32,.32,4+R()*4,(.7,.7,.7))
    t.obj('beams',TIM)
    if id!='keep' and id[1]!='b':
        b4=set(bpy.data.objects);cone(0,0,0,w*.3,h*.2,REDT);obs=[o for o in bpy.data.objects if o not in b4]
        M=T(x+(-1 if x<0 else 1)*(rr+2),f-rr*.7,g+1.0)@Matrix.Rotation((-1 if x<0 else 1)*1.75,4,'Y')
        for o in obs:o.matrix_world=M
UP={'wb':up_wb,'eb':up_wb,'gate':up_gate,'wt':up_tower,'et':up_tower,'keep':up_keep,'cannon':up_cannon}
# ---- the ground, as fine as it is seen: rows out from the eye
def grid():
    a=np.radians(np.linspace(-56,56,1500));r=np.concatenate([np.linspace(30,95,40)[:-1],np.geomspace(95,560,820)[:-1],np.geomspace(560,5200,330)]);A,Rr=np.meshgrid(a,r,indexing='ij');X,F_=Rr*np.sin(A),Rr*np.cos(A)-BACK;y,d,q=land.height(X,F_);return X,F_,y,d,q
X,F_,Y,Dd,Q=grid();print('land',time.time()-t0)
dX=np.gradient(Y,axis=1)/np.maximum(np.hypot(np.gradient(X,axis=1),np.gradient(F_,axis=1)),1e-3);dA=np.gradient(Y,axis=0)/np.maximum(np.hypot(np.gradient(X,axis=0),np.gradient(F_,axis=0)),1e-3);SL=np.hypot(dX,dA)
i=np.arange(X.size).reshape(X.shape);fc=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)[:,::-1]
def fields(x,f,y,d,q): # strips and closes on whatever is flat enough to plough
    a=.45+.35*land.N1(x,f,900,1);u=x*np.cos(a)+f*np.sin(a);v=-x*np.sin(a)+f*np.cos(a);s=np.where(f>420,1.7,1.);i,j=np.floor(u/(44*s)),np.floor(v/(27*s));h=np.modf(np.abs(np.sin(i*127.1+j*311.7)*43758.5))[0];e=np.minimum(np.minimum(u/(44*s)-i,1-(u/(44*s)-i))*44*s,np.minimum(v/(27*s)-j,1-(v/(27*s)-j))*27*s)
    pal=np.array([(.55,.44,.11),(.15,.24,.045),(.28,.33,.06),(.24,.155,.08),(.12,.20,.04),(.66,.52,.17),(.20,.28,.055)]);c=pal[(h*6.99).astype(int)];c=c*(1+.16*np.sin(v*np.where(h>.5,2.1,0)+u*np.where(h<=.5,2.1,0)))[...,None];return c,e,h
fcx=[g.ravel()[fc].mean(1) for g in(X,F_,Y,Dd,Q,SL)];fx,ff,fy,fd,fq,fs=fcx;rh=np.hypot(fx/1.3,ff-151);own=np.hypot(fx/2.2,ff+6)
cf,ed,hh_=fields(fx,ff,fy,fd,fq);flat_=land.ss(.30,.14,fs)*((rh>80)&(own>60)&(fd>17))*land.ss(-.6,-.2,land.N2(fx,ff,150,2)+.35);meadow=np.array([.21,.25,.055])*(1+.25*land.N2(fx,ff,40,3))[:,None]
col=meadow*(1-flat_[:,None])+cf*flat_[:,None];col=np.where((flat_>.5)[:,None]&(ed<1.5)[:,None],[.05,.075,.02],col);col=np.where((fd<17)[:,None],[.34,.29,.19],col)
n=N('land');p=n.pos();g=n.n('NewGeometry');sp=n.n('SeparateXYZ');n.l(g.outputs['True Normal'],sp.inputs[0]);at=n.n('Attribute');at.attribute_name='col'
rk=n.mix(.5,hsv(n,n.img(TEX+'marble_cliff_01_d.jpg',p,1/15.,blend=.3),.55,1.0),hsv(n,n.img(TEX+'marble_cliff_01_d.jpg',p,1/52.,blend=.3),.55,1.15));sz=n.n('SeparateXYZ');n.l(p,sz.inputs[0]);bed=n.noise(1,4,n.scale(p,(.015,.015,.38)));rk=n.mix(n.ramp(bed,.44,.60),rk,n.mix(1,rk,(.50,.38,.27),'MULTIPLY'));rk=n.mix(n.math('MULTIPLY',n.ramp(n.noise(1,5,n.scale(p,(.16,.16,.012)),.6),.52,.68),.6),rk,n.mix(1,rk,(.38,.35,.32),'MULTIPLY'))
rk=n.mix(.42,rk,(.74,.56,.35));gr=n.mix(1,at.outputs[0],n.mix(n.ramp(n.noise(.35,6,p,.7),.3,.7),(.62,.62,.62),(1.35,1.32,1.2)),'MULTIPLY');wet=n.ramp(n.noise(.08,4,p),.45,.6);up=n.math('ADD',sp.outputs[2],n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.6,6,p,.7),.5),.28));c=n.mix(n.ramp(up,.70,.84),rk,gr)
c=n.mix(n.math('MULTIPLY',n.ramp(up,.45,.62),n.math('MULTIPLY',wet,.75)),c,(.075,.10,.03)) # plants on the ledges
b=n.n('RGBToBW');n.l(n.img(TEX+'marble_cliff_01_d.jpg',p,1/15.,blend=.3),b.inputs[0]);LAND=n.bsdf(c,.93,bump=n.math('ADD',b.outputs[0],n.math('MULTIPLY',n.noise(.4,8,p,.65),1.1)),bs=.9,bd=1.5)
mesh('land',np.stack([X.ravel(),F_.ravel(),Y.ravel()],1),fc,LAND,True,col=col.astype(np.float32))
n=N('river');WAT=n.bsdf((.012,.045,.042),.06,bump=n.noise(.5,5,n.scale(n.pos(),(1,1,1))),bs=.12,bd=.25);WAT.pass_index=2;mesh('river',[(-1500,-100,land.V-.2),(1500,-100,land.V-.2),(1500,3000,land.V-.2),(-1500,3000,land.V-.2)],[(0,1,2,3)],WAT)
def H(x,f):return float(land.height(np.array([x]),np.array([f]))[0][0])
# ---- the ranges the river comes down from: snow over grey rock, three behind one another
n=N('range');p=n.pos();g=n.n('NewGeometry');sp=n.n('SeparateXYZ');n.l(g.outputs['Normal'],sp.inputs[0]);sz=n.n('SeparateXYZ');n.l(p,sz.inputs[0]);nz_=n.noise(.0045,10,p,.72);rk=n.mix(n.ramp(n.noise(.012,8,p,.7),.3,.7),(.13,.13,.15),(.36,.34,.34));sn=n.math('ADD',n.math('MINIMUM',n.math('MULTIPLY',sz.outputs[2],1/700.),1.12),n.math('ADD',n.math('MULTIPLY',nz_,.7),n.math('MULTIPLY',sp.outputs[2],.95)));c=n.mix(n.ramp(sn,2.02,2.14),rk,(.86,.89,.95));wd=n.math('ADD',n.math('MULTIPLY',sz.outputs[2],-1/420.),n.math('ADD',nz_,sp.outputs[2]));c=n.mix(n.ramp(wd,.62,.82),c,(.045,.075,.035));RNG=n.bsdf(c,.95,bump=n.noise(.02,9,p,.7),bs=1,bd=60)
def ridge(d0,wide,top,seed,sc_):
    from skimage.util import view_as_windows
    a=np.radians(np.linspace(-58,58,900));r=np.linspace(0,1,150);A,Rr=np.meshgrid(a,r,indexing='ij');D=d0+wide*Rr;x,f=D*np.sin(A),D*np.cos(A);q=0;am=1;t=0;NN=land.noise2(seed);w=1
    for k in range(7):v=1-np.sqrt((NN(x+k*917,f+k*331,sc_/2.02**k,1)*.72)**2+.004);v=np.clip(v,0,1)**1.7*w;w=np.clip(v*1.7,0,1);q=q+am*v;t+=am;am*=.5
    y=top*(q/t)*np.sin(np.pi*np.clip(Rr*1.02,0,1))**.7*(1+.28*land.N1(x,f,sc_*2.6,2))-60;i=np.arange(x.size).reshape(x.shape);mesh('rng',np.stack([x.ravel(),f.ravel(),y.ravel()],1),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)[:,::-1],RNG,True)
ridge(4600,3000,620,21,1500);ridge(8200,4400,1650,22,2600);ridge(14500,6000,3300,24,3900)
print('ranges',time.time()-t0)
# ---- woods, orchards, hedges
with bpy.data.libraries.load(OUT+'trees.blend') as (a,b):b.objects=a.objects
TR={o.name:o for o in b.objects};[link(o) for o in TR.values()];
for o in TR.values():
    o.location=(0,-3000,-900)
    for m in o.data.materials: # the scans' leaves come dark; and no two trees quite the same green
        if any(w in m.name for w in('leaves','twigs')):
            bs=[q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'][0];l=bs.inputs['Base Color'].links;N_=N.__new__(N);N_.m=m;N_.t=m.node_tree
            if l:s=l[0].from_socket;oi=N_.n('ObjectInfo');k=N_.mix(oi.outputs['Random'],(1.9,2.1,1.05),(3.1,2.7,1.2)) if 'twig' not in m.name else N_.mix(oi.outputs['Random'],(1.0,1.25,.95),(1.5,1.6,1.05));c=N_.mix(1,s,k,'MULTIPLY');N_.l(c,bs.inputs['Base Color'])
            bs.inputs['Roughness'].default_value=.6
OAK=['tree_small_020','island_tree_020'];FIR=['fir_sapling_medium0','fir_sapling_medium1','fir_sapling_medium2']
def tree(kind,x,f,y,h):
    if kind=='oak':
        a0=R()*6.28
        for k in range(3 if f<420 else 2):o=TR[OAK[0] if R()<.7 else OAK[1]];s=h/(4.5 if o is TR[OAK[0]] else 3.3);d=o.copy();link(d);d.location=(x+(R()-.5)*h*.12,f+(R()-.5)*h*.12,y-.3-k*h*.03);d.rotation_euler=(0,0,a0+k*2.1);d.scale=(s*1.25,s*1.25,s*(1-.1*k))
    elif kind=='fir':o=TR[FIR[int(R()*3)]];s=h/8;d=o.copy();link(d);d.location=(x,f,y-.3);d.rotation_euler=(0,0,R()*6.28);d.scale=(s*.95,s*.95,s*1.05)
    elif kind=='poplar':o=TR[OAK[0]];s=h/4.5;[(d:=o.copy(),link(d),setattr(d,'location',(x,f,y-.3+q*h*.24)),setattr(d,'rotation_euler',(0,0,R()*6)),setattr(d,'scale',(s*.34,s*.34,s*.62))) for q in(0,.8,1.5)]
    else:o=TR[OAK[1]];s=h/3.3;d=o.copy();link(d);d.location=(x,f,y-h*.25);d.rotation_euler=(0,0,R()*6.28);d.scale=(s*1.2,s*1.2,s)
BUILT=[(-210,250,70),(255,240,30),(-120,300,30)]
g_=np.random.default_rng(5);nt=42000;ang=np.radians(g_.uniform(-47,47,nt));rad=np.sqrt(g_.uniform(100**2,1500**2,nt)*g_.uniform(.15,1,nt));tx,tf=rad*np.sin(ang),rad*np.cos(ang)
ty,td,tq=land.height(tx,tf);e=1.5;ts=np.hypot(land.height(tx+e,tf)[0]-ty,land.height(tx,tf+e)[0]-ty)/e;wood=land.N2(tx,tf,120,3);rh=np.hypot(tx/1.3,tf-151);_,ted,_=fields(tx,tf,ty,td,tq);cnt=0
for k in range(nt):
    x,f=tx[k],tf[k]
    if td[k]<19 or ts[k]>.95 or rh[k]<60 or np.hypot(x/2.2,f+6)<44 or cnt>11000:continue
    if abs(x)<46 and f<175:continue
    if any((x-a)**2+(f-b_)**2<c*c for a,b_,c in BUILT):
        if R()>.05:continue
    bank=td[k]<27;slope=ts[k]>.20;hedge=ted[k]<2.0 and ts[k]<.3
    if not(wood[k]>.35 or bank and R()<.6 or slope and wood[k]>-.9 or hedge and R()<.65):continue
    cnt+=1;hi=ty[k]>25 or slope and R()<.5
    tree('fir' if hi and R()<.72 else 'poplar' if bank and R()<.3 else 'bush' if hedge and R()<.6 or slope and R()<.25 else 'oak',x,f,ty[k],(3+3*R()) if hedge else 7+7*R())
for k in range(420): # scrub and small trees on their crag
    a=R()*6.28;r=50+13*R();x,f=1.3*r*math.sin(a),151+r*math.cos(a)
    if f>205 or abs(x)<14 and f<115:continue
    tree('bush',x,f,H(x,f),2+2.6*R())
print('trees',cnt,time.time()-t0)
# ---- the village under the cliffs, the church, the farms and the mill
PL=[plaster('pl0',(.72,.64,.50)),plaster('pl1',(.74,.70,.62),False),plaster('pl2',(.66,.50,.33)),STONE];house=partial(house,H)
W_,Rf_,Dk_=U(),U(),U();placed=[]
random.seed(12)
for cx,cf,nh,sx,sf in((-205,262,46,86,52),(262,250,9,40,34),(-60,335,5,26,20)):
    for k in range(4000):
        if sum(1 for q in placed if q[2]==cx)>=nh:break
        x,f=cx+random.gauss(0,.55)*sx,cf+random.gauss(0,.55)*sf;y,d_,_=land.height(np.array([x,x+4,x,x-4]),np.array([f,f,f+5,f-4]))
        if np.ptp(y)>1.7 or d_[0]<24 or math.hypot(x+196,f-258)<19 or any((x-a)**2+(f-b)**2<12.5**2 for a,b,_ in placed):continue
        placed.append((x,f,cx));house(W_,Rf_,Dk_,x,f,8+R()*6,6.5+R()*2.5,5.2+R()*3.4,(R()-.5)*.9+(0 if R()<.6 else math.pi/2),int(R()*3.3)%4,float(y.min()))
print('houses',len(placed))
cy=H(-196,258);house(W_,Rf_,Dk_,-196,262,12,24,10,math.pi/2,3,cy);W_.box(T(-196,243,cy-2),7.5,7.5,27,m=3);[Dk_.box(T(-196+s*1.6,243-3.76,cy+19),1.3,.1,3) for s in(-1,1)];Dk_.lathe(T(-196,239.2,cy+15.8)@Matrix.Rotation(math.pi/2,4,'X'),[(.01,.05),(1.5,.05),(1.5,0)],24,col=(9,8.6,7));sp_=U();sp_.lathe(T(-196,243,cy+25,math.pi/4),[(6.1,-.2),(4.2,3.5),(1.9,12),(.05,21)],4);sp_.obj('spire',BLUET)
# the mill on the farms' knoll
mx,mf=172,292;my=H(mx,mf);W_.lathe(T(mx,mf,my-2),[(5.2,0),(4.9,3),(3.7,15.5),(3.7,16)],26,m=1);k=U();k.lathe(T(mx,mf,my+13.8),[(4.3,-.1),(3.9,1.2),(2.2,3.6),(.1,4.6)],20);k.obj('millcap',DTIM);sl=U();HM=T(mx-1.6,mf-4.6,my+15.2,-.35)
for q in range(4):
    M=HM@Matrix.Rotation(q*math.pi/2+.4,4,'Y');sl.box(M,.32,.32,12.5,(.5,.4,.3))
    for z in np.arange(2,12.4,.9):sl.box(M@Matrix.Translation((1.05,0,z)),2.1,.1,.1,(.6,.5,.4))
    for u_ in(1.1,2.1):sl.box(M@Matrix.Translation((u_,0,2)),.12,.12,10.4,(.6,.5,.4))
    sl.box(M@Matrix.Translation((1.05,.1,2.6)),1.95,.03,9.4,(3.2,3.0,2.6))
with layer('mill'):sl.obj('sails',TIM)
W_.obj('houses',PL);Rf_.obj('hroofs',tilemat('villtile',(1,.75,.62),.85,1.0,3));Dk_.obj('hwin',(lambda n:n.bsdf(vcol(n,n.mix(0,(.03,.035,.045),(0,0,0))),.2))(N('hwin')))
# the bridge at the foot of the spur, three arches
bx,bf=-118,63.5;B_=U();ba=math.pi/2+.05
for i in range(40):
    u=(i+.5)/40*34-17;ar=0
    for c0 in(-10,0,10):
        if abs(u-c0)<4:ar=math.sqrt(16-(u-c0)**2)*1.05
    B_.box(T(bx,bf,0,ba)@Matrix.Translation((u,0,land.V-2+ar+(1.8 if ar else 0))),.86,5,5.4-ar-(1.8 if ar else 0)+.6*(1-(u/17)**2))
    [B_.box(T(bx,bf,0,ba)@Matrix.Translation((u,s*2.3,land.V+3.4+.6*(1-(u/17)**2))),.86,.45,1.1) for s in(-1,1)]
B_.obj('bridge0',STONE)
# ---- the outworks: curtain walls and the plinths every piece stands on
C_=U();Ct=U()
def wall(a,b,h):
    ax,af,bx_,bf_=P[a][0],P[a][1],P[b][0],P[b][1];L=math.hypot(bx_-ax,bf_-af);n=round(L/2.2);an=math.atan2(bf_-af,bx_-ax)
    for i in range(n):
        t=(i+.5)/n;x,f=ax+(bx_-ax)*t,af+(bf_-af)*t;g=float(land.rule(x,f));g=round(g/.6)*.6;C_.box(T(x,f,g-5,an),L/n+.02,1.9,h+5,(.93,.9,.86),o=i*L/n);C_.box(T(x,f-.7,g+h,an),1.1,.55,1.15,(.95,.92,.88));Ct.box(T(x,f-.1,g+h-.1,an),L/n+.02,2.2,.22)
for a,b,h in(('wb','gate',5),('gate','eb',5),('wb','wt',5.5),('eb','et',5.5),('wt','keep',6),('et','keep',6)):wall(a,b,h)
for k,(x,f,w,h,d,g) in P.items():
    if k=='cannon':continue
    if k in('wb','eb','wt','et'):C_.lathe(T(x,f,g),[(w*.5+1.8,-9),(w*.5+.5,.35),(.1,.36)],40,col=(.86,.83,.8))
    else:C_.box(T(x,f,g-9),w*.92,d*.98,9.35,(.86,.83,.8))
C_.obj('curtain',STONE);Ct.obj('ctrim',TRIM);rd=U()
for i in range(60):
    t=i/60;x=2.6*math.sin(t*5)*t-22*t*t;f=P['gate'][1]-P['gate'][4]*.36-6.5-t*28;y=float(land.height(np.array([x]),np.array([f]))[0][0]);0
f0=P['gate'][1]-P['gate'][4]*.36-6.4;[rd.box(T(0,f0-i*.62,-3.9-max(0,i-8)*.55-14),3.8 if i>8 else 5.2,.66,14,(1.1,1,.88)) for i in range(34)];[rd.box(T(s*2.0,f0-i*.62,-3.9-max(0,i-8)*.55-1),.4,.66,1.9,(1,.95,.85)) for i in range(9,34) for s in(-1,1)]
rd.obj('causeway',STONE)
for k in P:
    with layer(k):UP[k](k)
    if k!='cannon':
        with layer(k+'_x'):down(k)
print('fort',time.time()-t0)
# ---- your own battery: flags underfoot, a parapet open in front of the mat, two bronze-bound guns
FP=4.2;n=N('flags');p=n.pos();uv=n.scale(p,(1,1,1));br=n.n('TexBrick',offset=.37,offset_frequency=2,squash=1.35,squash_frequency=3);n.l(n.mix(.03,uv,n.n('TexNoise').outputs[1]),br.inputs['Vector']);br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=1.15;br.inputs['Row Height'].default_value=.72;br.inputs['Mortar Size'].default_value=.014;br.inputs['Mortar Smooth'].default_value=.4;br.inputs['Color1'].default_value=(.42,.42,.42,1);br.inputs['Color2'].default_value=(1,1,1,1);br.inputs['Mortar'].default_value=(.12,.13,.07,1);br.inputs['Bias'].default_value=0
c=n.mix(.55,hsv(n,n.img(TEX+'rock_face_03_d.jpg',p,1/2.4),.38,2.0),(.60,.52,.41));c=n.mix(.7,c,n.mix(1,c,br.outputs[0],'MULTIPLY'));dm=n.ramp(n.noise(.45,5,p),.5,.68);c=n.mix(n.math('MULTIPLY',dm,.4),c,n.mix(1,c,(.45,.44,.42),'MULTIPLY'));hh=n.math('ADD',n.math('MULTIPLY',br.outputs[1],-1.),n.math('MULTIPLY',n.noise(3,7,p,.65),.35));FLAGS=n.bsdf(n.mix(br.outputs[1],c,(.13,.125,.07)),n.ramp(dm,2.2,-.1),bump=hh,bs=.6,bd=.03)
mesh('deck',[(-27,-24,0),(27,-24,0),(27,FP+.4,0),(-27,FP+.4,0)],[(0,1,2,3)],FLAGS)
D_=U();Dt=U();D_.box(T(0,FP+.35,-9),54,1.0,8.98)
for s in(-1,1):D_.box(T(s*16.5,FP,0),21,1.0,.86);Dt.box(T(s*16.5,FP,.86),21.1,1.24,.14);D_.box(T(s*6.0,FP,0),.02,1,.8)
Dt.box(T(0,FP+.32,-.1),12.2,.95,.13);D_.box(T(0,-17,-1),54,1.6,7);D_.obj('dwall',OURS);Dt.obj('dtrim',TRIM)
def pile(x,f,r=.115,n=3):
    b=FB()
    for l in range(n):
        for i in range(n-l):
            for j in range(n-l):b.lathe(T(x+(i-(n-l-1)/2)*2*r,f+(j-(n-l-1)/2)*2*r,r+l*r*1.42),[(r*math.cos(t),r*math.sin(t)) for t in np.linspace(-1.57,1.57,12)],22)
    b.obj('shot',IRON,True)
gun(-5.35,1.35,0,1.75,.06);gun(5.55,1.6,0,1.75,-.08);pile(-7.1,2.3);pile(7.3,2.4);[pile(s*9.4,2.6,.1) for s in(-1,1)]
bar=model('wine_barrel_01',M=T(-8.6,1.3,0)@Matrix.Scale(1.35,4));copies(bar,T(-.2,-1.15,0));copies(bar,T(17.0,-.2,0));model('wooden_bucket_02',M=T(-3.35,2.75,0)@Matrix.Scale(.95,4))
rm=U();rm.lathe(T(-3.9,.6,.10)@Matrix.Rotation(1.55,4,'X')@Matrix.Rotation(0,4,'Z'),[(.028,0),(.028,2.7),(.085,2.72),(.09,3.0),(.03,3.02)],12);rm.obj('ram',TIM,True)
crk=copies(ST[:1],Matrix.Identity(4));bpy.data.objects.remove(crk[0])
def mytower(s,hit):
    x,f=s*14.5,9.;g=-1.5
    if hit:
        S=U();n=40;hh=lambda i:5.2+2.3*mn.noise(Vector((i*.5,s*5,3)))+1.3*mn.noise(Vector((i*1.7,s*9,1)))+(1.8*s*-math.sin(i*6.283/n))
        for i in range(n):
            a,b=i*6.283/n,(i+1)*6.283/n;y=round(hh(i%n)/.42)*.42;g3=lambda r,t,z:Vector((x+r*math.sin(t),f-r*math.cos(t),g+z));r=4.35
            for r0,r1,c in((r,r,(1,1,1)),(r-1.2,r-1.2,(.75,.72,.68))):S.q((g3(r0,a,-6),g3(r0,b,-6),g3(r1,b,y),g3(r1,a,y)),[(a*r,-6),(b*r,-6),(b*r,y),(a*r,y)],c)
            S.q((g3(r,a,y),g3(r,b,y),g3(r-1.2,b,y),g3(r-1.2,a,y)),[(a*r,0),(b*r,0),(b*r,1.2),(a*r,1.2)],(1.2,1.15,1.05))
            for t in(a,b):S.q((g3(r,t,-1),g3(r-1.2,t,-1),g3(r-1.2,t,y),g3(r,t,y)),[(0,-1),(1.2,-1),(1.2,y),(0,y)],(1,.95,.87))
        S.obj('mstub',OURS);stones(x,f,lambda a,b:g+2.4,3.0,3.0,60,.35,1.0,1.8);stones(x-s*1.5,FP-1.9,lambda a,b:0,3.3,1.5,34,.18,.75,.15);return
    with PC(OURS) as (S,Tr,D):drum(S,Tr,D,x,f,g,26,4.3,4.0,.45,mer=1.25);loop((S,Tr,D),ringM(x,f,g+11,4.32,-s*.75),1.9);loop((S,Tr,D),ringM(x,f,g+5.8,4.4,-s*.95),1.6)
    cone(x,f,g+26,3.7,6,BLUET);flagat(x,f,g+31.5,4,2.8,1.7,BLUE,1)
def mywall(s,hit):
    if hit:
        stones(s*12,FP-.1,lambda a,b:.95,5.6,.4,34,.18,.7,.2);stones(s*11,FP-1.7,lambda a,b:0,5,1.2,40,.12,.55,.05);return
    S,Tr=U(),U()
    for k in range(7):x=s*(6.9+k*2.9);S.box(T(x,FP,1.0),1.75,.95,1.2);Tr.box(T(x,FP,2.2),1.95,1.16,.16)
    S.obj('mer',OURS);Tr.obj('mert',TRIM)
def bunting():
    A,C=Vector((-10.6,8.2,8.0)),Vector((10.6,8.2,8.0));q=lambda t:A.lerp(C,t)-Vector((0,0,1.15*4*t*(1-t)));tube([tuple(q(i/40)) for i in range(41)],.03,DTIM);cs=[(.05,.17,.55),(.82,.76,.60),(.72,.42,.07)];n=N('bunt');at=n.n('Attribute');at.attribute_name='col';m=n.bsdf(n.mix(n.ramp(n.noise(5,4,n.pos()),.3,.7),at.outputs[0],n.mix(1,at.outputs[0],(.65,.65,.65),'MULTIPLY')),.85)
    b=FB()
    for i in range(1,24):
        t=i/24;p=q(t);r=.33;tw=.18*math.sin(i*2.1)
        for k in range(4):
            z0,z1=k/4,(k+1)/4;g=lambda z,sd:p+Vector((sd*r*(1-z),tw*z+.05*math.sin(z*5+i),-.72*z));b.quad(tuple(g(z0,-1)),tuple(g(z0,1)),tuple(g(z1,1)),tuple(g(z1,-1)),cs[i%3])
    b.obj('bunting',m,True)
for i,fn in enumerate((lambda h:mytower(-1,h),lambda h:None if h else bunting(),lambda h:mytower(1,h),lambda h:mywall(-1,h),lambda h:mywall(1,h))):
    with layer(f'm{i}'):fn(False)
    with layer(f'm{i}_x'):fn(True)
hitmat();[setattr(o,'location',Vector(o.location)) for o in ST];print('deck',time.time()-t0)
# ---- a fine afternoon: a real sky with its cumulus, the sun high behind your left shoulder
SKY=TEX+'kloofendal_48d_partly_cloudy_puresky_8k.hdr';ROT=float(next((a[4:] for a in sys.argv if a.startswith('rot=')),'0'));world(SKY,ROT,(1,1,1),float(next((a[4:] for a in sys.argv if a.startswith('sky=')),'.42')))
w=bpy.context.scene.world;w.mist_settings.start=300;w.mist_settings.depth=9000
if view in EYES:duelcam(view)
elif view=='tee':duelcam('wide')
elif view=='air':viewcam((-150,-60,120),(20,170,0),60)
elif view=='fort':viewcam((-10,20,22),(0,150,14),40)
STANDS=[k for k in P if k!='cannon']+['m0','m1','m2','m3','m4','mill'];S1=set(STANDS)
if 'late' in sys.argv:S1={'wb_x','gate_x','eb_x','wt_x','et_x','keep_x','cannon','m0_x','m2','m3_x','m4','mill'}
if 'mid' in sys.argv:S1={'wb','gate_x','eb','wt_x','et','keep','m0_x','m1','m2','m3','m4_x','mill'}
for k,v in LAY.items():
    for o in v:o.hide_render=k not in S1
for o in GUN0:o.hide_render=True
W,Hh,SPP=int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]);print('built',time.time()-t0,len(bpy.data.objects))
if 'bake' in sys.argv:
    six=[k for k in P if k!='cannon'];crew=[]
    for k in six:
        x,f,w,h,d,g=P[k]
        if k in('wb','eb'):crew+=[dict(l=k,p=[x+math.sin(a)*w*.27,g+h*.84-1.22,-f+math.cos(a)*w*.27]) for a in(-.55,.15,.8)]
        elif k=='keep':crew+=[dict(l=k,p=[x+q*w,g+h*.80+.1,-f+d*.24]) for q in(-.24,-.05,.18)]
        elif k=='gate':crew+=[dict(l=k,p=[x+q,g+h*.70,-f+1.5]) for q in(-1.5,1.6)]
    bake('forts',OUT,six+['m0','m1','m2','m3','m4','mill'],tuple(P)+tuple(k+'_x' for k in six)+('mill',),('m0','m0_x','m1','m2','m2_x','m3','m3_x','m4','m4_x'),{**{k+'_x':(k,) for k in six+['m0','m2','m3','m4']},'cannon':six},exp=.85,extra=dict(crew=crew,hub=[mx-1.6,my+15.2,-(mf-4.6)],chim=[[q[0]+2,H(q[0],q[1])+11.5,-q[1]] for q in placed[2::9]][:6]));sys.exit()
if __name__=='__main__' and 'nolook' not in sys.argv:render(sys.argv[2],W,Hh,SPP,passes='exr' in sys.argv,exposure=float(next((a[4:] for a in sys.argv if a.startswith('exp=')),'0')));print('done',time.time()-t0)
