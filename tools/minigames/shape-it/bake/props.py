from bl import *
from mathutils import noise as mn
only=sys.argv[1:] ;P=TEX
def ortho(x0,x1,z0,z1,px,el=0):
    c=bpy.data.cameras.new('o');c.type='ORTHO';w,h=x1-x0,z1-z0;c.ortho_scale=max(w,h);c.clip_end=1000;o=link(bpy.data.objects.new('o',c));o.location=((x0+x1)/2,-200,(z0+z1)/2);o.rotation_euler=(math.pi/2,0,0);bpy.context.scene.camera=o
    return (px,round(px*h/w)) 
EX=[0]
def day():
    EX[0]=.42
    sun=bpy.data.lights.new('sun','SUN');sun.energy=4.3;sun.angle=.012;sun.color=(1,.90,.76);so=link(bpy.data.objects.new('sun',sun));so.rotation_euler=Vector((.70,.42,-.58)).to_track_quat('-Z','Y').to_euler();amb((.46,.62,.9),.85)
def amb(c,k):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(*c,1);b.inputs[1].default_value=k
def go(name,x0,x1,z0,z1,px,spp=48):
    if only and name not in only:return
    W,H=ortho(x0,x1,z0,z1,px);render(OUT+'cards/'+name,W,H,spp,film=True,exposure=EX[0]);print(name,W,H)
def want(*n):return not only or any(a in only for a in n)
hexc=lambda h:tuple((int(h[i:i+2],16)/255)**2.2 for i in(1,3,5))
RED,ORG,YEL,GRN,BLU,PUR,CRM,TEAL=map(hexc,('#d3271a','#f07a1e','#f6b91c','#1f9a58','#1d62c4','#64309f','#f6efdf','#129a99'))
def cloth(name,tr=.35):
    n=N(name);at=n.n('Attribute');at.attribute_name='col';d=n.n('BsdfPrincipled');d.inputs['Roughness'].default_value=.42;t=n.n('BsdfTranslucent');m=n.n('MixShader');m.inputs[0].default_value=tr;n.l(at.outputs[0],d.inputs['Base Color']);n.l(at.outputs[0],t.inputs[0]);n.l(d.outputs[0],m.inputs[1]);n.l(t.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);return n.m
def tube(pts,r,m):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;s=c.splines.new('POLY');s.points.add(len(pts)-1);[setattr(s.points[i],'co',(*q,1)) for i,q in enumerate(pts)];c.materials.append(m);return link(bpy.data.objects.new('t',c))
def wick():
    n=N('wicker');q=n.pos();a=n.n('TexWave');a.inputs['Scale'].default_value=26;a.bands_direction='Z';n.l(q,a.inputs[0]);b=n.n('TexWave');b.inputs['Scale'].default_value=20;b.bands_direction='X';n.l(q,b.inputs[0]);h=n.math('MULTIPLY',a.outputs[1],b.outputs[1]);return n.bsdf(n.mix(h,(.17,.075,.025),(.62,.36,.15)),.8,bump=h,bs=.6,bd=.01)
def design(k,g,v): # g: gore position 0..24, v 0 throat .. 1 crown
    i=int(g)%24;f=g%1
    if k==0:return (RED,YEL,RED,CRM)[i%4] if v<.86 else RED
    if k==1:return (RED,ORG,YEL,GRN,BLU,PUR)[int((g/2+v*9))%6]
    if k==2:
        if v>.80 or v<.18:return BLU
        z=.48+.10*abs(((g/3)%1)*2-1);return RED if abs(v-z)<.045 else (YEL if abs(v-z-.09)<.02 else CRM)
    if k==3:return ((YEL,GRN)[(i+int(v*22))%2]) if .34<v<.62 else (GRN if v>.86 or v<.16 else YEL)
    if k==4:
        if v>.82:return YEL
        if v<.17:return ORG
        x=((g/4)%1-.5)*4;y=(v-.52)*16;a=math.atan2(y,x);r=math.hypot(x,y);q=((a-math.pi/2)/(2*math.pi/5)+.5)%1-.5;q=abs(q)*2*math.pi/5;return YEL if r*(math.cos(q)+math.sin(q)*1.55)<1.9 else PUR
    if k==5:return (BLU,CRM)[int(v*11)%2] if v<.9 else BLU
    if k==6:return (ORG,CRM)[int(g/2+v*5)%2] if v<.88 else ORG
    x=((g/2)%1-.5)*2;y=(v-.55)*14;return RED if abs(x)+abs(y)<.8 else (CRM if .43<v<.67 else (YEL if .40<v<.70 else TEAL))
