# Hollowmere, one place: a river that sank through the rock level by level. z=0 is the live river.
import sys;sys.argv=[''];import numpy as np, json, cv2, ctypes, subprocess, os
sys.path.insert(0,'../greens');import greens as GRN;GD=GRN.load('greens.json');GQ={}     # each green, its surface and the sand beside it: greens.json
exec(open('lookbake.py').read().split("# ---------- the hole")[0].replace("print('regions')",""))
from scipy.interpolate import RBFInterpolator, PchipInterpolator as PI
X0,X1,Y0,Y1=-100,1844,20,1140;R=1.0
gx=np.arange(X0,X1,R,np.float32);gy=np.arange(Y0,Y1,R,np.float32);GX,GY=np.meshgrid(gx,gy)
def samp(A,x,y,o=1):
    if np.ndim(x)==0: return float(map_coordinates(A,[[(y-Y0)/R],[(x-X0)/R]],order=o,mode='nearest')[0])
    return map_coordinates(A,[(np.asarray(y,float)-Y0)/R,(np.asarray(x,float)-X0)/R],order=o,mode='nearest')
H=json.load(open('holes.json'))
def band(x,y,P):
    best=np.full(np.shape(x),1e9,np.float32);F=[np.array(c,float) for c in zip(*P)];n=len(P);t=np.linspace(0,n-1,n*8-7);q=[PI(np.arange(n),c)(t) for c in F]
    for i in range(len(t)-1):
        ax,ay,l0,r0=[c[i] for c in q];bx,by,l1,r1=[c[i+1] for c in q];dx=bx-ax;dy=by-ay;L2=dx*dx+dy*dy+1e-9
        s=np.clip(((x-ax)*dx+(y-ay)*dy)/L2,0,1);side=(x-ax)*dy-(y-ay)*dx;w=np.where(side>0,r0+(r1-r0)*s,l0+(l1-l0)*s)
        best=np.minimum(best,np.hypot(x-ax-dx*s,y-ay-dy*s)-w)
    return best
def ell(x,y,cx,cy,rx,ry,rot=0):
    c,s=np.cos(rot),np.sin(rot);u=((x-cx)*c+(y-cy)*s)/rx;v=(-(x-cx)*s+(y-cy)*c)/ry;return (np.hypot(u,v)-1)*min(rx,ry)
def local(P,m=40):
    P=np.array([p[:2] for p in P]);a=P.min(0)-m;b=P.max(0)+m;return slice(max(0,int(a[1]-Y0)),int(b[1]-Y0)),slice(max(0,int(a[0]-X0)),int(b[0]-X0))
def path(P,n=16): return spline(P,n=n,closed=False)
def dist(P):  # distance to a polyline and the fraction along it
    Q=path(P);d=np.full(GX.shape,1e9,np.float32);t=np.zeros(GX.shape,np.float32);L=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]
    s_=local(P,170);x=GX[s_];y=GY[s_];dd=d[s_];tt=t[s_]
    for i in range(len(Q)-1):
        a=Q[i];v=Q[i+1]-a;s=np.clip(((x-a[0])*v[0]+(y-a[1])*v[1])/(v@v+1e-9),0,1);e=np.hypot(x-a[0]-v[0]*s,y-a[1]-v[1]*s);m=e<dd;dd[m]=e[m];tt[m]=(L[i]+s[m]*(L[i+1]-L[i]))
    return d,t/ L[-1]
