# Golf Bowling: the toy room, x30 (1 m here = 3.3 cm in the room). blender x right, y downrange (d), z up; ball at 0,0,0; rug top z=0, boards -0.3
# The cause: Saturday morning. A kid has turned the bedroom into a bowling alley with everything in reach.
from paths import HERE,OUT
from sc import *
import sc as _S,json;_m=_S._m
from paths import HERE,OUT
sc=reset();sc.view_settings.look='AgX - Medium High Contrast';sc.cycles.diffuse_bounces=4;sc.cycles.max_bounces=7
from stage import *
X1=66.;D0=-42.;WL=206.;CE=78.;FL=-.3;PH=9.;PS=PH*.8;PR=PH*.159;KX=1.5*PS+PR+1.1;RH=15.;DE=L+3*PS*math.sqrt(3)/2+5
SUN=Vector((-66,18,44)).normalized();WINL=((44,82),(104,142));WY=(26,62);FW=(-18,18,26,64)
RZ=lambda a:Matrix.Rotation(math.radians(a),4,'Z');RX=lambda a:Matrix.Rotation(math.radians(a),4,'X');RY=lambda a:Matrix.Rotation(math.radians(a),4,'Y');TR=lambda x,d,z:Matrix.Translation((x,d,z))
def bsd(m):return [q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'][0]
def wood(name,col,var=.25,rough=.45,coat=.15,k=1.): # painted or plain toy wood, grain along local y
    n=N(name);c=n.n('TexCoord').outputs['Object'];g=n.noise(1.2*k,6,n.scale(c,(7,.6,7)));h=n.mix(n.ramp(g,.3,.72),tuple(x*(1-var) for x in col),tuple(min(1,x*(1+var*.45)) for x in col));m=n.bsdf(h,rough,bump=g,bs=.12,bd=.03);b=bsd(m);b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.2;return m
def cloth(name,tex,k,tint,rough=.9,bump=.5,bd=.05,uv=False,sheen=.3):
    n=N(name)
    if uv:t=n.n('TexImage');t.image=bpy.data.images.load(TX(tex),check_existing=True);u=n.n('UVMap');n.l(n.scale(u.outputs[0],k),t.inputs[0]);i=t.outputs[0]
    else:i=n.img(TX(tex),n.pos(),k)
    m=n.bsdf(n.mix(1,i,tint,'MULTIPLY'),rough,bump=i,bs=bump,bd=bd);bsd(m).inputs['Sheen Weight'].default_value=sheen;return m
WC=dict(red=(.56,.045,.025),blue=(.03,.14,.44),yel=(.78,.42,.03),grn=(.05,.26,.075),pur=(.22,.07,.36),org=(.74,.20,.025),teal=(.03,.27,.29));WM={k:wood('w'+k,v,.18,.38,.35) for k,v in WC.items()}
beech=wood('beech',(.62,.40,.205),.3,.5,.1);pine=wood('pine',(.68,.47,.26),.3,.55,.05);white=pm('whitep',(.74,.71,.65),.38,var=.07,coat=.15)
# ---------- the shell: boards, beadboard, paper, skirting
fb=N('boards');c=fb.pos();i=fb.img(TX('wood_floor'),c,1/46.);col=fb.mix(1,i,(1.30,1.12,.92),'MULTIPLY');fm=fb.bsdf(fb.mix(.35,col,fb.mix(fb.ramp(fb.noise(.05,5,c),.3,.7),(.65,.6,.55),(1.25,1.2,1.15)),'MULTIPLY'),fb.math('ADD',fb.math('MULTIPLY',bw(fb,i),.35),.22),bump=i,bs=.25,bd=.12);bsd(fm).inputs['Coat Weight'].default_value=.12
mesh('floor',[(-X1,D0,FL),(X1,D0,FL),(X1,WL,FL),(-X1,WL,FL)],[(0,1,2,3)],fm)
def paperart(c,w,h):
    c.set_source_rgb(.80,.845,.80);c.paint();r=random.Random(3);s=w/8
    def plane(x,y,a,col):
        c.save();c.translate(x,y);c.rotate(a);c.set_source_rgb(*col);c.move_to(s*.42,0);c.line_to(-s*.3,-s*.24);c.line_to(-s*.16,0);c.line_to(-s*.3,s*.24);c.close_path();c.fill();c.set_source_rgba(.3,.4,.4,.35);c.move_to(s*.42,0);c.line_to(-s*.16,0);c.line_to(-s*.3,s*.07);c.close_path();c.fill();c.restore()
        c.set_source_rgba(.42,.52,.50,.8);c.set_line_width(s*.03);c.set_dash([s*.09,s*.09]);c.arc(x-math.cos(a)*s*.75,y-math.sin(a)*s*.75-s*.35,s*.5,a+.6,a+1.9);c.stroke();c.set_dash([])
    def cloud(x,y,k):
        c.set_source_rgb(.90,.92,.885);[c.arc(x+a*k*s,y+b*k*s,q*k*s,0,7) or c.fill() for a,b,q in((-.4,0,.26),(0,-.12,.36),(.4,.02,.27),(.15,.08,.26),(-.15,.08,.26))]
    for j in range(8):
        for i in range(8):
            x,y=(i+.5+.5*(j%2))*s%w,(j+.5)*s;k=(i*3+j*5)%4
            for ox in(-w,0,w):
                if k==0:plane(x+ox,y,-.35,(.93,.90,.80))
                elif k==2:cloud(x+ox,y,.8)
                elif k==1:c.set_source_rgb(.86,.68,.36);c.arc(x+ox,y,s*.05,0,7);c.fill()
paperi=paint(1024,1024,paperart);cv2.imwrite(OUT+'paper.png',paperi[:,:,::-1])
def wallmat(ax):
    n=N('paper'+ax);p=n.n('SeparateXYZ');n.l(n.pos(),p.inputs[0]);q=n.n('CombineXYZ');n.l(p.outputs['X' if ax=='x' else 'Y'],q.inputs[0]);n.l(p.outputs['Z'],q.inputs[1]);t=n.n('TexImage');t.image=bpy.data.images.load(OUT+'paper.png');n.l(n.scale(q.outputs[0],1/46.),t.inputs[0]);return n.bsdf(n.mix(.3,t.outputs[0],n.mix(n.ramp(n.noise(.03,4,n.pos()),.3,.7),(.82,.8,.76),(1.1,1.1,1.1)),'MULTIPLY'),.85,bump=n.noise(2,3,n.pos()),bs=.08,bd=.05)
wx,wd=wallmat('x'),wallmat('y');q=W(wx);w2=W(wd)
fx0,fx1,fy0,fy1=FW
q.box((-X1+fx0)/2-1,WL+1,FL,fx0+X1+2,2,CE);q.box((X1+fx1)/2+1,WL+1,FL,X1-fx1+2,2,CE);q.box(0,WL+1,FL,fx1-fx0,2,fy0-FL);q.box(0,WL+1,fy1,fx1-fx0,2,CE-fy1);q.box(0,D0-1,FL,2*X1,2,CE)
e=[D0]+[v for w in WINL for v in w]+[WL]
for a,b in zip(e[::2],e[1::2]):w2.box(-X1-1,(a+b)/2,FL,2,b-a,CE)
for a,b in WINL:w2.box(-X1-1,(a+b)/2,FL,2,b-a,WY[0]-FL);w2.box(-X1-1,(a+b)/2,WY[1],2,b-a,CE-WY[1])
w2.box(X1+1,(D0+WL)/2,FL,2,WL-D0+4,CE);q.done(0);w2.done(0)
mesh('ceil',[(-X1,D0,CE),(X1,D0,CE),(X1,WL,CE),(-X1,WL,CE)],[(0,1,2,3)],pm('plaster',(.72,.69,.62),.9))
q=W(white);BH=24.5 # beadboard with its cap and skirting
q.box(0,WL-.25,FL,2*X1,.5,BH);[q.box(s*(X1-.25),(D0+WL)/2,FL,.5,WL-D0,BH) for s in(-1,1)]
[q.box(-X1+1.5+k*3,WL-.62,FL+3,2.75,.3,BH-3.4) for k in range(44)];[q.box(s*(X1-.62),D0+1.5+k*3,FL+3,.3,2.75,BH-3.4) for s in(-1,1) for k in range(82)]
for y,h,t in((0,4.2,1.1),(BH,1.0,1.5),(BH-1,.7,1.0)):q.box(0,WL-t/2,FL+y,2*X1,t,h);[q.box(s*(X1-t/2),(D0+WL)/2,FL+y,t,WL-D0,h) for s in(-1,1)]
q.done(.12)
# ---------- windows: sashes, a garden gone soft beyond, gingham curtains
def garden(c,w,h):
    import cairocffi as C
    g=C.LinearGradient(0,0,0,h);[g.add_color_stop_rgb(*s) for s in((0,.62,.80,.95),(.35,.86,.93,.96),(.5,.70,.84,.60),(1,.35,.55,.22))];c.set_source(g);c.paint();r=random.Random(9)
    for a,col,n_ in((.50,(.55,.72,.50),16),(.62,(.36,.58,.28),13),(.8,(.24,.44,.16),9)):
        for k in range(n_):
            x=r.uniform(-.05,1.05)*w;s=r.uniform(.05,.12)*w
            for _ in range(12):f=r.uniform(.8,1.35);c.set_source_rgb(*[min(1,q*f) for q in col]);c.arc(x+r.gauss(0,s*.7),a*h-s*r.uniform(-.2,1.6),s*r.uniform(.2,.5),0,7);c.fill()
    for k in range(12):c.set_source_rgb(.93,.92,.88);c.rectangle(k*w/12+4,h*.76,w/12-9,h*.3);c.fill()
gi=cv2.GaussianBlur(paint(900,900,garden),(0,0),9);cv2.imwrite(OUT+'gard.png',gi[:,:,::-1])
n=N('gard');t=n.n('TexImage');t.image=bpy.data.images.load(OUT+'gard.png');u=n.n('UVMap');n.l(u.outputs[0],t.inputs[0]);x_=n.n('Emission');n.l(t.outputs[0],x_.inputs[0]);x_.inputs[1].default_value=5.;n.l(x_.outputs[0],n.out.inputs[0]);gm=n.m;gm.cycles.emission_sampling='NONE'
gq=quad(TR(0,WL+24,46)@RX(90),110,90,gm);gq.visible_shadow=False
def sash(M,w,h): # local x along the wall, z up, y toward the room negative
    q=W(white);t=1.5
    for s in(-1,1):q.mbox(M@TR(s*(w/2+t/2),.2,-t),t,2.6,h+2*t);q.mbox(M@TR(s*(w/2+t*1.6),-.9,-t-1),3.2,.7,h+2*t+4)
    q.mbox(M@TR(0,.2,h),w,2.6,t);q.mbox(M@TR(0,-.9,h+t),w+8,.9,3.4);q.mbox(M@TR(0,.2,-t),w,2.6,t);q.mbox(M@TR(0,-1.6,-t-1),w+9,5,1.1)
    for k,(z,y) in enumerate(((0,.9),(h/2,.2))):
        hh=h/2+.4
        for s in(-1,1):q.mbox(M@TR(s*(w/2-.6),y,z),1.2,.8,hh)
        q.mbox(M@TR(0,y,z),w,.8,1.3);q.mbox(M@TR(0,y,z+hh-1),w,.8,1.0);q.mbox(M@TR(0,y,z),.5,.6,hh);q.mbox(M@TR(0,y,z+hh/2),w,.6,.5)
    q.done(.12)
MF=TR(0,WL,FW[2]);sash(MF,36,38);ML=[TR(-X1,(a+b)/2,WY[0])@RZ(90) for a,b in WINL];[sash(M,b-a,36) for M,(a,b) in zip(ML,WINL)]
ging=cloth('ging','gingham_check',.05,(1.6,1.0,.18),.9,.2,uv=True);n_=ging.node_tree # sunlit cloth glows a little
def curtain(M,x0,x1,z0,z1,nf,amp,seed=0):
    r=random.Random(seed);nx,nz=nf*14,40;U,V=np.meshgrid(np.linspace(0,1,nx),np.linspace(0,1,nz));k=.55+.45*(1-V);D=-3.-amp*k*np.sin(U*nf*6.283+.6*np.sin(V*3+seed))-amp*.4*np.sin(U*nf*2.3*6.283+seed);X=x0+U*(x1-x0)+(1-V)*.8*np.sin(U*9);Z=z0+V*(z1-z0);v=np.stack([X,D,Z],-1).reshape(-1,3);A=np.array(M);v=v@A[:3,:3].T+A[:3,3];i=np.arange(nx*nz).reshape(nz,nx);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);o=mesh('cur',v,f,ging,True);uv=o.data.uv_layers.new(name='UVMap');uv.data.foreach_set('uv',np.stack([U*(x1-x0)*1.6,V*(z1-z0)],-1).reshape(-1,2)[f.ravel()].ravel().astype(np.float32))
