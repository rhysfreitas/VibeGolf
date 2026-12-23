# Bakes the Rimrock look test: geometry + masks. x right, f forward (world z = -f), metres.
import numpy as np, json, cv2, sys
from scipy.ndimage import distance_transform_edt as edt, map_coordinates, gaussian_filter1d, gaussian_filter
from skimage.measure import find_contours
rs=np.random.RandomState(7)
# ---------- noise ----------
_N=rs.rand(512,512).astype(np.float32)
def vn(x,y):
    x=np.asarray(x,np.float32);y=np.asarray(y,np.float32);xi=np.floor(x).astype(int);yi=np.floor(y).astype(int);fx=x-xi;fy=y-yi
    fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);a=_N[yi&511,xi&511];b=_N[yi&511,(xi+1)&511];c=_N[(yi+1)&511,xi&511];d=_N[(yi+1)&511,(xi+1)&511]
    return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy
def fbm(x,y,o=4):
    s=0;a=.5;t=0
    for i in range(o): s=s+a*vn(np.asarray(x)*2**i+i*17.3,np.asarray(y)*2**i+i*9.1);t+=a;a*=.5
    return s/t
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def spline(P,n=12,closed=True):   # Catmull-Rom
    P=np.array(P,float);N=len(P);out=[]
    for i in range(N if closed else N-1):
        p=[P[(i+j)%N] if closed else P[min(max(i+j,0),N-1)] for j in(-1,0,1,2)]
        for t in np.linspace(0,1,n,endpoint=False):
            out.append(.5*((2*p[1])+(-p[0]+p[2])*t+(2*p[0]-5*p[1]+4*p[2]-p[3])*t*t+(-p[0]+3*p[1]-3*p[2]+p[3])*t**3))
    return np.array(out)
X0,X1,Y0,Y1=-150,2450,-420,1950;R=1.0
gx=np.arange(X0,X1,R,np.float32);gy=np.arange(Y0,Y1,R,np.float32);GX,GY=np.meshgrid(gx,gy)
def samp(A,x,y,o=1):
    if np.ndim(x)==0: return float(map_coordinates(A,[[(y-Y0)/R],[(x-X0)/R]],order=o,mode='nearest')[0])
    return map_coordinates(A,[(np.asarray(y)-Y0)/R,(np.asarray(x)-X0)/R],order=o,mode='nearest')
def px(p): return np.round(((np.asarray(p)-[X0,Y0])/R)*16).astype(np.int32)
def poly(P,sm=True):
    m=np.zeros(GX.shape,np.uint8);cv2.fillPoly(m,[px(spline(P) if sm else P)],1,shift=4);return m.astype(bool)
def sdf(m): return ((edt(~m)-edt(m))*R).astype(np.float32)
def circ(x,y,cx,cy,r,s=1.): return np.hypot((x-cx),(y-cy)*s)-r
# ---------- holes ----------
import sys;sys.path.insert(0,'../../greens');import greens as GRN;GD=GRN.load('greens.json');GQ={}      # greens.json: each green, its surface and the sand beside it
H=json.load(open('holes.json'));SMALL=len(sys.argv)>9
from scipy.interpolate import PchipInterpolator as PI
def band(x,y,P):
    best=np.full(np.shape(x),1e9,np.float32);F=[np.array(c,float) for c in zip(*P)];n=len(P);t=np.linspace(0,n-1,n*8-7);q=[PI(np.arange(n),c)(t) for c in F]
    for i in range(len(t)-1):
        ax,ay,l0,r0=[c[i] for c in q];bx,by,l1,r1=[c[i+1] for c in q];dx=bx-ax;dy=by-ay;L2=dx*dx+dy*dy
        s=np.clip(((x-ax)*dx+(y-ay)*dy)/L2,0,1);side=(x-ax)*dy-(y-ay)*dx;w=np.where(side>0,r0+(r1-r0)*s,l0+(l1-l0)*s)
        best=np.minimum(best,np.hypot(x-ax-dx*s,y-ay-dy*s)-w)
    return best
def ell(x,y,cx,cy,rx,ry,rot=0):
    c,s=np.cos(rot),np.sin(rot);u=((x-cx)*c+(y-cy)*s)/rx;v=(-(x-cx)*s+(y-cy)*c)/ry;return (np.hypot(u,v)-1)*min(rx,ry)
