# The Pinball Table, place first: "the well". One machine, switched on, seen from a ball's height. Its makers pressed a
# steel well into the middle of the playfield, and everything else stands where a ball comes to it or leaves it: the lanes
# it drops in by, the bumpers that throw it about, the wire rail that carries it round, the rubber that turns it back.
# A metre here is a millimetre there, so it is lit and finished as a close-up: lacquer over print over maple, chrome,
# moulded plastic with a bulb behind it. python3 pin.py tee out W H spp
from rl import *
view,out,W,H,spp=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]);sc=reset();random.seed(5);rg=np.random.default_rng(8)
c=sc.cycles;c.max_bounces=8;c.glossy_bounces=5;c.transmission_bounces=6;c.transparent_max_bounces=24;c.sample_clamp_indirect=3
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.030,.018,.065,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55
def iso(fn,val,n,r0=40.,r1=300.):
    a=np.linspace(0,2*math.pi,n,endpoint=False);lo=np.full(n,r0);hi=np.full(n,r1)
    for _ in range(36):m=(lo+hi)/2;p=fn(np.cos(a)*m,MID+np.sin(a)*m);lo=np.where(p<val,m,lo);hi=np.where(p<val,hi,m)
    return np.c_[np.cos(a)*lo,MID+np.sin(a)*lo]
def loft(name,R_,m,smooth=True):
    n=len(R_[0]);V=np.concatenate(R_);i=np.arange(n);j=(i+1)%n;return mesh(name,V,np.concatenate([np.c_[a*n+i,a*n+j,(a+1)*n+j,(a+1)*n+i] for a in range(len(R_)-1)]),m,smooth)
def coat(m,w_=1.,r=.04):
    for q in m.node_tree.nodes:
        if q.type=='BSDF_PRINCIPLED':q.inputs['Coat Weight'].default_value=w_;q.inputs['Coat Roughness'].default_value=r
    return m
# ---- what it is made of
PL=N('play');p=PL.pos();mp=PL.n('Mapping');mp.inputs['Location'].default_value=(.5,170/920,0);mp.inputs['Scale'].default_value=(1/540,1/920,1);PL.l(p,mp.inputs[0]);im=PL.n('TexImage');im.image=bpy.data.images.load(TEX+'pin_play.png');PL.l(mp.outputs[0],im.inputs[0]);scf=PL.noise(1,5,PL.scale(p,(.9,.05,1)),.7);scf2=PL.noise(1,5,PL.scale(p,(.06,.8,1)),.7);sm_=PL.ramp(PL.math('MAXIMUM',scf,scf2),.66,.72)
PLAY=coat(PL.bsdf(PL.mix(PL.math('MULTIPLY',sm_,.10),im.outputs[0],(.6,.6,.62)),PL.math('ADD',.32,PL.math('MULTIPLY',PL.noise(.12,6,p,.7),.25))),1.,.07)
STL=N('steel');p=STL.pos();sp=STL.n('SeparateXYZ');STL.l(p,sp.inputs[0]);br=STL.noise(1,4,STL.scale(p,(.02,.02,14.)),.7);rad=STL.n('TexNoise');STEEL=STL.bsdf(STL.mix(br,(.66,.67,.70),(.88,.89,.92)),STL.math('ADD',.24,STL.math('MULTIPLY',STL.noise(.3,6,p,.7),.18)),1.,bump=br,bs=.10,bd=.05)
CHR=flat('chrome',(.88,.88,.90),.06,1.);RUB=flat('rubber',(.86,.84,.80),.55);RUBR=flat('rubr',(.62,.012,.02),.5)
MP=N('maple');p=MP.pos();wd=MP.img(TEX+'kitchen_wood_d.jpg',MP.scale(p,(1,1,1)),1/2.2);sx=MP.n('SeparateXYZ');MP.l(p,sx.inputs[0]);MAPLE=coat(MP.bsdf(MP.mix(1,hsv(MP,wd,1.15,1.7),(1.,.80,.56),'MULTIPLY'),.35),1.,.03)
PY=N('ply');sx=PY.n('SeparateXYZ');PY.l(PY.pos(),sx.inputs[0]);st=PY.math('GREATER_THAN',PY.math('FRACT',PY.math('MULTIPLY',sx.outputs[2],.42)),.5);PLY=PY.bsdf(PY.mix(PY.math('MULTIPLY',PY.noise(1,5,PY.scale(PY.pos(),(.6,.6,5))),.5),PY.mix(st,(.52,.33,.16),(.70,.50,.28)),(.25,.14,.07)),.6)
def plastic(name,col,emit=0,rough=.12,tr=.0): # moulded, with light coming through it
    n=N(name);m=n.bsdf(col,rough,emit=col,es=emit);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Coat Weight'].default_value=.6;b.inputs['Subsurface Weight'].default_value=.25;b.inputs['Subsurface Radius'].default_value=(2,2,2);return m
