# the bands of rock over the two openings
def archmesh(f):
    c=np.array(f['c'],float);u=np.array(f['u'],float);n=np.array([-u[1],u[0]]);h=f['half'];op=f['open'];w=f['w'];br=f.get('bridge');base=f['base']-3;nt=150 if br else 110
    th=np.linspace(0,np.pi,nt);inn=np.c_[-np.cos(th)*h,np.sin(th)**.82*(op+3)];
    topz=f['top']-base
    if br: ox=-np.cos(th)*(h+58);oz=np.minimum(np.sin(th)**.5*topz*1.6,topz+.0*th);oz=topz-9*ss(.62,.30,np.minimum(th,np.pi-th))-0*oz;oz=np.where(np.sin(th)<.02,topz*.5,oz)
    else: ox=-np.cos(th)*(h+w*1.7);oz=np.sin(th)**.55*topz
    out=np.c_[ox,oz];nr=12;ring=[]
    # section round the band: front face in->out, across the top, back face out->in, under the arch
    sec=[(t,-1) for t in np.linspace(0,1,nr)]+[(1,q) for q in np.linspace(-1,1,7)[1:-1]]+[(t,1) for t in np.linspace(1,0,nr)]+[(0,q) for q in np.linspace(1,-1,9)[1:]]
    P=np.zeros((nt,len(sec),3),np.float32);S=np.zeros((nt,len(sec)));V=np.zeros((nt,len(sec)));L=np.r_[0,np.cumsum(np.hypot(*np.diff(inn*1.1,axis=0).T))]
    for k,(t,q) in enumerate(sec):
        p=inn*(1-t)+out*t;rnd=w*(1-.16*abs(2*t-1)**4);xy=c+u*p[:,[0]]+n*(q*rnd);P[:,k]=np.c_[xy[:,0],base+p[:,1],xy[:,1]];S[:,k]=p[:,0]*(1 if t>0 else .55)+q*w*(1 if t==0 or t==1 else .3);V[:,k]=P[:,k,1]
    y=P[...,1];b=np.clip(np.searchsorted(by,y)-1,0,len(by)-1);o=1.7*(bh[b]-.5)+2.6*(fbm(S/9+c[0],y/14,3)-.5)*2*.7+1.4*(dsamp(S/TS,y/TS)-.5)
    if br: o=np.where(y>base+topz-6,o*.15,o)
    N=gridnormals(P);nn=np.array([n[0],0,n[1]])
    fr=np.arange(len(sec))<nr
    if np.median((N[:,2:nr-2]@nn))>0: N=-N
    P=P+N*o[...,None];P[:,-1]=P[:,0];N=gridnormals(P)
    if np.median((N[:,2:nr-2]@nn))>0: N=-N
    fp=P.reshape(-1,3);fn=N.reshape(-1,3);top_=(N[...,1]>.8)&(y>base+topz*.9);sky=np.clip(skyvis(fp,fn,2.)*1.05,.25,1).reshape(y.shape);ap=top_*(1. if br else .7)
    UV=np.stack([(S+.35*np.abs(P[...,0]-c[0]))/TS,V/TS],2);return dict(P=P,sky=sky,ap=ap,UV=UV,N=N,c=c,y=f['base']+op*.6)
ARCH=[archmesh(f) for f in FIN]
