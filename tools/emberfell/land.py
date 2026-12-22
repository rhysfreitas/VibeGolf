import numpy as np,cv2,ctypes,json
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as gf,map_coordinates
from scipy.interpolate import PchipInterpolator as PI,CubicSpline
from spec import H
import sys;sys.path.insert(0,'../greens')
import greens as GRN
GD=GRN.load('greens.json');GR={}     # each green and the sand beside it: greens.json, drawn by tools/greens/greens.py
nz=ctypes.CDLL('./nz.so');F32=np.float32
def _p(a): return a.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
def fbm(x,y,o=3):
    x=np.ascontiguousarray(np.broadcast_to(np.asarray(x,F32),np.broadcast(x,y).shape),F32);y=np.ascontiguousarray(np.broadcast_to(np.asarray(y,F32),x.shape),F32);r=np.empty(x.shape,F32);nz.fbm(_p(x),_p(y),_p(r),ctypes.c_long(x.size),o);return r
def cells(x,y,sp,jit=.55,seed=1):
    x=np.ascontiguousarray(x,F32);y=np.ascontiguousarray(y,F32);r=[np.empty(x.shape,F32) for _ in range(4)];nz.cells(_p(x),_p(y),*[_p(q) for q in r],ctypes.c_long(x.size),ctypes.c_float(sp),ctypes.c_float(jit),seed);return r
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
X0,X1,Y0,Y1=-200,2400,-60,1660
GX,GY=np.meshgrid(np.arange(X0,X1,1.,F32),np.arange(Y0,Y1,1.,F32))
def samp(A,x,y,res=1.): return cv2.remap(A.astype(F32) if A.dtype!=F32 else A,((np.asarray(x,F32)-X0)/res),((np.asarray(y,F32)-Y0)/res),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE) if np.ndim(x)==2 else map_coordinates(A,[(np.atleast_1d(y)-Y0)/res,(np.atleast_1d(x)-X0)/res],order=1,mode='nearest')
def spl(P,n=20,closed=False):
    P=np.array(P,float);
    if closed: P=np.r_[P,P[:1]]
    t=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T)**.5)];c=CubicSpline(t,P,bc_type='periodic' if closed else 'natural');return c(np.linspace(0,t[-1],len(P)*n))
def pq(P): return np.round((np.asarray(P)-[X0,Y0])*16).astype(np.int32)
def poly(P): m=np.zeros(GX.shape,np.uint8);cv2.fillPoly(m,[pq(P)],1,shift=4);return m>0
def sdf(m): return (edt(~m)-edt(m)).astype(F32)   # negative inside
def dline(P): m=np.ones(GX.shape,np.uint8);cv2.polylines(m,[pq(P)],False,0,1,shift=4);d=edt(m).astype(F32);return d,(0,0,d)
def along(P,v,i):   # carry a value along a line to every point nearest to it
    from scipy.spatial import cKDTree
    q=4;a=P[:-1];b=P[1:];f=np.linspace(0,1,6)[:-1];D=np.concatenate([a+(b-a)*k for k in f]);V=np.concatenate([v[:-1]+(v[1:]-v[:-1])*k for k in f])
    _,j=cKDTree(D).query(np.c_[GX[::q,::q].ravel(),GY[::q,::q].ravel()],workers=-1);w=np.asarray(V,F32)[j].reshape(GX[::q,::q].shape)
    # exact near the line, coarse beyond
    m=i[2]<90;out=cv2.resize(w,(GX.shape[1],GX.shape[0]),interpolation=cv2.INTER_NEAREST);_,j=cKDTree(D).query(np.c_[GX[m],GY[m]],workers=-1);out[m]=np.asarray(V,F32)[j];return out
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def band(P):
    best=np.full(GX.shape,1e3,F32);q=np.array(P,float);n=len(q);t=np.linspace(0,n-1,n*8-7);c=[PI(np.arange(n),q[:,k])(t) for k in range(4)]
    a=q[:,:2].min(0)-90;b=q[:,:2].max(0)+90;s=(slice(max(0,int(a[1]-Y0)),int(b[1]-Y0)),slice(max(0,int(a[0]-X0)),int(b[0]-X0)));x=GX[s];y=GY[s];o=np.full(x.shape,1e3,F32)
    for i in range(len(t)-1):
        ax,ay,l0,r0=[k[i] for k in c];bx,by,l1,r1=[k[i+1] for k in c];dx=bx-ax;dy=by-ay;L2=dx*dx+dy*dy;u=np.clip(((x-ax)*dx+(y-ay)*dy)/L2,0,1);sd=(x-ax)*dy-(y-ay)*dx
        o=np.minimum(o,np.hypot(x-ax-dx*u,y-ay-dy*u)-np.where(sd>0,r0+(r1-r0)*u,l0+(l1-l0)*u))
    best[s]=o+1.8*(fbm(x/17+3,y/17,2)-.5)*2;return best
