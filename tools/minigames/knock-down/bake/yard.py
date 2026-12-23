from scene import *
# The Demolition yard. One long block of flats is coming down from the front to the back, a storey deeper each time: every pad is
# the floor the machines have reached, and behind the last of them the rooms still stand open.
sc=reset();L=Land('yard');J=L.J;P=L.pads;LOT=-14.
HE=[(-92,150,30,9),(88,100,26,7),(-66,64,20,5),(64,46,16,4),(52,128,15,6),(-52,122,16,6),(-48,168,20,8),(58,170,22,9),(-46,92,11,3.4),(50,84,10,3)]
def fn(x,d):
    y=LOT+.35*vnoise(x,d,26,3,3)+.10*vnoise(x,d,4,4,3)
    for a,b_,r,h in HE:y=y+h*np.maximum(0,1-np.hypot(x-a,d-b_)/r*(1+.12*vnoise(x,d,9,5,3)))**1.4*(1+.12*vnoise(x,d,3.5,6,3))
    for p in P:
        e=np.hypot(np.maximum(0,np.abs(x-p['x'])-p['hw']+3),np.maximum(0,np.abs(d-p['d'])-p['hd']+2));y=np.maximum(y,LOT+np.minimum(2.6,(p['y']-LOT)*.45)*np.maximum(0,1-e/7)**1.3*(1+.25*vnoise(x,d,4,8,3)))
    return y
L.fn=fn
_gx,_gd=np.meshgrid(np.arange(-150,150.1,.5),np.arange(10,330,.5));_gy=fn(_gx.ravel(),_gd.ravel()).reshape(_gx.shape)
def gy_(x,d):return float(_gy[min(max(int(round((d-10)*2)),0),_gy.shape[0]-1),min(max(int(round((x+150)*2)),0),_gy.shape[1]-1)])
n=N('land');p=n.pos();X,D,Y=sep(n,p);a=n.img(TEX+'gravelly_sand_d.jpg',p,1/5);b_=n.img(TEX+'gravel_floor_02_d.jpg',p,1/4);mid=n.noise(.14,6,p);c=hsv(n,n.mix(n.ramp(mid,.40,.62),a,b_),.5,.75,.95);c=n.mix(.35,c,(.30,.235,.17))
u=n.math('ADD',X,n.math('ADD',n.math('MULTIPLY',D,-.32),n.math('MULTIPLY',n.noise(.025,2,p),26)));tr=n.math('ABSOLUTE',n.math('SUBTRACT',n.math('PINGPONG',u,17),8));tk=n.math('SUBTRACT',1,n.ramp(n.math('ABSOLUTE',n.math('SUBTRACT',tr,1.5)),.35,.75));lug=n.ramp(n.math('SINE',n.math('MULTIPLY',D,9)),-.2,.2);c=n.mix(n.math('MULTIPLY',tk,.55),c,n.mix(lug,(.10,.075,.055),(.19,.145,.105)))
gy=n.ramp(Y,LOT+1.3,LOT+2.6);c=n.mix(gy,c,n.mix(n.noise(.8,6,p),(.22,.205,.185),(.44,.42,.385)));pud=n.math('MULTIPLY',n.ramp(n.noise(.045,5,p,.6),.605,.625),n.math('SUBTRACT',1,n.ramp(Y,LOT+.1,LOT+.5)));c=n.mix(pud,c,(.055,.045,.036));fl=n.math('SUBTRACT',1,pud);GM=n.bsdf(c,n.mix(pud,(.9,)*3,(.05,)*3),bump=n.math('MULTIPLY',n.math('ADD',bw(n,b_),n.math('ADD',n.noise(1.2,6,p),n.math('MULTIPLY',tk,-.5))),fl),bs=.8,bd=.3)
R_=(500,500) if LO else (1100,1100);polar('near',L,GM,16,335,*R_,60);polar('far',L,GM,330,2600,100,200,64);clock('land')
K=Kit('yard');K.who=[];Cn,Ck,Dk,St,Sk,Rb,Ir,Gs,Tb,Pt=[K.B(k) for k in('wood','rot','dark','stone','skip','rebar','iron','gas','timber','paint')];c=K.c;rg=np.random.default_rng(9)
# ---- rubble: lumps of broken concrete with their steel, brick, in the heaps
CM=K.m['rot'];n=N('lump');pp=n.n('TexCoord').outputs['Object'];oi=n.n('ObjectInfo');CM=n.bsdf(n.mix(n.ramp(oi.outputs['Random'],.70,.72),n.mix(n.noise(1.6,5,pp),(.12,.112,.10),(.29,.275,.25)),(.17,.060,.036)),.93,bump=n.noise(5,6,pp),bs=.6,bd=.1);rs=[rockm(i,CM,3,8,.35,.75,.04) for i in range(6)];hide(rs);k=0
for (a,b_,r,h) in HE+[(p_['x']+s*(p_['hw']+1),p_['d']+q,7,2) for p_ in P for s in(-1,1) for q in(-6,0,6)]+[(p_['x']+q,p_['d']-p_['hd']+1,6,2) for p_ in P for q in range(-32,33,8)]:
    for _ in range(int(r*(7 if r>8 else 6))):
        t=rg.random()**.7*r*1.05;an=rg.uniform(0,6.28);x,d=a+t*math.cos(an),b_+t*math.sin(an);q=rg.uniform(.25,1.0)**2*1.9+.2;y=gy_(x,d);o=rs[k%6][0];k+=1;u=instance(o,(x,d,y+.1*q),0,(q*1.4,q,q*.55));u.rotation_euler=(rg.uniform(-.6,.6),rg.uniform(-.6,.6),an*3)
        if k%7==0:Rb.path([(x,d,y),(x+rg.uniform(-1,1),d+rg.uniform(-1,1),y+rg.uniform(.6,1.8)),(x+rg.uniform(-2,2),d+rg.uniform(-2,2),y+rg.uniform(.8,2.4))],.05,1,5)
        if k%23==0:Cn.box(Tr(x,d,y+.5)@Rx(rg.uniform(-.7,.7))@Ry(rg.uniform(-.7,.7))@Rz(an),rg.uniform(2,5),rg.uniform(1.5,3),.42,c(),.06,'x')
