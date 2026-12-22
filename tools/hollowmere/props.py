exec(open('land.py').read())
A=np.load('data/A.npy');VS=2.;VX0,VY0,VZ0=-100.,20.,-14.
def vat(x,y,z,o=1): return map_coordinates(A,[(np.asarray(z)-VZ0)/VS,(np.asarray(y)-VY0)/VS,(np.asarray(x)-VX0)/VS],order=o,mode='nearest')
Z=np.load('data/land.npz');TF=Z['TF'];r=np.random.RandomState(4);out={}
FL=np.fromfile('data/flu.f16',np.float16).reshape(*json.load(open('data/geo.json'))['flu']['n'][::-1],4)[...,2].astype(np.float32)
lit=lambda x,y,z:map_coordinates(FL,[(z-VZ0)/8,(y-Y0)/8,(x-X0)/8],order=1,mode='nearest')
rn=lambda v:[round(float(q),2) for q in v]
al=np.concatenate([np.array(a)+(np.array(b)-np.array(a))*np.linspace(0,1,60)[:,None] for h in H for P in (h['line'],h['bold'] or h['line']) for a,b in zip(P[:-1],P[1:])]);lev=np.concatenate([[1. if h['lev']=='S' else 0.]*60 for h in H for P in (h['line'],h['bold'] or h['line']) for a,b in zip(P[:-1],P[1:])])
from scipy.spatial import cKDTree;KL=cKDTree(al[lev<.5]);KS=cKDTree(al[lev>.5])
tees=np.array([t for h in H for t in h['tees']]);KT=cKDTree(tees)
tree=[];fern=[]
# where daylight reaches, things grow: trees on the cone, round the shafts, in the valley; ferns past them
x=r.uniform(-90,1800,260000);y=r.uniform(30,1130,260000);z=samp(G,x,y);air=(vat(x,y,z+4)>1.5)&(vat(x,y,z-2)<1.2);x,y,z=x[air],y[air],z[air];t=samp(TF,x,y);L=lit(x,y,z+4);dk=samp(WAT,x,y)>z-.05;gr=np.hypot(np.gradient(G)[0],np.gradient(G)[1]);sl=samp(gr.astype(np.float32),x,y);dT=KT.query(np.c_[x,y])[0];dl=KL.query(np.c_[x,y])[0];geo=np.hypot(x-466,y-848)<60
stair=(x>985)&(x<1250)&(y>820)
ok=(t>3.5)&(L>.30)&~dk&(sl<1.3)&(dT>9)&~geo&(r.rand(len(x))<np.clip((L-.25)*1.0,0,.5)*np.clip(t/12,.12,1)*np.where((np.hypot(x-850,y-642)<95)|(np.hypot(x-1650,y-245)<110)|(np.hypot(x-1338,y-728)<85),1.6,.45))&~stair&((dl>14)|(x>230))
for a,b,c,q,li,d in zip(x[ok],y[ok],z[ok],t[ok],L[ok],dl[ok]):
    h=(1.6+3.2*r.rand()**2+ (6.5*r.rand()**2 if q>13 and d>24 else 0))*(1 if q>7 else .6);k=r.randint(0,8);tree.append(rn([a,b,c-.2,r.uniform(0,6.28),h*1.0,h,k,0]))
ok=(t>-.9)&(t<16)&(L>.10)&~dk&(sl<1.6)&(dT>7)&~geo&(r.rand(len(x))<np.clip(L*1.5,0,.8)*np.where((np.hypot(x-850,y-642)<95)|(x>1200),1.3,.62))&~stair
for a,b,c in zip(x[ok],y[ok],z[ok]): h=r.uniform(.5,1.25);fern.append(rn([a,b,c-.05,r.uniform(0,6.28),h*1.5,h,r.randint(0,4),0]))
# margin close to turf, thick
x=r.uniform(-90,1800,1800000);y=r.uniform(30,1130,1800000);t=samp(TF,x,y);m=(t>-.6)&(t<6)&(fbm(x/7+3,y/7,2)>.52)&(KT.query(np.c_[x,y])[0]>6);x,y,t=x[m],y[m],t[m];z=samp(G,x,y);L=lit(x,y,z+4);m=(vat(x,y,z+4)>1.5)&(L>.05)&(samp(WAT,x,y)<z)&(np.hypot(x-466,y-848)>40)&(r.rand(len(x))<.75)&(samp(BEACH,x,y)>1.5)
for a,b,c in zip(x[m][:26000],y[m][:26000],z[m][:26000]): h=r.uniform(.35,.8);fern.append(rn([a,b,c-.04,r.uniform(0,6.28),h*1.6,h,r.randint(0,4),0]))
# the jungle on top
x=r.uniform(-90,1810,150000);y=r.uniform(30,1130,150000);z=samp(FS,x,y);t=samp(turfS,x,y);d=KS.query(np.c_[x,y])[0];rim=np.hypot(x-1338,y-650)<330;m=(vat(x,y,z-3)<-.4)&(t>4)&(d>27)&(r.rand(len(x))<np.where(rim,.62,.22))&(KT.query(np.c_[x,y])[0]>10)
for a,b,c,q,e in zip(x[m],y[m],z[m],t[m],d[m]):
    h=1.5+2.5*r.rand() if (q<12 or e<36) else 4+9*r.rand()**1.4;tree.append(rn([a,b,c-.3,r.uniform(0,6.28),h*1.15,h,r.randint(0,8),0]))