WHT=plastic('white',(.86,.84,.80));BLK=plastic('black',(.012,.012,.016),0,.25)
BULB=glow('bulb',(1.,.74,.42),30);WARM=(1.,.66,.34)
# ---- the table: print and lacquer, the well pressed into it
n=1440;E0=iso(sdf,0,n);E1=iso(past,0,n);E2=iso(past,7.4,n);z3=lambda P,z=None:np.c_[P,ground(P[:,0],P[:,1]) if z is None else np.full(len(P),z)]
cc=np.tile([[0.,MID]],(n,1));loft('floor',[z3(cc+(E0-cc)*t,-DROP) for t in(0.001,.25,.5,.75,1.)],PLAY,False)
loft('dish',[z3(E0+(E1-E0)*t) for t in np.linspace(0,1,34)]+[z3(E1+(E2-E1)*t) for t in np.linspace(.05,1,8)],STEEL)
B_=[z3(iso(lambda x,d,q=q:past(x,d),q,n)) for q in(-19.5,-17.0)];b2=loft('band',[r+[0,0,.07] for r in B_],coat(flat('rb',(.62,.012,.025),.35)));B_=[z3(iso(past,q,n)) for q in(-15.8,-15.0)];loft('band2',[r+[0,0,.07] for r in B_],coat(flat('cb',(.90,.80,.55),.35)))
def Hp(x,d):
    y=ground(x,d);dk=np.minimum(d,FAR-d)<.6;return np.where(dk,np.where(np.abs(x)<10,-1.2,0),y)
v,f=grid(-271,271,-169,750,1.5,Hp,lambda x,d:past(x,d)<6.6);o=mesh('table',v,f,PLAY,True);o.data.materials.append(PLY);nz=np.zeros(len(f)*3,np.float32);o.data.polygons.foreach_get('normal',nz);o.data.polygons.foreach_set('material_index',(np.abs(nz.reshape(-1,3)[:,2])<.6).astype(np.int32));o.data.set_sharp_from_angle(angle=math.radians(30))
for sx_ in(-1,1): # the cabinet's sides and their rails
    q=B();q.box(T(sx_*276,290,-10),10,960,64,(1,1,1));q.obj('side',coat(flat('cab',(.03,.012,.06),.3)));q=B();q.box(T(sx_*274,290,54),16,960,3.5);q.obj('rail',STEEL)
# ---- the rubber that turns the ball back, stretched round its posts
L=wallline(1200,5.);top=walltop(L[:,0],L[:,1]);z=ground(L[:,0],L[:,1])
t_=np.roll(L,-1,0)-np.roll(L,1,0);t_/=np.linalg.norm(t_,axis=1)[:,None];nr=np.c_[t_[:,1],-t_[:,0]];nr*=np.sign((nr*(L-[0,MID])).sum(1))[:,None]
R_=[]
for k in range(13):a=k*2*math.pi/12;r=np.minimum(1.55,top*.48);R_.append(np.c_[L+nr*(-1.+(np.cos(a)*r))[:,None],z+top-r*1.02+np.sin(a)*r])
loft('rubber',R_,RUB)
s_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))];tot=s_[-1];ps=[np.argmin(abs(s_-u)) for u in np.arange(0,tot,21.)];q=B();g=B();jw=B()
for i in ps:
    x,d=L[i]+nr[i]*1.2;tl=top[i]>1.6;h=3.0 if tl else .5;M=T(x,d,z[i])
    M=M if tl else M@Matrix.Scale(.55,4);q.lathe(M,[(1.9,0),(1.9,.5),(1.2,.7),(1.0,h),(1.7,h+.2),(1.7,h+.9),(0,h+1.0)],20)
    if tl:g.lathe(M@Matrix.Translation((0,0,h+1.)),[(1.5,0),(1.5,1.1),(1.1,1.9),(0,2.1)],12)