clock('rubble')
def haz(M,w,h,n_=None): # hazard boards
    m=n_ or int(w/1.1);Pt.box(M,w,.10,h,(.80,.50,.015),.01,'x')
    for i in range(m):u=-w/2+(i+.25)*w/m;q=w/m*.5;Pt.raw([tuple(M@Vector(v)) for v in((u,-.056,0),(u+q,-.056,0),(u+q+h*.8,-.056,h),(u+h*.8,-.056,h))] if u+q+h*.8<w/2 else [tuple(M@Vector(v)) for v in((u,-.056,0),(min(w/2,u+q),-.056,0),(w/2,-.056,h),(min(w/2,u+h*.8),-.056,h))],[[0,1,2,3]],(.022,.022,.024))
# ---- the pads: what is left of each floor, on its columns
for p_ in P:
    x0,x1,d0,d1,yp=p_['x']-p_['hw'],p_['x']+p_['hw'],p_['d']-p_['hd'],p_['d']+p_['hd'],p_['y'];pr=(x0+x1)/2;nb=12
    for i in range(nb):
        for j in range(3):q=c(.94,1.05);Cn.box(TM(x0+(i+.5)*72/nb,d0+(j+.5)*6,yp-.62),72/nb-.03,5.97,.62,q,.05,'x')
    for w_ in(d0+.9,d0+9,d1-.9):Cn.box(TM(pr,w_,yp-1.75),72,.9,1.2,.95,.07,'x')
    for i in range(nb+1):Cn.box(TM(x0+.6+i*(70.8)/nb,p_['d'],yp-1.55),.55,17.6,1.0,.9,.05,'y')
    H=yp-1.7-LOT
    for i in range(7):
        for w_ in(d0+.9,d0+9,d1-.9):(Cn if (i*3+int(w_))%4 else Ck).box(TM(x0+1.4+i*(69.2/6),w_,LOT-1),1.35,1.35,H+1.05,c(.8,1.05),.08);Cn.box(TM(x0+1.4+i*(69.2/6),w_,yp-2.35),2.1,2.1,.65,c(.85,1),.2)
    for i in range(6): # walls left between some of the columns
        if (i*5+p_['n'])%3==0:
            u=x0+1.4+i*(69.2/6);ww=69.2/6-1.35;hh=H*K.rg.uniform(.45,.9);nx=9
            for q in range(nx):K.B('brick').box(TM(u+.7+(q+.5)*ww/nx,d0+1.0,LOT-.5),ww/nx*.995,.35,hh*(.7+.3*math.sin(q*1.7+i))+.5,c(.85,1.1),.03,'z')
    haz(TM(pr,d0-.07,yp-.66),72,.62,64)
    for i in range(46): # torn steel along the ends and here and there on the front
        s=-1 if i%2 else 1;xx,dd=(x0 if s<0 else x1),rg.uniform(d0,d1);l=rg.uniform(.6,2.6);Rb.path([(xx-s*.2,dd,yp-.35),(xx+s*l*.6,dd+rg.uniform(-.2,.2),yp-.35+rg.uniform(-.1,.2)),(xx+s*l,dd+rg.uniform(-.5,.5),yp-.35+rg.uniform(-1.4,.5))],.055,1,5)
    for i in range(26):x,d=rg.uniform(x0+1,x1-1),rg.choice([rg.uniform(d0+.3,d0+1.6),rg.uniform(d1-1.6,d1)]);q=rg.uniform(.08,.35);u=instance(rs[i%6][0],(x,d,yp+.03),rg.uniform(0,6),(q*1.4,q,q*.6))
    for xx in(x0+.8,x1-.8): # a beacon lamp on a barrier post
        Ir.rod((xx,d0+.6,yp),(xx,d0+.6,yp+2.6),.09,2,8);Pt.lathe(TM(xx,d0+.6,yp+2.6),[(.20,0),(.24,.1),(.24,.5),(.12,.68),(.001,.7)],12,(.95,.38,.02))
    _s=rgs(K,rg)
    if P.index(p_) in IDLE:
        M=TM(p_['x']-4,p_['d'],yp,.05);[Tb.box(M@Tr(u,0,0),.35,3.4,.22,1,.03,'y') for u in(-2,0,2)];[Tb.box(M@Tr(0,-1.5+i*.6,.22),5,.5,.10,c(),.02,'x') for i in range(6)];[Cn.box(M@Tr(-1.5+i*1.5,-.75+j*1.5,.33+k_*.95),1.44,1.42,.92,c(1,1.25),.05,'x') for i in range(3) for j in range(2) for k_ in range(2 if i<2 else 1)]
        [Tb.box(TM(p_['x']+5,p_['d'],yp+i*.26,.2+.05*i),3.4,1.8,.22,(1.4,1.3,1.0),.02,'x') for i in range(3)];K.piece({'m':'keg','size':[2.5,2.7,2.5]},TM(p_['x']+9.5,p_['d']+2,yp+1.35),1)
        Ir.rod((p_['x']+12,p_['d'],yp),(p_['x']+12,p_['d'],yp+7),.10,2,8);nx=10;V=[]
        for i in range(nx+1):t=i/nx;[V.append((p_['x']+12.1+t*2.9,p_['d']+.28*math.sin(t*6+yp)*t,yp+6.9-z*1.6-.25*t*t)) for z in(0,1)]
        K.B('cloth').raw(V,[[2*i,2*i+1,2*i+3,2*i+2] for i in range(nx)],(.80,.22,.012))
    rgb(K,rg,_s)
