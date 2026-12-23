# Clown Splash: a travelling showman's hand-carved water-gun booth at dusk, lit by its own bulbs. Built with the mouths' plane
# at d = 0, booth scale, then moved out to 130 yd. Your clown is a picture of its own at each level's mouth size; so are the balloons.
from pf import *
random.seed(6);R=np.random.default_rng(6);sc=reset();t0=time.time();LO='lo' in sys.argv;K=1.3;DY=14-K*16.8;FM=Matrix.Translation((0,0,DY))@Matrix.Scale(K,4)
ZP=91.44;GY=-6;X0,X1=-66,110;CX=22
def far(o):o.data.transform(FM);return o
F=lambda x,d,y:(x*K,d*K,y*K+DY)
world(TEX+'belfast_sunset_puresky.exr',200,(.34,.34,.95),.16)
RED=enamel('red',(.40,.020,.014),.30,.8,(.30,.17,.09),.35,coat=.3);DRED=enamel('dred',(.12,.008,.012),.35,.6,(.24,.13,.07),.35);CREAM=enamel('cream',(.74,.62,.40),.35,.9,(.30,.18,.10),.35);GOLD=enamel('gold',(.85,.50,.10),.25,.4,(.30,.10,.03),.5,metal=.30,coat=.8);BR=brass()
# ---- the heads: carved, gessoed and painted. local axes: x, d (toward you is -), z up; the mouth's plane at d=0
MZ=16.8;CZ=21.0
def head(X,Y,Z,Wm=7.5,Hm=5.0):
    f=ell(X,Y,Z,(0,9,CZ),(17,10.5,19));f=smin(f,ell(X,Y,Z,(0,8,29),(12.2,9.5,12.6)),5)
    A=np.abs(X)
    f=smin(f,ell(A,Y,Z,(9.6,2.6,19.4),(6.6,5.4,5.6)),2.6)          # cheeks
    f=smin(f,ell(X,Y,Z,(0,3.6,8.2),(8.4,5.6,4.6)),3.0)            # chin
    f=smin(f,ell(A,Y,Z,(5.6,1.4,35.6),(4.6,2.4,1.9)),1.8)          # brows
    f=np.maximum(f,-smin(ell(A,Y,Z,(5.6,-1.6,31.6),(4.1,3.6,4.6)),ell(A,Y,Z,(5.6,-2.2,31.6),(3,3,3)),.5)) # sockets
    q=np.sqrt((X/(Wm+1.35))**2+((Z-MZ)/(Hm+1.35))**2);rr=(q-1)*min(Wm,Hm)*1.15;lip=np.sqrt(rr**2+(Y+.35+.030*X**2*0)**2)-1.55
    f=smin(f,lip,1.3)
    f=smin(f,ell(A,Y,Z,(Wm+3.7,.9,MZ+Hm*.76),(1.6,1.8,2.2)),1.2)          # the smile's corners
    f=np.maximum(f,-ell(X,Y,Z,(0,3.0,MZ),(Wm-.02,13,Hm-.02)))
    f=f+.10*np.sin(X*.9+2*np.sin(Z*.5))*np.sin(Z*.8+Y*.3)
    return f
VC='w'
def headcol(tint,Wm=7.5,Hm=5.0):
    def fn(X,Y,Z):
        A=np.abs(X);n=len(X);c=np.tile(np.array([.80,.72,.60]),(n,1)).astype(np.float32)
        def lay(m,col):c[:]=c*(1-m[:,None])+np.array(col)*m[:,None]
        s=lambda e,w=.35:np.clip(.5-e/w,0,1)
        lay(s(np.hypot((A-10.2)/4.7,(Z-20.2)/4.5)-1,.9)*.85,(.72,.16,.12))                      # rouge
        dm=np.abs(A-5.6)/3.9+np.abs(Z-31.8)/(9.2)-1;lay(s(dm,.10),tint);lay(s(np.abs(dm)-.035,.05),(.05,.03,.03)) # the diamonds
        q=np.hypot(X/(Wm+5.2),(Z-MZ)/(Hm+3.9))-1;sm=np.hypot((A-Wm-2)/4.2,(Z-MZ-Hm*.76-(A-Wm-2)*.35)/3.2)-1;m_=np.maximum(s(q,.06),s(sm,.12));lay(m_,(.80,.72,.60)) ;ed=np.minimum(np.abs(q),9);
        q2=np.hypot(X/(Wm+3.7),(Z-MZ)/(Hm+2.7))-1;sm2=np.hypot((A-Wm-3.1)/3.4,(Z-MZ-Hm*.82-(A-Wm-3.1)*.5)/2.0)-1;lay(np.maximum(s(q2,.05),s(sm2,.12)),(.52,.018,.014))
        lay(s(np.hypot(X/(Wm+.45),(Z-MZ)/(Hm+.45))-1,.05)*(Y>-.6),(.20,.010,.012))
        b=np.abs(Z-38.6+(A-5.6)**2*.13)-.75;lay(s(b,.3)*(np.abs(A-5.6)<4.0),(.04,.02,.02))
        for a,z in((2.2,24.6),(-0,0)):pass
        return c
    return fn
