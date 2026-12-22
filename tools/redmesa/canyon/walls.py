# the drawn cliffs, as grids: columns along a wall, rows down it. canyon-world.js works out normals and texture
# coordinates from them. Three finenesses; every hole takes each 70 m stretch as fine as it is near.
WIN=70.;P_=[(0,0),(.03,.006),(.30,.045),(.315,.075),(.42,.17),(.435,.18),(.80,.235),(1.0,.30)]
class WL: pass
WALLS=[]
def wall(name,D,tf,bf,sel,inward,amp,rowf=1.,shape=P_,alc=None,small=False):
    for cn in find_contours(D,0):
        if len(cn)<(24 if small else 40): continue
        pts=np.c_[cn[:,1]*R+X0,cn[:,0]*R+Y0];closed=np.allclose(cn[0],cn[-1]);md='wrap' if closed else 'nearest'
        if closed: pts=pts[:-1]
        pts=gaussian_filter1d(pts,1.7,axis=0,mode=md)
        if closed: pts=np.r_[pts,pts[:1]]
        seg=np.r_[0,np.cumsum(np.hypot(*np.diff(pts,axis=0).T))]
        if not sel(pts[:,0],pts[:,1]).any(): continue
        w=WL();w.__dict__.update(name=name,D=D,tf=tf,bf=bf,sel=sel,inward=inward,amp=amp,rowf=rowf,shape=shape,alc=alc,small=small,pts=pts,seg=seg,closed=closed,cache={});WALLS.append(w)
FINE=[(1.0,.8),(2.1,1.6),(6.5,4.6)]
def strip(w,lod):   # the whole wall at one fineness: positions, sky, sun
    if lod in w.cache: return w.cache[lod]
    sp,rh=FINE[lod];sp*=w.rowf;rh*=w.rowf;md='wrap' if w.closed else 'nearest';L_=w.seg[-1];nw=max(1,int(round(L_/WIN)));per=max(3,int(round(L_/nw/sp)));n=nw*per;s=np.linspace(0,L_,n+1);sp=L_/n
    pts=np.c_[np.interp(s,w.seg,w.pts[:,0]),np.interp(s,w.seg,w.pts[:,1])];e=1.6;D=w.D
    g=np.c_[samp(D,pts[:,0]+e,pts[:,1])-samp(D,pts[:,0]-e,pts[:,1]),samp(D,pts[:,0],pts[:,1]+e)-samp(D,pts[:,0],pts[:,1]-e)];g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-6
    g=gaussian_filter1d(g,max(1,2.8/sp),axis=0,mode=md);g/=np.linalg.norm(g,axis=1,keepdims=True)+1e-6
    y0=w.tf(pts[:,0]-g[:,0]*2,pts[:,1]-g[:,1]*2);yb=w.bf(pts[:,0]+g[:,0]*7,pts[:,1]+g[:,1]*7);yo=y0
    if w.name=='rim':                                    # where the rim drops from one level to the next, a buttress closes the corner
        for k in range(1,int(16/sp)+1): y0=np.maximum(y0,np.maximum(np.roll(yo,k),np.roll(yo,-k))-2.6*k*sp)
        y0=np.where((y0-yo>2.5)&(yo-yb>5),y0,yo)
    Hh=gaussian_filter1d(np.clip(y0-yb,0,200),2/sp+.5,mode=md);ok=w.sel(pts[:,0],pts[:,1])&(Hh>1.7)
    iw=w.inward*(1 if lod<2 else 1.7);ins=np.array([-iw,-iw*.55,-iw*.25,-.9,-.25]);nI=5;mx=max(5,int(np.percentile(Hh[ok],95)/rh)) if ok.any() else 5;tt=np.linspace(.004,1.05,mx);M=nI+mx
    S=np.repeat(s[:,None],M,1);P=np.zeros((n+1,M,3),np.float32)
    for k,o in enumerate(ins):
        j=o*(1+.5*(fbm(s/5,k*3.1,2)-.5)*2);x=pts[:,0]+g[:,0]*j;y=pts[:,1]+g[:,1]*j;top=w.tf(x,y);top=np.where(y0>yo,np.maximum(top,np.minimum(top+(y0-yo)*(1+o/iw*.9),y0)),top);P[:,k]=np.c_[x,top+(.26 if k>1 else .16 if k==1 else -.8)*(1+.5*fbm(s/7,k*1.7,2)),y]
    dep=tt[None]*Hh[:,None];yy=y0[:,None]+.30-dep;wob=.9*(fbm(S[:,nI:]/40,yy*0+3,2)-.5)*2;b=np.clip(np.searchsorted(by,yy+wob)-1,0,len(by)-1)
    base=np.interp(tt,[p[0] for p in w.shape],[p[1] for p in w.shape])[None]*Hh[:,None];lvl=1+.55*(fbm(S[:,nI:]/33+7,yy*0,2)-.5)*2
    bw=3.5+6*vn(b*7.7,b*0+1.);cell=np.floor(S[:,nI:]/bw+vn(b*3.3,b*0+5.)*9);block=_N[(b*37)&511,(cell.astype(int)*53)&511];am=w.amp*np.clip(Hh/16,.25,1)[:,None]
    o=base*lvl+am*(2.0*(bh[b]-.5)+1.15*(block-.5)+1.7*(dsamp(S[:,nI:]/TS,yy/TS)-.5)+3.0*(fbm(S[:,nI:]/15,yy/34,3)-.5));o=o*ss(0,1.1,dep)
    if w.alc is not None:
        c,rw=w.alc;q=np.hypot(pts[:,0]-c[0],pts[:,1]-c[1])[:,None]/rw;zc=yb[:,None]-2;top=30*np.sqrt(np.clip(1-q**2,0,1));k=ss(1.,.80,(yy-zc)/np.maximum(top,.1))*(q<1);o=o*(1-k)-k*(15*np.sqrt(np.clip(1-q**2,0,1)))
    P[:,nI:]=np.stack([pts[:,0][:,None]+g[:,0][:,None]*o,yy,pts[:,1][:,None]+g[:,1][:,None]*o],2)
    if w.closed: P[-1]=P[0]
    N=gridnormals(P);flip=bool(np.median((N[:,nI+2:,0]*g[:,0][:,None]+N[:,nI+2:,2]*g[:,1][:,None]))<0)
    if flip: N=-N
    oo=np.zeros((n+1,M),np.float32);oo[:,nI:]=o-base*lvl;cav=np.clip(.72+.42*(oo-gaussian_filter(oo,(3/sp,2.2/rh)))/max(w.amp,.3),.32,1);cav[:,:nI]=1
    fp=P.reshape(-1,3);fn=N.reshape(-1,3);sky=(skyvis(fp,fn,1.6)*cav.reshape(-1)).reshape(n+1,M);sn=sunvis(fp,fn,2.).reshape(n+1,M)
    w.cache[lod]=dict(P=P,sky=sky,sun=sn,ok=ok,ds=sp,per=per,nw=nw,flip=flip,ins=ins,pts=pts,yt=y0,yb=yb);return w.cache[lod]
