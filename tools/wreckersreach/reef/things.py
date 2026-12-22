import numpy as np,json
from spec import *
from util import P,N,C,M,rng,add,tube,hexa,box
m=json.load(open('data/meta.json'));x0,y0,R,w,h=m['near'];Z=np.memmap('data/Z.f32',np.float32,'r',shape=(h,w));KIND=np.memmap('data/kind.u8',np.uint8,'r',shape=(h,w))
ix=lambda x,y:(int(np.clip(round((y-y0)/R),0,h-1)),int(np.clip(round((x-x0)/R),0,w-1)));z_=lambda x,y:float(Z[ix(x,y)]);kd=lambda x,y:int(KIND[ix(x,y)]);mk=lambda x,y:MASK[ix(x,y)]/100.
MASK=np.memmap('data/mask.i16',np.int16,'r',shape=(h,w,4))
SOL=dict(cap=[],box=[]);GREY=np.array((.40,.365,.315));DARK=np.array((.22,.195,.165));ROPE=(.13,.115,.09);nz=lambda:np.random.default_rng(1)
def rotm(yaw,pitch,roll):
    c,s=np.cos(roll),np.sin(roll);Rx=np.array([[1,0,0],[0,c,-s],[0,s,c]]);c,s=np.cos(pitch),np.sin(pitch);Ry=np.array([[c,0,s],[0,1,0],[-s,0,c]]);c,s=np.cos(yaw),np.sin(yaw);return np.array([[c,-s,0],[s,c,0],[0,0,1]])@Ry@Rx
