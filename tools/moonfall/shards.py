# The pieces of the moon as triangles: a cratered crust, broken walls and an inner face of crystal. Game detail.
from land import *
SOLID=('dish','crust','turtle')      # their upper face is ground in the hole's own map
def shmesh(sh,i,fine=1.):
    size=sh['B'].max(); nm=sh['name']; named=nm not in('wood','stray')
    nt=int({'shell':240}.get(nm,180 if named else 72 if size>30 else 40)*fine); nr={'shell':24}.get(nm,14 if named else 6 if size>30 else 4); nw=5 if named else 2
    th=np.arange(nt)*2*np.pi/nt; at=lambda A:np.interp(th*360/np.pi,np.arange(721),np.r_[A,A[0]]); B,Hh=at(sh['B']),at(sh['H']); g=np.random.default_rng(900+i); u_=np.linspace(0,1,nr)
    if not named: u_=np.linspace(0,1,nr)
    if sh['H'].max()==0: u_=np.r_[0,np.linspace(.09,1,nr-1)]      # one point in the middle, then rings
    r=Hh+(B-Hh)*u_[:,None]; U=r*np.cos(th); Vv=r*np.sin(th); q=(sh['seed']*13.7,sh['seed']*5.1); sz=size
    out=np.full(U.shape,sh['R'])+sz*.012*fbm(U+1000+q[0]*50,Vv+1000,sz*.5,4,1)
    for _ in range(46 if size>45 else 8):
        rr=min(sz*.035*g.pareto(1.6)+sz*.03,sz*.26); a,b=g.uniform(-sz,sz,2); d=np.hypot(U-a,Vv-b)/rr; out+=rr*np.where(d<1,.20*(d*d-1),0)+rr*.09*np.exp(-((d-1.02)/.17)**2)
    inn_=np.full(U.shape,sh['R']-sh['t'])+sz*.02*fbm(U+3000,Vv*3+3000,sz*.35,4,3); out=np.maximum(out,sh['R']-sh['t']*.5)
    dr_=np.gradient(r,axis=0); sg=np.clip(.55*np.abs(dr_).mean(1)/np.maximum(r.mean(1)*2*np.pi/nt,1e-3),0,nt)      # no finer round than across, or it creases like a fan
    for i_ in range(nr):
        for A_ in(out,inn_): A_[i_]=gaussian_filter(A_[i_],sg[i_],mode='wrap')
    if nm=='dish': inn_[:]=sh['R']-sh['t']-.05; out=np.minimum(out,sh['R']+1)
    if nm in('crust','turtle'): out[:]=sh['R']-(3.2 if nm=='crust' else 2.2)
    k=np.linspace(0,1,nw+2)[:,None]; k2=np.clip(k,0,1); bow=np.interp(k,[0,.35,.7,1],[0,.35,.1,0])
    wall=lambda E,sg:(out[-1 if sg>0 else 0]*(1-k)+inn_[-1 if sg>0 else 0]*k, E+sg*sh['t']*(.30*bow+.22*np.sin(np.pi*k)*n1(np.cos(th)[None]*size/11+k*5+q[1],np.sin(th)[None]*size/11+k*3+q[0],1.,i)))
    P,N,UV,A,F=[],[],[],[],[];nb=0
    def put(RR,RA,uv,inn,dep,flip,ring=False):
        nonlocal nb
        m=RR.shape[0]; u=RA*np.cos(th)/sh['R'];v=RA*np.sin(th)/sh['R']; dr=sh['n']+np.tan(u)[...,None]*sh['a']+np.tan(v)[...,None]*sh['b']; dr/=np.linalg.norm(dr,axis=-1)[...,None]; p=sh['c']-sh['R']*sh['n']+RR[...,None]*dr
        dt=np.roll(p,-1,1)-np.roll(p,1,1); ds=np.gradient(p,axis=0); n=np.cross(ds,dt); n/=np.linalg.norm(n,axis=-1)[...,None]+1e-9; n=-n if flip else n; k0=np.linalg.norm(ds[0],axis=-1)>0; n[0]=np.where(np.linalg.norm(p[0]-np.roll(p[0],1,0),axis=-1)[:,None]<1e-6,(n[1].mean(0)/np.linalg.norm(n[1].mean(0)))[None],n[0])
        ix=np.arange(m*nt).reshape(m,nt)+nb; nx=np.roll(ix,-1,1); a,b,c,d=ix[:-1],ix[1:],nx[1:],nx[:-1]; T=np.concatenate([np.stack([a,b,c],-1).reshape(-1,3),np.stack([a,c,d],-1).reshape(-1,3)])
        P.append(p.reshape(-1,3));N.append(n.reshape(-1,3));UV.append(np.stack(np.broadcast_arrays(*uv),-1).reshape(-1,2));A.append(np.stack(np.broadcast_arrays(inn,dep),-1).reshape(-1,2));F.append(T);nb+=m*nt
    z=np.zeros(U.shape); put(out,r,(U/sz,Vv/sz),z,z,False)
    wr,wa=wall(B,1); put(wr,wa,(np.cos(th)*(B+k*sh['t'])/sz,np.sin(th)*(B+k*sh['t'])/sz),np.interp(k,[0,.2,1],[0,1,1])*np.ones(wr.shape),.9*np.ones(wr.shape),False)
    dp=(.34+.62*S((u_[:,None]-.45)/.55)+.18*fbm(U+500,Vv+500,sz*.6,3,2))*(.75 if nm=='dish' else 1); put(inn_,r,(U/sz,Vv/sz),z+1,dp,True)
    if sh['H'].max()>0: hr,ha=wall(Hh,-1); put(hr,ha,(np.cos(th)*(Hh-k*sh['t'])/sz,np.sin(th)*(Hh-k*sh['t'])/sz),np.ones(hr.shape),1.1*np.ones(hr.shape),True)
    P,N,UV,A,F=[np.concatenate(q) for q in(P,N,UV,A,F)]
    return P,N,UV,A,F,size
def outside(sh,p):   # metres from points (n,3) to the shard, 0 inside it: taken in its own frame, a little on the short side
    r,u,v=sh_local(sh,p); e=np.maximum(np.maximum(r-sh['R'],sh['R']-sh['t']-r),0); w=np.maximum(sh_in(sh,u,v),0)*np.minimum(r/sh['R'],1); return np.where((p-(sh['c']-sh['R']*sh['n']))@sh['n']>0,np.hypot(e,w),99.)