rough_top=lambda f:(lambda x,y:f(x,y,False))
flatlow=lambda x,y:low(x,y,False)
onspur=lambda x,y:(samp(dSP,x,y)<16)&(onsp(x,y)>.15)
inmap=lambda x,y:(x>-120)&(x<2420)&(y>-400)&(y<1930)
wall('rim',dC,flatlow,floor,lambda x,y:inmap(x,y)&~onspur(x,y),4.6,1.0,alc=((1948,705),60))
dBw=np.where(dC>-1,-abs(dC)-1,dBE);wall('bench',dBw,plateau,bench,lambda x,y:samp(dC,x,y)<-2.2,4.6,.95)
wall('kettle',dP,plateau,pothole,lambda x,y:x>0,3.2,.8,rowf=.9,shape=[(0,0),(.05,.02),(.4,.10),(1,.38)],small=True)
wall('mesa',-dM,mesa,flatlow,inmap,6.,1.6,rowf=1.5)
for nm,fn,z in(('knobA',knA,86),('knobB',knB,80)): wall(nm,fn(GX,GY).astype(np.float32),lambda x,y,z=z:z+3*(fbm(x/9,y/9,2)-.5)*2,bench,lambda x,y:x>0,5,1.0,small=True)
for a,bb,r_,z in SPIRES: wall('spire',np.where(np.hypot(GX-a,GY-bb)<40,circ(GX,GY,a,bb,r_)+2.2*(fbm(GX/6,GY/6,2)-.5)*2,20.).astype(np.float32),lambda x,y,z=z:z+0*x,flatlow,lambda x,y:x>0,2.2,.8,rowf=.8,shape=[(0,0),(.08,.02),(.5,.05),(1,.13)],small=True)
wall('fin',-dFin,fintop,flatlow,lambda x,y:x>0,3.5,.95,shape=[(0,0),(.05,.02),(.5,.05),(1,.10)],small=True)
say('walls',len(WALLS),'m',round(sum(w.seg[-1] for w in WALLS)))
# the doorway and the great arch: a grid round the band, texture coordinates given
exec(open('arches.py').read())
