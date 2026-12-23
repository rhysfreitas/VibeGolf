# ---------- the toys, every one with a job at the alley
def facetex(ch,ink,name):
    def f(c,w,h):
        c.set_source_rgb(*[q**.4545 for q in (.66,.45,.25)]);c.paint();r=random.Random(name)
        for _ in range(260):c.set_source_rgba(.45,.28,.12,.10);c.set_line_width(r.uniform(1,3));x=r.uniform(0,w);c.move_to(x,0);c.curve_to(x+r.gauss(0,8),h*.3,x+r.gauss(0,8),h*.6,x+r.gauss(0,8),h);c.stroke()
        k=[q**.4545 for q in ink];m=w*.085;c.set_source_rgb(*k);c.set_line_width(w*.055);c.rectangle(m,m,w-2*m,h-2*m);c.stroke();txt(c,ch,w/2,h*.715,w*.60,k,'DejaVu Serif')
        for _ in range(300):c.set_source_rgba(.70,.50,.30,.5);c.arc(r.uniform(0,w),r.uniform(0,h),r.uniform(.4,2.0),0,7);c.fill()
    return f
BL_={}
def block(x,d,z,rot,ch,col,s=2.4,seq='ABCDEFGHKLMNOPRST'):
    if col not in BL_:BL_[col]=0
    M=T(x,d,z,math.radians(rot));q=W(beech);q.mbox(M,s,s,s);q.done(.13,3);r=random.Random(ch+str(x));cs=[ch,ch,r.choice(seq),r.choice(seq),r.choice(seq)]
    for i,(R_,c_) in enumerate(zip((RX(90),RZ(90)@RX(90),RZ(180)@RX(90),RZ(-90)@RX(90),Matrix.Identity(4)),cs)):
        k=c_+col;m=_m.get('bf'+k)
        if not m:m=_m['bf'+k]=imgmat('bf'+k,paint(300,300,facetex(c_,WC[col],k)),.4,.25,bump=True,bs=.15)
        P=M@TR(0,0,s/2)@R_@TR(0,0,s/2+.012) if i<4 else M@TR(0,0,s+.012);quad(P,s-.26,s-.26,m)
for i,(ch,c_) in enumerate(zip('FLOG',('red','teal','org','blue'))):block(-22+rnd.uniform(-.25,.25),46,FL+(3-i)*2.4,-14+(3-i)*11,ch,c_)
for x,d,z,r,ch,c_ in((-19.4,30.5,FL,20,'G','pur'),(-22.6,31.6,FL,-16,'O','grn'),(-24,37.2,FL,40,'B','blue'),(21.4,39.6,FL,-12,'A','red'),(24.4,41.6,FL,24,'K','yel'),(22.9,40.4,FL+2.4,6,'N','teal'),(26.5,33,FL,50,'P','pur'),(-19.0,62,FL,30,'S','yel'),(-28,122,FL,10,'R','org'),(19.6,70,FL,-28,'T','blue')):block(x,d,z,r,ch,c_)
# crayons, spilled from their box
WX={k:pm('wax'+k,v,.42,coat=.1,var=.12,sss=.05) for k,v in WC.items()}
def wrapart(col):
    def f(c,w,h):
        k=[q**.4545 for q in col];c.set_source_rgb(*[min(1,q*1.12+.05) for q in k]);c.paint();c.set_source_rgb(.06,.05,.05)
        for y in(.07,.93):c.rectangle(0,h*y-h*.012,w,h*.024);c.fill()
        [c.arc(w*(i+.5)/8,h*(.12 if j else .88),w*.035,0,7) or c.fill() for i in range(8) for j in(0,1)];c.save();c.translate(w*.30,h/2);c.rotate(math.pi/2);txt(c,'CRAYON',0,h*.03,w*.22,(.06,.05,.05),'DejaVu Sans');c.restore();c.save();c.translate(w*.8,h/2);c.rotate(math.pi/2);txt(c,'CRAYON',0,h*.03,w*.22,(.06,.05,.05),'DejaVu Sans');c.restore()
    return f
WR={k:imgmat('wrap'+k,paint(256,512,wrapart(v)),.7) for k,v in WC.items()}
def cyl_uv(M,r0,h,mat,n=32):
    a=np.linspace(0,6.2832,n+1);v=np.concatenate([np.stack([r0*np.cos(a),r0*np.sin(a),0*a],1),np.stack([r0*np.cos(a),r0*np.sin(a),0*a+h],1)]);A=np.array(M);v=v@A[:3,:3].T+A[:3,3];i=np.arange(n);f=np.stack([i,i+1,i+n+2,i+n+1],1);o=mesh('cy',v,f,mat,True);uv=o.data.uv_layers.new(name='UVMap');U=np.concatenate([np.stack([a/6.2832,0*a],1),np.stack([a/6.2832,0*a+1],1)]);uv.data.foreach_set('uv',U[f.ravel()].ravel().astype(np.float32));return o