def local(P,m=40):
    P=np.array([p[:2] for p in P]);a=P.min(0)-m;b=P.max(0)+m;return slice(max(0,int(a[1]-Y0)),int(b[1]-Y0)),slice(max(0,int(a[0]-X0)),int(b[0]-X0))
big=lambda:np.full(GX.shape,60.,np.float32)
dF,dG,dT,dB,dW=big(),big(),big(),big(),big();BD=np.zeros(GX.shape,np.float32)
def put(A,s,v): A[s]=np.minimum(A[s],v)
for h in H:
    for P in h['fw']: s=local(P,60);put(dF,s,band(GX[s],GY[s],P)+2.0*(fbm(GX[s]/19+3,GY[s]/19,2)-.5))
    s=local([(g[0],g[1]) for g in h['green']],50);d=None
    for g in h['green']: e=ell(GX[s],GY[s],*g);d=e if d is None else smin(d,e,5)
    put(dG,s,d+.8*(fbm(GX[s]/8,GY[s]/8,2)-.5))
    if h['n'] in GD:
        own=lambda x,y,A=dG,s=s:map_coordinates(A[s],[np.asarray(y,float)-GY[s][0,0],np.asarray(x,float)-GX[s][0,0]],order=1,mode='nearest')
        q=GQ[h['n']]=GRN.Green(GD[h['n']],own=own,seed=h['n']);h['gsand']=GRN.polys(q)
        if not q.q.get('keep'): h['bk']=[b for b in h['bk'] if min(max(float(own([l[0]],[l[1]])[0]),float(np.hypot(l[0]-h['green'][0][0],l[1]-h['green'][0][1]))-20)-max(l[2],l[3]) for l in b)>14]
        dG[s]=np.where(own(GX[s],GY[s])<12,np.maximum(dG[s],0)*0+q.sd(GX[s],GY[s]),dG[s]).astype(np.float32);dB[s]=np.minimum(dB[s],q.sdb(GX[s],GY[s])).astype(np.float32)
    for t in h['tees']: s=local([t],24);c,q=np.cos(t[2]),np.sin(t[2]);u=(GX[s]-t[0])*c+(GY[s]-t[1])*q;v=-(GX[s]-t[0])*q+(GY[s]-t[1])*c;put(dT,s,np.maximum(np.abs(u+2.4)-5.8,np.abs(v)-5)-.3)
    for P in h.get('ws',[]): s=local(P,40);put(dW,s,band(GX[s],GY[s],[(p[0],p[1],p[2],p[2]) for p in P])+3.4*(fbm(GX[s]/9+5,GY[s]/9,3)-.5))
    for b in h['bk']:
        s=local(b,24);d=None
        for l in b: e=ell(GX[s],GY[s],*l);d=e if d is None else smin(d,e,2.2)
        put(dB,s,d+1.3*(fbm(GX[s]/3.4,GY[s]/3.4,2)-.5))
dW=np.maximum(dW,1.2-dF);dW=np.maximum(dW,3-np.minimum(dG,dT))   # the fairway bites into the waste, not the other way
turf=np.minimum(np.minimum(dF-6,dG-7),dT-3)
rF,rG=big(),big()      # the turf that holds the rim back: every hole but the two on the canyon floor
for h in H:
    if h['n'] in (5,7): continue
    for P in h['fw']: s_=local(P,90);put(rF,s_,band(GX[s_],GY[s_],P)+2.0*(fbm(GX[s_]/19+3,GY[s_]/19,2)-.5))
    s_=local([(g[0],g[1]) for g in h['green']],90)
    for g in h['green']: put(rG,s_,ell(GX[s_],GY[s_],*g))
    for b in h['bk']:
        s_=local(b,80)
        for l in b: put(rG,s_,ell(GX[s_],GY[s_],*l)+4.5)
    if h['n'] in GQ: s_=local([(g[0],g[1]) for g in h['green']],60);put(rG,s_,np.minimum(GQ[h['n']].sd(GX[s_],GY[s_]),GQ[h['n']].sdb(GX[s_],GY[s_])+4.5).astype(np.float32))
# tees that stand on a rim hold it back too; the ones down on the canyon floor don't
rT=big();FLOORT={5:('mesa','sage','lizard'),7:('mesa','sage','lizard')}
for h in H:
    for t in h['tees']:
        if t[4] in FLOORT.get(h['n'],()): continue
        s=local([t],80);put(rT,s,np.hypot(GX[s]-t[0],GY[s]-t[1])-9.5+1.6*(fbm(GX[s]/9,GY[s]/9,2)-.5))