n=N('greasepaint');at=n.n('Attribute');at.attribute_name='w';p=n.n('TexCoord').outputs['Object'];v=n.n('TexVoronoi',feature='DISTANCE_TO_EDGE');v.inputs['Scale'].default_value=1.15;wv=n.n('VectorMath',operation='ADD');n.l(p,wv.inputs[0]);nn=n.n('TexNoise');nn.inputs['Scale'].default_value=.6;n.l(p,nn.inputs[0]);n.l(nn.outputs[1],wv.inputs[1]);n.l(wv.outputs[0],v.inputs['Vector'])
cr=n.math('MULTIPLY',n.math('SUBTRACT',1,n.ramp(v.outputs[0],.0,.035)),n.ramp(n.noise(.10,4,p),.46,.62));nb=n.noise(.45,10,p,.70);ch=n.ramp(nb,.655,.67);g=n.ramp(n.noise(.12,6,p),.35,.8);c=n.mix(n.math('MULTIPLY',g,.35),at.outputs[0],n.mix(1,at.outputs[0],(.62,.45,.28),'MULTIPLY'));c=n.mix(n.math('MULTIPLY',cr,.55),c,(.10,.05,.03));c=n.mix(ch,c,(.36,.22,.12))
HM=n.bsdf(c,n.math('ADD',.24,n.math('MULTIPLY',g,.2)),bump=n.math('ADD',cr,ch),bs=-.35,bd=.06);HM.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value=.45
TINT=[(.05,.16,.46),(.48,.03,.02),(.03,.25,.10),(.28,.08,.42)]
res=.40 if LO else .24;WH=flat('white',(.82,.78,.68),.12);THR=flat('throat',(.035,.006,.008),.8);TNG=enamel('tongue',(.62,.16,.15),.25,.3,(.3,.1,.08),.4)
wool={}
def woolm(i):
    n=N(f'wool{i}');at=n.n('Attribute');at.attribute_name='col';oc=COL[i];c=n.mix(1,at.outputs[0],tuple(q*.95+.01 for q in oc),'MULTIPLY');m=n.bsdf(c,.95,bump=n.noise(5,3,n.pos()),bs=.7,bd=.06);b=m.node_tree.nodes['Principled BSDF'];b.inputs['Sheen Weight'].default_value=.6;b.inputs['Sheen Tint'].default_value=(*[min(1,q*1.6+.1) for q in oc],1);return m
def curls(C,n,seed,rr=(1.0,1.7)): # tight woollen ringlets: C centres [(x,d,z,r)]
    rg=np.random.default_rng(seed);b=B();w=np.array([q[3]**2 for q in C]);w=w/w.sum()
    for k,m in enumerate(rg.multinomial(n,w)):
        cx,cd,cz,r=C[k]
        for _ in range(m):
            u=rg.standard_normal(3);u/=np.linalg.norm(u)
            if u[1]>.35:u[1]*=-1
            p=Vector((cx+u[0]*r,cd+u[1]*r*.8,cz+u[2]*r));z=Vector(u+rg.standard_normal(3)*.5).normalized();x=z.orthogonal().normalized();y=z.cross(x);R0=rg.uniform(*rr);tn=rg.uniform(1.8,2.6);sh=.70+.42*max(0,u[2])+rg.uniform(-.10,.12);P=[]
            for t in np.linspace(0,1,int(tn*9)):a=t*tn*6.283;q=R0*(1-.72*t);P.append(p+(x*math.cos(a)+y*math.sin(a))*q+z*(t*1.5*R0))
            path(b,P,R0*.30,(sh,sh,sh),5)
    return b
def balloon(i,x,p):
    r=2.3+p*.36;by=CZ+33;n=N(f'bal{i}');m=n.bsdf(tuple(q*1.0 for q in COL[i]),.10);b=n.t.nodes['Principled BSDF'];b.inputs['Transmission Weight'].default_value=.35;b.inputs['Coat Weight'].default_value=1;b.inputs['Subsurface Weight'].default_value=.2
    b=B();b.lathe(T(x,9,by),[(.7,-.2),(.45,.5)]+[(r*math.sin(a)*(1-.12*max(0,math.cos(a+0))),.6+r*1.12*(1-math.cos(a))) for a in np.linspace(.18,math.pi-.001,26)],40);far(smooth(b.obj('bal',m),80))
