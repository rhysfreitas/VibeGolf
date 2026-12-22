from bl import *
sc=reset();random.seed(3);R=random.random
P=TEX
n=N('oak');p=n.pos();tc=n.n('NewGeometry');sx=n.n('SeparateXYZ');n.l(p,sx.inputs[0]);at=n.n('Attribute');at.attribute_name='col'
a=n.img(P+'oak_d.jpg',p,(1/2.2,1/2.2,1/2.2));hs=n.n('HueSaturation');hs.inputs['Saturation'].default_value=.95;hs.inputs['Value'].default_value=1.05;n.l(a,hs.inputs['Color']);c=n.mix(1,hs.outputs[0],at.outputs[0],'MULTIPLY');bw=n.n('RGBToBW');n.l(a,bw.inputs[0]);OAK=n.bsdf(c,n.ramp(bw.outputs[0],1.1,-.2),bump=bw.outputs[0],bs=.4,bd=.012)
D=B()
w=.24;x=-10.4
while x<10.4: # planks run downrange, each a board with its own tone and butt joints
    f=-9.0-R()*2
    while f<4.35:
        l=2.6+R()*1.8;e=min(f+l,4.35);k=.72+.5*R();t=R();D.box(T(x+w/2,(f+e)/2,-.06+.003*R()),w-.012,e-f-.008,.06,(k,k*(.94+.06*t),k*(.86+.14*t)))
        f=e
    x+=w
for f in(4.5,):D.box(T(0,f,-.42),21.2,.28,.52,(.62,.52,.42))
D.box(T(0,4.5,.10),21.2,.34,.05,(.9,.8,.66))
for x in np.arange(-10,10.1,2.5):D.box(T(x,-2,-.55),.22,13,.4,(.5,.42,.34))
D.box(T(0,-2.4,-.14),20,13,.06,(.12,.09,.07))
D.obj('deck',OAK)
BR=flat('brass',(.62,.38,.12),.28,1);Rp=N('rope');q=Rp.scale(Rp.pos(),(1,1,1));wv=Rp.n('TexWave',bands_direction='DIAGONAL');wv.inputs['Scale'].default_value=9;Rp.l(q,wv.inputs[0]);ROPE=Rp.bsdf(Rp.mix(wv.outputs[1],(.30,.20,.11),(.72,.58,.38)),.9,bump=wv.outputs[1],bs=.6,bd=.02)
def tube(pts,r,m,res=2):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;s=c.splines.new('NURBS');s.points.add(len(pts)-1);s.use_endpoint_u=True;s.order_u=3;[setattr(s.points[i],'co',(*q,1)) for i,q in enumerate(pts)];c.materials.append(m);return link(bpy.data.objects.new('t',c))
br=B()
for x in(-8.6,-4.7,4.7,8.6):br.box(T(x,4.5,-.44),.5,.33,.62)
br.obj('brass',BR)
# corner and side posts with rope rails, cables up to the balloon's load ring
Po=B();posts=[(s*x,f) for s in(-1,1) for x,f in((4.7,4.4),(8.6,4.4),(8.6,.6),(8.6,-3.2),(8.6,-7))]
for x,f in posts:Po.lathe(T(x,f,-.05),[(.11,0),(.11,.12),(.075,.16),(.07,1.0),(.10,1.06),(.10,1.14),(.05,1.2),(.001,1.24)],16,(.55,.42,.32))
Po.obj('posts',OAK,True)
for s in(-1,1):
    L_=[(s*x,f) for x,f in((4.7,4.4),(8.6,4.4),(8.6,.6),(8.6,-3.2),(8.6,-7))]
    for h,sag in((1.02,.10),(.58,.12)):
        for (a,b),(c_,d) in zip(L_,L_[1:]):tube([(a+(c_-a)*t,b+(d-b)*t,h-sag*4*t*(1-t)) for t in np.linspace(0,1,9)],.026,ROPE)
    for x,f in((4.7,4.4),(8.6,4.4),(8.6,-7)):tube([(s*x,f,1.1),(s*x*.86,f*.9-.2,12),(s*x*.7,f*.7,28)],.035,ROPE)
    # netting
    for (a,b),(c_,d) in zip(L_,L_[1:]):
        ln=math.hypot(c_-a,d-b);m=int(ln/.3)
        for i in range(-3,m+1):
            for dr in(1,-1):
                q=[]
                for t in np.linspace(0,1,6):
                    u=(i*.3+(t if dr>0 else 1-t)*.9)/ln
                    if 0<=u<=1:q.append((a+(c_-a)*u,b+(d-b)*u,.08+.86*t-.09*4*u*(1-u)))
                if len(q)>2:tube(q,.007,ROPE)
    # sandbags over the rail, a coil of rope, a lantern, a burner's gas bottles
    Sb=N('sack');SACK=Sb.bsdf(Sb.mix(Sb.noise(9,4,Sb.pos()),(.52,.36,.20),(.72,.55,.34)),.95,bump=Sb.noise(120,2,Sb.pos()),bs=.4,bd=.01)
    for x in(5.5,6.0,6.5):
        b=B();b.lathe(T(s*x,4.62,.02),[(.01,0),(.13,.02),(.17,.12),(.165,.3),(.12,.42),(.04,.47),(.05,.52),(.001,.53)],18);b.obj('sb',SACK,True);tube([(s*x,4.62,.52),(s*x,4.5,.98)],.012,ROPE)
    th=np.linspace(0,2*math.pi*6,150);tube([(s*5.9+(.42-.012*(t/6.28))*math.cos(t),2.9+(.42-.012*(t/6.28))*math.sin(t),.03+.045*(t/6.28)) for t in th],.026,ROPE)
    # bunting along the front corner
bn=B();cols=[(.85,.10,.06),(.95,.62,.05),(.05,.30,.72),(.92,.90,.84),(.06,.5,.42)]
for s in(-1,1):
    A=Vector((s*4.7,4.4,2.55));C=Vector((s*8.6,-3.2,2.9));k=0
    for t in np.arange(.02,.98,.035):
        q=A.lerp(C,t);q.z-=.5*4*t*(1-t);u=(C-A).normalized()*.14;bn.v+=[tuple(q-u),tuple(q+u),tuple(q+Vector((.05*math.sin(t*40),0,-.36)))];m=len(bn.v);bn.f.append((m-3,m-2,m-1));bn.c.append(cols[k%5]);k+=1
    tube([tuple(A.lerp(C,t)-Vector((0,0,.5*4*t*(1-t)))) for t in np.linspace(0,1,12)],.01,ROPE)
nb=N('cloth');at=nb.n('Attribute');at.attribute_name='col';bn.obj('bunting',nb.bsdf(at.outputs[0],.7))
# the shade of the great balloon's cables and rail falls across the boards
sun=bpy.data.lights.new('sun','SUN');sun.energy=4.6;sun.angle=.009;sun.color=(1,.90,.76);so=link(bpy.data.objects.new('sun',sun));so.rotation_euler=Vector((.78,.06,-.60)).to_track_quat('-Z','Y').to_euler()
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.58,.86,1);w.node_tree.nodes['Background'].inputs[1].default_value=.75
sc.view_settings.look='None';sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
hitmat()
if sys.argv[1] in EYES:platecam(sys.argv[1])
elif sys.argv[1]=='tee':gamecam(1280,720)
else:viewcam((-9,-14,7),(2,20,-4),55)
render(sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),passes='exr' in sys.argv,film=True)