turfR=np.minimum(np.minimum(rF-6,rG-7),rT-3)
# ---------- 1. the river ----------
RIV=spline([(360,2200),(330,1750),(300,1400),(395,1120),(425,800),(400,510),(480,285),(680,190),(850,184),(955,258),(1002,385),(990,490),(948,572),(935,665),(985,800),(1110,945),(1290,1040),(1530,1050),(1745,965),(1835,765),(1735,575),(1530,480),(1420,310),(1500,130),(1800,60),(2150,150),(2700,60)],n=24,closed=False)
W=np.interp(np.arange(len(RIV))/24,[0,3,5,6,7,8,9,10,11,12,13,14,15,16,18,19,20,22,24,27],[95,90,78,58,42,48,94,112,122,122,130,122,86,80,92,104,96,80,90,90])
rm=np.ones(GX.shape,np.uint8);cv2.polylines(rm,[px(RIV)],False,0,1,shift=4);dR,ix=edt(rm,return_indices=True);dR=dR.astype(np.float32)
own=np.zeros(GX.shape,np.float32)
for i in range(len(RIV)-1): cv2.line(own,tuple(int(v) for v in np.round(RIV[i]-[X0,Y0])),tuple(int(v) for v in np.round(RIV[i+1]-[X0,Y0])),float(W[i]),1)
ww=own[ix[0],ix[1]];ww=np.where(ww<1,80,ww);ww=gaussian_filter(ww,18)
g0=dR-ww                                                            # negative inside the gorge
# the notch by the 1st: the same canyon bite as the look test
N1=poly([(p[0]+775,p[1]+415) for p in [(60,-40),(14,-22),(11,6),(6,24),(1,46),(2,72),(9,100),(20,128),(28,165),(33,205),(35,240),(36,268),(33,290),(37,309),(52,322),(74,333),(82,352),(120,352),(150,250),(150,100),(120,0)]])
g0=sdf((g0<0)|N1)
SL=spline([(806,104),(792,121),(775,141),(757,165),(746,190),(745,214),(748,240),(752,266),(756,288)],n=10,closed=False)
_sd=np.r_[0,np.cumsum(np.hypot(*np.diff(SL,axis=0).T))];SLL=_sd[-1]
def slide(x,y):   # height of its back at (x, y), how far off its middle, how far along
    x=np.asarray(x,np.float32);y=np.asarray(y,np.float32);best=np.full(x.shape,1e9,np.float32);at=np.zeros(x.shape,np.float32)
    for i in range(len(SL)-1):
        a=SL[i];v=SL[i+1]-a;L2=(v**2).sum();q=np.clip(((x-a[0])*v[0]+(y-a[1])*v[1])/L2,0,1);d=np.hypot(x-a[0]-v[0]*q,y-a[1]-v[1]*q);m=d<best;best=np.where(m,d,best);at=np.where(m,_sd[i]+q*np.sqrt(L2),at)
    t=at/SLL;z=np.interp(t,[0,.08,.42,.60,.92,1],[74.6,73.2,56.2,55.6,70.4,71.3]);w=np.interp(t,[0,.15,.4,.6,.85,1],[17,20,27,27,21,18]);return z,best-w,t
