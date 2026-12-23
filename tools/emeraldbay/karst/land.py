# Emerald Bay, one place: a limestone tableland that rain rotted full of holes and the sea then drowned.
# x east, y north, metres. Low water 0, high water 2.4. Everything here is land; golf.py only says where turf is.
import numpy as np, cv2, json
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter, map_coordinates
from scipy.interpolate import PchipInterpolator as PI
from golf import H,SETS,TG3HIGH
X0,X1,Y0,Y1=-60,2000,-42,1810;NX,NY=X1-X0,Y1-Y0
gx=np.arange(X0,X1,dtype=np.float32);gy=np.arange(Y0,Y1,dtype=np.float32);GX,GY=np.meshgrid(gx,gy)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def N1(sc,seed):
    r=np.random.RandomState(seed);w=int(NX/sc)+6;h=int(NY/sc)+6;a=r.rand(h,w).astype(np.float32)
    M=np.float32([[1/sc,0,2],[0,1/sc,2]]);return np.clip(cv2.warpAffine(a,M,(NX,NY),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE),0,1)
def N(sc,seed,o=3):
    s=0;a=1;t=0
    for i in range(o): s=s+a*N1(sc/2.03**i,seed*17+i);t+=a;a*=.5
    return (s/t-.5)*2
def samp(A,x,y,o=1):
    x=np.asarray(x,float);r=map_coordinates(A,[np.atleast_1d(np.asarray(y,float))-Y0,np.atleast_1d(x)-X0],order=o,mode='nearest');return r if x.ndim else float(r[0])
def spl(P,n=14):
    P=np.array(P,float);m=len(P);t=np.arange(-3,m+3);Q=P[t%m];from_=np.linspace(0,m,m*n,endpoint=False)
    i=np.floor(from_).astype(int);f=(from_-i)[:,None];g=lambda k:P[(i+k)%m];a,b,c,d=g(-1),g(0),g(1),g(2)
    return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f**2+(3*b-a-3*c+d)*f**3)
def poly(P,smooth=True):
    m=np.zeros((NY,NX),np.uint8);q=spl(P) if smooth else np.array(P,float);cv2.fillPoly(m,[np.round((q-[X0,Y0])*16).astype(np.int32)],1,shift=4);m=m.astype(bool);return (edt(~m)-edt(m)).astype(np.float32)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def band(x,y,P):
    best=np.full(np.shape(x),1e9,np.float32);F=[np.array(c,float) for c in zip(*P)];n=len(P);t=np.linspace(0,n-1,n*6-5);q=[PI(np.arange(n),c)(t) for c in F]
    for i in range(len(t)-1):
        ax,ay,l0,r0=[c[i] for c in q];bx,by,l1,r1=[c[i+1] for c in q];dx=bx-ax;dy=by-ay;L2=dx*dx+dy*dy+1e-9
        s=np.clip(((x-ax)*dx+(y-ay)*dy)/L2,0,1);side=(x-ax)*dy-(y-ay)*dx;w=np.where(side>0,r0+(r1-r0)*s,l0+(l1-l0)*s);best=np.minimum(best,np.hypot(x-ax-dx*s,y-ay-dy*s)-w)
    return best