def hull(o,yaw,L,B,D,pitch=0,roll=0,span=(-1,1),masts=(),holes=.10,seed=1,castle=True,col=GREY,sails=True):
    """a timber hull on its keel at o; u forward, v to port, w up. span: the part that is left"""
    rg=np.random.default_rng(seed);Mx=rotm(yaw,pitch,roll);T=lambda p:np.asarray(p,float).reshape(-1,3)@Mx.T+np.array(o,float)
    def beam(u,k): t=np.clip(abs(u),0,1);full=(1-t**2.4)**.62 if u>0 else (1-.42*t**3);bot=np.sin(np.pi/2*np.clip(k*1.75,0,1))**(.55+.5*t);return B/2*full*bot*(1-.16*np.clip(k-.62,0,1)/.38)*(1-.5*(t**6)*(1-k)*(u<0))
    top=lambda u:D*(1+.17*abs(u)**2.2+(.30*ss_(-.55,-.60,u)+.13*ss_(-.18,-.22,u) if castle else 0)+(.10*ss_(.62,.66,u) if castle else 0))
    n=46;us=np.linspace(span[0],span[1],n+1);rows=int(D/.62);ws=np.linspace(0,1,rows+1)
    for side in(-1,1):
        cutr=rg.uniform(0,.10,(rows,2));
        gone=np.zeros((rows,n),bool)
        for _ in range(int(holes*60)): a,b=rg.integers(0,n),rg.integers(int(rows*.25),rows);gone[b:b+rg.integers(1,5),a:a+rg.integers(2,7)]=1
        for r in range(rows):
            p=[];f=[]
            for u in us:
                for k in(ws[r],ws[r+1]): p.append([u*L/2,side*beam(u,k),k*top(u)])
            for i in range(n):
                um=(us[i]+us[i+1])/2
                if gone[r,i] or (span[0]>-1 and um<span[0]+cutr[r,0]) or (span[1]<1 and um>span[1]-cutr[r,1]): continue
                a=2*i;f+=[[a,a+2,a+3],[a,a+3,a+1]]
            c=col*rg.uniform(.82,1.15)
            if r in(int(rows*.62),int(rows*.80)): c=np.array((.17,.15,.13))
            if f: add(T(p),f,4,c);q=np.array(p);q[:,1]*=.95;add(T(q),f,4,DARK*.8)
        for u in np.arange(span[0]+.02,span[1]-.01,2.0*2/L):
            pr=T([[u*L/2,side*beam(u,k)*.95,k*top(u)] for k in np.linspace(.03,1.0+.07*rg.random(),8)]);[tube(pr[i],pr[i+1],.17,.17,4,DARK,5,False) for i in range(7)]
        # gun ports
        for lv in(.50,.70):
            for u in np.arange(max(span[0],-.72)+.05,min(span[1],.62),4.4*2/L):
                a=T([[u*L/2+dx,side*(beam(u,lv+dz/D)+.06),lv*top(u)+dz] for dx,dz in((-.55,-.5),(.55,-.5),(.55,.5),(-.55,.5))]);add(a,[[0,1,2],[0,2,3]],0,(.02,.02,.022))
    for lv,cc in((.86,GREY*.9),(.58,DARK)):
        st=np.linspace(span[0]+.02,span[1]-.03,40);p=[];f=[]
        for u in st: b=beam(u,lv)*.96;zz=lv*top(u)-(.24*top(u) if (castle and u<-.55 and 0) else 0);p+=[[u*L/2,-b,zz],[u*L/2,b,zz]]
        for i in range(39):
            if rg.random()<.16: continue
            f+=[[2*i,2*i+2,2*i+3],[2*i,2*i+3,2*i+1]]
        add(T(p),f,4,cc)
    if span[0]<=-1:   # transom with its windows
        b0=beam(-1,1);p=[[-L/2,side*beam(-1,k),k*top(-1)] for k in np.linspace(.08,1,8) for side in(-1,1)];add(T(p),[x for i in range(7) for x in([2*i,2*i+1,2*i+3],[2*i,2*i+3,2*i+2])],4,GREY*.9)
        for lv in(.62,.80):
            for t in np.linspace(-.62,.62,5): a=T([[-L/2-.07,t*b0*1.0+dx,lv*top(-1)+dz] for dx,dz in((-.45,-.6),(.45,-.6),(.45,.6),(-.45,.6))]);add(a,[[0,1,2],[0,2,3]],0,(.03,.035,.045))
    if span[1]>=1: q=T([[L*.44,0,top(1)*.86],[L*.72,0,top(1)*1.42]]);tube(q[0],q[1],.42,.16,4,GREY,7);tube(*T([[L*.47,0,.3],[L*.5,0,top(1)*1.02]]),.35,.3,4,DARK,6)
    out=[]
    for (u,Hm,yards,lean) in masts:
        b=T([[u*L/2,0,D*.3]])[0];t=T([[u*L/2+lean*Hm,0,D*.86+Hm]])[0];tube(b,t,.55,.18,4,GREY,8);out.append((b,t));SOL['cap'].append([*b.tolist(),*t.tolist(),.6]);d=(t-b)/np.linalg.norm(t-b);cv=Mx@np.array([0,1.,0])
        for i,y in enumerate(yards):
            c0=b+(t-b)*y;ln=B*(.95-.22*i);tl=rg.uniform(-.2,.2);dd=cv*np.cos(tl)+d*np.sin(tl);tube(c0-dd*ln,c0+dd*ln,.22,.2,4,GREY*.9,6)
            if sails:
                m=12;p=[];f=[];hh=Hm*.20;tn=np.cross(dd,d);k0=rg.uniform(-.9,-.3);k1=rg.uniform(.1,.8)
                for a in range(m+1):
                    k=k0+(k1-k0)*a/m;le=hh*(.25+.75*abs(np.sin(a*1.9+i*2)))
                    for q in range(4): p.append(c0+dd*ln*k-d*(.3+le*q/3)+tn*(1.1*np.sin(q*.9)+.4*np.sin(a*.9)))
                for a in range(m):
                    for q in range(3): A=a*4+q;f+=[[A,A+1,A+5],[A,A+5,A+4]]
                add(p,f,6,(.55,.50,.41))
        for side in(-1,1):
            for k in(-.07,-.02,.03): q=T([[(u+k)*L/2,side*beam(u+k,1),top(u+k)*.98]])[0];tube(q,b+(t-b)*.9,.06,.05,4,ROPE,4,False)
    return T,out
