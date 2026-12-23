import numpy as np,cv2,json,sys
sys.path.insert(0,'../../greens');import greens as GRN;GD=GRN.load('greens.json')
from shapely.geometry import Polygon,LineString,MultiPolygon,Point
from shapely.ops import unary_union
from scipy.interpolate import PchipInterpolator,CubicSpline
from spec import *
R=.5;X0,Y0,X1,Y1=-150.,-300.,2000.,1350.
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
    def f(s,F,X=None): return cv2.remap(F,((s.X-0)),(s.Y),cv2.INTER_LINEAR)
P_=lambda *a:Polygon(a)
def rnd(p,r=5):
    p=Polygon(p) if not isinstance(p,(Polygon,MultiPolygon)) else p
    return p.buffer(0).buffer(-r).buffer(2*r).buffer(-r)
rng=np.random.default_rng(3)
cy=np.array([c[0] for c in CREST],float);cx=np.array([c[1] for c in CREST],float)
fy=np.r_[np.arange(-7000,-400,170),cy[::-1],np.arange(1500,8000,170)];fx=np.r_[960+np.cumsum(rng.normal(0,30,len(np.arange(-7000,-400,170))))[::-1]*1+25*np.array([(-1)**i for i in range(len(np.arange(-7000,-400,170)))]),cx[::-1],940+np.cumsum(rng.normal(0,30,len(np.arange(1500,8000,170))))+25*np.array([(-1)**i for i in range(len(np.arange(1500,8000,170)))])]
CR=CubicSpline(fy,fx);HR=PchipInterpolator([-7000,-300,-60,180,430,640,785,850,925,1050,1150,1350,8000],[55,50,47,55,58,60,57,53.5,58,54,59,56,55])
def crest_d(g):   # signed distance to the crest, + on the lee (east in this frame) side; and crest height
    y=np.arange(-7000,7900,3.);p=np.c_[CR(y),y];rr=max(1.5,g.r);w=int(g.w*g.r/rr)+1;h=int(g.h*g.r/rr)+1;m=np.ones((h,w),np.uint8)
    cv2.polylines(m,[np.round((p-[g.x0,g.y0])/rr*8).astype(np.int32)],False,0,1,shift=3);d=cv2.distanceTransform(m,cv2.DIST_L2,5)*rr;d=cv2.GaussianBlur(d.astype(np.float32),(0,0),.7)
    d=cv2.remap(d,(g.X-g.x0)/rr,(g.Y-g.y0)/rr,cv2.INTER_LINEAR);s=np.where(g.X>CR(g.y)[:,None],1,-1);n_=(g.X-CR(g.y)[:,None])/np.sqrt(1+CR(g.y,1)[:,None]**2);q=ss(20,6,d);return (d*s*(1-q)+n_*q).astype(np.float32),HR(g.y)[:,None].astype(np.float32)
smax=lambda a,b,k:np.maximum(a,b)+np.maximum(k-np.abs(a-b),0)**2/(4*k)
smin=lambda a,b,k:np.minimum(a,b)-np.maximum(k-np.abs(a-b),0)**2/(4*k)
def cliff(g,d,lo,hi,sd=0,am=1.,tal=1.,near=True):
    """height of ground at signed distance d from the foot of a wall (+ inside the rock): stepped in level beds, with scree at its foot"""
    if near: d=d+am*(7*(g.fb(34,sd,3)-.5)*2*.8+3.6*(g.cell(6.5,sd,.5)-.5)+2.2*(g.cell(2.9,sd+2,.5)-.5)+1.4*(g.n(2.2,sd+4)-.5))
    else: d=.36*(d+46*(g.fb(150,sd+50,4)-.5)*2*ss(-60,60,d+40))
    H=hi-lo;t=np.interp(d,[0,1.3,1.9,3.8,4.6,6.6,7.0,8.2,13,14],[0,.30,.32,.36,.60,.64,.80,.92,.97,1]).astype(np.float32)
    z=lo+H*t
    ta=lo+np.minimum(H*.30,9)*tal*np.clip(1+(d-0)/(12*tal*(.6+.9*g.n(17,sd+6))) ,0,1)**1.35
    return np.where(d>0,np.maximum(z,ta),ta)
