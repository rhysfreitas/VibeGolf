# The Lost Valley, one place: a tableland of old sandstone cracked along straight joints, and a waterfall that has walked backwards through it.
# Every time the falls reached a new crack they turned and ran along it, so what is left is straight gorges, wedges, blocks and blades. No golf in here but where turf is.
import numpy as np, cv2, json, sys
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter, map_coordinates
from golf import H,SHARD
X0,X1,Y0,Y1=0,1760,0,1720;NX,NY=X1-X0,Y1-Y0
gx=np.arange(X0,X1,dtype=np.float32);gy=np.arange(Y0,Y1,dtype=np.float32);GX,GY=np.meshgrid(gx,gy)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def N1(sc,seed):
    r=np.random.RandomState(seed);w=int(NX/sc)+6;h=int(NY/sc)+6;a=r.rand(h,w).astype(np.float32);M=np.float32([[1/sc,0,2],[0,1/sc,2]])
    return np.clip(cv2.warpAffine(a,M,(NX,NY),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE),0,1)
def N(sc,seed,o=3):
    s=0;a=1;t=0
    for i in range(o): s=s+a*N1(sc/2.03**i,seed*17+i);t+=a;a*=.5
    return (s/t-.5)*2
def samp(A,x,y,o=1):
    x=np.asarray(x,float);r=map_coordinates(A,[np.atleast_1d(np.asarray(y,float))-Y0,np.atleast_1d(x)-X0],order=o,mode='nearest');return r if x.ndim else float(r[0])
def psd(P,m=60,far=300.,rnd=0.):          # signed distance to a straight-sided shape, corners rounded by rnd
    P=np.array(P,float);a=P.min(0)-m;b=P.max(0)+m;s=(slice(int(max(0,a[1]-Y0)),int(max(0,min(NY,b[1]-Y0)))),slice(int(max(0,a[0]-X0)),int(max(0,min(NX,b[0]-X0)))))
    x,y=GX[s],GY[s]
    def sd(P):
        d=np.full(x.shape,1e9,np.float32);c=np.zeros(x.shape,bool)
        for i in range(len(P)):
            p,q=P[i],P[i-1];e=q-p;w0,w1=x-p[0],y-p[1];t=np.clip((w0*e[0]+w1*e[1])/(e@e+1e-9),0,1);d=np.minimum(d,np.hypot(w0-e[0]*t,w1-e[1]*t));c^=((p[1]>y)!=(q[1]>y))&(x<(q[0]-p[0])*(y-p[1])/(q[1]-p[1]+1e-12)+p[0])
        return np.where(c,-d,d)
    d=sd(P)
    if rnd:                                                       # shrink, then grow: rounds the outside corners
        ins=(d<-rnd).astype(np.uint8);k=4;big_=cv2.resize(d,None,fx=1,fy=1);e=edt(~(big_<-rnd)).astype(np.float32);d=np.where(d<-rnd-1,d,np.where(d>-rnd-1,np.maximum(d,e-rnd-.5),d))
    o=np.full((NY,NX),far,np.float32);o[s]=d;return o
def seg(P,w,ext=None):                                            # a straight-walled crack through points: each reach runs on past its corner
    o=np.full((NY,NX),300,np.float32)
    for i in range(len(P)-1):
        a,b=np.array(P[i][:2],float),np.array(P[i+1][:2],float);u=(b-a)/np.hypot(*(b-a));v=np.array([-u[1],u[0]]);wa,wb=(P[i][2],P[i+1][2]) if len(P[i])>2 else (w,w);ea=wa*.75 if i else (0 if ext is None else ext);eb=wb*.75 if i<len(P)-2 else 0
        a2,b2=a-u*ea,b+u*eb;o=np.minimum(o,psd([a2+v*wa,b2+v*wb,b2-v*wb,a2-v*wa],90))
    return o
