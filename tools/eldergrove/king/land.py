# Eldergrove, land first. One tree fell. x east, y north, metres. Lake level 0, forest shoulder about 42.
import numpy as np, json, cv2
import sys;sys.path.insert(0,'../../greens');import greens as GRN;GD=GRN.load('greens.json');GQ={}      # greens.json: each green, its surface and the sand beside it
from scipy.ndimage import map_coordinates, gaussian_filter, distance_transform_edt as edt
from scipy.interpolate import PchipInterpolator as PI, CubicSpline
X0,X1,Y0,Y1=-780,820,-820,780
_r=np.random.RandomState(4);_N=_r.rand(512,512).astype(np.float32)
def vn(x,y):
    x=np.asarray(x,np.float32);y=np.asarray(y,np.float32);i=np.floor(x).astype(int);j=np.floor(y).astype(int);u=x-i;v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
    return (_N[j&511,i&511]*(1-u)+_N[j&511,(i+1)&511]*u)*(1-v)+(_N[(j+1)&511,i&511]*(1-u)+_N[(j+1)&511,(i+1)&511]*u)*v
def fbm(x,y,o=3):
    s=0;a=.5;t=0
    for k in range(o): s=s+a*vn(x*2**k+k*17.3,y*2**k+k*9.1);t+=a;a*=.5
    return s/t
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
n2=lambda x,y,s,k=0,o=3:(fbm(x/s+k,y/s+k*.7,o)-.5)*2
# ---------- the fallen king ----------
KA=np.array([-250.,47.]);KB=np.array([240.,-45.]);KL=float(np.hypot(*(KB-KA)));KU=(KB-KA)/KL;KN=np.array([-KU[1],KU[0]])   # KN: left of play (north)
KBOT=40.
ka=lambda s:np.interp(s,[-10,0,120,250,400,KL+5],[47,44,41,37,31,26]);kb=lambda s:np.interp(s,[-10,0,250,KL+5],[27,26,21,16])
kbend=lambda s:7*np.sin(np.clip(s/KL,0,1)*np.pi*1.6)                    # it lies in a slow bend
def kso(x,y): dx=x-KA[0];dy=y-KA[1];s=dx*KU[0]+dy*KU[1];return s,dx*KN[0]+dy*KN[1]-kbend(s)
def kxy(s,o): o=o+kbend(s);return KA[0]+KU[0]*s+KN[0]*o,KA[1]+KU[1]*s+KN[1]*o
FWX=[60,95,150,250,330,420,470,488];FWY=[9,18,23,22,19,15,12,6]
def kfw(s,o):    # signed distance to the edge of the fairway on the trunk (negative inside)
    s=np.asarray(s,float);sd=np.where(np.asarray(o)>0,1.,-1.);w=np.interp(s,FWX,FWY)+1.3*np.sin(s/17+sd*1.3)+.7*np.sin(s/7.3+sd*2.1);w=np.where((s<60)|(s>488),-9,w);return np.abs(o)-w
KNOT=[(303,-6,8,6),(309,-1,5,4.5)]
def kknot(s,o): return np.min([(np.hypot((s-a)/c,(o-b)/d)-1)*min(c,d) for a,b,c,d in KNOT],0)
KT=[(5,0,102.,'king'),(34,-2,None,'root'),(80,25,None,'bough'),(112,-30,None,'twig'),(-7,0,None,'crown')]   # the 2nd's tees, along the trunk
def ktop(s,o,pads=True):
    s=np.asarray(s,float);o=np.asarray(o,float);z=ktop0(s,o);a=ka(s)
    z=z+2.0*np.exp(-((np.abs(o)-a*.80)/2.3)**2)*ss(20,50,s)*ss(498,480,s)*(.75+.5*fbm(s/11,np.where(o>0,2,6),2))-1.4*ss(.15,-2.6,kknot(s,o))
    if pads:
        for a_,b,h,_ in KT:
            h=float(ktop(np.array([float(a_)]),np.array([float(b)]),False)[0]) if h is None else h;k=ss(8.5,5.5,np.maximum(np.abs(s-a_),np.abs(o-b)));z=z*(1-k)+h*k
    return z