q.obj('posts',CHR,True);g.obj('caps',plastic('capr',(.75,.02,.03),.9),True)
# ---- the seven lamps set in the floor, faceted under their lens
def lamp(k,col,es,dim):
    n_=N('lamp%d_%g'%(k,es));p=n_.n('TexCoord').outputs['Object'];sp=n_.n('SeparateXYZ');n_.l(p,sp.inputs[0]);an=n_.math('ARCTAN2',sp.outputs[1],sp.outputs[0]);r2=n_.math('POWER',n_.math('ADD',n_.math('MULTIPLY',sp.outputs[0],sp.outputs[0]),n_.math('MULTIPLY',sp.outputs[1],sp.outputs[1])),.5)
    fa=n_.math('ABSOLUTE',n_.math('SUBTRACT',n_.math('FRACT',n_.math('MULTIPLY',an,28/6.2832)),.5));rg_=n_.math('ABSOLUTE',n_.math('SUBTRACT',n_.math('FRACT',n_.math('MULTIPLY',r2,.42)),.5));h=n_.math('ADD',n_.math('MULTIPLY',fa,1.),n_.math('MULTIPLY',rg_,.5));core=n_.ramp(r2,15.,1.);e=n_.math('MULTIPLY',n_.math('ADD',n_.math('MULTIPLY',n_.math('POWER',core,2.2),2.6),n_.math('MULTIPLY',fa,1.5)),es)
    m=n_.bsdf(tuple(c_*dim for c_ in col),.12,emit=n_.mix(n_.math('POWER',core,3.),col,tuple(min(1,c_*.5+.5) for c_ in col)),es=n_.math('ADD',e,es*.35),bump=h,bs=.5,bd=.5);coat(m,.25,.2);[q.inputs['Specular IOR Level'].__setattr__('default_value',.2) for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'];[q.inputs['Roughness'].__setattr__('default_value',.35) for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'];x,d=RINGS[k];a=np.linspace(0,2*math.pi,72,endpoint=False);o=mesh('lens%d'%k,np.r_[[[0,0,.10]],np.c_[14.9*np.cos(a),14.9*np.sin(a),np.full(72,.05)]],np.array([(0,1+i,1+(i+1)%72) for i in range(72)]),m,True);o.location=(x,d,-DROP);m.cycles.emission_sampling='NONE'
    b=B();b.lathe(T(x,d,-DROP),[(14.8,.02),(14.9,.34),(15.3,.42),(15.8,.02)],72);b.obj('bez%d'%k,CHR,True)
for k in range(7):
    for s_,c_,e_,dm in(('lit',(1.,.27,.0),1.15,.35),('next',(.0,.18,1.),1.15,.35),('dark',(.80,.58,.30),.02,.28)):
        if not BAKE and s_!=('lit' if k==LIT else 'next' if k==NEXT else 'dark'):continue
        with state(k,s_):
            lamp(k,c_,e_,dm);x,d=RINGS[k]
            if s_=='lit':[point((x+7*math.cos(a),d+7*math.sin(a),-DROP+3.5),(1.,.34,.02),2600,3) for a in(0,2.1,4.2)]
            if s_=='next':point((x,d,-DROP+4),(.02,.25,1.),3600,3)