from shapely.geometry import LineString
def mitre(P,w): q=LineString(P).buffer(w,cap_style=2,join_style=2,mitre_limit=1.7);return psd(list(q.exterior.coords)[:-1],90)
# ---------- weather ----------
# The joints are straight, the land is old: water and frost have worn every edge into curves. WX, WY carry the straight shapes
# onto a wandering ground, worn() rounds their corners. NW is how much of that a place gets: all of it on holes 1 to 7, some
# round the 9th, none round the 8th, which Rhys wants as it is.
NW=1-(psd([(1392,372),(1470,340),(1760,340),(1760,1720),(1440,1720),(1430,1150),(1440,700),(1400,560)],200)<0)*1.;NW=ss(0,1,np.clip(gaussian_filter(NW.astype(np.float32),22)*2-1,0,1)).astype(np.float32);NW=np.maximum(NW,.42*ss(618,700,GY)).astype(np.float32)
RX,RY=GX,GY                                                          # the true ground
WX=(GX+NW*(40*N(150,201,2)+19*N(55,203,2)+5*N(20,205,2))).astype(np.float32);WY=(GY+NW*(40*N(150,202,2)+19*N(55,204,2)+5*N(20,206,2))).astype(np.float32)
def worn(f,sig=7.):                                                  # f() draws straight shapes; here on the wandering ground, corners worn round
    global GX,GY
    GX,GY=WX,WY
    try: d=f()
    finally: GX,GY=RX,RY
    d=np.asarray(d,np.float32);return d*(1-NW)+cv2.GaussianBlur(d,(0,0),sig)*NW
def soft(P,k=3):                                                     # a drawn outline with its corners cut into curves
    P=np.array([p[:2] for p in P],float)
    for _ in range(k): Q=np.roll(P,-1,0);P=np.stack([.78*P+.22*Q,.22*P+.78*Q],1).reshape(-1,2)
    return P
def mown(P,amp,wl,seed,m=60,far=80.):                                # golf shapes: curves, with an edge that wanders
    global GX,GY
    GX,GY=(RX+amp*N(wl,seed,2)).astype(np.float32),(RY+amp*N(wl,seed+1,2)).astype(np.float32)
    try: return psd(soft(P,2 if amp<4.5 else 3),m,far)
    finally: GX,GY=RX,RY
fa=lambda P:7. if max(np.ptp([p[0] for p in P]),np.ptp([p[1] for p in P]))<135 else 11.
STR=lambda h:h['n']==8                                               # the two that keep their straight edges
def green0(h,m=50,far=80.): return psd(h['green'],m,far,3) if STR(h) else mown(h['green'],4.,20,300+h['n']*2,m,far)
# each green and the sand beside it: greens.json, drawn by tools/greens/greens.py
sys.path.insert(0,'../greens');import greens as GRN
GD=GRN.load('greens.json');GR={};_GS={}
for h in H:
    A=None if GD[h['n']].get('g') else green0(h);q=GR[h['n']]=GRN.Green(GD[h['n']],own=A is not None and (lambda x,y,A=A:samp(A,x,y)),seed=h['n']);_GS[h['n']]=np.clip(q.sd(GX,GY),-80,80).astype(np.float32)
GRN.save('data/greens.json',GR)
def green_(h,m=50,far=80.): return _GS[h['n']]
# ---------- turf ----------
n19=N(19,3,2);n8=N(8,4,2);big=lambda v=80.:np.full((NY,NX),v,np.float32);dF,dG,dT,dB=big(),big(),big(),big()
for h in H:
    for i_,P in enumerate(h['fw']): dF=np.minimum(dF,psd(P,60,80,7)+.9*n19 if STR(h) else mown(P,fa(P),48,220+10*h['n']+2*i_)+1.2*n19)
    dG=np.minimum(dG,green_(h)+.25*n8);h['tz']=[]
    P2=h['line'][1]
    for t in h['tees']:
        a=np.arctan2(P2[1]-t[1],P2[0]-t[0]);c,q=np.cos(a),np.sin(a);u=(GX-t[0])*c+(GY-t[1])*q;v=-(GX-t[0])*q+(GY-t[1])*c;dT=np.minimum(dT,np.maximum(np.abs(u)-4.4,np.abs(v)-3.4).astype(np.float32));h['tz'].append((t[0],t[1],float(a),t[2]))
    for i_,b in enumerate(h['bk']): dB=np.minimum(dB,psd(b,24,80,1.5)+.5*n8 if STR(h) else mown(b,4.,15,260+10*h['n']+2*i_,24)+.4*n8)
    dB=np.minimum(dB,GR[h['n']].sdb(GX,GY).astype(np.float32))
