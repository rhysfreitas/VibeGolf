import numpy as np,cv2,json,sys,time,os
from shapely.geometry import Polygon,LineString,MultiPolygon,Point,box as sbox
from shapely.ops import unary_union
from spec import *
R=.5;X0,Y0,X1,Y1=-460.,-140.,460.,1900.
from util import Grid,spline,ss,_L
def sdx(g,poly):   # exact distance (the quick one is eight-sided, which shows on a small round pot)
    k=4;m=np.zeros((g.h*k,g.w*k),np.uint8) if g.w<900 else None
    if m is None: raise ValueError('window only')
    for p in ([poly] if isinstance(poly,Polygon) else list(poly.geoms)): cv2.fillPoly(m,[np.round(((np.array(p.exterior.coords)-[g.x0,g.y0])/g.r+.5)*k*16-8).astype(np.int32)],1,shift=4)
    d=cv2.distanceTransform(m,cv2.DIST_L2,cv2.DIST_MASK_PRECISE)-cv2.distanceTransform(1-m,cv2.DIST_L2,cv2.DIST_MASK_PRECISE);return cv2.resize(cv2.GaussianBlur((d*g.r/k).astype(np.float32),(0,0),k*.35),(g.w,g.h),interpolation=cv2.INTER_AREA)
def win(g,polys,m=34):
    out=np.full(g.X.shape,-30.,np.float32)
    for q in polys: x_,y_,X_,Y_=q.bounds;sl=(slice(int((y_-m-g.y0)/R),int((Y_+m-g.y0)/R)),slice(int((x_-m-g.x0)/R),int((X_+m-g.x0)/R)));gq=Grid(g.x0+sl[1].start*R,g.y0+sl[0].start*R,g.x0+sl[1].stop*R,g.y0+sl[0].stop*R,R);out[sl]=np.maximum(out[sl],sdx(gq,q))
    return out
def rnd(p,r=5):
    p=Polygon(p) if not isinstance(p,(Polygon,MultiPolygon)) else p
    return p.buffer(0).buffer(-r).buffer(2*r).buffer(-r)
smax=lambda a,b,k:np.maximum(a,b)+np.maximum(k-np.abs(a-b),0)**2/(4*k)
smin=lambda a,b,k:np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k)
WD=np.array([.79,-.613])       # the way the storms blow: from the north-west
def lin(g,P,V=()):             # distance to a line, signed side (+ right), values along
    P=np.array(P,float);d=np.full(g.X.shape,1e9,np.float32);sg=np.zeros_like(d);S=np.zeros_like(d);v=[np.zeros_like(d) for _ in V];L=0
    for i in range(len(P)-1):
        a,b=P[i],P[i+1];e=b-a;l=np.hypot(*e);wx=g.X-a[0];wy=g.Y-a[1];t=np.clip((wx*e[0]+wy*e[1])/l**2,0,1).astype(np.float32);q=np.hypot(wx-e[0]*t,wy-e[1]*t);m=q<d
        d=np.where(m,q,d);sg=np.where(m,np.sign(wx*e[1]-wy*e[0]),sg);S=np.where(m,L+l*t,S);L+=l
        for k,A in enumerate(V): v[k]=np.where(m,A[i]+(A[i+1]-A[i])*t,v[k])
    return d.astype(np.float32),sg.astype(np.float32),S.astype(np.float32),v
COASTW=[(-3000,-900),(-600,-420),(-140,-300),(60,-262),(300,-236),(480,-228),(560,-250),(640,-262),(760,-258),(980,-268),(1200,-250),(1330,-232),(1500,-196),(1660,-128),(1760,-40),(1822,60),(1846,130)]
COASTE=[(1846,130),(1810,205),(1700,262),(1560,300),(1380,326),(1240,322),(1130,318),(1030,330),(980,290),(930,232),(890,214),(850,226),(800,270),(740,300),(660,318),(560,330),(470,344),(380,330),(240,352),(120,420),(0,600),(-300,1000),(-3000,1500)]
def coast(g):   # + inland
    y=[p[0] for p in COASTW]+[p[0] for p in COASTE[1:]];x=[p[1] for p in COASTW]+[p[1] for p in COASTE[1:]]
    p=spline(np.array([(a,b) for a,b in zip(x,y)]),6,False);return g.sd(Polygon(p).buffer(0),max(2.,g.r))