def clown(i,x,Wm,Hm):
    o=sdfmesh(lambda X,Y,Z:head(X,Y,Z,Wm,Hm),(-24,-4,-1),(24,21,43),res,HM,headcol(TINT[i],Wm,Hm),'head');o.data.transform(Matrix.Translation((x,0,0)));far(o)
    b=B();sph(b,(x,-3.0,max(25.6,MZ+Hm+3.2)),3.15,(1,1,1),40,24);far(smooth(b.obj('nose',enamel(f'nose',(.62,.012,.012),.10,.15,coat=1)),80))
    e=B();q=B();g_=B()
    for s in(-1,1):
        ex=x+s*5.6;sph(e,(ex,2.0,31.4),(3.3,3.0,3.9),(1,1,1),36,22);sph(q,(ex+s*-.5,-.45,30.9),(1.75,.75,2.0),(1,1,1),30,16);sph(g_,(ex-.9,-1.15,32.0),(.50,.25,.55),(1,1,1),14,8)
    far(smooth(e.obj('eye',WH),80));far(smooth(q.obj('pupil',flat('pupil',(.012,.010,.012),.06)),80));far(smooth(g_.obj('glint',flat('gl_',(.9,.9,.85),.2,emit=(1,.95,.85),es=1.2)),80))
    l=B() # lids and lashes
    for s in(-1,1):
        ex=x+s*5.6
        for k in range(5):a=math.radians(50+k*20);rod(l,(ex+3.4*math.cos(a),-.7,31.6+4.1*math.sin(a)),(ex+5.6*math.cos(a),-1.9,31.6+6.2*math.sin(a)),.20,n=6,r1=.03)
    far(l.obj('lash',flat('lash',(.015,.012,.012),.5)))
    b=B();k=len(b.v);th=B() # the throat behind the mouth, teeth, tongue
    b.lathe(Matrix.Translation((x,0,MZ))@Matrix.Rotation(-math.pi/2,4,'X')@Matrix.Diagonal((1,Hm/Wm,1,1)),[(Wm+.6,1.2),(Wm+.9,6),(Wm*.8,14),(.01,15)],48);far(b.obj('thr',THR))
    tk=Wm/7.5
    for k in range(7):u=(k-3)*1.72*tk;zt=MZ+Hm*math.sqrt(max(0,1-(u/(Wm+.3))**2));o=B();o.box(T(x+u,1.9,zt-1.75*tk),1.62*tk,1.0,2.4*tk+.3);far(bevel(o.obj('tooth',WH),.35*tk,3))
    b=B();sph(b,(x,4.2,MZ-Hm*.78),(5.2*tk,5.2,2.3*tk),(1,1,1),36,20);far(smooth(b.obj('tng',TNG),80))
    C=[(x+s*a,8.5+dd,z,r) for s in(-1,1) for a,z,r,dd in((16.2,33.5,4.6,0),(19.6,28.2,4.8,.5),(21.0,22.2,4.6,1),(20.0,16.4,4.2,1.5),(17.6,11.6,3.5,2),(13.6,37.2,3.7,.5),(9.6,40.0,2.7,-1.5))];far(curls(C,(500 if LO else 1500),i).obj('hair',woolm(i)))
    # hat: felt cone, a little crushed, with a pleated band and pompoms
    b=B();nn=48;k0=len(b.v)
    for j in range(17):
        t=j/16;r=9.6*(1-t)**.95+.35
        for a_ in range(nn):a=a_*2*math.pi/nn;b.v.append((x+r*math.cos(a)*(1+.03*math.sin(3*a+j*.5))+1.4*t*t*(1 if i%2 else -1),9+r*math.sin(a)*.9,36.6+t*17.0+.25*math.sin(a*2+t*6)))
    for j in range(16):
        for a_ in range(nn):b.f.append((j*nn+a_,j*nn+(a_+1)%nn,(j+1)*nn+(a_+1)%nn,(j+1)*nn+a_));b.c.append((1,1,1))
    n=N(f'felt{i}');fm=n.bsdf(n.mix(n.ramp(n.noise(.25,6,n.pos()),.3,.7),tuple(q*.7 for q in COL[i]),COL[i]),.95,bump=n.noise(4,4,n.pos()),bs=.5,bd=.05);n.t.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.15;far(smooth(b.obj('hat',fm),80))
    CW=bpy.data.materials.get('woolw') or None
    if CW is None:n=N('woolw');at=n.n('Attribute');at.attribute_name='col';CW=n.bsdf(n.mix(1,at.outputs[0],(.80,.72,.58),'MULTIPLY'),.95,bump=n.noise(6,3,n.pos()),bs=.6,bd=.05)
    far(curls([(x-.2+(k-.6)*.8,9-8.6*(1-(k*4.0+4)/17)-.5,41.0+k*4.1,.85) for k in range(3)]+[(x+(1.5 if i%2 else -1.5),9,53.4,1.5)],200,50+i,(.35,.6)).obj('pom',CW))
    b=B();nn=240
    for r0,z0,amp in((8.6,36.9,.75),(10.6,37.6,.95)):
        k=len(b.v)
        for a_ in range(nn):a=a_*2*math.pi/nn;w=math.sin(a*26);b.v+=[(x+r0*math.cos(a),9+r0*math.sin(a)*.9,z0-.7+.15*w),(x+(r0+1.7)*math.cos(a+.02*w),9+(r0+1.7)*math.sin(a+.02*w)*.9,z0+amp*w)]
        for a_ in range(nn):j=(a_+1)%nn;b.f.append((k+2*a_,k+2*j,k+2*j+1,k+2*a_+1));b.c.append((.80,.72,.56))
    far(smooth(b.obj('band',vcmat('cloth',.9,0,.4)),80))
    b=B();nn=420 # the ruff: three deep pleated layers
    for L,(ri,ro,z0,amp) in enumerate(((9.5,18.8,3.6,1.7),(9.0,16.6,5.4,1.5),(8.5,14.0,7.0,1.3))):
        k=len(b.v);cc=COL[i] if L==1 else (.80,.73,.60)
        for a_ in range(nn):
            a=a_*2*math.pi/nn;w=math.sin(a*30+L)
            for t in(0,.5,1):r=ri+(ro-ri)*t;b.v.append((x+r*math.cos(a+.03*w*t),9+r*math.sin(a+.03*w*t)*.62,z0+1.7-1.9*t*t+amp*w*(.25+.75*t)))
        for a_ in range(nn):
            j=(a_+1)%nn
            for t in(0,1):b.f.append((k+3*a_+t,k+3*j+t,k+3*j+t+1,k+3*a_+t+1));b.c.append(tuple(q*(1 if t else .75) for q in cc))
    far(smooth(b.obj('ruff',bpy.data.materials['cloth']),80))
