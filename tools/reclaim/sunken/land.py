# The ground of the sunken city: one buried river came back up and took the middle of town with it.
import numpy as np,cv2,json,sys
from scipy.ndimage import gaussian_filter as GF, map_coordinates
from scipy.interpolate import splprep,splev
from spec import H,arc
X0,Y0,W,Hh=-420,-60,1640,1320
gx,gy=np.meshgrid(np.arange(W)+X0,np.arange(Hh)+Y0);gx=gx.astype(np.float32);gy=gy.astype(np.float32)
def noise(seed,s,oct=3):
    r=np.random.default_rng(seed);o=np.zeros((Hh,W),np.float32);a=1;t=0
    for k in range(oct):
        n=r.random((int(Hh/s)+4,int(W/s)+4)).astype(np.float32);o+=a*cv2.warpAffine(n,np.float32([[s,0,-s],[0,s,-s]]),(W,Hh),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT);t+=a;a*=.5;s/=2.1
    return o/t*2-1
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
mix=lambda a,b,t:a+(b-a)*t
def pline(P,vals=None):
    P=np.array(P,float);D=np.full((Hh,W),1e9,np.float32);T=np.zeros((Hh,W),np.float32);S0=0;SD=np.zeros((Hh,W),np.float32)
    for i in range(len(P)-1):
        a,b=P[i],P[i+1];L=np.hypot(*(b-a));u=(b-a)/L;t=np.clip((gx-a[0])*u[0]+(gy-a[1])*u[1],0,L);d=np.hypot(gx-a[0]-t*u[0],gy-a[1]-t*u[1]);m=d<D
        D[m]=d[m];T[m]=(S0+t)[m];SD[m]=((gx-a[0])*u[1]-(gy-a[1])*u[0])[m];S0+=L
    return D,T,SD
def spl(P,n=200,per=False):
    P=np.array(P,float);t,_=splprep(P.T,s=0,per=per,k=min(3,len(P)-1));return np.array(splev(np.linspace(0,1,n),t)).T
box=lambda x0,x1,y0,y1:np.maximum(np.maximum(x0-gx,gx-x1),np.maximum(y0-gy,gy-y1))   # <0 inside
def rbox(c,hx,hy,a):
    ca,sa=np.cos(a),np.sin(a);u=(gx-c[0])*ca+(gy-c[1])*sa;v=-(gx-c[0])*sa+(gy-c[1])*ca;return np.maximum(abs(u)-hx,abs(v)-hy),u,v
# broken city edges: they give way in square slabs, not curves
def blocky(seed,c,amp):
    r=np.random.default_rng(seed);n=r.random((int(Hh/c)+3,int(W/c)+3)).astype(np.float32);i=((gx-X0)/c).astype(int);j=((gy-Y0)/c).astype(int);return (n[j,i]*2-1)*amp
rag=blocky(5,13,4)+blocky(6,5,1.6)+noise(3,30,3)*5; rag2=blocky(8,7,1.1)+noise(9,12,2)*1.2
S=5-.0045*gx+noise(1,130,2)*1.5+noise(2,46,2)*.75                          # the streets, heaved
G=S.copy()
# ---- the river ----
RP=spl([(-470,600),(-200,612),(40,632),(230,622),(400,565),(560,486),(700,478),(830,528),(940,572),(1060,560),(1180,490),(1320,420)],500)
D,T,_=pline(RP[::4]);tx=np.interp(T,np.cumsum(np.r_[0,np.hypot(*np.diff(RP[::4],axis=0).T)]),RP[::4][:,0])
hw=np.interp(tx,[-470,0,130,330,600,1300],[108,102,96,62,52,56]);RW=D-hw          # <0 inside the gorge
RIV=RW
rr=RW+rag*np.interp(tx,[0,200],[1,1]);wat=-34.
prof=np.interp(rr,[-200,-46,-40,-34,-22,-20,-12,-10.5,-2,-.6,.4],[-37,-37,-35.5,-31,-26,-18,-16.5,-9,-8,-1,0])
gor=rr<.4;G=np.where(gor,mix(prof,prof+noise(11,9,2)*1.1,ss(0,-8,rr))+S*ss(-18,0,rr),G)
wide=ss(180,60,tx)*(rr<-34);G=np.where(wide>0,mix(G,-36.5,wide*ss(-34,-44,rr)),G)
def trench(d,floor,wall=1.6): # d<0 inside
    global G;dd=d+rag2*.55;t=ss(0,-wall,dd);G=np.where(dd<0,np.minimum(G,mix(G,floor,t)),G)