turf=np.minimum(np.minimum(dF-5,dG-5),dT-2.5)
wide=ss(4,40,turf)
jag=5.*N(60,9,2)*wide                                                # edges keep their line and wander a little where nobody plays
# ---------- the gorge: where the falls stood, one straight reach at a time ----------
ZIG=[(1508,752),(1372,560),(1270,262),(1132,606),(930,292),(958,-60)]
REACH=psd([(1462,1240),(1452,980),(1468,770),(1466,690),(1492,560),(1662,545),(1700,1240)],90)
SLOTC=[(1505,436,16.5),(1534,566,17.5)]
gorge=worn(lambda:np.minimum(np.minimum(mitre(ZIG,23),REACH)+jag,seg(SLOTC,17,0)),9)+NW*5.*N(70,231,2)*ss(2,16,turf)
# a rim never comes closer than this to grass that is played on it, however it has worn
own_=lambda ks:np.minimum.reduce([mown(P,fa(P),48,220+10*h['n']+2*i_) for h in H if h['n'] in ks for i_,P in enumerate(h['fw'])]+[green_(h)-2. for h in H if h['n'] in ks]+[np.maximum(np.abs((RX-t[0])*np.cos(t[2])+(RY-t[1])*np.sin(t[2]))-4.4,np.abs(-(RX-t[0])*np.sin(t[2])+(RY-t[1])*np.cos(t[2]))-3.4).astype(np.float32) for h in H if h['n'] in ks for t in h['tz']])
# two blocks jammed in it, level with the valley floor: the dry way over the 7th's second and third carries
PLUGS=worn(lambda:np.minimum(psd([(1206,322),(1284,344),(1276,318),(1214,296)],60),psd([(1318,492),(1378,508),(1384,536),(1322,520)],60)),4)
gorge=np.maximum(gorge,-PLUGS)
# ---------- the tableland ----------
TABLE0=lambda:psd([(-40,1760),(-40,-40),(58,-40),(84,330),(62,420),(96,640),(70,765),(112,905),(150,1012),(300,1052),(398,1078),(402,1112),(560,1154),(562,1232),(626,1250),(690,1093),(774,902),(856,1366),(1008,1406),(1010,1282),(1124,1262),(1140,1236),(1300,1262),(1318,1204),(1462,1196),(1560,1236),(1662,1186),(1672,900),(1650,700),(1682,540),(1662,330),(1700,200),(1690,-40),(1800,-40),(1800,1760)],80)+jag
TABLE=worn(TABLE0,9)+NW*6*N(44,233,2)*ss(8,34,turf)
UP=psd([(1474,1190),(1560,1230),(1652,1180),(1628,1330),(1650,1480),(1580,1800),(1500,1800),(1520,1500),(1480,1340)],60)+6*n19
C0=(455,1304);X0_=lambda:np.minimum(np.minimum(seg([(C0[0],C0[1],15),(200,1236,4)],0),seg([(C0[0],C0[1],15),(632,1351,3)],0)),np.minimum(seg([(C0[0],C0[1],15),(455,1560,4)],0),seg([(C0[0],C0[1]+10,15),(455,1040,20)],0)))
X_=worn(X0_,6)+3.5*N(38,235,2)*ss(2,14,turf)
plug=psd([(438,1476),(474,1486),(474,1512),(438,1502)],60);X_=np.maximum(X_,-plug)                         # a block jammed in the north arm: the way across
FIS=worn(lambda:seg([(700,1012,5.5),(764,1000,4.)],5),2.5)                                                                      # the tip has begun to come away
table=np.maximum(TABLE,-np.minimum(X_,FIS)+0)
BLOCK=psd([(1416,458),(1438,542),(1500,560),(1700,556),(1700,428),(1560,420),(1482,430)],80);BLOCK=np.maximum(BLOCK,-seg([(1498,400,16.5),(1537,582,17.5)],17,20))
tp=lambda ts:np.minimum.reduce([np.hypot(RX-t[0],RY-t[1])-13 for t in ts]).astype(np.float32)+4*N(24,247,2);t6=H[5]['tees'];TEE6=np.minimum(worn(lambda:psd([(806,950),(860,965),(864,1011),(812,998)],60),5),tp([t6[0],t6[1],t6[4]]));TEE6B=worn(lambda:psd([(846,917),(880,926),(883,962),(849,953)],50),5);TEE6B=np.minimum(TEE6B,tp([t6[2],t6[3]]))
TR1=worn(lambda:psd([(742,748),(776,734),(822,746),(868,762),(888,790),(876,830),(882,864),(846,874),(800,854),(764,844),(750,806),(760,776)],70),5);TR2=worn(lambda:psd([(888,722),(924,708),(956,722),(986,748),(980,782),(988,814),(950,814),(910,802),(896,770),(906,744)],70),5);TR3=worn(lambda:psd([(846,606),(884,590),(924,604),(954,630),(946,664),(956,696),(916,700),(880,684),(852,678),(860,640)],70),5)
su=np.array([.281,.960]);sv=np.array([.960,-.281]);SU=(GX-240)*su[0]+(GY-655)*su[1];SV=(GX-240)*sv[0]+(GY-655)*sv[1];SUs=SU+9*N(58,237,2)+2.5*N(20,238,2)
fr=lambda s,v:tuple(np.array([240,655])+su*s+sv*v)
SLAB=worn(lambda:psd([fr(70,-56),fr(56,50),fr(150,56),fr(218,58),fr(224,50),fr(400,47),fr(420,-20),fr(405,-66),fr(214,-60)],80),7)
OUT=worn(lambda:psd([(560,640),(596,650),(604,716),(566,704)],60),7)
T45=own_((4,5));table=np.minimum(table,T45-8)
# tops
u3=N(75,11,2);u4=N(26,12,2);off=ss(0,22,turf);J=N(9,14,2)
LX,LY=GX+NW*(26*N(60,241,2)+9*N(22,243,2)),GY+NW*(26*N(60,242,2)+9*N(22,244,2))
lat=lambda s,k:cv2.GaussianBlur(((np.sin(np.floor((LX/np.cos(.262))/s)*12.9898+np.floor((LY-LX*.268)/s)*78.233+k)*43758.5453)%1).astype(np.float32),(0,0),s*.09)   # a value for each block between the joints
Tt=80+1.6*u3+.6*u4-.028*np.clip(GX-735,-90,90)*ss(1430,1330,GY)*ss(560,640,GX)-.012*(1440-np.clip(GY,900,1440))*ss(560,640,GX)*(GX<900)+off*(5.5*(lat(34,3)-.5)*ss(8,40,turf)+1.6*(lat(11,5)-.5)*ss(4,14,turf)+.6*J)
Tt+=2.6*np.sin((GY-1385)/42.)*ss(585,640,GX)*ss(880,840,GX)*ss(1405,1370,GY)*ss(985,1060,GY)*.55
quadNW=ss(5,-5,WX-C0[0])*ss(-5,5,WY-C0[1]+(C0[0]-WX)*.268);quadSE=ss(-5,5,WX-C0[0])*ss(5,-5,WY-C0[1]-(WX-C0[0])*.268)*(GX<680)
Tt=Tt+quadNW*(-8.5+.022*(GX-390));Tt=Tt+quadSE*ss(668,622,GX)*(6.5-.03*(GY-1270))
Tslab=np.interp(SUs,[40,75,150,192,202,212,290,349,420],[13.5,14.6,20.4,24.8,25.8,30.3,39.6,46.4,52])-.055*SV+.5*u4+.7*np.sin(SU/17.)*ss(140,160,SU)*ss(330,300,SU)+off*.7*J
T1=Tt;m1=table
Tt=np.where(UP<16,Tt*ss(-2,16,UP)+(79.4-1.5*ss(0,-8,UP))*(1-ss(-2,16,UP)),Tt)
def lay(d,T):
    global T1,m1
    T1=np.where(d<m1,T,T1);m1=np.minimum(m1,d)