def ell(x,y,cx,cy,rx,ry,rot=0): c,s=np.cos(rot),np.sin(rot);u=((x-cx)*c+(y-cy)*s)/rx;v=(-(x-cx)*s+(y-cy)*c)/ry;return (np.hypot(u,v)-1)*min(rx,ry)
def loc(P,m=45): P=np.array([p[:2] for p in P]);a=P.min(0)-m;b=P.max(0)+m;return slice(max(0,int(a[1]-Y0)),int(b[1]-Y0)),slice(max(0,int(a[0]-X0)),int(b[0]-X0))
big=lambda v=80.:np.full((NY,NX),v,np.float32)
def put(A,s,v): A[s]=np.minimum(A[s],v)
def B(*P,w=None): d=big(200);s=loc(P,190);d[s]=band(GX[s],GY[s],[p if len(p)>2 else (*p,w,w) for p in P]);return d
def E(cx,cy,rx,ry,rot=0): return ell(GX,GY,cx,cy,rx,ry,rot).astype(np.float32)
# ---------- turf ----------
import sys;sys.path.insert(0,'../../greens');import greens as GRN;GD=GRN.load('greens.json');GQ={}      # greens.json: each green, its surface and the sand beside it
dF,dG,dT,dB=big(),big(),big(),big();n19=N(19,3,2);n8=N(8,4,2);n3=N(3.4,5,2)
for h in H:
    for P in h['fw']: s=loc(P,60);put(dF,s,band(GX[s],GY[s],P)+2.0*n19[s])
    s=loc(h['green'],50);d=None
    for g in h['green']: e=ell(GX[s],GY[s],*g);d=e if d is None else smin(d,e,5)
    put(dG,s,d+.7*n8[s])
    if h['n'] in GD:
        own=lambda x,y,A=dG,s=s:map_coordinates(A[s],[np.asarray(y,float)-GY[s][0,0],np.asarray(x,float)-GX[s][0,0]],order=1,mode='nearest')
        q=GQ[h['n']]=GRN.Green(GD[h['n']],own=own,seed=h['n']);h['gs']=GRN.polys(q)
        if not q.q.get('keep'): h['bk']=[b for b in h['bk'] if min(max(float(own([l[0]],[l[1]])[0]),float(np.hypot(l[0]-h['green'][0][0],l[1]-h['green'][0][1]))-20)-max(l[2],l[3]) for l in b)>14]
        dG[s]=np.where(own(GX[s],GY[s])<12,np.maximum(dG[s],0)*0+q.sd(GX[s],GY[s]),dG[s]).astype(np.float32);dB[s]=np.minimum(dB[s],q.sdb(GX[s],GY[s])).astype(np.float32)
    P2=h['line'][1];
    h['tz']=[]
    for t in h['tees']:
        A2=P2;a=np.arctan2(A2[1]-t[1],A2[0]-t[0]) if h['n']!=5 else np.arctan2(1380-t[1],1590-t[0])
        s=loc([t],24);c,q=np.cos(a),np.sin(a);u=(GX[s]-t[0])*c+(GY[s]-t[1])*q;v=-(GX[s]-t[0])*q+(GY[s]-t[1])*c;put(dT,s,np.maximum(np.abs(u)-4.4,np.abs(v)-3.4)-.6);h['tz'].append((t[0],t[1],a,t[2]))
    for b in h['bk']:
        s=loc(b,24);d=None
        for l in b: e=ell(GX[s],GY[s],*l);d=e if d is None else smin(d,e,2.4)
        put(dB,s,d+1.2*n3[s])
