from scene import *
# The Ice citadel. A glacier came down off the mountains and broke into steps over a buried ridge; its melt pooled at the
# foot and froze again (the moat); the yetis cut their citadel from the tallest ice at its head, and shelves below it.
sc=reset();L=Land('ice');J=L.J;P=L.pads
def capf(x,d):
    m=np.full(np.shape(x),999.)
    for p in P:m=np.where((np.abs(x-p['x'])<p['hw']+3)&(d<p['d']-p['hd'])&(d>p['d']-60),np.minimum(m,p['y']-1.2-(p['d']-p['hd']-d)*.02),m)
    return m
def fn(x,d):
    y0=L.raw(x,d);e=L.pd(x,d);w=ss(1.5,9,e)*ss(66,82,d)*(1-ss(204,214,d)*(1-ss(150,185,np.abs(x))));sd=ss(44,64,np.abs(x))
    q=y0+2.6*vnoise(x,d,46,3,3)+sd*w*(7*vnoise(x,d,38,22,4)+ss(60,120,np.abs(x))*26*ss(100,190,d)+ss(120,200,np.abs(x))*30)
    o=vnoise(x,d,26,7,3)*2.4;st=10.;k=np.floor((q+o)/st);f=(q+o)/st-k;t=(k+ss(.40,.55,f)*.84+.16*f)*st;y=y0*(1-w)+w*(q+(t-q)*(.45+.5*sd))
    cl=ss(.38,.43,f)*(1-ss(.52,.60,f))*w;y=y+cl*(2.4*np.abs(vnoise(x,d,4.5,8,3))-1.0)+w*(.7*vnoise(x,d,14,5,3)+.10*vnoise(x,d,3,6,3))
    cr=np.abs(vnoise(x*.55,d*1.8,30,12,2));y=y-w*sd*6*np.exp(-(cr/.045)**2) # crevasses across the flow
    y=np.where(d<66,y0+.0*x,y);c=capf(x,d);y=np.where(w>.001,np.minimum(y,c),y);return y-2.2*np.any([(np.abs(x-p['x'])<p['hw']-.4)&(np.abs(d-p['d'])<p['hd']-.2) for p in P],0)
L.fn=fn
def snowice(name,scale=1.,tr=0):
    n=N(name);p=n.pos();st=n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.5,5,p),.5),.26)),.80,.66);cv=n.scale(p,(.05,.05,.42));b_=n.noise(1,6,cv,.66);v=n.n('TexVoronoi',feature='DISTANCE_TO_EDGE');n.l(n.scale(p,(.20,.20,.14)),v.inputs['Vector']);ck=n.math('SUBTRACT',1,n.ramp(n.math('ADD',v.outputs[0],n.math('MULTIPLY',n.noise(1.2,5,p),.12)),.06,.14))
    ic=n.mix(n.ramp(b_,.34,.66),(.020,.13,.38),(.14,.36,.66));ic=n.mix(n.math('MULTIPLY',ck,.07),ic,(.74,.88,.96));ic=n.mix(n.ramp(n.noise(.06,3,p),.42,.66),ic,n.mix(1,ic,(.45,.66,.82),'MULTIPLY'));sn=n.mix(n.ramp(n.noise(.12,5,p),.35,.68),(.76,.83,.92),(.93,.95,.98));sn=n.mix(ao(n,4,.2,.85),n.mix(1,sn,(.62,.76,.94),'MULTIPLY'),sn);c=n.mix(st,sn,ic)
    h=n.math('ADD',n.math('MULTIPLY',n.noise(1.5,6,n.scale(p,(1,.35,1)),.6),n.math('SUBTRACT',1.1,n.math('MULTIPLY',st,.5))),n.math('MULTIPLY',ck,.04));m=n.bsdf(c,n.mix(st,(.72,)*3,(.16,)*3),bump=h,bs=.55,bd=.5);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Subsurface Weight'].default_value=.3;b.inputs['Subsurface Radius'].default_value=(.4,.9,1.5);b.inputs['Subsurface Scale'].default_value=1.2;return m