K.m['brick']=texmat('brickm','red_brick_03',1/3.2,.9,1.1,rough=.92,bs=.6);K.m['cloth']=vcmat('flagc',.85)
# ---- the block still standing: open rooms, each with its own paper, floors hanging where the claw has been
PAP=[(.42,.17,.12),(.16,.30,.33),(.50,.40,.20),(.30,.36,.24),(.46,.42,.36),(.22,.24,.38),(.48,.28,.22),(.58,.54,.46)];D0=212;BW=9.;FH=6.4;tops=[2,3,3,4,3,5,6,8,9,9,8,9,8,6,5,4,3];x00=-76
for i,tp in enumerate(tops):
    xa=x00+i*BW;nt=max(tp,tops[i-1] if i else 0)
    for w_ in(0,11,22):Cn.box(TM(xa,D0+w_,LOT-1),.9,.9,nt*FH+1+rg.uniform(-2,1.5),c(.75,1),.06)
    for q in range(3):Rb.path([(xa+rg.uniform(-.3,.3),D0+rg.uniform(-.3,.3),LOT+nt*FH-1),(xa+rg.uniform(-.8,.8),D0+rg.uniform(-.8,.8),LOT+nt*FH+rg.uniform(1,2.6))],.07,1,5)
    for f in range(tp+1):
        y=LOT+f*FH;edge=rg.uniform(0,2.4) if f<tp else rg.uniform(2,9)
        if f and not(f==tp and rg.random()<.25):
            m=7;broken=f>=tp-1 and rg.random()<.45
            for q in range(m):
                e=edge+rg.uniform(-.6,.6);M=TM(xa+(q+.5)*BW/m,D0+e,y-.45)
                if broken:M=M@Rx(-.35-.12*(q%3)) if q%4 else M
                Cn.box(M@Tr(0,(22.5-e)/2 if not broken else 5,0),BW/m*.99,(22.5-e) if not broken else 10,.45,c(.85,1.05),.03,'x')
                if q%2==0:Rb.path([tuple(M@Vector((0,.1,.2))),tuple(M@Vector((.1,-rg.uniform(.5,1.6),.1))),tuple(M@Vector((.2,-rg.uniform(1,2.4),-rg.uniform(.1,1.6))))],.05,1,5)
        if f<tp:
            pc=PAP[int(rg.integers(8))];W_=K.B('paper');bk=D0+rg.choice([7.5,11,11]);pc2=PAP[int(rg.integers(8))]
            W_.box(TM(xa+BW/2,bk,y),BW-.8,.25,FH-.45,pc,.02,'z');W_.box(TM(xa+BW/2,bk-.16,y),BW-.8,.1,.35,(.6,.57,.5),.01,'x');dx=rg.uniform(-2.2,2.2);K.B('hole').box(TM(xa+BW/2+dx,bk-.16,y),1.7,.1,3.9,(.05,.045,.04),.01);[W_.box(TM(xa+BW/2+dx+s*.95,bk-.2,y),.2,.12,4.05,(.62,.58,.50),.01) for s in(-1,1)]
            if rg.random()<.85:W_.box(TM(xa,D0+5.5,y),.22,10.6,FH-.45,pc if rg.random()<.5 else pc2,.02,'z')
            if rg.random()<.5:W_.box(TM(xa+rg.uniform(2,6),bk-1.2,y),2.2,1.0,1.1,PAP[int(rg.integers(8))],.12,'x')
            if rg.random()<.35:W_.box(TM(xa+rg.uniform(2,6.5),bk-.4,y+1.9),1.3,.12,1.6,(.75,.72,.62),.02)
            if rg.random()<.3:q=TM(xa+rg.uniform(2,7),D0+edge+rg.uniform(1,2),y,rg.uniform(-.4,.4));W_.box(q,1.0,2.2,.75,(.80,.80,.78),.18,'y')
