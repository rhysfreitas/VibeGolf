# buildings, decks, trees, cars, ground mesh, open-sky grid
exec(open('land.py').read().split("if __name__=='__main__':\n    G.tofile")[0])
import ctypes
rng=np.random.default_rng(12);Z=np.load('data/land.npz')
C=ctypes.CDLL('./ao.so');fp_=np.ctypeslib.ndpointer
line=np.full((Hh,W),1e9,np.float32)
for h in H:
    for L in(h['line'],h['bold']):
        if L: line=np.minimum(line,pline(L)[0])
    for t in h['tees'][1:]: line=np.minimum(line,pline([t,h['line'][1]])[0])   # and from every other tee
FF=F1;yardd=yard
SP=np.zeros((Hh,W),bool)
near=lambda A,r:cv2.dilate(A.astype(np.uint8),np.ones((2*r+1,2*r+1),np.uint8))>0
deck=~np.isnan(DT)
hard=(rr<8)|(box(556,801,827,896)<0)|(box(729,801,500,896)<0)|(d3<9)|(hp>S-.4)|(fdd<5)|(R8<158)|(dq<46)|(yardd<3)|(gul<6)|(box(-80,-22,1026,1128)<0)|(box(240,316,262,346)<0)|(box(608,642,298,332)<0)|near(deck,7)|((abs(gx-315)<205)&(gy>829)&(gy<950))
keep=hard|(FF<15)|(FG1<20)|(line<24)|(TP<9)
keep|=(box(556,733,660,830)<0)|(box(-420,-60,1000,1260)<-5)&(line<34)
V=[];N=[];UU=[];BB=[];I=[]
def quad(p,n,u,b):   # p 4 corners ccw, u 4 of (u,v,htop), b (type,seed,kind)
    k=len(V);V.extend(p);N.extend([n]*4);UU.extend(u);BB.extend([b]*4);I.extend([k,k+1,k+2,k,k+2,k+3])
