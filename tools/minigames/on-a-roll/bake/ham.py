# The Hamster's Tank, place first: "he dug it". One hamster, one deep tank of shavings, one busy week: he dug down in the
# middle until the floor was hard, threw what he dug behind him into the banks, shoved his willow bridge round the edge
# to hold them up, and hid his food in seven rings where he can find it. Everything of his is where he dragged it. A
# sunny morning; the room beyond the glass is out of focus, as it is to him. python3 ham.py tee out W H spp
from rl import *
import cv2,os,bmesh
view,out,W,H,spp=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]);sc=reset();random.seed(5);rg=np.random.default_rng(8)
c=sc.cycles;c.max_bounces=7;c.transmission_bounces=6;c.transparent_max_bounces=32;c.diffuse_bounces=3
# ---- the room, soft, as a lens this close to the ground sees it
if not os.path.exists(TEX+'room_soft.hdr'):
    os.environ['OPENCV_IO_ENABLE_OPENEXR']='1';im=cv2.imread(TEX+'lythwood_room_8k.hdr',-1);im=cv2.resize(im,(2048,1024),interpolation=cv2.INTER_AREA);im=np.minimum(im,7);p=np.concatenate([im[:,-200:],im,im[:,:200]],1);b=p
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)).astype(np.float32);k/=k.sum();b=cv2.filter2D(b,-1,k);b=cv2.GaussianBlur(b,(0,0),2);cv2.imwrite(TEX+'room_soft.hdr',b[:,200:-200])
ROT=float(next((a[4:] for a in sys.argv if a.startswith('rot=')),197));world(TEX+'room_soft.hdr',ROT,(1.,.96,.90),.85);sun((.80,.22,-.46),4.4,(1.,.86,.66),.03)
# ---- shavings: thin curls planed off a pine board, 2 or 3 metres long at his scale
SH=N('shav');oi=SH.n('ObjectInfo');at=SH.n('Attribute');at.attribute_name='pick';at.attribute_type='INSTANCER';rn=oi.outputs['Random'];p=SH.n('TexCoord').outputs['Object'];g_=SH.noise(1,4,SH.scale(p,(.6,9,9)),.6);cl=SH.mix(rn,(.86,.62,.34),(.96,.82,.58));cl=SH.mix(SH.math('MULTIPLY',g_,.45),cl,(.62,.38,.17));wp=SH.n('SeparateXYZ');SH.l(SH.pos(),wp.inputs[0]);bk=SH.math('MULTIPLY',SH.ramp(wp.outputs[2],-13.2,-9.5),SH.ramp(wp.outputs[2],1.,-2.5));cl=SH.mix(SH.math('MULTIPLY',bk,.42),cl,SH.mix(1,cl,(.62,.47,.33),'MULTIPLY'));bl_=SH.ramp(SH.noise(.035,3,SH.pos()),.42,.62);cl=SH.mix(SH.math('MULTIPLY',bl_,.2),cl,SH.mix(1,cl,(.80,.68,.55),'MULTIPLY'));SHV=SH.bsdf(cl,.62);b=[q for q in SH.t.nodes if q.type=='BSDF_PRINCIPLED'][0]
tr=SH.n('BsdfTranslucent');SH.l(cl,tr.inputs[0]);mx=SH.n('MixShader');mx.inputs[0].default_value=.30;SH.l(b.outputs[0],mx.inputs[1]);SH.l(tr.outputs[0],mx.inputs[2]);SH.l(mx.outputs[0],SH.out.inputs[0])
def curl(seed):
    g=np.random.default_rng(seed);n=26;L=g.uniform(2.0,3.4);w=g.uniform(.45,.85);turns=g.choice([.35,.6,1.2,1.7,.2]);r=L/(turns*6.283)*g.uniform(.8,1.1);r=min(r,3.);pit=g.uniform(-.5,.5)*w*1.4;V=[];F=[]
    for i in range(n):
        t=i/(n-1);a=t*turns*6.283;rr=r*(1-.35*t);tw=.35*math.sin(t*3+seed);x=rr*math.sin(a);z=r-rr*math.cos(a);ww=w*(.55+.45*math.sin(math.pi*min(1,t*1.15+.05)))*(1+.10*math.sin(i*2.3+seed))
        V+=[(x,-ww/2+pit*t,z+tw*.10),(x,ww/2+pit*t,z-tw*.10)]
        if i:k=2*i;F.append((k-2,k-1,k+1,k))
    V=np.array(V);V-=V.mean(0);o=mesh('curl%d'%seed,V,np.array(F),SHV,True);return o
CUR_=[curl(i) for i in range(14)]
def lump(x,d):
    p=past(x,d);e=sdf(x,d);far=np.minimum(d,FAR-d);y=.25*N3(x,d,9,3)*(e<0)+ss(0,14,e)*(.55*N1(x,d,11,3))+ss(6,40,p)*np.where((far<60)&(np.abs(x)<120),.12,1.)*(5.5*N2(x,d,48,3)+2.)
    y=y+np.where((far>5)&(far<62)&(np.abs(x)<150),.55*np.maximum(0,N2(x,d,13,3))*ss(5,14,far),0);y=y-1.1*ss(9,6,np.abs(p-5))*ss(0,2,p+3);return y
def Hh(x,d):
    y=ground(x,d)+lump(x,d);fa=np.minimum(d,FAR-d);y=y-.6*ss(.2,.9,fa)*ss(9,5,fa)-.4*(fa<=6);return y