ss_=lambda a,b,x:float(np.clip((x-a)/(b-a),0,1)) if a<b else float(np.clip((a-x)/(a-b),0,1))
# ---------------- the ship that stops the cut
o,u,Ln,Bm=PLUG;yaw=float(np.arctan2(u[1],u[0]));hull((*o,-.8),yaw,Ln*1.12,Bm,13.2,pitch=-.02,roll=.10,masts=((-.52,20,(.62,),.03),(.02,30,(.55,.8),-.03),(.50,24,(.6,),.05)),holes=.16,seed=3)
SOL['box'].append([*o,yaw,Ln*1.08,Bm*.92,14.])
# ---------------- wrecks on the reef, on the beach and in the bay
hull((-352,868,-2.4),2.7,58,14,11.5,pitch=.05,roll=-.30,masts=((-.35,22,(.6,),.02),(.2,26,(.55,.78),-.05)),holes=.3,seed=8)
hull((-392,1090,-3.),-.5,64,15,12,pitch=-.09,roll=.24,span=(-1,.32),masts=((-.45,25,(.5,.75),.06),),holes=.35,seed=9)
hull((-318,1276,-1.8),1.1,44,11.5,9,pitch=.04,roll=.5,masts=((.1,18,(.6,),0),),holes=.4,seed=10)
hull((-302,430,-1.4),1.9,50,13,10.5,pitch=-.05,roll=-.35,span=(-.62,1),masts=((.15,23,(.6,.82),.08),),holes=.3,seed=12)
hull((282,902,-1.8),.7,34,9.5,7.5,pitch=.02,roll=.32,masts=((.05,15,(.62,),.02),),holes=.35,seed=14)
hull((-560,700,-2.),2.2,60,14,11,pitch=.10,roll=.2,masts=((-.3,24,(.6,),0),(.25,27,(.5,.78),.03)),holes=.3,seed=15)
hull((-200,1560,-.6),.8,40,11,8,pitch=.0,roll=-.6,masts=(),holes=.6,seed=16)
# ---------------- the fleet: hulls full of sand, grass on their decks
for si,(o,u,ln,bm,dk) in enumerate(SHIPS):
    v=np.array([u[1],-u[0]]);hw=lambda a:bm/2*((1-max(a,0)**2.5)**.62 if a>0 else .80+.20*max(1+a,0)**.5);o=np.array(o)
    for sd in(-1,1):
        for a in np.arange(-.97,.96,2.05*2/ln):
            q=o+u*a*ln/2+v*sd*(hw(a)-.5);z=z_(*(o+u*a*ln/2+v*sd*(hw(a)-1.6)));H_=(rng.uniform(.5,1.7) if not(si==2 and a>.35) else rng.uniform(1.8,3.6))*(1 if rng.random()<.85 else .2)
            if si<2 and a<-.6: H_*=.45
            tube((*q,z-dk-.6),(*(q+v*sd*.05*H_),z+H_),.20,.15,4,GREY*rng.uniform(.8,1.1),6)
        pr=[(*(o+u*a*ln/2+v*sd*(hw(a)+.12)),7.3+dk-1.2) for a in np.linspace(-1,.985,30)];[tube(pr[i],pr[i+1],.95,.95,4,DARK*.6,6,False) for i in range(29)]
    aa=np.r_[np.linspace(-1,.6,34),1-(1-np.linspace(.6,1,26)[1:])];lv=np.linspace(0,1,8)
    for sd in(-1,1):
        p=[];f=[]
        for a in aa:
            for k in lv: p.append((*(o+u*a*ln/2+v*sd*(hw(a)+.55+.9*np.sin(k*np.pi)*(1-abs(a)**3)-.25*k)),5.2+k*(7.3+dk+.9*abs(a)**2.2+.75-5.2)))
        for i in range(len(aa)-1):
            for j in range(7): A=i*8+j;f+=[[A,A+8,A+9],[A,A+9,A+1]]
        add(p,f,4,GREY*np.array((.70,.64,.56)))
    w1=hw(-1)+.55;p=[(*(o-u*(ln/2+.3)+v*x*w1),z) for z in(5.2,7.3+dk+1.65) for x in np.linspace(-1,1,5)];add(p,[t for i in range(4) for t in([i,i+1,i+6],[i,i+6,i+5])],4,GREY*np.array((.70,.64,.56)))
    q=o+u*ln/2*.985;tube((*q,6.5),(*(q+u*3.4),7.3+dk+6.5),.5,.36,4,GREY,7);tube((*(q+u*2.6),7.3+dk+4.6),(*(q+u*19),7.3+dk+11),.45,.2,4,GREY,7)
    q=o-u*ln/2;tube((*(q+v*bm*.36),6.5),(*(q+v*bm*.40),7.3+dk+2.2),.4,.3,4,GREY,6);tube((*(q-v*bm*.36),6.5),(*(q-v*bm*.40),7.3+dk+2.2),.4,.3,4,GREY,6)
    if si==2:
        b=o+u*ln*.40;t=(*(b+u*1.2),7.3+dk+30);tube((*b,8),t,.6,.2,4,GREY,8);SOL['cap'].append([*b.tolist(),8.,*map(float,t),.6])
        for y,l_ in((.55,13),(.78,9)): c=np.array((*(b+u*1.2*y),8+y*(t[2]-8)));tube(c-np.array((*v,.06))*l_,c+np.array((*v,.06))*l_,.22,.2,4,GREY,6)
        for sd in(-1,1):
            for a in(.62,.74,.86): q=o+u*ln/2*a+v*sd*hw(a);tube((*q,7.3+dk),(t[0],t[1],t[2]-3),.06,.05,4,ROPE,4,False)
        k=np.array(t);p=[];n=8
        for i in range(n+1): q=k+np.array([.79,-.61,0])*6*i/n+np.array([.61,.79,0])*.35*np.sin(i*1.2);p+=[q+[0,0,-.1],q+[0,0,-1.5*(1-.85*i/n)]]
        add(p,[[2*i,2*i+1,2*i+3] for i in range(n)]+[[2*i,2*i+3,2*i+2] for i in range(n)],6,(.62,.08,.05))
