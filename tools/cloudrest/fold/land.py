import numpy as np,cv2,json,sys,time
from shapely.geometry import Polygon,LineString,MultiPolygon,Point
from shapely.ops import unary_union
from spec import *
R=.5;X0,Y0,X1,Y1=-820.,-780.,780.,800.
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
_r=np.random.default_rng(7);_L=_r.random((512,512)).astype(np.float32)
class Grid:
    def __init__(s,x0,y0,x1,y1,r):
        s.x0,s.y0,s.r=x0,y0,r;s.w=int(round((x1-x0)/r));s.h=int(round((y1-y0)/r));s.x=(x0+r*np.arange(s.w)).astype(np.float32);s.y=(y0+r*np.arange(s.h)).astype(np.float32);s.X,s.Y=np.meshgrid(s.x,s.y)
    def n(s,sc,sd=0,ax=1.,rot=0.):      # value noise 0..1, sc metres; ax stretches along rot
        c,k=np.cos(rot),np.sin(rot);u=((s.X*c+s.Y*k)/(sc*ax)+sd*37.3)%512;v=((-s.X*k+s.Y*c)/sc+sd*61.7)%512
        fu=np.floor(u);fv=np.floor(v);du=u-fu;dv=v-fv;du=du*du*(3-2*du);dv=dv*dv*(3-2*dv)
        return cv2.remap(_L,(fu+du).astype(np.float32),(fv+dv).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    def fb(s,sc,sd=0,o=3,ax=1.,rot=0.):
        a=0;t=0
        for i in range(o): a=a+s.n(sc/2.03**i,sd+i*3.1,ax,rot)*.5**i;t+=.5**i
        return a/t
    def cell(s,sc,sd=0,rot=0.):
        c,k=np.cos(rot),np.sin(rot);u=np.floor((s.X*c+s.Y*k)/sc+sd*7.7).astype(int)&511;v=np.floor((-s.X*k+s.Y*c)/sc+sd*3.3).astype(int)&511;return _L[v,u]
    def sd(s,poly,rr=None):              # signed distance, + inside
        rr=rr or max(1.,s.r);w=int(s.w*s.r/rr)+1;h=int(s.h*s.r/rr)+1;m=np.zeros((h,w),np.uint8)
        polys=[poly] if isinstance(poly,Polygon) else list(poly.geoms)
        k=8
        for p in polys:
            cv2.fillPoly(m,[np.round((np.array(p.exterior.coords)-[s.x0,s.y0])/rr*k).astype(np.int32)]+[np.round((np.array(i.coords)-[s.x0,s.y0])/rr*k).astype(np.int32) for i in p.interiors],1,shift=3)
        d=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5);d=(d-np.sign(d)*.5)*rr
        d=cv2.GaussianBlur(d.astype(np.float32),(0,0),.8)
        if rr==s.r: return d[:s.h,:s.w]
        return cv2.remap(d,((s.X-s.x0)/rr),((s.Y-s.y0)/rr),cv2.INTER_LINEAR)
    def f(s,F,X=None): return cv2.remap(F,((s.X-0)),(s.Y),cv2.INTER_LINEAR)
def rnd(p,r=5):
    p=Polygon(p) if not isinstance(p,(Polygon,MultiPolygon)) else p
    return p.buffer(0).buffer(-r).buffer(2*r).buffer(-r)
smax=lambda a,b,k:np.maximum(a,b)+np.maximum(k-np.abs(a-b),0)**2/(4*k)
smin=lambda a,b,k:np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k)
def lin(X,Y,P,V=()):
    P=np.array(P,float);d=np.full(X.shape,1e9,np.float32);sg=np.zeros_like(d);S=np.zeros_like(d);v=[np.zeros_like(d) for _ in V];L=0
    for i in range(len(P)-1):
        a,b=P[i],P[i+1];e=b-a;l=np.hypot(*e)
        if l<1e-6: continue
        wx=X-a[0];wy=Y-a[1];t=np.clip((wx*e[0]+wy*e[1])/l**2,0,1).astype(np.float32);q=np.hypot(wx-e[0]*t,wy-e[1]*t);m=q<d
        d=np.where(m,q,d);sg=np.where(m,np.sign(wx*e[1]-wy*e[0]),sg);S=np.where(m,L+l*t,S);L+=l
        for k,A in enumerate(V): v[k]=np.where(m,A[i]+(A[i+1]-A[i])*t,v[k])
    return d,sg.astype(np.float32),S.astype(np.float32),v
class Co:   # the same on a coarse grid, brought back up: distances are smooth
    def __init__(s,g,k): s.g=g;s.k=k;s.X,s.Y=np.meshgrid(g.x[::k],g.y[::k])
    def up(s,a): 
        g=s.g;return cv2.remap(a.astype(np.float32),((g.X-g.x0)/(g.r*s.k)),((g.Y-g.y0)/(g.r*s.k)),cv2.INTER_LINEAR)
CLOUD=-22.
RBL=np.array(spline(ribbon_line(),5,False))
def crest(P):   # height and half width of the ribbon along itself
    n=len(P);x,y=P[:,0],P[:,1];r=np.random.default_rng(4);h=np.full(n,132.)
    kx=[-900,-600,-330,-185,-40,105,250,395,540,760];h=np.interp(x,kx,[190,165,128,150,126,140,122,150,134,140])
    h+=np.where((y>480)&(y<900),46*np.clip((y-480)/110,0,1),0)+np.where((y<-480)&(y>-900),40*np.clip((-480-y)/100,0,1),0)
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];q=np.arange(0,s[-1]+80,38);h+=np.interp(s,q,r.normal(0,11,len(q)))+np.interp(s,q[::3],r.normal(0,12,len(q[::3])))
    q3=np.arange(0,s[-1]+40,17);h+=np.interp(s,q3,r.normal(0,6.5,len(q3)))
    for (x0,y0,dep,wd) in((-676,250,62,34),(-352,-250,44,26),(-300,292,50,30),(-20,-330,40,22),(-88,340,46,30),(305,360,38,28),(-590,-330,52,30),(566,-330,46,36),(-60,180,26,18),(262,150,30,20),(500,230,24,20),(20,-540,30,22)):
        k=np.argmin(np.hypot(x-x0,y-y0));h-=dep*np.exp(-((s-s[k])/wd)**2)
    q2=np.arange(0,s[-1]+80,52);w=11.5+np.interp(s,q2,r.uniform(-5.5,8.5,len(q2)));return h,w