BA=N('base');p=BA.pos();BASE=BA.bsdf(BA.mix(BA.noise(.8,6,p,.7),(.42,.24,.10),(.72,.50,.26)),.9,bump=BA.noise(1.6,5,p),bs=1,bd=1)
v,f=grid(-420,420,-14,760,1.6,lambda x,d:Hh(x,d)-.45);mesh('ground',v,f,BASE,True)
eye=np.array([0,-2.]);P=[];n=0
def strew(m,lim,smin,smax,lo):
    x=rg.uniform(-lim[0],lim[0],m);d=rg.uniform(lim[1],lim[2],m);r=np.hypot(x,d-eye[1]);ok=(np.abs(x)<(d+14)*.80+8)&~((np.abs(x)<9.2)&(d<.7));keep=rg.random(m)<clip(lo/np.maximum(r,1),.0,1.);k=ok&keep;x,d,r=x[k],d[k],r[k];s=rg.uniform(smin,smax,len(x))*clip(r/60,.34,1.0)**.0;s=np.where(r<26,s*.62,s);z=Hh(x,d)+rg.uniform(-.25,.55,len(x))*s;return np.c_[x,d,z],np.c_[rg.normal(0,.55,len(x)),rg.normal(0,.55,len(x)),rg.uniform(0,6.283,len(x))],s
A=[strew(430000,(230,.8,300),.6,1.15,150),strew(260000,(420,240,700),1.0,1.9,300),strew(60000,(40,.8,46),.5,.9,40)]
scatter('shavings',CUR_,np.concatenate([a[0] for a in A]),np.concatenate([a[1] for a in A]),np.concatenate([a[2] for a in A]));print('curls',sum(len(a[0]) for a in A))
# ---- the willow bridge, stood round the hollow: peeled sticks and barky ones, wired together
WI=N('willow');p=WI.n('TexCoord').outputs['Object'];at=WI.n('Attribute');at.attribute_name='col';ba=WI.img(TEX+'bark_willow_d.jpg',WI.scale(p,(1,1,.6)),1/5.);WILL=WI.bsdf(WI.mix(1,WI.mix(.5,(.62,.44,.26),WI.mix(1,ba,(2.0,1.6,1.2),'MULTIPLY')),at.outputs[0],'MULTIPLY'),.75,bump=WI.noise(1.2,6,WI.scale(p,(1.5,1.5,.25))),bs=.6,bd=.25)
EN=N('end');p=EN.pos();ENDW=EN.bsdf(EN.mix(EN.noise(1.5,5,p),(.80,.58,.32),(.92,.74,.48)),.7)
L=wallline(2400,5.);s_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))];tot=s_[-1];q=B();e_=B();wr=[[],[]];u=0;k=0
while u<tot:
    r=1.35+.55*R();i=int(np.searchsorted(s_,u+r))%len(L);x,d=L[i];tp=float(walltop(np.array(x),np.array(d)));z=float(ground(np.array(x),np.array(d)));tl=tp>1.6;h=(tp+(R()-.35)*1.1) if tl else tp+.15*R();M=T(x+(R()-.5)*.5,d+(R()-.5)*.5,z-1.)@Matrix.Rotation((R()-.5)*.10,4,'X')@Matrix.Rotation((R()-.5)*.10,4,'Y');v_=.65+.6*R();col=(v_,v_*(.92+.08*R()),v_*.9) if R()<.6 else (v_*1.25,v_*1.12,v_*.92)
    pf=[(r*1.03,0),(r,h*.3+.5),(r*.97,h*.7+.7),(r*.95,h+.85),(r*.80,h+1.)];q.lathe(M,pf,14,col);e_.lathe(M,[(r*.80,h+1.),(r*.4,h+1.05),(0,h+1.03)],14)
    if tl:[wr[j].append((x*1.0,d,z+tp*w_)) for j,w_ in enumerate((.35,.78))]
    u+=2*r*.985;k+=1
q.obj('sticks',WILL,True);e_.obj('ends',ENDW,True)
# ---- your ledge and theirs: a shelf of lolly sticks laid on two dowels, a paper flag on a pick
LO=N('lolly');uv=uvn(LO);wd=uimg(LO,TEX+'kitchen_wood_d.jpg',uv,(1.6,1.6));LOL=LO.bsdf(vcol(LO,LO.mix(1,hsv(LO,wd,.9,1.9),(1.,.86,.66),'MULTIPLY')),.55,bump=wd,bs=.12,bd=.02)
for td,s in((0,1),(FAR,-1)):
    for i in range(19):
        x=-8.6+i*.955;k_=.88+.2*R();w=.90;yy=td-s*4.6;l=10.2+.5*R();o0=R()*.25-.1;V=[]
        for j in range(24): # round-ended
            a=j*2*math.pi/24;V.append((x+w/2*math.cos(a),yy+s*o0+(l/2-w/2)*(1 if math.sin(a)>0 else -1)+w/2*math.sin(a)))
        V=np.array(V);o=mesh('lol',np.r_[np.c_[V,np.full(24,-.16)],np.c_[V,np.full(24,-.02)]],[tuple(range(24,48)),tuple(range(23,-1,-1))]+[(j,(j+1)%24,24+(j+1)%24,24+j) for j in range(24)],LOL,col=np.array([(k_,k_*.98,k_*.94)]*26));o.data.uv_layers.new(name='UVMap').data.foreach_set('uv',np.array([[ (o.data.vertices[l_.vertex_index].co.x*1.+i*.37),(o.data.vertices[l_.vertex_index].co.y*.25+i*.7)][::-1] for l_ in o.data.loops],np.float32).ravel())
    q=B();[q.lathe(Matrix.Translation((-9,td-s*yy_,-.5))@Matrix.Rotation(math.pi/2,4,'Y'),[(0,0),(.30,0),(.30,18),(0,18)],14,(1.1,1.05,.9)) for yy_ in(.9,7.5)];q.obj('dow',WILL,True)
    fl_=B()
    for x in(-8.7,8.7):q=B();q.lathe(T(x,td-s*.6,-.3),[(.09,0),(.09,4.6),(0,5.2)],8);q.obj('pick',ENDW);fl_.quad((x,td-s*.6,3.2),(x+2.5,td-s*.6-.3,3.9),(x+2.5,td-s*.6-.3,3.95),(x,td-s*.6,4.7),(1,1,1))
    fl_.obj('flag',flat('fl%d'%int(td),(.72,.05,.04),.7))