for i,x in enumerate(LX): # derby-logic.js DIFFICULTIES: yours at each level, the rest at the Amateur's
    if i==1:
        for t,k in(('b',22/16),('a',1),('p',11/16),('t',7.5/16)):
            with layer(f'c_{t}'):clown(i,x,7.5*k,5.0*k)
    else:
        q=set(bpy.data.objects);clown(i,x,7.5,5.0)
        for o in set(bpy.data.objects)-q:o['beside']=1
    with layer(f'b{i}_a'):balloon(i,x,12)
    b=B();b.lathe(T(x,9,CZ+31.4),[(1.0,0),(1.0,.5),(.6,.8),(.6,1.5),(.9,1.7),(.9,2.1)],20);[b.lathe(T(x,9,CZ+33)@Matrix.Translation((0,0,6.4*1.1))@Matrix.Rotation(math.pi/2,4,'X'),[(6.55,-.22),(6.75,0),(6.55,.22),(6.35,0),(6.55,-.22)],64)];far(smooth(b.obj('hoop',BR)))
BU=Bulbs();fb=lambda x,d,y,r:BU.add(*F(x,d,y),r*K)
OFF=Bulbs()
q_=set(bpy.data.objects)
# ---- the gauges between the heads: a barber's pole with a bulb a puff
for i,x in enumerate(LX):
    gx=x+22;b=B();k=len(b.v);nn=24;m=90
    for j in range(m+1):
        for a_ in range(nn):a=a_*2*math.pi/nn;b.v.append((gx+1.55*math.cos(a),3+1.55*math.sin(a),GY+8+j*43/m))
    for j in range(m):
        for a_ in range(nn):b.f.append((k+j*nn+a_,k+j*nn+(a_+1)%nn,k+(j+1)*nn+(a_+1)%nn,k+(j+1)*nn+a_));b.c.append((.42,.02,.016) if ((a_+j*1.0)%nn)<nn/2 else (.78,.68,.48))
    far(smooth(b.obj('pole',vcmat('pole',.25,0,.45))));b=B();b.lathe(T(gx,3,GY+8),[(2.6,0),(2.6,1),(1.8,2)],24);b.lathe(T(gx,3,GY+50.6),[(1.8,-.5),(2.4,0),(2.4,.8),(1.4,1.4),(2.3,2.6),(2.6,3.9),(2.0,5.2),(.01,5.9)],28);far(smooth(b.obj('pcap',GOLD)))
    for k in range(12):OFF.add(*F(gx,1.0,GY+11.5+k*3.3),.82*K)
