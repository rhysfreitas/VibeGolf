# buildings and small parts shared by the three scenes
from ts import *
def hexc(h):c=[((h>>s)&255)/255 for s in(16,8,0)];return tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c)
def texmat(name,tex,k,sat=1,val=1,tint=None,tf=.5,rough=.8,bs=.3,bd=.05,metal=0,vc=False):
    n=N(name);p=n.n('TexCoord').outputs['Object'] if 0 else n.pos();a=n.img(TEX+tex+'_d.jpg',p,k);c=hsv(n,a,.5,sat,val)
    if tint:c=n.mix(tf,c,tint)
    if vc:at=n.n('Attribute');at.attribute_name='col';c=n.mix(1,c,at.outputs[0],'MULTIPLY')
    d=n.noise(.6,4,p);c=n.mix(n.ramp(d,.35,.75),n.mix(1,c,(.72,.70,.66),'MULTIPLY'),c);return n.bsdf(c,rough,metal,bump=bw(n,a),bs=bs,bd=bd)
def vcmat(name,rough=.6,metal=0,dirt=.35):
    n=N(name);at=n.n('Attribute');at.attribute_name='col';p=n.pos();c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(1.7,6,p),.45,.8),dirt),at.outputs[0],n.mix(1,at.outputs[0],(.45,.40,.33),'MULTIPLY'));return n.bsdf(c,rough,metal,bump=n.noise(9,3,p),bs=.08,bd=.02)
class Houses: # houses batched: walls, roofs, trim, glass
    def __init__(s):s.w=B();s.r=B();s.t=B();s.g=B()
    def house(s,M,w,d,h,rh,wall=(1,1,1),roof=(1,1,1),trim=(.8,.78,.72),fl=1,bay=2.6,over=.45,hip=False,win=True,chim=0,door=True):
        P=lambda x,y,z:tuple(M@Vector((x,y,z)));s.w.box(M,w,d,h,wall)
        W,D=w/2,d/2 # ridge along x
        if hip:
            q=[P(-W-over,-D-over,h),P(W+over,-D-over,h),P(W+over,D+over,h),P(-W-over,D+over,h),P(-W+D,0,h+rh),P(W-D,0,h+rh)] if w>d*1.15 else [P(-W-over,-D-over,h),P(W+over,-D-over,h),P(W+over,D+over,h),P(-W-over,D+over,h),P(-.01,0,h+rh),P(.01,0,h+rh)]
            k=len(s.r.v);s.r.v+=q;s.r.f+=[(k,k+1,k+5,k+4),(k+1,k+2,k+5),(k+2,k+3,k+4,k+5),(k+3,k,k+4)];s.r.c+=[roof]*4
        else:
            for sg in(-1,1):
                k=len(s.w.v);s.w.v+=[P(sg*W,-D,h),P(sg*W,D,h),P(sg*W,0,h+rh)];s.w.f.append((k,k+1,k+2) if sg>0 else (k+1,k,k+2));s.w.c.append(wall)
                e=-over*rh/D;a,b,c,dd=P(-W-over,sg*(D+over),h+e),P(W+over,sg*(D+over),h+e),P(W+over,0,h+rh),P(-W-over,0,h+rh);t=M.to_3x3()@Vector((0,0,.16));up=lambda v:tuple(Vector(v)+t)
                s.r.quad(*[up(v) for v in((a,b,c,dd) if sg<0 else (b,a,dd,c))],roof);s.t.quad(a,b,up(b),up(a),trim);s.t.quad(b,c,up(c),up(b),trim);s.t.quad(dd,a,up(a),up(dd),trim)
        if win:
            for side,ln,off in((0,w,D),(1,w,D),(2,d,W),(3,d,W)):
                a=(0,math.pi,math.pi/2,-math.pi/2)[side];F=M@Matrix.Rotation(a,4,'Z');n=max(1,int(ln/bay))
                for f in range(fl):
                    fh=h/fl
                    for i in range(n):
                        x=(i+.5)*ln/n-ln/2;z=f*fh+fh*.30;ww,hh=min(1.15,ln/n*.42),fh*.46;isd=door and f==0 and side==0 and i==n//2
                        if isd:z=0;hh=fh*.74
                        Q=F@Matrix.Translation((x,-off,z));s.t.box(Q@Matrix.Translation((0,0,-.10)),ww+.26,.14,hh+.22,trim);s.g.box(Q,ww,.18,hh,(.25,.12,.06) if isd else (1,1,1))
                        if not isd:s.t.box(Q@Matrix.Translation((0,-.02,0)),.06,.2,hh,trim);s.t.box(Q@Matrix.Translation((0,-.02,hh*.5)),ww,.2,.06,trim);s.t.box(Q@Matrix.Translation((0,-.06,-.12)),ww+.4,.3,.09,trim)
        for i in range(chim):s.w.box(M@Matrix.Translation(((-.3+.6*i)*w,.12*d,h+rh*.35)),.7,.9,rh*.95,(.42,.25,.19))
    def obj(s,wm,rm,tm,gm):
        for q,m,n in((s.w,wm,'hw'),(s.r,rm,'hr'),(s.t,tm,'ht'),(s.g,gm,'hg')):
            if q.v:q.obj(n,m)
