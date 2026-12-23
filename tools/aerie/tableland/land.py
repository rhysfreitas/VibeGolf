exec(open('golf.py').read())
import cv2,json
from scipy.ndimage import gaussian_filter,map_coordinates
X0,Y0,NX,NY=30,110,1480,1380
xs=X0+np.arange(NX,dtype=np.float32);ys=Y0+np.arange(NY,dtype=np.float32);GX,GY=np.meshgrid(xs,ys)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def N(w,seed,o=3):
    r=np.random.RandomState(seed);a=np.zeros((NY,NX),np.float32);k=1.
    for i in range(o):
        s=w/2.2**i;g=r.rand(int(NY/s)+4,int(NX/s)+4).astype(np.float32);a+=k*cv2.warpAffine(g,np.float32([[1/s,0,1],[0,1/s,1]]),(NX,NY),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP);k*=.5
    return (a-a.mean())/a.std()*.5
def sd(poly,pad=70,out=None):       # signed distance to a polygon on the 1 m grid (minus inside), exact, in its own window
    poly=[poly] if poly.geom_type=='Polygon' else list(poly.geoms);D=np.full((NY,NX),pad*1.,np.float32)
    for p in poly:
        x0,y0,x1,y1=p.bounds;i0,i1=max(0,int(x0-pad-X0)),min(NX,int(x1+pad-X0)+2);j0,j1=max(0,int(y0-pad-Y0)),min(NY,int(y1+pad-Y0)+2)
        if i1<=i0 or j1<=j0: continue
        x,y=GX[j0:j1,i0:i1],GY[j0:j1,i0:i1];d=np.full(x.shape,1e9,np.float32);ins=np.zeros(x.shape,bool)
        for ring in [p.exterior,*p.interiors]:
            c=A(ring.coords)
            for a,b in zip(c[:-1],c[1:]):
                e=b-a;L=(e**2).sum()
                if L<1e-9: continue
                t=np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/L,0,1);d=np.minimum(d,(x-a[0]-t*e[0])**2+(y-a[1]-t*e[1])**2)
                if a[1]!=b[1]: ins^=((a[1]>y)!=(b[1]>y))&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])
        d=np.sqrt(d);D[j0:j1,i0:i1]=np.minimum(D[j0:j1,i0:i1],np.where(ins,-d,d))
    return D
sm=lambda pts,r:Polygon(pts).buffer(0).buffer(-r).buffer(2*r).buffer(-r)
# natural outlines (Rhys, 22 December 2026: curves are welcome; only a hole that goes round in a circle isn't): corners worn off, then a slow wander in and out
def wear(P,n=3,closed=True):
    P=A([p[:2] for p in P],float)
    for _ in range(n):
        a,b=(P,np.roll(P,-1,0)) if closed else (P[:-1],P[1:]);q=np.stack([a*.75+b*.25,a*.25+b*.75],1).reshape(-1,2);P=q if closed else np.r_[P[:1],q[1:-1],P[-1:]]
    return P
def flow(pts,amp,wl,grow=0.,seed=0):
    p=Polygon(wear(Polygon(pts).buffer(0).exterior.coords[:-1])).buffer(grow);r=p.exterior;n=max(24,int(r.length/1.2));s=np.arange(n)/n;q=A([r.interpolate(t,normalized=True).coords[0] for t in s]);d=np.roll(q,-1,0)-np.roll(q,1,0);d/=np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6)
    R_=np.random.RandomState(int(abs(q[0,0]*13+q[0,1]*7))+seed);K=max(2,int(round(r.length/wl)));w=sum(np.sin(2*np.pi*k*s+R_.uniform(0,6.28))*R_.uniform(.5,1) for k in range(max(2,K-1),K+3))/2.;out=q+np.c_[d[:,1],-d[:,0]]*(w*amp)[:,None];z=Polygon(out).buffer(0);return max(z.geoms,key=lambda g:g.area) if z.geom_type!='Polygon' else z
def fairp(f):
    p=Polygon(f).buffer(0);q=p.buffer(-9).buffer(23).buffer(-14);return flow((q if q.geom_type=='Polygon' and q.area>.8*p.area else p).exterior.coords[:-1],3.4,58,1.5)