for o in set(bpy.data.objects)-q_:o['beside']=1
# ---- the show front behind them
WD=ZP+22-91.44;WX0,WX1=X0-30,X1+30;WT=84
def wall(c,w,h):
    s=w/(WX1-WX0);px=lambda x:(x-WX0)*s;py=lambda y:(WT-y)*s;rr=random.Random(2)
    for i in range(44):rgb(c,0xefe2c2 if i%2 else 0xb23025);c.rectangle(i*w/44,0,w/44+1,h);c.fill()
    for i,x in enumerate(LX):
        cx,cy,r=px(x),py(26),25*s
        for k in range(32):rgb(c,(0xf6e7bf,(0xe89a7e,0x8fb6da,0xf3cf6a,0x93c79c)[i])[k%2]);c.move_to(cx,cy);c.arc(cx,cy,r,k*math.pi/16,(k+1)*math.pi/16);c.close_path();c.fill()
        for rr_,wd,col in((25,1.5,0x6d120d),(25,1.0,0xe2a63a),(23.6,.25,0x6d120d)):rgb(c,col);c.set_line_width(wd*s);c.arc(cx,cy,rr_*s,0,7);c.stroke()
wp=paint('cwall',2360,int(2360*(WT-GY)/(WX1-WX0)),wall);dW=22
o=quad('wall',[F(WX0,dW,GY),F(WX1,dW,GY),F(WX1,dW,WT),F(WX0,dW,WT)],None,);n=N('canvas');u=n.n('UVMap').outputs[0];im=n.n('TexImage');im.image=bpy.data.images.load(wp);n.l(u,im.inputs[0]);p=n.pos();ln=n.img(TEX+'rough_linen_d.jpg',p,.12);g=n.ramp(n.noise(.03,6,p),.3,.75);c=n.mix(n.math('MULTIPLY',g,.5),im.outputs[0],n.mix(1,im.outputs[0],(.52,.38,.26),'MULTIPLY'));c=n.mix(.5,c,n.mix(1,c,n.mix(1,ln,(1.5,1.5,1.5),'MULTIPLY'),'MULTIPLY'));fold=n.noise(1,4,n.scale(p,(.10,.1,.012)));o.data.materials.clear();o.data.materials.append(n.bsdf(c,.9,bump=n.math('ADD',fold,n.math('MULTIPLY',bw(n,ln),.08)),bs=.9,bd=2.2))
for i,x in enumerate(LX):
    for k in range(44):a=k*2*math.pi/44;fb(x+26.6*math.cos(a),dW-1,26+26.6*math.sin(a),.58)
# the marquee: a carved board, scrolls at its ends, its name in gold
b=B();b.box(T(CX,dW-2,63),WX1-WX0-4,3.2,19.5);far(bevel(b.obj('mq',RED),.8,3));b=B();[b.box(T(CX,dW-3.6,z),WX1-WX0-2,2.2,1.6) for z in(62.2,81.4)];far(bevel(b.obj('mqt',GOLD),.45,3))
o=text('CLOWN SPLASH',F(CX,dW-4.8,72.3),14,GOLD,'sancreek',1.1,bev=.28,w=122*K)
for s in(-1,1):
    b=B() # a scroll and a star
    P=[(CX+s*(70+r*math.cos(a)*s*s),dW-4.6,72.3+r*math.sin(a)) for a,r in((t*4.6*math.pi,.8+6.6*(1-t)) for t in np.linspace(0,1,70))];path(b,P,.85,n=10);far(smooth(b.obj('scr',GOLD)))
    v=[(CX+s*82,dW-6.4,72.3)];[v.append((CX+s*82+(5.6 if k%2==0 else 2.5)*math.sin(k*math.pi/5),dW-4,72.3+(5.6 if k%2==0 else 2.5)*math.cos(k*math.pi/5))) for k in range(10)];far(mesh('star',v,[(0,1+(k+1)%10,1+k) for k in range(10)],GOLD))