# limestone tablelands
T1=P_((1050,850),(1008,800),(1000,690),(1018,560),(1070,450),(1090,330),(1060,220),(1105,130),(1180,62),(1250,95),(1330,60),(1370,-40),(1360,-900),(2400,-900),(2400,900),(1700,1000),(1450,930),(1330,880),(1200,900),(1120,868))
T2=P_((1392,-900),(1372,-180),(1350,-60),(1368,60),(1392,130),(1425,260),(1412,420),(1392,560),(1345,650),(1318,770),(1360,850),(1480,880),(1560,960),(1720,940),(1900,1040),(6000,2600),(6000,-900))
PYR=[(705,470,92,14,118),(545,285,62,12,82),(452,120,44,10,60),(1165,1040,34,22,50),(1262,985,26,22,42),(1105,1180,30,20,46)]   # x,y,half,base,rise
def pyr(g,Z,x,y,h,b,H,step=1.6,case=.74):
    D=np.maximum(np.abs(g.X-x),np.abs(g.Y-y));z=b+(h-D)*H/h;zz=z;cs=z>b+H*(case+.05*(g.fb(9,5,2)-.5)*2)
    return np.maximum(Z,np.where(z>b-8,np.where(cs,z+1.0,zz),-99)),(z>Z)*(1+cs)
def base(g,near):
    X,Y=g.X,g.Y;bank=108+22*(g.n(260,1)-.5)*2+0*X
    if near: bank=np.where((Y>150)&(Y<260),np.minimum(bank,122),bank)
    plain=np.interp(X-bank,[-60,-14,0,14,90,330,560,900],[-7,-5,-1.2,3.6,5.2,10,14,20]).astype(np.float32)
    west=np.interp(bank-300-X,[-14,0,14,140,900,2600],[-5,-1.2,4,8,40,110]).astype(np.float32);plain=np.where(X<bank-150,west+(22*(1-np.abs(g.fb(300,9,3)-.5)*2)*ss(200,900,bank-300-X) if not near else 0),plain)
    # small dunes with sharp crests, running with the wind
    sd_=(1-np.abs(g.fb(58,2,3,ax=2.6,rot=1.35)-.5)*2)**3;plain=plain+3.4*sd_*ss(250,420,X)+1.6*(g.fb(90,4,2)-.5)
    d,H=crest_d(g);s=np.maximum(-d,0)
    wind=H-(.055*np.minimum(s,46)+np.interp(np.maximum(s-46,0),[0,70,170,330,420],[0,15.5,29,44,60]))
    big=(1-np.abs(g.fb(120,12,2,ax=2.2,rot=1.1)-.5)*2)**2;wind=wind+(2.6*big-1.2)*ss(45,110,s)+(.9*(g.fb(38,14,2)-.5)*2)*ss(3,20,s)
    slip=H-.655*np.maximum(d,0);dune=np.where(d>0,slip,wind)
    lee=20+2.5*(g.fb(120,15,3)-.5)*2+5*sd_*(1-0*X)
    if near:
        e1=lambda c,r,lo:ss(r,r*.2,np.hypot(X-c[0],Y-c[1]));lee=lee-9.5*ss(120,55,Y)*ss(-900,-500,Y)
    gr=np.where(d>0,lee,plain) if 0 else plain*(ss(60,-160,d))+lee*(1-ss(60,-160,d))
    rk=np.zeros(X.shape,np.uint8)
    h1=50+2.0*(g.fb(150,21,3)-.5)*2;h2=71+2.5*(g.fb(180,22,3)-.5)*2
    c1=cliff(g,g.sd(T1),gr,h1,1,near=near);dd=g.sd(T1);gr2=np.where(dd>-30,np.maximum(gr,c1),gr);rk[dd>-3]=1
    dt=g.sd(T2);c2=cliff(g,dt,gr2,h2,2,near=near);gr3=np.where(dt>-30,np.maximum(gr2,c2),gr2);rk[dt>-3]=1
    if not near:
        for i,(sc,th,h) in enumerate([(900,.56,55),(1500,.60,90)]):
            q=(g.fb(sc,30+i,4)-th)*sc*1.3;q=q*1.0;f=ss(1500,2100,X)+ss(-1300,-1900,X);q=np.where(f>.3,q,-99);q=q+60*(g.fb(90,37+i,3)-.5);t=np.interp(q,[0,55,70,96,112,190],[0,.40,.62,.70,.93,1]);gr3=np.maximum(gr3,gr3+h*t*(q>0));rk[q>0]=1
        gr3=gr3+ss(1900,3000,np.hypot(X-850,Y-500))*(dt<-60)*(q<0)*18*(1-np.abs(g.fb(420,41,3,ax=2.4,rot=1.4)-.5)*2)**2*(np.abs(X+180-bank+110)>260)
    # sand over everything
    Z=smax(gr3,np.where(np.abs(d)<900,dune,-99),2.0*ss(0,14,np.abs(d)) +.01);rk[(dune>gr3+.2)]=0
    # sand lying on the tableland tops
    top=(dt>16);sh=2.8*(1-np.abs(g.fb(75,51,3,ax=2.8,rot=.17)-.5)*2)**3;Z=np.where(top,Z+sh*ss(16,40,dt),Z);rk[top&(sh>.75)]=0
    return Z,rk,d,dt