# where the dunes stand and how high: x,y,radius,height
DUNES=[(-32,246,48,50),(-66,290,42,40),(12,226,44,38),(-92,332,30,18),(52,208,36,18),(54,354,48,52),(20,396,42,42),(98,336,46,32),(-12,424,28,17),(-100,268,34,14),(-130,300,26,9),
 (110,330,50,17),(170,300,50,15),(200,380,60,15),(240,300,50,13),(120,420,36,13),(-60,200,34,14),(-110,250,34,11),
 (-70,720,40,20),(-84,800,38,25),(-76,890,40,29),(-60,980,44,30),(-72,1070,42,27),(-60,1150,46,24),(-10,760,50,22),(0,860,52,27),(10,960,52,26),(30,1050,52,24),(60,1120,56,26),(120,1090,46,22),(20,1180,60,24),(100,1200,60,26),(60,740,46,15),
 (170,1180,60,26),(180,1260,56,31),(210,1306,48,40),(236,1340,46,42),(262,1290,42,33),(268,1392,40,42),(272,1456,40,36),(252,1490,36,33),(236,1552,38,32),(222,1618,36,27),(214,1680,30,15),(290,1330,34,20),(152,1338,50,40),(134,1416,46,40),(122,1494,42,36),(100,1566,40,31),(104,1640,28,14),(284,1530,34,12),
 (90,1280,60,24),(60,1370,56,22),(66,1460,48,22),(50,1540,40,17),(-104,1330,36,10),(-130,1420,40,15),(-110,1510,42,17),(-80,1600,44,18),(-40,1680,42,18),(20,1710,34,15),(74,1698,30,24),(100,1682,24,20),(40,1770,32,15),(98,1800,34,13),(158,1776,26,11),(6,1650,24,9),
 (200,1130,46,17),(256,1230,34,20),(286,1214,28,10),(236,1090,24,6),(40,900,40,20),(60,820,40,19),(110,760,34,14),(120,700,30,11),(250,750,24,9),(262,690,26,8)]
def floor_(g,c): return np.interp(c,[-900,-120,-60,-14,0,22,40,54,70,160],[-9,-3.6,-2.4,-.9,0,1.3,2.6,4.2,6.0,7.0]).astype(np.float32)
def dunes(g,near=True):
    X,Y=g.X,g.Y;A=np.zeros(X.shape,np.float32)
    for x,y,r,h in DUNES:
        w=max(0,int((x-2.4*r-g.x0)/g.r)),max(0,int((y-2.4*r-g.y0)/g.r)),int((x+2.4*r-g.x0)/g.r),int((y+2.4*r-g.y0)/g.r)
        q=(slice(w[1],max(w[3],0)),slice(w[0],max(w[2],0)))
        if A[q].size: A[q]=np.maximum(A[q],smax(A[q],h*np.exp(-((X[q]-x)**2+(Y[q]-y)**2)/(1.15*r*r)).astype(np.float32),5.)*1.)
    # wave trains square to the storm wind, sharp-crested, slip face down wind
    u=X*WD[0]+Y*WD[1];v=-X*WD[1]+Y*WD[0]
    def train(lam,sd,wob):
        p=(u+wob*lam*(g.fb(lam*1.5,sd,3)-.5)*2)/lam;f=p-np.floor(p);return np.where(f<.70,ss(0,1,f/.70)*.4+.6*(f/.70),1-(f-.70)/.30)
    t1=train(88,3,.62);t2=train(37,9,.55);n=g.fb(70,21,3);A=cv2.GaussianBlur(A,(0,0),4/g.r)
    return A*(.66+.40*(t1-.45)+.17*(t2-.45)*ss(6,16,A)+.34*(n-.5)*2)
def bumps(g): return 1.15*(g.fb(27,111,2)-.5)*2+.42*(g.fb(11,112,2)-.5)*2
def ribs(g,Z,gaps=True):
    s=g.X*SD[0]+g.Y*SD[1];q0=g.X*DP[0]+g.Y*DP[1]+7*(g.fb(90,41,3)-.5)*2+1.6*(g.fb(14,42,2)-.5)*2+1.0*(g.cell(4.2,43,np.radians(17))-.5);out=np.full(Z.shape,-50.,np.float32);global RQ;RQ=np.full(Z.shape,99.,np.float32)
    allc=[(c,1.,k) for k,c in enumerate(ribc)]+[(ribc[0]-84*k,.92,-1) for k in range(1,9)]+[(ribc[-1]+82*k,.92,-1) for k in range(1,9)]
    for c,m,k in allc:
        q=q0-c;H_=5.0*m*(.86+.3*g.n(46,50+k))*(1-.25*ss(-285,-430,g.X))*(1-.5*ss(-440,-900,g.X));L=36+6*(g.n(60,70+k)-.5)
        h=np.where(q<0,np.interp(q,[-3.2,-2.6,-1.5,-1.2,-.3,0],[-9,.0,.42,.55,.92,1.0]),1-np.maximum(q,0)/L)*H_
        # broken places along the lip
        br=ss(.60,.70,g.fb(30,80+k,2))*ss(-262,-285,g.X) if near_(g) else 0;h=h-5*br
        for r_,p_,w_ in GAPS:
            if r_==k and gaps: h=h-9*ss(w_+5,w_-2,np.abs(s-p_))
        RQ=np.where(h>out,q,RQ).astype(np.float32);out=np.maximum(out,h)
    b=1.4*np.ones_like(Z);top=np.minimum(Z,2.6)*1.0;z=np.maximum(top,-3.2)+out+1.3*ss(-270,-320,g.X)
    # the thin beds between the big ones
    f=(q0/4.6+.6*(g.fb(60,91,2)-.5))%1;thin=.85*np.where(f<.12,f/.12,1-(f-.12)/.88)*ss(.38,.55,g.fb(80,93,2));zt=np.interp(g.X,[-900,-460,-330,-262,-236],[-7,-1.7,-.55,.35,.0])+thin*1.2
    return z,zt