TOPB=np.full((Hh,W),-99.,np.float32);foot=np.zeros((Hh,W),bool);BL=[];ROOFS=[]
def building(cx,cy,nx,ny,fl,typ,seed,base,c=4.4,fh=3.7,dmg=.3,setb=0,a=0.,stilts=None,solid=True):
    r=np.random.default_rng(seed);hh=np.full((ny,nx),fl,int)
    if setb:
        i,j=np.meshgrid(np.arange(nx),np.arange(ny));e=np.minimum(np.minimum(i,nx-1-i),np.minimum(j,ny-1-j))
        for q in range(1,setb+1): hh[e<q]=np.minimum(hh[e<q],int(fl*(1-.24*(setb+1-q))))
    if dmg>0:
        n=cv2.resize(r.random((4,4)).astype(np.float32),(nx,ny),interpolation=cv2.INTER_CUBIC);i,j=np.meshgrid(np.linspace(-1,1,nx),np.linspace(-1,1,ny));t=r.uniform(0,6.28)
        cut=np.clip(n*1.1-.35+.55*(i*np.cos(t)+j*np.sin(t)),0,1)*dmg;hh=np.maximum(2,(hh*(1-cut)-r.integers(0,2,(ny,nx))*(cut>.02)).astype(int))
        hh=np.where((r.random((ny,nx))<.035*(cut>.03)),np.maximum(2,hh-2),hh)
    ca,sa=np.cos(a),np.sin(a);w=lambda x,y,z:(cx+x*ca-y*sa,cy+x*sa+y*ca,z);nn=lambda x,y,z:(x*ca-y*sa,x*sa+y*ca,z);X=(np.arange(nx+1)-nx/2)*c;Y=(np.arange(ny+1)-ny/2)*c
    lo=0 if stilts is None else stilts;g=lambda i,j:hh[j,i] if 0<=i<nx and 0<=j<ny else (lo if stilts is not None else -3)
    b0=base
    for j in range(ny):
        for i in range(nx):
            H0=hh[j,i];t=b0+H0*fh
            quad([w(X[i],Y[j],t),w(X[i+1],Y[j],t),w(X[i+1],Y[j+1],t),w(X[i],Y[j+1],t)],(0,0,1),[(X[i],Y[j],0),(X[i+1],Y[j],0),(X[i+1],Y[j+1],0),(X[i],Y[j+1],0)],(typ,seed%97/97.,2))
            if stilts is not None:
                q=b0+lo*fh;quad([w(X[i],Y[j+1],q),w(X[i+1],Y[j+1],q),w(X[i+1],Y[j],q),w(X[i],Y[j],q)],(0,0,-1),[(X[i],Y[j],0)]*4,(typ,.5,3))
            for di,dj,A_,B_,uo in((0,-1,(i,j),(i+1,j),0),(1,0,(i+1,j),(i+1,j+1),1),(0,1,(i+1,j+1),(i,j+1),0),(-1,0,(i,j+1),(i,j),1)):
                q=g(i+di,j+dj)
                if q>=H0: continue
                inn=0<=i+di<nx and 0<=j+dj<ny
                if inn and setb: 
                    e=lambda a_,b_:min(a_,nx-1-a_,b_,ny-1-b_)
                    if e(i,j)<=setb and e(i+di,j+dj)<e(i,j) and H0-q>5: inn=False
                xa,ya,xb,yb=X[A_[0]],Y[A_[1]],X[B_[0]],Y[B_[1]];za,zb=b0+q*fh,t;ua=(xa if uo==0 else ya)/c;ub=(xb if uo==0 else yb)/c
                quad([w(xa,ya,za),w(xb,yb,za),w(xb,yb,zb),w(xa,ya,zb)],nn(di,dj,0),[(ua,q,H0),(ub,q,H0),(ub,H0,H0),(ua,H0,H0)],(typ,seed%97/97.,1 if inn else 0))
    m=np.maximum(abs((gx-cx)*ca+(gy-cy)*sa)-nx*c/2,abs(-(gx-cx)*sa+(gy-cy)*ca)-ny*c/2)<=0
    if stilts is None:
        ii=np.clip((((gx-cx)*ca+(gy-cy)*sa)/c+nx/2).astype(int),0,nx-1);jj=np.clip(((-(gx-cx)*sa+(gy-cy)*ca)/c+ny/2).astype(int),0,ny-1);TOPB[m]=np.maximum(TOPB[m],(b0+hh[jj,ii]*fh)[m])
        if solid: BL.append((cx,cy,nx*c,ny*c,a,b0+float(np.median(hh))*fh))
        for _ in range(int(nx*ny*c*c/170)):
            i,j=r.integers(0,nx),r.integers(0,ny);ROOFS.append((*w((i+.5-nx/2)*c,(j+.5-ny/2)*c,b0+hh[j,i]*fh),hh[j,i]))
    else: BL.append((cx,cy,nx*c,ny*c,a,b0+fl*fh,b0+stilts*fh))
    foot[m]=True;return hh
at=lambda A,x,y:A[int(np.clip(y-Y0,0,Hh-1)),int(np.clip(x-X0,0,W-1))]
# downtown is tallest round the corner tower, and thins out
def tall(x,y): return 14+58*np.exp(-((x-770)**2+(y-800)**2)/(2*230**2))+34*np.exp(-((x-330)**2+(y-960)**2)/(2*120**2))+26*np.exp(-((x-840)**2+(y-420)**2)/(2*130**2))+20*np.exp(-((x-250)**2+(y-420)**2)/(2*110**2))
sd=100
for bx in np.arange(-420,1220,104):
    for by in np.arange(-60,1260,78):
        for lx in range(2):
            for ly in range(2):
                x=bx+22+lx*44;y=by+16+ly*32;sd+=1;r=np.random.default_rng(sd)
                for tr in range(3):
                    nx=int(r.integers(6,10));ny=int(r.integers(5,8));x1=x+r.uniform(-4,4)*(tr>0)*2.4;y1=y+r.uniform(-4,4)*(tr>0)*2.4;hx,hy=nx*2.2+1,ny*2.2+1
                    i0,i1,j0,j1=int(x1-hx-X0),int(x1+hx-X0),int(y1-hy-Y0),int(y1+hy-Y0)
                    if i0<0 or j0<0 or i1>=W or j1>=Hh: continue
                    if keep[j0:j1,i0:i1].any() or foot[j0:j1,i0:i1].any(): continue
                    t=tall(x1,y1)*r.uniform(.45,1.35);fl=max(3,int(t/3.7*r.uniform(.8,1.5)));typ=0 if fl<11 and r.random()<.8 else r.choice([1,2,2,3,3])
                    building(x1,y1,nx,ny,fl,int(typ),sd,float(at(S,x1,y1))+.1,dmg=r.choice([.05,.25,.5,.75]) if fl>5 else .4,setb=int(r.integers(1,3)) if typ==1 and fl>14 else 0);break