x=r.uniform(1100,1500,300000);y=r.uniform(560,830,300000);t=samp(turfS,x,y);m=(t>-.5)&(t<9)&(fbm(x/7+3,y/7,2)>.5)&(np.hypot(x-1344,y-802)>20);x,y=x[m],y[m];z=samp(FS,x,y);m=(vat(x,y,z-2.5)<-.3)&(KT.query(np.c_[x,y])[0]>6)
for a,b,c in zip(x[m][:9000],y[m][:9000],z[m][:9000]): h=r.uniform(.4,.95);fern.append(rn([a,b,c-.04,r.uniform(0,6.28),h*1.6,h,r.randint(0,4),0]))
# vines off every lip that sees the sky
vine=[]
def ceil_at(x,y,z0):
    for z in np.arange(z0,190,1.):
        if vat([x],[y],[z])[0]<0: return z
def ring(cx,cy,R0,R1,z0,n,lo,hi):
    for _ in range(int(n*1.5)):
        a=r.uniform(0,6.28);q=r.uniform(R0,R1);x=cx+np.cos(a)*q;y=cy+np.sin(a)*q;z=ceil_at(x,y,z0)
        if z is None or z>185: continue
        l=r.uniform(lo,hi);w=r.uniform(2.2,4.4);vine.append(rn([x,y,z-l+.8,r.uniform(0,6.28),w,l,0,0]))
ring(822,610,48,66,100,70,8,34);ring(696,454,20,30,100,40,6,22);ring(1338,728,60,80,34,150,8,30);ring(1342,524,54,72,34,130,8,30);ring(1650,245,76,96,30,160,8,34);ring(450,829,8,16,118,14,5,14)
for t in np.linspace(0,1,70): px=965+168*t;py=784+85*t;a=r.uniform(-1,1);ring(px,py,11,20,84,2,6,22)
ring(212,540,20,80,120,150,8,26)
# falls: the swallowed creek comes out of the wall; one into each hole in the roof
fall=[]
def F(x,y,zt,zb,w,a): fall.append(rn([x,y,zb,a,w,zt-zb,w,0]))
def wallhit(cx,cy,a,z,r0=20):
    for q in np.arange(r0,140,1.):
        if vat([cx+np.cos(a)*q],[cy+np.sin(a)*q],[z])[0]<0: return q
for cx,cy,a,zt,zb,w in((1338,728,2.55,78,0,14),(1650,245,1.05,72,0,16),(1650,245,.55,72,0,7),(820,555,2.62,84,8,17),(1342,524,3.4,76,0,5)):
    q=min((wallhit(cx,cy,a,zz_,30) or 99) for zz_ in np.arange(zb+6 if cx!=820 else 40,zt-4,5.))-2.5;xx=cx+np.cos(a)*q;yy=cy+np.sin(a)*q;F(xx,yy,zt,min(zb,float(samp(G,xx,yy))) if cx!=820 else zb,w,a+1.57)
F(320,509,69,30,6,.3)
# the geode
cr=[];n=9000;gc=np.array([466,848,99.])
for i in range(n):
    u=r.normal(size=3);u/=np.linalg.norm(u);q=None
    for s in np.arange(28,68,.7):
        p=gc+u*s
        if vat([p[0]],[p[1]],[p[2]])[0]<.1: q=s;break
    if q is None or q>53.5: continue
    p=gc+u*(q+1.0);g=float(samp(G,p[0],p[1]))
    if p[2]<g+1.0 or float(samp(TF,p[0],p[1]))<1.2 and p[2]<g+4: continue
    d=-u+r.normal(size=3)*.34;d/=np.linalg.norm(d);l=1.2+2.6*r.rand()+(r.rand()**5)*9;cr.append(rn([*p,l*r.uniform(.13,.22),*(d*l),r.rand()]))
for i in range(700):   # a skirt of points round the floor
    a=r.uniform(0,6.28);q=r.uniform(27,41);x=466+np.cos(a)*q;y=848+np.sin(a)*q
    if float(samp(TF,x,y))<1.5 or vat([x],[y],[float(samp(G,x,y))+2])[0]<.3: continue
    d=np.array([np.cos(a)*.1,np.sin(a)*.1,1])+r.normal(size=3)*.3;d/=np.linalg.norm(d);l=.8+1.8*r.rand()+(r.rand()**4)*4;cr.append(rn([x,y,float(samp(G,x,y))-.3,l*r.uniform(.14,.22),*(d*l),r.rand()]))
# fallen blocks at the foot of the walls
rock=[];x=r.uniform(150,1740,120000);y=r.uniform(40,1050,120000);z=samp(G,x,y);w=vat(x,y,z+5);t=samp(TF,x,y);dT=KT.query(np.c_[x,y])[0];m=(w>-.5)&(w<9)&(t>3.5)&(vat(x,y,z+8)>1)&(samp(WAT,x,y)<z+.2)&(r.rand(len(x))<.10)&(dT>10)&(np.hypot(x-466,y-848)>54)&(KL.query(np.c_[x,y])[0]>13)|(KL.query(np.c_[x,y])[0]>15)&((t>5)&(w>9)&(r.rand(len(x))<.012)&(samp(WAT,x,y)<z)&(vat(x,y,z+4)>1)&(dT>14)&~((x>985)&(x<1250)&(y>820)))
for a,b,c,q in zip(x[m],y[m],z[m],t[m]): s=min(.7+4.2*r.rand()**2.6,.5+q*.3);rock.append(rn([a,b,c-.15*s,r.uniform(0,6.28),s,s,0,0]))
flag=[]
for h in H:
    g=h['green'][0];zz=float(samp(FS if h['lev']=='S' else G,g[0],g[1]));flag.append(rn([g[0],g[1],zz,.4,1.35,1.35,0,0]))
out=dict(tree=tree,fern=fern,vine=vine,fall=fall,crystal=cr,rock=rock,flag=flag);json.dump(out,open('data/props.json','w'),separators=(',',':'));print({k:len(v) for k,v in out.items()})