def near_(g): return g.r<2
def base(g,near):
    c=coast(g)+(7*(g.fb(60,5,3)-.5)*2 if near else 20*(g.fb(200,5,3)-.5)*2);Z=floor_(g,c);sb=ss(655,700,g.Y)*ss(1262,1205,g.Y)*(g.X<-60);Zs=np.interp(c,[-14,0,26,112,134,150],[-.9,0,1.7,3.0,5.6,7]);Z=np.where(c>-10,Z*(1-sb)+Zs*sb,Z).astype(np.float32);Z=Z+ss(30,70,c)*bumps(g)*(.9-.65*sb)
    if not near:
        inl=ss(500,1500,g.X-0*g.Y)*ss(0,300,c)+ss(-120,-900,g.Y)*ss(0,300,c);Z=Z+inl*(26*g.fb(700,7,4)+14)
    low=ss(24,62,c)*(1-sb)+sb*ss(106,150,c)
    D=dunes(g,near)*low;Z=Z+D
    r,zt=ribs(g,np.where(c>-10,floor_(g,c)*(1-sb)+Zs*sb,floor_(g,c)).astype(np.float32));west=ss(-96,-124,g.X+12*(g.fb(40,95,2)-.5)*2)*ss(1330,1240,g.Y)*ss(640,690,g.Y)
    nb=ss(610,680,g.Y)*ss(1370,1290,g.Y);out=ss(-226,-242,g.X)*np.maximum(nb,ss(.62,.70,g.fb(170,97,2))*ss(-900,-600,g.Y)*ss(2600,2100,g.Y))*(c<40)*ss(-1000,-700,g.X)
    rr=np.where((west>.02)&(r>Z),1,0);Z2=np.where(west>0,Z*(1-west)+np.maximum(Z,r)*west,Z);Z2=np.where((out>.5)&(c<14)&(r>Z2),r,Z2);k=((west>.3)|(out>.5)&(c<14))&(r>Z+.25)&(Z2>=r-.3)
    m=(nb>.5)&(c<4+7*(g.fb(16,98,2)-.5)*2)&(g.X<-200)&(zt>Z2);Z2=np.where(m,zt,Z2);k|=m
    return Z2.astype(np.float32),k.astype(np.uint8),c,D