print('buildings',len(BL))
# towers standing in the drowned quarter, clear of every line
for x,y,nx,ny,fl,ty in[(420,110,7,6,19,2),(345,75,8,6,9,0),(150,75,7,7,14,1),(270,62,6,6,26,3),(52,84,6,6,8,0),(440,190,5,6,5,0)]:
    sd+=1;building(x,y,nx,ny,fl,ty,sd,-13.5,dmg=.55)
# the corner tower: bottom twelve floors gone, standing on its columns
CT=building(655,756,14,11,44,2,777,float(at(S,655,756)),c=6.,fh=3.7,dmg=.42,stilts=12)
building(505,322,5,5,24,2,778,24.,c=4.4,dmg=.9)   # what is left of the heap's core
building(985,1010,8,7,42,3,779,2.,dmg=.6);building(1010,1090,9,7,30,1,780,1.6,dmg=.3,setb=2)
building(-51,1104.5,8,6,25,2,781,1.5,dmg=.35);building(-52,1047,5,7,9,0,782,1.5,dmg=.0)      # the gate of the 9th
building(281,315.5,13,9,15,1,783,1.5,dmg=.5)      # leans in on the quay of the 6th
building(618,303,5,5,15,2,784,float(at(G,618,303))-9,dmg=.6)      # still standing in the shoulder of the heap
def boxm(c,hx,hy,z0,z1,a,b,uv=1.):
    ca,sa=np.cos(a),np.sin(a);w=lambda x,y,z:(c[0]+x*ca-y*sa,c[1]+x*sa+y*ca,z);P=[(-hx,-hy),(hx,-hy),(hx,hy),(-hx,hy)]
    for q in range(4):
        A_,B_=P[q],P[(q+1)%4];d=(B_[1]-A_[1],A_[0]-B_[0]);l=np.hypot(*d);quad([w(*A_,z0),w(*B_,z0),w(*B_,z1),w(*A_,z1)],((d[0]*ca-d[1]*sa)/l,(d[0]*sa+d[1]*ca)/l,0),[(0,z0,z1),(l,z0,z1),(l,z1,z1),(0,z1,z1)],b)
    quad([w(*p,z1) for p in P],(0,0,1),[(p[0],p[1],0) for p in P],(b[0],b[1],2));quad([w(*p,z0) for p in P[::-1]],(0,0,-1),[(0,0,0)]*4,(b[0],b[1],3))
# the flatiron: a wedge of a building in the middle of the avenue, its nose at the tee
def prism(P,z0,z1,b):
    P=np.array(P,float);uo=0
    for q in range(len(P)):
        A_,B_=P[q],P[(q+1)%len(P)];d=B_-A_;l=np.hypot(*d);n=round(l/3.6);F_=(z1-z0)/3.7
        quad([(*A_,z0),(*B_,z0),(*B_,z1),(*A_,z1)],(d[1]/l,-d[0]/l,0),[(uo,0,F_),(uo+n,0,F_),(uo+n,F_,F_),(uo,F_,F_)],b);uo+=n
    k=len(V);V.extend([(*p,z1) for p in P]);N.extend([(0,0,1)]*len(P));UU.extend([(p[0],p[1],0) for p in P]);BB.extend([(b[0],b[1],2)]*len(P))
    for q in range(1,len(P)-1): I.extend([k,k+q,k+q+1])