# small lamps along the printed way, lit toward the ring that counts
O=[0,2,4,5,3,1,6,0];on=B();on2=B();off=B();bz=B()
for a,b in zip(O,O[1:]):
    P0,P1=np.array(RINGS[a]),np.array(RINGS[b]);l=np.linalg.norm(P1-P0)
    if l<46:continue
    for s in np.arange(21.5,l-20,4.6):
        q=P0+(P1-P0)*s/l;t=on if (a==0 and b==LIT and not BAKE) else off;t.lathe(T(*q,-DROP),[(0,.16),(1.1,.12),(1.25,.02)],14,(1,1,1));bz.lathe(T(*q,-DROP),[(1.2,.02),(1.3,.16),(1.5,.02)],14)
on.obj('on',glow('onl',(1.,.35,.06),14),True) if on.v else 0;off.obj('off',plastic('offl',(.45,.05,.04),.05),True);bz.obj('bz',CHR,True)
# ---- bumpers
def bumper(x,d,col,s=1.,lit=1.,y=0):
    M=T(x,d,y)@Matrix.Scale(s,4);q=B();q.lathe(M,[(23,0),(23,1.5),(20,2.2)],64);q.lathe(M,[(25.5,5.2),(26.2,6.0),(25.5,6.8),(24.6,6.0),(25.5,5.2)],64);q.lathe(M,[(17.4,25),(18.4,25.5),(18.4,26.5),(17.2,27)],64);[q.lathe(M@Matrix.Translation((18.*math.cos(a),18.*math.sin(a),4)),[(.8,0),(.8,22)],10) for a in np.arange(0,6.2,2.094)];q.obj('bch',CHR,True)
    q=B();q.lathe(M,[(16.6,2),(17.,8),(16.4,26)],48);q.obj('bbody',plastic('bw%d'%x,(.95,.86,.70),.9*lit),True)
    n_=N('cap%d'%x);p=n_.n('TexCoord').outputs['Object'];sp=n_.n('SeparateXYZ');n_.l(p,sp.inputs[0]);an=n_.math('ARCTAN2',sp.outputs[1],sp.outputs[0]);r2=n_.math('POWER',n_.math('ADD',n_.math('MULTIPLY',sp.outputs[0],sp.outputs[0]),n_.math('MULTIPLY',sp.outputs[1],sp.outputs[1])),.5);st=n_.math('GREATER_THAN',n_.math('FRACT',n_.math('MULTIPLY',an,8/6.2832)),.5);cl=n_.mix(st,col,(.95,.88,.70));cl=n_.mix(n_.math('GREATER_THAN',r2,27.),cl,col);cl=n_.mix(n_.math('LESS_THAN',r2,8.),cl,(1.,.70,.20));gl=n_.math('ADD',n_.math('MULTIPLY',n_.ramp(r2,31,4),1.9*lit),.40*lit);m=n_.bsdf(cl,.10,emit=cl,es=gl);coat(m,1,.03);m.cycles.emission_sampling='NONE'
    q=B();q.lathe(Matrix.Identity(4),[(29.5,28.6),(31.,29.6),(31.2,33),(30,35.4),(24,37.6),(12,39.6),(0,40.2)],72);o=q.obj('bcap',m,True);o.matrix_world=M;q=B();q.lathe(M,[(0,28.8),(29.6,28.7)],48);q.obj('bund',plastic('bu%d'%x,(1.,.80,.50),1.6*lit));[point((x+20*s*math.cos(a),d+20*s*math.sin(a),y+15*s),WARM,16000*lit*s,3) for a in(3.9,5.5)]