def main():
    g=Grid(X0,Y0,X1,Y1,R);X,Y=g.X,g.Y;K=[]
    import os,time;T0=time.time();pr=lambda *a:print(*a,round(time.time()-T0),flush=True)
    if os.path.exists('data/base.npz') and '--base' not in sys.argv: c=np.load('data/base.npz');Z,kind,dc,dt=c['Z'],c['k'],c['dc'],c['dt']
    else:
        Z,k,dc,dt=base(g,True);kind=k.copy();np.savez('data/base.npz',Z=Z.astype(np.float32),k=kind,dc=dc.astype(np.float32),dt=dt.astype(np.float32))
         # 0 sand 1 rock 2 masonry 3 field 4 saw-cut stone 5 casing
    Z=Z.astype(np.float32);pr('base')
    # irrigated fields by the river: straight-edged plots
    c,n=np.cos(.12),np.sin(.12);U=X*c+Y*n;V=-X*n+Y*c;bankd=X-(108+22*(g.n(260,1)-.5)*2)
    fl=(bankd>16)&(bankd<100+40*(g.cell(46,3,.12)-.5))&~((X>140)&(Y>165)&(Y<350))&(X>0);kind[fl]=3;Z=np.where(fl,4.6+.6*g.cell(46,5,.12),Z)
    for p in PYR: Z,m=pyr(g,Z,*p);kind[(m==1)]=2;kind[(m==2)]=5
    # ---- 3: the unfinished pyramid, its ramp and what is left of its core
    C=(600.,1040.);D=np.maximum(np.abs(X-C[0]),np.abs(Y-C[1]));f=np.minimum(48,14+(80-D)*1.26);f=np.where(D<80+3,f,-99)
    tw=np.maximum(np.abs(X-577),np.abs(Y-1032));t_=48+np.interp(tw,[0,13,13.6,15.5,16.1,19,19.6,22.4,23],[44,40,33,32,21,20,6,5.5,0]);t_=np.where(tw<23,t_+2.5*(g.cell(3.4,8)-.5)*(tw<15.5)-8*(g.fb(14,9,2)>.62)*(tw<13.5),-99)
    r1=np.interp(X,[474,494,680,700,760],[12,14.2,30,30.6,30.6]);r2=np.interp(Y,[958,1120,1140],[30.6,43.2,43.8]);r3=np.interp(X,[640,662,684,702],[48,46.6,44.2,43.8])
    south=(Y>914)&(Y<964)&(X>470)&(X<704);c1_=(X>=682)&(X<760)&(Y>900)&(Y<966);east=(X>650)&(X<726)&(Y>=958)&(Y<1122);c2_=(X>=682)&(X<746)&(Y>=1118)&(Y<1170);north=(X>590)&(X<=702)&(Y>1086)&(Y<1166)
    ramp=np.full(X.shape,-99.,np.float32)
    for k_,r_ in ((north,r3),(east,r2),(south,r1),(c1_,30.6),(c2_,43.8)): ramp=np.where(k_,np.maximum(ramp,r_) if k_ is not c1_ else r_,ramp)
    ramp=np.where(east&~c2_&(Y<1118),r2,ramp)
    top=(np.abs(X-C[0])<53)&(np.abs(Y-C[1])<53);rm=(ramp>-90);edge=cv2.distanceTransform((rm|(f>-90)&(D<80)).astype(np.uint8),cv2.DIST_L2,3)*R
    ramp=np.where(rm&(edge<1.6),ramp+.5+.35*(g.cell(3.1,4)>.25),ramp)
    B=np.maximum(np.maximum(f,t_),ramp);m=B>Z;Z=np.maximum(Z,B);kind[m]=2;dsk=rm&(edge>1.6)|(top&(tw>25));kind[dsk&m]=6      # 6: trodden sand on stone
    Z=Z.astype(np.float32);del f,t_,B,ramp,r1,r2,r3,rm,south,east,north,c1_,c2_,edge,dsk,tw,D,m;pr('pyramid')
    # ---- 1: the hall, dug out of the sand
    s=(X-O1[0])*A1[0]+(Y-O1[1])*A1[1];t=(X-O1[0])*N1[0]+(Y-O1[1])*N1[1]
    q=np.maximum(np.maximum(38-s,s-214),np.abs(t)-44)          # outside distance from the pit's edge
    bank_=ss(20,60,s);Z=np.where((q<60)&(s>-30),np.maximum(Z,ss(112,150,X)*np.minimum(5.2+np.maximum(q,0)*.62,5.2+9.5*bank_*np.interp(q,[0,14,30,60],[1,1.15,.9,0]))),Z)
    Z=np.where(q<0,5.0+.35*(np.abs(t)>24)*np.clip((np.abs(t)-24)/6,0,1)*3,Z);kind[(q<0)&(np.abs(t)<44)]=2;kind[(q<0)&(np.abs(t)>24)]=0;kind[(q>0)&(q<60)&(s>30)]=0
    qy=(s>-28)&(s<20)&(np.abs(t)<17);Z=np.where(qy,np.maximum(Z,7.2),Z);kind[qy]=2
    # ---- 2: the canal and its basin, straight-sided
    cl=LineString(CANAL);can=cl.buffer(10,cap_style=2,join_style=2);bas=Polygon([(520,655),(575,680),(552,730),(497,705)]);cd=g.sd(unary_union([can,bas]))
    sp=4.2*np.exp(-((cd+15)/5.5)**2)*(g.fb(24,61,2)+.1)*ss(0,30,np.abs(Y-590)+np.abs(X-310)*0-10)*0
    Z=np.where(cd>0,np.minimum(Z,-3),np.where(cd>-5,np.minimum(Z,np.interp(-cd,[0,.01,1.2,1.21,2.6,2.61,5],[-3,1.0,1.0,2.6,2.6,4.6,7]))+0*X,Z))+sp;kind[(cd>-3.4)&(cd<1)]=2
    Z=Z.astype(np.float32);del cd,sp,q,bank_,s,t,qy,U,V,bankd,fl;pr('canal')
    # ---- 5: the quarry
    s=(X-O5[0])*U5[0]+(Y-O5[1])*U5[1];t=(X-O5[0])*V5[0]+(Y-O5[1])*V5[1]
    box=lambda a,b,c_,d_:np.minimum(np.minimum(s-a,b-s),np.minimum(t-c_,d_-t))
    cuts=[(74,170,-70,58,38),(96,170,40,86,38),(136,250,-4,36,27.5),(158,240,-56,36,27.5),(150,250,36,74,31),(236,330,-34,56,18),(246,330,-62,-20,18),(250,322,56,84,22),(312,410,-34,60,9),(330,420,-90,-20,9),(340,402,60,92,14)]
    jag=.9*(g.cell(4.2,71,-.451)-.5);Q=np.full(X.shape,99.,np.float32)
    for a,b,c_,d_,z in cuts:
        d=box(a-1.6,b+1.6,c_-1.6,d_+1.6)+jag;Q=np.where(d>0,np.minimum(Q,z),Q)
    # lips left standing by the saw: half-cut blocks
    for a,b,c_,d_,z in [(150,162,-52,-36,33),(228,240,38,52,27),(238,250,-58,-44,30),(322,334,-60,-46,20),(300,312,64,82,29),(402,416,20,40,20),(396,410,42,58,28),(118,132,44,58,45),(392,406,-26,-12,14)]:
        d=box(a,b,c_,d_)+jag*.4;Q=np.where((d>0)&(Q<90),z,Q)
    # drifted sand in the corners of each bench
    qs=np.where(Q<90,Q,0);bl=cv2.blur(np.where(Q<90,Q,60),(41,41));dr=np.clip((bl-qs)*.16,0,2.4)*ss(.42,.62,g.fb(22,72,2))
    m=(Q<90)&(Z>Q-1)|(Q<20)&(Q<90);inq=(Q<90)&(s>70);slipz=Z.copy()
    nz=np.where(inq&(dc>0),np.where(s<135,np.maximum(Q,58-.655*np.maximum(dc,0)-1.0),Q),Z);kind[inq]=np.where(nz[inq]>Q[inq]+.3,0,4);Z=nz+np.where(inq,dr,0);kind[inq&(dr>.7)]=0
    Z=Z.astype(np.float32);del Q,qs,bl,dr,nz,slipz,jag,d;pr('quarry')
    # ---- 6: the wadi, straight legs and sharp corners
    wl=LineString(WADI[:5]);W=wl.buffer(33,cap_style=2,join_style=2,mitre_limit=2.2);W=unary_union([W,Polygon([(1228,560),(1300,560),(1292,500),(1238,500)]),Polygon([(1262,104),(1312,66),(1335,-60),(1318,-400),(1160,-400),(1125,-60),(1112,40),(1122,72),(1180,95)])])
    # the two inside corners, broken down low
    S1=rnd([(1236,474),(1302,452),(1326,404),(1322,362),(1240,322),(1200,318),(1214,400)],1).buffer(6,join_style=2);S2=rnd([(1236,262),(1296,300),(1340,322),(1330,250),(1312,186),(1278,196),(1252,236)],1).buffer(6,join_style=2)
    fl_=8.5+.012*np.maximum(0,Y-140)*0+1.0*(g.fb(40,81,3)-.5)*2;wd=g.sd(W)
    zz=cliff(g,-wd,fl_,np.maximum(Z,20),6,tal=.9)
    a=cliff(g,g.sd(S1)*1.0,np.float32(8.5)+0*X,16.5+2.*(g.fb(30,82,3)-.5)*2+0*X,8,am=.8,tal=.6)
    b=cliff(g,g.sd(S2),np.float32(8.5)+0*X,14+1.8*(g.fb(30,83,3)-.5)*2+0*X,9,am=.8,tal=.6)
    lowr=np.full(X.shape,999.,np.float32);z1=g.sd(S1);z2=g.sd(S2)
    lowr=np.where(z1>-26,cliff(g,-z1-1,a,np.maximum(Z,20),10),lowr);lowr=np.where(z2>-26,np.minimum(lowr,cliff(g,-z2-1,b,np.maximum(Z,20),11)),lowr)
    zz=np.where(wd>0,zz,np.minimum(zz,lowr)).astype(np.float32);zz=np.minimum(zz,cv2.morphologyEx(np.minimum(zz,Z).astype(np.float32),cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(27,27))));mm=(np.maximum(np.maximum(wd,z1),z2)>-34)&(zz<Z)&~(inq&(s<330));Z=np.where(mm,zz,Z);kind[mm]=1;kind[mm&(wd>3)]=0
    wash=LineString([(1292,520),(1340,440),(1384,372),(1362,344),(1300,310),(1230,284),(1180,282),(1196,226),(1236,160),(1252,110),(1200,30)]);wad=g.sd(wash.buffer(5));Z=Z-1.1*ss(-5,2,wad)
    Z=Z.astype(np.float32);del zz,a,b,lowr,z1,z2,wd,mm,wad,fl_,inq
    # ---- 9: the outer basin, the cleft and the temple court
    TB=Polygon([e9(12,-24),e9(12,24),e9(44,60),e9(118,42),e9(168,72),e9(236,80),t9(48,-62),t9(60,-30),t9(60,30),t9(36,64),t9(-34,70),e9(138,-52),e9(72,-66)])
    CLF=Polygon([t9(54,-19),t9(54,19),t9(116,19),t9(116,-19)]);CT=Polygon([t9(108,-26),t9(108,30),t9(118,56),t9(216,56),t9(216,-56),t9(126,-56)])
    bd=g.sd(unary_union([TB,CLF,CT]));f9=np.interp((X-L9[0])*D9[0]+(Y-L9[1])*D9[1],[-200,-60,0,110,160,230],[37,33,30.5,28,27,27])
    s9=(X-L9[0])*D9[0]+(Y-L9[1])*D9[1];t_9=(X-L9[0])*R9[0]+(Y-L9[1])*R9[1]
    hi=np.maximum(Z,20);hi=np.where((s9>150)&(s9<262)&(np.abs(t_9)<100),np.maximum(hi,hi+(92-hi)*ss(118,66,np.abs(t_9)+6*g.n(20,94))*ss(262,236,s9)),hi);hi=np.where((s9>40)&(s9<125)&(np.abs(t_9)<90),np.maximum(hi,hi+(77-hi)*ss(92,50,np.abs(t_9)+9*g.n(16,95))*ss(38,52,s9)*ss(127,112,s9)),hi)
    amc=np.where((s9>50)&(s9<120)&(np.abs(t_9)<30),.45,1.);fac=(s9>200)&(s9<268)&(np.abs(t_9)<54)
    zc=cliff(g,-bd,f9,hi,12,am=amc,tal=np.where((s9>45)&(s9<122),.25,.9));zf=np.where(s9>216,hi,f9);zc=np.where(fac,zf,zc)
    m9=(bd>-60)&(s9>-230);Z=np.where(m9&(np.where(s9>30,1,0)|(zc<Z)),zc,Z);kind[m9&(bd<4)]=1;kind[m9&(bd>=4)]=0;kind[fac&(s9>212)]=1
    Z=Z.astype(np.float32);del zc,zf,hi,amc,fac,m9,f9,s9,t_9
    # ---- 8: the combed ground
    a=(X-O8[0])*W8[0]+(Y-O8[1])*W8[1];p=(X-O8[0])*M8[0]+(Y-O8[1])*M8[1]
    def yard(a0,p0,L,w,h,sd):
        c=O8+W8*(a0+L/2)+M8*p0;r_=L*.6+30;j0,i0=max(0,int((c[0]-r_-X0)/R)),max(0,int((c[1]-L*.2-50-Y0)/R));j1,i1=min(g.w,int((c[0]+r_-X0)/R)),min(g.h,int((c[1]+L*.2+50-Y0)/R));sl=(slice(i0,i1),slice(j0,j1))
        k_=Grid(X0+j0*R,Y0+i0*R,X0+j1*R,Y0+i1*R,R);a_,p_=a[sl],p[sl];u=(a_-a0)/L;ok=(u>-.05)&(u<1.05);w_=w*np.where(u<.2,np.clip(u/.2,0,1)**.55,np.clip((1-u)/.8,0,1)**.8)*(.86+.28*k_.n(16,sd))+1.4*(k_.cell(3.1,sd,.17)-.5)
        k=np.abs(p_-p0-5*(k_.n(55,sd+2)-.5))/np.maximum(w_,.05);hh=h*np.where(u<.12,.9,np.clip(1-(u-.12)/.95,0,1)**.7)*(.88+.24*k_.n(13,sd+3))
        z=hh*np.interp(k,[0,.5,.62,.74,.80,.92,1.0,1.35],[1,.93,.86,.62,.55,.24,.10,0])*(np.clip(u,0,1)==u);m=(z>.05)&ok;Z[sl]+=np.where(m,z,0).astype(np.float32);kind[sl][m&(k<1.02)]=1
    flat=ss(-30,10,p-40)*ss(330,280,p)*ss(-20,20,a)*ss(430,380,a);Z=np.where(dt>20,Z*(1-.8*flat)+(71+.006*(a-150)+1.3*(g.fb(45,91,2)-.5)*2)*.8*flat,Z)
    Z=Z.astype(np.float32)
    for i,(a0,p0,L,w,h) in enumerate([(26,137,206,10.5,10.5),(60,192,240,10,10),(172,249,186,13,14),(10,74,150,11,8.5),(-60,205,130,12,12),(-46,150,70,8,7),(236,112,150,11,12),(290,150,110,9,9),(346,196,120,12,15),(200,54,160,12,10),(100,268,80,9,10)]): yard(a0,p0,L,w,h,100+i*5)
    rr=np.random.default_rng(12);keep=[]
    for i in range(210):
        a0,p0=rr.uniform(-160,520),rr.uniform(-330,980);L=rr.uniform(45,170);w=L*rr.uniform(.05,.085)+1.5;x_,yy_=O8+W8*(a0+L/2)+M8*p0
        if -20<p0<300 and -100<a0<460: continue
        if not(X0<x_<X1 and Y0<yy_<Y1): continue
        i_,j_=int((yy_-Y0)/R),int((x_-X0)/R)
        if dt[i_,j_]<34 or bd[i_,j_]<-0 and bd[i_,j_]>-55 or bd[i_,j_]>-40: continue
        if np.hypot(x_-1452,yy_-418)<50: continue
        if any(abs(p0-b_)<(w+w2+9) and a0<a2+l2 and a2<a0+L for a2,b_,l2,w2 in keep): continue
        keep.append((a0,p0,L,w))
        yard(a0,p0,L,w,w*1.05,300+i*5)
    pr('yardangs',len(keep))
    # ---- 7: the ground before the Sphinx, and the paving between its paws
    s=(X-G7[0])*D7[0]+(Y-G7[1])*D7[1];t=(X-G7[0])*R7[0]+(Y-G7[1])*R7[1]
    f7=ss(-72,-58,s)*ss(56,30,np.abs(t))*ss(150,120,s);Z=Z*(1-f7)+(10.6+.4*(g.fb(20,99,2)-.5))*f7;pv=(np.abs(t)<19)&(s>-36)&(s<28);kind[(f7>.6)]=0;kind[pv]=2;Z=Z+9.5*ss(38,86,s)*ss(58,12,np.abs(t))*ss(190,140,s)*(.75+.5*g.fb(30,98,2))
    tp=g.sd(Polygon([y8(-36,-9),y8(-14,-13),y8(40,-12),y8(46,8),y8(-10,13),y8(-34,9)]));Z=np.where(tp>-30,np.maximum(Z,cliff(g,tp,Z,80.,14,am=.5,tal=.5)),Z);kind[tp>0]=1
    Z=Z.astype(np.float32);del f7,pv,s,t,a,p,flat,dt,bd;import gc;gc.collect()
    # ---- the golf
    fw=[];gr=[];bk=[];te=[]
    yb=np.arange(1098,774,-6.)
    def cpt(y,o):
        dx=float(CR(y,1));n_=np.array([-1.,dx])/np.hypot(1,dx);return (float(CR(y))+n_[0]*o,y+n_[1]*o)
    wid=PchipInterpolator([775,800,845,876,908,950,1010,1060,1098],[24,30,36,44,58,50,40,36,22])
    crest_fw=Polygon([cpt(y,3.2) for y in yb]+[cpt(y,3.2+float(wid(y))) for y in yb[::-1]]).buffer(0)
    for h in H:
        F=unary_union([rnd(p,5 if h['n'] not in(5,) else 2.5) for p in h['fw']]) if h['fw']!='crest' else rnd(crest_fw,8)
        h['_f']=F;h['_g']=rnd(h['green'],5.5 if h['n'] not in(3,1) else 3);h['_b']=[rnd(b,1.6) for b in h['bk']]
        q=GD[h['n']];A=None if q.get('g') else g.sd(h['_g'],R);own=lambda x,y:-cv2.remap(A,((x-X0)/R).astype(np.float32),((y-Y0)/R).astype(np.float32),cv2.INTER_LINEAR)
        h['_q']=q=GRN.Green(q,own=None if q.get('g') else own,seed=h['n']);gp=h['_g'];h['_g']=Polygon(GRN.edge(q)).buffer(0)       # greens.json: the green, its surface and the sand beside it
        if not q.q.get('keep'): h['bk']=[b for b in h['bk'] if Polygon(b).distance(gp)>14];h['_b']=[rnd(b,1.6) for b in h['bk']]
        sb=GRN.polys(q);h['bk']=h['bk']+sb;h['_b']=h['_b']+[Polygon(b).buffer(0) for b in sb]
        fw.append(F);gr.append(h['_g']);bk+=h['_b'];d=np.array(h['line'][1])-np.array(h['tees'][0]);
        for i,tt in enumerate(h['tees']):
            d=np.array(h['line'][1])-np.array(tt);d=d/np.hypot(*d);n_=np.array([-d[1],d[0]]);tt=np.array(tt);te.append((Polygon([tt+d*4.2+n_*3.1,tt+d*4.2-n_*3.1,tt-d*4.2-n_*3.1,tt-d*4.2+n_*3.1]),h['n'],i))
    dF=g.sd(unary_union(fw),R);dG=g.sd(unary_union(gr),R);dB=g.sd(unary_union(bk),R);dT=g.sd(unary_union([x[0] for x in te]),R)
    dF,dG,dB,dT=[k.astype(np.float32) for k in (dF,dG,dB,dT)];pr('masks')
    bump=(1.0*(g.fb(34,111,2)-.5)+.45*(g.fb(14,112,2)-.5))
    turf=np.maximum(np.maximum(dF,dG),-99);w=ss(-9,3,turf)
    # settle rock under mown ground, then lay the turf's own small shapes
    k_=int(9/R)|1;Z=Z.astype(np.float32);sm=cv2.GaussianBlur(Z,(0,0),9)
    soft=np.zeros(X.shape,bool)
    for n_ in (1,3,5): soft|=(g.sd(H[n_-1]['_f'].buffer(14),2.)>0)
    ww=np.where(soft,0,w);Z=Z*(1-ww)+(sm+bump*1.25)*ww;Z=Z+np.where(soft&(g.sd(H[4]['_f'].buffer(1),1.)>0),bump*.8,0)+np.where(soft&(g.sd(H[0]['_f'].buffer(1),1.)>0),bump*.75+.25,0)
    # benches of the quarry lean a little, to the low end
    s=(X-O5[0])*U5[0]+(Y-O5[1])*U5[1];t=(X-O5[0])*V5[0]+(Y-O5[1])*V5[1]
    bn=soft&(s>70)&(s<420)&(t>-60)&(t<60)&(dF>-6);Z=Z-np.where(bn&(s<240),.030*t,0)+np.where(bn&(s>=240)&(s<315),.034*t,0)-np.where(bn&(s>=315),.022*(t-15),0)
    rp=(Y>916)&(Y<957)&(X>540)&(X<690)&(kind==6);Z=np.where(rp,Z+bump*.9-.026*(Y-938),Z);rp=(X>684)&(X<724)&(Y>968)&(Y<1112)&(kind==6);Z=np.where(rp,Z+bump*.9+.024*(X-704),Z)
    Z=Z.astype(np.float32);del s,t,bn,rp,bump,ww,w,turf;gc.collect()
    for h in H:
        dg=g.sd(h['_g'],1.);c0=np.array(h['_g'].centroid.coords[0]);p0=np.array(h['pin']);i,j=int((c0[1]-Y0)/R),int((c0[0]-X0)/R);z0=float(np.median(sm[i-16:i+17,j-16:j+17])) if h['n']not in(1,3,5,7) else {1:5.6,3:48.5,5:9.6,7:11.0}[h['n']]
        w_=np.s_[max(0,i-150):i+151,max(0,j-150):j+151];q=h['_q'];zg=z0+q.z(X[w_],Y[w_]);dg=dg[w_]
        wg=np.maximum(ss(-9,1.0,dg),ss(6,1.5,q.sdb(X[w_],Y[w_]))*ss(-15,-12,dg)).astype(np.float32);Z[w_]=Z[w_]*(1-wg)+zg*wg          # its sand is cut from the same ground
        h['zg']=z0
    for poly,n_,i in te:
        c0=np.array(poly.centroid.coords[0]);a_,b_=int((c0[1]-Y0)/R),int((c0[0]-X0)/R);z=float(Z[a_-6:a_+7,b_-6:b_+7].mean())+.5
        if n_==7 and i<2: z=z+.8
        if n_==9 and i==0: z=max(z,71)
        dd=g.sd(poly,1.);wt=ss(-5.5,-.6,dd) ;Z=Z*(1-wt)+z*wt;H[n_-1].setdefault('tz',[]).append(round(z,2))
    for k,(x,y) in TIPS.items():      # level, natural ground: a tips tee can be switched on later without moving anything
        T0=np.array([x,y]);d=np.array(H[k-1]['line'][1])-T0;d=d/np.hypot(*d);n_=np.array([-d[1],d[0]]);p=Polygon([T0+d*6.5+n_*5.5,T0+d*6.5-n_*5.5,T0-d*6.5-n_*5.5,T0-d*6.5+n_*5.5]);a_,b_=int((y-Y0)/R),int((x-X0)/R);z=float(Z[a_-9:a_+10,b_-9:b_+10].mean())+.35;wt=ss(-6.5,.2,g.sd(p,1.));Z=Z*(1-wt)+z*wt
    # sand: cut in, with the face standing up on the far side
    db=ss(-.2,2.6,dB);Z=Z-1.55*db+.35*np.exp(-((dB+1.1)/1.0)**2)*(dB<0)*(dG<-1.5)
    kind[(kind==0)&(dF>-8)]=0
    mask=np.dstack([dF,dG,dB,dT]).astype(np.float32)
    Z.astype(np.float32).tofile('data/Z.f32');kind.tofile('data/kind.u8');(mask.clip(-30,30)*100).astype(np.int16).tofile('data/mask.i16')
    lie=np.full(X.shape,2,np.uint8);water=(Z<0);lie[(kind==1)|(kind==2)|(kind==4)|(kind==5)]=3;lie[np.maximum(dF,np.maximum(dG,dT))>-10]=1;lie[(dF>0)|(dT>0)]=4;lie[dG>0]=5;lie[dB>0]=6;lie[water]=7;lie.tofile('data/lie.u8')
    json.dump(dict(near=[X0,Y0,R,g.w,g.h]),open('data/meta.json','w'))
    out=[{k:v for k,v in h.items() if not k.startswith('_')} for h in H]
    for o,h in zip(out,H): o['fpoly']=[list(map(list,p.exterior.coords)) for p in ([h['_f']] if isinstance(h['_f'],Polygon) else h['_f'].geoms)]
    json.dump(out,open('data/holes.json','w'));GRN.save('data/greens.json',{h['n']:h['_q'] for h in H})
