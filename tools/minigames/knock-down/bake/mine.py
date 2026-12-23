from scene import *
# The Cliffside mine. One vein of ore runs up through the mountain; a river sawed a gorge across it and laid it bare, and the
# miners followed it up, bench by bench. Every pad, adit and stair is on the vein.
sc=reset();L=Land('mine');J=L.J;P=L.pads
VS,VC=.40,34. # the vein on the face: y = VC + VS*x
front=lambda x,d:np.any([(np.abs(x-p['x'])<p['hw']+1)&(d<p['d']-p['hd']+.5)&(d>p['d']-p['hd']-14) for p in P],0)
def capf(x,d):
    m=np.full(np.shape(x),999.)
    for p in P:m=np.where((np.abs(x-p['x'])<p['hw']+3)&(d<p['d']-p['hd'])&(d>p['d']-60),np.minimum(m,p['y']-1.2-(p['d']-p['hd']-d)*.02),m)
    return m
def fn(x,d):
    y0=L.raw(x,d);e=L.pd(x,d);w=ss(1.5,9,e)*ss(60,76,d);far=ss(168,190,d)
    q=y0+3.5*vnoise(x,d,60,3,3)*(.4+.6*far)+far*(17*vnoise(x,d,46,21,4)-5)*ss(168,205,d);sd=ss(44,62,np.abs(x));q=q+sd*w*(9*vnoise(x,d,40,22,4)+ss(56,110,np.abs(x))*16*ss(110,170,d))
    st=9.;k=np.floor((q+vnoise(x,d,30,7,3)*2.2)/st);f=(q+vnoise(x,d,30,7,3)*2.2)/st-k;t=(k+ss(.34,.56,f)*.80+.20*f)*st;y=y0*(1-w)+w*(q+(t-q)*(.55+.4*np.maximum(far,sd)))
    cl=ss(.32,.40,f)*(1-ss(.54,.64,f))*w;y=y+cl*(2.1*vnoise(x,d,5.5,8,4)+1.6*vnoise(x*2.2,d*.4,9,9,3))+w*(1.0*vnoise(x,d,15,5,4)+.32*vnoise(x,d,3.6,6,3))
    v=np.abs(y-VC-VS*x);y=y-far*w*3.2*np.exp(-(v/4.5)**2) # the vein is worked back into the face
    y=np.where(d<62,L.raw(x,d)+.5*vnoise(x,d,7,4,4),y);c=capf(x,d);y=np.where(w>.001,np.minimum(y,c),y);return y-2.2*np.any([(np.abs(x-p['x'])<p['hw']-.4)&(np.abs(d-p['d'])<p['hd']-.2) for p in P],0)
