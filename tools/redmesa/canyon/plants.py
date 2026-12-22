# what grows and lies about: scrub, grass at the edge of the mown ground, cottonwoods along the river, stones.
# Big stones near the play are solid for the ball (a boulder rock on that hole); nothing stands in a tee's way.
r2_=np.random.RandomState(3);PROPS={}
Zg=lambda x,y:ground(np.asarray(x,np.float32).reshape(-1,1),np.asarray(y,np.float32).reshape(-1,1)).ravel()
def pick(n,x0,x1,y0,y1): return r2_.uniform(x0,x1,n).astype(np.float32),r2_.uniform(y0,y1,n).astype(np.float32)
def edge(x,y): return np.min([np.abs(samp(A_,x,y)) for A_ in(dC,dBE,dP,dM,dFin)]+[np.abs(knA(x,y)),np.abs(knB(x,y)),np.abs(spd(x,y))],0)
TEE=np.array([t[:2] for h in H for t in h['tees']]);KTT=cKDTree(TEE);ALL=np.concatenate([dline(h) for h in H]);KA=cKDTree(ALL)
LANES=[(np.array(t[:2]),np.array(p)) for h in H for t in h['tees'] for p in [h['line'][1]]+([h['bold'][1]] if h.get('bold') else [])+[q['at'] for q in h['targets'][:2]]]
def lane(x,y,w=5.):   # in front of a tee, on the way to something it plays to
    m=np.zeros(len(x),bool)
    for a,b in LANES: u=(b-a)/np.hypot(*(b-a));s=(x-a[0])*u[0]+(y-a[1])*u[1];d=np.abs(-(x-a[0])*u[1]+(y-a[1])*u[0]);m|=(s>-4)&(s<130)&(d<w+.03*s)
    return m
sl9=lambda x,y:(np.abs(x-770)<80)&(np.abs(y-196)<125)&(slide(x,y)[1]<4)
x,y=pick(130000,420,2010,-60,1520);t=samp(turf,x,y);dh=KA.query(np.c_[x,y])[0];ok=(t>2.2)&(edge(x,y)>2.6)&(samp(dM,x,y)<0)&(samp(dFin,x,y)<0)&(fbm(x/20+9,y/20,2)>r2_.uniform(.36,.68,len(x)))&(r2_.rand(len(x))<np.where(dh<110,.55,.10))&(samp(dR,x,y)>16)&(KTT.query(np.c_[x,y])[0]>9)&(samp(dW,x,y)>1)&(samp(dB,x,y)>1)&~lane(x,y,3)&~sl9(x,y)
x=x[ok];y=y[ok];SH=np.c_[x,y,Zg(x,y)-.05,r2_.uniform(.6,1.55,len(x)),r2_.uniform(0,6.28,len(x)),r2_.randint(0,8,len(x))]
x,y=pick(120000,-100,2400,-380,1900);q=samp(dR,x,y);t=samp(turf,x,y);dh=KA.query(np.c_[x,y])[0];ok=(samp(dC,x,y)>9)&(q>13.5)&(q<30)&(t>8)&(fbm(x/26+2,y/26,2)>.47)&(dh>24)&(edge(x,y)>8)&~lane(x,y,14)&~((np.abs(x-760)<110)&(np.abs(y-196)<90));x=x[ok][:3000];y=y[ok][:3000]
TR=np.c_[x,y,Zg(x,y)-.2,r2_.uniform(3,8.5,len(x)),r2_.uniform(0,6.28,len(x)),r2_.randint(0,8,len(x))]
x,y=pick(130000,420,2010,-60,1520);t=samp(turf,x,y);dh=KA.query(np.c_[x,y])[0];dc=samp(dC,x,y);foot=((dc>5)&(dc<30))|((samp(dBE,x,y)>2)&(samp(dBE,x,y)<16)&(dc<0))|((samp(dFin,x,y)<0)&(samp(dFin,x,y)>-11))|((samp(dM,x,y)<-1)&(samp(dM,x,y)>-18));slb=(np.abs(x-770)<90)&(np.abs(y-196)<110)&(slide(x,y)[1]>6)&(slide(x,y)[1]<40)
ok=(t>1.8)&(edge(x,y)>1.4)&(samp(dM,x,y)<-1)&(samp(dFin,x,y)<-1)&(samp(dR,x,y)>np.where(slb,0,14))&(r2_.rand(len(x))<np.where(slb,.9,np.where(foot,.26,np.where(dh<100,.03,.01))))&(KTT.query(np.c_[x,y])[0]>11)&(samp(dW,x,y)>1.5)&(samp(dB,x,y)>1.5)&~lane(x,y)
x=x[ok];y=y[ok];ft=(foot|slb)[ok];z=Zg(x,y);s=np.where(ft,.9+3.8*r2_.rand(len(x))**2.3,.4+1.7*r2_.rand(len(x))**2.5);s=np.minimum(s,.6+t[ok]*.35)
RK=np.c_[x,y,z-.2*s,s,r2_.uniform(0,6.28,len(x)),r2_.randint(0,4,len(x))]
x,y=pick(1500000,440,1995,0,1500);t=samp(turf,x,y);ok=(t>-1.2)&(t<8)&(r2_.rand(len(x))>np.clip(t/8,0,1))&(edge(x,y)>1.4)&(samp(dR,x,y)>13)&(samp(dW,x,y)>.4)&(samp(dB,x,y)>.4);x=x[ok];y=y[ok];x=x[:52000];y=y[:52000]
TF=np.c_[x,y,Zg(x,y)-.02,r2_.uniform(.55,1.25,len(x)),r2_.uniform(0,6.28,len(x)),r2_.randint(0,4,len(x))]
for h,o in zip(H,OUTH):
    n=h['n'];d=lambda A_:KT[n].query(A_[:,:2])[0];q={}
    for nm,A_,lim,far in(('shrub',SH,95,300),('tree',TR,900,900),('rock',RK,95,330),('tuft',TF,62,62)):
        k=d(A_);keep=(k<lim)|((k<far)&(np.arange(len(A_))%3==0)&(A_[:,3]>(1.0 if nm=='shrub' else 1.6)));q[nm]=A_[keep]
    PROPS[n]=q;L=FR[n][0];base=FR[n][3];b=q['rock'];b=b[(b[:,3]>1.15)&(d(b)<85)]
    F=o['field'];
    for v in b:
        x_,z_=L(v[0],v[1]);
        if n in RIMONLY and samp(dC,v[0],v[1])>0 and not(n==9 and slide(np.array([v[0]]),np.array([v[1]]))[1][0]<3): continue
        o['rocks'].append(dict(type='boulder',x=round(float(x_),1),z=round(float(z_),1),y=round(float(v[2]-base),2),r=round(float(v[3]*.62),2),h=round(float(v[3]*.95),2),rot=round(float(v[4]),2),pe=2.6,draw=False))
    say('plants',n,{k:len(v) for k,v in q.items()},'solid',len(o['rocks']))