K.m['paper']=texmat('paperm','plastered_wall',1/3,.4,2.6,(1,1,1),.55,.9,.3,.03);K.m['hole']=vcmat('hole',1)
for f in range(1,9):[K.B('brick').box(TM(x00+(8+i)*BW+BW/2,D0+22.7,LOT+(f-1)*FH),BW,.4,FH,c(.85,1.1),.02,'z') for i in range(5) if f<=tops[8+i]]
clock('block')
# ---- machines
def lattice(bt,A_,B_,w,nseg,r,col=(1,1,1),up=(0,0,1),taper=1.):
    A_,B_=Vector(A_),Vector(B_);t=(B_-A_).normalized();u=t.cross(Vector(up)).normalized();v=u.cross(t);cs=[(-1,-1),(1,-1),(1,1),(-1,1)];pt=lambda k,q:A_.lerp(B_,k/nseg)+(u*cs[q][0]+v*cs[q][1])*w/2*(1+(taper-1)*k/nseg)
    for q in range(4):bt.rod(tuple(pt(0,q)),tuple(pt(nseg,q)),r,col,6)
    for k in range(nseg):
        for q in range(4):a,b_=(q,(q+1)%4) if k%2 else ((q+1)%4,q);bt.rod(tuple(pt(k,a)),tuple(pt(k+1,b_)),r*.55,col,4,None,False);bt.rod(tuple(pt(k,q)),tuple(pt(k,(q+1)%4)),r*.5,col,4,None,False)
cx,cd,ch=-62,186,64;lattice(Sk,(cx,cd,LOT),(cx,cd,LOT+ch),3.0,22,.22);Cn.box(TM(cx,cd,LOT-1),9,9,2.6,1,.2);y=LOT+ch;Sk.lathe(TM(cx,cd,y),[(2.0,0),(2.0,1.2),(1.4,1.6)],16);lattice(Sk,(cx-3,cd-1,y+2.8),(cx+78,cd-24,y+2.8),1.9,34,.15,taper=.75);lattice(Sk,(cx+2,cd+.6,y+2.8),(cx-22,cd+7.4,y+2.8),1.9,10,.15);lattice(Sk,(cx,cd,y+1.6),(cx,cd,y+13),1.8,5,.16,taper=.4)
[Dk.box(TM(cx-19+i*2.2,cd+6.6-i*.6,y-1.6,-.28),1.9,2.6,4.4,.9,.1) for i in range(3)];[Ir.rod((cx,cd,y+13),q,.07,2,5) for q in((cx+50,cd-16,y+3.6),(cx+26,cd-8.4,y+3.6),(cx-19,cd+6.6,y+3.6))]
Pt.box(TM(cx+2.6,cd-2.6,y-.9,-.28),2.6,2.6,3.2,(.82,.80,.74),.12);K.B('glasst').box(TM(cx+2.3,cd-3.9,y+.2,-.28),2.3,.2,1.7,(.03,.05,.07),.02)
f_=.185;bx,bd=cx+81*f_-3,cd-23*f_-1;Ir.rod((bx,bd,y+1.6),(bx,bd,y-19),.10,1.4,6);Ir.sph(Tr(bx,bd,y-27),3.6,1.6,34,22);Ir.lathe(Tr(bx,bd,y-20),[(.8,0),(.8,1.1),(.3,1.4),(.001,1.4)],12);Ir.path([(bx+.6*math.cos(a),bd,y-18.4+.7*math.sin(a)) for a in np.linspace(0,6.283,14)],.18,1.4,7)
def tracks(M,l,w,h=1.1,gap=2.6):
    for s in(-1,1):
        P_=[(l/2*math.cos(a)*1.0+(l*.0),h/2*math.sin(a)) for a in np.linspace(0,6.283,2)];n_=30
        for i in range(n_):
            t=i/n_*(2*(l-h)+math.pi*h);
            if t<l-h:u,z,an=-(l-h)/2+t,h,0
            elif t<l-h+math.pi*h/2:q=(t-(l-h))/(h/2);u,z,an=(l-h)/2+h/2*math.sin(q),h/2+h/2*math.cos(q),q
            elif t<2*(l-h)+math.pi*h/2:u,z,an=(l-h)/2-(t-(l-h)-math.pi*h/2),0,math.pi
            else:q=(t-2*(l-h)-math.pi*h/2)/(h/2);u,z,an=-(l-h)/2-h/2*math.sin(q),h/2-h/2*math.cos(q),math.pi+q
            Ir.box(M@Tr(u,s*gap/2,z)@Ry(an),.38,w,.13,1.2,.03,'y')
        Ir.box(M@Tr(0,s*gap/2,h*.22),l-h*.8,w*.6,h*.56,.8,.05,'x');[Ir.lathe(M@Tr(-(l-h)/2+(l-h)*q/5,s*(gap/2+.02),h/2)@Rx(math.pi/2),[(.001,-w*.36),(h*.36,-w*.36),(h*.36,w*.36),(.001,w*.36)],14,1.3) for q in range(6)]