def ktop0(s,o):
    a=ka(s);b=kb(s);q=np.clip(np.abs(o)/a,0,1);z=KBOT+b+b*(1-q**3.2)**(1/2.4)
    return z+1.1*n2(s,o,46,3,2)*ss(0,30,s)+8.5*ss(22,11,s)+1.3*np.exp(-((s-352)/26)**2)-1.5*np.exp(-((s-215)/45)**2)
# ---------- holes: [x, y, left, right] looking along play ----------
P=lambda s,o:[round(float(v),1) for v in kxy(np.float64(s),np.float64(o))]
C5=np.array([20.,350.]);R5=184.
RF=lambda a:1+.10*np.cos(2*a-.5)+.075*np.cos(3*a+1.1)+.03*np.cos(5*a)      # the lake is no circle
arc=lambda a,r=R5:[round(C5[0]+r*RF(np.radians(a))*np.cos(np.radians(a)),1),round(C5[1]+r*RF(np.radians(a))*np.sin(np.radians(a)),1)]
STUMP=(66,302,26,13.)
H=[
{'n':1,'name':'The Crater','par':4,'tee':[-592,-206,53.5],'line':[[-592,-206],[-472,-12],[-316,59]],'bold':None,
 'fw':[[[-548,-128,10,10],[-528,-96,18,17],[-505,-58,26,24],[-478,-22,28,30],[-446,4,24,25],[-412,20,17,17],[-376,34,13,13],[-350,46,13,13]]],'green':[[-312,60,14,16,.4],[-320,48,10,10,0]],'gz':27.6,'gt':.02,'bk':[[[-449,-38,7,5,.6],[-440,-31,5,4,.6]],[[-424,48,6,4,.5]]]},
{'n':2,'name':"The King's Back",'par':5,'tee':[*P(5,0),102.],'line':[P(5,0),P(268,0),P(545,2)],'bold':None,'fw':[],'green':[[*P(545,0),15,12,-.2],[*P(556,8),10,9,0]],'gz':43.6,'gt':.03,'bk':[]},
{'n':3,'name':'The Ribs','par':4,'tee':[338,-98,45.5],'line':[[338,-98],[566,-120],[652,28]],'bold':[[338,-98],[588,-52],[652,28]],
 'fw':[[[418,-106,10,10],[446,-108,17,16],[490,-112,23,21],[535,-112,27,24],[572,-100,28,28],[600,-70,25,28],[620,-36,18,19],[636,-6,12,12]]],'green':[[652,30,12,15,.3],[658,42,9,8,0]],'gz':45.5,'gt':.025,'bk':[[[598,-142,8,5,.5],[608,-132,6,5,.7]],[[634,38,4,7,.2]],[[578,-26,7,4.5,.9],[587,-14,5,4,.9]]]},
{'n':4,'name':'The Stump','par':3,'tee':[252,291,40.],'line':[[252,291],[66,302]],'bold':None,'fw':[],'green':[[66,302,17,16,0]],'gz':13.,'gt':.022,'bk':[]},
{'n':5,'name':'The Old Shore','par':5,'tee':[*arc(4,190),13.5],'line':[arc(4,190),arc(72),arc(131),arc(174)],'bold':[arc(4,190),arc(93,180),arc(174)],
 'fw':[[[*arc(a,190),l,r] for a,l,r in((40,7,8),(46,13,15),(56,17,20),(68,19,21),(80,20,20),(93,22,19),(106,18,17),(118,16,17),(130,19,19),(142,18,17),(153,14,14),(161,11,11))]],
 'green':[[*arc(174,187),12,15,.1],[*arc(170,193),9,9,0]],'gz':12.2,'gt':.03,'bk':[[[*arc(a,167-i*1.5),7-i*.6,4,np.radians(a+90)]] for i,a in enumerate((62,71,80,89))]+[[[*arc(148,210),7,4.5,.4]]]},
{'n':6,'name':'The Breakout','par':4,'tee':[-168,262,27.],'line':[[-168,262],[-4,88],[-42,-102]],'bold':None,
 'fw':[[[-72,168,10,10],[-54,148,20,18],[-32,122,27,24],[-10,94,28,23],[-2,68,22,19],[-4,48,12,11]]],'green':[[-42,-102,12,15,.1],[-44,-114,10,8,0]],'gz':-10.4,'gt':.02,'bk':[[[22,128,5,10,.2],[20,112,4.5,7,0]],[[-52,86,9,6,.9],[-46,74,6,5,.6]]]},
{'n':7,'name':'The Stilts','par':4,'tee':[-196,-96,44.5],'line':[[-196,-96],[-314,-222],[-238,-348]],'bold':[[-196,-96],[-238,-348]],
 'fw':[[[-268,-176,9,9],[-290,-200,18,18],[-312,-230,22,23],[-310,-262,20,22],[-294,-294,18,20],[-270,-320,16,18],[-254,-336,12,14]],[[-220,-240,8,8],[-223,-262,13,12],[-227,-285,15,14],[-231,-308,14,14],[-235,-328,12,12]]],'green':[[-238,-348,14,14,-.3],[-231,-359,9,8,0]],'gz':43.,'gt':.03,'bk':[[[-256,-298,5,8,.5],[-262,-287,4,5,.5]],[[-218,-340,4,7,.2]]]},
{'n':8,'name':'The Limbs','par':3,'tee':[46,-292,67.],'line':[[46,-292],[-96,-338]],'bold':None,'fw':[[[-74,-331,9,9],[-88,-336,15,15],[-102,-341,12,12]]],'green':[[-98,-339,14,13,.3],[-104,-350,9,8,0]],'gz':15.,'gt':.026,'bk':[[[-78,-352,4.5,5.5,.3]]]},
{'n':9,'name':'The Way Back Up','par':4,'tee':[20,-504,-17.8],'line':[[20,-504],[-28,-296],[46,-114]],'bold':[[20,-504],[-34,-262],[46,-114]],
 'fw':[[[-4,-372,9,9],[-14,-346,15,17],[-24,-314,19,23],[-29,-282,19,24],[-28,-250,17,22],[-20,-222,13,15]],[[14,-166,9,9],[26,-146,11,12],[36,-130,10,10]]],'green':[[46,-114,13,12,.5],[52,-104,9,8,0]],'gz':-10.8,'gt':.026,'bk':[[[4,-330,6,8,.1],[8,-318,5,6,0]],[[24,-108,4.5,6,.2]]]}]
