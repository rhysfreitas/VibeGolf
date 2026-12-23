# American houses, drawn the way they are framed: wings with their own roofs, then what is hung on them.
# local frame: x along the street front, y back from it, z up; a front faces -y
from hk import *
GL='glass'
def siding(name,lap=.19,rough=.7,batt=False):
    n=N(name);uv=sep(n,uvn(n));p=n.pos();c=at(n)
    f=n.math('FRACT',n.math('DIVIDE',uv[0] if batt else uv[1],.42 if batt else lap))
    if batt:h=n.math('GREATER_THAN',f,.86);c=n.mix(n.math('MULTIPLY',n.math('MULTIPLY',n.math('GREATER_THAN',f,.76),n.math('LESS_THAN',f,.86)),.5),c,n.mix(1,c,(.45,.45,.47),'MULTIPLY'))
    else:h=n.math('SUBTRACT',1,f);c=n.mix(n.ramp(f,.90,.99),c,n.mix(1,c,(.40,.40,.42),'MULTIPLY'))
    c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.35,5,p),.45,.8),.25),c,n.mix(1,c,(.62,.60,.54),'MULTIPLY'));return n.bsdf(c,rough,bump=h,bs=.7,bd=.03)
def shingle(name):
    n=N(name);uv=uvn(n);b=n.n('TexBrick');b.offset=.5;b.inputs['Scale'].default_value=1;b.inputs['Brick Width'].default_value=.34;b.inputs['Row Height'].default_value=.17;b.inputs['Mortar Size'].default_value=.012;b.inputs['Color1'].default_value=(.62,.62,.62,1);b.inputs['Color2'].default_value=(1.3,1.3,1.3,1);b.inputs['Mortar'].default_value=(.25,.25,.25,1);n.l(uv,b.inputs['Vector']);c=n.mix(1,b.outputs[0],at(n),'MULTIPLY');c=n.mix(n.ramp(n.noise(.5,6,n.pos()),.4,.7),c,n.mix(1,c,(.72,.70,.66),'MULTIPLY'));f=n.math('FRACT',n.math('DIVIDE',sep(n,uv)[1],.17));return n.bsdf(c,.9,bump=n.math('SUBTRACT',1,f),bs=.6,bd=.03)
def pane(name,e): # a window with a room behind it: curtains, a lamp somewhere, dark furniture. col = (how lit, seed, tv)
    n=N(name);u,v,_=sep(n,uvn(n));q=n.n('SeparateColor');n.l(at(n),q.inputs[0]);lit,seed,tv=q.outputs;ce=n.math('ABSOLUTE',n.math('SUBTRACT',u,.5));cur=n.math('GREATER_THAN',ce,n.math('ADD',.30,n.math('MULTIPLY',n.math('SINE',n.math('MULTIPLY',v,3)),.03)));fold=n.math('ADD',.72,n.math('MULTIPLY',n.math('SINE',n.math('MULTIPLY',u,95)),.22))
    lx=n.math('SUBTRACT',u,n.math('ADD',.25,n.math('MULTIPLY',seed,.5)));ly=n.math('SUBTRACT',v,.42);d=n.math('ADD',n.math('MULTIPLY',lx,lx),n.math('MULTIPLY',ly,ly));lamp=n.math('DIVIDE',.05,n.math('ADD',d,.035));wall=n.math('ADD',.35,n.math('MULTIPLY',lamp,.75));fur=n.math('MULTIPLY',n.math('LESS_THAN',v,n.math('ADD',.20,n.math('MULTIPLY',n.noise(3.1,1,n.pos()),.22))),.8);wall=n.math('MULTIPLY',wall,n.math('SUBTRACT',1,fur))
    b=n.mix(cur,n.mix(1,(1,1,1),(1,.55,.20),'MULTIPLY'),(1,.60,.26));I=n.math('MULTIPLY',n.math('MULTIPLY',lit,e),n.mix(cur,(0,0,0),(1,1,1)));vl=n.math('ADD',n.math('MULTIPLY',cur,n.math('MULTIPLY',fold,.75)),n.math('MULTIPLY',n.math('SUBTRACT',1,cur),wall));b=n.mix(tv,b,(.30,.52,1.));m=n.bsdf((.012,.016,.022),.06,emit=b,es=n.math('MULTIPLY',n.math('MULTIPLY',lit,e),vl));return m