def rough(d,sd,b,m,s=1.4): n=b*2*(fbm(GX/46+sd,GY/46,2)-.5);r=1-2*np.abs(fbm(GX/21+sd*3,GY/21,2)-.5)*2;return d+n+m*(r-.55)+s*2*(fbm(GX/6+sd,GY/6,2)-.5)
dC=np.minimum(-rough(g0,1.3,7,4),turfR-3.2)                          # positive inside the gorge
TER=sdf(poly([(840,765),(888,742),(911,700),(916,650),(913,600),(904,550),(888,500),(835,470)]))   # an old river terrace, 13 m up, west bank
# ---------- 2. the slip-off spur inside the second loop: no wall, one long ridge down to the river ----------
A=np.array([1330.,800.]);B=np.array([1790.,768.]);ab=(B-A)/np.hypot(*(B-A));LAB=np.hypot(*(B-A))
SU=(GX-A[0])*ab[0]+(GY-A[1])*ab[1];SV=-(GX-A[0])*ab[1]+(GY-A[1])*ab[0]
SPm=poly([(1318,968),(1420,985),(1560,965),(1690,905),(1776,840),(1788,745),(1716,652),(1590,592),(1440,560),(1335,590)])
spurmask=gaussian_filter(cv2.dilate(SPm.astype(np.uint8),np.ones((61,61),np.uint8)).astype(np.float32),4)
def spur(x,y):   # needs turf: the golf is never stepped
    u=(x-A[0])*ab[0]+(y-A[1])*ab[1];v=-(x-A[0])*ab[1]+(y-A[1])*ab[0];v=v+14*np.sin(u/95.)
    t=np.clip(u/LAB,0,1);z=8+56*(1-t)**1.25+2.6*np.sin(u/33.+.6)*ss(0,.15,t)*ss(1,.75,t);base=3.4+2.2*(fbm(x/26,y/26,3)-.5)*2
    W2=np.interp(u,[0,120,300,420,460],[185,168,120,95,95]);q=np.clip((np.abs(v)-13)/W2,0,1);rib=1+.42*(fbm(u/24.+3,v/90.,3)-.5)*2*ss(.16,.5,q)
    k=1-ss(0,1,np.clip(q*rib,0,1)**.86)
    f=base+(z-base)*k;w=ss(.17,.34,q)*ss(1.,.82,q)*ss(4,14,samp(turf,x,y));b=5.2;g=(f+1.6*(fbm(x/33,y/33,2)-.5))/b;st=(np.floor(g)+ss(.50,.98,g-np.floor(g)))*b;f=f*(1-w*.8)+st*w*.8;return f-.9*(np.minimum(np.abs(v),16)/16)**2*(1-ss(.8,1,t))
dC=np.where(SPm&(SU>70),np.minimum(dC,-1.5-0*dC),dC)
# ---------- 3. the bench: an old, higher river bed north of the gorge, with a dead loop round a butte ----------
BE=poly([(985,1040),(1006,1120),(990,1205),(985,1275),(1050,1400),(1180,1462),(1320,1500),(1500,1495),(1660,1425),(1770,1330),(1850,1190),(1925,1060),(2010,940),(1960,820),(1800,1000),(1500,1100),(1250,1080),(1100,1000)])
dBE=np.minimum(-rough(sdf(BE),4.1,9,5),turf*0+999)
dBE=np.where(turf<14,np.maximum(dBE,np.where(poly([(1040,1215),(1040,1420),(1500,1480),(1800,1300),(1860,1000),(1500,1050),(1100,1050)]),3.2-np.minimum(turf,3)+0,-1e9)),dBE)
dBE=np.where((turf<9)&(GX<985),np.minimum(dBE,turf-3.2),dBE)              # the second's landing area keeps its lip
KC=(1375,1315)
knA=lambda x,y:circ(x,y,1348,1370,33)+5*(fbm(x/14,y/14,2)-.5)*2
knB=lambda x,y:circ(x,y,1400,1260,33)+5*(fbm(x/14+5,y/14,2)-.5)*2
SPIRES=[(905,1214,9,101),(921,1234,6.5,93),(957,1246,8,97),(893,1196,5,87),(1118,1392,8,74),(1132,1404,5.5,66)]
spd=lambda x,y:np.min([circ(x,y,a,b,r) for a,b,r,_ in SPIRES],0)+2.2*(fbm(x/6,y/6,2)-.5)*2
sad=lambda x,y:circ(x,y,1374,1315,46)+3*(fbm(x/14+9,y/14,2)-.5)*2
def bench(x,y):
    h=34+2.4*(fbm(x/58+2,y/58,2)-.5)*2+1.0*(fbm(x/25+7,y/25,2)-.5)*2;t=samp(turf,x,y);o=ss(0,26,t)
    h+=o*(2.6*(fbm(x/38+4,y/38,3)-.42)+.7*(fbm(x/9,y/9,2)-.5));d=-samp(dC,x,y)
    h-=.034*np.clip(150-d,0,150)*ss(0,30,d)                              # it drains to the river
    r=np.hypot(x-KC[0],y-KC[1]);a=np.arctan2(y-KC[1],x-KC[0])
    h-=(6.6+1.6*np.cos(a-2.6))*np.exp(-np.abs((r-117)/47.)**4.);h+=.032*np.clip(r-118,-30,45)*np.exp(-((r-116)/50.)**4)  # the dead loop, banked to the outside
    h+=15*ss(62,30,circ(x,y,1374,1315,0))*(1)                             # the saddle's skirt
    return h
