import sys;sys.path.insert(0,'../greens');import greens as GRN;GD=GRN.load('greens.json')
import numpy as np,cv2,json,time
from shapely.geometry import Polygon,LineString,box as sbox,Point
from shapely.ops import unary_union
from shapely.affinity import scale
from spec import *

ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
_r=np.random.default_rng(7);_L=_r.random((512,512)).astype(np.float32)
class Grid:
    def __init__(s,x0,y0,x1,y1,r):
        s.x0,s.y0,s.r=x0,y0,r;s.w=int(round((x1-x0)/r));s.h=int(round((y1-y0)/r));s.x=(x0+r*np.arange(s.w)).astype(np.float32);s.y=(y0+r*np.arange(s.h)).astype(np.float32);s.X,s.Y=np.meshgrid(s.x,s.y)
    def n(s,sc,sd=0,ax=1.,rot=0.):      # value noise 0..1, sc metres; ax stretches along rot
        c,k=np.cos(rot),np.sin(rot);u=((s.X*c+s.Y*k)/(sc*ax)+sd*37.3)%510;v=((-s.X*k+s.Y*c)/sc+sd*61.7)%510
        fu=np.floor(u);fv=np.floor(v);du=u-fu;dv=v-fv;du=du*du*(3-2*du);dv=dv*dv*(3-2*dv)
        return cv2.remap(_L,(fu+du).astype(np.float32),(fv+dv).astype(np.float32),cv2.INTER_LINEAR)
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

R=.5;X0,Y0,X1,Y1=-450.,-60.,450.,1720.
T0=time.time();pr=lambda *a:print(*a,round(time.time()-T0),flush=True)
def rnd(p,r):
    p=Polygon(p).buffer(0) if not hasattr(p,'buffer') else p
    return p.buffer(-r).buffer(2*r).buffer(-r)
g=Grid(X0,Y0,X1,Y1,R);X,Y=g.X,g.Y
def segd(p):
    q=np.array(p.exterior.coords);D=np.full(X.shape,1e9,np.float32)
    for a,b in zip(q[:-1],q[1:]):
        e=b-a;L=float(e@e)
        if L<1e-6: continue
        t=np.clip(((X-a[0])*e[0]+(Y-a[1])*e[1])/L,0,1);D=np.minimum(D,(X-a[0]-t*e[0])**2+(Y-a[1]-t*e[1])**2)
    return np.sqrt(D).astype(np.float32)
L=[];Q=[]
for (c,w) in KEEL: L.append((c[0]-w,c[1]));Q.append((c[0]+w,c[1]))
keel=Polygon(L+Q[::-1]);V8=Polygon(VOID8);PIT=Polygon([(-206,836),(60,836),(60,478),(-226,478)])
keel0=unary_union([keel,V8]).difference(Polygon(JUT9));pit=max(PIT.difference(keel0.buffer(.01)).geoms,key=lambda a:a.area);lake=Polygon([(-416,1098),(-205,1080),(-104,1122),(-164,1210),(-172,1262),(-104,1330),(-60,1420),(-250,1470),(-420,1440)]).difference(V8.buffer(63,join_style=2,mitre_limit=2.2)).buffer(-2).buffer(2)
crest=V8.buffer(60,join_style=2,mitre_limit=1.6).difference(V8.buffer(5,join_style=2)).difference(keel0.buffer(4)).difference(sbox(-60,1000,200,1150)).difference(sbox(-26,1352,200,1500)).difference(lake.buffer(5))
crest=max(crest.geoms,key=lambda a:a.area) if hasattr(crest,'geoms') else crest
dK=g.sd(keel0,R);dK=np.sign(dK)*segd(keel0);dP=g.sd(pit,R);dL=g.sd(lake,R);pr('sd')
# parkland: long soft swells, quiet at every built edge
Z=(5.5*(g.fb(150,3,3)-.45)*2+2.6*(g.fb(52,7,2)-.5)*2).astype(np.float32)
kind=np.zeros(X.shape,np.uint8)
quiet=ss(3,46,-np.maximum(dK,dP))*ss(2,30,-dL)
Z*=quiet
# terraces against the rim, their fronts folded like a paper fan
zig=lambda y,p:np.abs(((y/p)%1)-.5)*2
def terr(side,y0,y1,p,rows):
    global Z,kind
    u=side*X-22*zig(Y,p);m=(Y>y0)&(Y<y1)
    en=np.minimum(Y-y0,y1-Y)
    for x_,z_ in rows:
        k=m&(u>x_)&(en>(x_-330)*.35);Z=np.where(k,np.maximum(Z*.25,0)*0+z_,Z);kind=np.where(m&(u>x_-1.2)&(u<=x_)&(en>(x_-330)*.35),1,kind);Z=np.where(m&(u>x_-1.2)&(u<=x_)&(en>(x_-330)*.35),z_+.7,Z)