def crayon(M,col,used=1.,s=1.35):
    M=M@Matrix.Scale(s,4);l_=2.4*used;lathe((0,0,0),[(0,0),(.25,0),(.27,.03),(.27,l_),(.225,l_+.03),(.215,l_+.09),(.09,l_+.50),(.07,l_+.54),(0,l_+.56)],WX[col],28,M);cyl_uv(M@TR(0,0,.22),.283,l_-.42,WR[col])
for i,(x,d,a,c_,u) in enumerate(((-16.6,25.6,-32,'red',1),(-17.6,28.4,-80,'blue',1),(-16.9,31.2,22,'yel',.8),(-18.4,34.4,-150,'grn',1),(-16.3,37.4,80,'org',.9),(16.9,28.6,150,'pur',1),(17.8,33.0,75,'grn',.7),(16.8,45,30,'teal',1))):crayon(T(x,d,FL+.385,math.radians(a))@RY(90)@RZ(i*50),c_,u)
def boxart(c,w,h):
    c.set_source_rgb(.93,.68,.10);c.paint();c.set_source_rgb(.08,.42,.20);c.rectangle(0,h*.12,w,h*.2);c.fill();c.rectangle(0,h*.86,w,h*.06);c.fill();txt(c,'WAX',w/2,h*.275,h*.13,(.97,.93,.82),'DejaVu Sans');txt(c,'CRAYONS',w/2,h*.50,h*.10,(.08,.30,.16),'DejaVu Sans');r=[(.80,.18,.12),(.12,.36,.70),(.12,.50,.24),(.55,.25,.60),(.92,.45,.12)]
    for i,k in enumerate(r):x=w*(.18+i*.16);c.set_source_rgb(*k);c.rectangle(x-w*.045,h*.62,w*.09,h*.20);c.fill();c.move_to(x-w*.045,h*.62);c.line_to(x,h*.56);c.line_to(x+w*.045,h*.62);c.fill()
MB=T(-19.6,36.5,FL,math.radians(26));bw_,bh_,bd_=5.4,5.6,2.0;cb=pm('cboard',(.78,.45,.04),.6,var=.06)
q=W(cb);q.mbox(MB@TR(0,0,0),bw_,bd_,.06);[q.mbox(MB@TR(s*bw_/2,0,0),.06,bd_,bh_) for s in(-1,1)];q.mbox(MB@TR(0,bd_/2,0),bw_,.06,bh_+.0);q.mbox(MB@TR(0,-bd_/2,0),bw_,.06,bh_-1.0);q.done(.02);quad(MB@TR(0,-bd_/2-.05,(bh_-1)/2)@RX(90),bw_,bh_-1,imgmat('cbox',paint(700,600,boxart),.45,.2));quad(MB@TR(0,bd_/2+.0,bh_)@RX(38)@TR(0,1.1,0),bw_,2.2,cb)
for i in range(6):
    for j in range(2):
        if (i,j) in((1,0),(4,0),(3,1)):continue
        crayon(MB@TR(-2.2+i*.88,-.45+j*.85,1.35+rnd.uniform(-.1,.5))@RZ(rnd.uniform(0,360)),list(WC)[(i*2+j)%7],1.)
# marbles
def glass(name,col):
    n=N(name);m=n.bsdf(col,.02);b=bsd(m);b.inputs['Transmission Weight'].default_value=1;b.inputs['IOR'].default_value=1.45;return m
clr=glass('mglass',(.93,.97,.96))
def marble(x,d,col,r=.62,z=FL):
    lathe((x,d,z+r),[(r*math.sin(t),-r*math.cos(t)) for t in np.linspace(0,math.pi,26)],clr,40);a=rnd.uniform(0,3);
    for k in range(3):
        v=[];m=16
        for i in range(m):t=(i/(m-1)-.5)*2;w=r*.62*math.sqrt(max(0,1-t*t*.98));an=a+k*2.09+t*2.2;v+=[(0,0,t*r*.8),(w*math.cos(an),w*math.sin(an),t*r*.8)]
        o=mesh('sw',v,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(m-1)],pm('sw'+col+str(k%2),WC[col] if k%2==0 else (.85,.82,.72),.4),True);o.matrix_world=TR(x,d,z+r)@RX(rnd.uniform(20,80))@RZ(rnd.uniform(0,360))
for x,d,c_ in((16.6,21.4,'blue'),(17.7,22.2,'red'),(-16.7,40.6,'grn'),(17.4,47.5,'yel'),(-17.5,54,'blue'),(-18.6,53,'org')):marble(x,d,c_)
# a wooden race car, waiting to run a stray ball home
def extr(M,prof,w,mat,bev=.12): # profile in y,z extruded across x
    k=len(prof);o=mesh('ex',[(-w/2,y,z) for y,z in prof]+[(w/2,y,z) for y,z in prof],[tuple(range(k))[::-1],tuple(range(k,2*k))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)],mat);o.matrix_world=M;b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3;b.limit_method='ANGLE';return o