GM=snowice('land');R_=(700,700) if LO else (1500,1500);polar('near',L,GM,62,330,*R_,60);polar('far',L,GM,326,1100,220,500,62);clock('land')
n=N('moat');p=n.pos();v=n.n('TexVoronoi',feature='DISTANCE_TO_EDGE');n.l(n.scale(p,.07),v.inputs['Vector']);ck=n.math('SUBTRACT',1,n.ramp(n.math('ADD',v.outputs[0],n.math('MULTIPLY',n.noise(.5,5,p),.10)),.055,.085));sn=n.ramp(n.noise(.05,6,p,.6),.50,.60);MO=n.bsdf(n.mix(sn,n.mix(ck,n.mix(n.noise(.1,4,p),(.03,.17,.27),(.08,.32,.44)),(.60,.78,.88)),(.88,.92,.97)),n.mix(sn,(.10,)*3,(.8,)*3),bump=n.math('ADD',sn,n.noise(1,3,p)),bs=.3,bd=.2);mesh('moat',[(-420,14,-29.6),(420,14,-29.6),(420,84,-29.6),(-420,84,-29.6)],[(0,1,2,3)],MO)
n=N('peak');p=n.pos();nn=n.noise(.010,8,p,.62);sn=n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',nn,.55)),.72,.90);PM=n.bsdf(n.mix(sn,n.mix(n.ramp(nn,.4,.6),(.10,.12,.17),(.24,.27,.34)),(.90,.93,.98)),.85,bump=nn,bs=1,bd=36);peaks('pk',760,1000,260,130,5,PM,2600,620);peaks('pk2',1900,1500,520,250,12,PM,4600)
# ---- trees under snow, broken ice
BK=flat('bark',(.030,.034,.034),.9);LP=leafmat('pine',(.006,.045,.042),(.016,.080,.066),.08,.9);pn=[fir(i,LP,BK,26,(.17,.14,.20)[i],.34,(.10,.14,.08)[i]) for i in range(3)];SB=snowice('serac');rs=[rockm(i,SB,3,9,.40,.75,.05) for i in range(6)];hide(pn+rs)
rg=np.random.default_rng(9);NT=15000;x=rg.uniform(-1,1,NT)*240;d=rg.uniform(80,300,NT);y=L.h(x,d);sl=np.hypot(L.h(x+1.5,d)-L.h(x-1.5,d),L.h(x,d+1.5)-L.h(x,d-1.5))/3;e=L.pd(x,d);cap_=capf(x,d);nn=vnoise(x,d,30,43,3);acc=[]
for i in range(NT):
    if e[i]<2 or y[i]<-28 or (d[i]>200 and abs(x[i])<185):continue
    if i%4 and sl[i]<.8 and nn[i]>-.1+rg.random()*.9 and e[i]>7:
        hh=min(rg.uniform(8,17),cap_[i]-y[i]-.5)
        if hh<5 or any((x[i]-a)**2+(d[i]-b_)**2<9 for a,b_ in acc[-400:]):continue
        put(random.choice(pn),x[i],d[i],y[i]-.4,hh,None,rg.uniform(.95,1.2));acc.append((x[i],d[i]))
    elif i%4==0 and nn[i]<.3:
        q_=rg.uniform(.6,2.4)*(1.7 if abs(x[i])>60 and rg.random()<.3 else 1)
        if y[i]+q_<cap_[i]+.8 and (sl[i]>.5 or rg.random()<.25):put(random.choice(rs),x[i],d[i],y[i]-.15*q_,(q_,q_*rg.uniform(.7,1),q_*rg.uniform(.8,1.5)))
clock(f'trees {len(acc)}')
K=Kit('ice');K.who=[];Wd,Ir,Sn,Ic,Fr,Gl,Rp=[K.B(k) for k in('timber','iron','stone','wood','frost','glow','rope')];c=K.c
# ---- masonry of cut ice: courses that wrap towers and walls
def mason(name,a,b_,bw_=3.2,bh=1.6):
    n=N(name);p=atv(n);t=n.n('TexBrick');t.inputs['Scale'].default_value=1;t.inputs['Brick Width'].default_value=bw_;t.inputs['Row Height'].default_value=bh;t.inputs['Mortar Size'].default_value=.055;t.inputs['Mortar Smooth'].default_value=.3;t.inputs['Color1'].default_value=(*a,1);t.inputs['Color2'].default_value=(*b_,1);t.inputs['Mortar'].default_value=(.40,.56,.76,1);n.l(p,t.inputs['Vector']);q=n.pos();cc=n.mix(n.ramp(n.noise(.12,5,q),.35,.65),t.outputs[0],n.mix(1,t.outputs[0],(.55,.78,.92),'MULTIPLY'));fr=n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',n.noise(.8,4,q),.5)),.75,1.0);cc=n.mix(fr,cc,(.90,.94,.98));cc=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.35,5,n.scale(q,(1,1,.12))),.55,.72),.30),cc,(.60,.76,.92))
    m=n.bsdf(cc,.26,bump=n.math('ADD',n.math('MULTIPLY',t.outputs['Fac'],-1),n.noise(1.2,4,q)),bs=.35,bd=.25);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Subsurface Weight'].default_value=.4;b.inputs['Subsurface Radius'].default_value=(.4,.9,1.5);b.inputs['Subsurface Scale'].default_value=1.5;return m