def digger(M,col,arm=((3.1,4.9),(6.9,2.6)),tool='claw'):
    tracks(M,5.2,.75);Pt.box(M@Tr(-.35,0,1.25),4.2,2.9,.35,col,.06,'x');Pt.box(M@Tr(-1.35,.0,1.6),2.3,2.9,1.45,col,.18,'x');Ir.box(M@Tr(-2.55,0,1.45),.55,2.8,1.5,1.2,.2);Pt.box(M@Tr(.75,-.85,1.6),1.7,1.15,1.9,col,.10);G=K.B('glasst');G.box(M@Tr(1.52,-.85,1.95),.2,1.0,1.4,(.03,.05,.07),.02);[G.box(M@Tr(.8,-.85+s*.55,2.0),1.3,.12,1.25,(.03,.05,.07),.02) for s in(-1,1)];Ir.rod(tuple(M@Vector((-1.6,.8,3))),tuple(M@Vector((-1.6,.8,4))),.09,1,8)
    a,b_,e=Vector((1.1,.25,1.9)),Vector((arm[0][0],.25,arm[0][1])),Vector((arm[1][0],.25,arm[1][1]));k_=(a+b_)/2+Vector((-.45,0,.75))
    for p0,p1,w0,w1 in((a,k_,.62,.80),(k_,b_,.80,.55),(b_+(b_-e).normalized()*.8,e,.62,.36)):v=(p1-p0);Q=M@Tr(*((p0+p1)/2))@v.to_track_quat('X','Y').to_matrix().to_4x4();Pt.box(Q,v.length*1.05,.42,(w0+w1)/2,col,.05,'x',True)
    Ir.rod(tuple(M@(a+Vector((.5,0,-.1)))),tuple(M@(k_+(b_-k_)*.3-Vector((0,0,.3)))),.11,3,8);Ir.rod(tuple(M@(k_+Vector((.2,0,.5)))),tuple(M@(b_+(b_-e).normalized()*.7)),.10,3,8)
    if tool=='claw':[Ir.path([tuple(M@(e+Vector(q))) for q in((0,s*.25,0),(.75*s2,s*.25,-.55),(.62*s2,s*.25,-1.3),(.10*s2,s*.25,-1.75))],.17,1.6,6,.06) for s in(-1,0,1) for s2 in(-1,1)]
    else:Ir.box(M@Tr(e.x,e.y,e.z-1.5),.5,.5,1.6,1.4,.06);Ir.rod(tuple(M@Vector((e.x,e.y,e.z-1.5))),tuple(M@Vector((e.x,e.y,e.z-3))),.14,2,8,.05)
OR=(.80,.24,.012);YL=(.80,.47,.015)
digger(TM(56,103,gy_(56,103)-.1,2.6,1.75),OR);digger(TM(-51,140,gy_(-51,140),.5,1.7),YL,((3.4,5.6),(7.2,4.4)),'pick');digger(TM(40,66,gy_(40,66),2.0,1.5),YL,((3.0,4.2),(5.6,1.6)))
def truck(M,col):
    Ir.box(M@Tr(0,0,.9),7.8,1.0,.35,1,.05,'x');Pt.box(M@Tr(2.9,0,1.0),1.9,2.4,2.3,col,.16);K.B('glasst').box(M@Tr(3.72,0,2.0),.3,2.1,1.0,(.03,.05,.07),.03);Pt.box(M@Tr(3.8,0,.7),.35,2.5,.6,(.10,.10,.11),.05)
    B_=M@Tr(-1.1,0,1.35);[Pt.box(B_@Tr(0,s*1.25,0),5.6,.14,1.6,YL,.03,'x') for s in(-1,1)];Pt.box(B_@Tr(2.75,0,0),.14,2.5,2.1,YL,.03);Pt.box(B_,5.6,2.5,.16,YL,.02,'x');[Pt.box(B_@Tr(-2.4+i*.95,s*1.34,.1),.14,.08,1.4,YL,.02) for i in range(6) for s in(-1,1)]
    for x in(2.7,-1.4,-2.7):
        for s in(-1,1):Ir.lathe(M@Tr(x,s*1.05,.55)@Rx(math.pi/2),[(.001,-.2),(.30,-.2),(.55,-.17),(.58,-.05),(.58,.05),(.55,.17),(.30,.2),(.001,.2)],22,.8)
    for i in range(34):q=rg.uniform(.3,.8);v=B_@Vector((rg.uniform(-2.3,2.3),rg.uniform(-.95,.95),1.2+.6*rg.random()));instance(rs[i%6][0],tuple(v),rg.uniform(0,6),(q,q*.8,q*.6))