def balloon(k):
    reset();day();NG,NU,NV=24,1440,560;v=[];f=[];c=[]
    def R_(t): # t 0 throat..1 crown -> radius, height (D=1)
        a=t*math.pi*.5
        if t<.42:u=t/.42;return .115+(.5-.115)*(math.sin(u*math.pi/2)**.92),.17+.60*u-.06*math.sin(u*math.pi)
        u=(t-.42)/.58;return .5*math.cos(u*math.pi/2)**.86 if u<1 else 0,.77+.50*math.sin(u*math.pi/2)
    for j in range(NV+1):
        r,z=R_(j/NV);t=j/NV
        for i in range(NU):
            g=i/NU*NG;b=1+.034*abs(math.sin(math.pi*g))*min(1,t*3)*(1 if t<.97 else 0)-.010;a=i/NU*2*math.pi;w=1+.006*mn.noise(Vector((math.cos(a)*5,math.sin(a)*5,z*7)));v.append((r*b*w*math.cos(a),r*b*w*math.sin(a),z))
    for j in range(NV):
        for i in range(NU):
            f.append((j*NU+i,j*NU+(i+1)%NU,(j+1)*NU+(i+1)%NU,(j+1)*NU+i));g=(i+.5)/NU*NG;q=design(k,g+3.0,(j+.5)/NV);s=.55 if min(g%1,1-g%1)<.03 else 1;c.append(tuple(x*s for x in q))
    mesh('env',v,np.array(f),cloth('cl'),True,col=np.array(c,np.float32))
    st=flat('steel',(.5,.52,.55),.3,1);rp=flat('rp',(.12,.09,.06),.8);b=B();w=.052
    for z,hh,k_ in((-.085,.085,1),):b.box(T(0,0,z,.35),w*2,w*2,hh)
    b.obj('bk',wick());b=B();b.box(T(0,0,-.006,.35),w*2.2,w*2.2,.012,(.28,.12,.05));b.box(T(0,0,-.09,.35),w*2.1,w*2.1,.01,(.2,.1,.05));b.obj('lip',cloth('lth',0))
    for i in range(4):a=.35+math.pi/4+i*math.pi/2;x,y=w*1.35*math.cos(a),w*1.35*math.sin(a);tube([(x,y,0),(x*.75,y*.75,.075)],.0045,st);[tube([(x*.75,y*.75,.075),(.115*math.cos(a+d),.115*math.sin(a+d),.175)],.0018,rp) for d in(-.35,.35)]
    b=B();b.lathe(T(0,0,.062),[(.014,0),(.02,.004),(.02,.022),(.012,.026)],14);b.obj('burn',st,True)
    for x in(-.018,.02):b=B();b.lathe(T(x,-.02,0),[(.011,0),(.011,.01),(.013,.024),(.008,.034),(.001,.036)],12,(.10,.13,.2));b.obj('hd',cloth('h',0),True)
    go(f'balloon{k}',-.56,.56,-.10,1.32,460,40)
for k in range(8):
    if want(f'balloon{k}'):balloon(k)
def sack(b,x,y,z,s):b.lathe(T(x,y,z),[(.01,0),(.32*s,.04*s),(.42*s,.3*s),(.40*s,.7*s),(.28*s,.95*s),(.09*s,1.08*s),(.14*s,1.2*s),(.01,1.24*s)],22,(.50,.33,.17))
for k,cc in enumerate((RED,BLU,ORG)):
    if not want(f'stream{k}'):continue
    reset();day();rp=flat('rp',(.62,.48,.30),.9);tube([(.03*math.sin(z),0,z) for z in np.linspace(1.2,25,40)],.07,rp);b=B()
    for i in range(9):
        zt=23.6-i*2.45;co=cc if i%2==0 else CRM;m=14;s=1 if i%2 else -1
        for u in range(m):
            for q in(0,1):pass
        rows=[]
        for u in range(m+1):
            t=u/m;x=s*t*1.95;y=.28*math.sin(t*5+i*1.7)*t;hh=.92*(1-t*.86);zz=zt-.92-.12*t*t*2;rows.append(((x,y,zz+hh),(x,y,zz-hh)))
        for a,c in zip(rows,rows[1:]):b.quad(a[1],c[1],c[0],a[0],co)
    b.obj('fl',cloth('cl',.4),True);b=B();sack(b,0,0,-.35,1.25);b.obj('sk',cloth('s',0),True);go(f'stream{k}',-2.2,2.2,-.5,25,250,40)
def ringT(r,t,mat,cf,n=240,m=20):
    v=[];f=[];c=[]
    for i in range(n):
        a=i*2*math.pi/n
        for j in range(m):b=j*2*math.pi/m;v.append(((r+t*math.cos(b))*math.cos(a),t*math.sin(b),(r+t*math.cos(b))*math.sin(a)))
    for i in range(n):
        for j in range(m):f.append((i*m+j,i*m+(j+1)%m,((i+1)%n)*m+(j+1)%m,((i+1)%n)*m+j));c.append(cf(i/n))
    return mesh('r',v,np.array(f),mat,True,col=np.array(c,np.float32))
if want('hoop'):
    reset();day();rp=flat('rp',(.5,.36,.2),.9);ringT(1,.055,cloth('w',0),lambda a:(CRM,RED)[int(a*32)%2]);ringT(.25,.03,flat('gold',(1,.62,.16),.22,1,emit=(1,.55,.1),es=.25),lambda a:(1,1,1))
    for i in range(16):
        a=(i+.5)*math.pi/8;L=[(math.cos(a)*(1+.07*math.cos(q)),.07*math.sin(q),math.sin(a)*(1+.07*math.cos(q))) for q in np.linspace(0,6.3,16)];tube(L,.011,rp)
    for i in range(4):a=math.pi/4+i*math.pi/2;tube([(math.cos(a)*r,0,math.sin(a)*r) for r in(.27,.95)],.009,rp)
    go('hoop',-1.12,1.12,-1.12,1.12,768,40)