# ---- the sunken streets of the 2nd (the subway under them fell in) ----
fl=np.interp(gy,[528,560,640,672,690,730,800,860],[-33,-30,-24,-20,-19.2,-19,-16.5,-14.5])+.02*(gx-735)+noise(21,28,2)*.7
trench(box(560,797,831,892),fl);trench(box(733,797,528,892),fl)
ramp=ss(604,560,gx)*(box(540,640,831,892)<0);G=np.where(ramp>0,np.maximum(G,mix(fl,S-1,ss(.0,1,ramp))),G)
# ---- the station: a square hall, its roof gone, its floors stepping down ----
c3=(921,796);d3,u3,v3=rbox(c3,88,45,.496)
for ins,z in[(0,-7.5),(9,-14.5),(18,-21)]: trench(d3+ins,z+noise(30,20,2)*.35,1.2)
# ---- the avenue: cracked down the middle, north half dropped ----
yc=883+5*np.sin(gx/31)+3*np.sin(gx/13+1);nd=(gy>yc)&(gy<948);k=ss(168,205,gx)*ss(452,408,gx);t=ss(0,2.2,gy-yc)*ss(948,945.5,gy)*k;G=G-7.*t+ (nd*0)
G+= .032*np.clip(870-gy,-22,26)*ss(120,190,gx)*ss(500,440,gx)*(gy<yc)*(gy>828)*-1
# ---- the heap: a tower that came straight down ----
D5,T5,_=pline([(812,277),(735,267),(655,271),(592,293),(548,303)]);cr=np.interp(T5,[0,60,130,200,250,275],[1,10,17,25,31.5,33])
half=np.interp(T5,[0,80,160,270],[17,19,18,19]);hp=cr-np.maximum(0,D5-half)*.60-np.maximum(0,D5-half-14)*.18+noise(41,16,3)*2.2*ss(16,26,D5)
D5b=np.hypot((gx-525)/1.25,gy-303);hp=np.maximum(hp,33.5-np.maximum(0,D5b-20)*.56+noise(42,15,3)*2.4*ss(17,26,D5b));
# its broken floors stick out of the sides as two ledges that follow the climb, tipped in toward the hill: a ball off the
# spine or the green stops a storey down, not at the bottom
off5=np.minimum(D5-half,D5b-20)
for o5 in(7.,27.): hp=hp+.66*np.clip(off5-o5,0,11)*ss(o5+16,o5+11,off5)
shelf=np.maximum(np.maximum(abs(gx-515)-13,abs(gy-262)-10),0);hp=np.where(shelf<8,mix(hp,24.,ss(8,0,shelf)),hp)
G=np.where(hp>S,np.maximum(G,hp),G)*1.
# ---- the drowned quarter: the heap dammed the drains ----
fd=np.maximum(box(62,468,34,262),-(box(-1e3,142,34,215)));isl,_,_=rbox((150,166),30,29,.15);cau=box(60,150,150,262)
fdd=np.minimum(box(136,468,34,258),box(20,140,34,130))+rag2*1.5+blocky(51,16,5)
cut=np.where(isl+rag2<0,0,ss(0,-3.,fdd));G=np.where((hp<S-1)|(fdd<-14),mix(G,-13.,cut),G)*1.
G=np.where((fdd<0)&(hp>S-1),np.minimum(G,mix(G,-13,ss(30,60,D5b)*ss(0,-4,fdd))),G)
FLOOD=-7.
# ---- the loop: an old ramp climbing round a drowned hollow ----
cx,cy=-200,850;R8=np.hypot(gx-cx,gy-cy);A8=np.degrees(np.arctan2(gy-cy,gx-cx));s8=(-75-A8)%360   # 0 at tee, 190 at green
z8=np.interp(s8,[0,30,60,110,150,190,215,250,330,345,360],[2,1.5,2.5,5.5,9,13,13.5,9,3,2,2])+2
bank=.055*(R8-115)*ss(20,50,s8)*ss(186,165,s8);top=z8+np.clip(bank,-1.6,1.6)
inn=ss(82,87,R8);out=ss(152,141,R8)*1.;E8=mix(-4.5,top,inn);E8=np.where(R8>141,mix(S,top,ss(168,141,R8)),E8);E8=np.where(R8<82,np.minimum(-8,-4.5-.15*(82-R8)),E8)
isle=ss(17,11,R8+rag2);E8=np.where(R8<24,mix(E8,-1.5,isle),E8);G=np.where((R8<170)&(~gor|(R8<135)),mix(np.where(gor,G,S),E8,np.where(gor,ss(135,131,R8),ss(170,160,R8))),G);POND8=-4.
# ---- the rail yard and the old ground (9) ----
GU,_,_=pline(spl([(192,1215),(206,1150),(219,1100),(229,1064)],40)[::4]);gul=GU-16.5;trench(gul,-14.6+noise(61,14,2)*.9,3.)   # a buried creek comes up here, and goes back in its pipe
yard=box(-30,292,1044,1134);BLV=.030*np.clip(1088-gy,-26,26)*ss(-5,40,gx)*ss(200,170,gx)*(abs(gy-1088)<44);G=np.where(gul>0,G-BLV,G)
cs=(352,1089);u=(gx-cs[0])/62.;v=(gy-cs[1])/50.;q=(np.abs(u)**2.6+np.abs(v)**2.6)**(1/2.6);ang=np.degrees(np.arctan2(gy-cs[1],gx-cs[0]));gap=ss(150,163,abs(ang)+rag2*2.2)
dq=(q-1)*54;st=np.where(dq<0,-2.5,np.floor(np.clip(dq,0,40)/3.2)*2.45+0.2);st=np.where(dq>41,np.nan,st)
z9=np.where(dq<0,-2.5,mix(st,-2.5,gap));z9=np.where(np.isnan(st),np.nan,z9);col=np.clip(noise(63,38,2)*22-6,0,12)*(dq>16);z9=np.where(z9>5,z9-np.floor(col/2)*2,z9)
ram=mix(2.2,-2.8,ss(250,302,gx));G=np.where((gap>0)&(gx<306)&(gx>240)&(gul>1.5)&(abs(gy-1088)<44),mix(G,ram,ss(44,34,abs(gy-1088))),G)
ok=~np.isnan(z9)&((gap<.5)|(gx>298));G=np.where(ok,z9,G)
# ---- mown shapes, half-metre grid ----
Q=2;WW,HQ=W*Q,Hh*Q
def dt(polys):
    m=np.zeros((HQ,WW),np.uint8)
    for p in polys: cv2.fillPoly(m,[np.int32(np.round((np.array(p)-[X0,Y0])*Q*16))],1,cv2.LINE_8,4)
    d=cv2.distanceTransform(1-m,cv2.DIST_L2,5)-cv2.distanceTransform(m,cv2.DIST_L2,5);return cv2.GaussianBlur(d/Q,(0,0),1.6)