for x in np.arange(WX0+4,WX1-3,3.9):fb(x,dW-5.0,82.2,.62);fb(x,dW-5.0,63.0,.62)
# ---- the shelf they sit on
def dia(c,w,h):
    rgb(c,0x9f2018);c.paint();n=34
    for i in range(n):
        x=(i+.5)*w/n;rgb(c,(0xf3dfae,0xe8a92f,0x3a78b8,0xf3dfae,0x3f9a58,0xe8a92f)[i%6]);c.move_to(x,h*.12);c.line_to(x+w/n*.42,h/2);c.line_to(x,h*.88);c.line_to(x-w/n*.42,h/2);c.close_path();c.fill();rgb(c,0x6d120d);c.arc(x,h/2,h*.09,0,7);c.fill()
SW0,SW1=CX-110,CX+110;b=B();b.box(T(CX,14,GY-1),SW1-SW0,32,8.6);far(bevel(b.obj('shelf',RED),.3,2));o=quad('dia',[F(SW0,-2.15,GY+.4),F(SW1,-2.15,GY+.4),F(SW1,-2.15,GY+6.6),F(SW0,-2.15,GY+6.6)],picmat('dia',paint('dia',3400,110,dia),.4,wear=.5,under=(.3,.18,.1),scale=.25))
b=B();b.box(T(CX,-2.2,GY+7.0),SW1-SW0+1,1.6,1.1);b.box(T(CX,-2.2,GY-.8),SW1-SW0+1,1.6,1.1);far(bevel(b.obj('st',GOLD),.35,3))
for x in np.arange(SW0+2,SW1,3.4):fb(x,-3.2,GY+7.7,.55)
b=B() # a swagged fringe under it
for i in range(44):
    xa=SW0+i*(SW1-SW0)/44;w_=(SW1-SW0)/44;k=len(b.v)
    for j in range(13):t=j/12;b.v+=[(xa+t*w_,-1.9,GY-.9),(xa+t*w_,-2.2-.35*math.sin(t*25),GY-1.2-4.6*math.sin(t*math.pi)**.6)]
    for j in range(12):b.f.append((k+2*j,k+2*j+2,k+2*j+3,k+2*j+1));b.c.append((.44,.025,.02) if i%2 else (.80,.68,.42))
far(smooth(b.obj('fringe',bpy.data.materials['cloth']),80))
# ---- everything so far was built with the mouths' plane at d=0; move it out to 130 yd
SH=130*YD
for o in list(bpy.context.scene.objects):
    if o.type in('MESH','FONT'):o.location.y+=SH
for q in(BU,OFF):q.p=[(x,d+SH,y,r) for x,d,y,r in q.p]
FD=lambda x,d,y:(x*K,SH+d*K,y*K+DY) # d measured from the mouths, booth scale
# ---- the booth's floor, its side walls with the prizes
n=N('floor');p=n.pos();a=n.img(TEX+'wood_floor_worn_d.jpg',p,.028);bb=n.img(TEX+'brown_planks_03_d.jpg',p,.03);c=n.mix(.4,a,bb);c=n.mix(1,c,(.62,.44,.32),'MULTIPLY');sx=n.n('SeparateXYZ');n.l(p,sx.inputs[0]);wr=n.ramp(n.noise(.12,7,p,.65),.38,.58)
for i,x in enumerate(LX):m_=n.math('SUBTRACT',1,n.ramp(n.math('ABSOLUTE',n.math('SUBTRACT',sx.outputs[0],x*K)),12.2,12.6));e_=n.math('SUBTRACT',1,n.ramp(n.math('ABSOLUTE',n.math('SUBTRACT',n.math('ABSOLUTE',n.math('SUBTRACT',sx.outputs[0],x*K)),13.6)),.45,.6));c=n.mix(n.math('MULTIPLY',m_,n.math('MULTIPLY',wr,.85)),c,n.mix(.25,COL[i],a));c=n.mix(n.math('MULTIPLY',e_,wr),c,(.70,.58,.36))
FLY=GY*K+DY+.4;quad('floor',[(WX0*K-4,2,FLY),(WX1*K+4,2,FLY),(WX1*K+4,SH+30,FLY),(WX0*K-4,SH+30,FLY)],n.bsdf(c,n.math('ADD',.32,n.math('MULTIPLY',wr,.2)),bump=bw(n,a),bs=.3,bd=.2))
v=[];f=[] # painted stars down the runners
for i,x in enumerate(LX):
    for k in range(8):
        cy=22+k*12.5;q=len(v);v.append((x*K,cy,FLY+.05));[v.append((x*K+(5.0 if j%2==0 else 2.1)*math.sin(j*math.pi/5),cy+(5.0 if j%2==0 else 2.1)*math.cos(j*math.pi/5),FLY+.05)) for j in range(10)];f+=[(q,q+1+j,q+1+(j+1)%10) for j in range(10)]