def wheel(M,r,w,mat,hub):lathe((0,0,0),[(0,-w/2),(r*.88,-w/2),(r,-w/2+.1),(r,w/2-.1),(r*.88,w/2),(0,w/2)],mat,36,M@RY(90));lathe((0,0,0),[(0,w/2+.10),(r*.32,w/2+.06),(r*.36,w/2-.02)],hub,20,M@RY(90));lathe((0,0,0),[(0,-w/2-.10),(r*.32,-w/2-.06),(r*.36,-w/2+.02)],hub,20,M@RY(90))
MC=T(23.2,55,FL,math.radians(-128));tyre=pm('tyre',(.022,.021,.02),.6)
extr(MC,[(-3.6,.75),(3.5,.75),(3.9,1.25),(3.2,1.75),(1.0,2.05),(.4,2.9),(-1.0,3.0),(-1.7,2.2),(-3.4,2.1),(-3.9,1.4)],2.5,WM['red'],.28)
for s in(-1,1):[wheel(MC@TR(s*1.5,y,.95),.95,.62,tyre,WM['yel']) for y in(-2.3,2.35)];quad(MC@TR(s*1.262,-.3,1.62)@RZ(90*s)@RX(90),1.25,1.25,imgmat('num',paint(200,200,lambda c,w,h:(c.set_source_rgb(.80,.22,.15),c.paint(),c.arc(w/2,h/2,w*.45,0,7),c.set_source_rgb(.95,.91,.80),c.fill(),txt(c,'7',w/2,h*.74,w*.68,(.10,.09,.09)))),.4,.2))
lathe((0,0,0),[(0,0),(.55,0),(.60,.5),(.42,1.0),(.58,1.35),(.55,1.9),(.3,2.2),(0,2.25)],beech,24,MC@TR(0,-.35,2.2))
# the railway: the train brings the balls back
TRk=(-34.,74.,12.,24.);tk=lambda u:Vector((TRk[0]+math.cos(u)*TRk[2],TRk[1]-math.sin(u)*TRk[3],0))
b=B();sec=[(-1.35,0),(1.35,0),(1.35,.36),(.98,.36),(.98,.19),(.58,.19),(.58,.36),(-.58,.36),(-.58,.19),(-.98,.19),(-.98,.36),(-1.35,.36)];N_=200
for i in range(N_):
    p=tk(i/N_*6.2832);t=(tk((i+.5)/N_*6.2832)-tk((i-.5)/N_*6.2832)).normalized();s=Vector((t.y,-t.x,0));b.v+=[tuple(p+s*x+Vector((0,0,FL+z))) for x,z in sec]
k=len(sec)
for i in range(N_):
    for j in range(k):b.f.append((i*k+j,i*k+(j+1)%k,((i+1)%N_)*k+(j+1)%k,((i+1)%N_)*k+j));b.c.append((1,1,1))
b.obj('track',beech)
q=W(pm('gapd',(.05,.03,.02),.9));[q.mbox(T(*tk(i/14*6.2832)[:2],FL+.355,math.atan2(-math.cos(i/14*6.2832)*TRk[3],-math.sin(i/14*6.2832)*TRk[2])),.09,2.72,.012) for i in range(14)];q.done(0)
def car(u,ln,col,top):
    p=tk(u);a=tk(u-.01)-p;M=T(p.x,p.y,FL+.30,math.atan2(-a.x,a.y));q=W(WM[col]);q.mbox(M@TR(0,0,.75),2.3,ln,1.25);q.done(.18,3);[wheel(M@TR(s*1.12,y*ln*.32,.62),.62,.36,WM['red'] if col!='red' else WM['yel'],beech) for s in(-1,1) for y in(-1,1)];lathe((0,0,0),[(0,0),(.3,0),(.3,.45),(0,.45)],pm('magnet',(.35,.35,.36),.3,1),16,M@TR(0,ln/2,1.35)@RX(-90));top(M)
def loco(M):lathe((0,0,0),[(0,0),(.98,0),(1.02,.1),(1.02,2.7),(.9,2.85),(0,2.9)],WM['grn'],32,M@TR(0,-.7,3.0)@RX(-90));q=W(WM['red']);q.mbox(M@TR(0,-1.3,2.0),2.3,1.9,2.5);q.done(.16,3);q=W(WM['yel']);q.mbox(M@TR(0,-1.3,4.5),2.8,2.4,.36);q.done(.14,3);lathe((0,0,0),[(0,0),(.36,0),(.34,.7),(.62,1.3),(.62,1.5),(0,1.5)],pm('blackp',(.02,.02,.022),.3,coat=.4),24,M@TR(0,1.3,3.85));lathe((0,0,0),[(0,0),(.42,0),(.40,.4),(0,.62)],pm('brassb',(.75,.50,.18),.25,1),24,M@TR(0,.2,3.95))
bm=pm('ballw',(.84,.83,.79),.25,coat=.3)
def hop(M):
    q=W(beech);[q.mbox(M@TR(s*1.05,0,2.0),.2,3.3,.95) for s in(-1,1)];[q.mbox(M@TR(0,s*1.55,2.0),2.1,.2,.95) for s in(-1,1)];q.done(.05)
    for x in(-.5,.5):
        for y in(-1,0,1):lathe((0,0,0),[(.48*math.sin(t),-.48*math.cos(t)) for t in np.linspace(0,math.pi,16)],bm,24,M@TR(x+rnd.uniform(-.06,.06),y*.95,2.75+rnd.uniform(0,.25)))
