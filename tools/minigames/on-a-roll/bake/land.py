# the hill forts' ground. A river cut down through a limestone plateau in stages. Its bend wrapped three sides of one
# spur, and their fort stands on it; the cut-off bluff across the water is yours. x right, f downrange, y up, metres.
import numpy as np
from scipy.spatial import cKDTree
V=-24
def noise2(seed,n=256):
    g=np.random.default_rng(seed).standard_normal((n,n)).astype(np.float32)
    from scipy.ndimage import map_coordinates,spline_filter
    g=spline_filter(g,3,mode='grid-wrap',output=np.float32)
    def f(x,y,s,o=4,k=.5):
        x,y=np.broadcast_arrays(np.asarray(x,float),np.asarray(y,float))
        if x.ndim==0:return float(f(x[None],y[None],s,o,k)[0])
        a=1;t=0;r=0
        for i in range(o):r=r+a*map_coordinates(g,[np.asarray(x)/s+17*i,np.asarray(y)/s+31*i],order=3,mode='grid-wrap',prefilter=False);t+=a*a;a*=k;s=s/2.03
        return r/np.sqrt(t)
    return f
N1,N2,N3=noise2(1),noise2(2),noise2(3)
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def prof(P,r):
    r=np.asarray(r,float);y=np.full(r.shape,float(P[-1][1]));y=np.where(r<=P[0][0],P[0][1],y)
    for (a,ya),(b,yb) in zip(P,P[1:]):t=np.clip((r-a)/(b-a),0,1);y=np.where((r>a)&(r<=b),ya+(yb-ya)*t*t*(3-2*t),y)
    return y
THEIRS=[(0,12),(9,11.5),(17,6),(26,4.5),(36,-2.5),(50,-4),(62,-13),(92,V)]
def rule(x,f):return prof(THEIRS,np.hypot(x/1.3,f-151)) # the hill as the game's rules have it (duel/scenes.js)
def cells(seed,sz,ext=1400):
    g=np.random.default_rng(seed);m=int((2*ext/sz)**2);P=np.c_[g.uniform(-ext,ext,m),g.uniform(-200,2*ext-200,m)];T=cKDTree(P);o=g.uniform(-1,1,m).astype(np.float32)
    return lambda x,f:o[T.query(np.c_[np.ravel(x),np.ravel(f)],workers=-1)[1]].reshape(np.shape(x))
C1,C2=cells(4,11),cells(5,5.2)   # the rock comes off in blocks along its joints
def beds(y,x,f,on): # and in beds: each stands a little proud of the one above
    u=(y+2.2*N1(x,f,160,2)+400)/4.6;k=np.floor(u);t=u-k;h=np.modf(np.abs(np.sin(k*91.7)*4375.5))[0];return y+on*4.6*(ss(.30-.25*h,.62+.2*h,t)-t)*.95
RIV=np.array([(-1500,-60),(-900,20),(-500,48),(-250,58),(-90,66),(0,68),(80,78),(128,112),(150,165),(140,230),(96,300),(62,372),(66,455),(118,545),(150,650),(110,780),(20,900),(-60,1060),(-40,1250),(60,1500),(80,1900),(0,2600)],float)
def dense(P,st=6):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];from scipy.interpolate import PchipInterpolator as C;t=np.arange(0,d[-1],st);return np.c_[C(d,P[:,0])(t),C(d,P[:,1])(t)]
RD=dense(RIV);RT=cKDTree(RD)
def river(x,f):
    x,f=np.broadcast_arrays(np.asarray(x,float),np.asarray(f,float));wx=x+10*N3(x,f,90,2);wf=f+10*N3(x+300,f,90,2);d,i=RT.query(np.c_[wx.ravel(),wf.ravel()],workers=-1);i=np.clip(i,1,len(RD)-2)
    t=RD[i+1]-RD[i-1];s=np.sign(t[:,0]*(wf.ravel()-RD[i,1])-t[:,1]*(wx.ravel()-RD[i,0]));return d.reshape(x.shape),s.reshape(x.shape),i.reshape(x.shape)*6.
def height(x,f):
    x,f=np.broadcast_arrays(np.asarray(x,float),np.asarray(f,float));d,s,a=river(x,f)          # s>0: left of the way it runs (upstream behind them)
    big=N1(x,f,520,3);sm=N2(x,f,70,4);fl=np.abs(N2(x+900,f,46,3))
    # the inside of a bend is a slope let down slowly, the outside a cliff: room for the village on the left, the farms on the right
    room=26+165*np.exp(-((x+175)/150)**2-((f-262)/110)**2)+120*np.exp(-((x-250)/95)**2-((f-250)/95)**2)+60*ss(420,900,f)*np.exp(-((x+260)/150)**2)
    q=d-room-20*big*ss(40,160,d)-9*sm-15*np.clip(1-fl/.8,0,1)**2-5.5*C1(x,f)-2.4*C2(x,f)
    up=ss(150,900,np.hypot(x,f));cap=(44+34*up)+16*big
    y=V+1.0+.045*np.clip(d-14,0,200)+1.3*N2(x,f,60,3)*ss(20,60,d)
    steps=[(0,.34,2.5),(26,.33,2.5),(66,.33,3)] # three stages of cutting: how far back, how much of the height, how steep
    for b,h,w in steps:y=y+cap*h*np.clip((q-b)/w/3.2,0,1)**.7+ .09*np.clip(q-b,0,60)*.4
    y=y+ss(90,700,q)*(60+60*big)*ss(300,1200,f)+4*N1(x,f,120,3)*ss(80,160,q)
    # their spur: the rule's own ground where the fort stands, sheer rock where it falls to the river
    r=np.hypot(x/1.3,f-151);h=rule(x,f);wr=r+5.5*N2(x+50,f+80,34,3)*ss(47,56,r)+5*np.clip(1-np.abs(N2(x+400,f,26,2))/.7,0,1)**2*ss(50,58,r)+(1.9*C1(x+7,f)+1.3*C2(x+7,f))*ss(49,53,r)
    crag=np.where(wr<51,h,np.where(wr<54,-4-(wr-51)*2.6,np.where(wr<60,-11.8-(wr-54)*.35,np.where(wr<63.5,-13.9-(wr-60)*2.4,-22.3-(wr-63.5)*.12)))).astype(float)
    crag=np.where(r<47,h,crag);crag=np.where((f>175)&(r>38),np.maximum(crag,-9-(f-175)*.10-np.clip(np.abs(x)-24,0,99)*1.2),crag)
    y=np.where(r<82,np.maximum(crag,np.minimum(y,-19+np.clip(r-66,0,30)*.8)),y)
    y=np.where(r>50,beds(y,x,f,ss(0,14,q)*ss(400,60,q)*(r>=74)+(r<74)*ss(50,53,r)),y)
    bed=ss(17,9,d);y=y*(1-bed)+(V-2.2)*bed
    own=np.hypot(x/2.2,f+6);o=prof([(0,-1.2),(20,-1.4),(24,-3),(27,-10),(34,-12),(38,-22),(85,V)],own+3*N2(x,f,20,2)*ss(19,25,own));y=np.where(own<60,np.maximum(o,y*0+V),y)
    return y,d,q