mesh('stars',v,f,enamel('starp',(.74,.64,.42),.45,1.3,(.22,.13,.08),.2))
def strp(c,w,h):
    for i in range(16):rgb(c,0xefe2c2 if i%2 else 0xb23025);c.rectangle(i*w/16,0,w/16+1,h);c.fill()
SP_=picmat('side',paint('side',1600,1000,strp),.9,wear=.4,under=(.3,.2,.12),scale=.05)
for s,x in((-1,WX0),(1,WX1)):quad('side',[(x*K,-4,-20),(x*K,SH+30,-20),(x*K,SH+30,WT*K+DY),(x*K,-4,WT*K+DY)],SP_)
BEARS=[model(GLB+g,yaw=y) for g,y in(('459ce5b99da947438d3ea11d7c0d4225.glb',0),('23d22ba864ab495f82ea6efba5d3d1ee.glb',0),('1bc786bf78a34e7cad0b559fb7391a47.glb',0),('ea2a8f4ddbc749a4ae6cfeb70285baa7.glb',0))];print('bears',[list(b_['s']) for b_ in BEARS])
PC=[(.55,.04,.03),(.04,.15,.50),(.75,.36,.03),(.04,.32,.13),(.62,.10,.30),(.26,.09,.48),(.72,.20,.05),(.05,.36,.42)]
def plushm(i):
    k=f'pl{i}'
    if k in bpy.data.materials:return bpy.data.materials[k]
    n=N(k);p=n.n('TexCoord').outputs['Object'];q=n.noise(18,6,n.pos(),.7);m=n.bsdf(n.mix(q,tuple(z*.35 for z in PC[i]),tuple(z*.8 for z in PC[i])),.95,bump=n.noise(9,5,n.pos(),.7),bs=1,bd=.12);b=n.t.nodes['Principled BSDF'];b.inputs['Sheen Weight'].default_value=.3;b.inputs['Sheen Tint'].default_value=(*[min(1,z+.25) for z in PC[i]],1);return m
def bear(x,d,y,h,rot,c):
    j=random.choice((0,1,2,3));stand(BEARS[j],x,d,y,h=h,rot=rot+random.uniform(-.25,.25),mat=None if j in(0,1) and random.random()<.6 else plushm(c))
sb=B()
for s,x in((-1,WX0*K),(1,WX1*K)):
    for r in range(4):
        y=-10+r*22;sb.box(T(x-s*8,(SH+24)/2+8,y-1.4),16,SH-10,1.4,(.30,.15,.07))
        for k in range(8):bear(x-s*8,24+k*15+(r%2)*4,y,R.uniform(13,18),s*-math.pi/2*(-1)+0,(k*3+r*5)%8)
        for d in np.arange(16,SH+10,5):BU.add(x-s*16.2,d,y-.7,.55)
bevel(sb.obj('sh',vcmat('shw',.45,0,.4)),.2)
for x,m in((-66,2),(-22,3),(22,3),(66,3),(110,2)): # prizes hung from the marquee
    for k in range(m):
        xx=x+(k-(m-1)/2)*8.4;p=FD(xx,14,50.4+(k%2)*1.4);bear(p[0],p[1],p[2],10.5,0,(k*3+int(x/22)+9)%8);b=B();rod(b,(p[0],p[1],p[2]+10),(p[0],p[1],FD(0,0,63)[2]),.10);b.obj('str',flat('str',(.2,.15,.1)))