CH,CW=crest(RBL)
def floors(X,Y):
    F=[limb(k,Y) for k in 'ABCDE'];zN=np.interp(X,[-800,-480,105,560],[92,58,82,84])
    a=lambda xs,zs:np.interp(Y,xs,zs)
    W=a([-800,-60,0,60,800],[64,8,3,9,90])+np.clip(-700-X,0,400)*.42*ss(20,120,np.abs(Y-5))
    AB=a([-700,-500,-440,-320,-235,-170,-100,-30,0,40,150,300,460,700],[46,43,41,31,25,17,8,4,3,5,13,25,37,52]);BC=a([-760,-700,-600,-480,-380,-150,-90,-66,-44,0,40,150,215,300,420,480,700],[-46,-40,6,12,17,29,33,24,4.5,3,5,18,25,31,41,43,50])
    CDs=a([-800,-640,-440,-330,-200,-80,-30,0,40],[60,32,21.5,18,13,10,4,3,4.5]);CD=np.where(Y<40,CDs,4.5+.133*np.clip(Y-40,0,540)+.02*np.clip(Y-580,0,400))
    DE=a([-700,-150,-104,-80,-50,0,40,150,330,700],[-48,-46,5,7,4,3,5,14,31,48]);Ee=np.full_like(X,-48.)
    z=np.where(X<F[0],W,np.where(X<F[1],AB,np.where(X<F[2],BC,np.where(X<F[3],CD,np.where(X<F[4],DE,Ee)))));n_=ss(560,680,Y);z=z*(1-n_)+zN*n_;s_=ss(-610,-700,Y);z=z*(1-s_)-46*s_;return z.astype(np.float32)
def farland(X,Y,g):   # the same bed goes on in every direction: ribs of it stand in the cloud, higher and higher to the west and north
    n1=g.fb(900,61,3)-.5;n2=g.fb(260,62,3)-.5;q=(X+190*(2*np.abs(((Y+420*n1)/1280)%1-.5)-.5)*2+330*n1+70*n2)/300;f=np.abs((q%1)-.5)*2;d=(1-f)*150
    mt=ss(-300,-3600,X)+.9*ss(500,3400,Y)+.25*ss(-900,-3500,Y);H_=70+190*g.fb(520,63,3)+330*mt+90*(g.fb(170,64,2)-.5);on=ss(.36,.52,g.fb(620,65,2)+.22*np.clip(mt,0,1)-.10*ss(700,1700,X)-.05*ss(-900,-2000,Y))
    w=16+34*g.fb(200,66,2)+40*mt;z=H_-np.interp(d-w,[-60,0,6,30,48,90],[-6,0,14,.78*150,150,210])*(1+.8*mt);z=np.where(on>.02,z*on+(1-on)*(-60),-60)
    fl=-60+np.clip(mt-.35,0,2)*230;return np.maximum(z,fl).astype(np.float32)
def base(g,k=4):
    c=Co(g,k);X,Y=g.X,g.Y;hold=np.maximum(ss(430,470,c.X)*ss(60,110,c.Y)*ss(640,590,c.Y),ss(130,170,c.X)*ss(330,280,c.X)*ss(-60,-100,c.Y)*ss(-400,-360,c.Y))[...,None];wv=np.dstack([(g.fb(190,16,3)[::k,::k]-.5)*2*34+(g.fb(62,17,2)[::k,::k]-.5)*2*9,(g.fb(170,18,3)[::k,::k]-.5)*2*30])*(1-hold);d,sg,S,(h,w)=lin(c.X+wv[...,0],c.Y+wv[...,1],RBL,(CH,CW));sg=c.up(sg);d,h,w,S=map(c.up,(d,h,w,S));fl=c.up(floors(c.X+16*(g.fb(70,15,3)[::k,::k]-.5)*2*(np.abs(c.Y)>75),c.Y+20*(g.fb(60,14,3)[::k,::k]-.5)*2*ss(70,110,np.abs(c.Y))));dr,_,_,_=lin(c.X,c.Y,spline(RIVER,6,False));dr=c.up(dr)
    fl=fl+(1.3*(g.fb(34,111,2)-.5)*2+.5*(g.fb(13,112,2)-.5)*2)*ss(16,40,dr)*(fl>-20)
    # the stone: a rounded crest, a sheer fluted face with a ledge or two, a green apron of scree
    fl1=g.fb(38,21,3)-.5;fl2=g.fb(13,22,2)-.5;rib=np.abs(g.fb(19,23,2)-.5)*2
    D=d-w+7*fl1*2+3.0*fl2*2-2.6*(1-rib)**3*1.4+1.2*(g.cell(3.1,24,.5)-.5)
    H=h-fl;lg=.50+.24*(g.fb(150,25,2)-.5)*2;s=D/ (15+.045*H);z=np.where(D<0,h-2.6*np.clip((D+w)/np.maximum(w,1),0,1)**2-2.0*ss(-5,0,D),0)
    a=np.interp(s,[0,.10,.42,.50,.78,1],[0,.05,.44,.47,.86,1]);wall=h-4.6-(H-4.6)*a
    ap=fl+np.minimum(H*.20,24)*np.clip(1-(D-9)/(30+14*g.n(40,26)),0,1.4)**1.8;Z=np.where(D<0,z,np.maximum(wall,ap))
    crag=ss(.0,.05,s)*(1-ss(.95,1.1,s));Z=Z+crag*(3.2*(g.fb(9,27,2)-.5)*2+2.4*(g.cell(5.2,28,.2)-.5))
    Z=np.where(D>70,fl,Z);Z=np.maximum(Z,fl)
    # thinner beds beside it, broken into blades
    for off,sd_,am in((47,71,62),(-49,72,58),(78,73,40),(-82,74,44)):
        q=np.abs(sg*d-off-5*(g.fb(50,sd_,2)-.5)*2);on=(1-ss(-296,-284,X)*ss(-226,-238,X)*ss(120,150,Y)*ss(300,280,Y))*(1-ss(-140,-180,Y)*(X>limb('C',Y))*(X<limb('D',Y)))*(1-ss(-100,-60,X)*ss(50,80,Y)*ss(290,240,X))*(1-ss(-340,-380,Y)*ss(-360,-385,X)*ss(-610,-585,X))*ss(.55,.63,g.fb(95,sd_+4,2)+.16*(g.fb(24,sd_+5,2)-.5));ht=am*(.55+.9*g.fb(33,sd_+6,2))*on;th=3.2+3.2*g.fb(21,sd_+7,2)+2.2*fl2;dd=q-th;b=fl+ht-np.interp(dd,[0,1,3.2,6,9],[0,2,.55*70,70,100])*1.;Z=np.where((on>.03)&(d>18)&(ht>9),np.maximum(Z,b),Z)
    # the river's gates
    hw=33+5*(g.fb(45,31,2)-.5)*2;hw=hw+14*ss(480,540,X)-3*ss(-120,-60,X)*ss(60,20,X);gt=np.interp(dr-hw+2.5*(g.fb(11,32,2)-.5)*2+1.6*(g.cell(3.4,33,0.)-.5),[-9,0,2.5,6.5,8,13,17,24],[0,5,34,62,66,110,150,260]).astype(np.float32);cut=np.minimum(Z,fl+gt);Z=np.where((dr<70)&(d<75),cut,Z)
    return Z.astype(np.float32),d,S,dr,fl,D