def ell(cx,cy,rx,ry,rot=0,x=GX,y=GY): c,s=np.cos(rot),np.sin(rot);u=((x-cx)*c+(y-cy)*s)/rx;v=(-(x-cx)*s+(y-cy)*c)/ry;r=np.hypot(u,v);return ((r-1)*min(rx,ry)).astype(F32)
# ---------------------------------------------------------------- golf masks
print('masks',flush=True)
big=lambda:np.full(GX.shape,1e3,F32)
dF,dG,dB,dT=big(),big(),big(),big();fwh=[]
CONE=(1450,602)
for h in H:
    for P in h['fw']: dF=np.minimum(dF,band(P))
    g=None
    def own(x,y,h=h):
        g=None
        for e in h['green']: q=ell(*e,x=x,y=y);g=q if g is None else smin(g,q,5)
        return g+.8*(fbm(np.asarray(x)/8,np.asarray(y)/8,2)-.5)
    if h['n'] in GD:
        q=GR[h['n']]=GRN.Green(GD[h['n']],own=own,seed=h['n']);dG=np.minimum(dG,q.sd(GX,GY).astype(F32));dB=np.minimum(dB,q.sdb(GX,GY).astype(F32))
    elif h['green']: dG=np.minimum(dG,own(GX,GY))
    for b in h['bk']:
        d=None
        for e in b: q=ell(*e);d=q if d is None else smin(d,q,2.2)
        dB=np.minimum(dB,d+1.2*(fbm(GX/3.6,GY/3.6,2)-.5))
    L=h['line']
    for i,t in enumerate(h['tees']):
        a=(h['bold'] or L)[1];u=np.array(a,float)-t;u/=np.hypot(*u);X=(GX-t[0])*u[0]+(GY-t[1])*u[1];Y=-(GX-t[0])*u[1]+(GY-t[1])*u[0];hw=(5.5,4) if i==0 else (4.5,3.4);dT=np.minimum(dT,np.maximum(np.abs(X+hw[0]-2.4)-hw[0],np.abs(Y)-hw[1])-.5)      # the ball sits near the front, so the ground below the tee is in sight