MS=mason('mason',(.085,.205,.42),(.15,.30,.54),2.4,1.2);n=N('slate');p=n.pos();RF=n.bsdf(n.mix(n.ramp(n.math('ADD',nz(n,False),n.math('MULTIPLY',n.noise(.22,6,p,.65),.9)),.86,.98),n.mix(n.noise(.6,4,p),(.020,.070,.19),(.045,.13,.29)),(.90,.93,.98)),.4,bump=n.noise(1.2,4,n.scale(p,(1,1,.3))),bs=.5,bd=.3);WL=glow('wlit',(1,.60,.24),6)
Q_=BX();Rf=BX();Wl=BX()
def drum(x,d,y,prof,n=14): # stacked rings, the courses unrolled round it
    V=[];Lc=[];s=0
    for j,(r,z) in enumerate(prof):
        if j:s+=math.hypot(r-prof[j-1][0],z-prof[j-1][1])
        for i in range(n+1):a=i*2*math.pi/n;V.append((x+r*math.cos(a),d+r*math.sin(a),y+z));Lc.append((a*prof[0][0],z,0))
    Q_.raw(V,[[j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i] for j in range(len(prof)-1) for i in range(n)],1,Lc)
def slab(M,w,dp,h): # a wall with courses
    for a,(u0,u1,v) in enumerate(((-w/2,w/2,-dp/2),(-w/2,w/2,dp/2))):pts=[(u0,v,0),(u1,v,0),(u1,v,h),(u0,v,h)];o=[tuple(M@Vector(q)) for q in pts];Q_.raw(o,[[0,1,2,3]] if a==0 else [[3,2,1,0]],1,[(q[0]+M.translation.x,q[2],0) for q in pts])
    for u in(-w/2,w/2):pts=[(u,-dp/2,0),(u,dp/2,0),(u,dp/2,h),(u,-dp/2,h)];Q_.raw([tuple(M@Vector(q)) for q in pts],[[0,1,2,3]] if u>0 else [[3,2,1,0]],1,[(q[1],q[2],0) for q in pts])
    pts=[(-w/2,-dp/2,h),(w/2,-dp/2,h),(w/2,dp/2,h),(-w/2,dp/2,h)];Q_.raw([tuple(M@Vector(q)) for q in pts],[[0,1,2,3]],1,[(q[0],q[1],0) for q in pts])
def window(x,d,y,w,h,ang=0): # a lit pointed slit with a frost sill
    M=TM(x,d,y,ang);n=7;pts=[(-w/2,0),(w/2,0),(w/2,h*.6)]+[(w/2*math.cos(t),h*.6+h*.4*math.sin(t)) for t in np.linspace(.2,math.pi-.2,n)]+[(-w/2,h*.6)];Wl.raw([tuple(M@Vector((u,-.12,z))) for u,z in pts],[list(range(len(pts)))]);Sn.box(M@Tr(0,-.25,-.35),w*1.7,.7,.4,1,.1,'x');P2=[(u*1.35,z*1.06) for u,z in pts];P2=P2[1:]+P2[:1];Sn.path([tuple(M@Vector((u,-.2,z))) for u,z in P2],.14*w**.5,1,5)