def terraces(g,X,Y,Z,mask):   # old rice terraces: level treads round the bowl, earth banks between
    n=(g.fb(105,41,2)-.5)*2;h0=4.6+.133*np.clip(Y-44,0,540)+.0011*(X-(112+34*np.sin(Y/92)))**2*.55+5.5*n+2.2*(g.fb(38,42,2)-.5)*2
    st=3.7;q=h0/st;i=np.floor(q);f=q-i;return i,(i+ss(.80,.985,f))*st+.10*(f-.4)+1.9,f
def pools_sel(i,X,g,Y):   # which stretches of tread hold water, by step and by side
    a=np.floor((X+60*(g.n(170,44)-.5)*2+i*37)/74).astype(int);r=np.random.default_rng(12).random((64,64));return r[(i.astype(int))%64,a%64]
def green_shape(n,S,T):   # designed contour, metres over the green's level: tiers, bowls, spines
    e=lambda a,b,ra,rb:np.exp(-((S-a)/ra)**2-((T-b)/rb)**2)
    c=lambda x,lo,hi:np.clip(x,lo,hi)
    if n==1: return .017*c(S,-20,20)-.012*c(T,-20,22)+.42*ss(1.5,7.0,S*.55-T*.83+1)-.18*e(5,10,6,6)            # high back left shelf, a gathering low right
    if n==2: return .014*c(S,-14,20)+.52*ss(2.5,8.0,S-.018*T*T*.35)+.22*e(-6,-24,6,6)*-1+.16*e(-3,23,6,7)      # upper step along the back wall
    if n==3: return .012*c(S,-12,14)+1.05*ss(-2.2,2.6,T-.8-.22*S)*1.0-.010*T*0+.10*e(4,-18,6,7)                # two old paddies: the bank between them runs across
    if n==4: return .020*c(-S,-20,24)*.6+.016*c(T,-24,16)+.42*np.exp(-((S-3-.45*T)/4.2)**2)                      # falls away to the back left, with a spine across the elbow
    if n==5: return .012*c(S,-20,16)+.12*ss(8,17,S)+.24*np.exp(-((T-.9)/5.6)**2)*ss(-22,-8,S)*(1-.55*ss(4,14,S))-.010*np.abs(c(T,-14,14))  # a spine from the prow, shedding to both falls
    if n==6: return .55-1.15*np.exp(-((S+.5)/5.2)**2)+.012*c(np.abs(S)-10,0,14)-.010*c(T,-8,8)                    # the swale where the crack crosses
    if n==7: return .010*c(-S,-14,20)+.62*np.exp(-(T/4.6)**2)*(1-ss(0,11,S))-.30*e(1,-16,8,7)-.24*e(0,16,8,7)+.36*ss(7,12,S)  # the ridge comes on into the green: a bowl each side, a shelf behind
    if n==8: return .012*c(S,-20,22)+.50*ss(-1,4.4,S*.80+T*.60-6)+.46*ss(4,8.6,S*.55-T*.83-7.5)-.12*e(-10,-8,7,7)  # double plateau
    if n==9: return .015*c(S,-20,20)+.60*ss(1.5,6.5,-T-3.2+.1*S)+.20*np.exp(-((S+4)/3.6)**2)*ss(-6,2,T)
def smooth_union(l,S,T):
    d=None
    for a,b,ra,rb,t in l:
        k,s=np.cos(np.radians(t)),np.sin(np.radians(t));u=(S-a)*k+(T-b)*s;v=-(S-a)*s+(T-b)*k;q=np.sqrt((u/ra)**2+(v/rb)**2+1e-6);e=(1-q)*np.sqrt(u*u+v*v+1e-3)/np.maximum(q,.35);e=np.where(q<.35,min(ra,rb)*(1-q),e)
        d=e if d is None else smax(d,e,4.5)
    return d