tl=lambda h,i:'S' if (h['n']==7 and i<2) else 'B' if (h['n']==3 and i<2) else h['lev']
big=lambda:np.full(GX.shape,60.,np.float32)
def put(A,s,v): A[s]=np.minimum(A[s],v)
LV={k:dict(F=big(),G=big(),T=big(),B=big()) for k in 'BCS'}      # B,C lower ground; S the surface
for h in H:
    A=LV[h['lev']]
    for P in h['fw']: s=local(P,60);put(A['F'],s,band(GX[s],GY[s],P)+2.0*(fbm(GX[s]/19+3,GY[s]/19,2)-.5))
    s=local(h['green'],60);d=None
    for g in h['green']: e=ell(GX[s],GY[s],*g);d=e if d is None else smin(d,e,5)
    d=d+.8*(fbm(GX[s]/8,GY[s]/8,2)-.5);own=lambda x,y,d=d,s=s:map_coordinates(d,[(np.asarray(y,float)-GY[s][0,0])/R,(np.asarray(x,float)-GX[s][0,0])/R],order=1,mode='nearest')
    q=GQ[h['n']]=GRN.Green(GD[h['n']],own=own,seed=h['n']);put(A['G'],s,q.sd(GX[s],GY[s]).astype(np.float32));put(A['B'],s,q.sdb(GX[s],GY[s]).astype(np.float32));h['gs']=GRN.polys(q)
    if not q.q.get('keep'): h['bk']=[b for b in h['bk'] if min(float(own([l[0]],[l[1]])[0])-max(l[2],l[3]) for l in b)>14]
    for i,(t,b) in enumerate(zip(h['tees'],h['tb'])):
        s=local([t],70);c,q=np.cos(b),np.sin(b);u=(GX[s]-t[0])*c+(GY[s]-t[1])*q;u=u+2.3*(h['n']==7 and i<2);v=-(GX[s]-t[0])*q+(GY[s]-t[1])*c;put(LV[tl(h,i)]['T'],s,np.maximum(np.abs(u)-(5.2 if i==0 else 4.2),np.abs(v)-(4 if i==0 else 3.4))-.6)
    for b in h['bk']:
        s=local(b,24);d=None
        for l in b: e=ell(GX[s],GY[s],*l);d=e if d is None else smin(d,e,2.2)
        put(A['B'],s,d+1.3*(fbm(GX[s]/3.4,GY[s]/3.4,2)-.5))
for A in LV.values(): A['turf']=np.minimum(np.minimum(A['F']-6,A['G']-7),A['T']-3)
# ---------- 1. rooms: every stretch of old river the caves were cut by ----------
ROOMS=[]   # polyline x,y, half width, height, floor
def room(P,p=2.4): ROOMS.append(dict(P=P,p=p))
room([(-240,440,84,500,80),(-90,474,80,500,80),(40,500,74,500,77),(142,520,78,500,73)],3)
room([(150,524,84,86,72),(215,541,80,86,71),(300,556,64,74,69),(380,584,56,66,67),(450,604,52,62,66),(515,592,50,58,64),(575,585,50,60,62)],2.5)
room([(436,604,40,50,66),(448,660,40,60,66),(456,730,42,64,68),(463,806,44,62,71)],2.3)
STAIR=[(905,800,58,66,42),(985,848,74,76,34),(1092,905,82,80,22),(1190,935,80,76,12),(1285,955,78,68,5)]
room(STAIR,2.5)
room([(1285,955,76,68,5),(1318,860,82,64,2),(1338,728,96,60,2),(1342,626,97,50,5),(1350,530,100,58,5),(1385,400,112,62,5),(1375,280,110,60,5),(1335,165,96,58,6)],2.6)
room([(1335,165,96,58,6),(1430,150,92,64,6),(1520,140,86,62,6),(1605,205,80,60,6)],2.6)
room([(868,725,34,52,36),(905,800,50,62,42)],2.3)
room([(1060,665,17,46,2),(1130,745,16,40,2),(1190,850,18,40,2)],2)        # the slot the river leaves by
# ---------- 2. ground ----------
def rbf(P,sm=1.):
    P=np.array(P,float);q=6;x=GX[::q*2,::q*2];y=GY[::q*2,::q*2];z=RBFInterpolator(P[:,:2]/100,P[:,2],kernel='linear',smoothing=.02*sm)(np.c_[x.ravel(),y.ravel()]/100).reshape(x.shape)
    return gaussian_filter(cv2.resize(z.astype(np.float32),(GX.shape[1]+0,GX.shape[0]),interpolation=cv2.INTER_CUBIC),9)
