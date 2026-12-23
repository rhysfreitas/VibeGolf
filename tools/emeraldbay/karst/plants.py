# the jungle on the rock and the tableland, palms behind the beaches, salt grass at the mown edge, stalactites under every
# roof: all of it once (PLANTS), then what one hole sees, near and far (pickplants).
def thin(P,r):   # keep points at least r apart, first come first served
    g={};o=[]
    for i,(p,q) in enumerate(zip(P,r)):
        k=(int(p[0]//6),int(p[1]//6));ok=True
        for a in(-1,0,1):
            for b in(-1,0,1):
                for j in g.get((k[0]+a,k[1]+b),()):
                    if (P[j]-p)[0]**2+(P[j]-p)[1]**2<(.5*(q+r[j]))**2 and abs(P[j][2]-p[2])<6: ok=False;break
                if not ok: break
            if not ok: break
        if ok: g.setdefault(k,[]).append(i);o.append(i)
    return np.array(o,int)
lines=np.concatenate([dens(l,8) for h in H for l in LN(h)]);KA=cKDTree(lines);TTz=[tt for h in H for tt in h['tz']];tees=cKDTree(np.array([tt[:2] for tt in TTz]))
def infront(q,wide=1.0,far=60):                          # in a tee's way
    m=np.zeros(len(q),bool)
    for a,b,c_,_ in TTz: dx=q[:,0]-a;dy=q[:,1]-b;r=np.hypot(dx,dy);w=np.arctan2(dy,dx)-c_;m|=(r<far)&(np.abs(np.arctan2(np.sin(w),np.cos(w)))<wide)
    return m
bn_=samp(N(17,97,2),P[:,0],P[:,1])
k=np.where((Nn[:,2]>.30)&(samp(SHD,P[:,0],P[:,1])>5)&(samp(NAIL,P[:,0],P[:,1])>4)&~((samp(BENCH,P[:,0],P[:,1])<1)&(P[:,2]<19)&(P[:,1]<349))&(samp(T5,P[:,0],P[:,1])>4)&(P[:,2]>7)&(tf>9)&((Nn[:,2]>.5)|(bn_>-.05)))[0];k=k[rs.permutation(len(k))[:170000]];p=P[k];up=Nn[k,2];tq=tf[k];r=np.where(up>.72,2.6+3.6*rs.rand(len(k))**1.6,rs.uniform(1.5,3.2,len(k)));r=np.minimum(r,1.6+tq*.22);o=thin(p,r*1.12);TA=[p[o]];TR_=[r[o]]
x=rs.uniform(X0+5,X1-5,120000);y=rs.uniform(Y0+5,Y1-5,120000);ok=(samp(m1,x,y)<-3)&(samp(hole,x,y)>3.5)&(samp(m2,x,y)>1)&(samp(turf,x,y)>9)&(samp(BENCH,x,y)>2)&((samp(WHEAD,x,y)>4)|((x>285)&(y>390)))&(samp(THEAD,x,y)>2)&(samp(EHEAD,x,y)>2)&(samp(T5,x,y)>2)&(samp(NAIL,x,y)>4)&(np.minimum(samp(T4,x,y),samp(T9,x,y))>1)&(KA.query(np.c_[x,y])[0]>np.where(samp(turf,x,y)<40,15,9))&(tees.query(np.c_[x,y])[0]>21)
x,y=x[ok],y[ok];z=samp(tp,x,y);tq=samp(turf,x,y);r=np.minimum(3.0+4.2*rs.rand(len(x))**1.5,1.5+tq*.17);p=np.c_[x,y,z];o=thin(p,r*1.16);TA.append(p[o]);TR_.append(r[o])
Pt=np.concatenate(TA);Rt=np.concatenate(TR_);k=(tees.query(Pt[:,:2])[0]>11+Rt*1.6)&~infront(Pt)&~(infront(Pt,.62,130)&(Pt[:,2]<20));Pt,Rt=Pt[k],Rt[k]
x=rs.uniform(1040,1330,9000);y=rs.uniform(1090,1360,9000);ok=(samp(INC,x,y)>.5)&(samp(TR,x,y)<1.5)&(samp(TR,x,y)>-11)&(samp(turf,x,y)>7);p=np.c_[x,y,samp(low,x,y)][ok];r=rs.uniform(1.6,3.6,len(p));o=thin(p,r*1.5);Pt=np.r_[Pt,p[o]];Rt=np.r_[Rt,r[o]]
def row(P_,s,V,up_,nv): l=lit(P_+[0,0,up_],P_*0+[0,0,1]);return np.c_[P_,s,rs.uniform(0,6.28,len(P_)),rs.randint(0,nv,len(P_)),l]      # x y z size turn kind sky sun
PLANTS={};L_=lit(np.c_[Pt[:,:2],Pt[:,2]+Rt+5],Pt*0+[0,0,1]);PLANTS['tree']=np.c_[Pt,Rt,rs.uniform(0,6.28,len(Pt)),rs.randint(0,4,len(Pt)),L_]
x=rs.uniform(X0+5,X1-5,60000);y=rs.uniform(Y0+5,Y1-5,60000);tq=samp(turf,x,y);ok=(samp(LAND,x,y)<-5)&(samp(top.astype(np.float32),x,y)<.01)&(tq>5)&(samp(dB,x,y)>3)&(samp(bch,x,y)>2.6)&(samp(m2,x,y)>4)&(np.abs(samp(m1,x,y))>3)&(KA.query(np.c_[x,y])[0]>17)&(tees.query(np.c_[x,y])[0]>15)&((samp(TR,x,y)>3)|(y>1385))&(np.hypot(x-1590,y-1380)>200)&~((np.hypot(x-1505,y-930)<50))&(rs.rand(len(x))<.6)&~infront(np.c_[x,y],.35,130)
p=np.c_[x,y,samp(bch,x,y)][ok];r=rs.uniform(7,13,len(p));o=thin(p,r*.75)[:420];PLANTS['palm']=row(p[o],r[o],0,8,2)
x=rs.uniform(X0+5,X1-5,1300000);y=rs.uniform(Y0+5,Y1-5,1300000);tq=samp(turf,x,y);ok=(tq>-1.4)&(tq<7)&(rs.rand(len(x))>np.clip(tq/7,0,1));x,y=x[ok][:46000],y[ok][:46000];z=samp(G,x,y);ok=(z>2.7)&(tees.query(np.c_[x,y])[0]>7)&(np.abs(samp(hole,x,y))>1.5)&(samp(dB,x,y)>.4)&(np.abs(samp(m1,x,y))>1.2);p=np.c_[x,y,z][ok]-[0,0,.03];PLANTS['tuft']=row(p,rs.uniform(.55,1.2,len(p)),0,1,4)
occ=np.fromfile('data/occ.u8',np.uint8).reshape(45,NY//4,NX//4);k=np.where((Nn[:,2]<-.45)&(P[:,2]>13))[0];k=k[rs.permutation(len(k))[:26000]];p=P[k]
def air(p,d): i=np.clip(((p[:,0]-X0)/4).astype(int),0,NX//4-1);j=np.clip(((p[:,1]-Y0)/4).astype(int),0,NY//4-1);q=np.clip(((p[:,2]-d+8)/4).astype(int),0,44);return occ[q,j,i]==0
cl=np.zeros(len(p))
for d in(5,8,11,14,17,20): cl=np.where(air(p,d)&(cl>=d-5),d,cl)
ok=cl>=8;p=p[ok];cl=cl[ok];r=np.minimum(cl*.55,1.2+9*rs.rand(len(p))**2.2);o=thin(np.c_[p[:,:2],p[:,2]*2],1.1+r*.28);PLANTS['stal']=row(p[o]+[0,0,.7],r[o],0,-3.7,1)
def pickplants(h,E,hd,B,tri):
    K=KT[h['n']]
    def put(nm,A):
        o=np.floor(A[:,:3].min(0)) if len(A) else np.zeros(3);q=np.stack([np.round((A[:,0]-o[0])*20),np.round((A[:,2]-o[2])*50),np.round((A[:,1]-o[1])*20),np.round(A[:,3]*1000),np.round(A[:,4]*1000),A[:,5],A[:,6]*256+A[:,7]]).astype(np.uint32)
        far=q[0].max(initial=0)>65535 or q[2].max(initial=0)>65535;assert not far,nm;hd['props'][nm]=dict(o=B.add(q.astype(np.uint16)),n=len(A),p=[float(o[0]),float(o[2]),float(o[1])]);tri[nm]=len(A)
    A=PLANTS['tree'];d=K.query(A[:,:2])[0];v_=seen(E,A[:,:3]+np.c_[A[:,3]*0,A[:,3]*0,A[:,3]*1.2],np.tile([0,0,1e-6],(len(A),1)))|(d<40);u=rs.rand(len(A));far=(d>420)&(u>.6)|(d>800)&(u>.35);A=A[v_&~far];d=d[v_&~far];A=A.copy();A[:,3]*=np.where(d>800,1.55,np.where(d>420,1.22,1.))
    nr=(d<60)&(np.array([abs(z-samp(G,*K.data[i])) for z,i in zip(A[:,2],K.query(A[:,:2])[1])])<16) if len(A) else d<0;i=np.argsort(np.where(nr,d,1e9))[:min(nr.sum(),150)];m=np.zeros(len(A),bool);m[i]=True;put('tree',A[m]);put('far',A[~m])
    W=[[float(a[0]),float(a[1]),float(a[2]),round(float(a[3])*1.7,1),round(float(a[3])*1.05,1),.12,.25] for a,dd in zip(A,d) if dd<44]
    A=PLANTS['palm'];d=K.query(A[:,:2])[0];v_=seen(E,A[:,:3]+np.c_[A[:,3]*0,A[:,3]*0,A[:,3]*.9],np.tile([0,0,1e-6],(len(A),1)))|(d<60);A=A[v_];d=d[v_];m=np.zeros(len(A),bool);m[np.argsort(d)[:70]]=True;m&=d<150;put('palm',A[m]);put('palmfar',A[~m]);W+=[[float(a[0]),float(a[1]),float(a[2]),round(float(a[3])*1.08,1),round(float(a[3])*.36,1),.8,.28] for a,dd in zip(A,d) if dd<60]
    A=PLANTS['tuft'];put('tuft',A[K.query(A[:,:2])[0]<60]);A=PLANTS['stal'];d=K.query(A[:,:2])[0];A=A[(d<300)&((d<90)|(A[:,3]>3))];A=A[seen(E,A[:,:3]-[0,0,3],np.tile([0,0,-1e-6],(len(A),1)))] if len(A) else A;put('stal',A)
    return W