bumper(-118,FAR+74,(.75,.02,.03));bumper(118,FAR+86,(.02,.20,.62));bumper(-40,FAR+168,(.03,.42,.40),1.);bumper(56,FAR+190,(.80,.32,.02),1.)
# ---- printed plastics on their posts, a bulb under each
def slab(P,y,col,emit,th=1.1):
    P=[Vector((*q,0)) for q in P];cen=sum(P,Vector())/len(P);Q=[]
    for i,q in enumerate(P): # round the corners
        a=P[i-1];b=P[(i+1)%len(P)];r=min(7,(q-a).length*.4,(q-b).length*.4);s0=q+(a-q).normalized()*r;s1=q+(b-q).normalized()*r;Q+=[(1-t)**2*s0+2*t*(1-t)*q+t*t*s1 for t in(0,.25,.5,.75,1.)]
    q=B();k=len(Q);q.v=[(v.x,v.y,y) for v in Q]+[(v.x,v.y,y+th) for v in Q];q.f=[tuple(range(k,2*k)),tuple(range(k-1,-1,-1))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)];q.c=[(1,1,1)]*len(q.f);q.obj('slab',plastic('sl%g'%(cen.x+cen.y),col,emit,.06));i_=B();IN=[cen+(v-cen)*.80 for v in Q];i_.v=[(v.x,v.y,y+th+.06) for v in IN];i_.f=[tuple(range(k))];i_.c=[(1,1,1)];i_.obj('ink',plastic('in%g'%(cen.x+cen.y),(.95,.84,.56),emit*.8,.06));i_=B();IN=[cen+(v-cen)*.66 for v in Q];i_.v=[(v.x,v.y,y+th+.12) for v in IN];i_.f=[tuple(range(k))];i_.c=[(1,1,1)];i_.obj('ink2',plastic('ik%g'%(cen.x+cen.y),col,emit*1.1,.06))
    p_=B();c_=B()
    for v in P:v=v+(cen-v).normalized()*5;g_=float(Hp(np.array(v.x),np.array(v.y)));p_.lathe(T(v.x,v.y,g_),[(1.5,0),(1.1,1),(1.1,y-g_-.2)],12);p_.lathe(T(v.x,v.y,y+th),[(1.7,0),(1.7,.8),(1.,1.5),(0,1.6)],8);c_.lathe(T(v.x,v.y,g_+4),[(1.2,-1.),(2.1,-.9),(2.5,0),(2.1,.9),(1.2,1.)],14)
    p_.obj('sp',CHR,True);c_.obj('sr',RUB,True);u=B();bl=B()
    for t in np.linspace(.18,.82,max(2,int((P[0]-P[1]).length/16))):v=P[0]*(1-t)+P[1]*t;v=v+(cen-v)*.30;g_=float(Hp(np.array(v.x),np.array(v.y)));bl.lathe(T(v.x,v.y,g_+3.4),[(0,0),(1.1,.5),(1.3,1.6),(.8,2.7),(0,3.)],10);point((v.x,v.y,g_+7.5),WARM,2600,1.4)
    bl.obj('gi',BULB,True)