u0=-.62
if sys.argv[1]!='live':u0=None # the train runs: it is live in the game
if u0 is not None:[car(u0+i*.225+(.02 if i else 0),4.4 if i==0 else 3.6,c_,loco if i==0 else hop) for i,c_ in enumerate(('blue','yel','red','grn'))]
# a spinning top
Mt=TR(-22.5,83,FL)@RX(-24)@RY(14);lathe((0,0,0),[(0,0),(.25,.2),(2.7,2.3),(3.0,2.8),(2.6,3.3)],WM['blue'],48,Mt);lathe((0,0,0),[(3.03,2.55),(3.06,2.85),(2.95,2.98)],WM['yel'],48,Mt);lathe((0,0,0),[(2.6,3.3),(.6,3.65),(.45,4.4),(.62,4.8),(.5,5.4),(0,5.6)],WM['red'],48,Mt)
# ---------- soft toys: metaball bodies under real fur
def plush(name,M,els,col,tip,fur=.34,n=260000,eyes=(),nose=(),pads=(),seed=1,res=.42):
    mb=bpy.data.metaballs.new(name);mb.resolution=mb.render_resolution=res;mb.threshold=.55;o=link(bpy.data.objects.new(name+'mb',mb))
    for (x,y,z),(a,b_,c_),rx in els:
        e=mb.elements.new();e.type='ELLIPSOID';e.co=(x,y,z);e.radius=2*1.0;e.size_x,e.size_y,e.size_z=a*.72,b_*.72,c_*.72;e.rotation=Matrix.Rotation(math.radians(rx[0]),4,'X').to_quaternion()@Matrix.Rotation(math.radians(rx[1]),4,'Y').to_quaternion()
    bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o);v=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',v);v=v.reshape(-1,3);me.calc_loop_triangles();f=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',f);f=f.reshape(-1,3)
    a,b_,c_=v[f[:,0]],v[f[:,1]],v[f[:,2]];nr=np.cross(b_-a,c_-a);ar=np.linalg.norm(nr,axis=1);nr/=ar[:,None]+1e-9;r=np.random.default_rng(seed);i=r.choice(len(f),n,p=ar/ar.sum());u,w=r.random(n),r.random(n);m=u+w>1;u[m],w[m]=1-u[m],1-w[m];p=a[i]+(b_-a)[i]*u[:,None]+(c_-a)[i]*w[:,None];nn=nr[i]
    keep=np.ones(n,bool)
    for (x,y,z),rr in list(eyes)+list(nose)+[(q[0],q[1]*.9) for q in pads]:keep&=np.linalg.norm(p-np.array((x,y,z)),axis=1)>rr
    p,nn=p[keep],nn[keep];n=len(p);cl=np.stack([gf(r.standard_normal((40,40,40)),1.2)*8 for _ in range(3)],-1);g=np.clip(((p-p.min(0))/(p.max(0)-p.min(0)+1e-6)*39).astype(int),0,39);dr=nn*.75+cl[g[:,0],g[:,1],g[:,2]]*.55+r.standard_normal((n,3))*.38+np.array((0,0,-.25));dr/=np.linalg.norm(dr,axis=1,keepdims=True);ln=fur*r.uniform(.6,1.25,n)[:,None];sd=np.cross(dr,r.standard_normal((n,3)));sd/=np.linalg.norm(sd,axis=1,keepdims=True);wd=fur*.085
    V=np.stack([p-sd*wd,p+sd*wd,p+dr*ln*.6+sd*wd*.8+cl[g[:,2],g[:,0],g[:,1]]*fur*.15,p+dr*ln*.6-sd*wd*.8+cl[g[:,2],g[:,0],g[:,1]]*fur*.15],1).reshape(-1,3);k=r.uniform(.55,1.25,n)[:,None]*np.where(r.random(n)[:,None]<.4,np.array([col]),np.array([tip]))
    A=np.array(M);X=lambda q:q@A[:3,:3].T+A[:3,3];n_=N(name+'f');at=n_.n('Attribute');at.attribute_name='col';fmm=n_.bsdf(at.outputs[0],.75);bsd(fmm).inputs['Sheen Weight'].default_value=.4;mesh(name+'fur',X(V),np.arange(4*n).reshape(n,4),fmm,col=k);mesh(name,X(v),f,pm(name+'sk',tuple(q*.6 for q in col),.9),True)
    sc_=np.linalg.norm(A[:3,0])
    for (x,y,z),rr in eyes:lathe((0,0,0),[(rr*math.sin(t),-rr*math.cos(t)) for t in np.linspace(0,math.pi,16)],pm('eye',(.012,.008,.006),.05,coat=1),24,M@TR(x,y,z))
    for (x,y,z),rr in nose:o_=lathe((0,0,0),[(rr*math.sin(t),-rr*.7*math.cos(t)) for t in np.linspace(0,math.pi,14)],pm('nose',(.03,.016,.012),.35),20,M@TR(x,y,z))
    for (x,y,z),rr in pads:lathe((0,0,0),[(0,.10*rr),(rr*.7,.07*rr),(rr,-.06*rr)],pm('pad',(.40,.24,.12),.95,bump=.4,bk=6),24,M@TR(x,y,z)@RX(90))