if want('blimp'):
    reset();day();cx,cz,A,Bb=.95,-.16,3.35,1.02;NU,NV=1900,760;v=[];f=[];c=[]
    PEARL,COB,GLD=hexc('#f7f2e8'),hexc('#1746a8'),hexc('#f7b21c')
    def smooth(a,b,x):t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)
    for i in range(NU+1):
        s=-1+2*i/NU;r=(1-abs(s)**(2.15 if s<0 else 1.9))**(.5 if s<0 else .72) if abs(s)<1 else 0
        for j in range(NV):
            a=j*2*math.pi/NV;x=cx+s*A;y=-r*Bb*math.cos(a);z=cz+r*Bb*math.sin(a);d=max(abs(x)-1.12,abs(z)-.56);k=1-smooth(0,.42,d)
            if math.cos(a)>0:y=y+(-.90-y)*k
            v.append((x,y,z))
    for i in range(NU):
        for j in range(NV):
            f.append((i*NV+j,i*NV+(j+1)%NV,(i+1)*NV+(j+1)%NV,(i+1)*NV+j));s=-1+2*(i+.5)/NU;a=(j+.5)*2*math.pi/NV;h=math.sin(a) if math.cos(a)>-.2 else 1;w=h+.42-.75*max(0,s+.15)**1.5-.10*math.sin(s*3)
            co=COB if w<0 else GLD if w<.07 else CRM if w<.10 else RED if w<.21 else CRM if w<.24 else TEAL if w<.30 else PEARL
            if s<-.965:co=COB
            gg=abs(((s+1)*9)%1-.5);co=tuple(q*(.86 if gg>.485 else 1) for q in co);c.append(co)
    m=N('hull');at=m.n('Attribute');at.attribute_name='col';b_=m.n('BsdfPrincipled');m.l(at.outputs[0],b_.inputs['Base Color']);b_.inputs['Roughness'].default_value=.26;b_.inputs['Coat Weight'].default_value=.4;m.l(b_.outputs[0],m.out.inputs[0]);mesh('h',v,np.array(f),m.m,True,col=np.array(c,np.float32))
    # the sun emblem on the shoulder
    e=B();ex,ez=-1.88,-.02
    def onhull(x,z):
        s=(x-cx)/A;r=(1-abs(s)**2.15)**.5*Bb;q=min(.98,abs(z-cz)/max(r,.01));return -r*math.sqrt(1-q*q)-.012
    def tri(p,q,r_,co):n=len(e.v);e.v+=[(a,onhull(a,b)-.004,b) for a,b in(p,q,r_)];e.f.append((n,n+1,n+2));e.c.append(co)
    for i in range(16):
        a=i*math.pi/8;l=.28 if i%2==0 else .23
        for s0,s1 in((-1,0),(0,1)):tri((ex+.15*math.cos(a+s0*.17),ez+.15*math.sin(a+s0*.17)),(ex+.15*math.cos(a+s1*.17),ez+.15*math.sin(a+s1*.17)),(ex+l*math.cos(a),ez+l*math.sin(a)),RED if i%2==0 else hexc('#f07a1e'))
    for i in range(40):a,b2=i*math.pi/20,(i+1)*math.pi/20;tri((ex,ez),(ex+.155*math.cos(a),ez+.155*math.sin(a)),(ex+.155*math.cos(b2),ez+.155*math.sin(b2)),GLD)
    e.obj('em',cloth('em',0))
    dk=flat('dk',(.022,.026,.035),.25,.6);br=flat('br',(.75,.50,.18),.22,1)
    def rrect(hw,hh,r,y,n=12):return [(sx*(hw-r)+r*math.cos(a),y,sz*(hh-r)+r*math.sin(a)) for sx,sz,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)) for a in np.radians(np.linspace(a0,a0+90,n))]
    def loft(L,m):
        n=len(L[0]);mesh('f',[p for l in L for p in l],[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(len(L)-1) for i in range(n)],m,False)
    loft([rrect(1.24,.665,.12,-.86),rrect(1.24,.665,.12,-.99),rrect(1.21,.635,.10,-1.02),rrect(1.12,.545,.03,-1.02),rrect(1.085,.51,.012,-.93)],dk);loft([rrect(1.225,.65,.11,-1.012),rrect(1.215,.64,.105,-1.03),rrect(1.195,.62,.10,-1.03),rrect(1.185,.61,.09,-1.015)],br)
    mesh('scr',[(-1.09,-.935,-.515),(1.09,-.935,-.515),(1.09,-.935,.515),(-1.09,-.935,.515)],[(0,1,2,3)],flat('s',(.004,.006,.01),.2))
    g=B();q=rrect(1.165,.59,.07,-1.022,2);per=[]
    for i in range(38):x=-1.13+i*2.26/37;[g.lathe(T(x,-1.025,z),[(.001,-.016),(.016,0),(.001,.016)],10) for z in(.59,-.59)]
    for i in range(17):z=-.52+i*1.04/16;[g.lathe(T(x,-1.025,z),[(.001,-.016),(.016,0),(.001,.016)],10) for x in(1.165,-1.165)]
    g.obj('led',glow('led',(1,.62,.22),7),True)
    # gondola, windows, engine pods
    G=B();gx=-.15
    def cap(M,l,r,col,b):b.lathe(M@Matrix.Rotation(math.pi/2,4,'Y')@Matrix.Translation((0,0,-l/2)),[(.001,-r),(r*.6,-r*.8),(r*.95,-r*.3),(r,0),(r,l),(r*.92,l+r*.35),(r*.5,l+r*.9),(.001,l+r)],24,col)
    cap(T(gx,-.12,-1.24)@Matrix.Diagonal((1,1,.78,1)),.95,.17,(.9,.88,.84),G);G.box(T(gx,-.12,-1.17),.9,.10,.14,(.05,.07,.11));cap(T(gx+.45,-.52,-1.28),.22,.075,(.72,.1,.06),G);G.box(T(gx+.45,-.32,-1.29),.05,.4,.03,(.3,.3,.33));G.obj('gon',cloth('gm',0),True)
    W_=B()
    for i in range(8):W_.box(T(gx-.45+i*.128,-.285,-1.27),.095,.01,.10)
    W_.obj('w',glow('w',(1,.70,.36),2.2));pr=B();pr.lathe(T(gx+.70,-.52,-1.28)@Matrix.Rotation(math.pi/2,4,'Y'),[(.001,0),(.16,.004)],28);pn=N('pr');t=pn.n('BsdfTransparent');d=pn.n('BsdfDiffuse');ms=pn.n('MixShader');ms.inputs[0].default_value=.35;pn.l(t.outputs[0],ms.inputs[1]);pn.l(d.outputs[0],ms.inputs[2]);pn.l(ms.outputs[0],pn.out.inputs[0]);pr.obj('p',pn.m)
    fn=B()
    for a in(90,-90,0):
        d=Vector((0,-1 if a==0 else 0,1 if a==90 else -1 if a==-90 else 0));n=len(fn.v);
        for o in(-.03,.03):
            sd=Vector((0,1,0)) if a else Vector((0,0,1));fn.v+=[tuple(Vector((x,0,cz))+d*h+sd*o) for x,h in((3.1,.45),(3.65,1.25),(4.25,1.25),(4.15,.25))]
        fn.f+=[(n,n+1,n+2,n+3),(n+4,n+5,n+6,n+7)]+[(n+i,n+(i+1)%4,n+4+(i+1)%4,n+4+i) for i in range(4)];fn.c+=[RED]*6
    fn.obj('fin',cloth('fc',0));go('blimp',-2.6,4.4,-1.75,1.25,1700,48)