def tower(x,d,y,h,r,roof,win=3,flag=True,n=14):
    drum(x,d,y-6,[(r*1.22,0),(r*1.10,5),(r,9),(r*.93,h+5.2),(r*1.16,h+7.2),(r*1.16,h+10.2),(r*1.04,h+10.2),(r*1.04,h+8.6),(.1,h+8.6)],n)
    for i in range(n):a=(i+.5)*2*math.pi/n;Sn.box(TM(x+r*1.10*math.cos(a),d+r*1.10*math.sin(a),y+h+4.2,a),r*.13,r*.28,1.5,1,.15,'x')
    Rf.lathe(Tr(x,d,y+h+3),[(r*1.06,0),(r*.80,roof*.20),(r*.46,roof*.52),(r*.16,roof*.86),(.05,roof)],n);Ir.rod((x,d,y+h+3+roof*.97),(x,d,y+h+3+roof+3),.10,1,6)
    if flag:
        nx=9;V=[]
        for i in range(nx+1):t=i/nx;[V.append((x+t*4.2,d+.5*math.sin(t*6+x)*t,y+h+roof+5.8-z*1.9-.4*t*t)) for z in(0,1)]
        K.B('cloth').raw(V,[[2*i,2*i+1,2*i+3,2*i+2] for i in range(nx)],(.55,.035,.03))
    for k in range(win):
        for a in(-.55,0,.55):zz=h*(.34+.24*k);rr=r*(1-.06*k)*1.0;window(x+rr*math.sin(a),d-rr*math.cos(a),y+zz,r*.15,r*.42,a)
K.m['cloth']=vcmat('flagc',.85);Yc=26.;Dc=226.
def wallrun(x0,x1,d,y,h,t=7):
    slab(TM((x0+x1)/2,d,y-6),x1-x0,t,h+6)
    for u in np.arange(x0+2,x1-1,4.2):slab(TM(u,d-t/2+.6,y+h),2.3,1.4,2.2);Sn.box(TM(u,d-t/2+.6,y+h+2.2),2.6,1.7,.4,1,.12,'x')
    for u in np.arange(x0+8,x1-4,14.): # buttresses and tall blind arches
        for j,(a,b_) in enumerate(((3.4,3.0),(2.4,2.2),(1.4,1.4))):slab(TM(u,d-t/2-b_/2,y-6),a,b_,6+h*(.42+.22*j));Sn.box(TM(u,d-t/2-b_/2,y+h*(.42+.22*j)),a*1.05,b_*1.08,.45,1,.15,'x')
        window(u+7,d-t/2,y+h*.40,1.7,h*.26)
    for u in np.arange(x0,x1,.9):
        l=K.rg.uniform(.4,2.6);Fr.lathe(TM(u,d-t/2-.15,y+h)@Rx(math.pi),[(.20,-.05),(.12,l*.45),(.01,l)],5)
wallrun(-165,-10,Dc,Yc,15,5);wallrun(10,165,Dc,Yc,15,5)
for tx,h,r,rf in((-158,25,8,18),(-104,19,6,14),(-60,24,6.5,17),(-19,27,6.8,19),(19,27,6.8,19),(60,24,6.5,17),(104,19,6,14),(158,25,8,18)):tower(tx,Dc-1,Yc,h,r,rf,2)
# the gate: a deep pointed arch between the gate towers, its doors lit from inside
slab(TM(0,Dc+2,Yc-6),30,8,29);K.B('hole').box(TM(0,Dc-2.0,Yc-2),13,2.4,12,(.02,.03,.05),.05);gp=[(-7.5*math.cos(t),Dc-3.3,Yc+10+10*math.sin(t)**.8) for t in np.linspace(0,math.pi,17)];K.B('hole').raw([(0,Dc-2.6,Yc+10)]+[(a,Dc-2.6,z) for a,_,z in gp],[[0,i+1,i+2] for i in range(16)],(.02,.03,.05));Sn.path([(-7.6,Dc-3.2,Yc-2)]+gp+[(7.6,Dc-3.2,Yc-2)],.75,1,8)
for u in np.arange(-6,6.1,1.5):Ir.rod((u,Dc-3.4,Yc-1),(u,Dc-3.4,Yc+19.5-abs(u)*.95),.16,1.2,6)
for z in np.arange(1,17,2.2):Ir.rod((-6.8,Dc-3.4,Yc+z),(6.8,Dc-3.4,Yc+z),.13,1.2,6)
Wl.quad((-6.6,Dc-2.75,Yc-1),(6.6,Dc-2.75,Yc-1),(6.6,Dc-2.75,Yc+11),(-6.6,Dc-2.75,Yc+11));K.m['hole']=vcmat('hole',.8);None
# the keep behind: a stair of halls and spires climbing to the tallest
def hall(x,d,w,dp,h,rh):
    slab(TM(x,d,Yc-6),w,dp,h+6);k=TM(x,d,Yc+h);V=[(-w/2-1,-dp/2-1,0),(w/2+1,-dp/2-1,0),(w/2+1,dp/2+1,0),(-w/2-1,dp/2+1,0),(-w/2+2,0,rh),(w/2-2,0,rh)];Rf.raw([tuple(k@Vector(v)) for v in V],[[0,1,5,4],[1,2,5],[2,3,4,5],[3,0,4]]);[window(u,d-dp/2,Yc+h*z,1.8,h*.13) for u in np.arange(x-w/2+5,x+w/2-3,6.5) for z in(.42,.62,.80)]
