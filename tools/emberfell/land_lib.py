import numpy as np,cv2,ctypes,json
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as gf,map_coordinates
from scipy.interpolate import PchipInterpolator as PI,CubicSpline
nz=ctypes.CDLL('./nz.so');F32=np.float32
def _p(a): return a.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
def fbm(x,y,o=3):
    x=np.ascontiguousarray(np.broadcast_to(np.asarray(x,F32),np.broadcast(x,y).shape),F32);y=np.ascontiguousarray(np.broadcast_to(np.asarray(y,F32),x.shape),F32);r=np.empty(x.shape,F32);nz.fbm(_p(x),_p(y),_p(r),ctypes.c_long(x.size),o);return r
def cells(x,y,sp,jit=.55,seed=1):
    x=np.ascontiguousarray(x,F32);y=np.ascontiguousarray(y,F32);r=[np.empty(x.shape,F32) for _ in range(4)];nz.cells(_p(x),_p(y),*[_p(q) for q in r],ctypes.c_long(x.size),ctypes.c_float(sp),ctypes.c_float(jit),seed);return r
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
