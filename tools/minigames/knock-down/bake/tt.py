# Tumble Tower look test: shared ground, plants, stone, pieces' parts, cameras. game (x right, y up, -z out) -> blender (x, d, y)
from bl import *
import bl;bl.TURF=[[[.12,.15,.05]],[[.026,.088,.020]]] # the mat a little darker here than Shape It's
import json,os,time
from scipy.ndimage import map_coordinates,gaussian_filter as gf
R=np.random.default_rng(12)
def vnoise(x,d,s,seed,oct=4,rough=.5):
    o=0;a=1;t=0
    for k in range(oct):
        g=np.random.default_rng(seed*31+k).standard_normal((256,256)).astype(np.float32);q=s/2**k
        o=o+a*map_coordinates(g,[np.asarray(x,float)/q+17.3*k,np.asarray(d,float)/q+9.1*k],order=1 if k>2 else 3,mode='grid-wrap');t+=a*a;a*=rough
    return o/np.sqrt(t)
def ss(a,b,t):t=np.clip((np.asarray(t,float)-a)/(b-a),0,1);return t*t*(3-2*t)
class Land:
    def __init__(s,name):
        s.J=J=json.load(open(OUT+name+'.json'));s.g=np.array(J['h'],np.float32).reshape(J['nd'],J['nx'])/100;s.pads=J['pads'];s.pad=J['pad'];s.fn=s.raw
    def raw(s,x,d):return map_coordinates(s.g,[np.asarray(d,float)-s.J['D0'],np.asarray(x,float)-s.J['X0']],order=1,mode='nearest')
    def pd(s,x,d): # metres outside the nearest pad's rectangle
        m=np.full(np.shape(x),999.)
        for p in s.pads:m=np.minimum(m,np.hypot(np.maximum(0,np.abs(x-p['x'])-p['hw']),np.maximum(0,np.abs(d-p['d'])-p['hd'])))
        return m
    def h(s,x,d):
        q=s.fn(np.atleast_1d(np.asarray(x,float)),np.atleast_1d(np.asarray(d,float)));return q if np.ndim(x) else float(q[0])
def setattrs(o,name,c):
    c=np.asarray(c,np.float32).reshape(-1,c.shape[-1]);q=np.ones((len(c),4),np.float32);q[:,:c.shape[1]]=c;a=o.data.attributes.new(name,'FLOAT_COLOR','POINT');a.data.foreach_set('color',q.ravel());return o
def gridmesh(name,x,d,y,mat,col=None,smooth=True):
    n,m=x.shape;i=np.arange(n*m).reshape(n,m);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);o=mesh(name,np.stack([x,d,y],-1).reshape(-1,3),f,mat,smooth)
    if col is not None:setattrs(o,'w',col)
    return o
def polar(name,L,mat,r0,r1,nr,na,half=60,col=None,ey=-5.2,disp=None):
    r=np.exp(np.linspace(math.log(r0),math.log(r1),nr));a=np.radians(np.linspace(-half,half,na));RR,AA=np.meshgrid(r,a,indexing='ij');x=RR*np.sin(AA);d=RR*np.cos(AA)+ey;y=L.h(x.ravel(),d.ravel()).reshape(x.shape);c=col(x,d,y) if col else None
    if disp:x,d,y=disp(x,d,y)
    return gridmesh(name,x,d,y,mat,c)
def peaks(name,f0,depth,base,amp,seed,mat,wx=3600,cell=900,nx=1100,nd=80,y0=-60):
    X=np.linspace(-wx,wx,nx);D=np.linspace(0,depth,nd);DD,XX=np.meshgrid(D,X,indexing='ij');sk=np.clip(vnoise(XX,DD,cell,seed,3,.5),-1.4,2);rd=1-np.abs(vnoise(XX,DD,cell*.47,seed+3,6,.55))*1.05;rd2=1-np.abs(vnoise(XX,DD,cell*.16,seed+9,5,.55));pr=np.sin(np.clip(DD/depth,0,1)*3.14)**.8
    return gridmesh(name,XX,f0+DD,y0+(base+amp*sk+amp*.9*rd+amp*.22*rd2)*pr,mat)