# ---------- 4. the plateau, leaning to whichever gorge is nearer ----------
def plateau(x,y):
    h=72+3.6*(fbm(x/75+2,y/75,2)-.5)*2+1.1*(fbm(x/25+7,y/25,2)-.5)*2;t=samp(turf,x,y);o=ss(0,26,t)
    h+=o*(3.2*(fbm(x/38+4,y/38,3)-.42)+.8*(fbm(x/9,y/9,2)-.5));d=-samp(dC,x,y);h-=.038*np.clip(120-d,0,120)*ss(0,20,d);h-=3.4*ss(20,1,np.minimum(d,np.where(samp(dBE,x,y)>-60,-samp(dBE,x,y),99)))
    # the 1st: tee on a shoulder of rock, the landing area up, the green on its point (as the look test)
    h+=5.5*ss(42,10,np.hypot(x-890,y-936));lx,lf=x-775,y-415;h+=6.5*ss(34,9,np.hypot((lx+4)/1.15,lf+4))+5.0*np.exp(-((lf-206)/62)**2)*ss(-70,-20,lx)*ss(60,30,lx)
    # the 9th: a saddle where the drive lands, so the crossing is seen from above
    h+=4.6*np.exp(-(((x-842)/80)**2+((y-84)/52)**2));h+=.03*np.clip(150-y,0,75)*np.exp(-((x-850)/90)**2)*ss(170,140,y)
    # the spur starts here
    near=(np.abs(x-775)<95)&(np.abs(y-196)<130)
    if np.any(near):                                                       # the scar the slide left: its floor is the way down
        z,d,t=slide(x,y);cut=z+.42*np.clip(d,0,60)+.9*(fbm(x/9,y/9,2)-.5)*ss(0,8,d);h=np.where(near&(t<.999)&(t>.001),smin(h,cut,3.),h)
    k=samp(spurmask,x,y)*ss(0,150,(x-A[0])*ab[0]+(y-A[1])*ab[1]);h=h*(1-k)+spur(x,y)*k
    return h
# the pothole: a water-worn bowl in bare sandstone, open toward its tee
PH=(1085,138)
dP=-np.minimum(circ(GX,GY,*PH,43)+3*(fbm(GX/16,GY/16,2)-.5)*2,sdf(poly([(1080,170),(1118,205),(1160,232),(1180,214),(1145,170),(1105,120)])))
def pothole(x,y): r=np.hypot(x-PH[0],y-PH[1]);u=((x-PH[0])*.707+(y-PH[1])*.707);return 55.5+.0052*np.clip(r-13,0,27)**2+13.5*ss(45,135,u)+1.2*(fbm(x/17,y/17,2)-.5)*ss(14,30,r)
MES=[(poly([(585,560),(640,540),(676,600),(684,700),(660,800),(600,830),(560,760),(556,640)]),128),(poly([(-300,1500),(200,1560),(700,1640),(1200,1660),(1800,1600),(2300,1700),(2700,1650),(2700,2300),(-300,2300)]),134),(poly([(2120,300),(2260,240),(2700,300),(2700,1500),(2300,1420),(2160,1100),(2180,700)]),126),
 (poly([(-400,-100),(80,60),(170,420),(120,800),(150,1150),(20,1420),(-400,1500)]),122),(poly([(100,-900),(300,-230),(760,-170),(1250,-215),(1650,-160),(2100,-230),(2500,-900)]),118),(poly([(1650,310),(1720,240),(1840,250),(1900,330),(1850,410),(1730,400)]),112)]
mz=np.zeros(GX.shape,np.float32);mm=np.zeros(GX.shape,bool)
for m,z in MES: mz[m]=z;mm|=m
dM=np.minimum(-rough(sdf(mm),9.7,13,9),np.minimum(turf-16,-dC-12));ii=edt(~mm,return_distances=False,return_indices=True);mz=gaussian_filter(mz[ii[0],ii[1]],4)
def mesa(x,y): return samp(mz,x,y)+7*(fbm(x/90+1,y/90,3)-.5)*2+1.4*(fbm(x/17,y/17,2)-.5)
# fins: walls of harder rock, each with a doorway worn through
FIN=json.load(open('fins.json'))
def finsd(x,y):
    d=1e9
    for f in FIN:
        for a,b,w in f['walls']: 
            a=np.array(a,float);b=np.array(b,float);v=b-a;L2=(v**2).sum();s=np.clip(((x-a[0])*v[0]+(y-a[1])*v[1])/L2,0,1);d=np.minimum(d,np.hypot(x-a[0]-v[0]*s,y-a[1]-v[1]*s)-w)
    return d