class House:
    def __init__(s,B_,M,wall,trim=(.80,.79,.75),roof=(.075,.072,.078),shut=None,rs=0):s.B=B_;s.M=M;s.w=wall;s.t=trim;s.r=roof;s.sh=shut;s.g=np.random.default_rng(rs)
    def mats(s,k):s.k=k;return s
    def wing(s,x,y,w,d,h,z=0,ridge='x',pit=.62,mat='sid',col=None,over=.55,hip=0,roof=True,foot=True):
        """walls with gables where the ridge ends; slabs of roof with a fascia; corner boards; a stone foot"""
        B_,M=s.B,s.M@Tr(x,y,z);c=col or s.w;W=B_[mat];X,Y=(w,d) if ridge=='x' else (d,w);R_=M if ridge=='x' else M@Rz(math.pi/2);rh=Y/2*pit
        for sg in(-1,1): # long walls, then gable ends, in the ridge's frame
            P=[(-X/2,sg*Y/2,0),(X/2,sg*Y/2,0),(X/2,sg*Y/2,h),(-X/2,sg*Y/2,h)];P=P if sg<0 else [P[1],P[0],P[3],P[2]];W.q([R_@Vector(q) for q in P],[(0,0),(X,0),(X,h),(0,h)],c)
            P=[(sg*X/2,-Y/2,0),(sg*X/2,Y/2,0),(sg*X/2,Y/2,h),(sg*X/2,-Y/2,h)];P=P if sg>0 else [P[1],P[0],P[3],P[2]];W.q([R_@Vector(q) for q in P],[(0,0),(Y,0),(Y,h),(0,h)],c)
            if not hip and roof:T3=[(sg*X/2,-Y/2,h),(sg*X/2,Y/2,h),(sg*X/2,0,h+rh)];W.q([R_@Vector(q) for q in(T3 if sg>0 else [T3[1],T3[0],T3[2]])]+[R_@Vector(T3[2])],[(0,h),(Y,h),(Y/2,h+rh),(Y/2,h+rh)],c)
        for a in(-1,1):
            for b in(-1,1):B_['trim'].box(M@Tr(a*w/2,b*d/2,0),.20,.20,h,s.t)
        if foot:B_['stone'].box(M@Tr(0,0,-1.6),w+.16,d+.16,2.1,(.62,.60,.56))
        if not roof:return
        t=.20;o=over;sl=math.hypot(1,pit);hx=X/2+o;RF=B_['roof'];hp=min(hip,X/2-.01)
        for sg in(-1,1):
            e=(sg*(Y/2+o),h-o*pit);r=(0,h+rh);xr=hx-(hp+o if hip else 0);L=(Y/2+o)*sl;P=[(-hx,e[0],e[1]),(hx,e[0],e[1]),(xr,r[0],r[1]),(-xr,r[0],r[1])]
            up=[R_@Vector((a,b,c_+t)) for a,b,c_ in P];dn=[R_@Vector((a,b,c_)) for a,b,c_ in P];uv=[(-hx,0),(hx,0),(xr,L),(-xr,L)]
            if sg>0:up,dn,uv=[up[1],up[0],up[3],up[2]],[dn[1],dn[0],dn[3],dn[2]],[uv[1],uv[0],uv[3],uv[2]]
            RF.q(up,uv,s.r);B_['trim'].q(dn[::-1],[(0,0)]*4,s.t);TR=B_['trim'];TR.q((dn[0],dn[1],up[1],up[0]),[(0,0)]*4,s.t)
            for i,j in((1,2),(3,0)):TR.q((dn[i],dn[j],up[j],up[i]),[(0,0)]*4,s.t)
            if hip:ex=[(sg*hx,-(Y/2+o),h-o*pit),(sg*hx,Y/2+o,h-o*pit),(sg*xr,0,r[1])];ex=ex if sg>0 else [ex[1],ex[0],ex[2]];q=[R_@Vector((a,b,c_+t)) for a,b,c_ in ex];RF.q(q+[q[2]],[(0,0),(Y+2*o,0),(Y/2+o,L),(Y/2+o,L)],s.r);f=[R_@Vector(a) for a in ex];TR.q((f[0],f[1],q[1],q[0]),[(0,0)]*4,s.t)
            g=[R_@Vector((q*(hx-.02),e[0]+sg*.06,e[1]+.05)) for q in(-1,1)];TR.path(g,.075,tuple(c_*.9 for c_ in s.t),6) # the gutter
        if not hip:RF.path([R_@Vector((-hx,0,h+rh+t)),R_@Vector((hx,0,h+rh+t))],.09,tuple(c_*.8 for c_ in s.r),6)
    def face(s,x,y,z,yaw=0):return s.M@Tr(x,y,z)@Rz(yaw)
    def win(s,F,w=1.15,h=1.7,lit=None,tv=0,sash=2,cols=2,sh=True,arch=0,box=0):
        """F: middle of the sill on the wall, facing -y"""
        B_=s.B;t=s.t;F=F@Tr(0,-.012*s.g.random(),.006*s.g.random());l=(s.g.random()<.68) if lit is None else lit;l=(s.g.uniform(.55,1.25) if l is True or l==1 else float(l));sd=s.g.random();B_['glasstv' if tv else 'glass'].q([F@Vector(q) for q in((-w/2,-.015,0),(w/2,-.015,0),(w/2,-.015,h),(-w/2,-.015,h))],[(0,0),(1,0),(1,1),(0,1)],(l,sd,tv));T_=B_['trim']
        for a in(-1,1):T_.box(F@Tr(a*(w/2+.055),-.05,-.03),.13,.12,h+.1,t)
        T_.box(F@Tr(0,-.06,h),w+.36,.15,.17,t);T_.box(F@Tr(0,-.10,-.12),w+.34,.24,.10,t)
        for i in range(1,sash):T_.box(F@Tr(0,-.035,h*i/sash-.03),w,.05,.06,t)
        for i in range(1,cols):T_.box(F@Tr(-w/2+w*i/cols,-.03,0),.032,.035,h,t)
        for i in range(sash*2):
            if i%2:T_.box(F@Tr(0,-.03,h*i/(2*sash)-.016),w,.035,.032,t)
        if s.sh and sh:
            for a in(-1,1):
                S=F@Tr(a*(w/2+.13+w*.26),-.04,-.02);B_['shut'].box(S,w*.50,.07,h+.06,s.sh);[B_['shut'].box(S@Tr(0,-.045,h*q),w*.38,.02,h*.36,tuple(v*.72 for v in s.sh)) for q in(.07,.55)]
        if box:B_['trim'].box(F@Tr(0,-.28,-.36),w*1.05,.30,.24,t);s.fl.append((F@Vector((0,-.28,-.10)),w*.5))
    fl=[]
    def door(s,F,col,w=1.05,h=2.25,side=True,lamp=True):
        B_=s.B;B_['shut'].box(F@Tr(0,-.02,0),w,.08,h,col);[B_['shut'].box(F@Tr(a*w*.23,-.07,h*q),w*.33,.02,h*k,tuple(v*.7 for v in col)) for a in(-1,1) for q,k in((.08,.34),(.48,.22))];B_['trim'].box(F@Tr(0,-.05,h),w+.9,.16,.20,s.t);B_['glass'].q([F@Vector(q) for q in((-w*.38,-.075,h*.76),(w*.38,-.075,h*.76),(w*.38,-.075,h*.94),(-w*.38,-.075,h*.94))],[(.3,.3),(.7,.3),(.7,.7),(.3,.7)],(.9,.5,0));B_['brass'].sph(F@Tr(w*.38,-.12,h*.44),.045,(.7,.5,.2),10,6)
        for a in(-1,1):
            B_['trim'].box(F@Tr(a*(w/2+.40),-.05,0),.12,.14,h,s.t);B_['trim'].box(F@Tr(a*(w/2+.05),-.05,0),.10,.14,h,s.t)
            if side:B_['glass'].q([F@Vector((a*(w/2+.23)+q*.13,-.03,z)) for q,z in((-1,.5),(1,.5),(1,h-.05),(-1,h-.05))],[(.35,.2),(.65,.2),(.65,.8),(.35,.8)],(.8,.4,0))
        if lamp:s.lamp(F@Tr(w/2+.75,-.02,1.75))
    def lamp(s,F,e=26):
        B_=s.B;B_['iron'].box(F@Tr(0,-.05,0),.10,.10,.16);B_['iron'].lathe(F@Tr(0,-.17,.02),[(.02,.38),(.12,.28),(.13,.25)],8);B_['iron'].lathe(F@Tr(0,-.17,-.10),[(.07,0),(.09,.05),(.09,.06)],8);B_['bulb'].lathe(F@Tr(0,-.17,-.04),[(.075,0),(.10,.26),(.001,.27)],8,col=(1,.60,.24));p=F@Vector((0,-.42,.05));point(tuple(p),(1,.62,.30),e*3.2,.12)
    def garage(s,F,w=2.75,h=2.35,n=1,col=None):
        c=col or s.t
        for i in range(n):
            X=(i-(n-1)/2)*(w+.45);B_=s.B;B_['trim'].box(F@Tr(X,-.01,0),w,.05,h,c)
            for r in range(4):
                [B_['trim'].box(F@Tr(X-w/2+w*(q+.5)/4,-.05,.10+r*h/4),w/4*.80,.03,h/4*.62,tuple(v*.88 for v in c)) for q in range(4 if r<3 else 0)]
                if r==3:[B_['glass'].q([F@Vector((X-w/2+w*(q+.5)/4+a*w/4*.38,-.045,h*.79+b*h*.15)) for a,b in((-1,0),(1,0),(1,1),(-1,1))],[(.4,.4),(.6,.4),(.6,.6),(.4,.6)],(.55,.5,0)) for q in range(4)]
            for a in(-1,1):B_['trim'].box(F@Tr(X+a*(w/2+.08),-.06,0),.16,.14,h+.05,s.t)
            B_['trim'].box(F@Tr(X,-.06,h),w+.45,.16,.22,s.t)
        for a in(-1,1):s.lamp(F@Tr(a*(n*(w+.45)/2+.12),-.02,1.75),16)
    def porch(s,x,y,w,d,h=2.75,posts=4,kind='col',rail=True,roofpit=.30,gap=None,floor=.45):
        """y: the wall it stands against"""
        B_,M=s.B,s.M;T_=B_['trim'];B_['deck'].box(M@Tr(x,y-d/2,floor-.12),w,d,.12,(.42,.42,.44));B_['brick'].box(M@Tr(x,y-d/2,-.8),w-.15,d-.15,floor+.68,(.8,.75,.72));xs=[x-w/2+.25+(w-.5)*i/(posts-1) for i in range(posts)]
        for q in xs:
            P=M@Tr(q,y-d+.22,floor)
            if kind=='col':T_.lathe(P,[(.17,0),(.17,.12),(.115,.16),(.10,h-.24),(.15,h-.16),(.16,h)],16,col=s.t)
            else:B_['brick'].box(P,.55,.55,.95,(.85,.8,.77));T_.box(P@Tr(0,0,.95),.66,.66,.09,s.t);T_.lathe(P@Tr(0,0,1.02)@Rz(math.pi/4),[(.26,0),(.17,h-1.15),(.25,h-1.08),(.25,h-1.0)],4,col=s.t)
        T_.box(M@Tr(x,y-d+.22,floor+h),w+.1,.30,.32,s.t);z0=floor+h+.30;t=.14;P=[(x-w/2-.35,y-d-.35,z0),(x+w/2+.35,y-d-.35,z0),(x+w/2+.35,y,z0+(d+.35)*roofpit),(x-w/2-.35,y,z0+(d+.35)*roofpit)];up=[M@Vector((a,b,c+t)) for a,b,c in P];dn=[M@Vector(q) for q in P];B_['roof'].q(up,[(0,0),(w,0),(w,d),(0,d)],s.r);T_.q(dn[::-1],[(0,0)]*4,s.t);[T_.q((dn[i],dn[j],up[j],up[i]),[(0,0)]*4,s.t) for i,j in((0,1),(1,2),(3,0))];T_.path([up[0]+Vector((0,0,-.05)),up[1]+Vector((0,0,-.05))],.07,s.t,6)
        if rail:
            for a,b in zip(xs,xs[1:]):
                if gap and a<gap<b:continue
                for z in(.12,.85):T_.box(M@Tr((a+b)/2,y-d+.22,floor+z),b-a,.07,.06,s.t)
                m=int((b-a)/.14);[T_.box(M@Tr(a+(b-a)*(i+.5)/m,y-d+.22,floor+.12),.035,.035,.75,s.t) for i in range(m)]
        g=gap if gap is not None else x;[B_['brick'].box(M@Tr(g,y-d-.18-.32*i,-.8),1.7,.36,.8+floor*(1-(i+1)/4),(.8,.75,.72)) for i in range(3)]
        for q in np.arange(x-w/2+1.2,x+w/2-.4,2.6):B_['bulb'].lathe(M@Tr(q,y-d*.5,floor+h-.02)@Rx(math.pi),[(.001,-.02),(.14,0),(.12,.10),(.001,.12)],10,col=(1,.64,.30));point(tuple(M@Vector((q,y-d*.5,floor+h-.30))),(1,.62,.30),55,.12)
    def chim(s,x,y,h,w=1.3,d=.8):s.B['brick'].box(s.M@Tr(x,y,-1),w,d,h+1,(.80,.70,.66));s.B['stone'].box(s.M@Tr(x,y,h),w+.2,d+.2,.18,(.6,.58,.54));[s.B['clay'].lathe(s.M@Tr(x+a*w*.24,y,h+.18),[(.15,0),(.13,.45),(.10,.45)],10,col=(.34,.13,.07)) for a in(-1,1)]
    def dormer(s,x,y,z,w=2.,h=1.5,depth=3.2,pit=.8):s.wing(x,y+depth/2,w,depth,h,z,'y',pit,over=.25,foot=False);s.win(s.face(x,y,z+.18),w*.52,h*.86,sh=False)