# ---- material helpers
def hsv(n,c,h=.5,s=1,v=1):
    o=n.n('HueSaturation');o.inputs['Hue'].default_value=h;o.inputs['Saturation'].default_value=s;o.inputs['Value'].default_value=v;n.l(c,o.inputs['Color']);return o.outputs[0]
def bw(n,c):o=n.n('RGBToBW');n.l(c,o.inputs[0]);return o.outputs[0]
def nz(n,true=True):g=n.n('NewGeometry');s=n.n('SeparateXYZ');n.l(g.outputs['True Normal' if true else 'Normal'],s.inputs[0]);return s.outputs[2]
def at(n,name='col'):a=n.n('Attribute');a.attribute_name=name;return a.outputs[0]
def atv(n,name='lp'):a=n.n('Attribute');a.attribute_name=name;return a.outputs[1]
def sep(n,v):s=n.n('SeparateXYZ');n.l(v,s.inputs[0]);return s.outputs
def ao(n,dist=1.,a=.35,b=.95):o=n.n('AmbientOcclusion');o.samples=6;o.inputs['Distance'].default_value=dist;return n.ramp(o.outputs['AO'],a,b)
def hexc(h):c=[((h>>s)&255)/255 for s in(16,8,0)];return tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c)
def texmat(name,tex,k,sat=1,val=1,tint=None,tf=.5,rough=.8,bs=.3,bd=.05,metal=0,vc=True,local=False):
    n=N(name);p=atv(n) if local else n.pos();a=n.img(TEX+tex+'_d.jpg',p,k);c=hsv(n,a,.5,sat,val)
    if tint:c=n.mix(tf,c,tint)
    if vc:c=n.mix(1,c,at(n),'MULTIPLY')
    c=n.mix(n.ramp(n.noise(.6,4,p),.35,.75),n.mix(1,c,(.72,.70,.66),'MULTIPLY'),c);return n.bsdf(c,rough,metal,bump=bw(n,a),bs=bs,bd=bd)
def vcmat(name,rough=.6,metal=0,dirt=.35,bs=.08):
    n=N(name);p=n.pos();c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(1.7,6,p),.45,.8),dirt),at(n),n.mix(1,at(n),(.45,.40,.33),'MULTIPLY'));return n.bsdf(c,rough,metal,bump=n.noise(9,3,p),bs=bs,bd=.02)
# ---- bevelled boxes with their own coordinates (lp: z along the grain, metres) so wood and stone move with the piece
_S=np.array([[a,b,c] for a in(-1,1) for b in(-1,1) for c in(-1,1)],float);_V=[];_K={}
for ci,s_ in enumerate(_S):
    for a_ in range(3):_K[(ci,a_)]=len(_V);_V.append((s_,a_))
def _topo():
    F=[];h=np.ones(3);b=.2;P=np.array([[s[i]*(h[i]-(b if i!=a else 0)) for i in range(3)] for s,a in _V])
    ix=lambda s:int((s[0]>0)*4+(s[1]>0)*2+(s[2]>0));cs=[tuple(s) for s in _S]
    for a in range(3):
        for sg in(-1,1):F.append([_K[(ix(s),a)] for s in cs if s[a]==sg])
    for a in range(3): # edge along a: between faces b,c
        b_,c_=[i for i in range(3) if i!=a]
        for sb in(-1,1):
            for sc_ in(-1,1):
                e=[s for s in cs if s[b_]==sb and s[c_]==sc_];F.append([_K[(ix(s),q)] for s in e for q in(b_,c_)])
    for s in cs:F.append([_K[(ix(s),q)] for q in range(3)])
    O=[]
    for f in F:
        q=P[f];c=q.mean(0);n=c/np.linalg.norm(c);u=q[0]-c;u=u-n*(u@n);u/=np.linalg.norm(u);v=np.cross(n,u);O.append([f[i] for i in np.argsort(np.arctan2((q-c)@v,(q-c)@u))])
    return O