TE={1:[(36,0),(74,0),(114,27),(-13,0)],3:[(36,0),(64,0),(100,-29),(-13,0)],4:['at',(172,192),(195,255,16.4),(135,218,16.),(268,290)],5:['at',arc(15,196),arc(25,193),arc(34,190),arc(-1,190)],
 6:[(42,0),(80,-2),(112,-30),(-9,0)],7:['at',(-201,-113),(-236,-128),(-283,-156),(-194,-84)],8:['at',(36.8,-312,53.),(16.3,-270.9,48.),(6,-318,38.),(48.5,-273,75.)],9:['at',(-6,-468),(-20,-440),(14,-396),(22,-518)]}
SETS=['king','root','bough','twig','crown'];R_=lambda v:round(float(v),1)
for h in H:
    t=h['tee']
    if h['n']==2: h['tees']=[[*P(a,b),z,k] for a,b,z,k in KT];continue
    L=(h['bold'] or h['line']) if h['n']==7 else h['line'];a=np.array(L[0]);u=(np.array(L[1])-a)/np.hypot(*(np.array(L[1])-a));e=TE[h['n']]
    Q=[(p[0],p[1],p[2] if len(p)>2 else None) for p in e[1:]] if e[0]=='at' else [(*(a+u*q[0]+np.array([u[1],-u[0]])*q[1]),None) for q in e]
    CZ={1:54.,3:45.6,4:40.,5:13.6,6:27.1,7:44.8,9:None}
    if h['n']!=8: Q[-1]=(Q[-1][0],Q[-1][1],CZ[h['n']])
    h['tees']=[[*t,'king']]+[[R_(q[0]),R_(q[1]),q[2],k] for q,k in zip(Q,SETS[1:])]