FI=[(286,881.5),(339,872.5),(339,896.5),(286,887)];prism(FI,-6,75.4,(1,.31,0));prism([(x+(1.5 if x<300 else -1.5),884.5+(y-884.5)*.93) for x,y in FI],75.4,79.1,(1,.31,0));prism([(x-1.1 if x<300 else x+.8,884.5+(y-884.5)*1.12) for x,y in FI],73.6,75.5,(2,.9,4))
m=(gx>286)&(gx<339)&(abs(gy-884.6)<2.8+(gx-286)*.175);TOPB[m]=79;foot[m]=True
for x0 in np.arange(286,339,6.6): w_=2*(2.8+(x0+3.3-286)*.175);BL.append((x0+3.3,884.6,6.7,w_,0.,79.))
# the billboard on the roof
BB_=(-61.,1029.,1063.,40.,63.);quad([(BB_[0],BB_[2],BB_[3]),(BB_[0],BB_[1],BB_[3]),(BB_[0],BB_[1],BB_[4]),(BB_[0],BB_[2],BB_[4])],(-1,0,0),[(0,0,1),(1,0,1),(1,1,1),(0,1,1)],(0,.5,7))
BL.append((-60,1046,2.4,34,0.,63.,40.));m=(abs(gx+60)<1.5)&(abs(gy-1046)<17);TOPB[m]=np.maximum(TOPB[m],63)
def late():
    boxm((-59.6,1046),.9,17.1,39.4,40.,0,(2,.5,4));boxm((-59.6,1046),.9,17.1,63,63.6,0,(2,.5,4));boxm((-59.9,1046),.35,17,40,63,0,(2,.5,4))
    for y in(1032,1041,1051,1060): boxm((-58.6,y),.35,.35,33,62,0,(2,.5,4));boxm((-54.5,y),.3,.3,33,50,0,(2,.5,4));boxm((-56.6,y),2.2,.2,48,48.5,0,(2,.5,4))
COL=[]
u=np.array([235,-156.])/np.hypot(235,156);nc=np.array([-u[1],u[0]])
for i in range(7):
    for j in range(5):
        x=655+(i-3)*13;y=756+(j-2)*15.;o=abs((x-530)*nc[0]+(y-862)*nc[1])
        if o<15: continue
        z=float(at(S,x,y));boxm((x,y),1.5,1.5,z-2,z+44.6,0,(2,.3,4));COL.append((x,y,1.5,z+44.6))
# rusted trains in the yard
TR=[]
late()
# piers under the bridges, legs under the expressway, bridge towers and cables
for x in(-32,6,44,84):
    for y in(882,898): z=float(at(G,x,y));boxm((x,y),1.6,1.6,z-2,24,0,(2,.4,4))
for x in(-312,-272,-232,-192,-154): y=1048+(x+318)*23/176;boxm((x,y),1.7,2.2,-3,27.4,.13,(2,.4,4));boxm((x,y),1.9,10,25,27.6,.13,(2,.4,4))
for x,y,a in((285,1010,-.7),(285,1168,.7),(425,1012,.7),(425,1166,-.7)):
    boxm((x,y),.8,.8,-1,56,0,(2,.4,4));boxm((x,y),7,1,50,60,a,(3,.4,4))
boxm((112,603),7,5,-40,6.6,0,(2,.2,4));boxm((60,700),19,4.5,-40,-3.2,0,(2,.6,4));boxm((60,553),15,4.5,-40,5.6,0,(2,.7,4))
for y in(520,752):
    for x in(37.5,82.5): z=float(at(G,x,y));boxm((x,y),2.6,3.4,min(z,0)-30,66 if y>600 else 62,0,(2,.8,4))
    for zz in(34,56): boxm((60,y),21,2.2,zz-2,zz+2,0,(2,.8,4))
cab=[]
for x_ in range(130,520,34):
    for y_ in(836,926):
        z=float(at(G,x_,y_));boxm((x_,y_),.13,.13,z-.5,z+8.5,0,(2,.4,4));boxm((x_,y_+(1.2 if y_<880 else -1.2)),.1,1.3,z+8.3,z+8.55,0,(2,.4,4))
for x_,y_ in((556,824),(600,825),(690,824),(726,815),(726,745),(1000,880),(1010,840),(1078,840),(1078,800),(850,240),(900,310),(30,1052),(90,1056),(150,1122),(60,1118),(420,335),(360,338),(300,336),(240,334),(560,898),(620,898),(700,898)):
    z=float(at(G,x_,y_));boxm((x_,y_),.13,.13,z-.5,z+8.5,.1,(2,.4,4));boxm((x_+1.2,y_),1.3,.1,z+8.3,z+8.55,0,(2,.4,4))