def ell(c):
    x,y,a,b,r=c;t=np.linspace(0,2*np.pi,48);return np.c_[x+a*np.cos(t)*np.cos(r)-b*np.sin(t)*np.sin(r),y+a*np.cos(t)*np.sin(r)+b*np.sin(t)*np.cos(r)]
def ribbon(rows):
    r=np.array(rows,float);n=60;p=spl(r[:,:2],n);d=np.r_[0,np.cumsum(np.hypot(*np.diff(r[:,:2],axis=0).T))];d/=d[-1];t=np.linspace(0,1,n);l=np.interp(t,d,r[:,2]);rr=np.interp(t,d,r[:,3]);g=np.gradient(p,axis=0);g/=np.hypot(*g.T)[:,None];nn=np.c_[-g[:,1],g[:,0]]
    a=np.arctan2(-g[0,1],-g[0,0]);
    cap=lambda c,g0,l,r,s:[c+s*g0*np.sin(t)*(l+r)/2+np.r_[-g0[1],g0[0]]*((l-r)/2+np.cos(t)*(l+r)/2) for t in np.linspace(0,np.pi,14)]
    return np.r_[p+nn*l[:,None],cap(p[-1],g[-1],l[-1],rr[-1],1),(p-nn*rr[:,None])[::-1],cap(p[0],g[0],l[0],rr[0],-1)[::-1]]