_F=_topo();_VS=np.array([s for s,a in _V]);_VA=np.array([[0 if i==a else 1 for i in range(3)] for s,a in _V],float)
class BX:
    def __init__(s):s.v=[];s.f=[];s.c=[];s.l=[];s.n=0;s.rg=np.random.default_rng(5)
    def box(s,M,w,d,h,col=(1,1,1),b=.05,grain='z',centre=False,jit=0): # base centred at M's origin (or its middle)
        H=np.array([w,d,h])/2;b=min(b,H.min()*.45);P=_VS*(H-_VA*b)
        if jit:P=P+s.rg.normal(0,jit,P.shape)
        L={'z':P,'x':P[:,[1,2,0]],'y':P[:,[0,2,1]]}[grain]+s.rg.uniform(-60,60,3)
        if not centre:P=P+[0,0,h/2]
        A=np.array(M);s.v.append(P@A[:3,:3].T+A[:3,3]);s.l.append(L);s.c.append(np.tile(np.array(col,float)*np.ones(3),(24,1)));s.f+=[[s.n+i for i in f] for f in _F];s.n+=24
    def raw(s,V,F,col=(1,1,1),L=None):
        V=np.asarray(V,float);s.v.append(V);s.l.append(V if L is None else np.asarray(L));s.c.append(np.tile(np.array(col,float)*np.ones(3),(len(V),1)) if np.ndim(col)<2 else np.asarray(col));s.f+=[[s.n+i for i in f] for f in F];s.n+=len(V)
    def rod(s,a,c,r,col=(1,1,1),n=8,r1=None,cap=True):s.path([a,c],r,col,n,r if r1 is None else r1,cap)
    def path(s,P,r,col=(1,1,1),n=8,r1=None,cap=True):
        P=[Vector(p) for p in P];V=[];L=[];r1=r if r1 is None else r1;ln=0;o=s.rg.uniform(-50,50,3);pu=None
        for i,p in enumerate(P):
            t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized();u=(pu-t*pu.dot(t)).normalized() if pu is not None and (pu-t*pu.dot(t)).length>.01 else t.orthogonal().normalized();pu=u;v=t.cross(u);rr=r+(r1-r)*i/(len(P)-1);ln+=(p-P[i-1]).length if i else 0
            for j in range(n):a=j*2*math.pi/n;V.append(p+(u*math.cos(a)+v*math.sin(a))*rr);L.append((math.cos(a)*rr+o[0],math.sin(a)*rr+o[1],ln+o[2]))
        F=[[i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j] for i in range(len(P)-1) for j in range(n)]
        if cap:F+=[list(range(n))[::-1],list(range((len(P)-1)*n,len(P)*n))]
        s.raw(V,F,col,L)
    def lathe(s,M,prof,n=20,col=(1,1,1)):
        V=[M@Vector((r*math.cos(i*2*math.pi/n),r*math.sin(i*2*math.pi/n),z)) for r,z in prof for i in range(n)];s.raw(V,[[j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i] for j in range(len(prof)-1) for i in range(n)],col)
    def sph(s,M,r,col=(1,1,1),n=18,m=11):
        r=(r,)*3 if not isinstance(r,tuple) else r;V=[M@Vector((r[0]*math.sin(math.pi*j/m)*math.cos(i*2*math.pi/n),r[1]*math.sin(math.pi*j/m)*math.sin(i*2*math.pi/n),r[2]*math.cos(math.pi*j/m))) for j in range(m+1) for i in range(n)];s.raw(V,[[j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n] for j in range(m) for i in range(n)],col)
    def quad(s,a,b,c,d,col=(1,1,1)):s.raw([a,b,c,d],[[0,1,2,3]],col)
    def obj(s,name,mat,smooth=0,bev=0):
        if not s.v:return None
        o=mesh(name,np.concatenate(s.v),s.f,mat);setattrs(o,'col',np.concatenate(s.c));a=o.data.attributes.new('lp','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',np.concatenate(s.l).astype(np.float32).ravel())
        if smooth:
            o.data.polygons.foreach_set('use_smooth',np.ones(len(o.data.polygons),bool));m=o.modifiers.new('e','EDGE_SPLIT');m.split_angle=math.radians(smooth)
        return o