# ---------------- the Launch Bay
def metal(name,tint,rough=.4,met=.75,k=1/1.4):
    n=N(name);p=n.pos();a=n.img(P+'metal_plate_02_d.jpg',p,k);bw=n.n('RGBToBW');n.l(a,bw.inputs[0]);at=n.n('Attribute');at.attribute_name='col';c=n.mix(.5,tint,n.mix(1,tint,n.mix(n.ramp(bw.outputs[0],.05,.75),(.3,.3,.3),(1.6,1.6,1.6)),'MULTIPLY'));c=n.mix(1,c,at.outputs[0],'MULTIPLY');return n.bsdf(c,n.math('ADD',rough-.1,n.math('MULTIPLY',n.noise(2.5,6,p,.7),.3)),met,bump=bw.outputs[0],bs=.2,bd=.02)
def bayl():
    EX[0]=.25
    sun=bpy.data.lights.new('sun','SUN');sun.energy=4.5;sun.angle=.01;sun.color=(1,.9,.76);so=link(bpy.data.objects.new('sun',sun));so.rotation_euler=Vector((.80,.45,-.40)).to_track_quat('-Z','Y').to_euler();amb((.30,.34,.62),.55)
if want('pylon'):
    reset();bayl();H_,D_,W_=metal('h',(.40,.44,.50)),metal('d',(.12,.135,.16),.35),metal('w',(.75,.77,.8),.35,.3);b,d,w,y,r=B(),B(),B(),B(),B()
    for s in(-1,1):
        d.box(T(s*.62,0,1.5),.26,.9,37)
        for z in np.arange(2,38,1.5):
            v0,v1=Vector((s*.55,-.3,z)),Vector((-s*.55,-.3,z+1.5));q=v1-v0
            if s>0:d.box(Matrix.Translation(v0)@q.to_track_quat('Z','Y').to_matrix().to_4x4(),.09,.09,q.length)
    for z in np.arange(3,38,5.0):
        b.box(T(0,-.1,z),1.75,1.3,.95);w.box(T(0,-.78,z+.12),1.35,.1,.7);b.box(T(-.72,-.82,z+.2),.16,.12,.5,(.4,.4,.4));b.box(T(.72,-.82,z+.2),.16,.12,.5,(.4,.4,.4));y.box(T(.45,-.85,z+.2),.26,.05,.08)
    for z,ww,hh in((0,2.7,.5),(.5,2.3,.5),(1.0,1.8,.7)):b.box(T(0,0,z),ww,ww*.8,hh)
    for s in(-1,1):b.box(T(s*1.15,-.3,0)@Matrix.Rotation(-s*.42,4,'Y'),.3,.6,2.5);w.box(T(s*.95,0,37.6),.35,1.0,1.7)
    b.box(T(0,0,38.2),1.6,1.2,1.0);d.box(T(0,0,39.2),.9,.7,.6)
    b.obj('b',H_);d.obj('d',D_);w.obj('w',W_);y.obj('y',glow('y',(1,.5,.12),12));c=B()
    for z in np.arange(1.9,37.9,.5):c.box(T(0,-.98,z),.22,.05,.42)
    c.obj('c',glow('c',(.10,.72,1),11));go('pylon',-1.5,1.5,0,40,150,48)