# ---- five houses; each returns where its garage and its door meet the ground
def colonial(H,m=1): # two storeys, five bays, the garage under its own gable
    H.wing(0,5,13,9,5.9,ridge='x',pit=.66);H.wing(m*10.2,6.2,7.4,8.2,3.1,ridge='y',pit=.85,over=.45);y=.5
    for i,x in enumerate((-5.1,-2.55,0,2.55,5.1)):
        H.win(H.face(x,y,3.75),1.05,1.65)
        if i!=2:H.win(H.face(x,y,.95),1.05,1.8,tv=1 if i==1 and H.g.random()<.6 else 0)
    H.door(H.face(0,y,.45),(.30,.025,.02) if H.w[0]>.4 else (.02,.05,.10));H.porch(0,y,3.6,1.7,2.55,2,'col',False,.55);H.garage(H.face(m*10.2,2.1,0),2.6,2.3,2);H.win(H.face(m*10.2,2.1,3.75),1.0,1.1,sh=False);H.chim(-m*6.9,5.5,10.6)
    for sg in(-1,1):[H.win(H.face(sg*6.5,q,z,sg*math.pi/2),1.0,1.6) for q in(3,7) for z in(.95,3.75) if not(sg==m and z<2)]
    H.dormer(-3.1,2.0,6.3);H.dormer(3.1,2.0,6.3);return m*10.2,0