for x in(37.5,82.5):
    for s,y0,y1,zt in((1,752,850,65),(-1,752,702,65),(-1,520,430,57),(1,520,561,57)):
        pts=[(x,y0+(y1-y0)*t,zt+(12-zt)*(1-(1-t)**1.9)) for t in np.linspace(0,1,14)];cab.append(pts)
        for p in pts[2:-1]: cab.append([p,(p[0],p[1],9.)])
# ---- decks as real slabs ----
def deckmesh(d):
    P=np.array(d['P'],float);L=d['L'];s=np.arange(0,L+.01,1.);s[-1]=L;cs=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];x=np.interp(s,cs,P[:,0]);y=np.interp(s,cs,P[:,1])
    gx_=np.gradient(x);gy_=np.gradient(y);l=np.hypot(gx_,gy_);gx_/=l;gy_/=l;sm=lambda a:GF(a,3,mode='nearest');gx_,gy_=sm(gx_),sm(gy_);v=np.r_[-d['hw'],-d['hw']+.9,np.linspace(-d['hw']+2,d['hw']-2,int(d['hw']*1.35)),d['hw']-.9,d['hw']]
    XX=x[:,None]-gy_[:,None]*v*1.;YY=y[:,None]+gx_[:,None]*v;D2=np.nan_to_num(DT,nan=0.);M=(~np.isnan(DT)).astype(np.float32)
    vc=np.clip(v,-d['hw']+1.2,d['hw']-1.2);ex=np.clip(s,1.4,L-1.4);ox=np.interp(ex,s,x);oy=np.interp(ex,s,y);sx=ox[:,None]-gy_[:,None]*vc;sy=oy[:,None]+gx_[:,None]*vc
    q=map_coordinates(D2,[sy-Y0,sx-X0],order=1);m=map_coordinates(M,[sy-Y0,sx-X0],order=1);ZZ=q/np.maximum(m,.2)
    for k in range(2): 
        bad=m<.6
        if bad.any(): 
            zf=np.interp(s,np.arange(len(s))*1.,np.nanmedian(np.where(bad,np.nan,ZZ),1));ZZ=np.where(bad,zf[:,None],ZZ)
    return XX,YY,ZZ,s,v
surfV=[];surfI=[];nv=0
for d in DK:
    XX,YY,ZZ,s,v=deckmesh(d);n,m=XX.shape;idx=np.arange(n*m).reshape(n,m)+nv;a,b,c_,e=idx[:-1,:-1],idx[1:,:-1],idx[1:,1:],idx[:-1,1:];surfI.append(np.stack([a,b,c_,a,c_,e],-1).reshape(-1,3));surfV.append(np.stack([XX,YY,ZZ],-1).reshape(-1,3));nv+=n*m
    tw=d['k']=='tower';ro=d['k'].startswith('roof');ty=2 if tw else 0 if d['k'] in('roofA','roofT') else 1 if ro else 2;kd=0 if tw or ro else 4
    for side,j in((1,0),(-1,m-1)):
        for i in range(n-1):
            p0=(XX[i,j],YY[i,j],ZZ[i,j]);p1=(XX[i+1,j],YY[i+1,j],ZZ[i+1,j]);q=(p0,p1) if side>0 else (p1,p0);dx,dy=q[1][0]-q[0][0],q[1][1]-q[0][1];l=np.hypot(dx,dy) or 1;t=d['t'];s0,s1=(s[i],s[i+1]) if side>0 else (s[i+1],s[i])
            if tw: uv=lambda ss_,k:(k*t/4.4,ss_/3.7,d['L']/3.7+30)      # floors run along a tower lying down
            else: uv=lambda ss_,k:(ss_/4.4,(1-k)*t/3.7,t/3.7)
            quad([(q[0][0],q[0][1],q[0][2]-t),(q[1][0],q[1][1],q[1][2]-t),q[1],q[0]],(dy/l,-dx/l,0),[uv(s0,1),uv(s1,1),uv(s1,0),uv(s0,0)],(ty,.37,kd))
            if side>0: quad([(XX[i,0],YY[i,0],ZZ[i,0]-t),(XX[i,-1],YY[i,-1],ZZ[i,-1]-t),(XX[i+1,-1],YY[i+1,-1],ZZ[i+1,-1]-t),(XX[i+1,0],YY[i+1,0],ZZ[i+1,0]-t)],(0,0,-1),[(0,0,0)]*4,(2,.5,3))
    for i,sg in((0,-1),(n-1,1)):
        for j in range(m-1):
            A_,B_=(j,j+1) if sg>0 else (j+1,j);p0=(XX[i,A_],YY[i,A_],ZZ[i,A_]);p1=(XX[i,B_],YY[i,B_],ZZ[i,B_]);dx,dy=p1[0]-p0[0],p1[1]-p0[1];l=np.hypot(dx,dy) or 1;t=d['t']
            quad([(p0[0],p0[1],p0[2]-t),(p1[0],p1[1],p1[2]-t),p1,p0],(dy/l,-dx/l,0),[(v[A_]/4.4,0,t/3.7),(v[B_]/4.4,0,t/3.7),(v[B_]/4.4,t/3.7,t/3.7),(v[A_]/4.4,t/3.7,t/3.7)],(ty,.37,kd if ro else 1))