terr(1,-60,385,118,[(322,7),(354,14),(386,21)]);terr(1,1010,1720,130,[(300,6),(340,13),(380,20)]);terr(-1,-60,280,124,[(326,7),(360,14),(392,21)]);terr(-1,880,1076,98,[(352,7),(388,14)]);terr(-1,1500,1720,120,[(330,7),(368,14)])
# the banked turn: three flat panels leaning in
O2=LineString([(250,388),(362,424),(396,508),(398,640)]);m_=np.ones((g.h//2,g.w//2),np.uint8);cv2.polylines(m_,[np.round((np.array(O2.coords)-[X0,Y0])*8).astype(np.int32)],False,0,1,shift=3)
d2=cv2.resize(cv2.distanceTransform(m_,cv2.DIST_L2,5),(g.w,g.h),interpolation=cv2.INTER_LINEAR);BW=64.
ins=(g.sd(Polygon(list(O2.coords)+[(300,700),(230,480)]),1.)>-1)
en=ss(0,60,(X-252))*ss(0,64,640-Y);bank=20*np.clip((BW-d2)/BW,0,1)**1.55*en
fl=g.sd(Polygon([(190,400),(258,390),(362,424),(396,508),(400,740),(300,740),(270,560),(190,500)]),1.)
fl2=13*np.clip((X-190)/105,0,1)-14*np.clip((Y-500-.55*(X-330))/82,0,1)*ss(292,316,X);fl2=cv2.GaussianBlur(np.maximum(fl2,0).astype(np.float32),(0,0),9)   # up to the corner, then a chute down the second leg
w2=ss(-16,4,fl);Z=Z*(1-w2)+fl2*w2;Z=np.where(ins,np.maximum(Z,Z+bank),Z)
out=(~ins)&(d2<5)&(en>.02);Z=np.where(out,np.maximum(Z,20*en+.8),Z);kind[out]=1
# the grass inside the turn stands up as a hill, so nobody goes straight at the green
hl=g.sd(Polygon([(206,560),(262,560),(296,604),(296,700),(230,742),(180,690)]),1.);Z=Z+15*ss(-10,34,hl)
# the hanging court of the checkerboard
Z=np.where(dP>0,-14,Z);kind[(dP>0)]=6
_bb=Polygon([b5(-2.5*CS-5,-3.5*CS-5),b5(2.5*CS+5,-3.5*CS-5),b5(2.5*CS+5,3.5*CS+5),b5(-2.5*CS-5,3.5*CS+5)]);dbb=g.sd(_bb,1.);kind[(dP>0)&(dbb<0)]=0;k=(dP>4)&(dP<9)&(dbb<-1);kind[k]=4;Z[k]+=1.4+.8*g.n(4,3)[k]
# the lake, a hand's breadth under its bank
Z=np.where(dL>0,.6,Z);kind[dL>0]=3;k=(dL<=0)&(dL>-1.4);Z=np.where(k,1.5,Z);kind[k]=0;Z=np.where((dL<=-1.4)&(dL>-30)&(dP<-5),np.maximum(Z,1.2*ss(-30,-2,dL)),Z)
pr('land')
# ---- golf masks
fw=[];gr=[];bk=[];te=[];B5=[]
for r,row in enumerate(BOARD):
    for c,ch in enumerate(row):
        p=Polygon([b5((c-2.5)*CS,(r-3.5)*CS),b5((c-1.5)*CS,(r-3.5)*CS),b5((c-1.5)*CS,(r-2.5)*CS),b5((c-2.5)*CS,(r-2.5)*CS)]);B5.append((r,c,ch,p))
for h in H:
    n=h['n']
    if n==5: F=unary_union([p.buffer(-.8) for r,c,ch,p in B5 if ch=='L']+[Polygon([(-158,560),(-108,552),(-112,522),(-152,528)])]);bb=[p.buffer(-.8) for r,c,ch,p in B5 if ch=='S']
    elif n==8: F=rnd(crest,4);bb=[rnd(b,2) for b in h['bk']]
    else: F=unary_union([rnd(p,{1:4,7:1.2,6:3,2:6}.get(n,4)) for p in h['fw']]);bb=[rnd(b,1.2 if n==7 else 2) for b in h['bk']]
    if n==1: F=unary_union([rnd(unary_union([Polygon(h['fw'][0])]+[Polygon(p) for p in FING]).buffer(9).buffer(-9),2)])
    h['_f'],h['_g'],h['_b']=F,rnd(scale(Polygon(h['green']),*([.86]*2 if n in(2,4,5,7,8,9) else [1,1])),3.5),bb
    q=GD[n];A=None if q.get('g') else g.sd(h['_g'],R);own=lambda x,y,A=A:-cv2.remap(A,((x-X0)/R).astype(np.float32),((y-Y0)/R).astype(np.float32),cv2.INTER_LINEAR);gp=h['_g']
    h['_q']=q=GRN.Green(q,own=own,seed=n);h['_g']=Polygon(GRN.edge(q)).buffer(0);sb=GRN.polys(q)      # greens.json: the green, its surface and the sand beside it
    if n!=5 and not q.q.get('keep'): j_=[i for i,b in enumerate(h['bk']) if Polygon(b).distance(gp)>14];h['bk']=[h['bk'][i] for i in j_];bb=[bb[i] for i in j_]
    h['bk']=list(h['bk'])+sb;bb=bb+[Polygon(b).buffer(0) for b in sb];h['_b']=bb;fw.append(F);gr.append(h['_g']);bk+=bb
    for i,tt in enumerate(h['tees']):
        d=np.array(h['line'][1])-np.array(tt);d=d/np.hypot(*d);n_=np.array([-d[1],d[0]]);tt=np.array(tt);te.append((Polygon([tt+d*5+n_*4,tt+d*5-n_*4,tt-d*5-n_*4,tt-d*5+n_*4]),n,i))
dF=g.sd(unary_union(fw),R);dG=g.sd(unary_union(gr),R);dB=g.sd(unary_union(bk),R);dT=g.sd(unary_union([t[0] for t in te]),R);pr('masks')
# fairway ground: small rolls, and a lean toward whatever the hole is about
bump=1.5*(g.fb(38,111,2)-.5)*2*.7+.5*(g.fb(15,112,2)-.5)*2
over=(dK<0)
tl=ss(-12,2,np.maximum(dF,dG))
f1=ss(-8,4,g.sd(Polygon(H[0]['fw'][0]),1.));Z=np.where(over,Z*(1-f1)+(.3+bump*.8*ss(2,26,-dK)+.034*np.minimum(-dK,70))*f1,Z)   # the 1st leans to the keel
f2=(g.sd(H[1]['_f'],1.)>-6)&(bank<.3);Z=Z+np.where(f2,bump*.6,0)
f4=ss(-10,4,g.sd(Polygon(H[3]['fw'][0]),1.));Z=np.where(over&(dP<-2),Z*(1-f4)+(.4+bump*ss(2,22,-dK)+.028*np.minimum(-dK,90))*f4,Z)
f8=ss(-6,3,g.sd(H[7]['_f'],1.));Z=np.where(over&(dL<-1.4),Z*(1-f8)+(.8+bump*.7*ss(3,18,-dK)+.030*(26+np.clip(dK,-60,0)))*f8,Z)
# the board
cu=(X-O5[0])*U5[0]+(Y-O5[1])*U5[1];cv=(X-O5[0])*V5[0]+(Y-O5[1])*V5[1]
for r,c,ch,p in B5:
    d=g.sd(p,R);m=(d>0)&(dP>.5);par=(r+c)%2
    z=-14+(1.9 if par else .3)
    if ch=='L': z=z+.022*(cu-(c-2)*CS)*(1 if par else -1)+.020*(cv-(r-3)*CS)*(-1 if r%2 else 1);Z=np.where(m,-14+(z+14)*ss(-.2,2.8,d),Z);kind[m]=9 if par else 0
    elif ch=='S': Z=np.where(m,-14.2,Z);kind[m]=0
    elif ch=='W': Z=np.where(m,-14.7,Z);kind[m&(d>1)]=3;kind[m&(d<=1)]=0;Z=np.where(m&(d<=1),-13.7,Z)
    else: Z=np.where(m,-13.4,Z);kind[m]=4;Z=np.where(m&(d<1),-13.2,Z);kind[m&(d<1)]=1
a5=ss(-3,1,g.sd(Polygon([(-170,556),(-100,548),(-104,482),(-172,486)]),1.));Z=np.where(dP>1,Z*(1-a5)+(-13.6+bump*.4)*a5,Z);kind[(a5>.5)&(dP>1)]=0
# the louvres
S=(X-T7[0])*U7[0]+(Y-T7[1])*U7[1];T=(X-T7[0])*N7[0]+(Y-T7[1])*N7[1];y7=H[6]['y0'];C7=circ(Y-y7).astype(np.float32)
sl=S-SL*T;end=LV[-1][1]
reg=ss(-92,-80,T)*ss(96,84,T)*ss(-20,20,S)*ss(560,540,S);Z=Z*(1-reg)+(.4+bump*.4)*reg
for i,(a,b) in enumerate(LV):
    inn=(np.abs(T)<43)
    slot=inn&(sl>b)&(sl<LV[i+1][0]) if i<len(LV)-1 else np.zeros_like(inn);Z=np.where(slot,-9.,Z);kind[slot]=2
    if i==0: slot=inn&(sl<a)&(sl>a-9);Z=np.where(slot,-9.,Z);kind[slot]=2
    lm=inn&(sl>=a)&(sl<=b);sc=(a+b)/2;yc=T7[1]+U7[1]*sc;zc=circ(yc-y7)+1.3;t_=(sl-a)/(b-a)
    zz=zc+.15*(sl-sc)+.55*np.sin(T/11+i*1.7)*.5+(.022 if i%2 else -.022)*T-C7
    Z=np.where(lm,zz,Z);kind[lm]=0
sm_=(T>46)&(T<80)&(S>90)&(S<522);w=ss(43,50,T)*ss(84,78,T)*ss(80,110,S)*ss(530,505,S);zc=circ(U7[1]*S)+1.6+.03*(T-62)*0+.5*bump-C7;Z=np.where(T>43.5,Z*(1-w)+zc*w,Z)
# ---- decks hung over the keel
DK=[]
def plane(poly,z,h,sx=0,sy=0,th=5.,nm=''):
    c=np.array(Polygon(poly).centroid.coords[0]);slope=-(c[1]-h['y0'])/RR if nm in('cradle','green1') else 0
    DK.append(dict(p=[list(map(float,q)) for q in poly],c=c.tolist(),z=float(z),gx=float(sx),gy=float(sy+slope),th=th,nm=nm))
dz=lambda d,x,y:d['z']+d['gx']*(x-d['c'][0])+d['gy']*(y-d['c'][1])
for k,p in enumerate(FING): plane(p,.6-.3*k*0,H[0],.018,.012*(-1)**k,5,'finger')
plane(GR1,1.0,H[0],.018,.010,6,'green1');plane(CRAD,-7.,H[5],.016,.006,3.2,'cradle')
# a hung green's own surface: metres over the deck's plane, on a 1 m grid
for h,nm in((H[0],'green1'),(H[5],'cradle')):
    d=[d for d in DK if d['nm']==nm][0];q=h['_q'];P_=np.array(d['p']);a,b=np.floor(P_.min(0))-1,np.ceil(P_.max(0))+2;gx_,gy_=np.meshgrid(np.arange(a[0],b[0]),np.arange(a[1],b[1]));sl_=-(d['c'][1]-h['y0'])/RR
    o_=(q.z(gx_,gy_)-d['gx']*(gx_-d['c'][0])-(d['gy']-sl_)*(gy_-d['c'][1]))*ss(5,1.5,q.sd(gx_,gy_));d['s']=[int(a[0]),int(a[1]),gx_.shape[1],gx_.shape[0],[int(v) for v in np.round(o_*1000).ravel()]]
# gangway slopes down from the bank to the cradle; the bridge is level
c=np.array(Polygon(GANG).centroid.coords[0]);plane(GANG,-3.3,H[5],7.4/43,0,2.2,'gang');plane(BRID,.5,H[3],0,0,4,'bridge');plane(WALK,-1.9,H[8],-.050,0,4,'walk')
te0=te
# ---- greens, tees, sand
for h in H:
    n=h['n']
    if n in(1,6): continue
    dg=g.sd(h['_g'],1.);p0=np.array(h['pin']);q=h['_q']
    zg=h['zg']+q.z(X,Y)-(circ(Y-h['y0'])-circ(p0[1]-h['y0']))
    wg=ss({9:-9,5:-5,3:-20,4:-16}.get(n,-15),1.,dg);wg=np.maximum(wg,ss(17,1.5,q.sdb(X,Y))*(dg>-26));wg=np.where((dK>-.2),0,wg);wg=np.where(dP<1,wg,wg) if n!=5 else np.where(dP>1,wg,0);Z=Z*(1-wg)+zg*wg;k=(wg>.4)&(kind==1);kind[k]=0;k=(dg>-5)&(kind!=2);kind[k]=0
# the 9th's green sits on a terrace down at the glass, with a wall behind
j=(X>118)&(Y>1440)&(Y<1590);w=ss(-30,-2,g.sd(Polygon([(150,1462),(222,1462),(226,1584),(150,1584)]),1.))
q=g.sd(Polygon(JUT9).union(Polygon([(140,1462),(222,1462),(226,1584),(150,1584)])).difference(keel0.buffer(.01)),1.);zz=H[8]['zg']+.012*(X-166)-(circ(Y-1476)-circ(1513-1476))+bump*.3
Z=np.where((q>0)&(dG<-9),zz,np.where((q>0)&(dG<0),zz*(1-ss(-9,0,dG))+Z*ss(-9,0,dG),Z));kind[(q>0)]=0
TP=[]
for h,tt in zip(H,TIPS):
    a=np.array(h['line'][1],float)-np.array(tt);a/=np.hypot(*a);b=np.array([-a[1],a[0]]);tt=np.array(tt);TP.append((Polygon([tt+a*7+b*6,tt+a*7-b*6,tt-a*7-b*6,tt-a*7+b*6]),h['n'],9))
for poly,n,i in TP+te:
    h=H[n-1];z=TZ[n-1] if i==9 else h['tz'][i];dd=g.sd(poly,1.)
    bl=ss(-5-z*.0-1.2,-1.2,dd) if n in(5,) and i==3 else ss(-4-abs(z)*(1.4 if n in(4,6,9) else 3.2),-1.,dd)   # steep on the holes over the glass, so the tee sees down past its own lip
    bl=np.where(dK>0,0,bl)
    if n==5: bl=np.where((dP>0)==(i==3),bl,0)
    if n==8 or n==1 or n==9: bl=np.where((dL>-1.4),0,bl)
    Z=Z*(1-bl)+z*bl;k=dd>-3;kind[k&(kind==1)]=0
db=ss(-.2,2.4,dB);Z=Z-1.4*db+.4*np.exp(-((dB+1.1)/1.)**2)*(dB<0)*(dG<-1.5)*(kind!=1)
# kerb along the keel, then its wall: planted ledges on white decks, glass at the bottom

gx=cv2.Sobel(cv2.GaussianBlur(dK,(0,0),6),cv2.CV_32F,1,0,ksize=3);gy=cv2.Sobel(cv2.GaussianBlur(dK,(0,0),6),cv2.CV_32F,0,1,ksize=3);ln=np.hypot(gx,gy)+1e-6;gx=np.round(gx/ln*24)/24;gy=np.round(gy/ln*24)/24;al=-gy*X+gx*Y
fin=((al/18.)%1<.12)*1.6*(dK<14);d=np.where(dK>0,np.maximum(dK-fin,.02),dK)
rim=cv2.dilate(np.where(dK<=0,Z,-99.).astype(np.float32),np.ones((3,3),np.uint8),iterations=4)
top=np.where(dP>-3,-14,0)
hi=Y>1400;prof=np.where(hi,np.interp(d,[0,3.4,3.41],[-5,-5,-14]),np.interp(d,[0,3.4,3.41,8.2,8.21],[-6,-6,-14.5,-14.5,-24])).astype(np.float32);prof=np.where(top<-5,np.minimum(prof,-19),prof)
ink=dK>0;Z=np.where(ink,np.where(dK<1.3,rim+(prof-rim)*np.clip(dK/1.3,0,1),prof),Z).astype(np.float32);kind[ink]=1;gl=ink&(d>np.where(hi,3.41,8.21));kind[gl]=2
pl=ink&(((d>.7)&(d<2.9))|((d>4.2)&(d<7.6)&~hi))&((al/18.)%1>.2)&(g.n(23,91)>.32);kind[pl]=4;Z[pl]+=1.1+1.3*g.n(3.1,33)[pl]
# rim glass band
rb=(np.abs(X)>424);Z=np.where(rb,5.,Z);kind[rb]=2;k=(np.abs(X)>422)&~rb;Z=np.where(k,np.maximum(Z,6),Z);kind[k]=1
# planting on the ground
wd=(g.fb(95,201,3)>.55)&(kind==0)&(np.maximum(np.maximum(dF,dG),np.maximum(dT,dB))<-16);kind[wd]=5
pr('done')
Z=Z.astype(np.float32);Z.tofile('data/Z.f32');kind.tofile('data/kind.u8')
mask=np.dstack([dF,dG,dB,dT]);(mask.clip(-30,30)*100).astype(np.int16).tofile('data/mask.i16')
lie=np.full(X.shape,1,np.uint8);lie[kind==1]=3;lie[kind==6]=3;lie[(dF>0)|(dT>0)]=4;lie[dG>0]=5;lie[dB>0]=6;lie[(kind==3)|((kind==2))|(dK>0)]=7;lie.tofile('data/lie.u8')
np.zeros(1)
json.dump(dict(near=[X0,Y0,R,g.w,g.h]),open('data/meta.json','w'));np.save('data/dk.npy',dK.astype(np.float32));json.dump(DK,open('data/decks.json','w'));GRN.save('data/greens.json',{h['n']:h['_q'] for h in H})
cc=lambda p:[list(map(list,q.exterior.coords)) for q in (p.geoms if hasattr(p,'geoms') else [p])]
json.dump([{**{k:v for k,v in h.items() if k[0]!='_'},'fpoly':cc(h['_f']),'gpoly':cc(h['_g'])} for h in H],open('data/holes.json','w'))
json.dump(dict(keel=cc(keel0),pit=cc(pit),lake=cc(lake),crest=cc(crest)),open('data/shapes.json','w'))
# quick plan
z=Z[::2,::2];k=kind[::2,::2];M=[a[::2,::2] for a in(dF,dG,dB,dT)]
gx=cv2.Sobel(z,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(z,cv2.CV_32F,0,1,ksize=3)/8;n=1/np.sqrt(1+gx*gx+gy*gy);sh=np.clip((-gx*.76+gy*.36+.54)*n,0,1)
pal=np.array([[70,130,90],[235,235,235],[60,20,10],[170,130,50],[120,80,160],[50,95,60],[200,205,205],[0,0,0],[0,0,0],[60,150,80]],float)[k];im=pal*(.4+1.0*sh[...,None])
for m,c in zip((M[0],M[1],M[2],M[3]),([60,190,80],[120,240,160],[200,235,250],[60,60,230])): im[m>0]=np.array(c)*(.4+1.0*sh[m>0][:,None])
im=np.clip(im,0,255).astype(np.uint8).copy();P2=lambda q:np.round(np.array(q)-[X0,Y0]).astype(np.int32)
for d in DK:
    o=im.copy();cv2.polylines(im,[P2(d['p'])],True,(255,255,255),2)
for h in H: cv2.polylines(im,[P2(h['line'])],False,(0,220,255),1)
cv2.imwrite('out/shade.jpg',im[::-1])