def main():
    T0=time.time();pr=lambda *a:print(*a,round(time.time()-T0),flush=True)
    g=Grid(X0,Y0,X1,Y1,R);X,Y=g.X,g.Y;Z,kind,c,D=base(g,True);rq=RQ.copy();pr('base',Z.max())
    # ---- the golf's outlines
    from collections import OrderedDict
    for h in H: h['_f']=unary_union([rnd(p,7 if h['n']!=3 else 4) for p in h['fw']]);h['_g']=Polygon(h['green']).buffer(0);h['_b']=[Polygon(b['p']).buffer(0) for b in h['bk']]
    # pots of the graveyard: each scoured down wind of something the sea left
    rg=np.random.default_rng(11);F7=H[6]['_f'];POTS=[];wv=WD;wn=np.array([-WD[1],WD[0]]);tries=0;L7=LineString(H[6]['line']);Bx=F7.bounds
    while len(POTS)<22 and tries<20000:
        tries+=1;q=np.array([rg.uniform(Bx[0]-8,Bx[2]+8),rg.uniform(Bx[1]+36,1012)]);pt=Point(*q)
        if F7.buffer(5).contains(pt) and pt.distance(H[6]['_g'])>14 and all(np.hypot(*((q-p[0])*1.))>30 for p in POTS) and coast_at(q)>14:
            POTS.append((q,rg.uniform(4.2,6.4),rg.uniform(9,15),rg.uniform(-.25,.25)))
    POTS[19]=(POTS[19][0]+np.array([-25.,-7.]),*POTS[19][1:])      # off the bold line, where every good drive finishes
    own7=H[6]['bk'];H[6]['bk']=[];pj=[]
    for i,(q,w,l,a) in enumerate(POTS):
        ca,sa=np.cos(a),np.sin(a);d=np.array([wv[0]*ca-wv[1]*sa,wv[0]*sa+wv[1]*ca]);n=np.array([-d[1],d[0]]);rx=.30*l+1.0;ry=.52*w+1.0;cp=q+d*rx;A=float(np.degrees(np.arctan2(d[1],d[0])));b=pot(*cp,rx,ry,A,100+i,.24 if i%3==0 else 0.)
        if i%4==1: e=cp+d*rx*.75+n*ry*1.05*(1 if i%8==1 else -1);b2=pot(*e,rx*.72,ry*.80,A+40,200+i);b=dict(k='pot',p=[tuple(v) for v in unary_union([Polygon(b['p']).buffer(0),Polygon(b2['p']).buffer(0)]).buffer(.7).buffer(-1.4).buffer(.7).exterior.coords])
        H[6]['bk'].append(b);pj.append([*q.tolist(),w,l,a])
    H[6]['bk']+=own7;H[6]['_b']=[Polygon(b['p']).buffer(0) for b in H[6]['bk']];json.dump(pj,open('data/pots.json','w'));pr('pots',len(POTS))
    # ---- lay each hole's ground into the dunes: heights along its line, width of the floor, how far it takes to rise
    def corr(P,prof,hw,fe,lean=0,wall=None):
        nonlocal Z
        d,sg,S,_=lin(g,P);z=np.interp(S,[p[0] for p in prof],[p[1] for p in prof]).astype(np.float32);z=cv2.GaussianBlur(z,(0,0),6)
        w=np.interp(S,[p[0] for p in hw],[p[1] for p in hw]).astype(np.float32)*(.88+.26*g.fb(38,120+len(P),2));f=np.interp(S,[p[0] for p in fe],[p[1] for p in fe]).astype(np.float32) if isinstance(fe,list) else fe
        t=np.clip((d-w)/f,0,1);k=1-t*t*(3-2*t);zz=z+bumps(g)+lean*.01*np.clip(sg*d,-45,45)
        if wall: zz=zz+wall(d,S,w)
        Z=Z*(1-k)+zz*k;return k,d,S
    L=lambda n:[tuple(p) for p in H[n-1]['line']]
    corr(L(1),[(0,9.5),(60,8),(150,10.5),(185,12.5),(215,11.5),(270,8),(340,7.2),(390,7.5)],[(0,16),(90,34),(150,28),(180,21),(215,25),(270,42),(390,36)],[(0,30),(120,26),(180,17),(230,26),(390,34)],lean=2)
    corr([(-128,1250),*L(3)[1:]],[(0,8.5),(90,7.2),(300,7.4),(430,8)],[(0,16),(90,48),(350,56),(430,40)],36,lean=1.6)
    corr(L(4),[(0,14),(30,13.5),(60,12.5)],[(0,10),(50,9),(62,1)],22)
    sa=(X-P[4][0][0])*u4[0]+(Y-P[4][0][1])*u4[1];ta=(X-P[4][0][0])*v4[0]+(Y-P[4][0][1])*v4[1];sa=sa-84+5*(g.fb(30,141,2)-.5)*2+.0016*ta*ta;hd=22.5*np.exp(-(ta/46)**4)*(.9+.2*g.fb(24,142,2));Z=smax(Z,np.where(sa<0,hd+sa*.36,hd-sa*.66).astype(np.float32)-60*ss(58,80,np.abs(ta)),2.)
    corr([a4(128),a4(182)],[(0,8.2),(54,7.6)],[(0,17),(54,19)],20,lean=-1)
    chute=lambda d,S,w:ss(60,150,S)*(10*np.clip((d-15)/26,0,1.25)**1.75)
    corr(L(5),[(0,15.5),(50,10),(120,9.6),(200,13.5),(260,20),(310,29),(350,37),(378,39.5),(392,40)],[(0,12),(60,22),(130,42),(300,38),(345,28),(392,20)],[(0,24),(120,20),(300,18),(392,20)],wall=lambda d,S,w:chute(d,S,w)*ss(372,322,S))
    corr(L(6),[(0,43),(9,42.4),(26,38.6),(66,29.6),(100,21.2),(135,12.6),(155,9.0),(172,7.4),(200,7.6),(216,8.6)],[(0,11),(30,22),(80,29),(150,30),(216,28)],[(0,14),(60,16),(150,24),(216,24)])
    k7=ss(-34,2,g.sd(H[6]['_f'],2.));Z=Z*(1-k7)+(6.4+.8*ss(1000,1040,Y)+bumps(g)*1.0+.020*(150-X))*k7
    corr([H[1]['tees'][0],H[1]['tees'][3]],[(0,18.4),(24,14.5),(46,10.5),(66,6.5)],[(0,9),(66,12)],26)
    corr([H[6]['tees'][0],H[6]['tees'][3]],[(0,11),(95,7.5)],[(0,10),(95,13)],18)
    lim=.70*R
    for _ in range(70): Z=np.minimum(Z,cv2.erode(Z,np.ones((3,3),np.uint8))+lim*1.12).astype(np.float32)
    Z=cv2.GaussianBlur(Z,(0,0),1.0)
    # ---- the cut through the spit, stopped by a ship: sea on one side of her, dry bed on the other
    dc,sg,S,_=lin(g,CUT);hw=20+3.5*(g.fb(40,131,2)-.5)*2;bed=np.where((X-PLUG[0][0])*(-PLUG[1][1])+(Y-PLUG[0][1])*PLUG[1][0]>0,-2.6,1.7+.5*(g.fb(16,132,2)-.5)*2)
    wide=hw+34*ss(-120,-260,X)+22*ss(240,330,X);t=np.clip((dc-wide)/(7+5*g.n(20,133)),0,1);t=t*t*(3-2*t)
    near8=ss(150,60,dc)*ss(-200,-120,X)*ss(330,240,X);kk=ss(-40,4,g.sd(H[7]['_f'],2.));Z=Z*(1-kk)+(6.8+bumps(g)-.018*(Y-510))*kk
    k8=ss(70,30,dc);Z=Z*(1-k8)+np.minimum(Z,8.5+bumps(g))*k8;corr([P[8][0],(196,592)],[(0,12.5),(60,8.6)],[(0,13),(60,16)],18)
    bed=np.where(X<-215,np.minimum(Z,bed),bed);bed=np.where((X>262)&(c<20),np.minimum(bed,Z),bed);Z=bed*(1-t)+Z*t;dry=(dc<wide+1)&(bed>0)
    # ---- 9: the harbour. s,t along and right of the line
    s=(X-P[9][0][0])*u9[0]+(Y-P[9][0][1])*u9[1];t_=(X-P[9][0][0])*v9[0]+(Y-P[9][0][1])*v9[1]
    corr([P[9][0],a9(190,0)],[(0,10.5),(60,6.4),(190,6.0)],[(0,14),(90,36),(190,46)],34,lean=1.5)
    bas=Polygon([a9(196,-58),a9(196,56),a9(300,64),a9(300,50),a9(434,44),a9(434,-34),a9(352,-60)]);b=g.sd(bas,1.);flat=ss(-70,-10,b);Z=Z*(1-flat)+np.minimum(np.maximum(Z,8.6),9.6)*flat
    Z=np.where(b>0,5.6+bumps(g)*.8+.010*t_,Z);kq=(b<=0)&(b>-26)&(s>300);Z=np.where(kq,9.6,Z);kind[kq]=2
    def wallp(pts,w,z): 
        nonlocal Z
        d=g.sd(LineString(pts).buffer(w,cap_style=2,join_style=2),R);m=d>0;Z=np.where(m,z+.0*d,Z);Z=np.where((d>0)&(d<.7),z+.9,Z) if w>2 else Z;kind[m]=2
    wallp([a9(196,66),a9(196,10)],2.6,12.2);wallp([a9(214,-26),a9(214,-70),a9(300,-70)],2.6,12.2);wallp([a9(196,63),a9(306,66),a9(306,50)],2.6,11.2)
    wallp([a9(300,-68),a9(356,-60)],2.6,11.2)
    for p in (a9(196,10),a9(214,-26)): d=np.maximum(abs((X-p[0])*u9[0]+(Y-p[1])*u9[1]),abs((X-p[0])*v9[0]+(Y-p[1])*v9[1]));Z=np.where(d<4.6,13.2,Z);kind[d<4.6]=2
    pr('holes')
    # ---- the fleet
    for (o,u,ln,bm,dk) in SHIPS:
        v=np.array([u[1],-u[0]]);a=((X-o[0])*u[0]+(Y-o[1])*u[1])/(ln/2);b=((X-o[0])*v[0]+(Y-o[1])*v[1])
        w=bm/2*np.where(a>0,(1-np.clip(a,0,1)**2.5)**.62,np.where(a>-1,.80+.20*np.clip(1+a,0,1)**.5,0));w=np.where(np.abs(a)>1,-9,w);d=np.minimum(w-np.abs(b),(1-np.abs(a))*ln/2)
        z0=7.3+dk+(.9*np.abs(a)**2.2)+.012*b;m=d>0;Z=np.where(m,np.where(d<1.0,z0+.25,z0+.28*bumps(g)),np.where((d>-9)&(np.abs(a)<1.2),Z*(1-.0),Z));kind[(d>-1.2)&(d<1.0)&(np.abs(a)<1.05)]=7
        # sand banked against the weather side
        dd=np.where(np.abs(a)<1.3,-d,99);bk=ss(17,1,dd)*(dd>0)*ss(-.2,.6,(-(X-o[0])*WD[0]-(Y-o[1])*WD[1])/bm)*ss(1.25,.7,np.abs(a+.15));Z=np.where(dd>0,Z+bk*2.6,Z)
        (h3:=H[2]).setdefault('_decks',[]).append(Polygon([tuple(np.array(o)+u*ln/2*aa*.97+v*sg_*(bm/2*((1-max(aa,0)**2.5)**.62 if aa>0 else .80+.20*max(1+aa,0)**.5)-1.6)) for sg_,seq in ((1,np.linspace(-.97,.985,40)),(-1,np.linspace(.985,-.97,40))) for aa in seq]).buffer(0))
    H[2]['_f']=unary_union([H[2]['_f'].difference(unary_union(H[2]['_decks']).buffer(2.5))]+H[2]['_decks'][:2]+[H[2]['_decks'][2]])
    # ---- 2: the strand is rolled sand; keep sea off it
    ST=H[1]['_f'];
    # ---- greens, tees, sand
    fw=[h['_f'] for h in H];te=[]
    for h in H:
        for i,tt in enumerate(h['tees']):
            to=np.array((h['bold'] or h['line'])[1]);d=to-np.array(tt);d=d/np.hypot(*d);n_=np.array([-d[1],d[0]]);tt=np.array(tt);te.append((Polygon([tt+d*4.4+n_*3.4,tt+d*4.4-n_*3.4,tt-d*4.4-n_*3.4,tt-d*4.4+n_*3.4]),h['n'],i))
    gg=[h['_g'] for h in H if h['n']!=8];dF=g.sd(unary_union(fw),R);dG=win(g,gg);Bn=[(b['k'],q,b) for h in H for b,q in zip(h['bk'],h['_b'])];dB=g.sd(unary_union([q for _,q,_ in Bn]),R);dT=g.sd(unary_union([x[0] for x in te]),R);dS=g.sd(ST,R)
    dF=np.where(dF>-20,dF,-30);pr('masks')
    sm=cv2.GaussianBlur(Z,(0,0),7)
    for h in H:
        k=h['n']
        if k==8: continue
        dg=win(g,[h['_g']]);F=FR[k];o=F['o'];S_=((X-o[0])*F['u'][0]+(Y-o[1])*F['u'][1]).astype(np.float32);T_=((X-o[0])*F['v'][0]+(Y-o[1])*F['v'][1]).astype(np.float32);nr=dg>-29.9
        zg=np.zeros_like(Z);zg[nr]=LV[k]+(GF[1](X[nr],Y[nr]) if k==1 else GF[k](np.clip(S_[nr],-34,34),np.clip(T_[nr],-34,34)))
        if k==4: zg=zg+3.4*ss(-.5,-14,dg)*(1-.55*ss(-6,-14,S_))          # the bowl's banks
        if k==5: zg=zg-1.5*ss(-1.,-9,dg)*ss(-12,-4,S_)      # falls off the crown at the sides and back
        if k==6: zg=zg+1.3*ss(-.8,-11,dg)*ss(2,9,S_*.69+T_*.72)      # a bank along the high side, feeding in
        if k==7: zg=zg-.45*ss(-1,-7,dg)            # a low table
        edge={3:(-2,.6),4:(-27,-16),5:(-11,-3),6:(-19,-9)}.get(k,(-9,-.6));wg=ss(*edge,dg);Z=np.where(nr,Z*(1-wg)+zg*wg,Z)
    for poly,n_,i in te:
        c0=np.array(poly.centroid.coords[0]);a_,b_=int((c0[1]-Y0)/R),int((c0[0]-X0)/R);z=float(np.percentile(Z[a_-8:a_+9,b_-8:b_+9],70))+.5
        z={ (2,0):19.,(2,1):15.2,(2,2):11.2,(2,3):7.6,(3,0):17.,(3,1):13.,(7,0):12.,(7,1):11.6,(7,2):10.4,(7,3):9.2,(8,0):17.,(8,1):13.,(9,0):11.5}.get((n_,i),z)
        z0=float(np.median(sm[a_-40:a_+41:4,b_-40:b_+41:4]));dd=g.sd(poly,1.);wt=ss(-max(7.5 if z>9 else 5,2.6*(z-z0)),-.6,dd)*ss(-.6,-7.,dG);Z=Z*(1-wt)+z*wt;kind[dd>-4]=0;H[n_-1].setdefault('tz',[]).append(round(z,2))
    for n_,(x_,y_,z) in TIPS.items():      # the tips: levelled and left as fescue, not mown
        d=np.array((H[n_-1]['bold'] or H[n_-1]['line'])[1])-(x_,y_);d=d/np.hypot(*d);v_=np.array([-d[1],d[0]]);q=Polygon([np.array((x_,y_))+d*a_+v_*b_ for a_,b_ in((6,5),(6,-5),(-6,-5),(-6,5))]);dd=g.sd(q,1.);wt=ss(-12,-.6,dd)*ss(-1.,-6.,dG)*ss(-.5,-5.,dT);Z=Z*(1-wt)+z*wt;kind[dd>-4]=0
    # pots: a steep turf face all round, a dished floor, and the ground outside tipping in
    qp=ss(-1.,-6.,dG)*ss(0,-3,dT);dp=np.full(X.shape,-30.,np.float32)
    for k,q,_ in Bn:
        if k!='pot': continue
        x_,y_,X_,Y_=q.bounds;m=16;sl=(slice(int((y_-m-Y0)/R),int((Y_+m-Y0)/R)),slice(int((x_-m-X0)/R),int((X_+m-X0)/R)));gq=Grid(X0+sl[1].start*R,Y0+sl[0].start*R,X0+sl[1].stop*R,Y0+sl[0].stop*R,R);dp[sl]=np.maximum(dp[sl],sdx(gq,q))
    Z=Z-qp*.70*np.exp(-(np.maximum(-dp,0)/3.4)**2)-(1.75*ss(-.55,.55,dp)+.30*ss(.5,4,dp))
    # blowouts: the floor scoured back level into the slope, so the wall behind stands tall; a blown lip, tongues and islands of grass
    dw=np.full(X.shape,-30.,np.float32);ed=1.0*(g.fb(5.5,161,2)-.5)*2+.5*(g.n(1.7,162)-.5)*2
    for k,q,b in Bn:
        if k!='blow': continue
        x_,y_,X_,Y_=q.bounds;m=14;sl=(slice(int((y_-m-Y0)/R),int((Y_+m-Y0)/R)),slice(int((x_-m-X0)/R),int((X_+m-X0)/R)));gq=Grid(X0+sl[1].start*R,Y0+sl[0].start*R,X0+sl[1].stop*R,Y0+sl[0].stop*R,R)
        d=sdx(gq,q)+ed[sl]
        for ix_,iy_ in b['isles']: d=np.minimum(d,np.hypot((X[sl]-ix_)*1.,(Y[sl]-iy_)*1.25)-2.1+ed[sl])
        z=Z[sl];ring=z[(d>-1)&(d<.6)];lo=float(np.percentile(ring,12));fl=np.minimum(z-.9,lo-.55+.30*np.clip(z-lo,0,None));fl=np.maximum(fl,z-6.5)+.22*(gq.fb(7,163,2)-.5)*2
        w=ss(-.15,2.6,d);w=.55*ss(-.15,.7,d)+.45*w;up=ss(-.5,1.5,z-lo);Z[sl]=np.where(d>-.15,z*(1-w)+fl*w,z+(.04+.50*up)*np.exp(-((d+1.2)/1.1)**2)*qp[sl]);dw[sl]=np.maximum(dw[sl],d)
    # the harbour's two: the drop is hidden under the timber edge, and the timber's top is level with the turf outside
    BD=[]
    for k,q,b in Bn:
        if k!='board': continue
        d=g.sd(q,R);rg_=np.array(q.exterior.coords);L_=LineString(rg_);n_=int(L_.length/.30);pts=[L_.interpolate(i*L_.length/n_) for i in range(n_)];o_=LineString(q.buffer(.9,join_style=2).exterior.coords)
        zt=[]
        for p_ in pts: e=o_.interpolate(o_.project(p_));zt.append(float(cv2.remap(Z,np.array([[(e.x-X0)/R]],np.float32),np.array([[(e.y-Y0)/R]],np.float32),cv2.INTER_LINEAR)[0,0]))
        lo=min(zt)-1.45;Z=np.where(d>-1.2,Z*(1-ss(-.80,-.30,d))+(lo+.12*(g.fb(9,164,2)-.5)*2)*ss(-.80,-.30,d),Z);BD.append(dict(p=[[p_.x,p_.y,z_] for p_,z_ in zip(pts,zt)],lo=lo))
    json.dump(BD,open('data/boards.json','w'))
    dbd=g.sd(unary_union([q for k,q,_ in Bn if k=='board']),R);dB=np.maximum(np.maximum(dp,dbd),dw)
    back=rq>10+4*(g.fb(9,151,2)-.5)*2;kind[(kind==1)&(np.maximum(dG,dT)>-3)]=0;kind[(kind==1)&(dF>-7)&back]=0;kind[(kind==1)&(dF>0)&(Y<700)]=0;kind[(kind==1)&(dG>-9)]=0
    # strand: sand between the ribs is rolled; the ribs stay rock
    kind[(kind==0)&dry&(Z<4)]=5
    kind[(dw>-.6)&(kind==0)]=6
    dF2=np.where((kind==1)|(kind==7)&False,np.minimum(dF,-3),dF)
    mask=np.dstack([dF2,dG,dB,dT]).astype(np.float32)
    Z.astype(np.float32).tofile('data/Z.f32');kind.tofile('data/kind.u8');(mask.clip(-30,30)*100).astype(np.int16).tofile('data/mask.i16')
    lie=np.full(X.shape,2,np.uint8);lie[Z<3.0]=8;lie[(kind==1)|(kind==2)|(kind==7)]=3;lie[np.maximum(dF2,np.maximum(dG,dT))>-12]=1;lie[kind==3]=9;lie[kind==5]=8;lie[(kind==1)|(kind==2)]=3;lie[((dF2>0)|(dT>0))]=4;lie[dG>0]=5;lie[dB>0]=6;lie[Z<0]=7;lie[(kind==7)]=3;lie.tofile('data/lie.u8')
    json.dump(dict(near=[X0,Y0,R,g.w,g.h]),open('data/meta.json','w'))
    out=[{k:v for k,v in h.items() if not k.startswith('_')} for h in H]
    for o,h in zip(out,H): o['fpoly']=[list(map(list,p.exterior.coords)) for p in ([h['_f']] if isinstance(h['_f'],Polygon) else h['_f'].geoms)]
    json.dump(out,open('data/holes.json','w'),default=lambda a:np.asarray(a).tolist());pr('done')