U=lambda a,b:((np.array(b)-np.array(a))/np.hypot(*(np.array(b)-np.array(a)))).tolist()
for h in H:
    L=h['line'];h['gd']=U(L[-2],L[-1]);h['len']=sum(np.hypot(b[0]-a[0],b[1]-a[1]) for a,b in zip(L,L[1:]));h['yd']=int(round(h['len']/.9144))
def band(x,y,Q):
    best=np.full(np.shape(x),1e9,np.float32);F=[np.array(c,float) for c in zip(*Q)];n=len(Q);t=np.linspace(0,n-1,n*8-7);q=[PI(np.arange(n),c)(t) for c in F]
    for i in range(len(t)-1):
        ax,ay,l0,r0=[c[i] for c in q];bx,by,l1,r1=[c[i+1] for c in q];dx=bx-ax;dy=by-ay;L2=dx*dx+dy*dy
        s=np.clip(((x-ax)*dx+(y-ay)*dy)/L2,0,1);side=(x-ax)*dy-(y-ay)*dx;w=np.where(side>0,r0+(r1-r0)*s,l0+(l1-l0)*s);best=np.minimum(best,np.hypot(x-ax-dx*s,y-ay-dy*s)-w)
    return best
def ell(x,y,cx,cy,rx,ry,rot=0):
    c,s=np.cos(rot),np.sin(rot);u=((x-cx)*c+(y-cy)*s)/rx;v=(-(x-cx)*s+(y-cy)*c)/ry;return (np.hypot(u,v)-1)*min(rx,ry)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
GX,GY=np.meshgrid(np.arange(X0,X1,1.,np.float32),np.arange(Y0,Y1,1.,np.float32))
def samp(A,x,y): return map_coordinates(A,[np.asarray(y,float)-Y0,np.asarray(x,float)-X0],order=1,mode='nearest')
def loc(Q,m): Q=np.array([p[:2] for p in Q]);a=Q.min(0)-m;b=Q.max(0)+m;return slice(max(0,int(a[1]-Y0)),int(b[1]-Y0)),slice(max(0,int(a[0]-X0)),int(b[0]-X0))
big=lambda:np.full(GX.shape,60.,np.float32)
dF,dG,dT,dB=big(),big(),big(),big()
for h in H:
    for Q in h['fw']: s=loc(Q,90);dF[s]=np.minimum(dF[s],band(GX[s],GY[s],Q)+2.2*n2(GX[s],GY[s],21,3,2))
    s=loc(h['green'],60);d=None
    for g in h['green']: e=ell(GX[s],GY[s],*g);d=e if d is None else smin(d,e,5)
    dG[s]=np.minimum(dG[s],d+.8*n2(GX[s],GY[s],9,1,2))
    if h['n'] in GD:
        own=lambda x,y,A=dG,s=s:map_coordinates(A[s],[np.asarray(y,float)-GY[s][0,0],np.asarray(x,float)-GX[s][0,0]],order=1,mode='nearest')
        q=GQ[h['n']]=GRN.Green(GD[h['n']],own=own,seed=h['n']);h['gs']=GRN.polys(q)
        if not q.q.get('keep'): h['bk']=[b for b in h['bk'] if min(max(float(own([l[0]],[l[1]])[0]),float(np.hypot(l[0]-h['green'][0][0],l[1]-h['green'][0][1]))-20)-max(l[2],l[3]) for l in b)>14]
        dG[s]=np.where(own(GX[s],GY[s])<12,np.maximum(dG[s],0)*0+q.sd(GX[s],GY[s]),dG[s]).astype(np.float32);dB[s]=np.minimum(dB[s],q.sdb(GX[s],GY[s])).astype(np.float32)
    if h['n'] not in(2,8):
        for t in h['tees']:
            u=U(t[:2],(h['bold'] or h['line'])[1]);s=loc([t],24);a=(GX[s]-t[0])*u[0]+(GY[s]-t[1])*u[1];b=-(GX[s]-t[0])*u[1]+(GY[s]-t[1])*u[0];dT[s]=np.minimum(dT[s],np.maximum(np.abs(a)-6,np.abs(b)-4.5)-.6)
    for b in h['bk']:
        s=loc(b,24);d=None
        for l in b: e=ell(GX[s],GY[s],*l);d=e if d is None else smin(d,e,2.2)
        dB[s]=np.minimum(dB[s],d+1.1*n2(GX[s],GY[s],4,2,2))