slab([(-172,FAR+4),(-126,FAR+26),(-150,FAR+52),(-196,FAR+36)],13,(.72,.02,.03),.55);slab([(126,FAR+30),(176,FAR+2),(200,FAR+34),(150,FAR+56)],13,(.02,.16,.62),.6)
slab([(-92,FAR+22),(-34,FAR+24),(-52,FAR+50),(-86,FAR+46)],12,(.80,.34,.02),.5);slab([(34,FAR+24),(92,FAR+24),(84,FAR+48),(48,FAR+50)],12,(.03,.40,.42),.5)
slab([(-215,150),(-150,188),(-168,226),(-228,206)],13,(.03,.40,.42),.5);slab([(150,186),(214,150),(228,204),(170,226)],13,(.80,.34,.02),.5)
slab([(-228,30),(-152,40),(-160,76),(-226,84)],13,(.72,.02,.03),.5);slab([(152,40),(228,30),(226,84),(160,76)],13,(.02,.16,.62),.5)
# ---- the lanes it drops in by: wire guides, a lamp in each
q=B()
for x in(-150,-104,8,20,150,196):pass
gl=[]
for x in np.arange(-88,89,29.3):gl.append([(x,FAR+222,0),(x,FAR+222,17),(x,FAR+226,19.5),(x,FAR+262,19.5),(x,FAR+266,17),(x,FAR+266,0)])
tubes(gl,1.5,CHR,'guides',3)
q=B();[q.lathe(T(x,FAR+246,0),[(0,.4),(5,.3),(5.6,.02)],24) for x in np.arange(-73,74,29.3)];q.obj('roll',glow('rl',(1.,.75,.2),5),True)
# ---- the wire rail that carries it round, a ball on its way down it
from scipy.interpolate import splprep,splev
C=np.array([(236,FAR+250,62),(218,FAR+190,52),(190,FAR+140,41),(120,FAR+128,33),(30,FAR+128,28),(-60,FAR+124,25),(-150,FAR+112,22),(-206,FAR+40,18),(-226,FAR-60,12)],float);tk,_=splprep(C.T,s=0);t=np.linspace(0,1,260);S=np.array(splev(t,tk)).T;D=np.array(splev(t,tk,der=1)).T;D/=np.linalg.norm(D,axis=1)[:,None];sd=np.cross(D,[0,0,1.]);sd/=np.linalg.norm(sd,axis=1)[:,None];up=np.cross(sd,D)
rl_=[S+sd*o_+up*u for o_,u in((-6.5,-8),(6.5,-8),(-14.5,2),(14.5,2),(-14.5,2))];lines=[r for r in rl_[:4]]
for i in range(4,260,9):lines.append(np.array([S[i]+sd[i]*15.2*math.cos(a)+up[i]*(1+ -10.6*math.sin(a)) for a in np.linspace(0,math.pi,15)]))
tubes([[tuple(q) for q in l] for l in lines],.85,CHR,'rail',3);[tubes([[tuple(S[i]-up[i]*9),(S[i][0],S[i][1],float(Hp(S[i][0],S[i][1])))]],1.5,CHR,'leg',3) for i in(60,120,170,215)]
bm=__import__('bmesh').new();__import__('bmesh').ops.create_uvsphere(bm,u_segments=64,v_segments=40,radius=13.2);m=bpy.data.meshes.new('b2');bm.to_mesh(m);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));m.materials.append(CHR);b2=link(bpy.data.objects.new('b2',m));b2.location=tuple(S[78]+up[78]*4.4)
# ---- the head of the machine: back glass, reels of figures, its trim
GL=N('glass');uv=uvn(GL);im=GL.n('TexImage');im.image=bpy.data.images.load(TEX+'pin_glass.png');GL.l(uv,im.inputs[0]);GLASS=coat(GL.bsdf(im.outputs[0],.2,emit=im.outputs[0],es=.62),1,.02);BD=590
o=mesh('glass',[(-215,BD,-6),(215,BD,-6),(215,BD,188),(-215,BD,188)],[(0,1,2,3)],GLASS);o.data.uv_layers.new(name='UVMap').data.foreach_set('uv',np.array([0,0,1,0,1,1,0,1],np.float32))
q=B();[q.box(T(x,BD-2,-14),9,8,210) for x in(-220,220)];[q.box(T(0,BD-2,zz),446,8,7) for zz in(-14,189)];q.obj('trim',CHR);q=B();q.box(T(0,BD+30,-20),560,40,330);[q.box(T(s*255,BD-30,-20),60,60,330) for s in(-1,1)];q.obj('head',BLK)
q=B() # bulbs round the glass
for x in np.arange(-206,207,11.2):[q.lathe(T(x,BD-7,zz)@Matrix.Rotation(math.pi/2,4,'X'),[(2.0,0),(2.2,1.),(1.4,2.4),(0,2.8)],10) for zz in(-10,192.5)]
for zz in np.arange(1,188,11.2):[q.lathe(T(x,BD-7,zz)@Matrix.Rotation(math.pi/2,4,'X'),[(2.0,0),(2.2,1.),(1.4,2.4),(0,2.8)],10) for x in(-220,220)]
CH=glow('ch',(1.,.62,.24),12);CH.pass_index=8;q.obj('chase',CH,True)
# ---- behind you, for the chrome to see: slings, flippers, the apron
slab([(-120,-40),(-60,-92),(-104,-120),(-128,-70)],13,(.72,.02,.03),1.);slab([(60,-92),(120,-40),(128,-70),(104,-120)],13,(.02,.16,.62),1.)
for s in(-1,1):q=B();q.box(T(s*34,-138,2)@Matrix.Rotation(s*.45,4,'Z'),62,15,16);q.obj('flip',WHT)
q=B();q.box(T(0,-168,0),420,20,60);q.obj('apron',plastic('ap',(.55,.03,.05),.5))
# ---- your lip and theirs: the playfield's own edge, a cream line and a red one let into the maple
for td,s in((0,1),(FAR,-1)):
    q=B();q.box(T(0,td-s*4.95,-.42),17.4,10.9,.42);q.obj('lip',MAPLE);k=B()
    k.box(T(0,td+s*.36,-.42),17.4,.10,.424);k.obj('cream',coat(flat('crm',(.88,.80,.58),.3)));k=B();k.box(T(0,td+s*.20,-.42),17.4,.13,.424);k.obj('red',coat(flat('rdl',(.62,.012,.025),.3)))
    for x in(-8.2,8.2):
        M=T(x,td-s*.3,0);q=B();q.lathe(M,[(.75,0),(.75,.2),(.4,.35),(.4,2.6),(.8,2.7),(.8,3.0)],20);q.obj('lp',CHR,True);q=B();q.lathe(M@Matrix.Translation((0,0,3.)),[(.75,0),(.9,.5),(.7,1.3),(0,1.7)],20);q.obj('lj',glow('lj%g'%(td+x),(1.,.45,.12),14 if td else 3),True)
