# the grid the land is worked out on (noise, exact distances), a smooth curve through points, and the shapes things.py builds with
import numpy as np,cv2
from shapely.geometry import Polygon,MultiPolygon
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
_r=np.random.default_rng(7);_L=_r.random((512,512)).astype(np.float32)
class Grid:
    def __init__(s,x0,y0,x1,y1,r):
        s.x0,s.y0,s.r=x0,y0,r;s.w=int(round((x1-x0)/r));s.h=int(round((y1-y0)/r));s.x=(x0+r*np.arange(s.w)).astype(np.float32);s.y=(y0+r*np.arange(s.h)).astype(np.float32);s.X,s.Y=np.meshgrid(s.x,s.y)
    def n(s,sc,sd=0,ax=1.,rot=0.):      # value noise 0..1, sc metres; ax stretches along rot
        c,k=np.cos(rot),np.sin(rot);u=((s.X*c+s.Y*k)/(sc*ax)+sd*37.3)%512;v=((-s.X*k+s.Y*c)/sc+sd*61.7)%512
        fu=np.floor(u);fv=np.floor(v);du=u-fu;dv=v-fv;du=du*du*(3-2*du);dv=dv*dv*(3-2*dv)
        return cv2.remap(_L,(fu+du).astype(np.float32),(fv+dv).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)
    def fb(s,sc,sd=0,o=3,ax=1.,rot=0.):
        a=0;t=0
        for i in range(o): a=a+s.n(sc/2.03**i,sd+i*3.1,ax,rot)*.5**i;t+=.5**i
        return a/t
    def cell(s,sc,sd=0,rot=0.):
        c,k=np.cos(rot),np.sin(rot);u=np.floor((s.X*c+s.Y*k)/sc+sd*7.7).astype(int)&511;v=np.floor((-s.X*k+s.Y*c)/sc+sd*3.3).astype(int)&511;return _L[v,u]
    def sd(s,poly,rr=None):              # signed distance, + inside
        rr=rr or max(1.,s.r);w=int(s.w*s.r/rr)+1;h=int(s.h*s.r/rr)+1;m=np.zeros((h,w),np.uint8)
        polys=[poly] if isinstance(poly,Polygon) else list(poly.geoms)
        k=8
        for p in polys:
            cv2.fillPoly(m,[np.round((np.array(p.exterior.coords)-[s.x0,s.y0])/rr*k).astype(np.int32)]+[np.round((np.array(i.coords)-[s.x0,s.y0])/rr*k).astype(np.int32) for i in p.interiors],1,shift=3)
        d=cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5);d=(d-np.sign(d)*.5)*rr
        d=cv2.GaussianBlur(d.astype(np.float32),(0,0),.8)
        if rr==s.r: return d[:s.h,:s.w]
        return cv2.remap(d,((s.X-s.x0)/rr),((s.Y-s.y0)/rr),cv2.INTER_LINEAR)
    def f(s,F,X=None): return cv2.remap(F,((s.X-0)),(s.Y),cv2.INTER_LINEAR)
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
# ---------- triangles
P=[];N=[];C=[];M=[];rng=np.random.default_rng(5);SOL=dict(cap=[],box=[])
def add(p,f,mat,col,nrm=None):
    p=np.asarray(p,np.float32);f=np.asarray(f);t=p[f]
    if nrm is None: n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;n=np.repeat(n[:,None],3,1)
    else: n=np.asarray(nrm,np.float32)[f]
    c=np.broadcast_to(np.asarray(col,np.float32),(len(f),3));P.append(t.astype(np.float32));N.append(n.astype(np.float32));C.append(c.copy());M.append(np.full(len(f),mat,np.uint8))
def tube(a,b,ra,rb,mat,col,n=7,cap=True):
    a=np.array(a,float);b=np.array(b,float);d=(b-a)/np.linalg.norm(b-a);u=np.cross(d,[0,0,1.] if abs(d[2])<.9 else [1.,0,0]);u/=np.linalg.norm(u);v=np.cross(d,u);t=np.linspace(0,2*np.pi,n,endpoint=False);q=np.cos(t)[:,None]*u+np.sin(t)[:,None]*v
    p=np.r_[a+q*ra,b+q*rb,[a],[b]];f=[]
    for i in range(n): j=(i+1)%n;f+=[[i,j,n+j],[i,n+j,n+i]]+([[2*n,j,i],[2*n+1,n+i,n+j]] if cap else [])
    add(p,f,5 if mat==4 else mat,col,np.r_[q,q,[-d],[d]] if not cap else None)      # 5: a round timber (4 is planking)
def hexa(p,mat,col): add(p,[[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[4,5,6],[4,6,7],[0,2,1],[0,3,2]],mat,col)
def box(o,ang,L,Wd,za,zb,mat,col,tp=1.): c,s=np.cos(ang),np.sin(ang);hexa([[o[0]+(a*L/2*k)*c-(b*Wd/2*k)*s,o[1]+(a*L/2*k)*s+(b*Wd/2*k)*c,z] for z,k in((za,1),(zb,tp)) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],mat,col)