# ---- your end: the counter, two brass water guns, the awning
b=B();b.box(T(CX*K,-4.4,-18),250,13,17.9);bevel(b.obj('ctr',RED),.15,3);n=N('ctop');p=n.pos();a=n.img(TEX+'wood_table_worn_d.jpg',p,.35);b=B();b.box(T(CX*K,-4.4,-.14),250,13.4,.12);b.obj('ctop',n.bsdf(n.mix(1,a,(.62,.36,.22),'MULTIPLY'),.25,bump=bw(n,a),bs=.2,bd=.01))
b=B();rod(b,(-60,2.55,.24),(90,2.55,.24),.065,n=16);[b.lathe(T(x,2.55,-.02),[(.13,0),(.13,.03),(.05,.07),(.05,.22)],16) for x in np.arange(-58,90,4.0)];smooth(b.obj('rail',BR))
n=N('pad');p=n.pos();a=n.img(TEX+'rough_linen_d.jpg',p,1.6);b=B();b.box(T(0,-.2,-.03),3,3.4,.06);bevel(b.obj('pad',n.bsdf(n.mix(1,a,(.05,.30,.09),'MULTIPLY'),.95,bump=bw(n,a),bs=.6,bd=.01)),.02);b=B();[b.box(T(s*1.58,-.2,-.03),.13,3.55,.085) for s in(-1,1)];[b.box(T(0,-.2+s*1.72,-.03),3.28,.13,.085) for s in(-1,1)];bevel(b.obj('padrim',BR),.02)
for s in(-1,1):
    M=T(s*5.0,1.75,-.02,s*.16)@Matrix.Scale(.78,4);b=B();g=B();b.lathe(M,[(.48,0),(.48,.07),(.36,.12),(.20,.20),(.13,.45),(.13,.62),(.20,.68),(.20,.74)],28);G=M@Matrix.Translation((0,0,1.02))@Matrix.Rotation(math.radians(-68),4,'X');b.lathe(G,[(.01,-.62),(.16,-.60),(.24,-.52),(.24,-.40),(.20,-.36),(.20,-.05),(.235,-.02),(.235,.06),(.17,.12),(.15,.70),(.185,.74),(.185,.80),(.12,.84),(.095,1.25),(.13,1.30),(.13,1.38),(.06,1.40),(.05,1.30)],32);[rod(b,tuple(M@Vector((q*.27,0,.66))),tuple(M@Vector((q*.27,-.02,1.05))),.045) for q in(-1,1)];rod(b,tuple(M@Vector((-.30,0,1.02))),tuple(M@Vector((.30,0,1.02))),.05)
    smooth(b.obj('gun',BR));[path(g,[tuple(M@Vector((q*.10,-.42,1.02))),tuple(M@Vector((q*.13,-.62,.86))),tuple(M@Vector((q*.13,-.66,.62)))],.055,n=10) for q in(-1,1)];smooth(g.obj('grip',RED));g=B();path(g,[tuple(M@Vector(q)) for q in((.0,-.15,.86),(.25,-.25,.55),(.62,-.1,.10),(1.0,.2,.07),(1.6,.35,.07),(2.6,.3,.07))],.065,n=10);smooth(g.obj('hose',flat('hose',(.03,.03,.032),.5)))
b=B();aw=[]
for i in range(-16,17):
    xa=i*.84;w_=.84;k=len(b.v);cc=(.44,.024,.018) if i%2 else (.80,.70,.48)
    for j in range(11):t=j/10;b.v+=[(xa+t*w_,-.6,6.4),(xa+t*w_,-1.0-.02*math.sin(t*20),5.16),(xa+t*w_,-1.0,4.98-.36*math.sin(t*math.pi)**.55)]
    for j in range(10):
        for q in(0,1):b.f.append((k+3*j+q,k+3*j+3+q,k+3*j+4+q,k+3*j+1+q));b.c.append(cc)
aw_=smooth(b.obj('awn',bpy.data.materials['cloth']),80);aw_.modifiers.new('s','SOLIDIFY').thickness=.02
b=B();sph(b,(0,0,.0427),.0427,(1,1,1));smooth(b.obj('ball',flat('ball',(.85,.85,.85),.2)))
# ---- the fair outside: the sky over the canvas, a wheel far off
BU.obj('bulbs',(1,.58,.22),8,8);OFF.obj('off',(.10,.075,.05),.25)
# light: the bulbs' own warmth, as soft boxes where they hang; a cool dusk from the open front
AR=[]
for p,to,e,sx,sy in((FD(CX,-26,66),FD(CX,10,20),150000,250,18),(FD(CX,-14,2),FD(CX,8,30),34000,250,8),(FD(CX,8,60),FD(CX,22,30),30000,230,6),((CX*K,40,70),(CX*K,90,0),60000,200,60)):o=area(p,to,(1,.60,.30),e*.52,sx,sy);o.visible_glossy=False
for s in(-1,1):o=area((s*62+CX*K,60,52),(s*150+CX*K,80,25),(1,.56,.26),17000,60,60);o.visible_glossy=False
o=area((0,-30,26),(10,120,12),(.42,.50,1),52000,120,40);o.visible_glossy=False
area((0,-6,5.0),(0,4,0),(1,.70,.42),620,8,2)
for x in LX:o=spot((x*K,30,58),(x*K,SH,24),(1,.78,.56),230000,24,6);o.visible_glossy=False
print('built',round(time.time()-t0),flush=True)
bake('clown',('c_a',),1.5)