def TM(x,d,y,rz=0,k=1):return Matrix.Translation((x,d,y))@Matrix.Rotation(rz,4,'Z')@Matrix.Scale(k,4)
def Tr(x,y,z):return Matrix.Translation((x,y,z))
def Rx(a):return Matrix.Rotation(a,4,'X')
def Ry(a):return Matrix.Rotation(a,4,'Y')
def Rz(a):return Matrix.Rotation(a,4,'Z')
# ---- plants and stones, instanced
def leafmat(name,a,b,tr=.15,snow=0):
    n=N(name);o=n.n('ObjectInfo');c=n.mix(1,n.mix(o.outputs['Random'],a,b),at(n),'MULTIPLY')
    if snow:c=n.mix(n.math('MULTIPLY',n.ramp(n.math('ADD',n.math('ABSOLUTE',nz(n)),n.math('MULTIPLY',n.noise(.9,3,n.pos()),.9)),1.02,1.22),snow),c,(.86,.90,.96))
    p=n.n('BsdfPrincipled');n.l(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.6;t=n.n('BsdfTranslucent');n.l(c,t.inputs[0]);m=n.n('MixShader');m.inputs[0].default_value=tr;n.l(p.outputs[0],m.inputs[1]);n.l(t.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);return n.m
def fmesh(name,v,f,mat,k):o=mesh(name,v,f,mat);return setattrs(o,'col',np.repeat(k,4)[:,None]*np.ones((1,3)))
def fir(seed,leaf,bark,whorls=28,wide=.17,droop=.25,bare=.08):
    rg=np.random.default_rng(seed);b=BX();b.path([(0,0,-.03),(0,0,.5),(.004,0,1)],.016,n=7,r1=.001);P=[];T_=[];S=[];K=[]
    for w in range(whorls):
        z=bare+(1-bare)*(w/whorls)**.92;ln=wide*(1-z)**.8*rg.uniform(.72,1.12)+.012;m=8 if z<.8 else 5
        for j in range(m):
            a=(j+rg.random())*6.283/m;L_=ln*rg.uniform(.7,1.1);d=np.array([math.cos(a),math.sin(a),0]);sd=np.array([-d[1],d[0],0]);zz=z+rg.uniform(-.012,.012)
            for t in np.arange(.12,1.02,.085):
                p=np.array([0,0,zz])+d*L_*t+np.array([0,0,-droop*L_*t**1.6+.10*L_*t**3]);wd=L_*.42*(1-t*.75)
                for s_ in(-1,1):P.append(p);T_.append(d*.62+sd*s_*rg.uniform(.6,1)+np.array([0,0,-rg.uniform(.1,.55)]));S.append(wd*rg.uniform(.7,1.2)+.006);K.append(.55+.6*t*rg.uniform(.7,1.2))
                P.append(p);T_.append(d+np.array([0,0,rg.uniform(-.5,.2)]));S.append(wd*.7+.006);K.append(.6+.6*t)
    P,T_,S,K=map(np.array,(P,T_,S,K));T_/=np.linalg.norm(T_,axis=1,keepdims=True);up=np.array([0,0,1.])+rg.standard_normal((len(P),3))*.35;B_=np.cross(T_,up);B_/=np.linalg.norm(B_,axis=1,keepdims=True);v=[]
    for g in(-.5,0,.5):
        D=T_+B_*g;D/=np.linalg.norm(D,axis=1,keepdims=True);m_=P+D*S[:,None]*.45+[0,0,.004];wv=B_*S[:,None]*.13;v.append(np.stack([P,m_-wv,P+D*S[:,None],m_+wv],1))
    v=np.concatenate(v).reshape(-1,3);return b.obj('ft',bark),fmesh('fl',v,np.arange(len(v)).reshape(-1,4),leaf,np.tile(K,3))
def bush(seed,leaf,n=4500,ls=.11):
    rg=np.random.default_rng(seed);P=[];Q=[];K=[]
    for i in range(9):
        a=rg.uniform(0,6.28);r=rg.uniform(0,.55);c=np.array([r*math.cos(a),r*math.sin(a),rg.uniform(.15,.5)]);k=n//9;u=rg.standard_normal((k,3));u/=np.linalg.norm(u,axis=1,keepdims=True);q=c+u*rg.uniform(.28,.48)*(rg.uniform(.3,1,k)**.4)[:,None];q[:,2]=np.abs(q[:,2]);P.append(q);nn=u+rg.standard_normal((k,3))*.7;Q.append(nn/np.linalg.norm(nn,axis=1,keepdims=True));K.append(np.clip(.6+.4*u[:,2]+.15*rg.standard_normal(k),.3,1.2))
    c=np.concatenate(P);nr=np.concatenate(Q);n=len(c);t=rg.standard_normal((n,3));t-=nr*(t*nr).sum(1,keepdims=True);t/=np.linalg.norm(t,axis=1,keepdims=True);b=np.cross(nr,t);s=(ls*.5*rg.uniform(.6,1.3,n))[:,None]
    return (fmesh('bush',np.stack([c-t*s,c-b*s*.5,c+t*s,c+b*s*.5],1).reshape(-1,3),np.arange(4*n).reshape(n,4),leaf,np.concatenate(K)),)
def rockm(seed,mat,sub=4,cuts=11,lo=.45,hi=.85,nz_=.10):
    from mathutils import noise as mn
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1);o=bpy.context.object;rg=random.Random(seed);pl=[(Vector((rg.gauss(0,1),rg.gauss(0,1),rg.gauss(0,1))).normalized(),rg.uniform(lo,hi)) for _ in range(cuts)]
    for v in o.data.vertices:
        p=v.co.copy()
        for n_,k in pl:
            q=p.dot(n_)-k
            if q>0:p-=n_*q*.94
        v.co=p*(1+nz_*mn.noise(p*2.3+Vector((seed,0,0)))+nz_*.4*mn.noise(p*7))
    o.data.materials.append(mat);[setattr(f,'use_smooth',False) for f in o.data.polygons];return (o,)