dFin=-(finsd(GX,GY)+4*(fbm(GX/15+3,GY/15,2)-.5)*2)
def fintop(x,y):
    z=0.;ws=1e-6
    for f in FIN:
        for a,b,w in f['walls']:
            c=np.hypot(x-(a[0]+b[0])/2,y-(a[1]+b[1])/2);k=np.exp(-(c/45)**2)+1e-9;z=z+k*f['top'];ws=ws+k
    return z/ws+5*(fbm(x/22,y/22,2)-.5)*2
FL=-3.2
def floor(x,y):
    d=samp(dC,x,y);r=samp(dR,x,y);t=samp(turf,x,y);r=r+3*(fbm(x/18,y/18,2)-.5)*2*ss(2,14,t)
    h=FL+3.2+2.6*(fbm(x/24,y/24,3)-.5)*2*ss(-6,16,t)+ss(12,17,r)*1.2+.052*np.clip(r-14,0,75)+(.9*(fbm(x/31+5,y/31,2)-.5)*2+.4*(fbm(x/15,y/15,2)-.5)*2)*ss(8,-8,t)-4.8*ss(14.5,9.5,r)+1.8*ss(6,-6,t)+12*ss(5.5,-5.5,samp(TER,x,y)+2.5*(fbm(x/13,y/13,2)-.5)*2)
    h=np.where(r>15.5,np.maximum(h,.12+.10*np.minimum(r-15.5,4)+.12*(fbm(x/6,y/6,2)-.5)),h)      # no puddles away from the river
    near=(np.abs(x-775)<190)&(np.abs(y-190)<190)
    if np.any(near):
        z,d_,t_=slide(x,y);q=z-.80*np.clip(d_,0,99)-1.2*ss(-2,3,d_)+(2.6*(fbm(x/7,y/7,3)-.5)*2+1.6*(fbm(x/19,y/19,2)-.5)*2)*ss(1,7,d_);h=np.where(near,-smin(-h,-q,4.),h)
    top=np.where(samp(dBE,x,y)>0,34,70)*.36;tal=np.clip(top-d*(.78+.5*(fbm(x/14+3,y/14,2)-.5)),0,40)*ss(1,17,t)*(1-ss(62,34,samp(dSP,x,y))*onsp(x,y))
    return h+tal*.66*(.8+.4*fbm(x/5,y/5,3))
KNOLL=[]
BKd=1.35
def contour(q,u,v,r):
    h=0
    for c in q.get('ct',[]):
        k,a,am,w=c
        h=h+(am*ss(-w/2,w/2,u-a) if k=='tier' else -am*np.exp(-((u-a)/w)**2) if k=='swale' else am*np.exp(-((v-a)/w)**2) if k=='spine' else -am*np.exp(-((u-a)**2+v*v)/w**2)*1.)
    return h
def fine(x,y,h):   # what the greenkeeper did: tees level, greens with their contour, bunkers cut in
    dg=samp(dG,x,y)
    for i,q in enumerate(H):
        g=np.mean([l[:2] for l in q['green']],0);r=np.hypot(x-g[0],y-g[1]);k=(1-ss(1.5,15,dg))*(r<60)
        if np.any(k>0): u=(x-g[0])*q['gd'][0]+(y-g[1])*q['gd'][1];w=-(x-g[0])*q['gd'][1]+(y-g[1])*q['gd'][0];h=h*(1-k)+(q['gz']+q['gt']*u-q['gs']*w+contour(q,u,w,r)*(1-ss(-1,6,dg)))*k
        if q['n'] in GQ:
            _q=GQ[q['n']];_d=_q.sd(x,y)
            if not _q.plain: k=np.maximum(1-ss(3,18,_d),(1-ss(2,14,_q.sdb(x,y)))*(_d<22));h=h*(1-k)+(q['gz']+_q.z(x,y))*k
    dp=np.full(np.shape(x),BKd)
    for q in H:
        if 'deep' in q: g=q['green'][0];dp=np.where(np.hypot(x-g[0],y-g[1])<60,q['deep'],dp)
    d=samp(dB,x,y);h=h-dp*ss(.15,-2.4,d)*(.75+.25*ss(0,-3,d))+.34*np.exp(-((d-1.1)/1.)**2)*(dg>1.5)
    w=samp(dW,x,y);h=h-.55*ss(.4,-2.5,w)+.28*(fbm(x/4.5,y/4.5,2)-.5)*ss(0,-3,w)
    for q in H:
        for t in q['tees']:
            m=np.hypot(x-t[0],y-t[1])<24
            if not np.any(m): continue
            c,s_=np.cos(t[2]),np.sin(t[2]);a=np.abs((x-t[0])*c+(y-t[1])*s_+2.2)-6.8;b=np.abs(-(x-t[0])*s_+(y-t[1])*c)-6;k=ss(8,.3,np.hypot(np.maximum(a,0),np.maximum(b,0)))*m;h=h*(1-k)+t[3]*k
    return h