def crafts(H,m=1): # a deep porch under a big front gable, tapered posts on brick
    H.wing(0,6,11.5,11,3.4,ridge='x',pit=.72,over=.8);H.wing(-m*1.4,4.4,7.0,8.4,2.9,3.4,'y',.70,over=.75,foot=False,mat='shake');y=.5;H.porch(-m*.3,y,11,2.6,2.7,4,'tap',True,.16,gap=m*3.2);H.door(H.face(m*3.0,y,.45),(.05,.16,.12));H.win(H.face(-m*2.6,y,1.05),3.0,1.65,cols=3,sh=False,lit=1,tv=0)
    [H.win(H.face(-m*1.4+q,.2,4.25),1.05,1.55,sh=False) for q in(-1.35,0,1.35)];[H.win(H.face(sg*5.75,q,1.0,sg*math.pi/2),1.1,1.5,sh=False) for sg in(-1,1) for q in(3.5,8.5)];H.wing(m*9.2,8.4,6.6,7.0,2.9,ridge='y',pit=.72,over=.7);H.garage(H.face(m*9.2,4.9,0),2.7,2.3,2);H.chim(-m*6.2,7,8.4,1.0);[H.win(H.face(-m*1.4+sg*3.5,3.4,4.3,sg*math.pi/2),1.0,1.4,sh=False) for sg in(-1,1)];return m*9.2,2.6