truck(TM(-49,78,gy_(-49,78),.35,1.6),(.55,.04,.03));truck(TM(66,146,gy_(66,146),2.5,1.6),(.06,.16,.34))
def cabin(x,d,rot,col,y=LOT,l=12):
    M=TM(x,d,y,rot);Pt.box(M,l,4.6,4.6,col,.06,'x');[Pt.box(M@Tr(-l/2+.4+i*(l-.8)/11,s*2.33,.2),.20,.08,4.2,tuple(np.array(col)*.85),.02) for i in range(12) for s in(-1,1)];[K.B('glasst').box(M@Tr(u,-2.36,1.7),1.9,.12,1.6,(.05,.07,.09),.02) for u in(-l*.3,l*.05)];Pt.box(M@Tr(l*.33,-2.36,.1),1.6,.1,3.7,(.70,.68,.62),.02)
cabin(-84,112,.12,(.10,.27,.18));cabin(-84,112,.12,(.70,.66,.56),LOT+4.7);cabin(-97,104,.3,(.62,.58,.50));cabin(92,132,-.2,(.05,.16,.36));cabin(92,132,-.2,(.62,.16,.05),LOT+4.7)
for x,d,r in((-38,60,.4),(33,52,-.5),(-56,106,1.0),(49,118,.2)):
    y=gy_(x,d);M=TM(x,d,y,r);h=2.6;V=[(-3.2,-1.3,0),(3.2,-1.3,0),(3.2,1.3,0),(-3.2,1.3,0),(-4.6,-1.7,h),(4.6,-1.7,h),(4.6,1.7,h),(-4.6,1.7,h)];Sk.raw([tuple(M@Vector(v)) for v in V],[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]);[Sk.box(M@Tr(u,s*1.6,.4)@Rx(-s*.16),.2,.16,2.2,.8,.02) for u in(-2.4,0,2.4) for s in(-1,1)]
    for i in range(26):q=rg.uniform(.4,1.0);v=M@Vector((rg.uniform(-3.4,3.4),rg.uniform(-1.1,1.1),h-.5+.5*rg.random()));instance(rs[i%6][0],tuple(v),rg.uniform(0,6),(q,q*.8,q*.6))
for x,d in((-40,146),(46,150)): # light masts
    y=gy_(x,d);lattice(Ir,(x,d,y),(x,d,y+20),.9,12,.07,3);[(Pt.box(TM(x+u,d-.5,y+20+z,0)@Rx(.4),1.5,.35,1.1,(.20,.20,.21),.05),K.B('lampw').box(TM(x+u,d-.72,y+20.1+z,0)@Rx(.4),1.3,.08,.9,1,.02)) for u in(-1.7,0,1.7) for z in(0,1.5)]
K.m['lampw']=glow('lampw',(1,.93,.78),2.5);K.m['glasst']=vcmat('glasst',.08,0,0,0)
haz(TM(0,286,LOT+6.3),560,1.2,200);[Pt.box(TM(-280+i*4,286.3,LOT),3.96,.2,6.3,(.035*q,.13*q,.27*q),.02) for i in range(140) for q in [c(.8,1.1)]]
clock('machines')
# ---- the city behind, in the dust
def citym(name,a,g,bw_,bh):
    n=N(name);p=n.pos();X,D,Y=sep(n,p);cv=n.n('CombineXYZ');n.l(n.math('ADD',X,D),cv.inputs[0]);n.l(Y,cv.inputs[1]);t=n.n('TexBrick');t.offset=0;t.inputs['Scale'].default_value=1;t.inputs['Brick Width'].default_value=bw_;t.inputs['Row Height'].default_value=bh;t.inputs['Mortar Size'].default_value=.62;t.inputs['Color1'].default_value=(*g,1);t.inputs['Color2'].default_value=(*[q*2.4 for q in g],1);t.inputs['Mortar'].default_value=(*a,1);n.l(cv.outputs[0],t.inputs['Vector']);return n.bsdf(t.outputs[0],n.mix(t.outputs['Fac'],(.15,)*3,(.85,)*3))