if want('ring'):
    reset();bayl();H_,D_,W_=metal('h',(.42,.46,.52)),metal('d',(.12,.135,.16),.35),metal('w',(.78,.8,.83),.35,.3);b,d,w,y=B(),B(),B(),B();n=24
    ringT(1.0,.034,D_,lambda a:(1,1,1));ringT(1.0,.018,glow('c',(.1,.72,1),10),lambda a:(1,1,1)).location=(0,-.035,0)
    for i in range(n):
        a=(i+.5)*2*math.pi/n;M=Matrix.Rotation(-a,4,'Y')@Matrix.Translation((0,0,1.0));big=i%3==0
        (w if big else b).box(M@Matrix.Translation((0,0,-.055)),.16 if big else .11,.12,.026);(w if big else b).box(M@Matrix.Translation((0,0,.03)),.17 if big else .12,.13,.05)
        if big:b.box(M@Matrix.Translation((0,0,.08)),.08,.09,.05);y.box(M@Matrix.Translation((.045,-.07,.045)),.03,.01,.012)
    ringT(.25,.02,flat('g',(1,.62,.16),.2,1,emit=(1,.55,.12),es=1.6),lambda a:(1,1,1))
    for i in range(4):a=math.pi/4+i*math.pi/2;tube([(math.cos(a)*q,0,math.sin(a)*q) for q in(.27,.95)],.007,D_)
    b.obj('b',H_);d.obj('d',D_) if d.v else 0;w.obj('w',W_);y.obj('y',glow('y',(1,.5,.12),12));go('ring',-1.16,1.16,-1.16,1.16,768,48)
def frame(hw,hh,L,m): # rounded frame profile round the screen
    def rr(x,z,r,y,n=8):return [(sx*(x-r)+r*math.cos(a),y,sz*(z-r)+r*math.sin(a)) for sx,sz,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)) for a in np.radians(np.linspace(a0,a0+90,n))]
    R_=[rr(hw+o,hh+o,max(.004,.012+o*.6),y) for o,y in L];n=len(R_[0]);mesh('f',[p for l in R_ for p in l],[(k*n+i,k*n+(i+1)%n,(k+1)*n+(i+1)%n,(k+1)*n+i) for k in range(len(R_)-1) for i in range(n)],m)
SW,SH=.351,.5
if want('monitor'):
    reset();bayl();area((-.8,-3,1.2),(0,0,0),(.6,.8,1),26,1,1);H_,D_=metal('h',(.40,.44,.50),.35,.8,2.2),metal('d',(.10,.115,.14),.3,.8,2.2);frame(SW,SH,[(.105,.10),(.105,-.05),(.085,-.075),(.03,-.075),(.02,-.05),(-.004,-.03)],H_);mesh('s',[(-SW,-.03,-SH),(SW,-.03,-SH),(SW,-.03,SH),(-SW,-.03,SH)],[(0,1,2,3)],flat('s',(.003,.005,.008),.15));b,d,y,c=B(),B(),B(),B()
    for sx in(-1,1):
        for sz in(-1,1):d.box(T(sx*(SW+.07),-.07,sz*(SH+.07)-.045),.10,.05,.09);d.lathe(Matrix.Translation((sx*(SW+.07),-.10,sz*(SH+.07)))@Matrix.Rotation(math.pi/2,4,'X'),[(.018,0),(.018,.012),(.001,.013)],8)
        for z in np.arange(-.3,.31,.06):d.box(T(sx*(SW+.068),-.078,z),.045,.012,.028)
    c.box(T(0,-.085,-SH-.068),.34,.02,.016);[y.box(T(-.26+i*.035,-.085,-SH-.068),.016,.02,.016) for i in range(3)]
    d.box(T(.12,0,SH+.10),.13,.10,.10);b.lathe(T(.12,0,SH+.18),[(.045,0),(.045,.9)],18);d.lathe(T(.12,0,SH+.17),[(.07,0),(.07,.05),(.05,.07)],18);tube([(.20,.0,SH+.08),(.25,0,SH+.2),(.19,0,SH+.36),(.18,0,SH+.8)],.012,flat('cb',(.02,.02,.022),.6))
    b.obj('b',H_,True);d.obj('d',D_);y.obj('y',glow('y',(1,.5,.12),10));c.obj('c',glow('c',(.15,.75,1),9));go('monitor',-.5,.5,-.66,1.1,520,64)