hitmat()
M=T(-2.5,.02,0);q=B();q.lathe(M,[(.17,0),(.17,.03),(.12,.05),(.10,.16),(.15,.18),(.15,.21)],32);q.obj('jb',CHR,True);q=B();q.lathe(M@Matrix.Translation((0,0,.21)),[(.135,0),(.15,.05),(.12,.13),(.06,.18),(0,.19)],8);q.obj('jw',plastic('jwl',(.95,.03,.03),2.2,.05));point((-2.5,-.1,.45),(1.,.25,.12),9,.08)
# ---- the big ball: satin steel, scuffed by play
bm=__import__('bmesh').new();__import__('bmesh').ops.create_uvsphere(bm,u_segments=160,v_segments=96,radius=Rb);m=bpy.data.meshes.new('ball');bm.to_mesh(m);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
BN=N('ballm');p=BN.n('TexCoord').outputs['Object'];s1=BN.noise(1,5,BN.scale(p,(.05,1.6,1.6)),.7);s2=BN.noise(1,5,BN.scale(p,(1.7,1.4,.06)),.7);sc_=BN.ramp(BN.math('MAXIMUM',s1,s2),.62,.74);BALL=BN.bsdf(BN.mix(BN.math('MULTIPLY',sc_,.35),(.86,.87,.90),(.52,.53,.56)),BN.math('ADD',.13,BN.math('ADD',BN.math('MULTIPLY',sc_,.16),BN.math('MULTIPLY',BN.noise(.2,5,p),.10))),1.);m.materials.append(BALL);bo=link(bpy.data.objects.new('ball',m));bo.location=(0,MID,-DROP+Rb*.985);bo.rotation_euler=(.5,.3,.8);LAY['ball']=[bo]
# ---- light: soft boxes over the glass, as a table is lit in its room
area((-160,-60,330),(0,150,-10),(.80,.86,1.),9e5,220,60);area((230,240,300),(0,170,-10),(1.,.80,.62),4.5e5,60,260);area((0,470,330),(0,180,0),(.75,.62,1.),5e5,300,60)
area((-3,-9,14),(0,0,0),(1.,.86,.7),420,6,3)
[setattr(o,'visible_glossy',False) for o in bpy.data.objects if o.type=='LIGHT' and o.data.type=='POINT']
if BAKE:bake('pin',0.,56,('light','env'));sys.exit()
go(view,out,W,H,spp,float(next((a[4:] for a in sys.argv if a.startswith('exp=')),0)))