def farmh(H,m=1): # white board and batten, two gables, a black tin porch
    H.wing(1.0*m,6,12.5,8.5,5.6,ridge='x',pit=.80,mat='bat');H.wing(-m*3.3,4.2,5.6,8.4,5.6,ridge='y',pit=1.05,mat='bat');H.wing(m*10.6,6.5,7.6,8,3.2,ridge='x',pit=.80,mat='bat');[H.win(H.face(-m*3.3+q,0,3.8),.95,1.75,sh=False) for q in(-.62,.62)];[H.win(H.face(-m*3.3+q,0,.9),.95,2.0,sh=False,lit=1) for q in(-1.05,0,1.05)];[H.win(H.face(m*q,1.75,3.75),1.05,1.65,sh=False) for q in(1.4,4.6)]
    H.porch(m*3.2,1.75,7.0,2.4,2.6,4,'col',False,.24,gap=m*1.4);H.door(H.face(m*1.4,1.75,.45),(.015,.015,.018));H.win(H.face(m*4.6,1.75,.95),2.1,1.75,cols=4,sh=False,lit=1);H.garage(H.face(m*10.6,2.5,0),2.8,2.4,2,(.10,.10,.105));[H.win(H.face(-m*6.1,q,z,-m*math.pi/2),1.0,1.6,sh=False) for q in(2.2,5.6) for z in(.95,3.8)];[H.win(H.face(m*7.25,q,3.8,m*math.pi/2),1.0,1.5,sh=False) for q in(4.4,7.6)];H.chim(m*5,9.4,9.6);return m*10.6,0