def main():
    T0=time.time();pr=lambda *a:print(*a,round(time.time()-T0),flush=True)
    g=Grid(X0,Y0,X1,Y1,R);X,Y=g.X,g.Y;Z,d,Sr,dr,fl,Dn=base(g);kind=np.zeros(Z.shape,np.uint8);pr('base',Z.min(),Z.max())
    for h in H: h['_f']=unary_union([rnd(p,3) for p in h['fw']]) if h['fw'] else None;h['_b']=[Polygon(b['p']).buffer(0) for b in h['bk']]
    bmp=1.0*(g.fb(29,71,2)-.5)*2+.40*(g.fb(12,72,2)-.5)*2
    def corr(P,prof,hw,fe,lean=0,wall=None,bm=1.):
        nonlocal Z
        P=np.array(P,float);x0,y0=P.min(0)-150;x1,y1=P.max(0)+150;q=(slice(max(0,int((y0-Y0)/R)),int((y1-Y0)/R)),slice(max(0,int((x0-X0)/R)),int((x1-X0)/R)))
        xx,yy=X[q],Y[q];dd,sg,S,_=lin(xx,yy,P);S=cv2.GaussianBlur(S,(0,0),8);z=np.interp(S,[p[0] for p in prof],[p[1] for p in prof]).astype(np.float32);z=cv2.GaussianBlur(z,(0,0),7)
        w=np.interp(S,[p[0] for p in hw],[p[1] for p in hw]).astype(np.float32)*(.86+.28*g.fb(38,120+len(P),2)[q]);f=np.interp(S,[p[0] for p in fe],[p[1] for p in fe]).astype(np.float32) if isinstance(fe,list) else fe
        t=np.clip((dd-w)/f,0,1);k=1-t*t*(3-2*t);zz=z+bm*bmp[q]+lean*.01*np.clip(sg*dd,-45,45)
        if wall is not None: zz=zz+wall(dd*sg,S,w,xx,yy)
        Z[q]=Z[q]*(1-k)+zz*k
    L=lambda n:[tuple(p) for p in H[n-1]['line']]
    # 1: along under the wall, then up through the old gap and over
    corr(L(1),[(0,40.5),(60,37),(120,42),(170,52),(205,58),(228,60.5),(250,58),(290,44),(340,30),(385,26)],[(0,18),(90,24),(190,34),(235,30),(300,36),(385,30)],[(0,20),(200,20),(240,16),(300,18),(385,22)],lean=0,wall=lambda t,S,w,x,y:.055*np.clip(-t,-30,34)*ss(60,130,S)*ss(260,215,S)+.03*np.clip(t,-30,30)*ss(255,300,S))
    corr([RT(-196,258),RT(-190,356)],[(0,45.5),(28,45),(48,40),(98,38)],[(0,12),(98,14)],18)
    corr([RT(-190,400),RT(-184,520)],[(0,38),(30,42),(50,43.4),(120,45)],[(0,40),(30,54),(60,58),(120,58)],[(0,16),(60,7),(120,5)],bm=.4)
    # 3: terraces over the whole head of the valley
    c=Co(g,4);b3=Polygon([(-70,48),(-88,200),(-98,420),(-70,560),(-20,620),(120,650),(240,620),(300,540),(292,300),(268,120),(236,48),(140,44)]).buffer(0);k3=c.up(cv2.GaussianBlur((g.sd(b3,2.)[::4,::4]).astype(np.float32),(0,0),1));kk=ss(-6,14,k3)*ss(10,34,Dn)
    ti,tz,tf=terraces(g,X,Y,Z,None);Z=np.where(kk>0,Z*(1-kk)+np.maximum(tz,3.2)*kk,Z);Z=Z.astype(np.float32);pr('terraces')
    corr([(56,632),(112,508)],[(0,90),(36,89),(66,82),(100,74),(136,65)],[(0,12),(136,15)],18)
    df=g.sd(H[2]['_f'],1.);dg3=np.hypot(X-126,Y-92)
    sm=cv2.GaussianBlur(Z,(0,0),9/R);ez=.55*ss(-3,7,df);Z=Z*(1-ez)+sm*ez      # mown banks are eased, not cut
    # 4: the ledge on the outer face, with stone curtains let down across it
    e=X-(limb('E',Y)+26);yy=ss(92,122,Y+26*(g.fb(24,49,2)-.5)*2-.10*e);lip=99+15*(g.fb(64,51,3)-.5)*2+5*(g.fb(15,52,2)-.5)*2-.0009*(Y-330)**2*.5;zl=np.interp(Y,[100,152,190,260,336,430,548,610],[72,72,70.5,68,69,71,81,84]).astype(np.float32)+bmp-.022*np.clip(e-40,0,60)+.10*np.clip(26-e,0,26)
    on=ss(-14,2,e)*yy;off=ss(lip+3.2,lip,e);z4=np.where(e<lip,zl,-60.);wl=(e>-14)&(Y<590)&(Y>92);face=np.interp(e-lip,[0,1.5,5,7,12,18,26],[0,8,42,46,82,96,140]).astype(np.float32)
    keep=np.where(e<lip,zl,np.maximum(zl-face-3*(g.cell(4.5,53,.2)-.5),-48));k4=ss(-16,-2,e)*yy;Z=np.where(e>-16,Z*(1-k4)+keep*k4,Z);Z=np.where((e>40)&(yy<.98),np.where(yy>.5,keep,np.minimum(Z,-40)),Z)
    for yc,ln,ht,an in((478,34,34,.10),(414,46,44,-.16),(352,38,38,.20),(292,54,48,-.10),(232,40,40,.14),(186,47,50,-.16)):
        a_=e;b_=(Y-yc)-an*e;tip=ln+4*(g.fb(9,54,2)-.5)*2;th=(6.4-.055*a_)+1.6*(g.fb(7,55,2)-.5)*2;dd=np.minimum(th-np.abs(b_),tip-a_);zt=zl+ht*(1-.35*np.clip(a_/ln,0,1)**2)+3*(g.fb(6,56,2)-.5)*2;m=(a_>-6)&(dd>-3)&(yy>.4);Z=np.where(m,np.maximum(Z,zl+(zt-zl)*ss(-1.6,1.4,dd)),Z);kind[m&(dd>-1)]=1
    Z=Z.astype(np.float32);pr('curtains')
    # 5: down the last valley to the lip
    corr(L(5),[(0,46),(24,43),(55,34),(100,26),(150,19),(212,10),(262,5),(300,3.6),(330,3.4),(450,3.6)],[(0,14),(110,32),(230,40),(280,40),(330,28),(450,26)],[(0,20),(120,30),(260,26),(330,12),(450,10)],lean=0,wall=lambda t,S,w,x,y:-.035*np.clip(t,-40,40)*ss(60,120,S)*ss(260,200,S))
    # 6: a stub of the wall left standing beyond a gap
    dS=limb('D',Y);u=X-dS-.6*0;sl=lambda a,b,y=Y:ss(a-1.5,a+1.5,y)*ss(b+1.5,b-1.5,y);n6=4.4*(g.fb(17,57,3)-.5)*2+1.0*(g.cell(3.2,58,.1)-.5)
    zone=ss(-347,-341,Y+7*(g.fb(16,59,2)-.5)*2)*ss(-104,-109,Y+7*(g.fb(16,59,2)-.5)*2);Z=np.where((np.abs(u)<70)&(zone>.5),np.minimum(Z,fl+np.interp(np.abs(u)-20,[0,50],[24,0])),Z)
    def slab(ya,yb,hw,top,fr=1.):
        nonlocal Z
        hw=hw(Y) if callable(hw) else hw;q=np.minimum(hw-np.abs(u),np.minimum(Y-ya,yb-Y)*fr)+n6*.5;b=np.where(u>0,-46,fl);zz=np.interp(q,[-26,-14,-8,-5.5,-2.2,-.6,.5,2],[-150,-88,-46,-40,-12,-2.6,-.4,0]).astype(np.float32)+top;Z=np.maximum(Z,np.where(q>-30,np.maximum(zz,b),-999))
    slab(-194,-100,9.5,np.interp(Y,[-196,-184,-171,-158,-146,-100],[98,98.8,101.4,104.4,107.6,108]).astype(np.float32));
    slab(-330,-250,lambda y:np.interp(y,[-330,-316,-300,-287,-272,-258,-250],[10.5,12.2,10,8.8,9.6,11.2,10.0]).astype(np.float32),100.4)
    # the ledge under its west side: a miss there is a pitch back up
    tz6=94.6+.6*bmp;q=np.minimum(np.minimum(u+42+3*n6*.5,-7.0-u),np.minimum(Y+338,-242-Y))+n6*.6;Z=np.maximum(Z,np.where(q>-22,np.maximum(np.interp(q,[-22,-10,-4,-.5,1],[-120,-70,-24,-2,0]).astype(np.float32)+tz6,fl),-999))
    # 7: the core of the fold, a ridge dying away southward
    a7=np.abs(X+186+5*np.sin(Y/47));zr=np.interp(Y,[-700,-600,-480,-392,-362,-330,-290,-240,-190,-140,-100,-60,-52,-44],[-46,-12,13,19.2,21.5,27,36.5,46,52,58,70,77,72,32]).astype(np.float32);hw7=np.interp(Y,[-400,-350,-300,-200,-100,-60],[26,12,8.5,8.5,10,12]).astype(np.float32)+2.5*(g.fb(24,59,2)-.5)*2
    ft=np.interp(Y,[-400,-340,-260,-120],[34,30,27,24]).astype(np.float32);fz=np.interp(Y,[-700,-600,-480,-392,-340,-260,-170,-80],[-46,-10,14,18.6,20,24,29,33]).astype(np.float32)+bmp+.0016*np.minimum(np.abs(a7-78),40)**2*.8;t7=np.clip((a7-hw7)/ft,0,1);z7=np.maximum(zr,fz)*(1-ss(0,1,t7))+fz*ss(0,1,t7)
    k7=ss(-34,-44,-Y*0+Y*1.0)*ss(-600,-560,Y)*ss(42,24,np.maximum(0,60-d)) if 0 else ss(-40,-50,Y)*ss(-690,-640,Y)*ss(34,50,d)*((X>limb('B',Y))&(X<limb('C',Y)))
    Z=Z*(1-k7)+z7*k7
    # 8: river flats, and a perch for the tee
    f8=unary_union([H[7]['_f'],Polygon([(8,-46),(60,-52),(84,-20),(62,8),(20,4)])]);k8=ss(-13,1,g.sd(f8,1.));Z=Z*(1-k8)+(3.7+.75*bmp+.012*(dr-20))*k8
    corr([(-560,6),(-462,16)],[(0,16.5),(66,10.5),(98,6)],[(0,9),(98,12)],16)
    # 9: down into the court
    corr([(44,-88),*L(9)[1:]],[(0,19),(40,17),(85,12.5),(150,13),(200,14.5),(260,17),(330,20.5),(370,21.6)],[(0,12),(90,30),(200,34),(290,28),(370,34)],[(0,16),(100,20),(300,10),(370,6)],wall=lambda t,S,w,x,y:.04*np.clip(t,-34,34)*ss(90,130,S)*ss(260,210,S))
    ct=Polygon([(68,-408),(66,-482),(146,-482),(146,-408)]);kc=ss(-3,0,g.sd(ct,1.));Z=np.where(Y<-404,Z*(1-kc)+21.7*kc,Z)
    Z=Z.astype(np.float32);pr('holes')
    lim=1.05*R*0
    # ---- the river and its last island
    for P,w0 in((RIVER,None),(RIV_R,8.),(RIV_L,5.2)):
        P=spline(P,8,False);dd,_,_,_=lin(c.X,c.Y,P);dd=c.up(dd);w=(9.5+3.6*(g.fb(48,34,2)-.5)*2 if w0 is None else w0)+1.2*(g.fb(9,35,2)-.5)*2;w=np.where(X<LIPX,w,w)
        m=(dd<14+20)&(X<LIPX)&(X>X0);bank=np.interp(dd-w,[-1,0,2.2,5,16],[-.2,.05,1.5,2.4,60]).astype(np.float32);Z=np.where(m,np.where(dd<w,0,np.minimum(Z,bank)),Z);kind[m&(dd<w)]=4;kind[m&(dd>=w)&(dd<w+2.6)&(kind==0)]=5
    # the brink: a worn, curving edge, cut back in a horseshoe where each arm goes over, with a rock shoulder outside each
    bk_=((X>536)&(((Y<-31)&(Y>-74))|((Y>37)&(Y<78))));bz=3.4+2.2*(g.fb(13,171,3)-.5)*2+1.5*(g.cell(4.2,172,.2)-.5)+.10*np.clip(np.abs(Y-3)-36,0,30);eb=np.interp(Y,[-80,-68,-56,-45,-38,-34,-30,-25,-20,-16,-10,0,12,21,26,30,34,38,42,48,56,66,78],[560,585,603,612,612.5,609,602.5,599,602,609.5,617,621.5,619.5,614,609.5,604.5,602,604.5,609,606,592,573,556]).astype(np.float32);eb=eb+2.6*(g.fb(15,173,3)-.5)*2+1.5*(g.cell(3.4,174,.2)-.5)
    kb_=bk_&(X<eb)&(kind!=4)&(Z<bz);Z=np.where(kb_,bz,Z);kind[kb_]=1
    cw=g.sd(LineString([(548,34),(560,20),(572,10)]).buffer(6.5),R);Z=np.where(cw>-3,Z*(1-ss(-3,0,cw))+(3.0+.4*bmp)*ss(-3,0,cw),Z);kind[(cw>-1.2)]=0
    ed=X-eb;arm=kind==4;m=(ed>-4)&(np.abs(Y-2)<78)&(X>552);Z=np.where(m,np.minimum(Z,np.interp(ed+(1.6*(g.fb(7,175,2)-.5)*2+2.2*(g.fb(3.1,176,2)-.5))*(ed>1),[-4,-1.5,0,1.2,3,7,10,20,30],[99,4.6,3.0,-1.5,-12,-27,-31,-50,-60])),Z);Z=np.where((X>eb+17)&(np.abs(Y-2)<78)&(X>575),-48,Z)
    q=arm&(ed>-7)&(ed<1.2);Z=np.where(q,-.55*np.clip((ed+7)/7,0,1.2)**2,Z);tooth=q&(ed>-4.5)&(g.fb(4.6,177,2)>.60);Z=np.where(tooth,.5+3.2*(g.fb(4.6,177,2)-.60)*4,Z);kind[tooth]=1;kind[(kind==4)&(ed>1.0)&(X>560)]=1
    # ---- greens
    # a pool under the thread of water in the vault
    pd=np.hypot((X+443)/10.5,(Y+438)/8.5)+.16*(g.fb(9,38,2)-.5)*2;m=(pd<1)&(Dn>4);Z=np.where((pd<1.5)&(Dn>4),np.minimum(Z,43.0+np.clip(pd-1,0,1)*6),Z);Z=np.where(m,42.6,Z);kind[m]=4
    pr('river');dG=np.full(Z.shape,-60.,np.float32)
    for h in H:
        n=h['n'];p=h['pin'];u=np.array(h['u']);v=np.array([u[1],-u[0]]);q=(slice(int((p[1]-60-Y0)/R),int((p[1]+60-Y0)/R)),slice(int((p[0]-60-X0)/R),int((p[0]+60-X0)/R)));S=(X[q]-p[0])*u[0]+(Y[q]-p[1])*u[1];T=(X[q]-p[0])*v[0]+(Y[q]-p[1])*v[1]
        e=smooth_union(G[n]['l'],S,T)+.35*(g.fb(9,81+n,2)[q]-.5)*2;e=cv2.GaussianBlur(e.astype(np.float32),(0,0),1.2);dG[q]=np.maximum(dG[q],e);zg=G[n]['z']+green_shape(n,S,T);fo={1:9,2:7,3:5,4:8,5:5,6:2.4,7:10,8:11,9:7}[n];wg=ss(-fo,-.6,e);Z[q]=Z[q]*(1-wg)+zg*wg;h['zg']=float(G[n]['z'])
        cs,_=cv2.findContours(((e>0)*255).astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cn=max(cs,key=cv2.contourArea)[:,0,:];h['green']=[[float(X[q][0,0]+a*R),float(Y[q][0,0]+b*R)] for a,b in cn[::3]];h['garea']=round(float((e>0).sum()*R*R))
    for h in H:       # mown ground in front of each green
        n=h['n'];p=np.array(h['pin']);u=np.array(h['u'])
        ap={7:[LineString([(-138,-352),(-170,-378)]).buffer(9),LineString([(-236,-354),(-203,-380)]).buffer(9),LineString([(-186,-340),(-186,-390)]).buffer(6)],6:[],2:[LineString([RT(-208,452),RT(-203,470)]).buffer(6)]}.get(n,[LineString([tuple(p-u*44),tuple(p-u*6)]).buffer({1:10,3:10,4:11,5:8,8:14,9:10}.get(n,10))])
        if ap: h['_f']=unary_union([h['_f']]+ap).buffer(5).buffer(-5)
    te=[]
    for h in H:
        for i,tt in enumerate(h['tees']+[TIPS[h['n']]]):
            r0=(h['routes'][0] if h['routes'] else h['line']);to=np.array(r0[1] if h['n']!=7 else (-186,-300));w_=to-np.array(tt);w_=w_/np.hypot(*w_);n_=np.array([-w_[1],w_[0]]);tt=np.array(tt);te.append((Polygon([tt+w_*4.6+n_*3.4,tt+w_*4.6-n_*3.4,tt-w_*4.6-n_*3.4,tt-w_*4.6+n_*3.4]),h['n'],i))
    TZ={(1,0):43,(3,0):91,(3,1):82.5,(3,2):75,(3,3):67.4,(3,4):92.5,(6,4):108.8,(7,4):78.5,(8,4):18.5,(9,4):22.5,(2,0):47,(2,1):44.5,(2,2):42,(2,3):41,(1,1):42,(4,0):90,(4,1):86.5,(4,2):81.5,(4,3):78,(5,0):46,(5,1):42.5,(5,2):33.5,(5,3):28.5,(7,0):79,(7,1):75,(7,2):70,(7,3):65.5,(8,0):18,(8,1):15,(8,2):12,(8,3):9.5,(9,0):21,(9,1):18.5,(6,0):108.4,(6,1):105.2,(6,2):102.2,(6,3):99.4}
    for pl,n_,i in te:
        c0=np.array(pl.centroid.coords[0]);a_,b_=int((c0[1]-Y0)/R),int((c0[0]-X0)/R);z=TZ.get((n_,i),float(np.percentile(Z[a_-8:a_+9,b_-8:b_+9],70))+.5);q=(slice(a_-50,a_+50),slice(b_-50,b_+50));gq=Grid(X[q][0,0],Y[q][0,0],X[q][0,0]+50,Y[q][0,0]+50,R);dd=gq.sd(pl,R)[:100,:100];wt=ss(-7,-.6,dd) if n_!=6 else ss(-3,-.4,dd);Z[q]=Z[q]*(1-wt)+z*wt;kind[q][dd>-3]=0;H[n_-1].setdefault('tz',[]).append(round(z,2))
    dT=g.sd(unary_union([x[0] for x in te]),R);dF=np.full(Z.shape,-60.,np.float32)
    for h in H:
        if h['_f'] is not None: dF=np.maximum(dF,g.sd(h['_f'],R))
    # mown ledge under the Wafer, and the approach apron at each green
    lf=g.sd(Polygon([(180,-252),(176,-290),(178,-326),(198,-330),(203,-300),(205,-262),(203,-248)]).buffer(-3),R);dF=np.maximum(dF,lf)
    dF=dF+1.7*(g.fb(21,83,2)-.5)*2*(dF>-14)
    # ---- sand
    ed2=.8*(g.fb(5.5,161,2)-.5)*2+.35*(g.n(1.7,162)-.5)*2;dB=np.full(Z.shape,-60.,np.float32);kb=np.zeros(Z.shape,np.uint8)
    for h in H:
        for b,q_ in zip(h['bk'],h['_b']):
            x_,y_,xx_,yy_=q_.bounds;m=14;q=(slice(int((y_-m-Y0)/R),int((yy_+m-Y0)/R)),slice(int((x_-m-X0)/R),int((xx_+m-X0)/R)));gq=Grid(X[q][0,0],Y[q][0,0],X[q][0,0]+R*X[q].shape[1],Y[q][0,0]+R*X[q].shape[0],R);dd=gq.sd(q_,R)[:X[q].shape[0],:X[q].shape[1]]
            if b['k']=='rake': dd=np.minimum(dd,-dG[q]-1.6)
            else: dd=dd+ed2[q]*(.5 if b['k'] in('paddy','pot') else 1);dd=np.minimum(dd,-dG[q]-1.3)
            for ix,iy in b['isles']: dd=np.minimum(dd,np.hypot(X[q]-ix,(Y[q]-iy)*1.2)-2.4+ed2[q])
            z=Z[q];r0=z[(dd>-1)&(dd<.6)];dd=np.minimum(dd,(5.2-(z-max(b.get('lo',-99),float(np.percentile(r0,12)))))*.9+ed2[q]) if r0.size and b['k']!='rake' else dd;dd=np.minimum(dd,(z-b['lo']+.4)*1.5) if 'lo' in b else dd;dd=np.minimum(dd,-dT[q]-3);ring=z[(dd>-1)&(dd<.6)]
            if not ring.size: print('no sand',h['n'],b['k']);continue
            lo=max(b.get('lo',-99),float(np.percentile(ring,12)));dep={'scar':1.15,'mouth':2.1,'paddy':.7,'bar':.55,'pot':1.6,'rake':.22}[b['k']];dep=b.get('dep',dep)
            if b['k']=='rake': fz_=lo-dep;w=ss(-.1,.5,dd)
            else: fz_=np.minimum(z-dep*.7,lo-dep*.45+(.34 if not b.get('gs') else .12)*np.clip(z-lo,0,None));fz_=np.maximum(fz_,z-6.5)+.18*(gq.fb(7,163,2)[:z.shape[0],:z.shape[1]]-.5)*2;w=.5*ss(-.15,.7,dd)+.5*ss(-.15,2.4 if b['k']!='bar' else 5,dd)
            hi=ss(-.5,1.5,z-lo)*(b['k'] in('scar','mouth'));Z[q]=np.where(dd>-.15,z*(1-w)+fz_*w,z+(.03+.42*hi)*np.exp(-((dd+1.3)/1.1)**2)*(dG[q]<-1.5));dB[q]=np.maximum(dB[q],dd);kb[q][dd>-1]={'bar':8,'rake':7,'paddy':6}.get(b['k'],6)
    kind[(dB>-.6)&(dB>-30)]=kb[(dB>-.6)&(dB>-30)]
    # ---- flooded steps: level water behind a low earth lip
    ti=ti.astype(int);sel=pools_sel(ti,X,g,Y);gm=np.maximum(np.maximum(dF,dG),np.maximum(dT,dB));near=ss(-60,-10,gm);wet=(kk>.96)&(tf<.76)&(tf>.03)&(sel<.60+.16*near)&(gm<-5.5)&(Z<76)&(Y>70)
    wet&=cv2.blur((np.abs(Z-np.where(kk>0,tz,Z))<.35).astype(np.float32),(5,5))>.9
    w8=cv2.morphologyEx(wet.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8));nl,lb,st,_=cv2.connectedComponentsWithStats(w8,connectivity=4);ok=st[:,4]>420;ok[0]=False;wl_=np.zeros(nl,np.float32);idx=np.where(ok)[0]
    for i in idx: a,b,w_,h_,_n=st[i];s_=lb[b:b+h_,a:a+w_]==i;wl_[i]=np.percentile(Z[b:b+h_,a:a+w_][s_],30)
    m=ok[lb];Z=np.where(m,wl_[lb]-.05,Z);kind[m]=4;rim=(cv2.dilate(m.astype(np.uint8),np.ones((5,5),np.uint8))>0)&~m;Z=np.where(rim,np.maximum(Z,cv2.dilate(np.where(m,Z,-99).astype(np.float32),np.ones((7,7),np.uint8))+.28),Z)
    tea=(kk>.9)&(kind==0)&(sel>.80)&(gm<-8)&(tf<.8);kind[tea]=3
    Z=np.where((kind==0)|(kind==5),cv2.GaussianBlur(Z,(0,0),.8),Z)
    # join the far land at the window's edge
    q=np.minimum(np.minimum(X-X0,X1-X),np.minimum(Y-Y0,Y1-Y));kj=ss(0,70,q)
    c2=Co(g,8);gc=Grid(X0,Y0,X1+4,Y1+4,4.);fz=farland(gc.X,gc.Y,gc);fz=cv2.remap(fz,(X-X0)/4,(Y-Y0)/4,cv2.INTER_LINEAR);Z=Z*kj+fz*(1-kj)
    cl_=CLOUD+2.6*(g.fb(60,91,3)-.5)*2+1.0*(g.fb(17,92,2)-.5)*2;m=Z<cl_;Z=np.where(m,cl_,Z);kind[m]=9
    st_=(kind==0)&(np.maximum(gm,-60)<-1.5)
    mask=np.dstack([dF,dG,dB,dT]).astype(np.float32);Z.astype(np.float32).tofile('data/Z.f32');kind.tofile('data/kind.u8');(mask.clip(-30,30)*100).astype(np.int16).tofile('data/mask.i16')
    Z=Z.astype(np.float32);gx=cv2.Sobel(Z,cv2.CV_32F,1,0,ksize=3)/8/R;gy=cv2.Sobel(Z,cv2.CV_32F,0,1,ksize=3)/8/R;sl=np.hypot(gx,gy)
    lie=np.full(X.shape,2,np.uint8);lie[sl>1.1]=3;lie[gm>-9]=1;lie[kind==5]=8;lie[(kind==1)&(gm<-1)]=3;lie[(dF>0)|(dT>0)]=4;lie[dG>-2.4]=4;lie[dG>0]=5;lie[dB>0]=6;lie[kind==4]=7;lie[kind==9]=9;lie.tofile('data/lie.u8')
    json.dump(dict(near=[X0,Y0,R,g.w,g.h]),open('data/meta.json','w'));out=[{k:v for k,v in h.items() if not k.startswith('_')} for h in H]
    for o,h in zip(out,H): o['fpoly']=[] if h['_f'] is None else [list(map(list,p.exterior.coords)) for p in ([h['_f']] if isinstance(h['_f'],Polygon) else h['_f'].geoms)]
    json.dump(out,open('data/holes.json','w'),default=lambda a:np.asarray(a).tolist());pr('done',[(o['n'],o['garea']) for o in out])