def bear(M,s,col,tip,seed,bow=None): # faces -y, sitting, about 15 tall
    M=M@Matrix.Scale(s,4);E_=[((0,0,4.7),(4.3,3.7,4.9),(0,0)),((0,-.2,11.2),(3.7,3.3,3.3),(0,0)),((0,-3.0,10.4),(1.8,1.5,1.35),(0,0))]
    for t in(-1,1):E_+=[((t*2.9,.3,14.0),(1.45,.75,1.45),(0,0)),((t*4.5,-1.0,6.0),(1.45,1.5,3.6),(-25,t*28)),((t*2.9,-4.0,1.6),(1.75,3.9,1.7),(0,0)),((t*3.1,-6.9,2.3),(1.6,1.0,2.1),(0,0))]
    plush('bear%d'%seed,M,E_,col,tip,.42,300000,eyes=[((t*1.45,-3.05,12.1),.40) for t in(-1,1)],nose=[((0,-4.55,10.9),.62)],pads=[((t*3.1,-7.75,2.4),.9) for t in(-1,1)],seed=seed)
    if bow:
        bm_=cloth('bow%d'%seed,'ribbed_corduroy',.25,bow,.8,.3)
        for t in(-1,1):extr(M@TR(0,-3.5,8.3)@RZ(90),[(t*.25,-.3),(t*2.3,-1.15),(t*2.5,0),(t*2.3,1.15),(t*.25,.3)],.6,bm_,.2)
        lathe((0,0,0),[(0,-.6),(.5,-.4),(.55,.4),(0,.6)],bm_,16,M@TR(0,-3.8,8.3))
face=lambda x,d,tx=0,td=108:math.degrees(math.atan2(tx-x,-(td-d))) # turn so -y looks at a spot
bear(TR(-24.5,112,FL)@RZ(face(-24.5,112,0,96)),1.18,(.42,.23,.085),(.68,.43,.19),1,(1.1,.10,.09))
def bunny(M,s,seed):
    M=M@Matrix.Scale(s,4);E_=[((0,0,3.6),(3.2,2.9,3.8),(0,0)),((0,-.4,8.8),(2.7,2.6,2.5),(0,0)),((0,-2.4,8.1),(1.3,1.0,.95),(0,0))]
    for t in(-1,1):E_+=[((t*1.25,.4,13.0),(.85,.5,3.1),(8,t*9)),((t*3.1,-1.2,4.8),(1.0,1.0,2.6),(-30,t*24)),((t*2.0,-3.6,1.1),(1.2,2.9,1.1),(0,0))]
    plush('bun%d'%seed,M,E_,(.62,.55,.47),(.82,.77,.69),.34,220000,eyes=[((t*1.1,-2.55,9.5),.34) for t in(-1,1)],nose=[((0,-3.45,8.5),.34)],pads=[((t*2.0,-6.4,1.2),.8) for t in(-1,1)],seed=seed)
# ---------- the stand: picture books stacked in steps, the crowd on them
BC=[(.42,.07,.05),(.05,.20,.36),(.66,.42,.08),(.08,.28,.16),(.36,.12,.30),(.70,.62,.48),(.60,.22,.05),(.06,.30,.34)];page=pm('page',(.78,.72,.60),.8,var=.1)
def book(M,w,d,h,col,ttl=None): # spine toward -y
    ck=pm('bk%d'%(hash(col)%9999),col,.42,coat=.25,var=.12);q=W(ck);q.mbox(M,w,d,.14);q.mbox(M@TR(0,0,h-.14),w,d,.14);q.mbox(M@TR(0,-d/2+.07,0),w,.16,h);q.done(.05,2);q=W(page);q.mbox(M@TR(0,.06,.14),w-.5,d-.4,h-.28);q.done(0)
    if ttl:quad(M@TR(0,-d/2-.012,h/2)@RX(90),w*.9,h*.8,_m.get('sp'+ttl) or _m.setdefault('sp'+ttl,imgmat('sp'+ttl,paint(900,int(900*h*.8/(w*.9)),lambda c,a,b:(c.set_source_rgb(*[q**.4545 for q in col]),c.paint(),txt(c,ttl,a/2,b*.68,b*.55,(.95,.88,.70)),c.set_source_rgb(.90,.75,.40),c.rectangle(a*.03,b*.1,a*.012,b*.8),c.rectangle(a*.955,b*.1,a*.012,b*.8),c.fill())),.42,.2)))
TT=['THE MOON SHIP','BIRDS OF THE POND','ONE HUNDRED TRAINS','PIRATE NIGHTS','A BEAR IN THE ATTIC','HOW THINGS ROLL','DINOSAURS!','THE LITTLE KITE','KNOTS','SEA STORIES'];bi=0
SM=T(23.2,92,FL,math.radians(-78)) # its front (-y) faces the lane... turned a little to the tee
for st in range(4):
    z=0
    for lv in range(st+1):
        for sx in(-1,1):h=rnd.uniform(1.45,1.75) if sx<0 else h;book(SM@TR(sx*7.2+rnd.uniform(-.3,.3),st*4.6+1.6+rnd.uniform(-.2,.2),z)@RZ(rnd.uniform(-2.5,2.5)),13.6,9.0 if lv<st else 8.6,h,BC[(bi:=bi+1)%8],TT[bi%10])
        z+=h