CT=[citym('c0',(.20,.18,.155),(.045,.06,.08),4,3.4),citym('c1',(.17,.085,.06),(.05,.055,.06),3.4,3.6),citym('c2',(.08,.105,.14),(.05,.075,.10),2.6,3.8),citym('c3',(.26,.24,.21),(.05,.06,.07),5,3.3)];cb=[BX() for _ in CT]
for i in range(150):
    d=rg.uniform(360,1500);x=rg.uniform(-1,1)*(d*.85);h=(26+rg.random()**2.2*150)*(.6+d/1800)*(1.0+.5*math.exp(-((x/d+.25)/.16)**2));w=rg.uniform(22,52);q=cb[i%4];q.box(TM(x,d,LOT,rg.uniform(-.06,.06)),w,w*rg.uniform(.7,1.1),h,1,.3);
    if rg.random()<.6:q.box(TM(x+rg.uniform(-.2,.2)*w,d,LOT+h),w*.5,w*.5,h*rg.uniform(.05,.22)+3,1,.3)
    if rg.random()<.2:Ir.rod((x,d,LOT+h),(x,d,LOT+h+rg.uniform(14,34)),.5,3,5,.15)
[q.obj('city%d'%i,m) for i,(q,m) in enumerate(zip(cb,CT))]
# ---- your deck: planks on steel tube, up the scaffold
SP=(.80,.83,.86);tb_=K.B('tube');co=K.B('coup')
for i in range(48):
    u=-6.8+(i+.5)*13.6/48;q=c(.85,1.45);m=rg.uniform(-3,-.5)
    for a,b_ in((-6.9,m),(m+.015,2.5+rg.uniform(-.04,.05))):Tb.box(TM(u,(a+b_)/2,-.055+rg.uniform(-.004,.004)),.274,b_-a,.055,(q*.62,q*.66,q*.70),.008,'y');[Ir.box(TM(u,e,-.054),.276,.05,.058,2.4,.004,'x') for e in(a+.06,b_-.06)]
def coupler(p,ax='x'):co.box(Tr(*p),.13,.13,.13,1,.02,'z',True);co.rod(tuple(Vector(p)+Vector((.05,-.11,0))),tuple(Vector(p)+Vector((.05,.11,0))),.018,1.4,6)
for s in(-1,1):
    for d in(1.75,-3.0):tb_.rod((s*4.55,d,-14),(s*4.55,d,6.2),.055,SP,14)
    for z in(.55,1.10,4.05):tb_.rod((s*4.55-.09*s,-6,z),(s*4.55-.09*s,2.3,z),.052,SP,12);coupler((s*4.5,1.75,z));coupler((s*4.5,-3,z))
    tb_.rod((s*4.40,1.8,.1),(s*4.40,-2.9,4.0),.05,SP,12);Tb.box(TM(s*4.43,-1.5,0),.045,8,.24,(1.6,1.5,1.3),.006,'y')
    # debris netting behind the tubes, sagging
    U,V_=np.meshgrid(np.linspace(-6,1.75,50),np.linspace(1.12,4.05,24),indexing='ij');gridmesh('net',s*(4.62+.07*np.sin(U*2.1)*np.sin((V_-1.1)*1.05)),U,V_,None);bpy.context.scene.collection.objects[-1]
    for w_,z in((2.42,4.12),):pass
tb_.rod((-6,1.66,4.15),(6,1.66,4.15),.055,SP,14);tb_.rod((-6,1.70,.02),(6,1.70,.02),.05,SP,12);[coupler((s*4.55,1.68,4.15)) for s in(-1,1)];haz(TM(0,2.38,0),9.6,.20,30)
n=N('net');p=n.pos();sx=n.n('TexWave');X,D,Y=sep(n,p);g1=n.math('PINGPONG',D,.03);g2=n.math('PINGPONG',Y,.03);th=n.math('MAXIMUM',n.ramp(g1,.021,.024),n.ramp(g2,.021,.024));t_=n.n('BsdfTransparent');d_=n.n('BsdfDiffuse');d_.inputs[0].default_value=(.85,.23,.02,1);e_=n.n('BsdfTranslucent');e_.inputs[0].default_value=(.85,.25,.02,1);m1=n.n('MixShader');m1.inputs[0].default_value=.5;n.l(d_.outputs[0],m1.inputs[1]);n.l(e_.outputs[0],m1.inputs[2]);m2=n.n('MixShader');n.l(n.math('ADD',.42,n.math('MULTIPLY',th,.5)),m2.inputs[0]);n.l(t_.outputs[0],m2.inputs[1]);n.l(m1.outputs[0],m2.inputs[2]);n.l(m2.outputs[0],n.out.inputs[0])
for o in bpy.data.objects:
    if o.name.startswith('net'):o.data.materials.append(n.m)