# ---------------- the Dell: a ship under the dune, her masts out of the top
yw=np.arctan2(v4[1],v4[0])
for ta,Hm,le,yd in((-21,12,.10,(.55,)),(2,17,-.06,(.45,.74)),(24,9,.16,(.6,))):
    b=np.array(a4(84+.0016*ta*ta*-1,ta));z=z_(*b);t=np.array([b[0]+v4[0]*le*Hm,b[1]+v4[1]*le*Hm,z+Hm]);tube((*b,z-1.5),t,.42,.18,4,GREY,8);SOL['cap'].append([*b.tolist(),z-1.5,*t.tolist(),.45]);dd=np.array([v4[0],v4[1],.12])
    for y in yd: c=np.array([*b,z])+(t-np.array([*b,z]))*y;l_=Hm*.36*(1.3-y);tube(c-dd*l_,c+dd*l_,.18,.15,4,GREY,6)
    for sd in(-1,1): q=b+v4*sd*6.5;tube((*q,z_(*q)-.2),t-(t-np.array([*b,z]))*.12,.05,.04,4,ROPE,4,False)
    if ta==2:
        p=[];n=7
        for i in range(n+1): q=t+np.array([.79,-.61,0])*4.2*i/n+np.array([.61,.79,0])*.25*np.sin(i*1.3);p+=[q+[0,0,-.1],q+[0,0,-1.2*(1-.8*i/n)]]
        add(p,[[2*i,2*i+1,2*i+3] for i in range(n)]+[[2*i,2*i+3,2*i+2] for i in range(n)],6,(.62,.08,.05))
# ---------------- the Graveyard: something from a ship at the head of every pot
IRON=(.13,.085,.06)
for i,(x,y,wd,l,a) in enumerate(json.load(open('data/pots.json'))):
    q=np.array([x,y])-np.array([.79,-.613])*2.2;z=z_(*q)-.3;k=i%5;a=rng.uniform(0,6.3);c,s=np.cos(a),np.sin(a)
    if k==0:   # anchor
        t=np.array([q[0]+c*1.2,q[1]+s*1.2,z+4.4]);b=np.array([*q,z]);tube(b,t,.19,.15,0,IRON,7);d=(t-b)/np.linalg.norm(t-b);n=np.array([-s,c,0]);m=t-d*.6;tube(m-n*1.5,m+n*1.5,.16,.13,4,GREY,6)
        for sd in(-1,1): e=b+d*1.0+n*sd*1.6;tube(b+d*.15,e,.17,.12,0,IRON,6);tube(e,e+d*.55-n*sd*.5,.25,.05,0,IRON,5)
    elif k==1: # frames
        for j in range(5):
            o_=q+np.array([c,s])*(j-2)*1.5;pr=[(*(o_+np.array([-s,c])*2.6*np.sin(t)),z+3.4*(1-np.cos(t))*(1 if t>0 else .8)) for t in np.linspace(-1.5,1.5,9)];[tube(pr[m],pr[m+1],.17,.15,4,GREY*rng.uniform(.8,1.1),5,False) for m in range(8)]
        tube((*(q-np.array([c,s])*4.5),z+.1),(*(q+np.array([c,s])*4.5),z+.2),.3,.3,4,GREY,6)
    elif k==2: tube((*q,z),(q[0]+c*2.2,q[1]+s*2.2,z+7),.36,.2,4,GREY,8);tube((q[0]+c*1.4-s*2.6,q[1]+s*1.4+c*2.6,z+4.7),(q[0]+c*1.4+s*2.6,q[1]+s*1.4-c*2.6,z+4.2),.17,.15,4,GREY,6)
    elif k==3: # gun
        tube((*(q-np.array([c,s])*1.5),z+.75),(*(q+np.array([c,s])*1.6),z+1.15),.36,.22,0,IRON,10);box(q-np.array([c,s])*.5,a,2.0,1.0,z,z+.75,4,GREY)
    else: # a piece of planked side, standing
        p=[];
        for u_ in np.linspace(-3.5,3.5,8): p+=[(q[0]+c*u_,q[1]+s*u_,z),(q[0]+c*u_-s*.9,q[1]+s*u_+c*.9,z+1.6+1.6*rng.random())]
        add(p,[[2*i_,2*i_+2,2*i_+3] for i_ in range(7)]+[[2*i_,2*i_+3,2*i_+1] for i_ in range(7)],4,GREY)