# the skyline: far blocks, haze does the rest
for k in range(900):
    a=rng.uniform(0,6.283);r_=rng.uniform(900,2600);x,y=400+r_*np.cos(a),600+r_*np.sin(a)
    if -440<x<1240 and -80<y<1280: continue
    if y<720 and x<-420 and y>480: continue
    hgt=rng.gamma(2.2,26)+16+90*(rng.random()<.07);ty_,sd_=int(rng.integers(0,4)),rng.random();a_=rng.normal(0,.05);hx,hy=rng.uniform(12,24),rng.uniform(12,24)
    boxm((x,y),hx,hy,-20,hgt,a_,(ty_,sd_,6));e_=rng.uniform(.3,.9)*hx;boxm((x+hx+e_*.9,y+rng.uniform(-4,4)),e_,hy*rng.uniform(.6,1),-20,hgt*rng.uniform(.35,.9),a_,(ty_,sd_,6));boxm((x-hx*.4,y-hy*.3),hx*.5,hy*.55,-20,hgt*rng.uniform(1.03,1.2),a_,(ty_,sd_,6))
sv=np.concatenate(surfV);si=np.concatenate(surfI)
def norms(v,i):
    n=np.zeros_like(v);f=np.cross(v[i[:,1]]-v[i[:,0]],v[i[:,2]]-v[i[:,0]])
    for k in range(3): np.add.at(n,i[:,k],f)
    n/=np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None];n[n[:,2]<0]*=-1;return n