def hide(ob):
    for q in ob:
        for o in q:o.location=(0,-5000,-3000)
def put(q,x,d,y,s,rot=None,sz=None):
    a=rot if rot is not None else random.random()*6.283
    for o in q:instance(o,(x,d,y),a,(s,s,s*(sz or 1)) if not isinstance(s,tuple) else s)
# ---- cameras, light, picture
def jcam(C):
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle=math.radians(C['fov']);c.clip_end=30000;c.clip_start=.05;m=C['m'];A=Matrix([[m[i+4*j] for j in range(4)] for i in range(4)]);o=link(bpy.data.objects.new('c',c));o.matrix_world=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))@A;bpy.context.scene.camera=o;return o
def sun(v,col,e,ang=.6): # v: toward the sun, blender axes
    v=Vector(v).normalized();l=bpy.data.lights.new('sun','SUN');l.energy=e;l.color=col;l.angle=math.radians(ang);o=link(bpy.data.objects.new('sun',l));o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return v
def gradsky(stops,strength,sunv=None,sc=(1,.8,.5),se=0):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;t=w.node_tree;t.nodes.clear();g=t.nodes.new('ShaderNodeTexCoord');s_=t.nodes.new('ShaderNodeSeparateXYZ');r=t.nodes.new('ShaderNodeValToRGB');bg=t.nodes.new('ShaderNodeBackground');o=t.nodes.new('ShaderNodeOutputWorld');K=t.links.new;K(g.outputs['Generated'],s_.inputs[0]);K(s_.outputs[2],r.inputs[0]);e=r.color_ramp.elements;e[0].position=stops[0][0];e[0].color=(*stops[0][1],1);e[1].position=stops[-1][0];e[1].color=(*stops[-1][1],1)
    for p,c in stops[1:-1]:q=e.new(p);q.color=(*c,1)
    K(r.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=strength;K(bg.outputs[0],o.inputs[0])
def exr(path,W,H,spp):
    sc=bpy.context.scene;r=sc.render;r.resolution_x=W;r.resolution_y=H;sc.cycles.samples=spp;sc.cycles.adaptive_threshold=.04;sc.cycles.max_bounces=5;sc.cycles.transparent_max_bounces=8;vl=sc.view_layers[0];vl.use_pass_z=True;s=r.image_settings
    if os.environ.get('BORDER'):a=[float(q) for q in os.environ['BORDER'].split(',')];r.use_border=True;r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=a
    bpy.ops.render.render(write_still=False);im=bpy.data.images['Render Result']
    try:s.media_type='MULTI_LAYER_IMAGE'
    except Exception:pass
    s.file_format='OPEN_EXR_MULTILAYER';s.color_depth='32';im.save_render(path+'.exr')