hitmat()
if view!='x': # a sunflower seed on your shelf, for scale
    pass
# ---- food
def veg(name,fn): n=N(name);return fn(n)
def seedmesh(sd):
    bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=28,v_segments=18,radius=1);C=np.array([q.co for q in bm.verts]);t=(C[:,2]+1)/2;wv=np.sin(np.pi*clip(t*.93+.02,0,1))**.75*(1-.35*t);a=np.arctan2(C[:,1],C[:,0]);C=np.c_[np.cos(a)*wv*1.0,np.sin(a)*wv*.62,(t-.5)*4.0]
    for q,c_ in zip(bm.verts,C):q.co=c_
    m=bpy.data.meshes.new('seed');bm.to_mesh(m);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));return link(bpy.data.objects.new('seed%d'%sd,m))
SE=N('seedm');p=SE.n('TexCoord').outputs['Object'];sp=SE.n('SeparateXYZ');SE.l(p,sp.inputs[0]);an=SE.math('ARCTAN2',SE.math('MULTIPLY',sp.outputs[1],1.6),sp.outputs[0]);st=SE.math('SINE',SE.math('ADD',SE.math('MULTIPLY',an,9),SE.math('MULTIPLY',SE.noise(.9,3,p),3)));SEED=SE.bsdf(SE.mix(SE.ramp(st,.25,.7),(.030,.026,.026),(.80,.76,.68)),.42,bump=st,bs=.15,bd=.05)
sds=[]
for i in range(3):o=seedmesh(i);o.data.materials.append(SEED);sds.append(o)
sd2=lambda:[link(bpy.data.objects.new('sc%d'%i,q.data)) for i,q in enumerate(sds)]
for k in range(7):
    if not BAKE and k in(LIT,NEXT):continue
    P=[];Rt=[];S_=[];m=26
    for i in range(m):
        a=i*2*math.pi/m+rg.normal()*.03;r=14.6+rg.normal()*.35;x,d=RINGS[k][0]+r*math.cos(a),RINGS[k][1]+r*math.sin(a);up_=i%3==0
        P.append((x,d,float(Hh(np.array(x),np.array(d)))+(1.55 if up_ else .55)));Rt.append(((rg.normal()*.22,rg.normal()*.22,a+1.57) if up_ else (1.45+rg.normal()*.12,rg.normal()*.2,a+rg.normal()*.5)));S_.append(.85+.2*R())
    with state(k,'dark'):scatter('seedr%d'%k,sd2(),P,Rt,S_)
P=[];Rt=[];S_=[]
for _ in range(120): # and dropped on the way
    x,d=rg.uniform(-150,150),rg.uniform(12,330);P.append((x,d,float(Hh(np.array(x),np.array(d)))+.5));Rt.append((1.5+rg.normal()*.2,rg.normal()*.3,R()*6));S_.append(.8+.3*R())