hall(6,Dc+52,46,26,31,11);hall(-38,Dc+42,34,20,23,9);hall(48,Dc+46,32,20,25,9)
for tx,dd,h,r,rf in((-19,Dc+37,38,5,20),(31,Dc+37,40,5,21),(6,Dc+60,50,8,29),(-56,Dc+40,31,5.5,18),(66,Dc+42,33,5.2,18),(-7,Dc+48,45,3.6,20),(19,Dc+48,46,3.6,21)):tower(tx,dd,Yc,h,r,rf,3,h>70)
# crystals: the ice it was cut from still stands round its feet
def crystal(x,d,y,h,r,lean,ang,b=None):
    M=TM(x,d,y,ang)@Ry(lean);(b or Ic).lathe(M@Tr(0,0,-3),[(r*.9,0),(r,h*.3),(r*.86,h*.80+3),(.05,h+3)],6)
for sx in(-1,1):
    for k in range(34):u=rg.uniform(38,215);q=rg.uniform(.25,1)**1.5;crystal(sx*u,Dc-rg.uniform(5,15)+max(0,u-160)*.5,Yc-1.5,3+20*q*(1.1 if u>150 else .5),1.0+2.6*q,rg.uniform(-.30,.30),rg.uniform(0,6.28),Ic if k%3 else K.B('dark'))
clock('citadel')
# ---- the shelves: walls of cut ice blocks, decked with packed snow, braziers at the corners
def brazier(M,k=1,e=0):
    Ir.lathe(M,[(.45*k,0),(.12*k,.12*k),(.10*k,.95*k),(.22*k,1.05*k),(.52*k,1.35*k),(.58*k,1.62*k),(.50*k,1.62*k),(.40*k,1.38*k)],12);[Ir.rod(tuple(M@Vector((.56*k*math.cos(a),.56*k*math.sin(a),1.30*k))),tuple(M@Vector((.64*k*math.cos(a),.64*k*math.sin(a),1.88*k))),.035*k,1,5) for a in np.arange(6)*1.047]
    for i in range(9):a=K.rg.uniform(0,6.28);q=.28*k*K.rg.random();K.B('coal').sph(M@Tr(q*math.cos(a),q*math.sin(a),1.52*k),.16*k,1,8,6)
    fl=K.B('flame')
    for i in range(7):
        a=i*.9;h=k*K.rg.uniform(.6,1.25)*(1 if i else 1.4);q=.26*k*(i>0);b=(q*math.cos(a),q*math.sin(a));fl.path([tuple(M@Vector((b[0]*(1-t*.7)+.07*k*math.sin(t*5+i),b[1]*(1-t*.7),1.5*k+h*t))) for t in np.linspace(0,1,7)],.17*k,1,7,.004)
    if e:v=M@Vector((0,0,2.1*k));point(tuple(v),(1,.50,.17),e,.25*k)
