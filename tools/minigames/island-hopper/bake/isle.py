# The rock under the live islands: four pieces of the broken tableland and three loose blocks, each cut down to a mesh a phone
# can carry, with its light worked out at the corners. The game stretches a piece to the outline the rules gave the island
# (x, z are shares of the edge that way), and an island never turns, so the light stays right. assets/plates/ih_rock.bin:
# n; then a piece: corners, triangles, radius it was made at; int16 x, y, z (share*20000, m*300), int8 normal + kind (0 rock,
# 1 root), uint8 sun, sky, cloud light + spare; uint16 triangles. python3 isle.py
from ih import *
import struct
from mathutils.bvhtree import BVHTree
from paths import GAME
reset();rg=np.random.default_rng(4);SD=np.array([-.80,-.20,.46]);SD/=np.linalg.norm(SD);MAT=flat('r',(.5,.5,.5));out=[]
def tris(o):m=o.data;m.calc_loop_triangles();t=np.zeros(len(m.loop_triangles)*3,np.int32);m.loop_triangles.foreach_get('vertices',t);return t.reshape(-1,3)
def decim(o,n):
    k=n/max(1,len(o.data.polygons))
    if k<1:q=o.modifiers.new('d','DECIMATE');q.ratio=k;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='d')
def light(v,n,tr,nr=40):
    """how much of the sun, of the sky above and of the bright cloud below each corner sees"""
    T_=cKD(v);r=[];h=rg.normal(size=(nr,3));h/=np.linalg.norm(h,axis=1)[:,None]
    for p,q in zip(v,n):
        a=Vector(p+q*.10);s=0.
        for j in range(5):
            d=SD+rg.normal(0,.012,3);s+=tr.ray_cast(a,Vector(d))[0] is None
        d=h+q*1.001;d/=np.linalg.norm(d,axis=1)[:,None];see=np.array([tr.ray_cast(a,Vector(e),60)[0] is None for e in d],float);up=clip(d[:,2]*2+.5,0,1);r.append((s/5,(see*up).mean(),(see*(1-up)).mean()))
    r=np.array(r);k=T_.query(v,k=5)[1];r[:,1:]=.5*r[:,1:]+.5*r[k,1:].mean(1);return r
def add(v,n,t,L,kind,R,sh):
    a=np.zeros((len(v),16),np.uint8);xy=np.round(np.c_[sh[:,0]*20000,v[:,2]*300,-sh[:,1]*20000]).astype('<i2');a[:,:6]=xy.view(np.uint8).reshape(len(v),6);a[:,6:9]=np.round(np.c_[n[:,0],n[:,2],-n[:,1]]*127).astype(np.int8).view(np.uint8);a[:,9]=kind;a[:,10:13]=np.round(clip(L,0,1)*255);out.append((len(v),len(t),R,a.tobytes(),t.astype('<u2').tobytes()));print('piece',len(v),len(t),flush=True)
for i,(s,D,ln,nt) in enumerate(((8.44,46,(.05,.02),15000),(6.23,60,(-.05,0),16000),(3.47,72,(.03,0),16000),(1.3,38,(0,.03),14000))):
    I=(0,0,0,18.,s);o=rockisle('p%d'%i,I,D,MAT,vox=.33,lean=ln);hv,_=norms(o);ht=tris(o);tr=BVHTree.FromPolygons(hv.tolist(),ht.tolist());decim(o,nt);v,n=norms(o);t=tris(o)
    fr=np.hypot(v[:,0],v[:,1])/(18*wob(np.arctan2(-v[:,1],v[:,0]),s));keep=~((v[t,2]>-1.0).all(1)&(fr[t]<.93).all(1));t=t[keep];u,t=np.unique(t,return_inverse=True);t=t.reshape(-1,3);v,n=v[u],n[u]
    L=light(v,n,tr);kd=np.zeros(len(v),np.uint8)
    # roots torn out of the soil, down over the face
    V=[v];M_=[n];T3=[t];LL=[L];K=[kd];c=len(v)
    for q in range(44):
        a=rg.uniform(0,6.283);rr=18*wob(-a if 0 else a,s);w=rg.normal(0,1.1,2);Ln=min(D*.5,rg.gamma(2.4,2.)+1.5);p=[]
        for j in range(9):
            e=j/8;z=-1.0-Ln*e;r_=rr*(1.005-.0)+.25*math.sin(e*2.5);p.append((r_*math.cos(a)+w[0]*e*math.sin(3*e+q),-r_*math.sin(a)+w[1]*e*math.cos(2*e+q),z))
        p=np.array(p);th=rg.uniform(.02,.06);ring=[(math.cos(b),math.sin(b)) for b in(0,2.09,4.19)];vv=np.array([(x+th*(1-.75*j/8)*cx,y+th*(1-.75*j/8)*cy,z) for j,(x,y,z) in enumerate(p) for cx,cy in ring]);nn=np.array([(cx,cy,0) for _ in p for cx,cy in ring]);ff=[]
        for j in range(8):
            for b in range(3):A=c+j*3+b;B_=c+j*3+(b+1)%3;ff+=[(A,B_,A+3),(B_,B_+3,A+3)]
        l=np.array([[1. if tr.ray_cast(Vector(x_+y_*.3),Vector(SD))[0] is None else 0.,.35,.3] for x_,y_ in zip(vv,nn)]);V.append(vv);M_.append(nn);T3.append(np.array(ff));LL.append(l);K.append(np.ones(len(vv),np.uint8));c+=len(vv)
    v,n,t,L,kd=map(np.concatenate,(V,M_,T3,LL,K));Re=18*wob(np.arctan2(-v[:,1],v[:,0]),s);add(v,n,t,L,kd,18.,np.c_[v[:,0]/Re,v[:,1]/Re])
for i,o in enumerate([proto([q],'b%d'%k) for k,q in enumerate(model('rock_moss_set_01'))][:3]):
    v,_=norms(o);k=2/np.ptp(v,0).max();o.scale=(k,)*3;bpy.context.view_layer.update();bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.transform_apply(scale=True);bm=__import__('bmesh').new();bm.from_mesh(o.data);__import__('bmesh').ops.remove_doubles(bm,verts=bm.verts,dist=1e-4);bm.to_mesh(o.data);o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool));o.data.update();decim(o,1500);v,n=norms(o);v=v-[0,0,v[:,2].max()*.6];t=tris(o);tr=BVHTree.FromPolygons(v.tolist(),t.tolist());add(v,n,t,light(v,n,tr),np.zeros(len(v),np.uint8),1.,v[:,:2])
with open(GAME+'assets/plates/ih_rock.bin','wb') as f:
    f.write(struct.pack('<I',len(out)))
    for a,b,R,x,y in out:f.write(struct.pack('<IIf',a,b,R));f.write(x);f.write(y);f.write(b'\0'*((-len(y))%4))
print('rock',os.path.getsize(GAME+'assets/plates/ih_rock.bin')//1024,'KB')
