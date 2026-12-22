exec(open('land.py').read())
R=np.random.RandomState(9);T={}
AX=np.concatenate([np.array([np.array(a[:2])+(np.array(b[:2])-np.array(a[:2]))*t for t in np.linspace(0,1,40)]) for h in H for L in ([h['line']]+([h['bold']] if h['bold'] else [])) for a,b in zip(L,L[1:])])
from scipy.spatial import cKDTree;AX=np.concatenate([AX,np.array([t[:2] for h in H for t in h['tees']],float)]);KTR=cKDTree(AX)
HC=(98,-278);ST=(-207.5,-168.5)
low=samp
def slope(x,y): return np.hypot(samp(HM,x+2,y)-samp(HM,x-2,y),samp(HM,x,y+2)-samp(HM,x,y-2))/4
TV=[(np.array(t[:2],float),np.array(U(t[:2],L[1]))) for h in H if h['n']!=2 for t in h['tees'] for L in ([h['line']]+([h['bold']] if h['bold'] else []))]
BACK={tuple(np.array(t[:2],float)) for h in H for t in(h['tees'] if h['n']==8 else [h['tee']])}
def front(x,y,w0=9,l=150):
    m=np.zeros(len(x),bool)
    for a,u in TV:
        if l>200 and tuple(a) not in BACK: continue
        s=(x-a[0])*u[0]+(y-a[1])*u[1];o=np.abs(-(x-a[0])*u[1]+(y-a[1])*u[0]);m|=(s>-14)&(s<l)&(o<w0+s*.10)
    return m
# giants: a jittered grid on the shoulder, out of every line, off the king and its landing place
g=25;xx,yy=np.meshgrid(np.arange(X0+8,X1-8,g),np.arange(Y0+8,Y1-8,g));x=(xx+R.uniform(-9,9,xx.shape)).ravel();y=(yy+R.uniform(-9,9,xx.shape)).ravel()
z=samp(HM,x,y);d=KTR.query(np.c_[x,y])[0];t=samp(turf,x,y);s,o=kso(x,y)
va=np.array([-592.,-206.]);vb=np.array([-256.,48.]);vl=np.hypot(*(vb-va));vu=(vb-va)/vl;vs=(x-va[0])*vu[0]+(y-va[1])*vu[1];vo=np.abs(-(x-va[0])*vu[1]+(y-va[1])*vu[0])
ok=~((vs>0)&(vs<vl)&(vo<12+vs*.10))&(z>36.5)&(d>np.where((x<-150)|(x>300),43,36))&(t>15)&(slope(x,y)<.5)&~((s>-75)&(s<KL+75)&(np.abs(o)<92))&(np.hypot(x-HC[0],y-HC[1])>74)&(np.hypot(x-ST[0],y-ST[1])>44)&(np.hypot(x+314,y-60)>88)&(np.hypot(x-60,y-560)>0)
x,y,z=x[ok],y[ok],z[ok];r=R.uniform(2.6,5.4,len(x));h=r*R.uniform(25,31,len(x))+22
T['giant']=[[round(float(v),2) for v in q]+[int(R.randint(0,3))] for q in zip(x,z-.6,-y,r,h,R.uniform(0,6.28,len(x)))]
# ordinary firs on the slopes and the old shores, for scale
x=R.uniform(X0+10,X1-10,90000);y=R.uniform(Y0+10,Y1-10,90000);z=samp(HM,x,y);d=KTR.query(np.c_[x,y])[0];t=samp(turf,x,y);sl=slope(x,y);dr=samp(dR,x,y);s,o=kso(x,y);uk=(s>-20)&(s<KL+20)&(np.abs(o)<48)
r5=np.hypot(x-C5[0],y-C5[1]);valley=(z<40)&(z>1.2)|(samp(dV,x,y)<110)&(y<-34)&(z>-10.5)
ok=valley&(d>27)&(t>7)&(sl<1.5)&(dr>17)&~uk&(np.hypot(x-66,y-302)>40)&(n2(x,y,42,3,2)>R.uniform(-.2,.55,len(x)))&(R.rand(len(x))<np.where(z>14,.5,.2));ok&=~((np.hypot(x+314,y-60)<80))&~front(x,y,20,260)
x,y,z=x[ok][:2600],y[ok][:2600],z[ok][:2600];h=R.uniform(9,30,len(x))*np.where(z>15,1.25,.8)
T['fir']=[[round(float(v),2) for v in q]+[int(R.randint(0,3))] for q in zip(x,z-.3,-y,h,R.uniform(0,6.28,len(x)))]
# far forest, over hills that climb away
a=R.uniform(0,2*np.pi,9000);q=np.sqrt(R.uniform(760**2,2700**2,9000));x=20+np.cos(a)*q;y=-20+np.sin(a)*q;ok=(np.abs(x-20)>795)|(np.abs(y+20)>795);x,y,q=x[ok],y[ok],q[ok]
far=lambda x,y:44+ (lambda r:.085*np.clip(r-760,0,2200)+70*ss(900,2300,r)*(n2(x,y,520,2,3)+.35))(np.hypot(x-20,y+20))
T['far']=[[round(float(v),1) for v in q]+[int(R.randint(0,3))] for q in zip(x,far(x,y)-2,-y,R.uniform(95,165,len(x)),R.uniform(0,6.28,len(x)))]
fx=np.arange(-3000,3001,50.);FX,FY=np.meshgrid(fx,fx);FZ=far(FX,FY);ins=(FX>X0+20)&(FX<X1-20)&(FY>Y0+20)&(FY<Y1-20);FZ[ins]=-60;json.dump(dict(n=len(fx),z=np.round(FZ,1).ravel().tolist()),open('data/far.json','w'))
def scat(n,cond,s0,s1,k,mx,near=None):
    x=R.uniform(X0+20,X1-20,n);y=R.uniform(Y0+20,Y1-20,n)
    if near: i=R.randint(0,len(AX),n);x=AX[i,0]+R.normal(0,near,n);y=AX[i,1]+R.normal(0,near,n)
    z=samp(HM,x,y);ok=cond(x,y,z,samp(turf,x,y),slope(x,y),samp(dR,x,y));ok=ok&~front(x,y);x,y,z=x[ok][:mx],y[ok][:mx],z[ok][:mx];return [[round(float(v),2) for v in q]+[int(R.randint(0,k))] for q in zip(x,z-.06,-y,R.uniform(s0,s1,len(x)),R.uniform(0,6.28,len(x)))]