def glass(name='glass',col=(.03,.045,.06)):
    n=N(name);at=n.n('Attribute');at.attribute_name='col';return n.bsdf(n.mix(1,at.outputs[0],col,'MULTIPLY'),.08)
def rod(b,a,c,r,col=(1,1,1),n=8,r1=None):
    k=len(b.f);tube(b,[a,c],r,r if r1 is None else r1,n)
    for i in range(k,len(b.f)):b.c[i]=col
    k=len(b.v)-n;b.f.append(tuple(range(k,k+n)));b.c.append(col);k2=k-n;b.f.append(tuple(reversed(range(k2,k2+n))));b.c.append(col)
def path(b,P,r,col=(1,1,1),n=8):
    k=len(b.f);tube(b,P,r,r,n)
    for i in range(k,len(b.f)):b.c[i]=col
def sph(b,c,r,col,n=20,m=12,M=None): # r: (rx,ry,rz)
    r=(r,)*3 if not isinstance(r,tuple) else r;M=M or Matrix();k=len(b.v)
    for j in range(m+1):
        t=math.pi*j/m
        for i in range(n):a=2*math.pi*i/n;b.v.append(tuple(M@Vector((c[0]+r[0]*math.sin(t)*math.cos(a),c[1]+r[1]*math.sin(t)*math.sin(a),c[2]+r[2]*math.cos(t)))))
    for j in range(m):
        for i in range(n):b.f.append((k+j*n+i,k+(j+1)*n+i,k+(j+1)*n+(i+1)%n,k+j*n+(i+1)%n));b.c.append(col)
def wheel(b,M,r,w,rim=(.8,.66,.12),tyre=(.018,.018,.02),lug=0): # axle along M's y
    pr=[(r*.55,-w/2),(r*.93,-w/2),(r,-w*.32),(r,w*.32),(r*.93,w/2),(r*.55,w/2)];Q=M@Matrix.Rotation(math.pi/2,4,'X');b.lathe(Q,pr,32,tyre);b.lathe(Q,[(.001,-w*.30),(r*.2,-w*.36),(r*.22,-w*.2),(r*.52,-w*.16),(r*.58,-w*.46),(r*.6,w*.46),(r*.52,w*.16),(r*.2,w*.36),(.001,w*.3)],24,rim)
    for i in range(lug):
        a=i*2*math.pi/lug;b.box(M@Matrix.Rotation(a,4,'Y')@Matrix.Translation(((0,(-1)**i*w*.24,r*.965)))@Matrix.Rotation(.5*(-1)**i,4,'Z'),r*.14,w*.5,r*.07,tyre)
def smooth(o,ang=35):
    for f in o.data.polygons:f.use_smooth=True
    try:
        m=o.modifiers.new('e','EDGE_SPLIT');m.split_angle=math.radians(ang)
    except Exception as e:print(e)
    return o
def bevel(o,w=.012,seg=2):
    m=o.modifiers.new('w','WELD');m.merge_threshold=1e-4;b=o.modifiers.new('b','BEVEL');b.width=w;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=math.radians(40);return o
def flagpole(b,fl,x,d,y,h,col,face=0,r=.016,ph=0):
    rod(b,(x,d,y),(x,d,y+h),h*r*.5,(.9,.9,.87),8,h*r*.3);w,hh=h*.40,h*.24;k=len(fl.v);n=9;c,s=math.cos(face),math.sin(face)
    for i in range(n+1):
        t=i/n;o=.13*w*t*math.sin(t*7+ph);z=y+h*.985-t*t*.10*h
        for q in(0,1):fl.v.append((x+c*t*w-s*o,d+s*t*w+c*o,z-q*hh))
    for i in range(n):fl.f.append((k+2*i,k+2*i+1,k+2*i+3,k+2*i+2));fl.c.append(col)