def far():
    g=Grid(-7200,-7200,7200,7200,8.);Z=farland(g.X,g.Y,g);h_,w_=int(round((Y1-Y0)/R)),int(round((X1-X0)/R));N=np.fromfile('data/Z.f32',np.float32).reshape(h_,w_);a=cv2.resize(N,None,fx=R/8,fy=R/8,interpolation=cv2.INTER_AREA);i=int((Y0-g.y0)/8);j=int((X0-g.x0)/8);Z[i:i+a.shape[0],j:j+a.shape[1]]=a
    cl_=CLOUD+9*(g.fb(330,93,3)-.5)*2;k=(Z<cl_).astype(np.uint8)*9;Z=np.maximum(Z,cl_);Z.astype(np.float32).tofile('data/ZF.f32');k.tofile('data/kindF.u8');m=json.load(open('data/meta.json'));m['far']=[g.x0,g.y0,g.r,g.w,g.h];json.dump(m,open('data/meta.json','w'))
def shade():
    m=json.load(open('data/meta.json'))['near'];w,h=m[3],m[4];s_=2;Z=np.fromfile('data/Z.f32',np.float32).reshape(h,w)[::s_,::s_].copy();kind=np.fromfile('data/kind.u8',np.uint8).reshape(h,w)[::s_,::s_];M=np.memmap('data/mask.i16',np.int16,'r',shape=(h,w,4))[::s_,::s_].astype(np.float32)/100
    r=R*s_;gx=cv2.Sobel(Z,cv2.CV_32F,1,0,ksize=3)/8/r;gy=cv2.Sobel(Z,cv2.CV_32F,0,1,ksize=3)/8/r;n=1/np.sqrt(1+gx*gx+gy*gy);S=np.array([-.45,.55,.7]);S/=np.linalg.norm(S);sh=np.clip((-gx*S[0]-gy*S[1]+S[2])*n,0,1)
    pal=np.array([[95,150,125],[120,130,140],[0,0,0],[60,110,80],[190,150,70],[170,185,190],[190,225,240],[210,220,225],[180,200,210],[245,240,235]],float)[kind];im=pal*(.35+.8*sh[...,None]);im[(n<.62)&(kind==0)]*=.75
    for q,c in((M[...,0],(60,170,90)),(M[...,1],(110,240,150)),(M[...,3],(90,220,250)),(M[...,2],(215,240,250))): im[q>0]=np.array(c)*(.5+.6*sh[q>0][:,None])
    im=np.clip(im,0,255).astype(np.uint8)[::-1].copy()
    P=lambda q:(int((q[0]-X0)/r),int(im.shape[0]-(q[1]-Y0)/r))
    for h in H:
        for rt in(h['routes'] or [h['line']]): cv2.polylines(im,[np.array([P(q) for q in rt])],False,(255,255,255),2,cv2.LINE_AA)
        cv2.putText(im,str(h['no']),P(h['tees'][0]),0,1.1,(0,0,255),3,cv2.LINE_AA);cv2.circle(im,P(h['pin']),5,(0,0,255),-1)
    cv2.imwrite('out/shade.png',im)
if __name__=='__main__': {'main':main,'far':far,'shade':shade}[sys.argv[1]]()