lay(BLOCK,np.float32(66+5*(lat(22,7)-.5)+2*u4));lay(TEE6,np.float32(72.2+0*GX));lay(TEE6B,np.float32(58.4+0*GX))
T2=np.zeros((NY,NX),np.float32);m2=big(300)
def lay2(d,T):
    global T2,m2
    T2=np.where(d<m2,T,T2);m2=np.minimum(m2,d)
f6=lambda b:psd(b,40,80);g3=np.minimum.reduce([mown(P,fa(P),48,250+2*i_) for i_,P in enumerate(H[2]['fw'])]+[green_(H[2])-2]);w6=[mown(P,fa(P),48,280+2*i_) for i_,P in enumerate(H[5]['fw'])]
SLAB=np.minimum(SLAB,np.where(SU>66,g3-8,99));TR1=np.minimum(TR1,w6[0]-7);TR2=np.minimum(TR2,w6[1]-7);TR3=np.minimum(TR3,np.minimum(w6[2],green_(H[5]))-8)
lay2(SLAB+0*jag,Tslab.astype(np.float32));lay2(TR1,50.+.035*(GY-790)-.03*(GX-812)+.4*u4);lay2(TR2,36.+.05*(GX-935)+.4*u4);lay2(TR3,22.4+.3*u4);lay2(OUT,np.float32(30+0*GX))
# ---------- the valley floor ----------
Tf=6.2+1.5*u3+.9*u4*(.4+.6*off)+off*.5*J
Tf-=.028*np.clip(GY-215,-75,75)*ss(620,540,GX)*ss(240,300,GX)*ss(420,300,GY)                                       # the 1st leans to the south
Tf+=1.1*np.sin((GX*.8+GY*.6)/19.)*ss(6,-6,dF)*(m2>0)
Tf+=.036*(GX-1125)*ss(1210,1185,GX)*ss(1030,1050,GX)*ss(600,500,GY)*ss(200,300,GY)+.03*(GY-440)*ss(1205,1215,GX)*ss(1330,1310,GX)*ss(300,360,GY)*ss(640,540,GY)  # each tooth leans to its own reach of the gorge
kn=lambda x,y,r,h:h*np.exp(-(np.hypot(GX-x,GY-y)/r)**4)
Tf+=kn(632,186,40,4.)+kn(206,320,30,11)+kn(942,456,44,4)+kn(1500,392,36,6.4)+kn(690,140,44,3)
TARQ=[(196,410),(290,480),(296,470),(206,404)];ga=np.arctan2(39,51);gc=np.array([240.,464]);gu=np.array([np.cos(ga),np.sin(ga)]);gv=np.array([-gu[1],gu[0]])
q=lambda u,v:tuple(gc+gu*u+gv*v);TAR=np.minimum(psd(soft([q(-26,-12.5),q(0,-14.5),q(24,-12.5),q(50,-14),q(66,-20),q(52,-31),q(28,-25),q(6,-35),q(-20,-28)]),50),psd(soft([q(-56,17),q(-34,12.5),q(-8,14),q(20,13.5),q(36,21),q(16,32),q(-10,25),q(-30,37),q(-54,29)]),50))+1.6*n8;TAR=np.maximum(TAR,4.2-green_(H[1]))
LAKE=worn(lambda:psd([(1000,745),(1128,775),(1158,890),(1030,858)],60),12)+7*N(46,239,2)
Tf=np.where(TAR<8,np.minimum(Tf,6.7+ss(-.6,.8,TAR)*9),Tf);Tf=np.where(LAKE<14,Tf*ss(-1,14,LAKE)+(4.4-1.2*ss(0,-9,LAKE))*(1-ss(-1,14,LAKE)),Tf)
T7=own_((7,));gorge=np.maximum(gorge,7-T7)
floor=-gorge
# ---------- the gorge's bed and its river ----------
RIV=worn(lambda:np.minimum(mitre([(1642,1130),(1650,936),(1472,800),(1490,730)],10),mitre([(1490,745),(1372,560),(1270,262),(1132,606),(930,292),(958,-60)],13)),6)
POOL=psd([(1455,1068),(1512,1086),(1526,1050),(1560,1128),(1572,1134),(1602,1072),(1606,1046),(1655,1020),(1690,1250),(1440,1250)],60)
wat=np.minimum(RIV+3*n19*ss(0,20,turf),POOL+2*n19*ss(0,14,turf));wat=np.where(turf<2.5,np.maximum(wat,3-turf),wat)
Tb=-25.6+1.0*u3+.7*u4+off*.7*J+1.0*np.sin(GY/21.+GX/60.)*ss(6,-6,dF)-.02*(1610-GX)*(GX>1470)*ss(630,670,GY)*ss(930,890,GY)+.03*(GX-1545)*ss(890,930,GY)*(GX>1470)*ss(1060,1040,GY)
WL=-28.
Tb=np.where(wat<14,Tb*ss(1,14,wat)+(WL+.35-2.6*ss(2,-7,wat))*(1-ss(1,14,wat)),Tb)
sq=np.clip((GY-428)/(566-428),0,1);inslot=(seg([(1490,365,20),(1540,592,20)],20)<0)&(GY<572)&(GY>395);Tb=np.where(inslot,np.interp(GY,[400,430,452,480,512,545,572],[8,5.8,1.6,-5.4,-13.6,-21,-24.5])+.5*u4,Tb)
# ---------- talus at the foot of every wall ----------
hi=np.minimum(m1,m2)
tal=lambda d,h,w:h*np.exp(-np.clip(d,0,200)/w)*(.55+.45*(lat(13,2)))
Tf+=ss(6,26,turf)*tal(m1,12,13)+ss(5,18,turf)*tal(np.where(m2<m1,m2,99),5,7)*(SLAB>0)
Tb+=ss(6,22,turf)*tal(gorge*-1+0,7,7)*(~inslot)*(wat>0)
low=np.where(gorge<0,Tb,Tf).astype(np.float32)
lev=np.zeros((NY,NX),np.uint8);lev[gorge>=0]=1;G=low.copy()
k=(m1<0);G[k]=T1[k];lev[k]=2;k=(m2<0);G[k]=T2[k];lev[k]=3
def fine(h):
    for q in H:
        R_=GR[q['n']];r=green_(q);k=np.maximum(1-ss(1,13,r),(1-ss(1,6,R_.sdb(GX,GY)))*(r<14));z=q['gz']+R_.z(GX,GY);k=k*(np.abs(h-z)<9);h=h*(1-k)+z*k
        for x,y,a,z in q['tz']:
            c,p=np.cos(a),np.sin(a);dd=np.maximum(np.abs((GX-x)*c+(GY-y)*p)-4.4,np.abs(-(GX-x)*p+(GY-y)*c)-3.4);k=ss(max(8.,3.4*abs(z-float(samp(h,x,y)))),.3,dd)*(np.abs(h-z)<19);h=h*(1-k)+z*k   # the land comes up to a tee, not a mound under it
    return h-1.25*ss(.15,-2.4,dB)*(.75+.25*ss(0,-3,dB))+.32*np.exp(-((dB-1.1)/1.)**2)*(dB<4)
