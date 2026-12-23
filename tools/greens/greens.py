"""Greens and the sand beside them, drawn once for every land-first course (22 December 2026, the greens and bunkers audit).

A course keeps its designs in greens.json, a hole at a time, in the frame of the approach shot: metres from `at`, x to the right,
y away from the player. `at` and `dir` (the way the approach plays) are in the course's own axes.
  g      the outline as ellipses [x, y, half width, half length, turn in degrees clockwise], run together; null keeps the course's own
  b      sand: [bearing from the green's middle (0 = behind it, 90 = right, 180 = in front), gap to the green in metres (negative bites
         into it), along, across, kind ('blob', 'pot' or 'sq'), turn, extra depth]
  tilt   [which way it falls, per cent]
  form   ['step', [points], rise on its far side], ['ridge', [points], height (negative: a trough), half width],
         ['bowl', x, y, radius, depth], ['crown', x, y, radius, drop]
         null: the green keeps the surface the course itself gives it (`plain`)
  flags  where the flags go, the main one first
  keep   true: the course's own greenside sand stays and b adds to it
"""
import json,math,numpy as np,cv2
from scipy.ndimage import distance_transform_edt as edt,gaussian_filter as gf,map_coordinates
W=75.
def load(path): return {int(k):v for k,v in json.load(open(path)).items()}
def _grid(R): n=int(2*W/R)+1;y,x=np.mgrid[0:n,0:n];return -W+x*R,-W+y*R
def _ell(U,V,e):
    x,y,a,b,r=e;t=math.radians(r);dx,dy=U-x,V-y;return (np.hypot((dx*math.cos(t)-dy*math.sin(t))/a,(dx*math.sin(t)+dy*math.cos(t))/b)-1)*min(a,b)
def _blob(U,V,L,k=5.):
    g=None
    for e in L:
        d=_ell(U,V,e)
        if g is None: g=d
        else: h=np.clip(.5+.5*(g-d)/k,0,1);g=g*(1-h)+d*h-k*h*(1-h)
    return g
def _wob(U,V,seed,amp,wl):      # a wandering edge, the same at every resolution
    r=np.random.RandomState(seed);z=0
    for _ in range(7): a=r.uniform(0,6.283);f=6.283/(wl*r.uniform(.7,1.5));z=z+np.sin((U*math.cos(a)+V*math.sin(a))*f+r.uniform(0,6.283))
    return z*amp/1.87