# ---------------- the harbour: the inn, two lights, boats left on the grass
yw=float(np.arctan2(v9[1],v9[0]));WHT=(.70,.67,.60);SLT=(.115,.125,.14);LIT=(1.,.60,.20)
def house(c,yaw_,L,Wd,H_,Rf,z,col=WHT,win=2,lit=.6,ch=(-.4,.4)):
    c=np.array(c,float);cs,sn=np.cos(yaw_),np.sin(yaw_);f=lambda a,b,q:(c[0]+a*cs-b*sn,c[1]+a*sn+b*cs,z+q);box(c,yaw_,L,Wd,z-3,z+H_,8,col);SOL['box'].append([*c.tolist(),yaw_,L,Wd,z+H_+Rf*.5])
    e=.5;p=[f(-L/2-e,-Wd/2-e,H_-.2),f(L/2+e,-Wd/2-e,H_-.2),f(L/2+e,Wd/2+e,H_-.2),f(-L/2-e,Wd/2+e,H_-.2),f(-L/2-e,0,H_+Rf),f(L/2+e,0,H_+Rf)];add(p,[[0,1,5],[0,5,4],[2,3,4],[2,4,5]],7,SLT);add([f(-L/2,-Wd/2,H_),f(-L/2,Wd/2,H_),f(-L/2,0,H_+Rf-.2),f(L/2,-Wd/2,H_),f(L/2,Wd/2,H_),f(L/2,0,H_+Rf-.2)],[[0,2,1],[3,4,5]],8,col)
    for sd in(-1,1):
        for lv in range(win):
            for a in np.arange(-L/2+1.8,L/2-1,3.1):
                y0_=1.0+lv*3.0;q=[f(a-.55,sd*(Wd/2+.04),y0_),f(a+.55,sd*(Wd/2+.04),y0_),f(a+.55,sd*(Wd/2+.04),y0_+1.5),f(a-.55,sd*(Wd/2+.04),y0_+1.5)];add(q,[[0,1,2],[0,2,3]],9 if rng.random()<lit else 0,LIT if 1 else 0)
    for a in ch: box(f(a*L,0,0)[:2],yaw_,1.5,1.1,z+H_+Rf-1.6,z+H_+Rf+1.9,8,(.5,.42,.36))
    return f
q9=9.6
house(a9(441,-6),yw,30,9,7.2,4.6,q9);house(a9(446,17),yw,15,8,5.4,3.8,q9,(.62,.58,.52));house(a9(447,-31),yw+1.57,16,8,5.6,3.8,q9,(.56,.44,.33),2,.5,(.3,))
house(a9(385,56),yw+1.57,20,7.5,4.6,3.6,q9,(.60,.57,.50),1,.4,(.4,));house(a9(345,57),yw+1.57,14,7,4.4,3.4,q9,(.42,.40,.37),1,.3,(-.4,));house(a9(398,-46),yw+1.57,18,7.5,4.8,3.6,q9,(.66,.63,.57),1,.4,(-.4,));house(a9(470,20),yw+.2,14,8,5,3.6,q9-.5,(.6,.56,.5));house(a9(476,-24),yw-.3,18,8,5,3.6,q9-.5,(.55,.52,.47))
# stern castle built into the inn's front
c=np.array(a9(434.5,-12));f=lambda a,b,q:(*(c+v9*a+u9*b),q9+q)
for lv,(wd,dp) in enumerate(((9,3.4),(10,4.2),(10.6,4.8))):
    hexa([f(-wd/2,-dp,lv*2.7),f(wd/2,-dp,lv*2.7),f(wd/2,0,lv*2.7),f(-wd/2,0,lv*2.7),f(-wd/2-.3,-dp-.5,lv*2.7+2.6),f(wd/2+.3,-dp-.5,lv*2.7+2.6),f(wd/2+.3,0,lv*2.7+2.6),f(-wd/2-.3,0,lv*2.7+2.6)],4,np.array((.30,.215,.14)))
    for t in np.linspace(-wd/2+1,wd/2-1,6): add([f(t-.5,-dp-.35,lv*2.7+.7),f(t+.5,-dp-.35,lv*2.7+.7),f(t+.5,-dp-.55,lv*2.7+2.0),f(t-.5,-dp-.55,lv*2.7+2.0)],[[0,1,2],[0,2,3]],9,LIT)
for (p,H_) in ((a9(196,10),10.5),(a9(214,-26),13.)):
    box(p,yw,5.2,5.2,13,13+H_,8,(.70,.66,.58),.72);box(p,yw,4.6,4.6,13+H_,13+H_+.4,1,(.3,.29,.27));box(p,yw,2.2,2.2,13+H_+.4,13+H_+2.6,9,(1.,.66,.25));box(p,yw,2.8,2.8,13+H_+2.6,13+H_+4,7,SLT,.1);SOL['box'].append([*p,yw,5,5,13+H_+3])
