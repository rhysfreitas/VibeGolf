# noise, splines and distance helpers (from the Rimrock look test)
# Bakes the Rimrock look test: geometry + masks. x right, f forward (world z = -f), metres.
import numpy as np, json, cv2, sys
from scipy.ndimage import distance_transform_edt as edt, map_coordinates, gaussian_filter1d, gaussian_filter
from skimage.measure import find_contours
rs=np.random.RandomState(7)
# ---------- noise ----------
_N=rs.rand(512,512).astype(np.float32)
def vn(x,y):
    x=np.asarray(x,np.float32);y=np.asarray(y,np.float32);xi=np.floor(x).astype(int);yi=np.floor(y).astype(int);fx=x-xi;fy=y-yi
    fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);a=_N[yi&511,xi&511];b=_N[yi&511,(xi+1)&511];c=_N[(yi+1)&511,xi&511];d=_N[(yi+1)&511,(xi+1)&511]
    return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy
def fbm(x,y,o=4):
    s=0;a=.5;t=0
    for i in range(o): s=s+a*vn(np.asarray(x)*2**i+i*17.3,np.asarray(y)*2**i+i*9.1);t+=a;a*=.5
    return s/t
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def spline(P,n=12,closed=True):   # Catmull-Rom
    P=np.array(P,float);N=len(P);out=[]
    for i in range(N if closed else N-1):
        p=[P[(i+j)%N] if closed else P[min(max(i+j,0),N-1)] for j in(-1,0,1,2)]
        for t in np.linspace(0,1,n,endpoint=False):
            out.append(.5*((2*p[1])+(-p[0]+p[2])*t+(2*p[0]-5*p[1]+4*p[2]-p[3])*t*t+(-p[0]+3*p[1]-3*p[2]+p[3])*t**3))
    return np.array(out)