if want('board'):
    reset();amb((.20,.22,.45),.6);area((-1.2,-3,1.6),(0,0,.1),(1,.68,.38),60,1.2,1.2);BR=flat('brass',(.78,.46,.15),.24,1);LQ=flat('lacq',(.045,.006,.012),.16,.0);frame(SW,SH,[(.115,.08),(.115,-.04),(.10,-.06),(.085,-.06)],BR);frame(SW,SH,[(.088,-.04),(.028,-.045)],LQ);frame(SW,SH,[(.03,-.03),(.03,-.062),(.012,-.062),(-.003,-.03)],BR)
    mesh('s',[(-SW,-.028,-SH),(SW,-.028,-SH),(SW,-.028,SH),(-SW,-.028,SH)],[(0,1,2,3)],flat('s',(.004,.003,.006),.15));g=B()
    for i in range(12):x=-SW-.055+i*(2*SW+.11)/11;[g.lathe(T(x,-.055,z),[(.001,-.017),(.017,0),(.001,.017)],12) for z in(-SH-.058,SH+.058)]
    for i in range(1,16):z=-SH-.058+i*(2*SH+.116)/16;[g.lathe(T(x,-.055,z),[(.001,-.017),(.017,0),(.001,.017)],12) for x in(-SW-.057,SW+.057)]
    g.obj('blb',glow('b',(1,.60,.22),6),True)
    # the crest: a stepped fan with the title in neon
    n=24;y0=SH+.115;pts=[(-.40,0),(-.40,.12)]+[(.40*math.cos(a)*-1 if 0 else -.36*math.cos(a),.12+.16*math.sin(a)) for a in np.linspace(0,math.pi,n)]+[(.40,.12),(.40,0)]
    for o,yy,m in((.0,-.02,BR),(-.022,-.032,LQ)):
        q=[(x*(1+o/.4),yy,y0+max(z*(1+o/.28),-.0)-(.0 if z else -.018*(o!=0))) for x,z in pts];mesh('cr',q+[(x,.05,z) for x,_,z in q],[tuple(range(len(q)))]+[(i,(i+1)%len(q),len(q)+(i+1)%len(q),len(q)+i) for i in range(len(q))],m)
    for txt,s,z in(('THE SHOW',.115,.055),):
        c=bpy.data.curves.new('t','FONT');c.body=txt;c.size=s;c.align_x='CENTER';c.bevel_depth=.0025;c.extrude=.003;c.materials.append(glow('n',(1,.25,.42),7));o=link(bpy.data.objects.new('t',c));o.location=(0,-.045,y0+z);o.rotation_euler=(math.pi/2,0,0)
    for i in range(5):a=math.pi*(.22+.14*i);tube([(-.09*math.cos(a),-.04,y0+.155+.03*math.sin(a)),(-.20*math.cos(a),-.04,y0+.155+.085*math.sin(a))],.004,glow(f'r{i}',(1,.62,.22),6))
    for s in(-1,1):tube([(s*.27,.02,y0+.05),(s*.27,.02,1.3)],.009,BR)
    go('board',-.5,.5,-.66,1.1,520,64)

# ---------------- Cloud Fiesta's novelty balloons and its biplane
def rig(z0,z1,r0,s=.05): # the basket and its ropes under a shape
    b=B();b.box(T(0,0,z0,.35),s*2,s*2,s*1.7);b.obj('bk',wick());b=B();b.box(T(0,0,z0+s*1.6,.35),s*2.2,s*2.2,s*.2,(.28,.12,.05));b.obj('lip',cloth('l2',0));rp=flat('rp',(.12,.09,.06),.8)
    for i in range(8):a=.35+math.pi/8+i*math.pi/4;tube([(s*1.2*math.cos(a),s*1.2*math.sin(a),z0+s*1.7),(r0*math.cos(a),r0*math.sin(a),z1)],.0022,rp)
def surf(fn,nu,nv,mat,cf,name='e'):
    v=[fn(i/nu*2*math.pi,j/nv) for j in range(nv+1) for i in range(nu)];f=[(j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i) for j in range(nv) for i in range(nu)];c=[cf((i+.5)/nu*2*math.pi,(j+.5)/nv) for j in range(nv) for i in range(nu)];return mesh(name,v,np.array(f),mat,True,col=np.array(c,np.float32))
if want('golfball'):
    reset();day();NP=336;pts=[]
    for i in range(NP):z=1-2*(i+.5)/NP;a=i*2.399963;r=math.sqrt(1-z*z);pts.append((r*math.cos(a),r*math.sin(a),z))
    from mathutils import kdtree
    kd=kdtree.KDTree(NP);[kd.insert(Vector(q),i) for i,q in enumerate(pts)];kd.balance()
    def gb(a,t):
        z=-math.cos(t*math.pi);r=math.sqrt(max(0,1-z*z));d=Vector((r*math.cos(a),r*math.sin(a),z));q=kd.find(d)[2]/.092;R0=.5-(.013*(1-q*q)**1 if q<1 else 0);p=d*R0
        if t<.12:k=1-t/.12;p.x*=1-.0*k;p.z-=.07*k*k
        return (p.x,p.y,p.z+.62)
    surf(gb,900,450,cloth('gb',.3),lambda a,t:(.93,.92,.88) if t>.05 else RED);rig(-.09,.10,.10);go('golfball',-.56,.56,-.10,1.16,400,40)
