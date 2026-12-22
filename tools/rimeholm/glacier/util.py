import numpy as np,cv2
R=.5;X0,Y0,X1,Y1=250.,-60.,1450.,2040.
W=int((X1-X0)/R)+1;H=int((Y1-Y0)/R)+1
def noise(shape,cell,seed,oct=4,gain=.5):
    h,w=shape;o=np.zeros(shape,np.float32);a=1;t=0
    for k in range(oct):
        c=cell/2**k
        if c<1.5: break
        r=np.random.default_rng(seed*31+k);g=r.random((int(h/c)+4,int(w/c)+4)).astype(np.float32)
        M=np.float32([[1/c,0,1.5],[0,1/c,1.5]]);o+=a*cv2.warpAffine(g,M,(w,h),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP);t+=a;a*=gain
    return o/t-.5
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def spline(P,n=10,closed=True):
    P=np.array(P,float);N=len(P);o=[]
    for i in range(N if closed else N-1):
        g=lambda k:P[(i+k)%N] if closed else P[min(max(i+k,0),N-1)]
        a,b,c,d=g(-1),g(0),g(1),g(2)
        for t in np.arange(n)/n: o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    if not closed: o.append(P[-1])
    return np.array(o)
def win(P,m):
    P=np.array(P);a=np.maximum(((P.min(0)-m-[X0,Y0])/R).astype(int),0);b=np.minimum(((P.max(0)+m-[X0,Y0])/R).astype(int)+2,[W,H]);return slice(a[1],b[1]),slice(a[0],b[0])
def grid(w): 
    x=X0+R*np.arange(w[1].start,w[1].stop);y=Y0+R*np.arange(w[0].start,w[0].stop);return np.meshgrid(x.astype(np.float32),y.astype(np.float32))
def psd(P,X,Y):   # exact signed distance, + inside
    P=np.asarray(P,np.float32);d=np.full(X.shape,1e9,np.float32);s=np.zeros(X.shape,bool)
    for i in range(len(P)):
        a,b=P[i-1],P[i];ex,ey=b-a;wx=X-a[0];wy=Y-a[1];t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-9),0,1);d=np.minimum(d,(wx-ex*t)**2+(wy-ey*t)**2)
        c=((a[1]>Y)!=(b[1]>Y));s^=c&(X<(b[0]-a[0])*(Y-a[1])/(b[1]-a[1]+1e-12)+a[0])
    d=np.sqrt(d);return np.where(s,d,-d)
def pline(P,X,Y,*V):   # distance to a line, values along it, signed side
    P=np.asarray(P,float);d=np.full(X.shape,1e9,np.float32);v=[np.zeros(X.shape,np.float32) for _ in V];sd=np.zeros(X.shape,np.float32)
    for i in range(len(P)-1):
        a,b=P[i],P[i+1];ex,ey=b-a;wx=X-a[0];wy=Y-a[1];t=np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-9),0,1);q=np.hypot(wx-ex*t,wy-ey*t);m=q<d;d=np.where(m,q,d);sd=np.where(m,np.sign(ex*wy-ey*wx),sd)
        for k,A in enumerate(V): v[k]=np.where(m,A[i]+(A[i+1]-A[i])*t,v[k])
    return d,sd,v
def rbf(pts,X,Y,sm=0.):
    p=np.array(pts,float);n=len(p);c=p[:,:2].mean(0);S=60.;q=(p[:,:2]-c)/S
    f=lambda r2:.5*r2*np.log(r2+1e-9);A=np.zeros((n+3,n+3));A[:n,:n]=f(((q[:,None]-q[None])**2).sum(-1))+sm*np.eye(n);A[:n,n]=1;A[:n,n+1:]=q;A[n:,:n]=A[:n,n:].T
    w=np.linalg.solve(A+1e-9*np.eye(n+3),np.r_[p[:,2],0,0,0]);x=(X-c[0])/S;y=(Y-c[1])/S;o=w[n]+w[n+1]*x+w[n+2]*y
    for i in range(n): o=o+w[i]*f((x-q[i,0])**2+(y-q[i,1])**2)
    return o.astype(np.float32)