dn=lambda a,b,s=0.:2*(fbm(GX/a+s,GY/b,2)-.5)
turfB,turfC,turfS=[LV[k]['turf'] for k in 'BCS']
o=lambda t:ss(0,24,t)
FB=rbf([(-200,450,81),(-90,474,80),(60,512,77),(170,535,72),(288,566,69),(355,584,67.5),(432,606,66.5),(527,588,64),(446,640,69.5),(448,690,67.5),(454,745,69.5),(462,805,72.8),(466,847,74.5),(300,500,70),(60,440,78),(60,570,82)])
FB+=1.5*dn(52,52,2)+.8*dn(23,23,7)+o(turfB)*(2.6*(fbm(GX/30+4,GY/30,3)-.42)+.8*dn(8,8))
CRK=[(-240,400),(-120,425),(0,452),(90,474),(160,486),(230,496),(290,505),(318,510)];dCk,_=dist(CRK);FB-=2.6*ss(9,3,dCk+2*dn(12,12,3))+.030*np.clip(70-dCk,0,70)
GEO=(466,848,51);zg=74.;rG_=np.hypot(GX-GEO[0],GY-GEO[1]);k=ss(48,36,rG_);FB=FB*(1-k)+(zg+.0044*np.clip(rG_-10,0,40)**2+.5*dn(14,14,5))*k
dSw=ell(GX,GY,320,509,19,14,.15)+3*dn(11,11,8)                              # the swallow hole: where the creek goes down
FC=rbf([(560,640,34),(610,556,29),(735,500,24),(810,462,26),(890,428,27),(985,505,23),(1085,575,31),(944,684,29),(850,642,25),(700,700,32),(780,720,34),(905,800,42),(985,848,35),(1092,905,22),(1190,935,12),(1262,948,6),(1320,860,3),(1338,728,3),(1340,640,6),(1366,592,9.5),(1434,385,8),(1470,400,12),(1412,318,8.5),(1318,226,8),(1290,300,4),(1340,128,9),(1430,190,9),(1535,102,9),(1618,214,7),(1650,300,4),(1010,440,34),(640,460,33),(800,400,33),(1000,560,24)])
CH=[(560,716),(630,655),(715,592),(785,540),(850,496),(905,496),(945,548),(995,608),(1055,662),(1130,745),(1190,850)]
dCh,tCh=dist(CH);wCh=np.interp(tCh,[0,.2,.4,.55,.62,.75,.9,1],[14,19,20,23,21,18,14,12]);dCh=dCh-wCh+5*dn(26,26,1)+2.4*dn(9,9,6);dCh=np.maximum(dCh,-(turfC-2.6))   # negative inside the Deep, never into the turf
FC+=-.026*np.clip(95-dCh,0,95)*(GX<1130)*ss(1190,1090,GX)+1.8*dn(56,56,12)+.9*dn(24,24,17)+o(turfC)*(3.0*(fbm(GX/28+4,GY/28,3)-.42)+.9*dn(7,7,2))
CONE=(850,642);rc=np.hypot(GX-CONE[0],GY-CONE[1])+5*dn(30,30,9)*ss(20,50,np.hypot(GX-CONE[0],GY-CONE[1]));an=np.arctan2(GY-CONE[1],GX-CONE[0])
CLR=[((527,588),(850,642)),((740,505),(850,642)),((740,505),(985,505)),((1085,575),(850,642)),((905,800),(1262,948))]
co=22*(1-ss(17,80,rc))**1.15;shelf=np.exp(-((an+.12)/.42)**2)*ss(22,11,np.abs(rc-42));FC+=co*(1-shelf)+22*(1-ss(17,80,42))**1.15*shelf
# the Stair: rimstone terraces, each a level tread behind a raised lip
sd,st_=dist([p[:2] for p in STAIR]);sL=float(np.sum(np.hypot(*np.diff(path([p[:2] for p in STAIR]),axis=0).T)));sA=st_*sL;stM=ss(100,84,sd)*ss(62,80,sA)*ss(400,372,sA)
TR=42.;wv=sA+13*dn(38,38,21)+5*dn(15,15,4)+5*np.abs(np.sin(GX/13+GY/17));q=wv/TR;i_=np.floor(q);f_=q-i_;zt=lambda i:np.interp((i+.5)*TR,[0,95,213,310,401],[42,36,22,12,6])
tread=zt(i_)+(zt(i_+1)-zt(i_))*ss(.80,.985,f_);rim=.75*np.exp(-((f_-.77)/.035)**2)
FWS=np.minimum(LV['C']['F'],LV['C']['G']-5);pool=ss(5,12,FWS)*ss(.02,.12,f_)*ss(.79,.70,f_)
cross=(np.abs(wv-TR*6.85)<13)                                                              # one pool runs right across, short of the green
pool=np.maximum(pool,cross*ss(1.5,4.5,FWS));FC=FC*(1-stM)+(tread+rim*ss(2,8,FWS)-1.7*pool+.5*dn(19,19,3))*stM
WAT=np.full(GX.shape,-99.,np.float32);m=(stM>.6)&(pool>.02);WAT[m]=(zt(i_)-.22)[m]
# still water: the pool under the first hole in the roof, the Black Lake, the cenote
def lake(P,w=26.):
    M=np.zeros(GX.shape,np.uint8);cv2.fillPoly(M,[np.round(((spline(P)-[X0,Y0]))*16).astype(np.int32)],1,shift=4);return ((edt(M==0)-edt(M>0))).astype(np.float32)+3*dn(22,22,8)+1.2*dn(8,8,1)