if want('teapot'):
    reset();day();cl=cloth('tp',.3);PK=hexc('#ee6f94')
    from scipy.interpolate import PchipInterpolator as PI;kt=[0,.05,.2,.45,.65,.8,.9,1];Pr,Pz=PI(kt,[.10,.20,.42,.52,.46,.33,.27,.001]),PI(kt,[.14,.17,.27,.50,.68,.79,.82,.90])
    def body(a,t):
        prof=float(Pr(t));z=float(Pz(t));b=1+.02*abs(math.sin(a*10));return (prof*b*math.cos(a),prof*b*math.sin(a),float(z))
    surf(body,600,220,cl,lambda a,t:PK if t<.36 or .56<t<.8 else (CRM if (t>.8 or (t-.36)%.2>.03 and t<.56 and (int(a*10/math.pi)%2)) else YEL));surf(lambda a,t:(.055*math.sin(t*math.pi)*math.cos(a),.055*math.sin(t*math.pi)*math.sin(a),.94-.055*math.cos(t*math.pi)),60,24,cl,lambda a,t:YEL,'k')
    def pipe(C,rad,nu=80,nv=80):
        def f(a,t):
            p=C(t);q=(C(min(1,t+.01))-C(max(0,t-.01))).normalized();n=Vector((0,1,0));m=q.cross(n);r=rad(t)*(1+.04*abs(math.sin(a*4)));return tuple(p+n*r*math.cos(a)+m*r*math.sin(a))
        surf(f,nu,nv,cl,lambda a,t:CRM if t>.93 else PK,'p')
    pipe(lambda t:Vector((-.42-.36*t,0,.42+.10*t+.30*t*t)),lambda t:.115-.065*t);pipe(lambda t:Vector((.40+.30*math.sin(t*math.pi)**.8,0,.70-.34*t)),lambda t:.045+.012*math.sin(t*math.pi));rig(-.09,.15,.10);go('teapot',-.86,.86,-.10,1.04,480,40)
if want('fish'):
    reset();day();cl=cloth('fs',.35)
    def fb(a,t):
        x=-.80+1.45*t;h=.36*math.sin(min(1,t*1.12)*math.pi)**.62*(1-.15*t)+.035;w=h*.72;return (x,w*math.cos(a),.62+h*math.sin(a)+.03*math.sin(t*3))
    surf(fb,500,320,cl,lambda a,t:(CRM if (abs(t-.27)<.045 or abs(t-.58)<.05) else (RED if t<.10 else ORG)) if min(abs(t-.27-.047),abs(t-.27+.047),abs(t-.58-.052),abs(t-.58+.052))>.006 else (.02,.02,.03))
    b=B()
    def fan(P,Q,n,c0,c1,ab=.02):
        for i in range(n):
            p0,p1=P(i/n),P((i+1)/n);q0,q1=Q(i/n),Q((i+1)/n);s=ab*(1 if i%2 else -1);b.quad((p0[0],s*.2,p0[1]),(p1[0],-s*.2,p1[1]),(q1[0],-s,q1[1]),(q0[0],s,q0[1]),c0 if i%2 else c1)
    fan(lambda t:(.60,.55+.14*t),lambda t:(.92+.06*math.cos(t*6.28*1)-.10*math.sin(t*math.pi),.24+.76*t),14,ORG,YEL);fan(lambda t:(-.30+.60*t,.93-.07*t),lambda t:(-.10+.58*t,1.06+.10*math.sin(t*math.pi)),12,YEL,ORG);fan(lambda t:(-.05+.25*t,.36+.02*t),lambda t:(.12+.22*t,.16+.08*t),8,YEL,ORG);b.obj('fin',cl,True)
    e=B()
    for r,y,c in((.075,-.215,(.95,.95,.92)),(.04,-.235,(.01,.01,.015))):
        e.lathe(Matrix.Translation((-.56,y,.72))@Matrix.Rotation(math.pi/2,4,'X'),[(r,-.03),(r*.95,.0),(r*.6,.012),(.001,.018)],32,c)
    e.obj('eye',flat('ey',(1,1,1),.2) if 0 else cloth('ey',0),True);rig(-.09,.27,.13);go('fish',-.86,1.04,-.10,1.22,560,40)