def _sd(m,R): return edt(~m)*R-edt(m)*R
class Green:
    def __init__(s,q,south=False,own=None,seed=0):
        s.plain=q.get('form') is None;s.q=q=dict(q,form=q.get('form') or []);s.at=np.array(q['at'],float);s.u=np.array(q['dir'],float);s.u/=np.hypot(*s.u);s.r=np.array([-s.u[1],s.u[0]] if south else [s.u[1],-s.u[0]])
        R=s.R=.25;U,V=_grid(R);s.U,s.V=U,V
        if q.get('g'): g=_blob(U,V,q['g'])+_wob(U,V,900+seed,.35,13)<0
        else: X,Y=s.world(U,V);d=own(X,Y);L=cv2.connectedComponents((d<0).astype(np.uint8))[1];i=np.argmin(np.where(L>0,np.hypot(U,V),1e9));g=L==L.ravel()[i]
        s.mid=(U[g].mean(),V[g].mean());dg=_sd(g,R);s.sand=[];s.masks=[];al=np.zeros_like(g);dig=np.zeros(U.shape)
        for i,b in enumerate(q.get('b',[])):
            t=math.radians(b[0]);lo,hi=0.,70.
            f=lambda r:s._bunk(b,s.mid[0]+r*math.sin(t),s.mid[1]+r*math.cos(t),seed*31+i)
            for r in np.arange(64,1,-.5):
                m=f(r)
                if m.any() and dg[m].min()<=b[1]: break
            s.sand.append((s.mid[0]+r*math.sin(t),s.mid[1]+r*math.cos(t)));al|=m;s.masks.append(m)
            if len(b)>6: dig=np.maximum(dig,gf(m.astype(float),4)*b[6])
        g=g&~(cv2.dilate(al.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))>0)
        n,L,st,_=cv2.connectedComponentsWithStats(g.astype(np.uint8));
        if n>2: g=L==1+np.argmax(st[1:,4])
        s.g,s.dG=g,gf(_sd(g,R),1.6);s.dB=gf(_sd(al,R),1.6) if al.any() else np.full(U.shape,99.);s.dig=dig
        s.off=0.;s.off=float(s._form(U[g],V[g]).mean())
    def _bunk(s,b,x,y,seed):
        U,V=s.U,s.V;al,ac,kind=b[2:5];ro=b[0]+(b[5] if len(b)>5 else 0);t=math.radians(ro);c,n=math.cos(t),math.sin(t);dx,dy=U-x,V-y;p,q=dx*c-dy*n,dx*n+dy*c
        if kind=='sq': return (np.abs(p)<al/2)&(np.abs(q)<ac/2)
        if kind=='pot': return np.hypot(p/(al/2),q/(ac/2))<1
        return _blob(U,V,[(x-c*al*.22,y+n*al*.22,al*.30,ac*.5,ro+8),(x+c*al*.24,y-n*al*.24,al*.27,ac*.38,ro-10)])+_wob(U,V,seed+5,.4,7)<0
    def _form(s,u,v):
        d,p=s.q['tilt'];a=math.radians(d);z=-(u*math.sin(a)+v*math.cos(a))*p/100
        for f in s.q['form']:
            k=f[0]
            if k in('step','ridge'):
                D=np.full(np.shape(u),1e9);S=np.zeros(np.shape(u))
                for A,B in zip(f[1][:-1],f[1][1:]):
                    vx,vy=B[0]-A[0],B[1]-A[1];l2=vx*vx+vy*vy;t=np.clip(((u-A[0])*vx+(v-A[1])*vy)/l2,0,1);e=np.hypot(u-A[0]-t*vx,v-A[1]-t*vy);w=e<D;S=np.where(w,np.sign((v-A[1])*vx-(u-A[0])*vy),S);D=np.where(w,e,D)
                z=z+(.5*f[2]*np.tanh(D*S/2.) if k=='step' else f[2]*np.exp(-(D/f[3])**2))
            else:
                r2=((u-f[1])**2+(v-f[2])**2)/f[3]**2;z=z-(f[4]*np.exp(-r2) if k=='bowl' else f[4]*np.minimum(1.6,r2))
        return z-s.off
    def local(s,X,Y): dx=np.asarray(X,float)-s.at[0];dy=np.asarray(Y,float)-s.at[1];return dx*s.r[0]+dy*s.r[1],dx*s.u[0]+dy*s.u[1]
    def world(s,u,v): u,v=np.asarray(u,float),np.asarray(v,float);return s.at[0]+u*s.r[0]+v*s.u[0],s.at[1]+u*s.r[1]+v*s.u[1]
    def _at(s,A,X,Y,far): u,v=s.local(X,Y);return map_coordinates(A,[(v+W)/s.R,(u+W)/s.R],order=1,mode='constant',cval=far)
    def sd(s,X,Y): return s._at(s.dG,X,Y,99.)          # metres outside the green's edge, negative on it
    def sdb(s,X,Y): return s._at(s.dB,X,Y,99.)         # the same for its sand
    def deeper(s,X,Y): return s._at(s.dig,X,Y,0.)
    def z(s,X,Y): return s._form(*s.local(X,Y))        # height of the putting surface about its own middle
    def flags(s): return [tuple(float(q) for q in s.world(*f)) for f in s.q.get('flags',[])]
    def bunkers(s): return [tuple(float(q) for q in s.world(*c)) for c in s.sand]
def outline(s,m):
    c=max(cv2.findContours(m.astype(np.uint8),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=len)[:,0][::4];return [tuple(float(q) for q in s.world(-W+x*s.R,-W+y*s.R)) for x,y in c]
def edge(s): return outline(s,s.g)                              # the green the same way
def polys(s): return [outline(s,m) for m in s.masks]        # each bunker as a ring of points in the course's axes
def within(p,X,Y,m=1.6):
    from shapely import contains_xy,Polygon
    return contains_xy(Polygon(p).buffer(m),X,Y)
def save(path,GR): json.dump(dict(flags={k:q.flags() for k,q in GR.items()},sand={k:polys(q) for k,q in GR.items()}),open(path,'w'))
def pins(C,flags,n=4,apart=6.,first=None):
    """the flags nearest the ones asked for among the calm spots C, then the furthest apart"""
    C=np.asarray(C,float);out=[]
    for f in flags or ([first] if first is not None else []):
        d=np.hypot(*(C-f).T)
        for p in out: d=np.where(np.hypot(*(C-p).T)<apart,1e9,d)
        if d.min()<1e8: out.append(C[int(d.argmin())])
    while len(out)<n:
        d=np.min([np.hypot(*(C-p).T) for p in out],0);j=int(d.argmax())
        if d[j]<3.5: break
        out.append(C[j])
    return out