K.m['coal']=glow('coal',(1,.20,.03),3);n=N('flame');lw=n.n('LayerWeight');lw.inputs['Blend'].default_value=.4;e_=n.n('Emission');n.l(n.mix(lw.outputs['Facing'],(1,.46,.07),(1,.12,.008)),e_.inputs[0]);e_.inputs[1].default_value=3.4;t_=n.n('BsdfTransparent');mx=n.n('MixShader');n.l(n.math('MULTIPLY',lw.outputs['Facing'],.75),mx.inputs[0]);n.l(e_.outputs[0],mx.inputs[1]);n.l(t_.outputs[0],mx.inputs[2]);n.l(mx.outputs[0],n.out.inputs[0]);n.m.cycles.emission_sampling='NONE';K.m['flame']=n.m
for p_ in P:
    x0,x1,d0,d1,yp=p_['x']-p_['hw'],p_['x']+p_['hw'],p_['d']-p_['hd'],p_['d']+p_['hd'],p_['y']
    for j in range(8):
        bh=1.75;z=yp-.42-bh*(j+1);bw0=4.2;off=(j%2)*bw0/2;u=x0-off
        while u<x1-.2:
            a,b_=max(u,x0),min(u+bw0,x1);u+=bw0
            if b_-a<.4:continue
            (Ic if K.rg.random()<.80 else K.B('dark') if K.rg.random()<.3 else K.B('rot')).box(TM((a+b_)/2,d0+1.2+K.rg.uniform(-.10,.06)-.10*j,z),(b_-a)*.988,2.4,bh*.97,1,.14,'x')
        for xx in(x0+1.2,x1-1.2):[Ic.box(TM(xx+(-.1*j if xx<p_['x'] else .1*j),d0+2.4+(q+.5)*4.0,z),2.4,3.95,bh*.97,1,.14,'y') for q in range(4)]
    K.B('snowm').box(TM((x0+x1)/2,(d0+d1)/2+.6,yp-20),x1-x0-2,d1-d0-2,19.4,1,.1)
    nx,nd=200,60;X=np.linspace(x0-.25,x1+.25,nx);Dd=np.linspace(d0-.30,d1+.2,nd);DD,XX=np.meshgrid(Dd,X,indexing='ij');ed=np.minimum(np.minimum(XX-X[0],X[-1]-XX),np.minimum(DD-Dd[0],Dd[-1]-DD));Z=yp-.02+.05*vnoise(XX,DD,3,33,3)*ss(.4,2,ed)-.50*(1-ss(0,.45,ed+.12*vnoise(XX,DD,1.4,34,2)));gridmesh('deck',XX,DD,Z,K.m['stone'],np.ones(XX.shape+(3,))).data.attributes['w'].name='col'
    for u in np.arange(x0,x1,.42):
        if K.rg.random()<.75:l=K.rg.uniform(.2,1.7);Fr.lathe(TM(u,d0-.12,yp-.38)@Rx(math.pi),[(.12,-.05),(.07,l*.45),(.006,l)],5)
    for xx in(x0+1.2,x1-1.2):brazier(TM(xx,d0+1.2,yp),1.5,700)
    _s=rgs(K,rg)
    if P.index(p_) in IDLE:
        M=TM(p_['x']-4,p_['d'],yp,.06);[Ic.box(M@Tr((i-(2-j)/2)*2.5,0,j*1.35),2.4,2.3,1.32,1,.12,'x') for j in range(3) for i in range(3-j)];M=TM(p_['x']+5,p_['d']-1,yp,.3)
        for s in(-.7,.7):Wd.path([tuple(M@Vector((-2.2+4.6*t,s,.12+.9*max(0,t-.78)**1.2*3))) for t in np.linspace(0,1,12)],.10,1,6);[Wd.rod(tuple(M@Vector((u,s,.1))),tuple(M@Vector((u,s,.75))),.07,1,5) for u in(-1.6,0,1.4)]
        [Wd.box(M@Tr(-1.9+i*.42,0,.72),.36,1.7,.09,c(),.02,'y') for i in range(9)];Ic.box(M@Tr(-.7,0,.82),1.7,1.4,1.2,1,.1,'x')
    rgb(K,rg,_s)
K.m['snowm']=K.m['stone'];clock('shelves')
# a chain bridge over the moat at the left, banners of rock and ice either side: scenery
# ---- your lookout: old paving under snow, an arch of ice, fire either side
X_,Y_=np.meshgrid(np.linspace(-13,13,340),np.linspace(-9,3.6,190),indexing='ij');r_=np.hypot(np.maximum(0,np.abs(X_)-.95),np.maximum(0,np.abs(Y_+.15)-1.0));dr=ss(.25,2.4,r_+.5*vnoise(X_,Y_,1.6,95,3));Z=-.03+dr*(.12+.10*vnoise(X_,Y_,2.2,91,4)+.03*vnoise(X_,Y_,.6,92,3))+.42*ss(2.6,5.5,np.abs(X_))+.16*ss(1.5,2.6,Y_)-4*ss(0,1,np.maximum(0,Y_-2.9-.3*vnoise(X_,X_*0,2.5,90,3))/.7);gridmesh('drift',X_,Y_,Z,K.m['stone'],np.ones(X_.shape+(3,))).data.attributes['w'].name='col'
pv=BX()
for i in range(-9,10):
    for j in range(-7,3):q=K.rg.uniform(.75,1.15);pv.box(TM(i*1.02+(j%2)*.5+.2,j*.86,-.30+K.rg.uniform(-.008,.008)),1.0,.84,.30,(.23*q,.27*q,.33*q),.03,'x')
