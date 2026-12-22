# the valley's plants: jungle on the floor and the ledges, monkey-puzzles over it, tree ferns where the grass ends, scrub in
# the cracks of the bare tabletop, tufts at every mown edge: all of it once (PLANTS), then what one hole sees (pickplants).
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
U=rs.uniform;xy=lambda n:(U(3,NX-4,n),U(3,NY-4,n));LV=lev.astype(np.float32)
KA=cKDTree(np.concatenate([dens(l,8) for h in H for l in LN(h)]));TTz=[tt for h in H for tt in h['tz']];tees=cKDTree(np.array([tt[:2] for tt in TTz]))
away=lambda x,y:KA.query(np.c_[x,y])[0];offtee=lambda x,y:tees.query(np.c_[x,y])[0]
TOW=[(h['tz'][i][0],h['tz'][i][1],np.arctan2(t[1]-h['tz'][i][1],t[0]-h['tz'][i][0]),np.hypot(t[0]-h['tz'][i][0],t[1]-h['tz'][i][1])) for h in H for i in range(5) for t in [q['at'] for q in h['targets']]+([h['pin']] if h['par']==3 or h['goGreen'] else [])]
def inway(x,y,z,tall):                                   # in the way of a tee's shot at any of its targets
    m=np.zeros(len(x),bool)
    for a,b,c_,L_ in TOW: dx=x-a;dy=y-b;u=dx*np.cos(c_)+dy*np.sin(c_);v=np.abs(-dx*np.sin(c_)+dy*np.cos(c_));g=float(samp(G,a,b));m|=(u>-6)&(u<150)&(v<7+u*.16)&(z+tall>g-1+u*.05)
    return m