T['fern']=scat(240000,lambda x,y,z,t,sl,dr:(t>1.5)&(z>13.5)&(sl<1.1)&(n2(x,y,13,4,2)+.9*np.exp(-t/9)>R.uniform(-.1,.8,len(x))),1.5,3.6,4,34000,48)+scat(60000,lambda x,y,z,t,sl,dr:(t>1.5)&(z<13.5)&(z>-26)&(dr>13)&(y<-40)&(sl<1.3)&(n2(x,y,13,4,2)>.0),1.2,2.6,4,9000,48)
T['tuft']=scat(500000,lambda x,y,z,t,sl,dr:(t>-1.6)&(t<4)&(dr>11)&(np.hypot(x-66,y-302)>30),.35,.85,4,26000,30)
T['reed']=scat(200000,lambda x,y,z,t,sl,dr:(z>.05)&(z<1.6)&(t>2)&(y>-20)&(y<540)&(n2(x,y,24,2,2)>.05),.9,1.9,4,9000)
T['rock']=scat(160000,lambda x,y,z,t,sl,dr:(t>3)&(z<10)&(dr>5)&(dr<36)&(R.rand(len(x))<.10),.5,3.4,3,2300)+scat(80000,lambda x,y,z,t,sl,dr:(t>4)&(sl>.35)&(z<38)&(z>-27)&(R.rand(len(x))<.10),.6,3.2,3,1500)
# drowned trees in the lake
Q=[]
for _ in range(900):
    a=R.uniform(0,6.28);r=150*np.sqrt(R.rand());x=C5[0]+r*np.cos(a);y=C5[1]+r*np.sin(a)
    if Z(x,y)>-2 or np.hypot(x-66,y-302)<44 or KTR.query([x,y])[0]<(26 if y<330 else 14) or any(np.hypot(x-u[0],y+u[2])<17 for u in Q): continue
    Q.append([round(x,1),-7.,round(-y,1),round(R.uniform(1.0,3.0),2),round(R.uniform(12,46),1),round(R.uniform(-.09,.09),3)])
    if len(Q)>25: break
T['snag']=Q
# shade under the roof, and darkening in cracks and at the feet of walls
den=np.zeros((800,800),np.float32)
for q in T['giant']: i=int((-q[2]-Y0)/2);j=int((q[0]-X0)/2);cv2.circle(den,(j,i),13,1.,-1)
den=gaussian_filter(den,7);H2=HM[::2,::2];ao=np.clip(1-.030*np.clip(gaussian_filter(H2,3)-H2,0,99)-.017*np.clip(gaussian_filter(H2,14)-H2,0,99)-.35*np.clip(den,0,1),.22,1)
s,o=kso(GX[::2,::2],GY[::2,::2]);ao*=1-.5*np.exp(-(np.clip(np.abs(o)-30,0,99)/16)**2)*ss(-10,20,s)*ss(KL+15,KL-10,s)
np.round(ao*255).astype(np.uint8).tofile('data/ao.u8')
json.dump(T,open('data/props.json','w'),separators=(',',':'));json.dump(H,open('holes.json','w'));print({k:len(v) for k,v in T.items()})

rz=[float(WZ(samp(sV,[p[0]],[p[1]])[0])) for p in RIV]
json.dump(dict(riv=[[round(float(p[0]),2),round(z,2),round(float(-p[1]),2)] for p,z in zip(RIV,rz)]),open('data/river.json','w'))
print('lip at',CL[np.searchsorted(cl,lip)])