def coast_at(q):
    global _c
    if '_c' not in globals(): g=Grid(X0,Y0,X1,Y1,4.);_c=(g,coast(g))
    g,c=_c;return float(c[int((q[1]-Y0)/4),int((q[0]-X0)/4)])
def far():
    g=Grid(-6400,-5600,7200,7600,8.);Z,k,_,_=base(g,False);N=np.fromfile('data/Z.f32',np.float32).reshape(int((Y1-Y0)/R),int((X1-X0)/R));a=cv2.resize(N,None,fx=R/8,fy=R/8,interpolation=cv2.INTER_AREA);i=int((Y0-g.y0)/8);j=int((X0-g.x0)/8);Z[i:i+a.shape[0],j:j+a.shape[1]]=a
    Z.astype(np.float32).tofile('data/ZF.f32');k.tofile('data/kindF.u8');m=json.load(open('data/meta.json'));m['far']=[g.x0,g.y0,g.r,g.w,g.h];json.dump(m,open('data/meta.json','w'))
def shade():
    w,h=int((X1-X0)/R),int((Y1-Y0)/R);Z=np.fromfile('data/Z.f32',np.float32).reshape(h,w)[::2,::2].copy();kind=np.fromfile('data/kind.u8',np.uint8).reshape(h,w)[::2,::2];M=np.memmap('data/mask.i16',np.int16,'r',shape=(h,w,4))[::2,::2].astype(np.float32)/100
    gx=cv2.Sobel(Z,cv2.CV_32F,1,0,ksize=3)/8/(2*R);gy=cv2.Sobel(Z,cv2.CV_32F,0,1,ksize=3)/8/(2*R);n=1/np.sqrt(1+gx*gx+gy*gy);S=np.array([-.75,-.2,.6]);S/=np.linalg.norm(S);sh=np.clip((-gx*S[0]-gy*S[1]+S[2])*n,0,1)
    pal=np.array([[170,205,220],[80,80,85],[150,155,160],[190,215,235],[0,0,0],[150,180,190],[0,0,0],[60,80,120]],float)[kind];pal[Z<0]=(120,90,40);im=pal*(.35+.8*sh[...,None])
    for q,c in((M[...,0],(60,150,80)),(M[...,1],(90,220,130)),(M[...,3],(80,190,90)),(M[...,2],(235,245,250))): im[q>0]=np.array(c)*(.5+.6*sh[q>0][:,None])
    cv2.imwrite('out/shade.png',np.clip(im,0,255).astype(np.uint8)[::-1])
if __name__=='__main__': {'main':main,'far':far,'shade':shade}[sys.argv[1]]()