for x,d in((-9.5,14),(7.5,19),(12.5,16.5),(-15,22),(-4.5,27)):P.append((x,d,float(Hh(np.array(x),np.array(d)))+.35));Rt.append((1.5,.2,R()*6));S_.append(.62)
scatter('seeds',sds,P,Rt,S_)
CA=N('carrot');p=CA.n('TexCoord').outputs['Object'];sp=CA.n('SeparateXYZ');CA.l(p,sp.inputs[0]);r2=CA.math('POWER',CA.math('ADD',CA.math('MULTIPLY',sp.outputs[0],sp.outputs[0]),CA.math('MULTIPLY',sp.outputs[1],sp.outputs[1])),.5);core=CA.ramp(r2,.95,1.15);an=CA.math('ARCTAN2',sp.outputs[1],sp.outputs[0]);ry=CA.math('SINE',CA.math('MULTIPLY',an,22));cc_=CA.mix(core,(.80,.27,.02),(.66,.125,.004));cc_=CA.mix(CA.math('MULTIPLY',CA.ramp(ry,.3,1),.25),cc_,(1.,.50,.10));CAR=CA.bsdf(cc_,.28,bump=CA.noise(3,5,p),bs=.25,bd=.06);b=[q for q in CA.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Subsurface Weight'].default_value=.4;b.inputs['Subsurface Radius'].default_value=(1.2,.4,.1);b.inputs['Emission Color'].default_value=(1.,.25,.01,1);b.inputs['Emission Strength'].default_value=.05
cs=[]
for i in range(3):q=B();r=2.05;q.lathe(Matrix.Identity(4),[(0,0),(r*.97,0),(r,.1),(r*1.01,.55),(r*.97,.66),(0,.70)],40);o=q.obj('coin%d'%i,CAR,True);o.data.set_sharp_from_angle(angle=math.radians(40));cs.append(o)
for k in(range(7) if BAKE else(LIT,)):
    P=[];Rt=[];S_=[];x0,d0=RINGS[k]
    for i in range(27):a=i*2*math.pi/27;r=14.3+(.5 if i%2 else -.2);x,d=x0+r*math.cos(a),d0+r*math.sin(a);P.append((x,d,float(Hh(np.array(x),np.array(d)))+.45+.45*(i%2)));Rt.append((rg.normal()*.10,rg.normal()*.10,R()*6));S_.append(1.)
    for i in range(8):a=i*2*math.pi/8+.2;x,d=x0+15.4*math.cos(a),d0+15.4*math.sin(a);P.append((x,d,float(Hh(np.array(x),np.array(d)))+2.2));Rt.append((1.42,rg.normal()*.12,a+1.57));S_.append(1.15)
    with state(k,'lit'):scatter('coins%d'%k,[link(bpy.data.objects.new('cc%d'%i,q.data)) for i,q in enumerate(cs)],P,Rt,S_)
for q in cs:q.hide_render=True
BL=N('blue');p=BL.n('TexCoord').outputs['Object'];ge=BL.n('NewGeometry');BLU=BL.bsdf(BL.mix(BL.ramp(BL.noise(1.3,5,p,.65),.35,.68),(.022,.030,.16),(.17,.25,.60)),.45,bump=BL.noise(3,4,p),bs=.1,bd=.05)
bs_=[]
for i in range(3):q=B();r=1.55;q.lathe(Matrix.Identity(4),[(0,-r*.9),(r*.55,-r*.78),(r*.93,-r*.32),(r,.08*r),(r*.86,.50*r),(r*.55,.80*r),(r*.36,.90*r),(r*.40,1.0*r),(r*.28,.93*r),(r*.16,.76*r),(0,.72*r)],30);bs_.append(q.obj('bb%d'%i,BLU,True))
for k in(range(7) if BAKE else(NEXT,)):
    P=[];Rt=[];S_=[];x0,d0=RINGS[k]
    for i in range(30):a=i*2*math.pi/30;r=14.4+rg.normal()*.25;x,d=x0+r*math.cos(a),d0+r*math.sin(a);P.append((x,d,float(Hh(np.array(x),np.array(d)))+1.25));Rt.append((rg.normal()*.5,rg.normal()*.5,R()*6));S_.append(.88+.22*R())
    for i in range(8):a=i*2*math.pi/8+.2;x,d=x0+15.0*math.cos(a),d0+15.0*math.sin(a);P.append((x,d,float(Hh(np.array(x),np.array(d)))+3.5));Rt.append((rg.normal()*.5,rg.normal()*.5,R()*6));S_.append(1.)
    with state(k,'next'):scatter('berries%d'%k,[link(bpy.data.objects.new('bc%d'%i,q.data)) for i,q in enumerate(bs_)],P,Rt,S_)
for q in bs_:q.hide_render=True
# broccoli where he left it, in stands along the back
BR=N('broc');oi=BR.n('ObjectInfo');p=BR.pos();FLO=BR.bsdf(BR.mix(BR.noise(1.1,4,p),(.030,.095,.022),(.13,.26,.055)),.8,bump=BR.noise(3.5,4,p),bs=.9,bd=.4);STK=flat('stk',(.42,.55,.24),.55)
def broc(sd,nm):
    g=np.random.default_rng(sd);V=[];F=[];q=B();q.lathe(Matrix.Identity(4),[(1.9,0),(1.6,2.5),(1.7,5.5),(2.6,8)],16);bm=bmesh.new()
    for i in range(13):
        a=g.uniform(0,6.283);rr=0 if i==0 else (2.7 if i<6 else 4.9);a=i*1.256 if i<6 else i*.9;z=11.6-rr*.62+g.uniform(-.4,.4);r=2.5-.10*rr;c_=Vector((rr*math.cos(a),rr*math.sin(a),z));q.lathe(Matrix.Translation((0,0,4.5))@(c_-Vector((0,0,4.5))).to_track_quat('Z','Y').to_matrix().to_4x4(),[(.8,0),(.7,(c_-Vector((0,0,4.5))).length)],8)
        for j in range(95):
            t=np.arccos(1-1.35*(j+.5)/95);f_=j*2.39996;n_=Vector((math.sin(t)*math.cos(f_),math.sin(t)*math.sin(f_),math.cos(t)));bmesh.ops.create_icosphere(bm,subdivisions=1,radius=.40*g.uniform(.8,1.2),matrix=Matrix.Translation(c_+n_*r*g.uniform(.94,1.06)))
    m=bpy.data.meshes.new(nm);bm.to_mesh(m);bm.free();m.materials.append(FLO);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));o=link(bpy.data.objects.new(nm,m));s_=q.obj(nm+'s',STK,True);return join([o,s_],nm)
bp=[broc(i,'bro%d'%i) for i in range(3)]
for x,d,s in((-118,FAR+46,1.5),(-138,FAR+66,2.1),(-104,FAR+78,1.3),(172,FAR+40,1.9),(196,FAR+70,2.4),(150,FAR+88,1.5),(-215,FAR-10,2.2),(-160,FAR+20,1.2),(240,FAR+10,2.2),(-150,60,1.8),(156,64,1.8)):
    for o in copies([bp[int(R()*3)]],T(x,d,float(Hh(np.array(x),np.array(d)))-1.,R()*6)@Matrix.Rotation((R()-.5)*.3,4,'X')@Matrix.Scale(s,4)):pass
[setattr(o,'hide_render',True) for o in bp]
# ---- his things. the wheel: moulded plastic on its stand
def plas(name,col,rough=.22,alpha=None):
    n=N(name);m=n.bsdf(col,rough);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Coat Weight'].default_value=.5
    if alpha is not None:b.inputs['Alpha'].default_value=alpha
    return m