LK1=lake([(1255,900),(1290,890),(1350,800),(1395,765),(1412,715),(1398,686),(1352,683),(1300,690),(1262,720),(1250,800)])
LK2=lake([(1296,612),(1330,592),(1362,560),(1388,520),(1396,470),(1397,430),(1396,385),(1390,350),(1372,318),(1346,292),(1322,262),(1288,262),(1262,300),(1255,400),(1250,520),(1268,590)])
LK3=lake([(1600,262),(1590,232),(1602,226),(1630,238),(1648,216),(1640,186),(1670,176),(1712,196),(1735,250),(1716,304),(1660,326),(1610,308)])
CR9=lake([(1290,190),(1302,170),(1345,166),(1400,178),(1440,190),(1500,205),(1560,232),(1604,262),(1590,285),(1520,250),(1440,226),(1350,205),(1310,206)])
LK=np.minimum(np.minimum(LK1,LK2),np.minimum(LK3,CR9));LK=np.maximum(LK,-(np.minimum(np.minimum(LV['C']['F']-2.,LV['C']['G']-3.),LV['C']['T']-3)))
near=ss(1215,1262,GX);bank=np.where(LK>0,np.minimum(FC,.5+.05*LK+.0007*LK**2),0.)
FC=np.where(near>0,FC*(1-near)+near*np.where(LK>0,bank+.4*dn(17,17,3),-.2+np.maximum(LK,-22)*.30),FC);WAT[(LK<4)&(GX>1225)]=0.35
BEACH=big()
for h in H:
    for b in h.get('beach',[]): s=local([b],70);put(BEACH,s,ell(GX[s],GY[s],*b)+2.2*dn(16,16,4)[s])