mead=np.minimum.reduce([psd([(960,690),(1200,700),(1400,760),(1420,980),(1240,1080),(1000,1000),(930,860)],120),psd([(470,60),(860,40),(900,300),(880,440),(700,420),(640,260)],80),psd([(880,250),(1480,240),(1490,470),(1330,620),(1000,560)],60),psd([(170,300),(300,300),(330,560),(320,700),(190,700),(170,560)],60)])+22*N(60,33,3)   # open ground: the camp, the herd's meadow, between the teeth
shd=np.full((NY,NX),99,np.float32)
for s in SHARD: a=np.radians(s[2]);d=np.array([np.cos(a),np.sin(a)])*s[3];shd=np.minimum(shd,psd([(s[0]-d[0]-d[1]*.2,s[1]-d[1]+d[0]*.2),(s[0]+d[0]-d[1]*.2,s[1]+d[1]+d[0]*.2),(s[0]+d[0]+d[1]*.2,s[1]+d[1]-d[0]*.2),(s[0]-d[0]+d[1]*.2,s[1]-d[1]-d[0]*.2)],20,99))
hi1=np.minimum(m1,m2);wd=np.where(gorge<2,wat,np.where(m1<0,UP,LAKE)).astype(np.float32);dn=N(48,35,3);inS=inslot.astype(np.float32);wl=WALL.astype(np.float32)
clear=lambda x,y:(samp(wl,x,y)<.01)&(samp(shd,x,y)>1)&(samp(wd,x,y)>2)&(samp(TAR,x,y)>3)&(samp(dB,x,y)>3)
# trees on the floor, and thin along the gorge
x,y=xy(150000);lv=samp(LV,x,y,0);tq=samp(turf,x,y)
ok=(tq>9)&(away(x,y)>np.where(tq<40,17,13))&(offtee(x,y)>17)&clear(x,y)
ok&=np.where(lv==1,(samp(floor,x,y)<-3)&(samp(hi1,x,y)>2)&((samp(mead,x,y)>0)|(rs.rand(len(x))<.0025)),np.where(lv==0,(samp(gorge,x,y)<-1)&(samp(gorge,x,y)>-12)&(rs.rand(len(x))<.35)&(samp(inS,x,y)<.01),False))
x,y,tq=x[ok],y[ok],tq[ok];z=samp(low,x,y);r=np.minimum(2.6+4.6*rs.rand(len(x))**1.7,1.3+tq*.15);r=np.where(z<-10,r*.6,r);p=np.c_[x,y,z];o=thin(p,r*1.12);TA=[p[o]];TR_=[r[o]]
# on the ledges of the walls
k=np.where((Nn[:,2]>.55)&(P[:,2]>-20)&(P[:,2]<76)&(tf>7)&(P[:,2]>samp(low,P[:,0],P[:,1])+3)&(samp(shd,P[:,0],P[:,1])>1.5)&(samp(N(17,97,2),P[:,0],P[:,1])>-.1)&((samp(m2,P[:,0],P[:,1])>1.5)|(rs.rand(len(P))<.2)))[0];k=k[rs.permutation(len(k))[:60000]];p=P[k];r=np.minimum(U(1.0,2.7,len(k)),.8+tf[k]*.13);o=thin(p,r*1.5);k_=away(p[o][:,0],p[o][:,1])>8;TA.append(p[o][k_]);TR_.append(r[o][k_])
# scrub on the bare top
x,y=xy(90000);tq=samp(turf,x,y);ok=(samp(m1,x,y)<-2.5)&(tq>4)&(away(x,y)>9)&(offtee(x,y)>9)&(samp(UP,x,y)>2)&(samp(dn,x,y)>.02)&clear(x,y);x,y,tq=x[ok],y[ok],tq[ok];p=np.c_[x,y,samp(LT,x,y)-.2];r=np.minimum(.5+1.3*rs.rand(len(x))**2,.5+tq*.08);o=thin(p,r*3.2);TA.append(p[o]);TR_.append(r[o])
Pt=np.concatenate(TA);Rt=np.concatenate(TR_);k=~inway(Pt[:,0],Pt[:,1],Pt[:,2],Rt*1.9);Pt,Rt=Pt[k],Rt[k]
def row(P_,s,up_,nv): l=lit(P_+[0,0,up_],P_*0+[0,0,1]);return np.c_[P_,s,U(0,6.28,len(P_)),rs.randint(0,nv,len(P_)),l]      # x y z size turn kind sky sun
PLANTS={'tree':row(Pt,Rt,6,4)}
# monkey-puzzles stand over the jungle; the giant by the 1st
x,y=xy(2600);tq=samp(turf,x,y);ok=(samp(LV,x,y,0)==1)&(tq>16)&(away(x,y)>24)&(offtee(x,y)>30)&(samp(hi1,x,y)>8)&(samp(floor,x,y)<-6)&(samp(shd,x,y)>6)&(samp(LAKE,x,y)>4)&clear(x,y);p=np.c_[x,y,samp(low,x,y)][ok];r=U(20,34,len(p));o=thin(p,r*1.15)[:300];p=np.r_[[[462,104,samp(low,462,104)]],p[o]];r=np.r_[[46.],r[o]];k=~inway(p[:,0],p[:,1],p[:,2],r);PLANTS['puz']=row(p[k],r[k],14,1)
# tree ferns where the grass ends
x,y=xy(60000);tq=samp(turf,x,y);ok=(samp(LV,x,y,0)<=1)&(tq>9)&(tq<60)&(samp(dG,x,y)>18)&(away(x,y)>13)&(offtee(x,y)>30)&(samp(hi1,x,y)>3)&(np.abs(samp(gorge,x,y))>3)&clear(x,y)&(rs.rand(len(x))<.35)&(samp(dn,x,y)>-.15);p=np.c_[x,y,samp(low,x,y)][ok];r=U(3.4,8,len(p));o=thin(p,r)[:900];p,r=p[o],r[o];k=~inway(p[:,0],p[:,1],p[:,2],r*1.3);PLANTS['fern']=row(p[k],r[k],5,1)
x,y=xy(1500000);tq=samp(turf,x,y);ok=(tq>-1.2)&(tq<11)&(rs.rand(len(x))>np.clip(tq/11,0,1));x,y=x[ok][:52000],y[ok][:52000];z=samp(G,x,y);ok=(offtee(x,y)>6.5)&(np.minimum.reduce([np.abs(samp(A,x,y)) for A in(gorge,m1,m2)])>1.2)&(samp(wd,x,y)>.6)&(samp(TAR,x,y)>.4)&(samp(dB,x,y)>.4)&((z>-10)|(rs.rand(len(x))<.25));p=np.c_[x,y,z-.02][ok];PLANTS['tuft']=row(p,U(.5,1.15,len(p)),1,4)
NEARN=dict(tree=110,puz=5,fern=30)
def pickplants(h,E,hd,B,tri):
    K=KT[h['n']];W=[]
    def put(nm,A):
        o=np.floor(A[:,:3].min(0)) if len(A) else np.zeros(3);q=np.stack([np.round((A[:,0]-o[0])*20),np.round((A[:,2]-o[2])*50),np.round((A[:,1]-o[1])*20),np.round(A[:,3]*1000),np.round(A[:,4]*1000),A[:,5],A[:,6]*256+A[:,7]]).astype(np.uint32)
        assert q[[0,1,2,3]].max(initial=0)<65536,nm;hd['props'][nm]=dict(o=B.add(q.astype(np.uint16)),n=len(A),p=[float(o[0]),float(o[2]),float(o[1])]);tri[nm]=len(A)
    F=[]
    for nm,up,rng_ in(('tree',1.2,70),('puz',.8,170),('fern',.9,75)):
        A=PLANTS[nm];d=K.query(A[:,:2])[0];v_=seen(E,A[:,:3]+np.c_[A[:,3]*0,A[:,3]*0,A[:,3]*up],np.tile([0,0,1e-6],(len(A),1)))|(d<40)
        if nm=='tree': u=rs.rand(len(A));v_&=~((d>420)&(u>.62)|(d>800)&(u>.36)|(A[:,3]/np.maximum(d,1)<.0068))
        if nm=='fern': v_&=d<420
        A=A[v_].copy();d=d[v_]
        if nm=='tree': A[:,3]*=np.where(d>800,1.5,np.where(d>420,1.2,1.))
        zl=samp(G,*K.data[K.query(A[:,:2])[1]].T);nr=(d<rng_)&(np.abs(A[:,2]-zl)<24);i=np.argsort(np.where(nr,d,1e9))[:min(nr.sum(),NEARN[nm])];m=np.zeros(len(A),bool);m[i]=True;put(nm,A[m]);Q=A[~m].copy();Q[:,5]=dict(tree=Q[:,5]%4,puz=4,fern=5)[nm];F.append(Q)
        for a,dd in zip(A,d):                            # what the ball hits: height, crown radius, bare trunk share, trunk radius
            if dd<(60 if nm=='puz' else 48): W.append(['valley',float(a[0]),float(a[1]),float(a[2])]+({'tree':[round(a[3]*1.75,1),round(a[3]*1.05,1),.12,.25],'puz':[round(a[3],1),round(a[3]*.27,1),.35,round(a[3]*.026,2)],'fern':[round(a[3]*1.08,1),round(a[3]*.52,1),.75,.2]}[nm]))
    put('far',np.concatenate(F));A=PLANTS['tuft'];put('tuft',A[K.query(A[:,:2])[0]<60]);return W