def rect(c,hx,hy,a):
    ca,sa=np.cos(a),np.sin(a);return np.array([[c[0]+x*ca-y*sa,c[1]+x*sa+y*ca] for x,y in[(-hx,-hy),(hx,-hy),(hx,hy),(-hx,hy)]])
def Dsamp(A,x,y): return map_coordinates(A,[np.atleast_1d(np.asarray(y,float)-Y0),np.atleast_1d(np.asarray(x,float)-X0)],order=1,mode='nearest')
# each green, its surface and the sand beside it: greens.json, drawn by tools/greens/greens.py
sys.path.insert(0,'../../greens');import greens as GRN
GD=GRN.load('greens.json');GQ={}
for h in H:
    if h['n'] not in GD: continue
    q=GD[h['n']];A_=None if q.get('g') and q.get('keep') else dt([ell(c) for c in h['green']])[::Q,::Q]
    q=GQ[h['n']]=GRN.Green(q,own=lambda x,y:Dsamp(A_,np.ravel(x),np.ravel(y)).reshape(np.shape(x)),seed=h['n']);h['gs']=GRN.polys(q)
    if not q.q.get('keep'): h['bk']=[b for b in h['bk'] if min(float(Dsamp(A_,c[0],c[1])[0])-max(c[2],c[3]) for c in b)>14]
fp=[ribbon(f) for h in H for f in h['fw']];gp=[p for h in H for p in ([GRN.edge(GQ[h['n']])] if h['n'] in GQ else [ell(c) for c in h['green']])];tp=[rect(t,4.6,3.6,b) for h in H for t,b in zip(h['tees'],h['tb'])]
bp=[ell(c) for h in H for g_ in h['bk'] for c in g_]+[b for h in H for b in h.get('gs',[])];wells=[rect(w[:2],w[2]/2,w[3]/2,.27 if w[1]>560 else .08) for w in H[3]['wells']]
F=np.minimum(dt(fp),dt(tp)+0.);FG=dt(gp);B=dt(bp);WL=dt(wells);BA=np.minimum(B,WL);F1,FG1,B1,TP=F[::Q,::Q],FG[::Q,::Q],B[::Q,::Q],dt(tp)[::Q,::Q]
# ground under the play: heaves eased, greens given one plane and one shoulder, sand cut in
soft=GF(G,7);w=ss(6,-3,F1)*(abs(soft-G)<2.2);G=mix(G,mix(G,soft,.8)+noise(71,42,2)*.35,w)
DECKG={7}
for h in H:
    if h['n'] in(6,7): continue
    x,y=h['green'][0][:2];z=float(np.median(G[int(y-Y0)-5:int(y-Y0)+6,int(x-X0)-5:int(x-X0)+6]));q=GQ[h['n']];pl=z+.3+q.z(gx,gy);m=np.maximum(ss(9,-1,FG1),ss(6,2,q.sdb(gx,gy))*(FG1<16))*(np.hypot(gx-x,gy-y)<48);G=mix(G,pl,m)
for h in H:
    for i,(t,b) in enumerate(zip(h['tees'],h['tb'])):
        if h['n']==7 and i<2 or h['n']==9 or (h['n'] in(1,4) and i==0): continue
        d,_,_=rbox(t,4.6,3.6,b)
        if d.min()<50: up=3.6 if h['n']==8 and i==0 else .5;z=float(np.median(G[(d<2)]))+up;m=ss(3.2+up*1.6,.2,d);G=mix(G,z,m)