TEA=plas('teal',(.03,.36,.40));CRM=plas('cream',(.80,.74,.62));TEAC=plas('tealc',(.35,.75,.78),.1,.42)
WX,WD_=-88,FAR+112;WZ=float(Hh(np.array(WX),np.array(WD_)));WM=T(WX,WD_,WZ+24,.55)@Matrix.Rotation(-math.pi/2,4,'X') # axis toward you
q=B();q.lathe(WM,[(20,-6),(21,-6.2),(21,6.2),(20,6),(20,-6)],72);q.lathe(WM,[(20.4,-6.6),(21.8,-6.2),(21.8,-5.2),(20.4,-5.)],72);q.lathe(WM,[(20.4,5.),(21.8,5.2),(21.8,6.2),(20.4,6.6)],72);q.lathe(WM,[(3,-7),(3.2,-6),(3.,-3)],24)
for i in range(60):a=i*math.pi/30;q.box(WM@Matrix.Rotation(a,4,'Z')@Matrix.Translation((19.7,0,-6)),.7,.7,12)
for i in range(5):a=i*2*math.pi/5;q.box(WM@Matrix.Rotation(a,4,'Z')@Matrix.Translation((11.2,0,-6.4)),18.4,2.2,1.)
q.obj('wheel',TEA,True).data.set_sharp_from_angle(angle=math.radians(35));q=B();q.lathe(WM@Matrix.Translation((0,0,-6.2)),[(0,0),(20.2,0)],64);q.obj('wback',TEAC)
WHL=[o for o in bpy.data.objects if o.name.split('.')[0]=='wheel'];LAY['live']=list(WHL)
q=B();S0=T(WX,WD_,WZ,.55)
for s in(-1,1):q.box(S0@Matrix.Translation((s*11,8.5,-1))@Matrix.Rotation(-s*.42,4,'Y'),2.6,2.2,27.5)
q.box(S0@Matrix.Translation((0,3,-1)),34,17,2.4);q.obj('stand',CRM)
# the bottle on the glass
GX=-22;GD=FAR+232;q=B();BM=T(GX+64,GD,34);CLR=plas('clr',(.80,.90,.95),.04,.22);WAT=plas('wat',(.30,.62,.85),.02,.50);REDP=plas('redp',(.62,.03,.025))
q.lathe(BM,[(10,0),(10.6,2),(10.6,40),(9,46),(4,49),(0,50)],48);q.obj('bot',CLR,True);q=B();q.lathe(BM,[(0,1),(9.9,1.5),(9.9,30),(0,30.1)],48);q.obj('water',WAT,True);q=B();q.lathe(T(GX+64,GD,24),[(4.5,0),(8,2),(11.4,5),(11.6,11),(10.7,11.4)],40);q.obj('capb',REDP,True);STLM=flat('stl',(.75,.76,.78),.12,1.);tubes([[(GX+64,GD,25),(GX+64,GD-1,19),(GX+63,GD-7,13),(GX+61,GD-16,8)]],1.5,STLM,'spout',4)
# the bowl: glazed, chipped at the rim, heaped
BX,BD_=74,FAR+86;BZ=float(Hh(np.array(BX),np.array(BD_)))-1.;q=B();q.lathe(T(BX,BD_,BZ),[(14,0),(15.5,.6),(18.6,6),(20.,10),(20.3,10.6),(19.6,11.),(18.8,10.4),(16.5,5),(0,3)],72);q.obj('bowl',plas('bowl',(.045,.13,.36),.10),True);q=B();q.lathe(T(BX,BD_,BZ),[(19.75,8.2),(20.0,9.),(19.9,9.4)],72);q.obj('bband',plas('bb',(.85,.80,.68),.1),True)
P=[];Rt=[];S_=[]
for _ in range(330):
    r=17*R()**.5;a=R()*6.283;P.append((BX+r*math.cos(a),BD_+r*math.sin(a),BZ+9.5+5.5*(1-(r/17)**2)+rg.uniform(-.5,.5)));Rt.append((rg.uniform(0,6.28),rg.uniform(0,6.28),rg.uniform(0,6.28)));S_.append(.7+.3*R())