def wall3(pts,wd,zt,z0=3.):
    for i in range(len(pts)-1):
        a,b=np.array(pts[i]),np.array(pts[i+1]);d=(b-a)/np.hypot(*(b-a));c=(a+b)/2;ln=np.hypot(*(b-a))+(wd*2 if i<len(pts)-2 else .6);ya=float(np.arctan2(d[1],d[0]));box(c,ya,ln,2*wd+1.1,z0,zt,1,(.40,.385,.355),.985)
        nn=np.array([-d[1],d[0]]);[box(c+nn*sd*(wd+.15),ya,ln,.7,zt-.1,zt+.95,1,(.44,.42,.39)) for sd in(-1,1)]
wall3([a9(196,66),a9(196,10)],2.6,12.35);wall3([a9(214,-26),a9(214,-70),a9(300,-70)],2.6,12.35);wall3([a9(196,63),a9(306,66),a9(306,50)],2.6,11.35);wall3([a9(300,-68),a9(356,-60)],2.6,11.35)
for p in(a9(196,10),a9(214,-26)): box(p,yw,10.2,10.2,3,13.35,1,(.42,.40,.37),.97)
qe=[a9(306,50.4),a9(434.4,44.4),a9(434.4,-34.4),a9(352,-60.6)]
for i in range(3): a,b=np.array(qe[i]),np.array(qe[i+1]);d=(b-a)/np.hypot(*(b-a));box((a+b)/2,float(np.arctan2(d[1],d[0])),np.hypot(*(b-a))+1,2.2,3,9.95,1,(.42,.40,.37))
def boat(p,a,L=9,col=(.05,.05,.055),st=(.55,.08,.05),roll=.25,mast=True):
    z=z_(*p)-.25;Mx=rotm(a,0,roll);T=lambda q:np.asarray(q,float).reshape(-1,3)@Mx.T+np.array([*p,z]);us=np.linspace(-1,1,13);bw=lambda u,k:L*.17*(1-abs(u)**2.4)**.7*(np.sin(np.pi/2*k)**.7)+.02;tp=lambda u:L*.17*(1+.35*u*u)
    for sd in(-1,1):
        for r in range(5):
            k0,k1=r/5,(r+1)/5;p_=[];f=[]
            for u in us: p_+=[[u*L/2,sd*bw(u,k0),k0*tp(u)],[u*L/2,sd*bw(u,k1),k1*tp(u)]]
            for i in range(12): f+=[[2*i,2*i+2,2*i+3],[2*i,2*i+3,2*i+1]]
            add(T(p_),f,0,st if r==4 else col)
    add(T([[u*L/2*.97,sd*bw(u,.7)*.97,.62*tp(u)] for u in us for sd in(-1,1)]),[x for i in range(12) for x in([2*i,2*i+2,2*i+3],[2*i,2*i+3,2*i+1])],4,(.32,.25,.17))
    if mast: q=T([[L*.12,0,.3],[L*.10,0,L*.95]]);tube(q[0],q[1],.11,.07,4,(.35,.26,.16),6);q=T([[L*.1,0,L*.36],[-L*.42,0,L*.40]]);tube(q[0],q[1],.17,.16,6,(.45,.20,.12),6)