G-=1.25*ss(.1,-2.4,B1)*(BA[::Q,::Q]>-90);G+=.5*np.exp(-((B1-.5)/.9)**2)
# the last of the fairway before the creek on the 9th runs out level: no lip between the ball and the green
v9=((gul>1.2)&(gx>120)&(gx<230)&(gy>1050)&(gy<1130)).astype(np.float32);w9=ss(30,22,abs(gy-1088))*ss(150,166,gx)*(gx<205)*v9;G=mix(G,GF(np.nan_to_num(G)*v9,9)/np.maximum(GF(v9,9),1e-3),w9)
# ---- decks: things that lie across the gaps. each is an axis, a half width, a height along it ----
gz=lambda x,y:float(Dsamp(G,x,y)[0])
DK=[dict(k='ramp',P=[(-44,890),(104,890)],hw=13,z=[(0,25.5),(148,26.5)],t=2.2),
    dict(k='tower',P=[(1024,722),(1014,684),(1005,650),(995,610),(984,556),(980,510),(977,470),(972,436)],hw=25,z=[(0,8.),(60,9.),(112,8.2),(165,1.6),(180,1.6),(230,7.),(292,9.5)],t=19),
    dict(k='bridgeS',P=[(60,430),(60,562)],hw=17,z=[(0,2.),(40,9.),(132,12.5)],t=2.6),dict(k='orphan',P=[(112,588),(112,618)],hw=12,z=[(0,9.),(28,9.6)],t=2.6),
    dict(k='bridgeN',P=[(60,697),(60,850)],hw=20,z=[(0,9),(45,9.6),(100,6),(153,3)],t=2.6),dict(k='lower',P=[(60,660),(60,715)],hw=24,z=[(0,-3.6),(55,-1.4)],t=1.6),
    dict(k='roofT',P=[(1080,872),(1044,872)],hw=15,z=[(0,14.),(36,14.4)],t=20),dict(k='over',P=[(-318,1048),(-142,1071)],hw=13,z=[(0,29.),(178,30.)],t=2.4),
    dict(k='slab',P=[(-126,1066),(-84,1071)],hw=14,z=[(0,9.2),(42,8.4)],t=2.4),
    dict(k='roofA',P=[(392,219),(283,184)],hw=27,z=[(0,1.2),(60,2.2),(114,5.2)],t=18),dict(k='roofB',P=[(276,152),(216,133)],hw=23,z=[(0,5.6),(63,7.4)],t=22),
    dict(k='roofG',P=[(121,160),(181,169)],hw=28,z=[(0,6.6),(61,6.8)],t=22)]
G+=.026*np.clip(gy-284,-20,24)*ss(440,410,gx)*ss(150,190,gx)*ss(262,268,gy)*(gy<330)*(hp<S)
rp=(abs(gx-116)<21)&(gy>176)&(gy<236);G=np.where(rp,mix(G,6.4,ss(232,194,gy)*ss(21,15,abs(gx-116))),G)
DT=np.full((Hh,W),np.nan,np.float32);DE=np.full((Hh,W),1e3,np.float32);DS=np.full((Hh,W),np.nan,np.float32)
for d in DK:
    P=np.array(d['P'],float);D_,T_,SD_=pline(P);L=np.hypot(*np.diff(P,axis=0).T).sum();u0=(P[1]-P[0])/np.hypot(*(P[1]-P[0]));u1=(P[-1]-P[-2])/np.hypot(*(P[-1]-P[-2]))
    before=(gx-P[0][0])*u0[0]+(gy-P[0][1])*u0[1];after=(gx-P[-1][0])*u1[0]+(gy-P[-1][1])*u1[1];inside=(D_<=d['hw'])&(before>=-.01)&(after<=.01)
    zz=np.interp(T_,*np.array(d['z']).T);n_=noise(80+len(d['k']),22,2);
    if d['k']=='tower': zz=zz+.045*np.clip(SD_,-20,20)*np.sin(T_/70+.6)+n_*.45-1.*ss(1.2,-.6,WL[::Q,::Q])*1.6
    if d['k'] in('roofA','roofB','roofG'): zz=zz+.022*SD_+n_*.5-1.1*ss(.1,-2.2,B1)
    if d['k']=='roofG':
        q=GQ[6];zz=mix(zz,7.2+q.z(gx,gy),np.maximum(ss(12,0,FG1),ss(6,2,q.sdb(gx,gy))))-1.1*ss(.1,-2.2,B1)
    if d['k']=='bridgeN':
        x,y=60,722;al=gy-y;ac=gx-x;zz=mix(zz,9.4+.018*al+.012*ac+.5*ss(3,10,al),ss(12,0,FG1))
    DTg=G-zz
    edge=np.minimum(d['hw']-D_,np.minimum(before,-after));kerb=(DTg<-1.2)*.9*ss(2.0,1.2,d['hw']-D_)*(d['k'] not in('lower',));
    pads=ss(3,.2,TP)
    zz=zz+kerb*(pads<.5)+.35*pads
    better=inside&~(zz<np.nan_to_num(DT,nan=-99));DT=np.where(better,zz,DT);DS=np.where(better,len(d['k'])*0+DK.index(d),DS);d['L']=float(L)