turf=np.minimum(np.minimum(dF-6,dG-6),dT-2.5)
WQ=ss(4,40,turf);WX=(20*N(64,71,2)+7*N(21,72,2))*WQ;WY=(20*N(64,73,2)+7*N(21,74,2))*WQ
warp=lambda A:cv2.remap(A,(GX-X0+WX).astype(np.float32),(GY-Y0+WY).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
# ---------- 1. the tableland and what is left of it: rock with a top (layer 1) ----------
TABLE=poly([(585,1060),(572,1130),(568,1210),(612,1268),(700,1285),(800,1262),(900,1276),(1010,1292),(1110,1312),(1200,1345),(1265,1352),(1330,1322),(1390,1240),(1424,1130),(1432,1010),(1428,900),(1424,800),(1405,725),(1340,688),(1250,692),(1180,728),(1130,788),(1080,858),(1010,900),(930,918),(850,912),(770,930),(690,945),(625,985)])
TABLE=warp(TABLE)
BENCH=poly([(388,294),(470,288),(560,291),(640,300),(690,300),(735,294),(762,310),(772,365),(560,400),(380,372)])          # an old shoreline, 14 m up
WHEAD=poly([(226,384),(232,440),(290,468),(372,455),(390,372),(330,346),(285,344),(244,350),(228,364)]);THEAD=poly([(304,292),(298,326),(306,346),(334,350),(352,338),(350,308),(330,290)])
EHEAD=poly([(812,382),(808,440),(850,434),(880,416),(882,388),(858,376)])
NAIL=E(157,342,22,20,.4);T4=E(1460,719,21,16,.6);T4=smin(T4,E(1435,735,22,26,0),6);T4=smin(T4,E(1433,708,17,15,0),6);T5=E(1570,1155,22,28,0);T7=E(1082,1065,28,15,.1);T9=E(557,1297,20,20,.3);T9=smin(T9,E(585,1262,24,24,0),8)
L1=[(TABLE,None),(BENCH,None),(WHEAD,None),(THEAD,None),(EHEAD,None),(NAIL,None),(T4,None),(T9,None),(T5,None)]
u3=N(75,11,2);u4=N(26,12,2);off=ss(0,26,turf)
def tableT():
    h=52+13.*ss(5,-3.5,T7)+2.6*u3+.8*u4+off*(2.2*N(40,13,3)+.8*N(9,14,2))
    h+=-3.0*ss(1000,640,GX)                                               # the whole table leans west and south, the way it drained
    h+=.045*np.clip(GY-985,-70,60)*ss(1040,980,GX)*ss(690,760,GX)          # the 7th tilts to the southern rim
    for cx,cy,r in SH: d=np.hypot(GX-cx,GY-cy)-r;h-=1.5*np.exp(-(np.maximum(d,0)/13.)**1.4)   # the ground sags toward each shaft
    return h
SH=[(950,1019,12.5),(860,986,15.5),(790,1010,10.5)]                              # the skylights: shafts right through to the sea
Tt=tableT();Tb=14.2+.7*u4+.05*(GY-320)*1.0+off*.8*N(12,15,2)
Tw=np.where(NAIL<8,21.2+.25*u4,np.where(T4<9,11.6,np.where(T9<9,8.6,np.where(EHEAD<9,20.6+.3*u4,np.where(T5<9,26.4,np.where((WHEAD<8)&(GX<400)&(GY>352),27.6-.17*np.clip(400-GY,0,40)-.06*np.clip(250-GX,0,40)+.4*u4,22.4+.3*u4))))))
m1=TABLE.copy();T1=Tt.copy();lv=np.zeros((NY,NX),np.uint8)
for i,(d,T) in enumerate(((BENCH,Tb),(np.minimum.reduce([WHEAD,THEAD,EHEAD,NAIL,T4,T9,T5]),Tw))):
    k=d<m1;T1=np.where(k,T,T1);m1=np.minimum(m1,d)
for hn,cut in((1,1),(2,1),(4,1)):                                           # the cliff starts right in front of these tees
    tx,ty,a_,_=H[hn]['tz'][cut];c_,q_=np.cos(a_),np.sin(a_);tu=(GX-tx)*c_+(GY-ty)*q_;tv=-(GX-tx)*q_+(GY-ty)*c_;fr=(tu>-30)&(tu<60)&(np.abs(tv)<27)&(m1<30)&(T1>17)
    m1=np.where(fr,np.maximum(m1,np.minimum(tu-6.2+1.2*N(7,81,2),26)),m1)
for hn,hw in((0,9.),(6,14.)):                                               # and the turf falls away in front of these
    tx,ty,a_,_=H[hn]['tz'][0];c_,q_=np.cos(a_),np.sin(a_);tu=(GX-tx)*c_+(GY-ty)*q_;tv=-(GX-tx)*q_+(GY-ty)*c_;base_=52. if hn==6 else 21.
    T1=np.where((m1<4)&(tu<60)&(T1>base_),np.maximum(T1-np.clip(tu-4.6,0,60)*.75*ss(hw+4,hw-2,np.abs(tv)),np.minimum(T1,base_)),T1)
waist=np.zeros((NY,NX),np.float32);waist=np.maximum(np.maximum(waist,ss(14,2,NAIL)*8.),ss(14,2,T5)*4.)        # how far the sea has eaten in under a stack
# ---------- 2. what stood higher: towers and ridges (layer 2) ----------
TW=[(1200,892,82,56,.4,122),(1322,985,56,74,0,134),(1158,968,40,36,0,104),(1332,1186,40,56,.25,118),(985,1192,64,38,.15,98),(866,1152,52,42,0,92),(1296,786,60,44,.2,104),(1392,905,34,58,0,98),(770,1218,44,30,.2,84),
 (430,424,84,62,.1,96),(560,446,112,72,0,130),(700,424,84,60,-.2,108),(790,418,36,34,0,70),
 (1122,534,8.5,9.5,.3,29),(60,700,60,46,.4,120),(240,1010,46,66,.2,132),(395,820,20,18,0,66),(180,640,17,15,0,52),(700,690,30,26,.3,88),(560,700,15,13,0,46),(1742,610,56,48,.2,136),(1880,1010,50,74,0,128),(1180,1660,76,48,.2,142),(905,1580,46,42,0,112),(828,1650,20,18,0,64),(1760,1610,60,52,0,128),(80,1330,44,60,.2,126),(1330,1560,17,15,0,44),(480,1010,18,22,0,70),(1700,900,14,13,0,40),(1480,470,40,34,.3,104),(1590,420,18,17,0,58),(60,220,50,44,0,110),(1120,250,56,40,.2,124),(1230,300,17,16,0,50)]
m2=big(200);T2=np.zeros((NY,NX),np.float32)
CW=poly([(352,392),(376,366),(430,353),(540,360),(650,357),(745,354),(812,372),(832,408),(800,470),(690,500),(560,522),(440,496),(368,456)])
CW=warp(CW)
for cx,cy,rx,ry,rot,t in TW:
    e=E(cx,cy,rx,ry,rot) if min(rx,ry)<20 else warp(E(cx,cy,rx,ry,rot));m2=np.where(np.abs(e-m2)<60,smin(m2,e,9 if min(rx,ry)>25 else 2),np.minimum(m2,e))
    r=np.clip(1+e/min(rx,ry),0,2);T2=np.maximum(T2,t*(1-.42*np.clip(r,0,1.4)**2.4))
m2=np.minimum(m2,np.where((GX>330)&(GX<850)&(GY<560),CW,200));T2=np.maximum(T2,np.where(CW<12,64+10*N(40,21,2),0))
FIN=B((1418,858,13,13),(1450,851,9,9),(1494,848,8,8),(1540,848,9,9),(1570,848,12,11),(1586,848,9,9));m2=np.minimum(m2,FIN);T2=np.where((FIN<10)&(GX>1428),78+9*np.cos((GX-1500)/34.)-16*ss(1560,1592,GX),T2)
# the hollow island: a ring of rock round a lagoon
HC=(286,1562);hx,hy=GX-HC[0],GY-HC[1];ha=np.arctan2(hy,hx);hr=np.hypot(hx,hy*1.06);rin=92+7*np.sin(2*ha+.6)+5*np.sin(5*ha);rout=164+13*np.sin(3*ha+1)+7*np.sin(7*ha+2)
HR=np.maximum(rin-hr,hr-rout).astype(np.float32);m2=np.minimum(m2,HR);T2=np.where(HR<14,96+24*np.sin(3*ha+2.1)+12*np.sin(7*ha)+10*N(30,22,2)-18*np.clip(1+HR/36,0,1.3)**2,T2)
T2=T2+4*N(22,23,3)*ss(0,30,T2)
# ---------- 3. the holes rain made ----------
SC=(676,1143);ax=np.array([-.683,.730]);U=(GX-SC[0])*ax[0]+(GY-SC[1])*ax[1];V=-(GX-SC[0])*ax[1]+(GY-SC[1])*ax[0]
SINK=((np.hypot(U/93,V/65)-1)*65+3*N(30,31,2)).astype(np.float32);
for tx,ty,*_ in H[7]['tees']:                                       # a nose of rock under each tee, so you stand at the lip
    a_=np.arctan2(1190-ty,632-tx);c_,q_=np.cos(a_),np.sin(a_);SINK=np.maximum(SINK,3.0-(np.maximum(np.abs((GX-tx)*c_+(GY-ty)*q_+9)-9.6,np.abs(-(GX-tx)*q_+(GY-ty)*c_)-5.5)))
for tx,ty,*_ in H[7]['tees'][:4]:                                   # and nothing standing in front of it: past the lip the rock is cut away in a widening wedge
    a_=np.arctan2(1190-ty,632-tx);c_,q_=np.cos(a_),np.sin(a_);s_=(GX-tx)*c_+(GY-ty)*q_;w_=np.abs(-(GX-tx)*q_+(GY-ty)*c_)
    SINK=np.where((s_>.8)&(s_<60)&(w_<6.5+.35*s_),np.minimum(SINK,np.maximum((2.9-s_)*2-3*np.maximum(s_-3.4,0),-14)),SINK)
CAVE=[(1262,1420,34,34),(1258,1345,33,32),(1250,1290,34,33),(1243,1240,36,35),(1228,1198,37,37),(1190,1168,33,35),(1148,1150,30,30),(1105,1138,30,30),(1080,1130,27,27)]
TR=B(*CAVE)+3.2*N(28,32,2)
SHD=np.minimum.reduce([np.hypot(GX-a,GY-b)-r for a,b,r in SH]).astype(np.float32)+1.2*N(9,33,2)
hole=np.minimum(np.minimum(SINK,TR),SHD)
bell=np.where(SINK<30,15.,np.where(TR<30,7.,np.where(SHD<14,5.,0.))).astype(np.float32);bell=gaussian_filter(bell,3)
htop=np.where(TR<30,52,50).astype(np.float32)
# tunnels: axis a->b, half width, height, floor
TUBE=[(478,1530,356,1552,30,46,0),(1494,828,1494,868,24,52,2.5),(640,1088,560,1052,13,9,-7)]
# ---------- 4. the sea floor, the reef and the beaches ----------
bn=5*N(46,41,2)+2*N(15,42,2)
cx,cy,R=H[4]['ring'];rr=np.hypot(GX-cx,GY-cy)
RING=(np.abs(rr-R-3)-34).astype(np.float32)
LAND=np.minimum.reduce([B((366,280,16,14),(420,256,44,42),(500,232,66,46),(570,222,76,46),(640,240,66,42),(700,270,40,36),(740,290,24,28))+bn*.7,
 B(*[(x,y,l+13,r+13) for x,y,l,r in H[2]['fw'][0]])+bn*.45,B((875,402,15,15),(920,393,20,20))+bn*.3,B((1190,640,26,26),(1285,645,42,40),(1370,655,28,30),(1440,690,26,30))+bn*.6,
 B((1440,690,28,30),(1530,745,40,34),(1600,810,48,44),(1622,850,46,46),(1600,910,48,44),(1540,970,56,44),(1460,985,34,34))+bn*.7,B((1540,1000,20,22),(1560,1085,14,15),(1574,1160,19,19),(1579,1215,22,22))+bn*.45,
 RING+bn*.5,B((1262,1430,40,40),(1258,1370,50,50),(1250,1300,60,60),(1235,1210,60,60))+bn*.3,
 B((566,1300,14,14),(540,1350,22,22),(522,1420,38,36),(508,1490,48,46),(470,1534,44,44),(420,1541,44,44),(370,1549,34,34),(322,1556,34,36))+bn*.5]).astype(np.float32)
SB=((np.hypot((U-46)/78,(V+2)/84)-1)*78+3*N(18,43,2)).astype(np.float32);LAND=np.where(SINK<22,np.minimum(LAND,SB),LAND)          # the beach inside the sinkhole
rockin=((np.minimum(m1,m2)<0)&(hole>0));dl=edt(LAND>0).astype(np.float32);dr=edt(~rockin).astype(np.float32);LAND=np.where(LAND<0,LAND,np.minimum(dl,dr*.9+22+10*N(60,75,2)))
d=LAND;coral=N(34,44,3);deep=np.where(d<0,0,-.03*d-1.6*ss(3,30,d)-2.6*ss(40,110,d)-9*ss(90,230,d)-16*ss(200,420,d))
bed=deep+np.clip(1.6*coral+.7*N(9,45,2),-1.5,.0+.35*np.abs(deep))*ss(12,50,d)
bed=np.where(rr<R+3-34+0,np.where(rr<R-35,-.9-62*ss(R-35,R-46,rr+2*N(12,46,2)),-.9*ss(0,8,d)-.3),bed)                                                  # the blue hole
flat=ss(150,36,rr-R-20);bed=np.maximum(bed,np.where(rr>R,-1.3-1.5*ss(40,150,rr-R)-.9*np.clip(coral,0,1)-60*(1-flat)*ss(60,190,rr-R),-99))              # its reef flat
lag=hr<rin+6;bed=np.where(lag,np.maximum(bed,-3.4+.9*coral),bed);bed=np.where(SINK<20,np.maximum(bed,-5.5),bed)
eb=np.minimum(np.minimum(GX-X0,X1-GX),np.minimum(GY-Y0,Y1-GY));eb=np.where(eb<8,eb,np.maximum(8,eb-55*np.clip(N(130,87,2)+.35,0,2)-(np.hypot((GX-970)/1030,(GY-950)/860)>.98)*60*(np.hypot((GX-970)/1030,(GY-950)/860)-.98)*12));eb=np.maximum(eb,155*ss(230,120,np.minimum(dl,dr)));bed=-30+(bed+30)*ss(6,150,eb)*ss(2,40,np.minimum(np.minimum(GX-X0,X1-GX),np.minimum(GY-Y0,Y1-GY)))
hs=.45+2.7*ss(0,13,-d)+.45*N(28,47,2)*ss(6,16,-d)+.7*ss(12,30,-d)
hs+=np.where(dF<10,.55*N(33,48,2),0)
# lean and shape where the golf is
hs+=.035*np.clip(GY-np.interp(GX,[396,440,500,556,610,650],[262,248,228,217,222,240]),-28,28)*ss(330,420,GX)*ss(720,640,GX)*(GY<300)
hs+=.030*np.clip(1602-GX,-40,40)*(d<-6)*ss(735,780,GY)*ss(960,900,GY)*(GX>1470)
n9=(GX>470)&(GX<580)&(GY>1340)&(GY<1530)&(d<-3);hs+=np.where(n9,(.038*np.clip(GX-514-.0*GY,-30,30)+.75*np.sin((GY-1360)/24.)+.5*N(26,93,2))*ss(1340,1375,GY)*ss(1530,1505,GY)*ss(-3,-10,d),0)
q=np.hypot(GX-1608,GY-842);hs+=1.1*np.exp(-(q/26.)**2)
rk_=np.abs(rr-R-3);hs+=np.where((rk_<40)&(d<0),.9*np.cos((GX*np.cos(.7)+GY*np.sin(.7))/21.)*ss(30,14,rk_)-.030*(rr-R)*ss(24,10,rk_),0)   # the ring leans out to the lagoon, away from the hole
for sx,sy,sa in ((1041,440,1.22),(1160,588,-.28)):                                                   # the two low saddles the high tide covers
    su=(GX-sx)*np.cos(sa)+(GY-sy)*np.sin(sa);sv=-(GX-sx)*np.sin(sa)+(GY-sy)*np.cos(sa);kk=np.exp(-(su/19.)**4)*ss(52,40,np.abs(sv));hs=hs-np.clip(hs-1.25,0,9)*kk
# the roofless cave's floor climbs
CL=np.array(H[5]['line'],float);CLf=np.array([(1262,1430)]+[p[:2] for p in H[5]['fw'][0]]+[(1088,1132),(1060,1120)],float);seg=np.r_[0,np.cumsum(np.hypot(*np.diff(CLf,axis=0).T))]
s_=loc(CLf,60);best=np.full(GX[s_].shape,1e9);S=np.zeros_like(best);O=np.zeros_like(best)
for i in range(len(CLf)-1):
    a,b=CLf[i],CLf[i+1];v=b-a;L=np.hypot(*v);t=np.clip(((GX[s_]-a[0])*v[0]+(GY[s_]-a[1])*v[1])/L**2,0,1);dd=np.hypot(GX[s_]-a[0]-v[0]*t,GY[s_]-a[1]-v[1]*t);k=dd<best;best=np.where(k,dd,best);S=np.where(k,seg[i]+t*L,S);O=np.where(k,dd,O)
S=gaussian_filter(S,5);zz=PI([0,30,60,110,150,190,232,262,300,340,372,420],[2.6,3.4,6.2,10.5,16.5,24,28,33.5,40,46.5,49.6,51.5])(np.clip(S,0,420))+.0055*np.clip(O,0,40)**2+.8*n19[s_]+1.4*N(24,51,2)[s_]*ss(6,20,turf[s_])
wt=np.where(TABLE[s_]<-5,(TR[s_]<9)*1.,ss(15,1,TR[s_]))*ss(4,34,S);hs[s_]=hs[s_]*(1-wt)+zz*wt;LAND[s_]=np.where((TR[s_]<9)&(S>32),-20,LAND[s_]);INC=big(0);INC[s_]=(TR[s_]<9)&(S>40)
hs=np.where((LAND<0)&(SINK<20),hs+.045*np.clip(U-10,0,60),hs)                            # the hidden beach rises to its back wall
hs=np.where(dG+0>30,hs,hs)
bch=np.where(LAND<0,hs,bed)
# ---------- which level a point stands on ----------
top=(m1<-.0)&(hole>.0)&~((GX>330)&(GX<780)&(m1>-0))
G=np.where(top,T1,bch)
# the bank from the low shoreline up to the bench at the 2nd green
q=ss(638,700,GX)*ss(772,745,GX);ramp=bch+(Tb-bch)*ss(282-6,302,GY+0*q)
rk2=(GX>640)&(GX<772)&(GY>262)&(GY<312)&(LAND<0);w=ss(640,672,GX)*ss(771,742,GX)*rk2;ramp2=3.6+(14.2-3.6)*ss(268,303,GY)*ss(612,676,GX);G=np.where(rk2,np.where(top,G,np.maximum(bch,ramp2*w)),G)
# one idea in the shape of each green (u away from the player, w to his left)
CT={1:lambda u,w,r:.16*np.exp(-(w/4.5)**2),2:lambda u,w,r:.17*np.tanh((u-3)/2.2),3:lambda u,w,r:-.24*np.exp(-((u+1)/4.)**2),4:lambda u,w,r:.20*np.minimum(1,(r/9.)**2),5:lambda u,w,r:.20*np.exp(-((w+1)/4.)**2),
    6:lambda u,w,r:.20*np.tanh((u+3)/2.4),7:lambda u,w,r:.15*np.tanh((w-2)/2.4),8:lambda u,w,r:.26*np.minimum(1,(r/10.)**2),9:lambda u,w,r:-.22*np.exp(-((w-1)/4.)**2)}
def fine(h):
    for q in H:
        g=q['green'][0];s=loc([g],60);r=np.hypot(GX[s]-g[0],GY[s]-g[1]);k=1-ss(16,32,r);u=(GX[s]-g[0])*q['gd'][0]+(GY[s]-g[1])*q['gd'][1];w=-(GX[s]-g[0])*q['gd'][1]+(GY[s]-g[1])*q['gd'][0]
        z=q['gz']+.8*q['gt']*u+.006*w+CT[q['n']](u,w,r)*np.exp(-(r/17)**4)
        if q['n'] in GQ:
            _q=GQ[q['n']];_d=_q.sd(GX[s],GY[s]);k=np.maximum(k if _q.plain else 0,np.maximum(1-ss(3,18,_d),(1-ss(2,14,_q.sdb(GX[s],GY[s])))*(_d<22)));z=(z if _q.plain else q['gz']+_q.z(GX[s],GY[s]))-_q.deeper(GX[s],GY[s])
        kk=k*((np.abs(h[s]-z)<9)|(q['n']==6));h[s]=h[s]*(1-kk)+z*kk
        for x,y,a,z in q['tz']:
            s=loc([(x,y)],20);c,p=np.cos(a),np.sin(a);dd=np.maximum(np.abs((GX[s]-x)*c+(GY[s]-y)*p)-4.4,np.abs(-(GX[s]-x)*p+(GY[s]-y)*c)-3.4);k=ss(6.5,.3,dd)*(np.abs(h[s]-z)<12);h[s]=h[s]*(1-k)+z*k
    return h-1.25*ss(.15,-2.4,dB)*(.75+.25*ss(0,-3,dB))+.32*np.exp(-((dB-1.1)/1.)**2)
G=fine(G.astype(np.float32))
T1=np.where(top,G-.45,T1).astype(np.float32);
rim=ss(-7,-1,m1)*off;T1+=(.25+.8*np.clip(N(5,61,2),0,1))*rim                                # bare, pitted limestone at every edge
Z=lambda x,y:samp(G,x,y)
def lowG(): return np.where(top|((np.abs(G-bch)>9)&(hole>-1e9)&(INC<.5)&~((rk2>0)&(GX>640)))|((SINK<14)&(SINK>-1)),bch,G)      # the ground at the foot of everything
if __name__=='__main__':
    for n,A in dict(m1=m1,T1=T1,m2=m2,T2=T2,hole=hole,bell=bell,waist=waist,G=G,turf=turf).items(): A.astype(np.float32).tofile(f'data/{n}.f32')
    lowG().astype(np.float32).tofile('data/low.f32')
    json.dump(dict(x0=X0,y0=Y0,nx=NX,ny=NY,tube=TUBE),open('data/grid.json','w'));open('data/tube.txt','w').write(str(len(TUBE))+' '+' '.join(str(v) for t in TUBE for v in t))
    # quick look
    rockh=np.where((m2<0)&(hole>0),T2,-99);h=np.maximum(G,rockh);gy_,gx_=np.gradient(gaussian_filter(h,1));n=np.dstack([-gx_,-gy_,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);l=np.array([.45,-.55,.7]);sh=np.clip(n@(l/np.linalg.norm(l)),0,1)*.75+.3
    c=np.dstack([np.interp(G,[-60,-14,-5,-1.5,0,.3,60],v) for v in ([110,150,190,215,225,190,95],[40,120,190,225,235,225,150],[14,30,90,170,215,240,110])])
    c[rockh>G]=[120,150,130];c[(rockh>G)&(T2>60)]=[80,130,80]
    for m,v in((turf<0,[45,105,60]),(dF<0,[60,165,95]),(dG<0,[110,220,150]),(dT<0,[110,220,150]),(dB<0,[190,240,250])): c[m&(G>.2)&(rockh<=G)]=v
    im=np.uint8(np.clip(c*np.where(G<0,1,sh)[...,None],0,255))[::-1].copy()
    for h_ in H:
        for k,col in(('line',(255,255,255)),('bold',(40,200,255)),('bold2',(40,200,255))):
            if h_.get(k): cv2.polylines(im,[np.int32([(x-X0,Y1-y) for x,y in h_[k]])],False,col,2,16)
        x,y=h_['tees'][0][:2];cv2.putText(im,str(h_['n']),(int(x-X0)-8,int(Y1-y)+8),0,.9,(0,0,255),2,16)
    cv2.imwrite('out/map0.jpg',im)
    for h_ in H: print(h_['n'],'tees',[round(float(Z(t[0],t[1])),1) for t in h_['tees']],'green',round(float(Z(*h_['green'][0][:2])),1),'line z',[round(float(Z(*p)),1) for p in h_['line']][:6])

    for h_ in H: print(h_['n'],'m1',[round(float(samp(m1,t[0],t[1])),1) for t in h_['tees']],'hole',[round(float(samp(hole,t[0],t[1])),1) for t in h_['tees']],'sand-green gap',round(float((np.where(dB<0,dG,99)).min()),1) if h_['bk'] else '')