rc=np.hypot(GX-CONE[0],GY-CONE[1]);ac=np.arctan2(GY-CONE[1],GX-CONE[0])
RING0,RING1=11.5,27.          # the doughnut: green between these radii
wr=1.6*(fbm(np.cos(ac)*2.2+5,np.sin(ac)*2.2,2)-.5)*2
dG=np.minimum(dG,np.maximum(rc-RING1-wr*1.3,RING0-rc+wr*.5))
dP=big()                      # the tips spots: level, rough grass, not mown (they are in the data, switched off)
for h in H: dP=np.minimum(dP,np.hypot(GX-h['tips'][0],GY-h['tips'][1])-7.5)
turf=np.minimum(np.minimum(np.minimum(dF-7,dG-8),dT-4),dP-2)
# ---------------------------------------------------------------- 1. the sea
print('coast',flush=True)
COAST=spl([(300,-400),(318,-60),(322,60),(318,140),(338,195),(372,262),(384,330),(362,398),(318,440),(292,490),(276,540),(238,600),(170,655),(112,720),(92,790),(120,860),(190,920),(252,980),(284,1080),(300,1250),(330,1450),(350,1800)])
sea=poly(np.r_[COAST,[(-900,1800),(-900,-400)]]);dSea=-sdf(sea)*-1.    # negative in the water
dSea=dSea+3*(fbm(GX/22,GY/22,3)-.5)*2
STK=[(262,322,13,30),(228,366,9,24),(292,276,7,17),(188,300,15,38),(246,250,6,13),(152,392,8,18),(214,460,10,22),(140,980,14,30),(178,1040,9,20)]
BAY=np.exp(-(((GY-300)/125.)**2)**2)     # the beach lies in the bay
FAN=np.exp(-(((GY-770)/170.)**2)**2)*ss(520,300,GX)   # the delta: new land the lava built
# ---------------------------------------------------------------- 2. the flank and the rim
CX,CY,CA,CB=1600.,850.,520.,440.
rr=np.hypot((GX-CX)/CA,(GY-CY)/CB);th=np.degrees(np.arctan2((GY-CY)/CB,(GX-CX)/CA))%360
wob=15*(fbm(GX/95+2,GY/95,3)-.5)*2+5*(fbm(GX/28,GY/28,2)-.5)*2
PIT=(1700,1285)
dC=(1-rr)*465+wob*ss(0,30,turf)                    # positive inside the caldera
dbay=138-np.hypot(GX-PIT[0],GY-PIT[1])+.5*wob;dC=np.maximum(dC,np.where(GY>1130,dbay,-1e3))
dC=np.where(turf<12,np.where((dC>-40)&(dC<16)&(GY>1000),16-.4*np.minimum(turf,12),dC),dC)       # the ledge keeps its room
rimz=150+10*np.sin(np.radians(th*2+40))+7*(fbm(GX/150,GY/150,2)-.5)*2-12*np.exp(-(((th-246)/26.)**2))
north=ss(640,800,GY);outd=np.maximum(-dC,0);sd=np.maximum(gf(dSea,20)-20,0);t=np.clip(sd/(sd+outd+1e-3),0,1)
flank=15+(rimz-15)*t**(2.5*(1-north)+1.55*north)-ss(-100,500,(GX-CX))*.14*outd+4*(fbm(GX/120+4,GY/120,3)-.5)*2*ss(20,140,sd)*ss(0,60,outd)
up=np.where(dC<0,flank,rimz);up=gf(up,5)
up+=ss(14,60,turf)*(3.2*(fbm(GX/42+4,GY/42,3)-.45)*2+1.2*(fbm(GX/13,GY/13,3)-.5)*2)
# ---------------------------------------------------------------- 3. the rift: where the mountain split
print('rift',flush=True)
RIFT=spl([(180,800),(330,800),(470,785),(600,826),(740,862),(860,850),(960,806),(1060,836),(1180,846)]);dR,ir=dline(RIFT)
sR=along(RIFT,RIFT[:,0],ir);hw=np.interp(sR,[330,470,560,700,800,900,1000,1090,1160],[46,52,58,64,60,58,58,56,70])
dRf=hw-dR+9*(fbm(GX/40+8,GY/40,3)-.5)*2+3*(fbm(GX/12,GY/12,2)-.5)*2       # positive in the rift
dRf=np.where(turf<14,np.maximum(dRf,np.where(dR<95,7-.3*turf,-99)),dRf);dRf=np.where(GX>1175,-99,dRf);
STEP=ss(838,850,GX+.22*(GY-840)+3*(fbm(GX/9,GY/9,2)-.5)*2)
fzR=np.interp(GX,[250,400,540,700,835],[7,13,20,29,35])*(1-STEP)+np.interp(GX,[845,960,1060,1180],[50.5,56,61,63])*STEP
# ---------------------------------------------------------------- 4. the caldera: the marks the lake left
print('caldera',flush=True)
win=ss(14,30,th)*ss(121,104,th);ledgeW=88*win       # the high-lava mark: a ledge on the north-east wall
dfl=(1-rr)*465-ledgeW+.55*wob*ss(4,30,turf)
pit=62-np.hypot(GX-PIT[0],GY-PIT[1])+.35*wob;cor=(np.minimum(np.minimum(48-np.abs(GX-1703),GY-1150),1300-GY)+.7*wob).astype(F32);pit=np.where(turf<16,np.maximum(pit,cor),smin(-pit*-1,cor,0.01)*0+np.maximum(pit,cor));pit=gf(pit,5)
six=big()
for P in H[5]['fw']: six=np.minimum(six,band(P))
six=np.minimum(six,ell(1610,1296,14,18));t6=[ell(a,b,8,8) for a,b in H[5]['tees']+[H[5]['tips']]]
for q in t6: six=np.minimum(six,q)
dFl=np.maximum(dfl,pit);dFl=np.minimum(dFl,six-8);eight=np.minimum(ell(1672,1275,18,20),ell(1690,1236,16,16));dFl=np.maximum(dFl,8-np.maximum(eight,0)*1.2-0*eight) if 0 else np.where(eight<10,np.maximum(dFl,10-eight*.5),dFl)
LZ=99-4.0*ss(-20,-2,dFl)*ss(1,8,turf)+2.4*np.exp(-(((GX-1812)/38.)**2+((GY-1222)/24.)**2))+3*(fbm(GX/70,GY/70,2)-.5)*2-.040*np.clip(dC-30,-30,60)+4.2*ss(26,6,dC)                       # ledge leans to the drop, banks up to the wall
# floor
fl=63.5+2.5*(fbm(GX/90,GY/90,3)-.5)*2+.6*(fbm(GX/22,GY/22,2)-.5)*2
fl+=ss(10,45,turf)*(2.6*(fbm(GX/24+3,GY/24,3)-.45)*2)
# ---------------------------------------------------------------- 5. what is left of the lake
LK=ell(1702,862,232,186)+9*(fbm(GX/34+1,GY/34,3)-.5)*2
ARM=spl([(1650,1010),(1668,1060),(1702,1130),(1722,1200),(1728,1270),(1716,1322)]);dA,ia=dline(ARM);sA=along(ARM,ARM[:,1],ia)
arm=dA-np.interp(sA,[1010,1060,1130,1200,1270,1322],[40,28,24,24,23,27])+4*(fbm(GX/15,GY/15,2)-.5)*2
hi=band([[1455,975,24,24],[1500,984,28,28],[1550,988,31,31],[1600,992,34,33],[1650,991,33,32],[1700,983,31,29],[1740,968,28,26],[1766,949,15,15]])
lo=band([[1470,812,40,40],[1512,800,28,30],[1560,768,33,34],[1625,738,34,35],[1690,729,29,29],[1745,736,23,23],[1780,752,10,10]])
isl=ell(1808,862,46,38)+4*(fbm(GX/13+9,GY/13,2)-.5)*2
shore9=np.minimum(np.minimum(hi+3.6,lo),isl+4.6);lake=np.maximum(smin(LK,arm,18),5-shore9);lake=np.maximum(lake,8-np.minimum(turf+6,60)+0*lake)   # negative = lava
lake=np.where((GY>1150)&(dFl<6),99,lake);lake=np.where(LK>40,np.maximum(lake,np.where(GX<1500,20,lake)),lake)
RV=spl([(1500,868),(1440,846),(1370,858),(1290,836),(1200,862),(1130,866),(1086,810),(1030,790),(975,780),(915,781),(872,800),(850,838),(838,880),(800,906),(728,908),(655,896),(600,868),(545,852),(480,806),(400,806),(300,786),(200,780),(60,776)],n=26)
dV,iv=dline(RV);sV=along(RV,np.arange(len(RV))/26.,iv);rw=np.interp(sV,[0,2,5,8,10,11,13,17,20,22],[15,9,8,7.5,7,9,7.5,7,8,11])
riv=dV-rw+2.2*(fbm(GX/10,GY/10,2)-.5)*2;riv=np.maximum(riv,5.5-turf)
lav=np.minimum(lake,riv)
LL=np.interp(sV,[0,5,6,8,9.6,10.0,11,14,17,19,20.4,22],[55,55,54,50.5,49.8,36,33,27,17.5,10.5,4,.4])          # the river's own level
LL=np.where(lake<riv,55.,LL);LLs=gf(LL,1.2)
# ---------------------------------------------------------------- put the levels together
print('levels',flush=True)
fl=np.minimum(fl,57+.21*np.clip(lake,0,200)+3.2*ss(10,26,lake));                       # floor drains to the lake
near8=ss(14,2,eight);fl=fl*(1-near8)+(60.5+.03*(GY-1250))*near8
hz=57.5+14.5*ss(1.2,-4.6,hi)+1.1*np.sin(GX/17)*ss(0,-12,hi)-.012*(GY-988)*ss(0,-10,hi)+1.5*np.exp(-((hi+6.5)/3.4)**2);fl=np.where(hi<22,np.maximum(fl*ss(0,22,hi)+hz*(1-ss(0,22,hi)),np.where(hi<2.5,hz,-99)),fl)
lz=56.5+3.0*ss(4,-12,lo)+.9*np.sin(GX/21+1)*ss(0,-14,lo)+.022*(GY-745)*ss(0,-10,lo)+1.1*np.exp(-((lo+6)/3.4)**2);     # both arms keep the lip the lava built along them
fl=np.where(lo<20,fl*ss(-2,20,lo)+lz*(1-ss(-2,20,lo)),fl)
iz=57+9.0*ss(.6,-4.,isl)+.03*(GX-1800)*ss(0,-10,isl);fl=np.where(isl<6,iz,fl)
# the plates: the lake's old crust, broken into rafts and stranded, each at its own tilt
PL=[([(1645,484),(1700,478),(1772,506),(1803,556),(1786,603),(1722,604),(1662,580),(1636,530)],64.5,(.020,-.075)),
    ([(1816,545),(1862,548),(1896,596),(1906,640),(1866,662),(1818,646),(1790,612),(1812,566)],66.0,(-.045,-.055)),
    ([(1915,604),(1968,622),(1990,672),(1972,722),(1922,718),(1888,686),(1902,640)],70.5,(.020,.012)),
    ([(1690,452),(1760,448),(1812,480),(1820,528),(1782,506),(1706,472)],71,(-.03,.13)),([(1826,508),(1892,520),(1938,570),(1912,596),(1872,544)],73,(-.06,.12)),
    ([(1660,602),(1722,614),(1780,614),(1772,650),(1700,662),(1648,634)],60.5,(.02,-.10)),([(1792,632),(1814,656),(1862,674),(1850,702),(1800,690),(1776,660)],60.5,(.02,.06)),([(1586,540),(1628,540),(1654,588),(1640,628),(1590,610),(1568,572)],64,(.05,-.05)),([(1996,640),(2040,662),(2036,720),(1992,730),(2000,680)],73,(.12,0)),([(1900,730),(1968,734),(1990,790),(1950,830),(1914,780)],62,(.08,.03))]