FC=np.where((BEACH<6)&(LK>0),np.maximum(FC,1.2+4.2*ss(4,-20,BEACH)),FC)
FD=1.0+2.0*dn(20,20,5)-2.4*ss(7,2,dist(CH)[0]);FD=np.where(GX>1205,-13.,FD);WAT[(dist(CH)[0]<9)&(GX<1215)&(WAT<-50)]=.3
m=(dCk<7.5)&(FB>40);WAT[m]=gaussian_filter(FB+2.0*ss(9,3,dCk),5)[m]-.9
# the surface: a jungle plateau of small steep hills, leaning east toward the sea
FS=rbf([(-100,300,150),(-100,650,155),(60,350,152),(60,680,156),(200,540,184),(260,540,184),(320,560,172),(200,640,182),(200,440,182),(460,600,158),(466,848,151),(463,740,154),(640,560,158),(820,560,158),(820,750,154),(900,400,150),(966,652,137),(1012,655,130),(1090,905,124),(1130,660,108),(1232,668,93),(1262,948,96),(1342,626,82),(1338,806,82),(1342,480,80),(1400,652,82),(1465,700,83),(1385,400,82),(1385,280,82),(1335,128,82),(1520,120,80),(1650,150,78),(1650,340,78),(1780,250,76),(1700,700,78),(1700,1000,84),(1100,200,120)])
karst=ss(20,75,turfS)*ss(0,1,np.clip((np.hypot(GX-1338,GY-690)-120)/60,0,1));kn=np.clip(fbm(GX/62+3,GY/62,3)-.40,0,1)*2.4;FS+=1.6*dn(60,60,31)+.9*dn(25,25,5)+karst*(kn**1.4*34)+o(turfS)*(1.5*dn(12,12,9)+1.*dn(5,5))
SPN=dict(a=(1290,640),b=(1398,628))
# leans on the surface hole: it drains to the first pit
FS+=.030*np.clip(np.hypot(GX-1338,GY-728)-70,0,70)*ss(1180,1240,GX)*(turfS<30)*0+ .02*(GY-660)*-1*ss(1100,1160,GX)*ss(1300,1250,GX)*ss(20,0,turfS)
DB=GX-(548+7*dn(17,17,2)+3*dn(6,6,8)-9*np.minimum(np.abs((GY-588)/30.),1.6)**1.5*.4)      # the gallery floor stops here, high on the Hollow's wall
DB=np.maximum(DB,np.where((GX>400)&(GX<560)&(GY>705)&(0>1),1,-1e3))
SWm=-dSw                                                                    # positive inside the swallow
# greens, tees and sand cut in
GZ={}
def fine(F,k):
    A=LV[k]
    for h in H:
        if h['lev']==k:
            g=h['green'][0];q=GQ[h['n']];s=local([g],75);w=np.maximum(1-ss(3,20,q.sd(GX[s],GY[s])),(1-ss(2,8,q.sdb(GX[s],GY[s])))*(q.sd(GX[s],GY[s])<18));z=float(samp(F,g[0],g[1]))+{4:.4,1:.3}.get(h['n'],0.);z={7:5.8,2:74.6,9:5.4}.get(h['n'],z);GZ[h['n']]=z
            F[s]=F[s]*(1-w)+(z+q.z(GX[s],GY[s]))*w
        for i,(t,b) in enumerate(zip(h['tees'],h['tb'])):
            kk=tl(h,i)
            if kk!=k: continue
            c,q=np.cos(b),np.sin(b);d=np.maximum(np.abs((GX-t[0])*c+(GY-t[1])*q+2.3*(h['n']==7 and i<2))-5.2,np.abs(-(GX-t[0])*q+(GY-t[1])*c)-4);w=ss(6,.4,d);z=float(samp(F,t[0],t[1]))+(1.2 if i==0 else .5);h.setdefault('tz',{});h['tz'][str(i)]=z;F=F*(1-w)+z*w
    d=A['B'];return F-1.35*ss(.15,-2.2,d)*(.75+.25*ss(0,-3,d))+.34*np.exp(-((d-1.1)/1.)**2)
for h in H: h['tz']={}
FB=fine(FB,'B').astype(np.float32);FC=fine(FC,'C').astype(np.float32);FS=fine(FS,'S').astype(np.float32);FD=FD.astype(np.float32)
for h in H:                    # four flags a green, on its calm ground
    q=GQ[h['n']];s=local([h['green'][0]],40);F={'B':FB,'C':FC,'S':FS}[h['lev']];g_=np.hypot(*np.gradient(F[s]));m=(q.sd(GX[s],GY[s])<-3.2)&(cv2.dilate(g_,np.ones((3,3)))<.028);h['pins']=[[round(float(v),2) for v in p] for p in GRN.pins(np.c_[GX[s][m],GY[s][m]],q.flags())]
isB=(DB<0);DEEP=np.minimum(dCh,1e3)<0
G=np.where(isB,np.where(SWm>0,20.,FB),np.where(DEEP&(GX<1215),FD,FC)).astype(np.float32)     # the ground below, whichever level it is on