def peg(M,s,body,hair,k): # painted peg people
    M=M@Matrix.Scale(s,4);lathe((0,0,0),[(0,0),(.78,0),(.86,.1),(.84,1.2),(.62,2.1),(.40,2.45)],WM[body],32,M);skn=[(.72,.48,.33),(.42,.24,.13),(.80,.58,.42)][k%3];hd=[(.70*math.sin(t),3.02-.72*math.cos(t)) for t in np.linspace(.55,math.pi,22)];lathe((0,0,0),hd,pm('skin%d'%(k%3),skn,.4,coat=.2),32,M);hp=[(.745*math.sin(t),3.04-.755*math.cos(t)) for t in np.linspace(1.75,math.pi,14)];lathe((0,0,0),hp,pm('hair'+str(hair),hair,.5,coat=.2),32,M@RX(-16))
    for t in(-1,1):lathe((0,0,0),[(0,.02),(.07,0)],pm('dot',(.02,.015,.01),.3),12,M@TR(t*.24,-.69,3.02)@RX(90))
    q=W(pm('mouth',(.45,.06,.05),.4));q.mbox(M@TR(0,-.67,2.76),.26,.03,.05);q.done(.01)
HR=[(.05,.03,.02),(.35,.16,.04),(.62,.42,.12),(.30,.06,.03)];sz=[1.6,3.2,4.8,6.4]
for i in range(11):
    st=i%4 if i<8 else i-8;x=(-12+i*2.9)%26-12.5;peg(SM@TR(x+rnd.uniform(-.3,.3),st*4.6-1.1+rnd.uniform(-.2,.2),sz[st]+.1)@RZ(rnd.uniform(-16,16)),1.22+.12*(i%3),list(WC)[i%7],HR[i%4],i)
def onst(x,st,dy=0):return SM@TR(x,st*4.6+dy,sz[st]+.1)
bear(onst(8.8,2,.6),.50,(.45,.30,.14),(.70,.50,.27),2,(.12,.35,.95));bunny(onst(-3.0,2,.8),.56,3)
o=stand('carved_wooden_elephant',(0,0,0),h=4.4);o.rotation_mode='QUATERNION';o.matrix_world=onst(-9.6,1,.2)@RZ(75)@Matrix.Scale(4.4/proto('carved_wooden_elephant')[1][2],4)
# a clockwork robot at the end of the front row
def robot(M,s):
    M=M@Matrix.Scale(s,4);tin=pm('tin',(.10,.36,.40),.28,.75,var=.15);sil=pm('silv',(.62,.62,.60),.25,1,var=.15);rd=pm('tred',(.60,.05,.03),.25,.5)
    q=W(tin);q.mbox(M@TR(0,0,2.1),3.2,2.1,3.3);q.mbox(M@TR(0,0,5.7),2.3,1.9,1.9);q.done(.22,3);q=W(sil);[q.mbox(M@TR(t*.85,0,.5),1.1,1.3,1.7) for t in(-1,1)];q.mbox(M@TR(0,0,5.4),1.1,1.1,.4);q.mbox(M@TR(0,-1.08,2.9),2.3,.1,1.7);q.done(.1);q=W(rd);[q.mbox(M@TR(t*.9,-.3,0),1.35,2.3,.75) for t in(-1,1)];[q.mbox(M@TR(t*2.0,-.2,2.8)@RX(-20),.75,.8,2.5) for t in(-1,1)];q.done(.18,3)
    for t in(-1,1):lathe((0,0,0),[(0,.14),(.30,.1),(.36,0)],glow('reye',(1,.62,.15),3.),20,M@TR(t*.55,-.95,6.75)@RX(90));lathe((0,0,0),[(0,0),(.35,0),(.35,.3),(0,.3)],rd,16,M@TR(t*1.15,0,6.6)@RY(t*90))
    [lathe((0,0,0),[(0,.12),(.22,.08),(.26,0)],pm('btn%d'%k,(WC['red'],WC['yel'],WC['grn'])[k],.3,coat=.5),16,M@TR(-.7+k*.7,-1.12,4.1)@RX(90)) for k in range(3)];q=W(rd);[q.mbox(M@TR(-.6+k*.4,-1.14,3.1),.2,.06,.6) for k in range(4)];q.done(.02);lathe((0,0,0),[(0,0),(.1,0),(.1,.9),(.28,1.0),(.2,1.3),(0,1.35)],sil,16,M@TR(0,0,7.6))