turf=np.minimum(np.minimum(dF-6,dG-7),dT-3)
# ---------- water ----------
def spl(Q,n=16): Q=np.array(Q,float);t=np.arange(len(Q));return CubicSpline(t,Q)(np.linspace(0,len(Q)-1,(len(Q)-1)*n+1))
RIV=spl([(36,232),(46,190),(52,120),(40,45),(14,-14),(4,-44),(2,-80),(-6,-150),(-30,-215),(-66,-275),(-62,-335),(-24,-398),(28,-452),(62,-520),(66,-620),(20,-730),(-50,-840)])
def neard(Q): 
    m=np.ones(GX.shape,np.uint8);cv2.polylines(m,[np.round((Q[:,:2]-[X0,Y0])*16).astype(np.int32)],False,0,1,shift=4);d,i=edt(m,return_indices=True);return d.astype(np.float32),i
dR,_=neard(RIV)
# ---------- 1. the valley: neck, breach, gorge ----------
CL=spl([(20,330),(16,170),(6,60),(1,-36),(-4,-105),(-20,-175),(-44,-290),(-10,-410),(34,-520),(40,-650),(-50,-840)])
cl=np.r_[0,np.cumsum(np.hypot(*np.diff(CL,axis=0).T))];ks=cl[::16]
dV,ii=neard(CL);own=np.zeros(GX.shape,np.float32)
for i in range(len(CL)-1): cv2.line(own,tuple(int(v) for v in np.round(CL[i]-[X0,Y0])),tuple(int(v) for v in np.round(CL[i+1]-[X0,Y0])),float(cl[i]+1),1)
ii=edt(own<=0,return_distances=False,return_indices=True);sV=gaussian_filter(own[ii[0],ii[1]],5);
lip=ks[3]
FLO=lambda s:np.interp(s,[0,ks[2]-45,lip-6,lip+9,ks[4]+40,ks[-1]],[3.4,3.0,-5.2,-11.2,-12.5,-27])
WZ=lambda s:np.interp(s,[0,ks[2]-45,lip-4,lip+7,ks[4]+40,ks[-1]],[-.03,-.08,-7.2,-13.4,-14.8,-29.4])
WF=lambda s:np.interp(s,ks,[70,64,54,46,64,48,45,45,46,46,46]);WT=lambda s:np.interp(s,ks,[112,106,100,98,104,86,79,79,82,84,84])
def shoulder(x,y):
    r=np.hypot(x-20,y-60);t=samp(turf,x,y);o=ss(0,24,t)
    z=42+3.2*n2(x,y,95,2)+1.2*n2(x,y,34,5,2)+.03*np.clip(r-420,0,600)+16*ss(700,900,r)
    z+=o*(1.6*n2(x,y,17,9,2)+.5*n2(x,y,6,4,2))
    z+=2.5*np.exp(-(((x+592)/60)**2+((y+206)/60)**2))-2.2*np.exp(-(((x+478)/60)**2+((y+22)/45)**2))
    z+=2.6*np.exp(-(((x-575)/50)**2+((y+95)/40)**2))-2.4*np.exp(-(((x-470)/34)**2+((y+108)/60)**2))         # the third: a dip under the ribs, a rise at the corner
    z+=3.5*np.exp(-(((x+238)/45)**2+((y+350)/45)**2))-3*np.exp(-(((x+300)/50)**2+((y+290)/60)**2))
    # the root pit, open to the west-south-west
    r=np.hypot(x+314,y-60);ang=np.arctan2(y-60,x+314);op=np.exp(-((np.abs(np.angle(np.exp(1j*(ang-np.radians(205)))))/.55)**2));k=1-ss(26,64+58*op,r+5*n2(x,y,22,6,2))
    z=z*(1-k)+(27.4+.02*(x+314)+.5*n2(x,y,18,2,2))*k+5*np.exp(-((r-74)/11)**2)*(1-op)*(1-ss(-262,-250,x))
    s,oo=kso(x,y);z+=ss(ka(s)+11,ka(s)-3,np.abs(oo))*ss(-6,6,s)*ss(KL+14,KL-4,s)*4.0*(.6+.8*fbm(x/9,y/9,2))   # soil heaved up along the trunk
    return z