rod=pm('rodm',(.60,.36,.12),.3,.7)
for k,(M,w,h) in enumerate(((MF,36,38),(ML[0],38,36),(ML[1],38,36))):
    [curtain(M,*(sorted((s*(w/2-3),s*(w/2+11)))),-9,h+6,5,1.0,k*2+s) for s in(-1,1)];p=[M@Vector((s*(w/2+14),-3,h+6.6)) for s in(-1,1)];tubeo([tuple(q_) for q_ in p],.45,rod);[lathe(tuple(q_),[(0,-1.2),(.9,-.8),(1.2,0),(.9,.8),(0,1.2)],rod,16) for q_ in p]
for f_ in('lane.py','toys.py','furn.py'):exec(open(HERE+f_).read())
# ---------- light
su=sun(math.degrees(math.atan2(SUN.x,-SUN.y)),math.degrees(math.asin(SUN.z)),(1,.80,.56),26.,.9)
w_=bpy.data.worlds.new('w');sc.world=w_;w_.use_nodes=True;w_.node_tree.nodes['Background'].inputs[0].default_value=(.62,.78,1,1);w_.node_tree.nodes['Background'].inputs[1].default_value=.35
for (a,b) in WINL:l=area((-X1+4.5,(a+b)/2,44),(0,(a+b)/2-6,0),(.80,.90,1),30000,34,b-a);l.visible_camera=False;l.visible_glossy=False
l=area((0,WL-6,46),(0,90,0),(.82,.91,1),30000,34,36);l.visible_camera=False;l.visible_glossy=False
l=area((0,-34,56),(0,60,0),(1,.90,.78),20000,100,40);l.visible_camera=False;l.visible_glossy=False # the room behind you gives light back
BALL.hide_render=True;gw.pass_index=9
if sys.argv[1]=='live':exec(open(HERE+'export.py').read())
else:go('room')