def put(n,v,nm,i,**k):
    np.float32(v).tofile(f'data/{n}.p');np.float32(nm).tofile(f'data/{n}.n');np.uint32(i).tofile(f'data/{n}.i')
    for a,b in k.items(): np.float32(b).tofile(f'data/{n}.{a}')
    print(n,len(i.reshape(-1))//3)
put('deck',sv,norms(sv,si),si);put('city',np.array(V),np.array(N),np.array(I),u=np.array(UU),b=np.array(BB))
# water: one flat grid per level, only where it is wet
wv=[];wi=[];k=0;WW2=np.nan_to_num(WZ,nan=-99);wet=near(WW2>-90,2);lev=np.where(WW2>-90,WW2,0)
lv=np.full((Hh,W),-99.,np.float32)
for L in(-34.,-7.,-4.,-13.6): lv[near(WW2==np.float32(L),2)&(lv<-90)]=L
for y in range(0,Hh-4,4):
    for x in range(0,W-4,4):
        b=lv[y:y+5,x:x+5];m=b.max()
        if m>-90: wv+=[(x+X0,y+Y0,m),(x+4+X0,y+Y0,m),(x+4+X0,y+4+Y0,m),(x+X0,y+4+Y0,m)];wi+=[k,k+1,k+2,k,k+2,k+3];k+=4
wv=np.array(wv,float);put('water',wv,np.zeros_like(wv)+[0,0,1],np.array(wi),d=wv[:,2]-Dsamp(G,wv[:,0],wv[:,1]))
# open sky
n3=np.gradient(G);HM=np.maximum(G,TOPB);HM=np.where(np.isnan(DT),HM,np.maximum(HM,DT));h2=cv2.resize(HM,(W//2,Hh//2),interpolation=cv2.INTER_AREA).astype(np.float32);gs=5.;nx,ny,nz=int(W/gs),int(Hh/gs),30;ob=np.zeros(nx*ny*nz,np.uint8)
C.ao(h2.ctypes.data_as(ctypes.c_void_p),W//2,Hh//2,ctypes.c_float(2),ctypes.c_float(.5),ctypes.c_float(.5),nx,ny,nz,ctypes.c_float(gs),ctypes.c_float(-36),ctypes.c_float(6),ob.ctypes.data_as(ctypes.c_void_p));ob.tofile('data/ao.u8')
h2.tofile('data/H2.f32');np.float32(G).tofile('data/G.f32');TOPB.tofile('data/TOPB.f32')
# ---- things that grow, and things people left ----
free=(~foot)&np.isnan(WZ)&(~deck);tree=[];tuft=[];shr=[];rock=[];car=[];vine=[]
dens=noise(91,60,3);gs1=np.hypot(n3[0],n3[1]);nl=np.random.default_rng(5)
lineC=np.minimum(line,1e3);pit=(G<-10)
for k in range(60000):
    x=nl.uniform(-418,1218);y=nl.uniform(-58,1258)
    if not at(free,x,y): continue
    f=min(at(F1,x,y),at(FG1,x,y)-1.5);l=at(lineC,x,y);g=float(at(G,x,y));sl=float(at(gs1,x,y))
    if sl>.8 or at(rr,x,y)<3 and g>-20 and 0: continue
    dn=float(at(dens,x,y));tp=at(TP,x,y)
    st=dq[int(y-Y0),int(x-X0)];
    if st<2 and k%9: continue
    tallok=l>17 and f>9 and tp>16
    if k<26000 and dn>-.10 and tallok and nl.random()<(.30+dn)*(1.1 if l<70 else .8)*(.35 if st<44 else 1):
        hgt=float(nl.uniform(6,15)*(1+.5*max(0,dn))*(1 if l>34 else .62));tree.append([x,y,g-.3,nl.uniform(0,6.28),hgt,hgt*nl.uniform(.75,1.05),int(nl.integers(0,3)),nl.random()])
    elif f>3.2 and l>5 and tp>3 and k%3==0: shr.append([x,y,g-.1,nl.uniform(0,6.28),nl.uniform(1.6,4.2),nl.uniform(1.2,3.2)*(1 if l>14 else .5),int(nl.integers(0,8)),nl.random()])
for k in range(150000):
    x=nl.uniform(-418,1218);y=nl.uniform(-58,1258)
    if not at(free,x,y) or at(gs1,x,y)>1.: continue
    f=min(at(F1,x,y),at(FG1,x,y)-1.2);l=at(line,x,y)
    if f<1.6 or l>120 or at(TP,x,y)<1.5: continue
    tuft.append([x,y,float(at(G,x,y))-.05,nl.uniform(0,3.1),nl.uniform(.8,1.7),nl.uniform(.5,1.25)*(1 if f>5 else .6),int(nl.integers(0,4)),nl.random()])
for d in DK:
    for k in range(int(d['L']*d['hw']*.16)):
        i=nl.integers(0,len(d['P'])-1);a,b=np.array(d['P'][i],float),np.array(d['P'][i+1],float);t=nl.random();u_=(b-a)/np.hypot(*(b-a));o=nl.uniform(-1,1)*(d['hw']-1.5);x,y=a+(b-a)*t+np.array([-u_[1],u_[0]])*o
        if min(at(F1,x,y),at(FG1,x,y)-1)<2.2 or np.isnan(at(DT,x,y)) or at(TP,x,y)<2: continue
        z=float(at(DT,x,y));tuft.append([x,y,z-.05,nl.uniform(0,3),nl.uniform(.8,1.5),nl.uniform(.5,1.1),int(nl.integers(0,4)),nl.random()])
        if k%7==0 and at(line,x,y)>12: shr.append([x,y,z-.1,nl.uniform(0,6),nl.uniform(1.4,3),nl.uniform(1,2),int(nl.integers(0,8)),nl.random()])
for x,y,z,hf in ROOFS:
    if nl.random()<.42: shr.append([x,y,z-.1,nl.uniform(0,6),nl.uniform(2,5),nl.uniform(1.4,4),int(nl.integers(0,8)),nl.random()])
    if nl.random()<.20: h_=float(nl.uniform(5,10));tree.append([x,y,z-.2,nl.uniform(0,6),h_,h_,int(nl.integers(0,3)),nl.random()])
tree.append([-200,850,at(G,-200,850)-.4,1.,21.,23.,1,.4])   # the tree in the middle of the loop
tree+=[[655+nl.uniform(-38,38),756+nl.uniform(-30,30),0,0,0,0,0,0] for _ in range(0)]
# rubble: at wall feet, on the heap, along the gorge
for k in range(60000):
    x=nl.uniform(-418,1218);y=nl.uniform(-58,1258)
    if not at(free,x,y): continue
    f=min(at(F1,x,y),at(FG1,x,y)-1);rrr=at(rr,x,y);hpv=at(hp,x,y)-at(S,x,y);dq_=at(dq,x,y)
    p=.0+(.55 if -32<rrr<-10 else 0)+(.55 if hpv>1 else 0)+(.25 if -9<at(d3,x,y)<0 else 0)+(.5 if -16<at(gul,x,y)<0 else 0)+(.22 if 150<abs(np.degrees(np.arctan2(y-1089,x-352)))<175 and 0<dq_<50 else 0)+.012
    if f<3 or at(line,x,y)<6 or nl.random()>p: continue
    r_=float(np.clip(nl.gamma(1.6,.55),.25,4)*(1 if at(line,x,y)>14 else .5));rock.append([x,y,float(at(G,x,y)),nl.uniform(0,6.28),r_*nl.uniform(1,1.7),r_*nl.uniform(.5,1),nl.random(),nl.random()])
# cars where the streets still are
for k in range(5000):
    x=nl.uniform(-400,1200);y=nl.uniform(-40,1240);f=min(at(F1,x,y),at(FG1,x,y));l=at(line,x,y)
    if not at(free,x,y) or f<4.5 or l>90 or l<9 or at(gs1,x,y)>.12 or at(TP,x,y)<9 or at(G,x,y)<-26 or at(hp,x,y)>at(S,x,y)or at(R8,x,y)<100 or at(dq,x,y)<3 and 0: continue
    if any(abs(c_[0]-x)<5 and abs(c_[1]-y)<5 for c_ in car): continue
    car.append([x,y,float(at(G,x,y))-.08,nl.choice([0,np.pi/2])+nl.normal(0,.22),1.,1.,float(nl.choice([0,0,0,1,2,3,4])),nl.random()])
    if len(car)>210: break
for b in BL:   # ivy hanging off the roof edges
    if len(b)>6 or min(at(line,b[0]+dx,b[1]+dy) for dx in(-b[2]/2,0,b[2]/2) for dy in(-b[3]/2,0,b[3]/2))>110: continue
for h in H: 
    x,y=h['green'][0][:2]
fl_=[[*h['green'][1][:2],float(Dsamp(np.where(np.isnan(DT),G,DT),*h['green'][1][:2])[0]),h['tb'][0]+1.9,1,1,0,0] for h in H]
f_=lambda L:[[round(float(v),3) for v in r] for r in L]
json.dump(dict(tree=f_(tree),shrub=f_(shr),tuft=f_(tuft),rock=f_(rock),car=f_(car),flag=f_(fl_),cable=[[[round(float(c),2) for c in p] for p in L] for L in cab]),open('data/props.json','w'))
print({k:len(v) for k,v in dict(tree=tree,shr=shr,tuft=tuft,rock=rock,car=car).items()})
g=json.load(open('data/geo.json'));g.update(ao=dict(n=[nx,ny,nz],o=[X0+.5,Y0+.5,-36],s=[gs,gs,6]),h2=[W//2,Hh//2]);json.dump(g,open('data/geo.json','w'))
json.dump(dict(B=BL,COL=COL,TR=TR),open('data/solids.json','w'),default=float)