def basin(x,y):
    r=np.hypot(x-C5[0],y-C5[1])/RF(np.arctan2(y-C5[1],x-C5[0]))+6*n2(x,y,48,7,2)*ss(0,20,samp(turf,x,y)+4)+2.2*n2(x,y,15,3,2)*ss(2,16,samp(turf,x,y))
    return np.interp(r,[0,120,146,153,160,167,190,213,221,229,240,250,262,300],[-7,-6,-2.4,.4,2.0,9.8,11.6,13.6,21,24.5,26.5,34,42,95])+.7*n2(x,y,30,8,2)*ss(150,165,r)
def gorge(x,y):
    s=samp(sV,x,y);d=samp(dV,x,y);t=samp(turf,x,y);f=FLO(s);g=ss(lip-20,lip+10,s)
    q=(d+ (6*n2(x,y,40,1,3)+3.4*(1-2*np.abs(n2(x,y,15,4,2))))*ss(0,14,t)-WF(s))/(WT(s)-WF(s))
    cliff=np.interp(q,[-1,0,.22,.34,.50,.62,.86,1.02,1.4],[0,.0,.10,.36,.42,.76,.84,1.0,1.9]);soft=np.interp(q,[-1,0,.3,1,1.4],[0,0,.14,1.,1.9])
    return f+.9*n2(x,y,30,6,2)+.018*np.clip(d-10,0,60)+(44-f)*(cliff*g+soft*(1-g))
def river(x,y,h):
    r=samp(dR,x,y)+1.6*n2(x,y,12,8,2);w=np.where(y<-30,7.5,8.5)+17*np.exp(-(((x-3)/22)**2+((y+74)/20)**2));s=samp(sV,x,y);b=WZ(s)-1.5
    return h*(ss(-1,7,r-w))+np.minimum(h,b)*(1-ss(-1,7,r-w))