greenp=lambda g:flow(g,2.1,34,1.2)
bunkp=lambda b:flow(b,.085*np.sqrt(Polygon(b).area),24,1.3)
poolp=lambda:flow(POOL,1.2,24,.8)
RIV[0]=[(*p,0) for p in wear(RIV[0],3,False)]
layers=[]
n1,n2,n3=N(75,1,2),N(26,2,2),N(150,3,1)
# one slow warp for every piece, so a crack's two sides still match: rims and breaks wander like weathered rock. Held still round greens, tees, landing spots and falls
from scipy.ndimage import distance_transform_edt
_k=np.ones((NY,NX),np.uint8)
def _hold(P_,r):
    for x,y in P_: cv2.circle(_k,(int(x-X0),int(y-Y0)),int(r),0,-1)
for h in H: cv2.fillPoly(_k,[np.int32(A(h['green'])-[X0,Y0])],0);_hold([t[:2] for t in h['tees']],7)
_hold([t[1] for v in TG.values() for t in v],17);_hold([RIV[0][-1][:2],*FALLS[0]['p'],(1304,866),(1306,884)],9);_hold([F7(b,-w+9+o) for a,b,z,o,w in ST],9)
_f=ss(5,48,distance_transform_edt(_k)).astype(np.float32);WX=_f*(17*N(105,61,1)+5.5*N(36,62,1));WY=_f*(17*N(105,63,1)+5.5*N(36,64,1))
bend=lambda d:cv2.remap(d,(GX-X0+WX).astype(np.float32),(GY-Y0+WY).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def worn(p,r=None): r=r or min(16,.10*np.sqrt(p.area));q=p.buffer(-r).buffer(2*r).buffer(-r);return q if q.area>.8*p.area else p
for L in range(3):
    m=np.full((NY,NX),70.,np.float32);T=np.full((NY,NX),-300.,np.float32);D0=np.zeros((NY,NX),np.float32);t0=np.zeros((NY,NX),np.float32);own=np.full((NY,NX),-1,np.int16)
    for bi,b in enumerate(B):
        if b['layer']!=L: continue
        d=bend(sd(worn(b['poly'],b.get('wr'))));z=b['z']+b['sx']*(GX-b['at'][0])+b['sy']*(GY-b['at'][1])
        if b.get('fn')=='split':
            w=np.maximum(0,846-GX);side=ss(-6,6,GY-(268+w*.09));z=z+w*(.013*side-.034*(1-side))
        z=z+b['und']*(1.25*n1+.38*n2)
        dm=max(12.,-float(d.min()));dep=b['D']*np.clip(-d/dm,0,1)**.42
        take=(d<m)&~((m<0)&(own>=0));m2=np.minimum(m,d);T=np.where(take,z,T);D0=np.where(take,dep,D0);t0=np.where(take,b['t'],t0);own=np.where(take,bi,own);m=m2
    layers.append(dict(m=m,T=T,D=D0,t=t0,own=own))
def samp(A_,x,y):
    x=np.asarray(x,float);r=map_coordinates(A_,[np.atleast_1d(np.asarray(y,float)-Y0),np.atleast_1d(x-X0)],order=1,mode='nearest');return r if x.ndim else r[0]
import sys;sys.path.insert(0,'../../greens');import greens as GRN
GD=GRN.load('greens.json');GQ={}
dF=[np.full((NY,NX),70.,np.float32) for _ in range(2)];dG=[a.copy() for a in dF];dB=[a.copy() for a in dF];dT=[a.copy() for a in dF];dR=[a.copy() for a in dF]
for h in H: h['L']=1 if h['n']==9 else 0
# river on the mountain, and on each of the steps
rl=LineString([p[:2] for p in RIV[0]]);dR[1]=sd(rl.buffer(RIVW[0],cap_style=2));T1=layers[1]['T'];flat=gaussian_filter(T1,18);water=[]
STR=[]                              # river down the steps: one straight gutter a slab
for i,(a,b,z,o,w) in enumerate(ST):
    t=-w+9+o;u_=b-a;p=[tuple(q) for q in wear([F7(a+(9 if i==0 else 1),t),F7(a+u_*.25,t+7),F7(a+u_*.55,t-5),F7(a+u_*.8,t+6),F7(b-2.5,t+2)],3,False)];STR.append(p);dR[0]=np.minimum(dR[0],sd(LineString(p).buffer(3.8,cap_style=2)))
dP=sd(poolp());dR[0]=np.minimum(dR[0],dP);UO=LineString([(1296,840),(1304,866),(1306,884)]);dR[0]=np.minimum(dR[0],sd(UO.buffer(4,cap_style=2,join_style=2)))
for L in(0,1): layers[L]['T']=layers[L]['T']-2.1*ss(1.8,-1.6,dR[L])
for h in H:                         # tees, greens, fairways, sand
    T=layers[h['L']]['T'];L=h['L'];h['fz']=[]
    g=greenp(h['green']);g=affinity.scale(g,.84,.84) if g.area>1000 else g;q=None
    if h['n'] in GD:                    # greens.json: the green, its surface and the sand beside it
        A_=sd(g);q=GQ[h['n']]=GRN.Green(GD[h['n']],own=lambda x,y,A_=A_:samp(A_,np.ravel(x),np.ravel(y)).reshape(np.shape(x)),seed=h['n'])
        if not q.q.get('keep'): h['bk']=[b for b in h['bk'] if bunkp(b).distance(g)>14]
        g=Polygon(GRN.edge(q)).buffer(0)
    h['gp']=g;d=sd(g);c=A(g.centroid.coords[0]);h['pin']=[float(c[0]),float(c[1])];z=float(samp(gaussian_filter(T,5) if h['n']!=6 else T,*c))+.55;h['gz']=z
    k=(ss(13,1.5,d) if q is None else np.maximum(ss(13,1.5,d),ss(6,2,q.sdb(GX,GY))*(d<16)))*(layers[L]['m']<6);gg=z+q.z(GX,GY) if q is not None else z+h['gs'][0]*(GX-c[0])+h['gs'][1]*(GY-c[1])+.20*n2+.10*np.sin((GX-c[0])*.13+h['n'])*np.cos((GY-c[1])*.12);T[:]=T*(1-k)+gg*k;dG[L]=np.minimum(dG[L],d)
    if h['fw']:
        d=np.maximum(np.minimum.reduce([sd(fairp(f)) for f in h['fw']]),layers[L]['m']+5.5);dF[L]=np.minimum(dF[L],d)
    nx=h['line'][1] if len(h['line'])>1 else h['pin']
    lip=set()                                                          # any other tee is a mound you can see from
    if h['n'] in LIPS:                  # stand the tees up near the lip in front of them, so you look over it, not at it
        for it,t in enumerate(h['tees'][:2 if h['n']==4 else 4]):
            u=A(nx,float)-A(t[:2]);u/=np.hypot(*u);d=0
            while d<34 and samp(layers[L]['m'],*(A(t[:2])+u*d))<-.8 and samp(T,*(A(t[:2])+u*(d+2.5)))>samp(T,*(A(t[:2])+u*d))-3: d+=.4
            if d<34: h['tees'][it]=tuple(A(t[:2])+u*(d-5.4-BACK.get(h['n'],0)*(it==0)));lip.add(it)
        for K in('line','bold'):
            if h.get(K): h[K][0]=h['tees'][0]
    h['tz']=[]
    for it,t in enumerate(h['tees']):
        tip=it==4                                                       # the tips: a bigger pad, 2.6 m up
        u=A(nx,float)-A(t[:2]);u/=np.hypot(*u);q=Polygon([tuple(A(t[:2])+u*a+A([-u[1],u[0]])*b) for a,b in(((-6.2,-5.2),(-6.2,5.2),(6.2,5.2),(6.2,-5.2)) if tip else ((-5,-3.6),(-5,3.6),(3.6,3.6),(3.6,-3.6)))]);d=sd(q);z=float(samp(gaussian_filter(T,3),*t[:2]))+(2.6 if tip else 1.1+BACK.get(h['n'],0)*(it==0)*.2 if it in lip else (2.2,2.6,1.,.6)[it]);k=ss(9.5 if tip else 5.5 if it in lip else 8.,.6,d);T[:]=T*(1-k)+z*k;dT[L]=dT[L] if tip else np.minimum(dT[L],d);h['tz'].append([float(t[0]),float(t[1]),float(np.arctan2(u[1],u[0])),z])
    for b in list(h['bk'])+[Polygon(b).buffer(0) for b in (GRN.polys(GQ[h['n']]) if h['n'] in GQ else [])]:
        d=sd(b if isinstance(b,Polygon) else bunkp(b));dB[L]=np.minimum(dB[L],d);T-=1.7*ss(.3,-2.6,d)-.30*ss(3.5,.6,d)*ss(-.4,.6,d)
GRN.save('data/greens.json',GQ)
turf=[np.minimum.reduce([dF[L],dG[L]-3,dT[L]-1]) for L in(0,1)]
if __name__=='__main__':
    for L in range(3):
        l=layers[L];rough=gaussian_filter(l['T'],1.2)
        J=cv2.dilate(l['T'],np.ones((9,9)))-cv2.erode(l['T'],np.ones((9,9)));(ss(5,8,J)*(l['m']<4)).astype(np.float32).tofile(f'data/J{L}.f32');(turf[L] if L<2 else np.full((NY,NX),70.,np.float32)).astype(np.float32).tofile(f'data/u{L}.f32')
        for k in 'mTDt': l[k].astype(np.float32).tofile(f'data/{k}{L}.f32')
    for L in(0,1):
        S=np.full((NY,NX),0,np.uint8);S[layers[L]['m']<0]=1;S[(turf[L]<7)&(layers[L]['m']<0)]=1;S[dF[L]<0]=2;S[dG[L]<3]=2;S[dG[L]<0]=3;S[dT[L]<0]=2;S[dB[L]<0]=4;S[dR[L]<0]=5;S[layers[L]['m']>=0]=6;S.tofile(f'data/surf{L}.u8')
        z=layers[L]['T'];z=np.where(layers[L]['m']<.5,z,-220);z.astype(np.float32).tofile(f'data/ground{L}.f32')
    out=[]
    for h in H:
        Ln=A([p[:2] for p in h['line']],float);Ln[-1]=h['pin'];h['line']=Ln.tolist();h['len']=float(np.hypot(*np.diff(Ln,axis=0).T).sum());rest=h['len']-np.hypot(*(Ln[1]-Ln[0]));h['ty']=[round(yd(np.hypot(Ln[1][0]-t[0],Ln[1][1]-t[1])+rest)) for t in h['tees']]
        if h['bold']: Q=A([p[:2] for p in h['bold']],float);Q[-1]=h['pin'];h['bold']=Q.tolist();h['byd']=round(yd(np.hypot(*np.diff(Q,axis=0).T).sum()))
        T=layers[h['L']]['T'];f=(dF[h['L']]<-1)&(sum(1 for _ in[0])>0);msk=np.zeros((NY,NX),bool)
        for q in h['fw']: msk|=sd(sm(q,5))<-1
        gy,gx=np.gradient(gaussian_filter(T,1));st=''
        if msk.any():
            jj,ii=np.where(msk);P=np.c_[xs[ii],ys[jj]];seg=[(Ln[i],Ln[i+1]) for i in range(len(Ln)-1)];ds=[];
            for a,b in seg: e=b-a;t=np.clip(((P-a)@e)/(e@e),0,1);ds.append(np.hypot(*(P-a-t[:,None]*e).T))
            w=np.argmin(ds,0);U=A([(b-a)/np.hypot(*(b-a)) for a,b in seg])[w];g=np.c_[gx[jj,ii],gy[jj,ii]];cr=np.abs(g[:,0]*-U[:,1]+g[:,1]*U[:,0])*100;st=f'level {100*(cr<1).mean():.0f}% side {np.median(cr):.1f}%';h['level']=round(100*(cr<1).mean());h['side']=round(float(np.median(cr)),1)
        jj,ii=np.where(sd(h['gp'])<-2.5);gs=np.hypot(gx[jj,ii],gy[jj,ii])*100;h['gslope']=round(float(np.median(gs)),1);h['garea']=int((sd(h['gp'])<0).sum())
        print(h['n'],h['name'],'par',h['par'],h['ty'],'bold',h.get('byd'),'tee z %.0f green z %.0f'%(h['tz'][0][3],h['gz']),st,'green',h['garea'],'m2 slope',h['gslope']);out.append(h)
    [h.pop('gp') for h in H];print('par',sum(h['par'] for h in H),'yd',sum(h['ty'][0] for h in H),[sum(h['ty'][i] for h in H) for i in range(5)])
    json.dump(out,open('data/holes.json','w'));json.dump(dict(x0=X0,y0=Y0,w=NX,h=NY,riv=RIV,strm=STR),open('data/land.json','w'))
    np.savez_compressed('data/masks.npz',**{f'{n}{L}':v[L] for n,v in(('F',dF),('G',dG),('B',dB),('T',dT),('R',dR)) for L in(0,1)})