pm=np.full(GX.shape,-99,F32);pz=np.zeros(GX.shape,F32);PLm=np.zeros(GX.shape,np.uint8);PLr=np.ones(GX.shape,bool)
for i,(P,z,(gx_,gy_)) in enumerate(PL):
    P=np.array(P,float);c=P.mean(0);d=-sdf(poly(P))+1.6*(fbm(GX/9+i,GY/9,2)-.5)*2;m=d>pm;pm=np.where(m,d,pm)
    zz=z+(GX-c[0])*gx_+(GY-c[1])*gy_+1.1*(fbm(GX/40+i,GY/40,2)-.5)*2*ss(4,14,d)+1.5*np.exp(-((d-2.5)/2.6)**2)*(turf>3);pz=np.where(m,zz,pz)
reg=ss(1590,1625,GX)*ss(2045,2010,GX)*ss(430,470,GY)*ss(716,702,GY)
crack=(pm<1.0)&(pm>-9)&(reg>.3)&(turf>3);fl=np.where(pm>1.0,pz,np.where(pm>-60,fl*(1-reg)+(58.8+0*fl)*reg,fl))
crk=np.where((reg>.3),np.where(pm>-7.5,np.abs(pm+3.0)-3.4,9),9.).astype(F32);crk=np.where((lake<14)|(dFl<14)|(dT<4),9,crk)      # lava down in the cracks
in5=reg>.3;dF=np.where(in5,np.maximum(dF,2.6-pm),dF);dG=np.where(in5,np.maximum(dG,2.6-pm),dG);dB=np.where(in5,np.maximum(dB,3-pm),dB);turf=np.where(in5&(dT>3),np.maximum(turf,1.2-pm),turf)
fl=fl+(np.minimum(fl,56.9)-fl)*ss(1.1,-1.1,crk)
# the cone, its crater, and the doughnut round the vent
az=np.degrees(np.arctan2(GX-CONE[0],GY-CONE[1]));RIMC=45+2.5*(fbm(np.cos(ac)*2,np.sin(ac)*2+4,2)-.5)*2
rimh=101-6.5*np.cos(np.radians(az-(-164)))*1+3*(fbm(np.cos(ac)*3+2,np.sin(ac)*3,2)-.5)*2
out_=rimh-.60*np.maximum(rc-RIMC,0)+1.4*(fbm(GX/9,GY/9,3)-.5)*2*ss(RIMC,RIMC+12,rc)
q=np.clip((rc-RING1)/(RIMC-RING1),0,1);inn=87.2+(rimh-87.2)*q**1.7+.014*(rc-RING0)*(rc<RING1+4)+.20*np.sin(ac*2+.8)*ss(6,20,rc)*(1-q)
inn=np.where(rc<RING0-.3,87.2-13*ss(RING0-.3,5.5,rc)+1.3*np.exp(-((rc-9.8)/1.1)**2),inn)
cone=np.where(rc<RIMC,inn,out_);fl=np.where(rc<130,np.maximum(fl,cone-0*fl)*(rc>=RIMC)+cone*(rc<RIMC),fl)
vent=rc-5.6
# the blade: a sheet of harder rock that once fed the lake; the floor fell away and it stayed standing
BA=np.array([1452.,905.]);BB=np.array([1372.,1106.]);bl=np.hypot(*(BB-BA));bu=(BB-BA)/bl;bs=(GX-BA[0])*bu[0]+(GY-BA[1])*bu[1];bv=-(GX-BA[0])*bu[1]+(GY-BA[1])*bu[0]+5*np.sin(bs/31.)
bh_=np.interp(bs,[-6,0,30,80,120,150,178,196,206],[0,14,50,46,33,22,12,5,0])*(1+.30*(fbm(bs/11.,bs*0,2)-.5)*2)*ss(1,9,dF)
bw=3.2+2.2*(fbm(bs/14+3,bv/30,2)-.5)*2;blade=np.where((bs>-8)&(bs<206),bw-np.abs(bv),-99.)
# ---------------------------------------------------------------- one height map
print('heights',flush=True)
def cliff(d,w,lo_,hi_,k=.55):   # stepped: a sheer face, a ledge, a sheer face
    t=np.clip(d/w,0,1);s=.62*ss(.0,.34,t)+.38*ss(.62,1.,t);return hi_+(lo_-hi_)*s