K.m['tube']=rustm('tube',(.62,.64,.66),.22,.35,.75);K.m['coup']=rustm('coup',(.30,.29,.27),.5,.5,.7)
def cone(x,y,k_=1.,r=0,fall=0):
    M=TM(x,y,.0,r,k_)
    if fall:M=M@Tr(0,0,.17)@Rx(math.pi/2)
    Ir.box(M,.42,.42,.035,.5,.02);Pt.lathe(M@Tr(0,0,.035),[(.155,0),(.118,.20)],28,(.86,.16,.015));Pt.lathe(M@Tr(0,0,.035),[(.119,.20),(.088,.36)],28,(.86,.85,.80));Pt.lathe(M@Tr(0,0,.035),[(.088,.36),(.030,.68),(.018,.70),(.001,.70)],28,(.86,.16,.015))
cone(-2.35,1.55);cone(2.30,1.62,1,.3);cone(-3.9,1.35,1,.2)
M=TM(3.35,.75,0,-.25);Pt.box(M@Tr(0,0,.04),1.15,.52,.52,(.60,.035,.02),.03,'x');Pt.box(M@Tr(0,0,.56),1.19,.56,.12,(.50,.03,.018),.04,'x');[Ir.box(M@Tr(u,-.285,.44),.10,.05,.16,5,.01) for u in(-.35,.35)];Ir.path([tuple(M@Vector((u,0,.68+.10*math.sin((u+.25)/.5*math.pi)))) for u in np.linspace(-.25,.25,9)],.018,4,7)
def hat(M,col):Pt.lathe(M,[(.165,0),(.17,.012),(.134,.018),(.132,.06),(.114,.105),(.07,.138),(.001,.148)],30,col);Pt.sph(M@Tr(0,-.13,.006),(.12,.10,.010),col,20,6);[Pt.path([tuple(M@Vector((x,.13*math.cos(t),.02+.13*math.sin(t)))) for t in np.linspace(.2,2.9,10)],.010,col,5) for x in(-.045,0,.045)]
hat(M@Tr(-.30,-.02,.68)@Rz(.6),(.84,.50,.015));hat(TM(4.0,-.05,0,1.2,1.25),(.82,.80,.76))
Tb.rod((2.62,.55,.05),(3.05,1.45,1.18),.022,1.6,9);Q=Tr(3.07,1.49,1.22)@Rz(.35)@Ry(math.pi/2);Ir.box(Q,.12,.12,.34,3,.02,'z',True)
M=TM(-3.35,.35,0,.35) # a barrow of brick
V=[(-.30,-.50,.36),(.30,-.50,.36),(.24,.35,.32),(-.24,.35,.32),(-.42,-.66,.72),(.42,-.66,.72),(.36,.70,.72),(-.36,.70,.72)];Gs.raw([tuple(M@Vector(v)) for v in V],[[0,3,2,1],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],(.4,1.6,3));[tb_.path([tuple(M@Vector(v)) for v in((s*.10,.95,.22),(s*.22,.30,.33),(s*.30,-.5,.36),(s*.34,-1.25,.62))],.022,.6,8) for s in(-1,1)];[tb_.rod(tuple(M@Vector((s*.28,-.45,.35))),tuple(M@Vector((s*.30,-.52,.02))),.02,.6,7) for s in(-1,1)]
Ir.lathe(M@Tr(0,.95,.21)@Ry(math.pi/2),[(.001,-.05),(.11,-.04),(.20,-.055),(.215,0),(.20,.055),(.11,.04),(.001,.05)],24,.8)
for i in range(26):K.B('brickl').box(M@Tr(rg.uniform(-.24,.24),rg.uniform(-.42,.42),.44+.30*rg.random()*(1-abs(i-13)/20))@Rz(rg.uniform(0,3))@Rx(rg.uniform(-.5,.5)),.22,.105,.07,(.40*c(.7,1.2),.13*c(.8,1.2),.075),.006,'x')
K.m['brickl']=vcmat('brickl',.92,0,.5,.4)
for i,(x,y,col) in enumerate(((2.75,-.35,(.62,.02,.015)),(2.98,-.22,(.75,.73,.68)))):Pt.lathe(TM(x,y,0),[(.085,0),(.088,.01),(.088,.20),(.082,.21)],22,(.66,.66,.64));Pt.lathe(TM(x,y,0),[(.0895,.04),(.0895,.16)],22,col);Pt.lathe(TM(x,y,.20),[(.078,0),(.001,0)],20,col)
[Gs.path([(-1.75+(.26+.02*(j%3))*math.cos(a),1.35+(.26+.02*(j%3))*.95*math.sin(a),.02+.026*j) for a in np.linspace(0,6.283,26)],.013,(1.3,3.2,.3),6) for j in range(6)]
hitmat();K.done();clock('props')
sv=(-.80,-.44,.42);sun(sv,(1,.88,.70),4.4,1.);world(TEX+''+os.environ.get('SKY','kloofendal_48d_partly_cloudy')+'_puresky.exr',float(os.environ.get('ROT','20')),(.98,1.0,1.0),.80);json.dump({'sun':sv},open(OUT+'yard_l.json','w'));shoot(J,'yard')