UND=~np.isnan(DT)&(DT-G>2.5)   # ground hidden under a deck
G=np.where(~np.isnan(DT)&(DT-G<=2.5)&(DT-G>-3),np.minimum(G,DT-.6),G)
WZ=np.full((Hh,W),np.nan,np.float32);WZ[(G<wat)&(RIV<30)]=wat;WZ[(G<FLOOD)&(fdd<4)&(gy<275)&(gx>10)&(gx<480)]=FLOOD;WZ[(G<POND8)&(R8<92)]=POND8;WZ[(G<-13.6)&(gul<2)&(gy>1040)]=-13.6
G=G.astype(np.float32)
TOP=np.where(np.isnan(DT),G,DT)
surf=np.zeros((Hh,W),np.uint8);surf[np.minimum(F1-5.4,FG1-6.4)<0]=1;surf[F1<0]=2;surf[FG1<0]=3;surf[BA[::Q,::Q]<0]=4;surf[~np.isnan(WZ)&np.isnan(DT)]=5
if __name__=='__main__':
    G.tofile('data/G.f32');np.nan_to_num(DT,nan=-999).astype(np.float32).tofile('data/D.f32');surf.tofile('data/surf.u8')
    np.savez('data/land.npz',G=G,DT=DT,DS=DS,UND=UND,WZ=WZ,S=S.astype(np.float32),RIV=rr.astype(np.float32),fdd=fdd.astype(np.float32),F=F1,FG=FG1,hp=hp.astype(np.float32),R8=R8,dq=dq.astype(np.float32),yard=yard,d3=d3)
    enc=lambda d:np.uint8(np.clip(.5-d/16,0,1)*255+.5);cv2.imwrite('data/mask.png',np.dstack([enc(BA),enc(FG),enc(F)]))
    json.dump(dict(map=[X0,Y0,W,Hh],decks=DK,water=[wat,FLOOD,POND8,-13.6]),open('data/geo.json','w'));json.dump(H,open('data/holes2.json','w'));GRN.save('data/greens.json',GQ)
    # quick look
    Z=TOP;gxz=np.gradient(Z,axis=1);gyz=np.gradient(Z,axis=0);sh=np.clip(.62+.5*(gxz*.7-gyz*-.7)/np.sqrt(1+gxz**2+gyz**2),.15,1.2);c=np.interp(Z,[-37,-20,-8,0,10,34],[60,90,120,165,195,240])
    im=np.dstack([c*.9,c,c*.95])*sh[...,None];im[surf==5]=(150,120,60);im[surf==1]=im[surf==1]*.4+np.array((30,80,50));im[surf==2]=np.array((60,170,90))*sh[surf==2][:,None];im[surf==3]=(120,230,160);im[surf==4]=(170,215,235)
    im=np.uint8(np.clip(im,0,255))[::-1].copy()
    for h in H:
        for L,cc in((h['line'],(255,255,255)),(h['bold'],(40,200,255))):
            if L: cv2.polylines(im,[np.int32([[x-X0,Hh-1-(y-Y0)] for x,y in L])],False,cc,2,cv2.LINE_AA)
        x,y=h['tees'][0];cv2.putText(im,str(h['n']),(int(x-X0)-8,int(Hh-1-(y-Y0))-8),0,1.1,(0,0,255),3)
    cv2.imwrite('out/land.png',im)
    for h in H: print(h['n'],[round(float(Dsamp(TOP,*p)[0]),1) for p in h['line'][::(1 if len(h['line'])<9 else 5)]])