L.fn=fn
n=N('land');p=n.pos();X,D,Y=sep(n,p);ta=n.img(TEX+'rock_face_03_d.jpg',p,1/12);tb=n.img(TEX+'cliff_side_d.jpg',p,1/16);mid=n.noise(.22,6,p);big=n.noise(.03,4,p)
wb=n.math('ADD',Y,n.math('MULTIPLY',n.noise(.02,3,p),13));wb=n.math('ADD',wb,n.math('MULTIPLY',X,.10));cv=n.n('CombineXYZ');n.l(wb,cv.inputs[2]);band=n.noise(.30,4,cv.outputs[0],.7)
rk=n.mix(n.ramp(band,.36,.62),(.215,.170,.135),(.40,.335,.27));rk=n.mix(n.ramp(n.noise(.75,2,cv.outputs[0]),.55,.64),rk,(.120,.098,.085));rk=n.mix(.58,rk,hsv(n,n.mix(.5,ta,tb),.5,.62,1.55));rk=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.30,5,n.scale(p,(1,1,.10))),.54,.70),.6),rk,(.085,.066,.055))
va=n.math('SUBTRACT',n.math('SUBTRACT',Y,VC),n.math('MULTIPLY',X,VS));va=n.math('ADD',va,n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.09,5,p),.5),13));va=n.math('ABSOLUTE',va);deep=n.ramp(D,158,172)
core=n.math('MULTIPLY',n.math('SUBTRACT',1,n.ramp(va,.9,2.6)),deep);sel=n.math('MULTIPLY',n.math('SUBTRACT',1,n.ramp(va,2.2,9)),deep);ore=n.mix(n.ramp(n.noise(.5,7,p,.72),.44,.60),(.27,.120,.045),(.60,.50,.34));ore=n.mix(n.ramp(n.noise(1.6,4,p),.64,.70),ore,(.74,.47,.12));rk=n.mix(n.math('MULTIPLY',sel,.62),rk,(.235,.110,.055));rk=n.mix(core,rk,ore)
gr=n.mix(n.ramp(mid,.34,.66),(.060,.092,.022),(.150,.165,.045));gr=n.mix(n.ramp(big,.45,.66),gr,(.21,.175,.075));gr=n.mix(.5,gr,n.mix(1,gr,hsv(n,n.img(TEX+'leafy_grass_d.jpg',p,1/4),.5,.5,3),'MULTIPLY'))
steep=n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.6,5,p),.5),.34)),.86,.74);wk=at(n,'w');s_=n.n('SeparateColor');n.l(wk,s_.inputs[0]);dirt=n.mix(mid,(.20,.150,.105),(.33,.26,.185))
c=n.mix(steep,gr,rk);c=n.mix(s_.outputs[0],c,dirt);c=n.mix(ao(n,5,.25,.9),n.mix(1,c,(.50,.45,.43),'MULTIPLY'),c);h=n.math('ADD',n.math('MULTIPLY',bw(n,ta),1.3),n.math('MULTIPLY',n.noise(1.2,7,p,.62),1.2));GM=n.bsdf(c,.93,n.math('MULTIPLY',core,.25),bump=h,bs=1,bd=.9)
def zones(x,d,y):e=L.pd(x,d);return np.stack([1-ss(1.2,3.6,e+2.5*vnoise(x,d,6,14,3)),0*x,0*x],-1)
R_=(700,700) if LO else (1500,1500);polar('near',L,GM,30,330,*R_,60,col=zones);polar('far',L,GM,326,1100,220,500,62,col=lambda x,d,y:np.zeros(x.shape+(3,)));clock('land')
n=N('peak');p=n.pos();nn=n.noise(.010,8,p,.62);YY=sep(n,p)[2];sn=n.math('MULTIPLY',n.ramp(n.math('ADD',YY,n.math('MULTIPLY',nn,240)),260,360),n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',nn,.5)),.66,.86));PM=n.bsdf(n.mix(sn,n.mix(n.ramp(nn,.4,.6),(.10,.095,.10),(.22,.205,.195)),(.90,.92,.96)),.9,bump=nn,bs=1,bd=40);peaks('pk',1250,1300,210,130,3,PM);peaks('pk2',2700,1500,420,230,8,PM,5200)
# ---- water: the river, and the fall that powers the wheel
WM=N('water');p=WM.pos();WM=WM.bsdf((.02,.085,.085),.06,bump=WM.noise(.8,5,p),bs=.25,bd=.2);mesh('river',[(-420,30,-43.2),(420,30,-43.2),(420,64,-43.2),(-420,64,-43.2)],[(0,1,2,3)],WM)
WN=N('white');p=WN.pos();f_=WN.ramp(WN.noise(.8,7,WN.scale(p,(3.2,3.2,.10)),.72),.40,.64);WHW=WN.bsdf(WN.mix(f_,(.12,.19,.21),(.62,.68,.70)),.6,bump=WN.noise(2.0,5,WN.scale(p,(1,1,.25))),bs=.7,bd=.4)
_l=WN.out.inputs[0].links[0].from_socket;_t=WN.n('BsdfTransparent');_m=WN.n('MixShader');WN.l(WN.ramp(WN.noise(.9,5,WN.scale(p,(2.6,2.6,.07)),.6),.36,.52),_m.inputs[0]);WN.l(_t.outputs[0],_m.inputs[1]);WN.l(_l,_m.inputs[2]);WN.l(_m.outputs[0],WN.out.inputs[0])
fx=-66;prof=[];q=np.linspace(232,84,300);hy=L.h(q*0+fx,q);i0=int(np.argmax(hy));dd,yy=q[i0],hy[i0];b=BX();cl=[]
top=yy
for d_,y_ in zip(q[i0:],hy[i0:]):top=min(top,y_);cl.append((d_-.9,max(y_,top-0)+.8))
V=[];nw=9
for j,(d_,y_) in enumerate(cl):
    wd=2.6+1.0*math.sin(j*.05)+j*.006
    for i in range(nw):u=(i/(nw-1)-.5)*2;V.append((fx+u*wd+.5*math.sin(j*.03),d_-.5*(1-u*u)+.25*math.sin(i*2.1+j*.4),y_-.5*u*u))
b.raw(V,[[j*nw+i,j*nw+i+1,(j+1)*nw+i+1,(j+1)*nw+i] for j in range(len(cl)-1) for i in range(nw-1)]);b.obj('fall',WHW,80)
# ---- the trees
BK=flat('bark',(.13,.085,.055),.9);LP=leafmat('pine',(.020,.052,.020),(.050,.088,.028));LS=leafmat('scrub',(.06,.095,.022),(.15,.15,.045));pn=[fir(i,LP,BK,26,(.16,.13,.19)[i],.22,(.10,.16,.12)[i]) for i in range(3)];bs=[bush(i,LS) for i in range(4)]
n=N('stone');pp=n.n('TexCoord').outputs['Object'];RKM=n.bsdf(n.mix(n.ramp(n.noise(1.6,5,pp),.4,.65),(.36,.30,.245),(.19,.155,.13)),.9,bump=n.noise(4,6,pp),bs=.7,bd=.12);rs=[rockm(i,RKM) for i in range(5)];hide(pn+bs+rs)
rg=np.random.default_rng(9);NT=16000;x=rg.uniform(-1,1,NT)*230;d=rg.uniform(74,320,NT);y=L.h(x,d);sl=np.hypot(L.h(x+1.5,d)-L.h(x-1.5,d),L.h(x,d+1.5)-L.h(x,d-1.5))/3;e=L.pd(x,d);cap_=capf(x,d);nn=vnoise(x,d,30,41,3);vn=np.abs(y-VC-VS*x);acc=[];HD=(57,136);WH=(-56,116)
for i in range(NT):
    if e[i]<1.8 or y[i]<-38:continue
    if math.hypot(x[i]-HD[0],d[i]-HD[1])<17 or math.hypot(x[i]-WH[0],d[i]-WH[1])<13 or abs(x[i]-fx)<6:continue
    if i%3 and sl[i]<.95 and nn[i]>-.5+rg.random()*.9 and e[i]>7 and not(d[i]>165 and vn[i]<9):
        hh=min(rg.uniform(8,17),cap_[i]-y[i]-.5)
        if hh<5 or any((x[i]-a)**2+(d[i]-b_)**2<(2.6)**2 for a,b_ in acc[-400:]):continue
        put(random.choice(pn),x[i],d[i],y[i]-.3,hh,None,rg.uniform(.95,1.2));acc.append((x[i],d[i]))
    elif sl[i]<1.4:
        q_=rg.uniform(.5,1.9)
        if y[i]+q_<cap_[i]+1.0:put(random.choice(bs if rg.random()<.6 else rs),x[i],d[i],y[i]-.25*q_,q_*.85,None,.8)
clock(f'trees {len(acc)}')
# ---- timberwork
K=Kit('mine');K.who=[];Wd,Dk,Ir,Rp,Gl=[K.B(k) for k in('wood','dark','iron','rope','glow')];c=K.c
def lantern(M,k=1.,e=0): # hanging from M's origin
    Ir.path([tuple(M@Vector((.11*k*math.cos(a),0,-.10*k+.10*k*math.sin(a)))) for a in np.linspace(0,math.pi,9)],.012*k,1,5);Ir.lathe(M@Tr(0,0,-.10*k),[(.001,.05*k),(.10*k,0),(.16*k,-.05*k),(.10*k,-.06*k)],14);Ir.lathe(M@Tr(0,0,-.50*k),[(.13*k,0),(.15*k,.03*k),(.15*k,.07*k),(.001,.07*k)],14);[Ir.rod(tuple(M@Vector((.125*k*math.cos(a),.125*k*math.sin(a),-.46*k))),tuple(M@Vector((.115*k*math.cos(a),.115*k*math.sin(a),-.14*k))),.010*k,1,5) for a in np.arange(4)*1.571+.4];Gl.sph(M@Tr(0,0,-.30*k),(.055*k,.055*k,.10*k))
    if e:v=M@Vector((0,-.1*k,-.3*k));point(tuple(v),(1,.56,.22),e,.12*k)
rP=[]
for p_ in P: # the benches: log cribs filled with rock, decked with planks
    x0,x1=p_['x']-p_['hw'],p_['x']+p_['hw'];d0,d1=p_['d']-p_['hd'],p_['d']+p_['hd'];yp=p_['y'];nl=11;r=.52
    for j in range(nl):
        z=yp-.62-r-j*r*1.93;o=(j%2)*.0
        a=x0-.5
        while a<x1+.3:l=min(K.rg.uniform(9,17),x1+.5-a);q=c(.75,1.12);Wd.rod((a,d0+.35,z),(a+l-.12,d0+.35+K.rg.uniform(-.05,.05),z),r,q,10,r*.94);a+=l
        for xs in(x0+.35,x1-.35):Wd.rod((xs,d0-.5,z+r*.95),(xs,d1,z+r*.95),r*.95,c(.75,1.1),10)
        for u in np.arange(x0+6,x1-2,7.4):Wd.rod((u,d0-.35,z+r*.95),(u,d0+2,z+r*.95),r*.80,c(.7,1.05),9) # tie logs' ends
    Dk.box(TM((x0+x1)/2,(d0+d1)/2+.7,yp-22),x1-x0-1.6,d1-d0-1.6,21.2,.55,.05,'x')
    nb=60;w=(x1-x0)/nb
    for i in range(nb): # planks run out toward you, two lengths, their ends ragged
        m=d0+(d1-d0)*K.rg.uniform(.35,.65);q=c(.95,1.45)
        for a,b_ in((d0-K.rg.uniform(.05,.45),m-.03),(m+.03,d1)):q2=q*c(.92,1.08);Wd.box(TM(x0+w*(i+.5),(a+b_)/2,yp-.30+K.rg.uniform(-.03,.0)),w*.955,b_-a,.30,(q2,q2*.97,q2*.92),.04,'y')
    Dk.box(TM((x0+x1)/2,d0+.2,yp-.62),x1-x0+.8,.5,.34,1,.06,'x')
    for sx,xx in((-1,x0+.8),(1,x1-.8)):
        Wd.box(TM(xx,d0+.7,yp-1),.34,.34,5.6,c(),.04);Dk.box(TM(xx-sx*.55,d0+.7,yp+4.3),1.5,.18,.2,1,.03,'x');lantern(TM(xx-sx*1.0,d0+.7,yp+4.3),2.4,500)
    lx=p_['x']+(1 if p_['x']<0 else -1)*(p_['hw']-3);[Wd.rod((lx+s*.9,d0-.75,yp-16),(lx+s*.9,d0-.55,yp+1.1),.13,1.1,7) for s in(-1,1)];[Wd.rod((lx-.95,d0-.72,yp-15+j*.9),(lx+.95,d0-.72,yp-15+j*.9),.085,1.2,6) for j in range(17)]
    _s=rgs(K,rg)
    if P.index(p_) in IDLE: # timber stacked ready, a crate, a flag
        M=TM(p_['x']-4,p_['d'],yp,.06)
        for j in range(3):
            for i in range(4-j):q=c();Wd.box(M@Tr(0,(i-(3-j)/2)*.92,j*.62),6.2+c(-.3,.5),.86,.58,(q,q*.97,q*.92),.05,'x')
        K.piece({'m':'crate','size':[2.8,2.8,2.8]},TM(p_['x']+4.5,p_['d']-1,yp+1.4,.25),1);Wd.rod((p_['x']+9,p_['d'],yp),(p_['x']+9,p_['d'],yp+7),.11,1.1,8,.08)
        nx=10;V=[]
        for i in range(nx+1):t=i/nx;[V.append((p_['x']+9.1+t*2.9,p_['d']+.28*math.sin(t*6+yp)*t,yp+6.9-z*1.6-.25*t*t)) for z in(0,1)]
        K.B('cloth').raw(V,[[2*i,2*i+1,2*i+3,2*i+2] for i in range(nx)],(.52,.045,.02))
    rgb(K,rg,_s)
K.m['cloth']=vcmat('flagc',.85)
def rope_(a,b_,sag,r=.06,col=1,bt=None):
    (bt or Rp).path([tuple(Vector(a).lerp(Vector(b_),t)-Vector((0,0,4*sag*t*(1-t)))) for t in np.linspace(0,1,22)],r,col,6)
# adits up the vein, joined by stairs and walks pinned to the face
ad=[]
for ax in(-46,-22,8,34,56):
    ay=VC+VS*ax-3+ (0 if ax<30 else -2);ds=np.arange(160,236,.4);hh=L.h(ds*0+ax,ds);ok=np.where(hh>ay+3.6)[0]
    if len(ok)==0:continue
    ad.append((ax,ds[ok[0]]-.6,ay))
for ax,ay_,z in ad:
    M=TM(ax,ay_,z);K.B('hole').box(M@Tr(0,1.4,0),4.0,3.6,4.6,(.012,.010,.009),.05);[Wd.box(M@Tr(s*2.2,-.6,-.5),.72,.72,5.4,c(),.08) for s in(-1,1)];Wd.box(M@Tr(0,-.6,4.7),6.0,.85,.80,c(),.08,'x');Wd.box(M@Tr(0,-1.0,5.5),6.8,2.6,.22,c(),.04,'x');lantern(M@Tr(0,-1.2,4.6),2.6,900);Wd.box(M@Tr(0,-2.4,-.35),8.5,4.4,.35,c(1,1.3),.04,'x');[Wd.rod(tuple(M@Vector((s*3.6,-4.2,-.3))),tuple(M@Vector((s*3.4,.6,-5))),.2,1,7) for s in(-1,1)]
    for i in range(70):a=rg.uniform(-3.5,3.5);t=rg.random();q_=rg.uniform(.2,.9);xx,dd_=ax+a*(1+t),ay_-4.5-t*7;put(rs[i%5],xx,dd_,L.h(xx,dd_),q_,None,.8)
K.m['hole']=vcmat('hole',1)
for (a0,d0,z0),(a1,d1,z1) in zip(ad,ad[1:]): # a stepped walk between them
    m=int((a1-a0)/1.15)
    for i in range(m+1):
        t=i/m;xx=a0+(a1-a0)*t;zz=z0+(z1-z0)*t-.35;ds=np.arange(160,236,.4);hh=L.h(ds*0+xx,ds);k_=np.where(hh>zz+.5)[0];dd_=(ds[k_[0]] if len(k_) else d0)-1.5;dd_=.55*dd_+.45*(d0+(d1-d0)*t-2.2);Wd.box(TM(xx,dd_,zz),1.05,2.2,.18,c(1,1.35),.02,'y')
        if i%3==0:Wd.rod((xx,dd_-1,zz-.2),(xx,dd_-1,zz+1.35),.09,1.1,6);Wd.rod((xx,dd_-.9,zz),(xx,dd_+2.2,zz-3),.13,.9,6)
        if i%3==0 and i:Rp.path([pr,(xx,dd_-1,zz+1.3)],.05,1.2,5)
        if i%3==0:pr=(xx,dd_-1,zz+1.3)
# the headframe over the shaft, right of the benches
hx,hd=HD;hy=L.h(hx,hd)-.5
def frame(x,d,y,Hh,w0,w1,n):
    f=lambda t:w0+(w1-w0)*t;co=[(-1,-1),(1,-1),(1,1),(-1,1)]
    for a,b_ in co:Wd.rod((x+a*f(0),d+b_*f(0),y),(x+a*f(1),d+b_*f(1),y+Hh),.42,1,8,.34)
    for k in range(n+1):
        t=k/n
        for (a,b_),(e_,g) in zip(co,co[1:]+co[:1]):
            Wd.rod((x+a*f(t),d+b_*f(t),y+Hh*t),(x+e_*f(t),d+g*f(t),y+Hh*t),.26,1,7)
            if k<n:t1=(k+1)/n;Wd.rod((x+a*f(t),d+b_*f(t),y+Hh*t),(x+e_*f(t1),d+g*f(t1),y+Hh*t1),.20,.9,7)
frame(hx,hd,hy,27,4.6,2.2,5);[Wd.rod((hx+13,hd+s*3,hy),(hx+1.8,hd+s*1.6,hy+26),.42,1,8) for s in(-1,1)];Wd.box(TM(hx,hd,hy+27),6.4,6.4,.4,1.2,.05,'x')
for s in(-1.2,1.2):
    Q=TM(hx,hd+s,hy+30);Ir.path([tuple(Q@Vector((2.7*math.cos(a),0,2.7*math.sin(a)))) for a in np.linspace(0,6.283,34)],.20,1,8);[Ir.rod(tuple(Q@Vector((0,0,0))),tuple(Q@Vector((2.7*math.cos(a),0,2.7*math.sin(a)))),.08,1,5) for a in np.arange(8)*.785];[Wd.box(Q@Tr(u,s*.6,-3),.4,.3,3.2,1,.04) for u in(-.9,.9)]
rope_((hx+2.7,hd+1.2,hy+30),(hx+18,hd+4,hy+3),0,.07,.4,Ir);rope_((hx-2.6,hd-1.2,hy+30),(hx-2.6,hd-1.2,hy+2),0,.07,.4,Ir)
def shed(x,d,y,w,dp,h,rh,rot=0,rc=(.36,.13,.065)):
    M=TM(x,d,y,rot);nb=int(w/.6)
    for sg in(-1,1):
        for i in range(nb):Wd.box(M@Tr(-w/2+(i+.5)*w/nb,sg*dp/2,0),w/nb*.93,.16,h,c(.7,1.1),.03)
        for i in range(int(dp/.6)):u=-dp/2+(i+.5)*.6;Wd.box(M@Tr(sg*w/2,u,0),.16,.56,h+rh*(1-abs(u)/(dp/2)),c(.7,1.1),.03)
        sl=math.hypot(dp/2+.8,rh*(dp/2+.8)/(dp/2));an=math.atan2(rh,dp/2)
        for i in range(int((w+1.6)/1.0)):K.B('tin').box(M@Tr(-w/2-.8+(i+.5)*1.0,0,h+rh+.12)@Rx(-sg*an if sg>0 else an)@Tr(0,sg*sl/2,0),.97,sl,.09,tuple(np.array(rc)*c(.8,1.2)),.02,'y')
    Dk.box(M@Tr(w*.12,-dp/2-.05,0),2.6,.2,h*.8,.6,.03);[K.B('win').box(M@Tr(u*w,-dp/2-.06,h*.40),1.3,.12,1.3,1,.02) for u in(-.33,.38)]
K.m['tin']=rustm('tin',(1,1,1),.55,.55);K.m['win']=glow('win',(1,.58,.22),2.2)
shed(hx+17,hd+4,L.h(hx+17,hd+4)-.8,11,8,5.4,3.4,.12);shed(hx+2,hd-9,L.h(hx+2,hd-9)-.6,8,6,4.2,2.6,-.1)
# the water wheel and its flume, left
wx,wd=WH;wy=L.h(wx,wd);Rw=8.;Q=TM(wx,wd,wy+Rw+1.0,.12)
for s in(-1.3,1.3):
    for r_ in(Rw,Rw*.82):Wd.path([tuple(Q@Vector((r_*math.cos(a),s,r_*math.sin(a)))) for a in np.linspace(0,6.283,44)],.24,1,6)
    [Wd.rod(tuple(Q@Vector((0,s,0))),tuple(Q@Vector((Rw*math.cos(a),s,Rw*math.sin(a)))),.20,1,6) for a in np.arange(10)*.628]
for i in range(30):Wd.box(Q@Ry(i*.2094)@Tr(0,0,Rw*.91),.12,2.7,Rw*.17,c(.7,1.1),.02,'y',True)
Ir.rod(tuple(Q@Vector((0,-3,0))),tuple(Q@Vector((0,3,0))),.45,1,12);[(Wd.rod((wx+u,wd+s*3,wy-1),(wx,wd+s*2.6,wy+Rw+1.5),.45,1,8)) for s in(-1,1) for u in(-5,5)];shed(wx+3,wd+9,L.h(wx+3,wd+9)-1,11,8,6,3.6,.08)
fl0=Vector((fx+1.5,168,L.h(fx,168)+3));fl1=Vector((wx-.5,wd+.2,wy+2*Rw+2.6));fl0.z=max(fl0.z,fl1.z+4);m=26
for i in range(m):
    a,b_=fl0.lerp(fl1,i/m),fl0.lerp(fl1,(i+1)/m);mm=(a+b_)/2;v=(b_-a);M=Tr(*mm)@v.to_track_quat('X','Z').to_matrix().to_4x4();l=v.length;Wd.box(M,l*1.01,1.9,.14,c(),.02,'x');[Wd.box(M@Tr(0,s*.95,0),l*1.01,.14,1.0,c(),.02,'x') for s in(-1,1)];K.B('wat').box(M@Tr(0,0,.5),l*1.02,1.7,.12,1,.01,'x')
    if i%3==1:g=L.h(mm.x,mm.y);[(Wd.rod((mm.x+s*2.2,mm.y,g-1),(mm.x+s*.8,mm.y,mm.z),.24,1,7)) for s in(-1,1)];[Wd.rod((mm.x-1.6,mm.y,g+(mm.z-g)*t),(mm.x+1.6,mm.y,g+(mm.z-g)*t),.14,1,6) for t in(.35,.7)]
K.m['wat']=WHW;pl=BX();V=[]
for j in range(20):t=j/19;[V.append((fl1.x+u*.8,fl1.y-.4-2.6*t+.1*math.sin(i*3+j),fl1.z+.4-Rw*1.1*t**1.7)) for i,u in enumerate(np.linspace(-1,1,6))]
pl.raw(V,[[j*6+i,j*6+i+1,(j+1)*6+i+1,(j+1)*6+i] for j in range(19) for i in range(5)]);pl.obj('pour',WHW,80)
# the ropeway: ore buckets coming down across the gorge to your side
A_,B_=(hx-3,hd-3,hy+25),(15.5,3.5,7.4);sagp=lambda t:Vector(A_).lerp(Vector(B_),t)-Vector((0,0,4*7*t*(1-t)))
Ir.path([tuple(sagp(t)) for t in np.linspace(0,1,50)],.055,.6,5)
for t in(.16,.40,.62,.80):
    v=sagp(t);r=.95;Ir.rod(tuple(v),tuple(v-Vector((0,0,1.5))),.05,1,5);Ir.lathe(Tr(*(v-Vector((0,0,3.2)))),[(.001,0),(r*.6,0),(r,1.4),(r*1.05,1.45),(r*.9,1.45),(r*.8,1.1)],20,1.2);Ir.path([tuple(v+Vector((r*math.cos(a),0,-1.8+.5*math.sin(a)))) for a in np.linspace(0,math.pi,8)],.05,1,5);[K.rock(Tr(v.x+rg.uniform(-.4,.4),v.y+rg.uniform(-.4,.4),v.z-1.75),(.7,)*3,'stone',True) for _ in range(5)]
# ---- your ledge: the mouth of your own adit
X_,Y_=np.meshgrid(np.linspace(-13,13,300),np.linspace(-9,3.6,170),indexing='ij');fl=ss(1.0,2.2,np.hypot(np.maximum(0,np.abs(X_)-.2),np.maximum(0,np.abs(Y_+.1)-.2)));Z=fl*(.045*vnoise(X_,Y_,2.0,91,4)+.02*vnoise(X_,Y_,.5,92,3))-.004-3*ss(0,1,np.maximum(0,Y_-2.7-.35*vnoise(X_,X_*0,2.5,90,3))/.8);Z=np.where(fl<.02,-.003,Z)
n=N('floor');p=n.pos();tx=n.img(TEX+'rocky_trail_d.jpg',p,1/2.6);tb=n.img(TEX+'gravelly_sand_d.jpg',p,1/2.2);cc=hsv(n,n.mix(n.ramp(n.noise(.5,4,p),.4,.6),tx,tb),.5,.8,.85);cc=n.mix(ao(n,.5),n.mix(1,cc,(.4,.36,.33),'MULTIPLY'),cc);FM=n.bsdf(cc,.92,bump=bw(n,tx),bs=.9,bd=.05);gridmesh('ledge',X_,Y_,Z,FM)
for s in(-1,1): # square-set timbers, a lantern on each
    Wd.box(TM(s*4.62,1.55,-.1),.52,.52,4.5,c(.9,1.1),.05);Wd.box(TM(s*4.62,-3.2,-.1),.52,.52,4.5,c(.9,1.1),.05);Wd.box(TM(s*4.62,1.55,.05),.78,.78,.22,.8,.04);lantern(TM(s*4.05,1.45,3.62),1.15,28)
    Wd.box(Tr(s*4.30,1.50,3.55)@Ry(-s*.78),.26,.24,1.15,1,.03,'z',True);[Dk.box(TM(s*4.95,-3.3+j*.62,.1+K.rg.uniform(0,.05)),.10,.58,4.3,c(.8,1.2),.02) for j in range(8)]
    Dk.box(TM(s*4.2,1.45,3.60),.9,.09,.09,1,.02,'x')
Wd.box(TM(0,1.55,4.18),10.4,.56,.54,1,.05,'x')
[Wd.box(TM(-5+i*.52,-.8,4.72),.50,5.2,.10,c(.7,1),.02,'y') for i in range(20)]
for s,xx in((-1,-3.63),(1,-2.77)): # rails with a loaded cart
    Ir.box(TM(xx,-1.6,.12),.07,8.6,.10,1.4,.015,'y');Ir.box(TM(xx,-1.6,.09),.13,8.6,.03,1,.01,'y')
[Wd.box(TM(-3.2+K.rg.uniform(-.04,.04),-5+j*.66,.0),1.55,.24,.10,c(.6,1),.025,'x') for j in range(12)]
K.piece({'m':'cart','size':[4,2.25,3.25]},TM(-3.2,1.05,.60,math.pi/2,.335),1)
[Wd.box(TM(-4.3+i*.955,2.55+K.rg.uniform(-.03,.03),.0),.93,.28,.26,c(.8,1.1),.04,'x') for i in range(10)]
K.piece({'m':'crate','size':[2.8,2.8,2.8]},TM(3.50,.95,.46,.22,.33),1);K.piece({'m':'crate','size':[2.8,2.8,2.8]},TM(4.05,.10,.37,-.3,.265),1);K.piece({'m':'crate','size':[2.8,2.6,2.8]},TM(3.50,.98,1.24,-.15,.24),1);K.piece({'m':'keg','size':[2.5,3.6,2.5]},TM(2.62,1.45,.45,.2,.25),1)
[Rp.path([(2.35+(.23+.035*(j%2))*math.cos(a),.35+(.23+.035*(j%2))*math.sin(a),.04+.055*j) for a in np.linspace(0,6.283,26)],.028,1.2,7) for j in range(5)]
def tool(a,b_,kind):
    a,b_=Vector(a),Vector(b_);Wd.rod(tuple(a),tuple(b_),.024,1.3,8);u=(b_-a).normalized();sd=Vector((1,0,0)).cross(u).cross(u).normalized()
    if kind=='pick':Ir.path([tuple(b_-u*(.06+.22*t*t)+Vector((t*.42,0,0))) for t in np.linspace(-1,1,11)],.028,1.6,6)
    else:M=Tr(*(b_))@u.to_track_quat('Z','Y').to_matrix().to_4x4();Ir.box(M,.24,.03,.32,1.6,.01)
tool((3.05,1.70,.02),(3.0,2.2,1.15),'pick');tool((4.05,1.0,.03),(4.42,1.28,1.35),'pick');tool((-4.0,1.9,.02),(-4.35,1.75,1.20),'shovel');tool((-2.2,2.2,.02),(-2.05,2.5,.95),'pick')
for i in range(46):s=-1 if i%2 else 1;q_=rg.uniform(.04,.17);xx=s*rg.uniform(1.2,4.4);yy_=rg.uniform(1.7,2.45) if i%3 else rg.uniform(-1.2,1.6);K.rock(Tr(xx,yy_,q_*.3),(q_*2,)*3,'stone',True)
hitmat();K.done();clock('props')
sv=(-.74,-.50,.56);sun(sv,(1,.90,.74),4.3,.7);world(TEX+'kloofendal_48d_partly_cloudy_puresky.exr',float(os.environ.get('ROT','40')),(1,1,1),.80);json.dump({'sun':sv},open(OUT+'mine_l.json','w'));shoot(J,'mine')