def raw(x,y):
    h=shoulder(x,y);h=np.minimum(h,basin(x,y));h=np.minimum(h,gorge(x,y))
    # the slip: a bench where the undercut west wall let go
    k=(1-ss(22,46,np.hypot((x+99)/1.2,(y+341))));h=h*(1-k)+(14.8+.05*(-62-x)*.6)*k
    # a point of ground for the 6th's tee and the 4th's
    for a,b,z,rr in((-171,265,27,20),(260,290.5,40,17)): k=1-ss(rr*.5,rr*1.3,np.hypot(x-a,y-b));h=h*(1-k)+z*k
    # a root of the heart tree down the east wall
    # the stream that fed the lake, down a cleft in the north wall
    c=np.abs(x-(-70+.25*(y-560)+9*np.sin(y/24.)))+3*n2(x,y,12,5,2);k=ss(26,3,c)*ss(556,590,y);h=h*(1-k)+np.minimum(h,16+.17*(y-560))*k
    a=np.array([-168.,262.]);b=np.array([-14.,100.]);l=np.hypot(*(b-a));u=(b-a)/l;q=(x-a[0])*u[0]+(y-a[1])*u[1];o=np.abs(-(x-a[0])*u[1]+(y-a[1])*u[0]);lim=np.interp(q,[0,16,60,120,l,l+60],[27,24,15,7.6,3.0,3.0])+np.clip(o-30,0,60)*.55+.6*n2(x,y,26,4,2);k=ss(6,18,q)*ss(l+40,l,q);h=h*(1-k)+np.minimum(h,lim)*k
    h=river(x,y,h);return h
def fine(x,y,h):
    for q in H:
        g=q['green'][0];r=np.hypot(x-g[0],y-g[1]);k=1-ss(17,31,r)
        if q['n']==4: k=(r<STUMP[2]-1)*1.
        if q['n'] in GQ:
            _q=GQ[q['n']];_d=_q.sd(x,y)
            if q['n']!=4: k=np.maximum(1-ss(3,18,_d),(1-ss(2,14,_q.sdb(x,y)))*(_d<22))
            if np.any(k>0): h=h*(1-k)+(q['gz']+_q.z(x,y))*k-_q.deeper(x,y)
        elif np.any(k>0): u=(x-g[0])*q['gd'][0]+(y-g[1])*q['gd'][1];w=-(x-g[0])*q['gd'][1]+(y-g[1])*q['gd'][0];h=h*(1-k)+(q['gz']+q['gt']*u-.012*w+.28*np.sin(w/6.5)*np.exp(-(r/15)**4))*k
        if q['n'] in(2,8): continue
        for t in q['tees']:
            wd=16. if q['n']==4 and t[2]<17 else 7.
            l=U(t[:2],(q['bold'] or q['line'])[1]);a=np.abs((x-t[0])*l[0]+(y-t[1])*l[1])-6;b=np.abs(-(x-t[0])*l[1]+(y-t[1])*l[0])-4.5;k=ss(wd,.4,np.hypot(np.clip(a,0,99),np.clip(b,0,99))+np.minimum(np.maximum(a,b),0))
            if np.any(k>0): h=h*(1-k)+t[2]*k
    d=samp(dB,x,y);return h-1.35*ss(.15,-2.2,d)*(.75+.25*ss(0,-3,d))+.34*np.exp(-((d-1.1)/1.)**2)
for h in H:    # a tee with no height given stands on the land, a touch proud of it
    for t in h['tees']:
        if t[2] is None:
            q=[(t[0]+a,t[1]+b) for a in(-4,0,4) for b in(-4,0,4)];z=raw(np.array([p[0] for p in q],float),np.array([p[1] for p in q],float));t[2]=round(float(np.mean(z)+.35),2);t.append(round(float(np.ptp(z)),1))
        elif h['n']==2: pass
KZ=lambda s,o:float(ktop(np.array([float(s)]),np.array([float(o)]))[0])
for t,k in zip(H[1]['tees'],KT): t[2]=round(KZ(k[0],k[1]),2)
import os
if os.path.exists('data/hm.npy') and not os.environ.get('NEW'): HM=np.load('data/hm.npy')
else:
    HM=np.vstack([fine(GX[a:a+200],GY[a:a+200],raw(GX[a:a+200],GY[a:a+200])) for a in range(0,GX.shape[0],200)]).astype(np.float32);np.save('data/hm.npy',HM)
Z=lambda x,y:float(samp(HM,[x],[y])[0])