for s,t,a,c,st in((238,49,.5,(.05,.05,.055),(.55,.08,.05)),(262,54,.9,(.06,.12,.19),(.62,.55,.42)),(292,52,.2,(.05,.05,.055),(.10,.25,.45)),(322,46,1.2,(.23,.06,.045),(.6,.55,.45)),(246,-52,2.2,(.05,.05,.055),(.6,.5,.1)),(300,-57,2.6,(.07,.15,.10),(.6,.56,.45)),(340,-56,2.0,(.05,.05,.055),(.5,.07,.05)),(318,-60,-.4,(.06,.12,.19),(.6,.55,.45))): boat(a9(s,t),yw+a,rng.uniform(8,11.5),c,st,rng.choice([-1,1])*rng.uniform(.15,.4))
for x,y,a in((-236,1240,.4),(196,506,2.4),(-226,1262,.9)): boat((x,y),a,8.5)
# the wreckers' beacon on the point of the great dune ridge
b=np.array((58.,1392.));z=z_(*b)
for k in range(9): r0=4.2-.27*k;box(b,.4,2*r0,2*r0,z-2+k*2.2,z-2+(k+1)*2.2+.02,1,(.40,.385,.36),.95)
box(b,.4,3,3,z+17.8,z+20,9,(1.,.55,.16));box(b,.4,4.2,4.2,z+20,z+22,7,SLT,.1)
# ---------------- the harbour bunkers: ship's timber stood on end, its top level with the turf, so a ball rolls straight over
H_BK=json.load(open('data/holes.json'));tr_=np.random.default_rng(31)
for b in json.load(open('data/boards.json')):
    p=np.array(b['p']);n=len(p);ctr=p[:,:2].mean(0);run=0;tone_=1.
    q_=p[::3,:2];from shapely.geometry import Polygon as _P,Point as _Q;from scipy.spatial import Delaunay as _D;pg=_P(q_);gx_,gy_=np.meshgrid(np.arange(q_[:,0].min(),q_[:,0].max(),1.2),np.arange(q_[:,1].min(),q_[:,1].max(),1.2));q_=np.r_[q_,[v for v in np.c_[gx_.ravel(),gy_.ravel()] if pg.contains(_Q(*v)) and pg.exterior.distance(_Q(*v))>.5]];f_=_D(q_).simplices;f_=f_[[pg.contains(_Q(*q_[t].mean(0))) for t in f_]];w_=np.cross(np.c_[q_[f_[:,1]]-q_[f_[:,0]],np.zeros(len(f_))],np.c_[q_[f_[:,2]]-q_[f_[:,0]],np.zeros(len(f_))])[:,2]<0;f_[w_]=f_[w_][:,::-1];add(np.c_[q_,np.full(len(q_),b['lo']+.10)],f_,10,(.80,.71,.55))      # its floor
    for i in range(n):
        a,e=p[i],p[(i+1)%n];d=e[:2]-a[:2];l=np.hypot(*d);d/=l;nn=np.array([d[1],-d[0]]);
        if nn@(ctr-a[:2])<0: nn=-nn
        c=(a[:2]+e[:2])/2;zt=(a[2]+e[2])/2;ya=float(np.arctan2(d[1],d[0]));j=tr_.uniform(-.03,.05)
        box(c+nn*(.05+j)-nn*.10,ya,l-.022,.22,b['lo']-.4,zt-.10,8,np.array((.30,.235,.165))*tr_.uniform(.62,1.25))
        if i%9==0: tone_=tr_.uniform(.8,1.2)
        box(c-nn*.36,ya,l+(.012 if i%9!=8 else -.03),.84,zt-.22,zt+.015,8,np.array((.36,.30,.225))*tone_)