G0=G;G=fine(G.astype(np.float32)).astype(np.float32)
D_=G-G0
L0=np.where(lev==0,G,np.where(gorge<4,Tb,low)).astype(np.float32);LF=np.where(lev==1,G,Tf).astype(np.float32);LT=np.where(lev==2,G,T1).astype(np.float32);LS=np.where(lev==3,G,T2).astype(np.float32)
Z=lambda x,y:samp(G,x,y)
if __name__=='__main__':
    rim=lambda d:(.2+.9*np.clip(N(5,61,2),0,1))*ss(-6,-1,d)*ss(3,9,turf)
    for n,A in dict(mf=floor,Tf=LF-.45+rim(floor),m1=m1,T1=LT-.45+rim(m1),m2=m2,T2=LS-.45+rim(m2),G=G,turf=turf,low=np.where(gorge<0,L0,LF),bed=L0,lev=lev,nw=NW).items(): A.astype(np.float32).tofile(f'data/{n}.f32')
    open('data/shard.txt','w').write(str(len(SHARD))+' '+' '.join(str(v) for s in SHARD for v in s))
    json.dump(dict(x0=X0,y0=Y0,nx=NX,ny=NY),open('data/grid.json','w'))
    h=G.copy();gy_,gx_=np.gradient(gaussian_filter(h,.8));n=np.dstack([-gx_,-gy_,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True);l=np.array([-.55,-.62,.7]);sh=np.clip(n@(l/np.linalg.norm(l)),0,1)*.8+.3
    c=np.dstack([np.interp(G,[-30,-20,0,10,50,80,90],v) for v in([90,100,80,90,120,150,175],[80,95,110,130,140,155,180],[70,85,95,115,150,175,200])])
    c[(wat<0)&(lev==0)]=[120,80,40];c[(TAR<0)&(lev==1)]=[20,20,20];c[(LAKE<0)&(lev==1)]=[120,80,40]
    for m,v in((turf<0,[45,105,60]),(dF<0,[60,165,95]),(dG<0,[110,220,150]),(dT<0,[110,220,150]),(dB<0,[190,240,250])): c[m]=v
    im=np.uint8(np.clip(c*sh[...,None],0,255))[::-1].copy()
    for s in SHARD: a=np.radians(s[2]);d=np.array([np.cos(a),np.sin(a)])*s[3];cv2.line(im,(int(s[0]-d[0]),int(Y1-s[1]+d[1])),(int(s[0]+d[0]),int(Y1-s[1]-d[1])),(60,60,200),max(3,int(2*s[4])),16)
    for h_ in H:
        for k,col in(('line',(255,255,255)),('bold',(40,200,255))):
            if h_.get(k): cv2.polylines(im,[np.int32([(x-X0,Y1-y) for x,y in h_[k]])],False,col,2,16)
        x,y=h_['tees'][0][:2];cv2.putText(im,str(h_['n']),(int(x-X0)-8,int(Y1-y)+8),0,.9,(0,0,255),2,16)
    cv2.imwrite('out/map0.jpg',im)
    for h_ in H: print(h_['n'],h_['yd'],h_.get('byd'),h_['ty'],'tees',[round(float(Z(t[0],t[1])),1) for t in h_['tees']],'lev',[int(samp(lev.astype(float),t[0],t[1])) for t in h_['tees']],'green',round(float(Z(*h_['pin'])),1),'line z',[round(float(Z(*p)),1) for p in h_['line']],[round(float(Z(*p)),1) for p in h_.get('bold') or []])
    ed=np.minimum.reduce([np.abs(floor)+99*((m1<0)|(m2<0)),np.abs(m1),np.abs(m2)]);
    for h_ in H:
        r=green_(h_)<0;f=np.zeros_like(r)
        f=(dF<0)&(np.hypot(GX-h_['line'][0][0],GY-h_['line'][0][1])<h_['len'])
        print(h_['n'],'green m2',int(r.sum()),'edge gap green',round(float(ed[r].min()),1),'fairway',round(float(ed[f].min()),1) if f.any() else '','tees',[round(samp(ed,t[0],t[1]),1) for t in h_['tees']])
