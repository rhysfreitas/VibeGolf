import numpy as np,ctypes as ct,json,cv2,time,os
fp=lambda a:a.ctypes.data_as(ct.c_void_p)
class S:
    def __init__(s,tris=True):
        L=s.L=ct.CDLL('./rt.so');m=s.m=json.load(open('data/meta.json'));x0,y0,r,w,h=m['near'];a,b,c,fw,fh=m['far'];f=ct.c_float
        s.Z=np.fromfile('data/Z.f32',np.float32);s.ZF=np.fromfile('data/ZF.f32',np.float32);s.K=np.fromfile('data/kind.u8',np.uint8);s.KF=np.fromfile('data/kindF.u8',np.uint8);s.MK=np.fromfile('data/mask.i16',np.int16);T=np.load('data/tex.npz');s.rot=0.;s.sk=np.zeros((2,2,3),np.float32)
        el=np.radians(7.5);k=np.array([-.62,-.78]);k/=np.hypot(*k);s.sun=np.array([np.cos(el)*k[0],np.cos(el)*k[1],np.sin(el)],np.float32)
        L.init(fp(s.Z),w,h,f(x0),f(y0),f(r),fp(s.ZF),fw,fh,f(a),f(b),f(c),fp(s.MK),fp(s.K),fp(s.KF),fp(s.sk),2,2,fp(s.sun),f(0))
        for k in (0,1,5): t=np.ascontiguousarray(T[str(k)].astype(np.float32));L.set_tex(k,fp(t),t.shape[0])
        if tris and os.path.exists('data/tris.npz'): t=np.load('data/tris.npz');q=s.q=[np.ascontiguousarray(t[k]) for k in 'PNCM'];L.set_tris(*[fp(x) for x in q],len(q[3]))
        L.zg.restype=L.ztop.restype=L.vis.restype=f
    def zg(s,x,y): return s.L.zg(ct.c_float(x),ct.c_float(y))
    def vis(s,a,b): a=np.array(a,np.float32);b=np.array(b,np.float32);return s.L.vis(fp(a),fp(b))
    def render(s,pos,look,fov,W,H,spp):
        p=np.array(pos,np.float32);l=np.array(look,np.float32);o=np.zeros((H,W,3),np.float32);d=np.zeros((H,W),np.float32);s.L.set_plan(ct.c_float(0));s.L.render(fp(p),fp(l),ct.c_float(fov),W,H,spp,fp(o),fp(d));return o,d
    def plan(s,cx,cy,up,wm,W,H,spp):
        o=np.zeros((H,W,3),np.float32);s.L.set_plan(ct.c_float(1));s.L.plan(ct.c_float(cx),ct.c_float(cy),ct.c_float(up[0]),ct.c_float(up[1]),ct.c_float(wm),W,H,spp,fp(o));return o
def tone(c,ex=1.):
    x=c*.95*ex;x=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1)**(1/2.2);g=x@np.array([.3,.6,.1],np.float32);x=g[...,None]+(x-g[...,None])*1.12;return (np.clip(x,0,1)*255+.5).astype(np.uint8)