if want('biplane'): # 11 m across the wings, nose along +f; a live mesh (it banks and turns), lit as the balloons are
    reset();day();sc=bpy.context.scene;sc.view_settings.exposure=.42;PR,CR,DK,SL=(.55,.035,.02),(.86,.76,.55),(.025,.026,.03),(.6,.61,.63)
    def ov(M,secs,n,col): # a lofted body: (f, half width, half height, centre height)
        for y,a,h,z in secs:
            for i in range(n):q=i*2*math.pi/n;c,s=math.cos(q),math.sin(q);b.v.append(tuple(M@Vector((a*math.copysign(abs(c)**.85,c),y,z+h*math.copysign(abs(s)**.85,s)))))
        k=len(b.v)-n*len(secs)
        for j in range(len(secs)-1):
            for i in range(n):b.f.append((k+j*n+i,k+j*n+(i+1)%n,k+(j+1)*n+(i+1)%n,k+(j+1)*n+i));b.c.append(col(j,i))
    b=B();I=Matrix.Identity(4);ov(I,[(-4.1,.04,.22,.25),(-3.2,.16,.30,.2),(-1.8,.34,.46,.12),(-.6,.46,.60,.08),(.6,.52,.62,.05),(1.6,.56,.60,0),(2.0,.58,.60,0)],26,lambda j,i:CR if 5<=i%26<=6 or 8<=i%26-1<=9 and 0 else PR)
    ov(I,[(1.95,.62,.62,0),(2.1,.70,.70,0),(2.7,.70,.70,0),(2.95,.60,.60,0),(3.0,.50,.50,0),(2.75,.48,.48,0)],26,lambda j,i:YEL if j<3 else SL);ov(I,[(2.76,.48,.48,0),(2.77,.01,.01,0)],26,lambda j,i:DK);b.obj('fus',cloth('f1',0),True)
    b=B()
    for i in range(9):a=i*2*math.pi/9;b.lathe(Matrix.Rotation(a,4,'Y')@Matrix.Translation((0,2.72,.16)),[(.085,0),(.10,.05),(.10,.26),(.05,.31)],10,SL)
    b.lathe(Matrix.Translation((0,2.7,0))@Matrix.Rotation(-math.pi/2,4,'X'),[(.18,0),(.18,.25),(.13,.42),(.001,.52)],16,PR);b.obj('eng',cloth('f2',0),True)
    def wing(z,fc,half,ch,dih,cols): # rounded tips, an aerofoil, ribs picked out as stripes
        N_=22;pr=[(-.5,0),(-.25,.035),(.1,.075),(.35,.075),(.47,.035),(.5,0),(.47,-.02),(.1,-.03),(-.25,-.015)];n=len(pr);k=len(b.v)
        for i in range(-N_,N_+1):
            u=i/N_;c=ch*(1-abs(u)**7*.75) if abs(u)<1 else ch*.2
            for p,q in pr:b.v.append((u*half,fc+p*c,z+q*c*1.15+dih*abs(u)*half))
        for i in range(2*N_):
            for j in range(n):b.f.append((k+i*n+j,k+(i+1)*n+j,k+(i+1)*n+(j+1)%n,k+i*n+(j+1)%n));b.c.append(cols(i-N_,j))
        b.f.append(tuple(k+j for j in range(n)));b.c.append(PR);b.f.append(tuple(k+2*N_*n+j for j in range(n))[::-1]);b.c.append(PR)
    b=B();wc=lambda i,j:PR if abs(i+.5)>17 else ((PR if abs(i+.5)>14 and abs(i+.5)<15.6 else CR));wing(1.30,1.35,5.5,1.5,.0,wc);wing(-.42,.95,5.0,1.4,.035,wc);wing(.32,-3.55,1.75,1.0,0,lambda i,j:CR);b.obj('wing',cloth('f3',.12),True)
    b=B();q=[(-4.35,.0),(-3.5,.15),(-3.65,.95),(-3.95,1.32),(-4.3,1.25),(-4.5,.7)]
    for s in(-.045,.045):b.v+=[(s,y,z+.2) for y,z in q]
    n=len(q);b.f+=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)];b.c+=[PR]*(n+2);b.obj('fin',cloth('f4',0))
    st,wr=flat('st',(.30,.17,.07),.5),flat('wr',(.25,.25,.26),.4,.6)
    for s in(-1,1):
        for x in(3.7,):
            for d in(-.42,.42):tube([(s*x,.95+d,-.40+.035*x),(s*x,1.35+d,1.33)],.045,st)
            tube([(s*.5,1.2,-.35),(s*x,1.4,1.3)],.012,wr);tube([(s*.4,1.4,1.3),(s*x,.95,-.3)],.012,wr)
        for d in(-.4,.45):tube([(s*.38,1.1+d,.5),(s*.62,1.35+d,1.33)],.035,st)
        tube([(s*.42,1.5,-.45),(s*.85,1.75,-1.25)],.05,wr);tube([(s*.42,.7,-.45),(s*.85,1.7,-1.25)],.04,wr);b=B();b.lathe(Matrix.Translation((s*.78,1.72,-1.28))@Matrix.Rotation(s*math.pi/2,4,'Y'),[(.001,0),(.26,.0),(.36,.03),(.38,.09),(.36,.15),(.26,.18),(.001,.18)],22,DK);b.lathe(Matrix.Translation((s*.955,1.72,-1.28))@Matrix.Rotation(s*math.pi/2,4,'Y'),[(.22,0),(.001,.05)],16,CR);b.obj('whl',cloth('f5',0),True)
    tube([(-.8,1.72,-1.28),(.8,1.72,-1.28)],.04,wr);tube([(0,-3.6,0),(0,-4.1,-.35)],.035,wr)
    b=B();b.lathe(T(0,-.55,.62),[(.36,-.08),(.40,.0),(.34,.05),(.30,.0),(.001,-.1)],22,(.10,.045,.02));b.lathe(T(0,-.62,.60),[(.16,0),(.20,.12),(.12,.22),(.001,.22)],14,(.16,.08,.035));b.lathe(T(0,-.62,.84),[(.06,-.03),(.13,.02),(.15,.12),(.11,.23),(.001,.27)],16,(.22,.10,.04));b.box(T(0,-.50,.90),.22,.06,.07,(.04,.05,.06));b.obj('pil',cloth('f6',0),True)
    bakemesh([[o for o in bpy.data.objects if o.type in('MESH','CURVE')]],[Matrix.Identity(4)],OUT+'cards/biplane.bin',64,lim=lambda n:9)