robot(T(18.6,80.5,FL,math.radians(face(18.6,80.5,0,92))),.92)
o=stand('rubber_duck_toy',(-19.6,99.5,FL),h=5.6,rot=face(-19.6,99.5,2,104));stand('rubber_duck_toy',(-20.6,93.6,FL),h=3.0,rot=face(-20.6,93.6)+15);stand('rubber_duck_toy',(-19.4,89.6,FL),h=3.0,rot=face(-19.4,89.6)-10)
bunny(TR(-31.5,101,FL)@RZ(face(-31.5,101,0,90)),.86,4)
stand('football',(29,132,FL),h=6.6,rot=30,pick=['inflated']);stand('baseball_01',(17.6,64,FL),h=2.25,rot=40)
# a beach ball
b=B();R_=6.2;S6=[WC['red'],(.82,.80,.74),WC['yel'],(.82,.80,.74),WC['blue'],(.82,.80,.74)];o=bpy.ops.mesh.primitive_uv_sphere_add(segments=72,ring_count=36,radius=R_);o=bpy.context.object;bpy.ops.object.shade_smooth()
for i,c_ in enumerate(S6):o.data.materials.append(pm('bb%d'%(i if i%2==0 else 1),c_,.18,coat=.5))
for f in o.data.polygons:c_=f.center;f.material_index=int((math.atan2(c_.y,c_.x)/6.2832*6)%6)
o.matrix_world=TR(21.5,128.5,FL+R_)@RX(50)@RY(25)@RZ(20)
# ---------- the backstop: pillows off the bed, and the marquee cut from a big box
def pillow(M,w,h,t,mat,seed):
    n=40;X,Y=np.meshgrid(np.linspace(-1,1,n),np.linspace(-1,1,n));r=np.random.default_rng(seed);e=np.clip((1-np.abs(X)**3.2)*(1-np.abs(Y)**3.2),0,1)**.42;wr=gf(r.standard_normal((n,n)),2)*2.0*(1-e*.6);pull=1-.07*(1-np.abs(np.where(np.abs(X)>np.abs(Y),Y,X)))*np.maximum(np.abs(X),np.abs(Y))**4;vs=[];fs=[];uvs=[];i=np.arange(n*n).reshape(n,n)
    for s in(1,-1):
        v=np.stack([X*w/2*pull,Y*h/2*pull,s*(t/2*e+wr*.12*t*e)],-1).reshape(-1,3);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);A=np.array(M);o=mesh('pil',v@A[:3,:3].T+A[:3,3],f if s>0 else f[:,::-1],mat,True);uv=o.data.uv_layers.new(name='UVMap');uv.data.foreach_set('uv',np.stack([X*w/2,Y*h/2],-1).reshape(-1,2)[(f if s>0 else f[:,::-1]).ravel()].ravel().astype(np.float32))
PMs=[cloth('p0','waffle_pique_cotton',.12,(.62,.86,1.25),.9,.5,.08,True),cloth('p1','ribbed_corduroy',.09,(1.5,.50,.22),.9,.5,.08,True),cloth('p2','terry_cloth',.12,(1.35,1.22,.98),.95,.5,.08,True),cloth('p3','polar_fleece',.10,(.55,.95,.62),.95,.5,.08,True)]
CDp=DE+3.2
for i,(x,w,h,m,rz,tl) in enumerate(((-11.6,14.5,10.8,0,-3,12),(1.0,15,11.2,1,2,9),(12.6,14,10.6,3,-2,13))):pillow(TR(x,CDp+(i%2)*1.2,FL+h*.48)@RZ(rz)@RX(90-tl),w,h,5.0,PMs[m],i+3)
pillow(TR(-3.5,CDp+4.6,FL+7.4)@RZ(4)@RX(90-8),17,12,5.2,PMs[2],9);pillow(TR(9.5,CDp+4.9,FL+7.0)@RZ(-6)@RX(90-10),16,11.4,5.,PMs[2],10)
def marq(c,w,h): # poster paint on brown board
    import cairocffi as C
    r=random.Random(12);s=w/50;c.set_source_rgb(.72,.55,.38);c.paint()
    for _ in range(1500):v=r.uniform(-.05,.05);c.set_source_rgba(.6+v,.45+v,.3+v,.12);c.rectangle(r.random()*w,r.random()*h,r.uniform(20,160),1.5);c.fill()
    def dab(pts,wd,col,k=5):
        for q in range(k):
            o=(q-(k-1)/2)*wd/k;c.set_line_width(wd/k*1.6);c.set_line_cap(1);c.set_line_join(1);c.set_source_rgba(*[min(1,max(0,v+r.uniform(-.05,.05))) for v in col],.93);c.new_path();[c.line_to(x+o*.6+r.gauss(0,wd*.03),y+o*.7+r.gauss(0,wd*.03)) for x,y in pts];c.stroke()
    navy=(.10,.17,.40);b_=1.6*s
    for y in np.arange(b_*.9,h-b_*.9,b_*.55):dab([(b_*.9+r.uniform(0,.4)*s,y),(w*.5,y+r.gauss(0,3)),(w-b_*.9-r.uniform(0,.4)*s,y)],b_*.75,navy,4)
    LT={'B':[[(0,0),(0,1)],[(0,0),(.5,.04),(.55,.25),(.4,.45),(0,.48)],[(0,.48),(.55,.52),(.65,.75),(.5,.97),(0,1)]],'O':[[(.35+.35*math.sin(t),.5-.5*math.cos(t)) for t in np.linspace(0,6.4,26)]],'W':[[(0,0),(.2,1),(.42,.35),(.64,1),(.86,0)]],'L':[[(0,0),(0,1),(.55,1)]],'I':[[(.1,0),(.1,1)]],'N':[[(0,1),(0,0),(.6,1),(.6,0)]],'G':[[(.65,.2),(.45,.02),(.15,.12),(0,.5),(.12,.88),(.42,1),(.66,.85),(.66,.55),(.42,.55)]]}
    x=5.3*s;lh=8.6*s;pal=[(.95,.78,.22),(.93,.36,.22),(.96,.93,.84),(.40,.72,.82),(.95,.78,.22),(.93,.36,.22),(.96,.93,.84)]
    for ch,wd,co in zip('BOWLING',(6.0,7.6,8.0,5.4,2.6,6.6,6.6),pal):
        y0=7.2*s+r.uniform(-.5,.5)*s;an=r.uniform(-.05,.05)
        for st in LT[ch]:dab([(x+px_*lh*.92+(py_-.5)*lh*an,y0+py_*lh) for px_,py_ in st],1.55*s,co)
        x+=wd*s*.95
    def star(x,y,R_,col):dab([(x+math.cos(-1.571+k_*2.513)*R_,y+math.sin(-1.571+k_*2.513)*R_) for k_ in range(6)],.42*s,col,3)
    for x_,y_ in((4.5,4.0),(12,3.6),(38,3.7),(45.4,4.2),(3.6,19.4),(46.5,19.6)):star(x_*s,y_*s,1.25*s,(.96,.86,.45))
    dab([(17*s,4*s),(25*s,3.4*s),(33*s,4*s)],.5*s,(.93,.36,.22),3)
    txt(c,'today!',25*s,20.2*s,2.6*s,(.96,.93,.84),'DejaVu Sans')