dSP=sdf(SPm)
def onsp(x,y): return ss(90,130,(x-A[0])*ab[0]+(y-A[1])*ab[1])
_fl=floor
def floor(x,y):   # the ridge's foot runs out into the canyon floor with no step
    w=ss(17,1,samp(dSP,x,y))*onsp(x,y);h=_fl(x,y);return h*(1-w)+plateau(x,y)*w if np.any(w>0) else h
def low(x,y,det=True):   # the ground outside the gorge, whichever level it is on
    b=bench(x,y);p=plateau(x,y);k=samp(dBE,x,y)>0;h=np.where(k,b,p)
    q=samp(dP,x,y)>0;h=np.where(q,pothole(x,y),h)
    if KNOLL:                                                            # a back tee that wants height stands on a rise of the land, not on a mound of grass
        b=np.zeros(np.shape(x))
        for kx,ky,ka in KNOLL: b=np.maximum(b,ka*ss(34,9,np.hypot((x-kx),(y-ky))+5*(fbm(x/13,y/13,2)-.5)))
        h=h+b
    if det: h=fine(x,y,h)
    dm=-samp(dM,x,y);h=h+np.clip(20-dm*(.7+.5*(fbm(x/15+3,y/15,2)-.5)),0,20)*.6*(.75+.5*fbm(x/6,y/6,3))*(dm>0)*ss(2,18,samp(turf,x,y))
    de=-samp(dBE,x,y);db=np.where(k,-de,99);h=h+np.clip(14-db*.75,0,14)*.6*(.7+.6*fbm(x/6,y/6,3))*ss(2,18,samp(turf,x,y))*(samp(dC,x,y)<-3)
    df=-samp(dFin,x,y);return h+np.clip(9-df*.8,0,9)*.55*(.7+.6*fbm(x/5,y/5,3))*(df>0)*ss(2,12,samp(turf,x,y))
def land(x,y):
    f=samp(dC,x,y)>0;h=np.where(f,floor(x,y),low(x,y,False));h=np.where(samp(dM,x,y)>0,mesa(x,y),h);h=np.where(samp(dFin,x,y)>0,fintop(x,y),h)
    for fn,z in((knA,86),(knB,80)): h=np.where(fn(x,y)<0,z,h)
    for a,b,r,z in SPIRES: h=np.where(circ(x,y,a,b,r)<0,z,h)
    return h
def fland(x,y):  # finished ground at a point (floor or upper), for poses and profiles
    x=np.atleast_1d(np.asarray(x,float));y=np.atleast_1d(np.asarray(y,float));f=samp(dC,x,y)>0;return np.where(f,fine(x,y,floor(x,y)),low(x,y))

# tee heights: null = as the ground lies; a number = on a rise that high
def _nat(t):
    gx_,gy_=np.meshgrid(np.linspace(-4,4,5),np.linspace(-4,4,5));xs=(t[0]+gx_).ravel();ys=(t[1]+gy_).ravel();f=samp(dC,xs,ys)>0;return float(np.percentile(np.where(f,floor(xs,ys),low(xs,ys,False)),75))
_k=[(t[0],t[1],t[3]-_nat(t)-.3) for h in H for t in h['tees'] if t[3] is not None];KNOLL=[k for k in _k if k[2]>.6]
for h in H:
    for t in h['tees']: t[3]=_nat(t)+.35