def shade():
    w,h=int((X1-X0)/R),int((Y1-Y0)/R);Z=np.fromfile('data/Z.f32',np.float32).reshape(h,w)[::2,::2].copy();kind=np.fromfile('data/kind.u8',np.uint8).reshape(h,w)[::2,::2];M=np.memmap('data/mask.i16',np.int16,'r',shape=(h,w,4))[::2,::2].astype(np.float32)/100;dF,dG,dB,dT=[np.array(M[...,k]) for k in range(4)]
    gx=cv2.Sobel(Z,cv2.CV_32F,1,0,ksize=3)/8/(2*R);gy=cv2.Sobel(Z,cv2.CV_32F,0,1,ksize=3)/8/(2*R);n=1/np.sqrt(1+gx*gx+gy*gy);S=np.array([-.80,.25,.62]);S/=np.linalg.norm(S);sh=np.clip((-gx*S[0]-gy*S[1]+S[2])*n,0,1)
    pal=np.array([[196,224,240],[215,225,228],[170,200,215],[60,120,80],[230,238,240],[250,250,250],[175,205,225]],float)[kind];im=pal*(.35+.75*sh[...,None]);im[dF>0]=im[dF>0]*.3+np.array([40,150,70])*.7*(.4+.7*sh[dF>0][:,None]);im[dG>0]=np.array([90,220,130])*(.4+.7*sh[dG>0][:,None]);im[dB>0]=[120,190,235];im[dT>0]=[60,60,220];im[Z<0]=[150,110,50]
    cv2.imwrite('out/shade.png',np.clip(im,0,255).astype(np.uint8)[::-1])
def dune_slope(Z):
    z=cv2.GaussianBlur(Z.astype(np.float32),(0,0),2);return np.hypot(cv2.Sobel(z,cv2.CV_32F,1,0,ksize=3),cv2.Sobel(z,cv2.CV_32F,0,1,ksize=3))/8/R
def far():
    g=Grid(-7000,-6500,9000,7500,8.);Z,k,_,_=base(g,False)
    # match the near ground where they overlap
    N=np.fromfile('data/Z.f32',np.float32).reshape(int((Y1-Y0)/R),int((X1-X0)/R));a=cv2.resize(N,None,fx=R/8,fy=R/8,interpolation=cv2.INTER_AREA);i=int((Y0-g.y0)/8);j=int((X0-g.x0)/8);Z[i:i+a.shape[0],j:j+a.shape[1]]=a
    Z.astype(np.float32).tofile('data/ZF.f32');k.tofile('data/kindF.u8');m=json.load(open('data/meta.json'));m['far']=[g.x0,g.y0,g.r,g.w,g.h];json.dump(m,open('data/meta.json','w'))
if __name__=='__main__': {'main':main,'far':far,'shade':shade}[sys.argv[1]]()