Mm=TR(0,DE+12.5,FL)@RX(-3);mw,mh=43,20.6;mi=paint(2200,int(2200*mh/mw),marq);mm=imgmat('marq',mi,.75,bump=True,bs=.12);card_=pm('card',(.42,.26,.13),.8,var=.12)
# the top edge cut by hand into a shallow arch: board as strips under the outline
nx_=80;xs=np.linspace(-mw/2,mw/2,nx_+1);r=np.random.default_rng(8);tp=mh*(.80+.20*np.cos(xs/mw*2.6))+gf(r.standard_normal(nx_+1),1.2)*.35;v=[];uvv=[];f=[]
for x,t in zip(xs,tp):v+=[(x,0,mh/3),(x,0,t)];uvv+=[(x/mw+.5,1/3),(x/mw+.5,t/mh)]
v=[(x,0,z+7.0) for x,_,z in v];o=mesh('mq',v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(nx_)],mm);o.matrix_world=Mm;uv=o.data.uv_layers.new(name='UVMap');uv.data.foreach_set('uv',np.array([uvv[j] for i in range(nx_) for j in(2*i,2*i+2,2*i+3,2*i+1)],np.float32).ravel());UV_FIX=o
b=B()
for i in range(nx_):
    z0,z1,z2=mh/3+7,tp[i]+7,tp[i+1]+7;b.quad((xs[i],0,z1),(xs[i+1],0,z2),(xs[i+1],.55,z2),(xs[i],.55,z1));b.quad((xs[i],.55,0),(xs[i],.55,z1),(xs[i+1],.55,z2),(xs[i+1],.55,0))
b.quad((-mw/2,0,0),(-mw/2,.55,0),(-mw/2,.55,tp[0]+7),(-mw/2,0,tp[0]+7));b.quad((mw/2,0,0),(mw/2,.55,0),(mw/2,.55,tp[-1]+7),(mw/2,0,tp[-1]+7));b.quad((-mw/2,0,0),(mw/2,0,0),(mw/2,0,mh/3+7),(-mw/2,0,mh/3+7));o=b.obj('mqb',card_);o.matrix_world=Mm
# fairy lights along it
gw=glow('bulb',(1,.62,.25),22.);wire=pm('wire',(.02,.09,.035),.5);pt=[]
for i in range(0,nx_+1):s_=i/nx_;pt.append(tuple(Mm@Vector((xs[i],-.25,tp[i]+6.4-.7*abs(math.sin(s_*math.pi*9))))))
tubeo(pt,.09,wire)
for k_ in range(19):
    i=int(round((k_+.5)/19*nx_));p=Vector(pt[i]);lathe(tuple(p+Vector((0,-.1,-.5))),[(0,-.55),(.24,-.35),(.30,-.05),(.2,.28),(.12,.42)],gw,16);lathe(tuple(p+Vector((0,-.1,-.12))),[(.16,0),(.16,.3),(0,.32)],wire,10)
for x in(-15,0,15):point(tuple(Mm@Vector((x,-2.2,25))),(1,.62,.30),900,1.5)
for s in(-1,1):stand('painted_wooden_chair_01',(s*11,DE+21,FL),h=26,rot=0 if s>0 else 8) # two chairs hold it up