scatter('heap',sds[:1]and[bpy.data.objects.new('hs',sds[0].data)] and [link(bpy.data.objects.new('hs%d'%i,sds[0].data)) for i in range(2)],P,Rt,S_)
# half a coconut for a house, and tubes along the right
CO=N('coco');p=CO.pos();COC=CO.bsdf(CO.mix(CO.noise(.5,7,p,.75),(.09,.045,.02),(.34,.19,.09)),.85,bump=CO.noise(1.,7,CO.scale(p,(1,1,2.4)),.7),bs=1,bd=.8);CX,CD=146,FAR+62;CZ=float(Hh(np.array(CX),np.array(CD)))-2
bm=bmesh.new();bmesh.ops.create_uvsphere(bm,u_segments=96,v_segments=60,radius=1);dr=Vector((-.55,-.83,0)).normalized();kill=[f_ for f_ in bm.faces if f_.calc_center_median().z<-.05 or ((lambda c_:(c_-dr*c_.dot(dr)-Vector((0,0,.12))).length<.40 and c_.dot(dr)>0)(f_.calc_center_median()))];bmesh.ops.delete(bm,geom=kill,context='FACES');m=bpy.data.meshes.new('coco');bm.to_mesh(m);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));m.materials.append(COC);o=link(bpy.data.objects.new('coco',m));o.location=(CX,CD,CZ);o.scale=(24,24,22);sm=o.modifiers.new('s','SOLIDIFY');sm.thickness=.07;sm.offset=-1
TY=plas('ty',(.90,.55,.03),.12,.62);TR=plas('tr',(.72,.10,.03));tq=[(230,FAR-90,9),(224,FAR-20,9),(214,FAR+40,10),(212,FAR+84,18),(208,FAR+110,34),(196,FAR+130,50)];from scipy.interpolate import splprep,splev;tk,_=splprep(np.array(tq,float).T,s=0);S=np.array(splev(np.linspace(0,1,60),tk)).T;tubes([[tuple(q_) for q_ in S]],8.5,TY,'tube',6)
q=B()
for i in range(4,58,8):d_=Vector(S[i+1]-S[i]).normalized();q.lathe(Matrix.Translation(S[i])@d_.to_track_quat('Z','Y').to_matrix().to_4x4(),[(8.6,-1.6),(9.8,-1.4),(9.8,1.4),(8.6,1.6)],36)
q.obj('coll',TR,True)
# hay, and a carrot he has been at
HY=N('hay');at=HY.n('Attribute');at.attribute_name='col';HAY=HY.bsdf(at.outputs[0],.7);V=[];C_=[]
for hx,hd,hr,n_ in((-60,FAR+62,17,1500),(-196,FAR+96,30,2200),(26,FAR+128,20,1500)):
    hz=float(Hh(np.array(hx),np.array(hd)))
    for _ in range(n_):r=hr*R()**.6;a=R()*6.283;l=rg.uniform(6,17);t=Vector((rg.normal(),rg.normal(),rg.normal()*.35)).normalized();p0=Vector((hx+r*math.cos(a),hd+r*math.sin(a),hz+max(.4,(1-(r/hr)**2)*hr*.42*R()**.5+.5)));w=Vector((t.y,-t.x,.3)).normalized()*.17;V+=[p0-t*l/2-w,p0-t*l/2+w,p0+t*l/2+w*.6,p0+t*l/2-w*.6];k_=.6+.6*R();C_.append(np.array((.50,.46,.17) if R()<.6 else (.36,.42,.14))*k_)