Z=up.copy()
inn_=np.where(win>.02,cliff(dC,15,LZ,up),cliff(dC,26,np.minimum(fl+0,99),up));low=np.where(win>.02,cliff(dFl,15,fl,LZ),fl)
wmix=ss(.0,.25,win);A_=cliff(dC,26,fl,up);A_=np.where(dC>26,fl,A_);B_=np.where(dC<15,cliff(dC,15,LZ,up),np.where(dFl>0,cliff(dFl,14,fl,LZ),LZ))
Zc=A_*(1-wmix)+B_*wmix;Z=np.where(dC>0,Zc,Z)
# talus at the wall feet
tal=np.where(dC>0,np.clip(17-(np.where(win>.3,dFl-14,dC-26))*.75,0,17)*.62*(.75+.5*fbm(GX/7,GY/7,3))*ss(3,24,turf)*(np.where(win>.3,dFl>14,dC>26))*ss(6,16,lav),0);Z+=tal
# the rift cuts through everything
rf=fzR+ss(8,30,turf)*2.4*(fbm(GX/19+6,GY/19,3)-.4)*2+.045*np.clip(riv-6,0,50)
Zr=np.where(dRf<17,cliff(dRf,17,rf,Z),rf)+np.clip(12-(dRf-17)*.7,0,12)*.55*(.7+.6*fbm(GX/6,GY/6,3))*(dRf>17)*ss(3,20,turf)*ss(5,14,riv)
Zr=np.minimum(Zr,Z+0) if 0 else np.where(rf>Z,Z,Zr);Z=np.where(dRf>0,np.minimum(Z,Zr),Z)
# breach: the rift floor and the caldera floor meet
bm=ss(1070,1130,GX)*ss(70,52,dR)*(GX<1230);Z=np.where((GX>1070)&(GX<1230)&(dR<74),Z*(1-bm)+np.minimum(Z,fl)*bm,Z)
# the blade stands on the floor
Z=np.where(blade>-14,np.maximum(Z,Z+np.clip(9+blade*.75,0,9)*.5*(blade<0)*ss(2,14,turf)*(bh_>3)),Z);Z=np.where(blade>0,Z+bh_*ss(0,1.6,blade),Z);dBl=blade.astype(F32)
# the sea's edge
CL=ss(-2,12,dSea);land_edge=Z.copy();beach=-5+.0*Z+np.clip(dSea+60,0,400)*.083
sh=np.where(dSea>0,np.minimum(Z,(1.2+np.clip(dSea,0,14)*.10+5.6*ss(12,25,dSea)+np.clip(dSea-25,0,120)*.075)*BAY+(1-BAY)*(3+np.clip(dSea,0,99)*1.6)),np.minimum(-.4+dSea*.09,0))
sh=np.where((FAN>.3)&(dSea>0),np.minimum(sh,Z),sh)
Z=np.where(dSea<70,sh,Z)
for a,b,r,z in STK: d=np.hypot(GX-a,GY-b)-r-2.5*(fbm(GX/6,GY/6,2)-.5)*2;Z=np.where(d<5,np.maximum(Z,z*ss(5,-2,d)*(1+.12*(fbm(GX/5,GY/5,2)-.5)*2)),Z)
# the tube under the 2nd: it swelled the ground into a whaleback and its roof has fallen in three times
dF=np.where(GX<520,np.maximum(dF,27-dSea),dF)
TUBE=np.array([[468,592],[536,478],[590,395],[640,290],[668,232],[700,170]],float);dU,iu=dline(spl(TUBE));wt=along(spl(TUBE),spl(TUBE)[:,1],iu)
hump=7.0*np.exp(-(dU/50.)**2)*ss(120,200,GY)*ss(640,560,GY);Z=Z+hump
SKY=[(566,432,9.5,6.5,.5),(593,372,8,11,.3),(634,316,9,7,.8)]
dK=big()
for a,b,rx,ry,ro in SKY: dK=np.minimum(dK,ell(a,b,rx,ry,ro)+1.6*(fbm(GX/4.5,GY/4.5,2)-.5)*2)
dF=np.maximum(dF,3.2-dK)                      # a collar of bare rock round each hole
# channels: lava sits below its banks
Z=np.where(lav<7,np.minimum(Z,LLs+1.4+np.clip(lav,0,7)*.85+ (np.maximum(Z-LLs-8,0)*ss(1,7,lav))),Z);Z=Z+(np.minimum(Z,LLs-1.)-Z)*ss(1.5,-.7,lav)
# ---------------------------------------------------------------- the greenkeeper: tees level, greens shaped, bunkers cut
def mow(Z,keep=99.):      # no steps in mown ground: wherever it is steep it is smoothed from its own side of any edge, a few times over
    m=((np.minimum(dF,dG)<5)&(dK>1.2)&(crk>.8)&(lav>.8)&(isc_<.5)).astype(F32)
    for sg in(7.,5.,3.5,2.5):
        g=np.hypot(cv2.Sobel(Z.astype(F32),cv2.CV_32F,1,0,scale=1/8),cv2.Sobel(Z.astype(F32),cv2.CV_32F,0,1,scale=1/8));w=gf(cv2.dilate(ss(.17,.30,g)*(np.minimum(dF,dG)<2.5),np.ones((9,9))),3.)*ss(4.6,1.6,np.minimum(dF,dG))*(m>0)*ss(1.,5.,dT)*(1-ss(19,14,keep))
        a=gf((Z*m).astype(F32),sg)/np.maximum(gf(m,sg),1e-3);Z=Z*(1-w)+a*w
    return Z