def tudor(H,m=1): # brick below, a steep gable, a big chimney on the front
    H.wing(0,6,12.5,9.5,5.4,ridge='x',pit=.85,mat='brick',col=(1,.92,.86));H.wing(-m*3.2,4.0,6.0,8.0,5.3,ridge='y',pit=1.35,mat='brick',col=(1,.92,.86));H.wing(m*2.2,1.6,2.6,1.6,2.9,ridge='y',pit=1.4,mat='brick',col=(1,.92,.86),over=.3);H.door(H.face(m*2.2,.8,.2),(.16,.07,.03),1.15,2.3,False);[H.win(H.face(-m*3.2+q,0,z),1.0,1.7,sh=False) for q in(-1.05,0,1.05) for z in(.95,3.6)];H.win(H.face(-m*3.2,0,6.1),.9,1.2,sh=False);[H.win(H.face(m*q,1.25,z),1.15,1.6,sh=False) for q,z in((4.9,.95),(4.9,3.6),(2.2,3.7))]
    H.chim(m*.3,1.0,10.2,1.5,1.0);H.wing(m*10,7,7.4,7.6,3.0,ridge='x',pit=.85,mat='brick',col=(1,.92,.86));H.garage(H.face(m*10,3.2,0),2.7,2.3,2,(.20,.10,.05));[H.win(H.face(sg*6.25,q,z,sg*math.pi/2),1.0,1.6,sh=False) for sg in(-1,1) for q in(3.6,8) for z in(.95,3.6) if not(sg==m and z<2)];return m*10,.6
