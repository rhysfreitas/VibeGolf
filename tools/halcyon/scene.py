import numpy as np,ctypes as ct,json,cv2
from spec import circ,RR
fp=lambda a:a.ctypes.data_as(ct.c_void_p);f=ct.c_float
EL,AZ=np.radians(33),np.radians(-24);SUN=np.array([np.cos(EL)*np.cos(AZ),np.cos(EL)*np.sin(AZ),np.sin(EL)],np.float32)
class S:
    def __init__(s,tris='data/tris.npz',roof=1):
        s.L=ct.CDLL('./rt.so');s.L.set_roof(roof);m=json.load(open('data/meta.json'));s.near=m['near'];x0,y0,r,w,h=m['near'];s.Z0=np.fromfile('data/Z.f32',np.float32).reshape(h,w);s.K=np.fromfile('data/kind.u8',np.uint8);s.MK=np.fromfile('data/mask.i16',np.int16);s.y=(y0+r*np.arange(h))[:,None]
        t=np.load(tris);s.T={k:np.ascontiguousarray(t[k]) for k in 'PNCM'};s.gate=json.load(open('data/spoke.json'))['gate']
        T=(cv2.resize(cv2.imread('../../assets/canyon/tex/turf_d.webp'),(1024,1024),interpolation=cv2.INTER_AREA)[...,::-1].astype(np.float32)/255)**2.2;T=np.ascontiguousarray(np.clip(T*(.42/T[...,1].mean()),0,1.4));s.L.set_tex(5,fp(T),1024)
        s.L.zg.restype=s.L.vis.restype=f;s.yb=None;s.far=s.farstuff()
    def farstuff(s):   # trees and villas on the ring past the course
        r=np.random.default_rng(9);P=[];C=[];M=[];t=(1+5**.5)/2;V=np.array([[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]],float)/1.9;F=np.array([[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]])
        for side,y0 in((1,1725),(-1,-65)):
            for k in range(420):
                cx,cy=r.uniform(-400,400),y0+side*2600*r.random()**1.4
                if abs(cx-60)<75: continue
                for j in range(r.integers(3,9)):
                    x,y=cx+r.normal(0,22),cy+r.normal(0,22);sc=r.uniform(4,7)
                    if abs(x)>412 or side*(y-y0)<6 or abs(x-60)<58: continue
                    v=V*[sc,sc,sc*r.uniform(1,1.4)]*r.uniform(.8,1.2,(12,1))+[x,y,sc*1.1];P.append(v[F]);c=np.array([.085,.16,.04])*r.uniform(.7,1.3);C.append(np.broadcast_to(c,(20,3)));M.append(np.zeros(20))
            for k in range(170):
                sd=r.choice([-1,1]);x,y=sd*r.uniform(335,410),y0+side*(20+2300*r.random())
                L,W=r.uniform(20,34),r.uniform(10,14);z=0
                for st in range(int(r.integers(2,4))):
                    p=np.array([[x+a*W/2,y+b*L/2,z+c] for c in(0,3.8) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]);Fb=np.array([[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[4,5,6],[4,6,7]]);P.append(p[Fb]);C.append(np.full((10,3),.88));M.append(np.full(10,8));z+=4;L*=.75;W*=.8
        P=np.concatenate(P);N=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;return P,np.repeat(N[:,None],3,1),np.concatenate(C),np.concatenate(M)
    def bend(s,yb,plan=False):
        if s.yb==(yb,plan): return
        s.yb=(yb,plan);x0,y0,r,w,h=s.near;s.Z=np.ascontiguousarray((s.Z0+circ(s.y-yb)).astype(np.float32));P=s.T['P'].copy();P[...,2]+=circ(P[...,1]-yb)
        A=[P];N=[s.T['N']];C=[s.T['C']];M=[s.T['M']]
        if not plan:
            p=s.far[0].astype(float).copy();a=(p[...,1]-yb)/RR;q=RR-p[...,2];p[...,1]=yb+q*np.sin(a);p[...,2]=RR-q*np.cos(a);A.append(p.astype(np.float32));N.append(s.far[1]);C.append(s.far[2]);M.append(s.far[3])
            F=np.array([[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7],[4,5,6],[4,6,7],[0,2,1],[0,3,2]])
            def bm(a,b,wa,wb):
                a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);e=np.array([1.,0,0]) if abs(d[0])<.9 else np.array([0,1.,0]);e-=d*(d@e);e/=np.linalg.norm(e);u=np.cross(e,d);pp=np.array([q_+e*i*W/2+u*j*W/2 for q_,W in((a,wa),(b,wb)) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))])
                t=pp[F];n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n/=np.linalg.norm(n,axis=1,keepdims=True);A.append(t.astype(np.float32));N.append(np.repeat(n[:,None],3,1));C.append(np.full((12,3),.9));M.append(np.ones(12))
            gx,gy,gh=s.gate;hub=np.array([0,yb,RR]);g0=np.array([gx,gy,gh+float(circ(gy-yb))-2]);bm(g0,hub,17,70)
            for k in range(1,8):
                an=(gy-yb)/RR+k*np.pi/4;bm([0,yb+(RR-5)*np.sin(an),RR-(RR-5)*np.cos(an)],hub,40,70)
            bm(hub-[700,0,0],hub+[700,0,0],420,420)
        P,N,C=[np.ascontiguousarray(np.concatenate(a).astype(np.float32)) for a in(A,N,C)];M=np.ascontiguousarray(np.concatenate(M).astype(np.uint8));s._k=(P,N,C,M)
        s.L.init(fp(s.Z),w,h,f(x0),f(y0),f(r),fp(s.MK),fp(s.K),fp(SUN),f(yb));s.L.set_tris(fp(P),fp(N),fp(C),fp(M),len(M))
    def zg(s,x,y): return s.L.zg(f(x),f(y))
    def render(s,pos,look,fov,W,H,spp):
        p=np.array(pos,np.float32);l=np.array(look,np.float32);o=np.zeros((H,W,3),np.float32);d=np.zeros((H,W),np.float32);s.L.set_plan(f(0));s.L.render(fp(p),fp(l),f(fov),W,H,spp,fp(o),fp(d));return o,d
    def plan(s,cx,cy,up,wm,W,H,spp):
        o=np.zeros((H,W,3),np.float32);s.L.set_plan(f(1));s.L.plan(f(cx),f(cy),f(up[0]),f(up[1]),f(wm),W,H,spp,fp(o));return o
def tone(c,ex=1.):
    x=c*.37*ex;x=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)**(1/2.2);g=x@np.array([.3,.6,.1],np.float32);x=g[...,None]+(x-g[...,None])*1.10;return (np.clip(x,0,1)*255+.5).astype(np.uint8)