isc_=((blade>-1)|(rc<60)).astype(F32);Z=mow(Z);gz={};
for h in H:
    if h['n'] not in GR: continue
    g=h['green'][0];L=np.array(h['line'],float);u=L[-1]-L[-2];u/=np.hypot(*u);r=np.hypot(GX-g[0],GY-g[1]);b=(r<13);z0=float(np.median(Z[b]));lim={1:15.5,3:62.5,5:None,8:61.2}.get(h['n']);z0=lim or z0
    q=GR[h['n']];sd=q.sd(GX,GY);a,b_={5:(.5,5),6:(2,8),9:(2,9)}.get(h['n'],(5,17));k=1-ss(a,b_,sd);sb=q.sdb(GX,GY);k=np.maximum(k,1-ss(1.5,7,sb)) if h['n'] not in(5,) else k
    Z=Z*(1-k)+(z0+q.z(GX,GY))*k;gz[h['n']]=z0
TZ={1:{0:21,1:17.5},2:{0:37,1:34},3:{0:28.5,1:26.5},4:{0:143,1:142,2:126,3:117},5:{0:75.5,1:70.5,2:67.5,3:66.5},6:{0:104,1:102.5},7:{0:74.5,1:70},8:{0:66},9:{0:73,1:70,2:68,3:64}}
for k,v in {1:23,2:38,3:30,4:143.6,5:77,6:105.5,7:76,8:67,9:74}.items(): TZ[k][4]=v
tz=[]
for h in H:
    for i,t in [(4,h['tips'])]+list(enumerate(h['tees'])):
        d=np.hypot(GX-t[0],GY-t[1]);z=TZ.get(h['n'],{}).get(i) or float(np.median(Z[d<5]))+.8;a=(h['bold'] or h['line'])[1];u=np.array(a,float)-t;u/=np.hypot(*u);X=(GX-t[0])*u[0]+(GY-t[1])*u[1];Y=-(GX-t[0])*u[1]+(GY-t[1])*u[0];q=np.maximum(np.abs(X+3.2)-6,np.abs(Y)-4.6) if i<4 else np.maximum(np.abs(X)-7.4,np.abs(Y)-6.4)
        # keep the ground behind a tee up, never in front
        k=ss(9 if h['n']!=4 else 5,.2,q);Z=Z*(1-k)+z*k;tz.append((h['n'],i,round(z,1)))
        if h['n'] in(4,1) and (i<2 or i==4): f=(X>(3.4 if i<4 else 8))&(X<75)&(np.abs(Y)<12+X*.45);Z=np.where(f,np.minimum(Z,z-(.6+.12*(X-3.4) if h['n']==1 else 2.2+.62*(X-3.4))*ss(3.2,7,X)),Z)