pv.obj('paving',texmat('pavem','rock_boulder_dry',1/1.4,.3,2.0,(1,1,1),.3,.75,.5,.03))
def arch(u,z,b=Ic):pass
for s in(-1,1):
    z=0
    for j,h in enumerate((.95,.80,.88,.78,.80)):(Ic if j%2==0 else K.B('dark') if j==1 else K.B('rot')).box(TM(s*4.62+K.rg.uniform(-.02,.02),1.55,z,K.rg.uniform(-.03,.03)),.80-.03*j,.80-.03*j,h*.985,1,.06,'z');z+=h
    Sn.box(TM(s*4.62,1.55,-.05),1.25,1.2,.34,1,.12);brazier(TM(s*3.72,1.55,.10),.78,60);[Ic.box(TM(s*(5.35+.62*k_),1.7,.62*j),.60,.7,.60,1,.05,'x') for k_ in range(4) for j in range(2+k_)]
for i in range(9):Ic.box(TM(-4.48+i*1.12,1.55,z),1.10,.74,.62,1,.06,'x')
Sn.box(TM(0,1.55,z+.60),10.6,.92,.26,1,.12,'x')
for u in np.arange(-5,5,.105):
    if K.rg.random()<.85:l=K.rg.uniform(.05,.55)*(1.0+.6*math.sin(u*2.1)**2);Fr.lathe(TM(u,1.55+K.rg.uniform(-.3,.25),z+.02)@Rx(math.pi),[(.045,-.02),(.028,l*.45),(.002,l)],6)
M=TM(-3.05,.55,.12,1.15) # a sledge with a cut block and lanterns; tongs and a saw at the right with the next blocks
for s in(-.42,.42):Wd.path([tuple(M@Vector((-1.0+2.2*t,s,.04+1.1*max(0,t-.72)**1.4*2.2))) for t in np.linspace(0,1,14)],.045,1.2,7);[Wd.rod(tuple(M@Vector((u,s,.04))),tuple(M@Vector((u,s,.40))),.035,1.2,6) for u in(-.75,0,.65)]
[Wd.box(M@Tr(-.88+i*.20,0,.38),.175,1.02,.045,c(.8,1.3),.01,'y') for i in range(9)];Ic.box(M@Tr(-.28,0,.43),.85,.72,.62,1,.05,'x');K.B('rot').box(M@Tr(.42,.08,.43),.42,.6,.45,1,.04,'x');[Rp.path([tuple(M@Vector(v)) for v in((u,-.5,.42),(u,-.40,1.07),(u,.40,1.07),(u,.5,.42))],.020,1.1,6) for u in(-.45,-.08)]
K.piece({'m':'crate','size':[2.8,2.8,2.8]},TM(3.25,.75,.40,.2,.22),1);[Ic.box(TM(3.95+.05*j,.55-.06*j,.12+.62*j,.15*j),.95,.75,.60,1,.05,'x') for j in range(2)];K.piece({'m':'keg','size':[2.6,2.6,2.6]},TM(2.5,1.45,.36,0,.22),1)
Wd.rod((3.28,1.7,.1),(3.9,2.05,1.75),.03,1.3,8);Ir.path([(3.62+.32*math.sin(t),1.93,1.72+.12*t-.3*t*t) for t in np.linspace(-.4,1.2,8)],.03,1.8,6)
for i in range(30):s=-1 if i%2 else 1;q_=rg.uniform(.04,.15);K.rock(Tr(s*rg.uniform(1.4,4.2),rg.uniform(1.8,2.6) if i%3 else rg.uniform(-1,1.5),.10),(q_*2,)*3,'wood' if i%3 else 'stone',True)
Q_.obj('masonry',MS);Rf.obj('roofs',RF,40);Wl.obj('lit',WL);hitmat();K.done();clock('props')
sv=(-.80,-.42,.36);sun(sv,(1,.93,.84),4.4,.7);world(TEX+'syferfontein_1d_clear_puresky.exr',float(os.environ.get('ROT','90')),(.88,.97,1.12),.62);json.dump({'sun':sv},open(OUT+'ice_l.json','w'));shoot(J,'ice')