mesh('hay',[tuple(v_) for v_ in V],np.arange(len(V)).reshape(-1,4),HAY,col=np.array(C_))
# ---- the glass, just there: a bright edge or two
GLS=N('gls');t_=GLS.n('BsdfTransparent');gl_=GLS.n('BsdfGlossy');gl_.inputs[1].default_value=.02;fr=GLS.n('Fresnel');fr.inputs[0].default_value=1.45;mx=GLS.n('MixShader');GLS.l(GLS.math('MULTIPLY',fr.outputs[0],.5),mx.inputs[0]);GLS.l(t_.outputs[0],mx.inputs[1]);GLS.l(gl_.outputs[0],mx.inputs[2]);GLS.l(mx.outputs[0],GLS.out.inputs[0])
GB=FAR+245;q=B();q.quad((-330,GB,-20),(330,GB,-20),(330,GB,330),(-330,GB,330));[q.quad((s*330,-200,-20),(s*330,GB,-20),(s*330,GB,330),(s*330,-200,330)) for s in(-1,1)];o=q.obj('pane',GLS.m);o.visible_shadow=False
q=B();[q.box(T(s*330,GB,-20),7,7,360) for s in(-1,1)];q.obj('corner',plas('blk',(.02,.02,.022),.3))
PRE=set(bpy.data.objects)
# ---- the hamster in his ball. fur strand by strand
HP=[(0,-1.0,0,5.6,7.6,5.2),(0,2.9,.6,4.9,5.2,4.7),(0,6.6,1.0,3.9,4.0,3.7),(-2.1,8.0,-.5,2.2,2.3,2.0),(2.1,8.0,-.5,2.2,2.3,2.0),(0,9.6,-.1,1.6,1.7,1.4),(-3.3,-4.5,-2.4,2.7,3.6,2.6),(3.3,-4.5,-2.4,2.7,3.6,2.6),(-2.6,4.6,-3.2,1.2,1.6,1.7),(2.6,4.6,-3.2,1.2,1.6,1.7)]
mb=bpy.data.metaballs.new('mb');mb.resolution=.38;mb.render_resolution=.38;mb.threshold=.25;mo=link(bpy.data.objects.new('mb',mb))
for x,y,z,a,b_,c_ in HP:e=mb.elements.new(type='ELLIPSOID');e.co=(x,y,z);e.radius=1.32;e.size_x,e.size_y,e.size_z=a*.92,b_*.92,c_*.92
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(mo.evaluated_get(dg));bpy.data.objects.remove(mo);body=link(bpy.data.objects.new('body',me))
nv=len(me.vertices);co=np.zeros(nv*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);print('hamster',nv,co.min(0),co.max(0))
SK=flat('skin',(.42,.22,.13),.8);me.materials.clear();me.materials.append(SK);[me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool))]
me.calc_loop_triangles();nt=len(me.loop_triangles);ti=np.zeros(nt*3,np.int32);me.loop_triangles.foreach_get('vertices',ti);ti=ti.reshape(-1,3);A_=co[ti];nn=np.cross(A_[:,1]-A_[:,0],A_[:,2]-A_[:,0]);ar=np.linalg.norm(nn,axis=1);nn/=np.maximum(ar,1e-9)[:,None];NF=90000;pk=rg.choice(nt,NF,p=ar/ar.sum());w=rg.dirichlet((1,1,1),NF);P0=(A_[pk]*w[...,None]).sum(1);vn=np.zeros(nv*3,np.float32);me.vertices.foreach_get('normal',vn);vn=vn.reshape(-1,3);NN=(vn[ti[pk]]*w[...,None]).sum(1);NN/=np.linalg.norm(NN,axis=1)[:,None]
eyeP=np.array([[-2.15,8.85,1.75],[2.15,8.85,1.75]]);nose=np.array([0,11.35,.15]);de=np.minimum(np.linalg.norm(P0-eyeP[0],axis=1),np.linalg.norm(P0-eyeP[1],axis=1));dn=np.linalg.norm(P0-nose,axis=1);k=(de>.62)&(dn>.55);P0,NN,de,dn=P0[k],NN[k],de[k],dn[k];NF=len(P0)
flow=np.array([0,-1.,-.18])[None]-NN*(NN@np.array([0,-1.,-.18]))[:,None];flow/=np.maximum(np.linalg.norm(flow,axis=1),1e-6)[:,None];ln=(.95+.35*rg.random(NF))*ss(12,7,P0[:,1])*.75+.28;hd=ss(5,8,P0[:,1]);ln=ln*(1-.35*hd)
t=np.linspace(0,1,5)[None,:,None];cl=N1(P0[:,0]*3,P0[:,1]*3+P0[:,2]*5,5,3)[:,None]*.35;lat=np.cross(NN,flow);K_=P0[:,None]+ln[:,None,None]*(NN[:,None]*(t*.75)+flow[:,None]*(t**1.4*.85)+lat[:,None]*t*cl[:,None])+rg.normal(size=(NF,1,3))*.10*t
hr=bpy.data.hair_curves.new('fur');hr.add_curves([5]*NF);hr.points.foreach_set('position',K_.astype(np.float32).ravel());ra=hr.attributes.get('radius') or hr.attributes.new('radius','FLOAT','POINT');ra.data.foreach_set('value',np.tile(np.array([.040,.040,.034,.022,.006],np.float32),NF))
bel=ss(-.9,-2.4,P0[:,2]+.25*np.abs(P0[:,0])*.0)*1.;chk=np.exp(-((np.abs(P0[:,0])-2.9)/1.5)**2-((P0[:,1]-7.8)/1.7)**2-((P0[:,2]+.6)/1.6)**2);muz=ss(1.9,1.0,dn);strp=np.exp(-(P0[:,0]/.75)**2)*(P0[:,2]>2)*ss(9,6,P0[:,1])*.7;wht=clip(np.maximum(np.maximum(bel,chk*1.3),muz*.9),0,1)[:,None];gold=np.array((.60,.27,.075));col=gold*(1-wht)+np.array((.90,.80,.66))*wht;col=col*(1-strp[:,None])+np.array((.20,.085,.03))*strp[:,None];col=col*(.78+.44*rg.random((NF,1)))*(1-.25*ss(1.3,.7,de))[:,None]
ca=hr.attributes.new('col','FLOAT_COLOR','CURVE');ca.data.foreach_set('color',np.c_[col,np.ones(NF)].astype(np.float32).ravel());FU=N('furm');at=FU.n('Attribute');at.attribute_name='col';hb=FU.n('BsdfHairPrincipled');hb.inputs['Color'].default_value=(1,1,1,1);FU.l(at.outputs[0],hb.inputs['Color']);hb.inputs['Roughness'].default_value=.42;hb.inputs['Radial Roughness'].default_value=.55;FU.l(hb.outputs[0],FU.out.inputs[0]);hr.materials.append(FU.m);fur=link(bpy.data.objects.new('fur',hr))
hp=[body,fur];EYE=flat('eye',(.006,.004,.004),.03);PINK=N('pink');PNK=PINK.bsdf((.78,.36,.30),.45);[q.inputs['Subsurface Weight'].__setattr__('default_value',.4) for q in PINK.t.nodes if q.type=='BSDF_PRINCIPLED']
def ell(p,r,m,rot=None):
    q=B();M=Matrix.Translation(p)@(rot or Matrix.Identity(4))@Matrix.Diagonal((*r,1));q.lathe(M,[(math.sin(a),-math.cos(a)) for a in np.linspace(0.001,math.pi-.001,20)],28);o=q.obj('e',m,True);hp.append(o);return o
[ell(e_,(.62,.62,.66),EYE) for e_ in eyeP];ell((0,11.35,.18),(.42,.34,.32),PNK)
PAWS={};EAR=N('ear');EARM=EAR.bsdf(EAR.mix(EAR.noise(1.2,4,EAR.pos()),(.55,.26,.19),(.70,.38,.28)),.6)
for s in(-1,1): # ears: thin cups, turned out
    q=B();M=Matrix.Translation((s*2.85,6.3,3.7))@Matrix.Rotation(s*.55,4,'Y')@Matrix.Rotation(-.30,4,'X')@Matrix.Rotation(-s*.35,4,'Z');g=12
    for i in range(g):
        for j in range(g):
            def pt(i,j):u=(i/g)*2-1;v=j/g;w_=1.35*math.sin(math.pi*(v*.80+.16))**.7;return M@Vector((u*w_,.55*(u*u)-.35,v*2.5))
            q.quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1))
    o=q.obj('ear',EARM,True);sm=o.modifiers.new('s','SOLIDIFY');sm.thickness=.14;hp.append(o)
    for y,z,sx in((5.7,-4.7,2.7),(-5.0,-5.0,3.6)):
        n0=len(hp);ell((s*sx,y,z),(.62,1.05,.36),PNK);[ell((s*sx+(j-1)*.42,y+1.0,z-.05),(.17,.50,.16),PNK) for j in range(3)];PAWS.update({q_:(0 if (s>0)==(y>0) else math.pi) for q_ in range(n0,len(hp))})