keep=np.min([np.hypot(GX-h['green'][0][0],GY-h['green'][0][1]) for h in H if h['green']]+[rc-6],0);Z=mow(Z,keep)
Z=np.where((GX>1100)&(Z<6),6+0*Z,Z)      # the far side comes down to a plain, not under the sea
bd=ss(.15,-2.2,dB);Z=Z-(1.35+sum(q.deeper(GX,GY) for q in GR.values()))*bd*(.75+.25*ss(0,-3,dB))+.30*np.exp(-((dB-1.1)/1.)**2)*(dB<4)
Z=Z+(np.minimum(Z,20.)-Z)*ss(.5,-1.5,dK)            # the skylights: straight down into the tube
Z=np.where((turf>0)&(turf<3),Z,Z).astype(F32)
# ---------------------------------------------------------------- basalt: every cliff becomes columns
print('columns',flush=True)
R=.5;gx=np.arange(X0,X1,R,F32);gy=np.arange(Y0,Y1,R,F32);hx,hy=np.meshgrid(gx,gy)
G=np.hypot(cv2.Sobel(Z,cv2.CV_32F,1,0,scale=1/8),cv2.Sobel(Z,cv2.CV_32F,0,1,scale=1/8));steep=gf(cv2.dilate(np.clip((G-.75)*1.3,0,1),np.ones((7,7))),2.2)
cinder=ss(118,96,rc);steep*=1-cinder;steep*=ss(1.5,5,turf)*ss(-.5,2.,lav)*(np.abs(dBl)>99 if 0 else 1)*ss(1,3,np.abs(dK)+0)*ss(0,3,crk)
Hh=samp(Z,hx,hy).astype(F32);c1x,c1y,ed,idc=cells(hx,hy,5.2,.5,3)
st=samp(steep.astype(F32),c1x,c1y);zc=samp(Z,c1x,c1y)+(idc-.5)*3.4*np.clip(st*1.4,0,1)
m=ss(.30,.55,st);gro=ss(.42,.05,ed)*m;Hh=Hh*(1-m)+zc*m-gro*1.3
Hh+=m*.35*(fbm(hx/2.2,hy/2.2,2)-.5)
# rough lava between the grass: ropes and clinker, none on anything mown
tt=samp(turf,hx,hy);la=samp(lav,hx,hy)
Hh+=ss(0,10,tt)*(1-m)*ss(0,3,la)*(.95*(fbm(hx/5.5+3,hy/5.5,4)-.5)*2*(1-samp(cinder.astype(F32),hx,hy)*.7))*ss(0,8,samp(dSea.astype(F32),hx,hy))
def save(n,a): np.save(f'data/{n}.npy',a.astype(np.float16) if n not in('H','Z1') else a.astype(F32))
save('H',Hh);save('Z1',Z)
for n,a in dict(dF=dF,dG=dG,dB=dB,dT=dT,turf=turf,lav=lav,LL=LLs,crk=crk,vent=vent,dK=dK,dSea=dSea,cinder=cinder,steep=steep,dC=dC,dRf=dRf,riv=riv,lake=lake,hump=hump,isl=isl,pm=pm).items(): save(n,a)
col=samp(m[::2,::2].astype(F32),GX,GY);save('col',col)
def z(x,y): return float(samp(Z,x,y)[0])
json.dump(dict(gz=gz,flags={k:q.flags() for k,q in GR.items()},sand={k:q.bunkers() for k,q in GR.items()},tz=tz),open('data/fin.json','w'))
np.save('data/kids.npy',np.stack([c1x,c1y,zc,m,idc],0)[:, ::2, ::2].astype(np.float32))   # the columns, for bake.py
if __name__=='__main__':
    print(tz)
    for h in H:
        for nm in('line','bold'):
            P=h[nm]
            if P: print(h['n'],nm,[round(z(*p),1) for p in P])
    # a look from above
    e=gf(Z,.6);gy_,gx_=np.gradient(e);n=np.dstack([-gx_,-gy_,np.ones_like(e)]);n/=np.linalg.norm(n,axis=2,keepdims=True);s=np.array([-.6,.35,.6]);s/=np.linalg.norm(s);shd=np.clip(n@s,0,1)
    c=np.dstack([np.interp(Z,[-3,0,20,60,100,150],v) for v in([90,60,62,70,85,120],[70,55,60,66,82,112],[40,50,58,66,86,115])])*(shd*1.25+.25)[...,None]
    c[dSea<0]=np.array([110,80,40])*.9;c[turf<0]=[50,95,60];c[dF<0]=np.array([70,165,95])*(.5+.6*shd[dF<0])[:,None];c[dG<0]=[120,225,150];c[dB<0]=[60,70,90];c[(lav<0)|(crk<0)|(vent<0)|(dK<0)]=[20,120,255];c[dT<0]=[230,230,230]
    im=np.uint8(np.clip(c,0,255))
    for h in H:
        for nm,cc in(('line',(255,255,255)),('bold',(60,200,250))):
            if h[nm]: cv2.polylines(im,[pq(h[nm])],False,cc,2,cv2.LINE_AA,4)
    cv2.imwrite('out/map0.png',im[::-1])