# ---------------- marram: tussocks leaning down wind, thick by the play and thinner away from it
line=np.concatenate([np.array(h_['line'])[None,i]+(np.array(h_['line'][i+1])-np.array(h_['line'][i]))*np.linspace(0,1,40)[:,None] for h_ in H for i in range(len(h_['line'])-1)])
from scipy.spatial import cKDTree
kt=cKDTree(line);Zs=np.asarray(Z[::4,::4]);gx=np.gradient(Zs,2.,axis=1);gy=np.gradient(Zs,2.,axis=0);import cv2
nr=np.random.default_rng(21);cl=cv2.resize(nr.random((int(h/2/14)+2,int(w/2/14)+2)).astype(np.float32),(w,h)[0:2] if 0 else (w,h),interpolation=cv2.INTER_CUBIC)
Pq=[];tot=0;N_=1500000;xs=nr.uniform(x0+4,x0+w*R-4,N_);ys=nr.uniform(y0+4,y0+h*R-4,N_);i_=((ys-y0)/R).astype(int);j_=((xs-x0)/R).astype(int);zz=Z[i_,j_];km=KIND[i_,j_];mm=MASK[i_,j_].astype(np.float32)/100;s1=np.hypot(gx[i_//4,j_//4],gy[i_//4,j_//4]);dst=kt.query(np.c_[xs,ys])[0]
mown=np.maximum(np.maximum(mm[:,0],mm[:,1]),np.maximum(mm[:,2]+3,mm[:,3]-1));crest=zz-cv2.blur(np.asarray(Z),(61,61))[i_,j_]
pr=np.where(cl[i_,j_]>.50,.75,.10)+np.clip(crest*.10,-.1,.5);pr=np.where(s1>.56,pr*.25,pr);pr*=np.interp(dst,[0,60,110,240],[1.0,1.0,.55,.28])
ok=(km==0)&(zz>4.4)&(mown<-7)&(nr.random(N_)<pr)&~((dst<16)&(mown<-20))
tl=np.array([h_['tees'][0] for h_ in H]);  # nothing tall just in front of a tee
for h_ in H:
    a=np.array(h_['tees'][0]);b=np.array((h_['bold'] or h_['line'])[1]);u=(b-a)/np.hypot(*(b-a));s_=(xs-a[0])*u[0]+(ys-a[1])*u[1];t_=abs((xs-a[0])*u[1]-(ys-a[1])*u[0]);ok&=~((s_>-14)&(s_<60)&(t_<5+.12*np.maximum(s_,0)))
idx=np.nonzero(ok)[0];print('tussocks',len(idx))
# tufts on the lips of the bunkers: shaggy round the blowouts and on the islands in them, a short fringe on part of each pot
er=np.random.default_rng(77);ex_=[];BK=[b for h_ in H_BK for b in h_['bk']]
from shapely.geometry import Polygon as _Pg
def _tuft(x,y,s,lim):
    b=MASK[ix(x,y)]/100.
    if b[2]<lim and b[1]<-1 and b[3]<-2 and kd(x,y) in(0,6): ex_.append((x,y,s))
for b in BK:
    if b['k']=='board': continue
    L_=_Pg(b['p']).exterior;n_=int(L_.length/(.20 if b['k']=='blow' else .13));f0=er.uniform(0,6.28,3)
    for i in range(n_):
        s_=i/n_*L_.length;q=L_.interpolate(s_);q2=L_.interpolate(s_+.3);nx,ny=(q2.y-q.y),-(q2.x-q.x);l_=np.hypot(nx,ny)+1e-6;nx/=l_;ny/=l_;cx_,cy_=_Pg(b['p']).centroid.coords[0]
        if nx*(q.x-cx_)+ny*(q.y-cy_)<0: nx,ny=-nx,-ny
        g_=.5+.3*np.sin(s_*.42+f0[0])+.3*np.sin(s_*.17+f0[1])
        if b['k']=='blow':
            if er.random()<g_*1.1: o_=er.exponential(.9)-.3;_tuft(q.x+nx*o_,q.y+ny*o_,er.uniform(.38,.85),.15)
        elif er.random()<np.clip(g_*1.6-.55,0,1): o_=er.uniform(.05,.8);_tuft(q.x+nx*o_,q.y+ny*o_,er.uniform(.20,.38),-.05)
    for x,y in b.get('isles',[]):
        for _ in range(60): a=er.uniform(0,6.28);r=2.2*er.random()**.6;_tuft(x+r*np.cos(a),y+r*np.sin(a)*.8,er.uniform(.45,.9),.1)
ex_=np.array(ex_);print('lip tufts',len(ex_));base=len(idx);xs=np.r_[xs[idx],ex_[:,0]];ys=np.r_[ys[idx],ex_[:,1]];zz=np.r_[zz[idx],[z_(a,b) for a,b in ex_[:,:2]]];dst=np.r_[dst[idx],np.full(len(ex_),30.)];smul=np.r_[np.ones(base),ex_[:,2]];idx=np.arange(len(xs))
K=len(idx);d_=dst[idx];sz=nr.uniform(.7,1.45,K)*np.where(d_<130,1,1.25)*smul
PR=dict(tuft=[[float(a),float(b),float(c)-.06,float(t),float(s),float(s)*1.15,int(l),float(q)] for a,b,c,t,s,l,q in zip(xs[idx],ys[idx],zz[idx],nr.uniform(0,6.283,K),sz,(np.arange(K)>=base),nr.random(K))],rock=[],gull=[])      # x,y,z,turn,width,height,kind (1: on the lip of a bunker),chance
# boulders fallen from the lips of the reef
KK=np.asarray(KIND);jj,ii=np.nonzero(KK[::3,::3]==1);sel=nr.integers(0,len(jj),1500)
for s in sel:
    x,y=x0+R*3*ii[s]+nr.uniform(-7,3),y0+R*3*jj[s]-nr.uniform(2,9)
    if not(x0+5<x<-120) or mk(x,y)[1]>-8 or kd(x,y)==3 and nr.random()<.93: continue
    r=min(nr.lognormal(-.75,.55),1.9);PR['rock'].append([x,y,z_(x,y)-r*.12,nr.uniform(0,6.28),2*r,2*r*nr.uniform(.7,1.),0,nr.random()])
# gulls
for k in range(70):
    c=((-352,868,26),(-390,1090,16),(118,551,42),(-60,1392,60),(-6,1,30),(-14,1604,45),(-300,440,24))[k%7];x,y,z=np.array(c)+nr.normal(0,1,3)*(26,26,7);a=nr.uniform(0,6.3);PR['gull'].append([x,y,z,a,.75,.75,0,nr.random()])
np.savez('data/tris.npz',P=np.concatenate(P).reshape(-1,9),N=np.concatenate(N).reshape(-1,9),C=np.concatenate(C),M=np.concatenate(M));json.dump(SOL,open('data/solids.json','w'));json.dump(PR,open('data/props.json','w'));print({k:len(v) for k,v in PR.items()},np.bincount(np.concatenate(M)));print('tris',sum(map(len,M)))