wh=[]
for s in(-1,1):
    for j in range(8):a=(j-3.5)*.16;wh.append([(s*1.2,10.4,-.05+j*.05),(s*3.2,10.9,.1+a*2.2),(s*5.4,10.2,.1+a*4.6)])
hp.append(tubes(wh,.022,flat('wh',(.85,.82,.78),.4),'whisk'))
HDG=math.atan2(-(RINGS[LIT][0]),RINGS[LIT][1]-MID)*0+2.62 # he is running toward you and the carrots
HM=Matrix.Translation((0,MID,-DROP+6.05))@Matrix.Rotation(-HDG,4,'Z')@Matrix.Scale(.93,4)
bpy.context.view_layer.update();HB=[o.matrix_world.copy() for o in hp]
for o,m0 in zip(hp,HB):o.matrix_world=HM@m0
# the ball: two clear halves on a teal seam, slots to breathe by, a screw cap
SL=N('shell');gl_=SL.n('BsdfGlossy');gl_.inputs[1].default_value=.03;tr=SL.n('BsdfTransparent');tr.inputs[0].default_value=(.94,.975,.98,1);fr=SL.n('Fresnel');fr.inputs[0].default_value=1.5;mx=SL.n('MixShader');SL.l(SL.math('ADD',SL.math('MULTIPLY',fr.outputs[0],.85),.012),mx.inputs[0]);SL.l(tr.outputs[0],mx.inputs[1]);SL.l(gl_.outputs[0],mx.inputs[2]);SL.l(mx.outputs[0],SL.out.inputs[0])
SB=Matrix.Translation((0,MID,-DROP+Rb*.985))@Matrix.Rotation(.55,4,'X')@Matrix.Rotation(.62,4,'Y');q=B();q.lathe(SB,[(Rb*math.sin(a),-Rb*math.cos(a)) for a in np.linspace(.001,math.pi-.001,64)],128);o=q.obj('shell',SL.m,True);o.visible_shadow=False
TS=plas('ts',(.02,.33,.37),.15);q=B();q.lathe(SB,[(13.6,-.55),(14.25,-.6),(14.35,0),(14.25,.6),(13.6,.55)],128);cz=math.sqrt(Rb*Rb-5.2**2)
for s in(-1,1):MM=SB@(Matrix.Identity(4) if s>0 else Matrix.Rotation(math.pi,4,'X'));q.lathe(MM@Matrix.Translation((0,0,cz)),[(4.7,-.3),(5.5,-.3),(5.6,.35),(4.7,.5),(4.7,-.3)],56)
q.obj('seam',TS,True).data.set_sharp_from_angle(angle=math.radians(40));q=B()
for lat in(.42,.80,-.42,-.80):
    m_=14 if abs(lat)<.6 else 10
    for i in range(m_):
        a=i*2*math.pi/m_+(.2 if lat>0 else 0);M=SB@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(-lat,4,'Y')@Matrix.Translation((Rb,0,0))
        for zz in(-.42,.42):q.box(M@Matrix.Translation((0,0,zz-.09)),.34,3.0,.18)
        for yy in(-1.5,1.5):q.box(M@Matrix.Translation((0,yy,-.5)),.34,.2,1.)
q.obj('slots',TS)
LAY['ball']=[o for o in bpy.data.objects if o not in PRE]
if BAKE:
    SEAM=[o for o in LAY['ball'] if o.name.startswith(('seam','slots'))];os.makedirs(OUT+'bake',exist_ok=True)
    export(OUT+'bake/ham_shell.bin',SEAM,SB.inverted(),[(.02,.33,.37)]*len(SEAM));export(OUT+'bake/ham_wheel.bin',WHL[:1],WM.inverted(),[(.03,.36,.40)]);print('WHEEL',[list(q) for q in WM])
    if 'meshes' in sys.argv:sys.exit()
    show,ortho,C,shoot,D_,do=bake('ham',0.,48,('light','env'))
    if do('run_000'): # him, from every side, mid-stride
        import re
        for o in bpy.data.objects:
            if o.type in('MESH','CURVE','CURVES') and o not in hp:o.hide_render=o.name.split('.')[0] not in('ground',)
        for o in hp:o.hide_render=False
        PAW=[(i,o) for i,o in enumerate(hp) if HB[i].translation.length<.01 and False];ns=4;ny=32;sc.view_settings.exposure=0.
        e_=Vector((0,-4.5,1.651));v_=(C-e_).normalized();C2=Vector((0,MID,-DROP+6.6));ortho(C2-v_*60,C2,20)
        for o in bpy.data.objects:
            if o.name.split('.')[0]=='ground':o.visible_camera=False
        for y in range(ny):
            H_=Matrix.Translation((0,MID,-DROP+6.05))@Matrix.Rotation(-y*2*math.pi/ny,4,'Z')@Matrix.Scale(.93,4)
            for s_ in range(ns):
                for i,o in enumerate(hp):
                    q=PAWS.get(i);M0=HB[i]
                    if q is not None:
                        ph=s_*2*math.pi/ns+q;M0=Matrix.Translation((0,1.7*math.sin(ph),.8*max(0,math.cos(ph))))@M0
                    o.matrix_world=H_@M0
                shoot(D_+'ham_run_%d%02d'%(s_,y),256,256,32,None,True,False)
    sys.exit()
go(view,out,W,H,spp,float(next((a[4:] for a in sys.argv if a.startswith('exp=')),0)))