def ranch(H,m=1): # long and low, hipped, a wide window with the television on
    H.wing(-m*1,5,15.5,8.6,2.95,ridge='x',pit=.42,hip=4,over=.85);H.wing(-m*4.2,3.4,6.4,7.6,2.95,ridge='y',pit=.42,over=.7,mat='brick',col=(1,.95,.9));H.win(H.face(-m*4.2,-.4,.75),3.2,1.6,sash=1,cols=3,sh=True,lit=.55,tv=1);H.door(H.face(m*.6,.7,.2),(.55,.18,.03),1.05,2.2);H.win(H.face(m*3.2,.7,.95),1.9,1.35,cols=2);H.wing(m*10,4.6,7.2,8,2.95,ridge='x',pit=.42,over=.7);H.garage(H.face(m*10,.6,0),2.7,2.25,2);H.chim(-m*1.0,6,6.4,1.6,.9);[H.win(H.face(-m*8.75,q,.95,-m*math.pi/2),1.1,1.4) for q in(3,7)];return m*10,.4
KIND=dict(colonial=colonial,crafts=crafts,farmh=farmh,tudor=tudor,ranch=ranch)
def hmats():
    n=N('shake');uv=uvn(n);b=n.n('TexBrick');b.offset=.43;b.inputs['Scale'].default_value=1;b.inputs['Brick Width'].default_value=.17;b.inputs['Row Height'].default_value=.24;b.inputs['Mortar Size'].default_value=.008;b.inputs['Color1'].default_value=(.80,.80,.80,1);b.inputs['Color2'].default_value=(1.1,1.1,1.1,1);b.inputs['Mortar'].default_value=(.35,.35,.35,1);n.l(uv,b.inputs['Vector']);sk=n.bsdf(n.mix(1,b.outputs[0],at(n),'MULTIPLY'),.8,bump=b.outputs[0],bs=.4,bd=.02)
    return dict(sid=siding('sid'),bat=siding('bat',batt=True),shake=sk,roof=shingle('roof'),trim=vc('trim',.55,0,.18),shut=vc('shut',.45,0,.15),stone=tex('stone','concrete_floor_worn_001',2.5,.6,1.3),brick=tex('brick','red_brick_03',2.6,.9,1.15,bs=.6,rough=.9),glass=pane('pane',1.5),glasstv=pane('panetv',1.5),brass=vc('brass',.3,.9),iron=vc('iron',.5,.6),bulb=emi('bulb',9,False),deck=tex('pdeck','wood_planks_grey',2.,.4,1.3),clay=vc('clay',.8))
