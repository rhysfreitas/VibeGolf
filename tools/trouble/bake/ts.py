# Trouble Shooters look test: shared ground, sight lines, plants and finishing. game (x right, d downrange, y up) -> blender (x,d,y)
import paths
from bl import *
import json,cv2,os
from scipy.ndimage import map_coordinates,gaussian_filter as gf
R=np.random.default_rng(12)
def vnoise(x,d,s,seed,oct=4,rough=.5):
    o=0;a=1;t=0
    for k in range(oct):
        g=np.random.default_rng(seed*31+k).standard_normal((256,256)).astype(np.float32);q=s/2**k
        o=o+a*map_coordinates(g,[np.asarray(x)/q+17.3*k,np.asarray(d)/q+9.1*k],order=1 if k>2 else 3,mode='grid-wrap');t+=a*a;a*=rough
    return o/np.sqrt(t)
def ss(a,b,t):t=np.clip((t-a)/(b-a),0,1);return t*t*(3-2*t)
class Land:
    def __init__(s,name):
        s.J=J=json.load(open(OUT+name+'.json'));g=lambda n:np.fromfile(OUT+n+'.f32',np.float32).reshape(J['nd'],J['nx']);s.h0=g(name);s.play=g(name+'_play');s.sp=J['spots'];s.name=name
        s.fn=None
    def raw(s,x,d,a=None):return map_coordinates(s.h0 if a is None else a,[np.asarray(d,float)-s.J['D0'],np.asarray(x,float)-s.J['X0']],order=1,mode='nearest')
    def e(s,x,d,extra=()): # least spot-ellipse distance (1 = on an edge)
        m=np.full(np.shape(x),99.)
        for g in s.sp+list(extra):
            c,n=math.cos(g['rot']),math.sin(g['rot']);dx=x-g['x'];dd=d-g['d'];m=np.minimum(m,np.hypot((dx*c+dd*n)/g['rx'],(-dx*n+dd*c)/g['rd']))
        return m
    def h(s,x,d):
        x=np.asarray(x,float);d=np.asarray(d,float);q=(s.fn or s.raw)(np.atleast_1d(x),np.atleast_1d(d));return q if x.ndim else float(q[0])
    def sights(s,pts): # the highest anything may stand at (x,d) without hiding a target: from both eyes
        s.T=[]
        for ey in(-4.5,0.):
            for (x,d,y) in pts:s.T.append((ey,math.atan2(x,d-ey),math.hypot(x,d-ey),(y-1.6)/math.hypot(x,d-ey)))
        s.T=np.array(s.T)
    def cap(s,x,d,w=.012):
        x=np.atleast_1d(np.asarray(x,float));d=np.atleast_1d(np.asarray(d,float));o=np.full(x.shape,1e4)
        for ey in(-4.5,0.):
            T=s.T[s.T[:,0]==ey];a=np.arctan2(x,d-ey);r=np.hypot(x,d-ey)
            for _,ta,tr,ts in T:
                m=(np.abs(a-ta)<w+.6/np.maximum(r,1))&(r<tr);o=np.where(m,np.minimum(o,1.6+ts*r),o)
        return o
def rim(sp,extra=(),k=1.0,n=28,inner=True,L=None):
    p=[]
    for g in sp+list(extra):
        c,s=math.cos(g['rot']),math.sin(g['rot'])
        for f in((k,k*.75,k*.5,k*.25) if inner else (k,)):
            for i in range(n):
                a=i/n*6.2832;u,v=math.cos(a)*g['rx']*f,math.sin(a)*g['rd']*f;x_,d_=g['x']+u*c-v*s,g['d']+u*s+v*c;p.append((x_,d_,(float(L.raw(np.array([x_]),np.array([d_]))[0]) if L else g['y'])-.25))
    return p
def polar(name,L,mat,r0,r1,nr,na,half=62,disp=None,col=None,ey=-4.5):
    r=np.exp(np.linspace(math.log(r0),math.log(r1),nr));a=np.radians(np.linspace(-half,half,na));RR,AA=np.meshgrid(r,a,indexing='ij');x=RR*np.sin(AA);d=RR*np.cos(AA)+ey;y=L.h(x,d)
    if disp is not None:x,d,y=disp(x,d,y)
    i=np.arange(nr*na).reshape(nr,na);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);o=mesh(name,np.stack([x,d,y],-1).reshape(-1,3),f,mat,True)
    if col is not None:
        c=np.ones((nr*na,4),np.float32);q=col(x,d,y);c[:,:q.shape[-1]]=q.reshape(-1,q.shape[-1]);A=o.data.attributes.new('w','FLOAT_COLOR','POINT');A.data.foreach_set('color',c.ravel())
    return o
def patch(name,L,mat,x0,x1,d0,d1,st,lift=0,col=None):
    xs=np.arange(x0,x1+st,st);ds=np.arange(d0,d1+st,st);D,X=np.meshgrid(ds,xs,indexing='ij');Y=L.h(X,D)+lift;n,m=X.shape;i=np.arange(n*m).reshape(n,m);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);return mesh(name,np.stack([X,D,Y],-1).reshape(-1,3),f,mat,True)
def attr(n,name='w'):
    a=n.n('Attribute');a.attribute_name=name;s=n.n('SeparateColor');n.l(a.outputs[0],s.inputs[0]);return s.outputs
def hsv(n,c,h=.5,s=1,v=1):
    o=n.n('HueSaturation');o.inputs['Hue'].default_value=h;o.inputs['Saturation'].default_value=s;o.inputs['Value'].default_value=v;n.l(c,o.inputs['Color']);return o.outputs[0]
def bw(n,c):o=n.n('RGBToBW');n.l(c,o.inputs[0]);return o.outputs[0]
def nz(n):g=n.n('NewGeometry');s=n.n('SeparateXYZ');n.l(g.outputs['True Normal'],s.inputs[0]);return s.outputs[2]
# ---- plants: leaf cards on a real skeleton, instanced
def leafmat(name,a,b,tr=.35):
    n=N(name);o=n.n('ObjectInfo');at=n.n('Attribute');at.attribute_name='col';c=n.mix(o.outputs['Random'],a,b);c=n.mix(1,c,at.outputs[0],'MULTIPLY')
    p=n.n('BsdfPrincipled');n.l(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.55;t=n.n('BsdfTranslucent');n.l(n.mix(1,c,(1.25,1.3,.6),'MULTIPLY'),t.inputs[0]);m=n.n('MixShader');m.inputs[0].default_value=tr;n.l(p.outputs[0],m.inputs[1]);n.l(t.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);return n.m
def tube(b,P,r0,r1,n=6):
    P=[Vector(p) for p in P];k=len(b.v)
    for i,p in enumerate(P):
        t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized();u=t.orthogonal().normalized();v=t.cross(u);r=r0+(r1-r0)*i/(len(P)-1)
        b.v+=[tuple(p+(u*math.cos(a)+v*math.sin(a))*r) for a in np.arange(n)*2*math.pi/n]
    for i in range(len(P)-1):
        for j in range(n):b.f.append((k+i*n+j,k+i*n+(j+1)%n,k+(i+1)*n+(j+1)%n,k+(i+1)*n+j));b.c.append((1,1,1))
def cards(c,nrm,sz,rg,asp=.62): # one bent leaf-spray quad at each point
    n=len(c);t=rg.standard_normal((n,3));t-=nrm*(t*nrm).sum(1,keepdims=True);t/=np.linalg.norm(t,axis=1,keepdims=True);b=np.cross(nrm,t);s=(sz*rg.uniform(.6,1.3,n))[:,None]
    v=np.stack([c-t*s,c-b*s*asp,c+t*s,c+b*s*asp],1).reshape(-1,3);return v,np.arange(4*n).reshape(n,4)
def broad(seed,leaf,bark,n=26000,ls=.030,flat_=.8):
    """a broadleaf 1 unit tall: a forking trunk, limbs to a crown of clumps, leaves on the clumps' shells"""
    rg=np.random.default_rng(seed);b=B();tube(b,[(0,0,-.03),(.004,0,.12),(-.006,.01,.26),(.01,0,.36)],.030,.019,9);cl=[]
    for i in range(30):
        z=rg.uniform(0,1);a=rg.uniform(0,6.28);rad=.34*math.sqrt(max(0,1-(2*z-.85)**2*.72))*rg.uniform(.55,1.05);c=np.array([rad*math.cos(a),rad*math.sin(a),.36+z*.50]);cl.append((c,rg.uniform(.085,.15)))
        if i<16:m=c*np.array([.45,.45,1])*.6+np.array([0,0,.14]);tube(b,[(0,0,.22+.12*rg.random()),tuple(m),tuple(c)],.011,.003,5)
    cl.append((np.array([0,0,.62]),.2));w=np.array([q[1]**2 for q in cl]);w/=w.sum();P=[];Nn=[];K=[]
    for (c,r),k in zip(cl,rg.multinomial(n,w)):
        u=rg.standard_normal((k,3));u/=np.linalg.norm(u,axis=1,keepdims=True);q=c+u*np.array([1,1,flat_])*r*(rg.uniform(.35,1,k)**.4)[:,None]*(1+.28*np.sin(u[:,:1]*7+u[:,1:2]*5+c[0]*40));P.append(q);nn=u+rg.standard_normal((k,3))*.75+np.array([0,0,.35]);Nn.append(nn/np.linalg.norm(nn,axis=1,keepdims=True));K.append(np.clip(.62+.38*u[:,2]+.12*rg.standard_normal(k),.35,1.25))
    v,f=cards(np.concatenate(P),np.concatenate(Nn),ls*.5,rg);k=np.concatenate(K)[:,None]
    l=mesh('bl',v,f,leaf,col=k*np.array([[1,1,1]]));t=b.obj('bt',bark,True);return t,l
def fir(seed,leaf,bark,whorls=30,wide=.17,droop=.25,bare=.10):
    """a conifer 1 unit tall: whorls of drooping boughs, each a fan of needle sprays"""
    rg=np.random.default_rng(seed);b=B();tube(b,[(0,0,-.03),(0,0,.5),(.004,0,1)],.016,.001,7);P=[];T=[];S=[];K=[]
    for w in range(whorls):
        z=bare+(1-bare)*(w/whorls)**.92;ln=wide*(1-z)**.8*rg.uniform(.72,1.12)+.012;m=7 if z<.8 else 5
        for j in range(m):
            a=(j+rg.random())*6.283/m;L_=ln*rg.uniform(.7,1.1);d=np.array([math.cos(a),math.sin(a),0]);sd=np.array([-d[1],d[0],0]);zz=z+rg.uniform(-.012,.012)
            q=lambda t:np.array([0,0,zz])+d*L_*t+np.array([0,0,-droop*L_*(t**1.6)+.10*L_*t*t*t])
            if z<.75:tube(b,[tuple(q(0)),tuple(q(.8))],.003,.001,4)
            for t in np.arange(.12,1.02,.085):
                p=q(t);wd=L_*.42*(1-t*.75)
                for s_ in(-1,1):
                    P.append(p);T.append(d*.62+sd*s_*rg.uniform(.6,1)+np.array([0,0,-rg.uniform(.1,.55)]));S.append(wd*rg.uniform(.7,1.2)+.006);K.append(.55+.6*t*rg.uniform(.7,1.2))
                P.append(p);T.append(d+np.array([0,0,rg.uniform(-.5,.2)]));S.append(wd*.7+.006);K.append(.6+.6*t)
    P,T,S,K=map(np.array,(P,T,S,K));T/=np.linalg.norm(T,axis=1,keepdims=True);up=np.array([0,0,1.])+rg.standard_normal((len(P),3))*.35;B_=np.cross(T,up);B_/=np.linalg.norm(B_,axis=1,keepdims=True)
    v=[];kk=[] # each spray three slim fingers
    for g in(-.5,0,.5):
        D=T+B_*g;D/=np.linalg.norm(D,axis=1,keepdims=True);W=np.cross(D,np.cross(B_,D));e=P+D*S[:,None];m_=P+D*S[:,None]*.45+np.array([0,0,.004]);wv=B_*S[:,None]*.13;v.append(np.stack([P,m_-wv,e,m_+wv],1));kk.append(K)
    v=np.concatenate(v).reshape(-1,3);k=np.concatenate(kk)[:,None];l=mesh('fl',v,np.arange(len(v)).reshape(-1,4),leaf,col=k*np.array([[1,1,1]]));return b.obj('ft',bark,True),l
def bush(seed,leaf,n=5000,ls=.11):
    rg=np.random.default_rng(seed);P=[];Q=[];K=[]
    for i in range(9):
        a=rg.uniform(0,6.28);r=rg.uniform(0,.55);c=np.array([r*math.cos(a),r*math.sin(a),rg.uniform(.15,.5)]);k=n//9;u=rg.standard_normal((k,3));u/=np.linalg.norm(u,axis=1,keepdims=True);q=c+u*rg.uniform(.28,.48)*(rg.uniform(.3,1,k)**.4)[:,None];q[:,2]=np.abs(q[:,2]);P.append(q);nn=u+rg.standard_normal((k,3))*.7;Q.append(nn/np.linalg.norm(nn,axis=1,keepdims=True));K.append(np.clip(.6+.4*u[:,2]+.15*rg.standard_normal(k),.3,1.2))
    v,f=cards(np.concatenate(P),np.concatenate(Q),ls*.5,rg,.5);return (mesh('bush',v,f,leaf,col=np.concatenate(K)[:,None]*np.array([[1,1,1]])),)
def rockm(seed,mat,sub=4):
    from mathutils import noise as mn
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1);o=bpy.context.object;rg=random.Random(seed);pl=[(Vector((rg.gauss(0,1),rg.gauss(0,1),rg.gauss(0,1))).normalized(),rg.uniform(.45,.85)) for _ in range(11)]
    for v in o.data.vertices:
        p=v.co.copy()
        for n_,k in pl:
            q=p.dot(n_)-k
            if q>0:p-=n_*q*.93
        v.co=p*(1+.10*mn.noise(p*2.3+Vector((seed,0,0)))+.04*mn.noise(p*7))
    o.data.materials.append(mat);[setattr(f,'use_smooth',False) for f in o.data.polygons];return (o,)
def hide(ob):
    for q in ob:
        for o in q:o.location=(0,-5000,-3000)
def put(q,x,d,y,s,rot=None,sz=None):
    a=rot if rot is not None else random.random()*6.283
    for o in q:instance(o,(x,d,y),a,(s,s,s*(sz or 1)))
EYES={'wide':(2700,1080),'screen':(2560,1498),'game':(1280,720)} # a plate's two eyes: the stance (4.5 back, 1.6 up, 46 degrees tall, 2.5 times as wide) and the projector's (src/stance.js screenView: over the ball, level); trouble-scene.js `eyes` says the same
def cam(eye='game',ballat=.88):
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.clip_end=20000;c.clip_start=.05;o=link(bpy.data.objects.new('c',c));bpy.context.scene.camera=o
    if eye=='screen':c.angle=2*math.atan(.585);c.shift_y=-.115/1.17;o.location=(0,0,1.6);o.rotation_euler=(math.pi/2,0,0);return o
    vf=46;c.angle=math.radians(vf);p=math.atan2(1.6,4.5)-math.atan((2*ballat-1)*math.tan(math.radians(vf/2)));o.location=(0,-4.5,1.6);o.rotation_euler=Vector((0,100,-100*math.tan(p))).to_track_quat('-Z','Y').to_euler();return o
def args(): # python3 <scene>.py <wide|screen|game> <out> [size k] [samples] [words]
    e=sys.argv[1];k=float(sys.argv[3]) if len(sys.argv)>3 else 1;W,H=EYES.get(e,EYES['game']);return e,sys.argv[2],int(W*k),int(H*k),int(sys.argv[4]) if len(sys.argv)>4 else 32
def ground(L,x0,x1,d0,d1,mask): # what the bake did to the ground, for the ball: centimetres on a 1 m grid -> assets/trouble/<scene>.bin
    import gzip,struct
    X,D=np.meshgrid(np.arange(x0,x1+1.),np.arange(d0,d1+1.));q=np.round((L.fn(X,D)-L.raw(X,D))*mask(X,D)*100);q=np.clip(q,-32000,32000).astype('<i2');p=q.copy();p[:,1:]-=q[:,:-1] # differences pack smaller
    os.makedirs(paths.REPO+'assets/trouble',exist_ok=True);f=paths.REPO+f'assets/trouble/{L.name}.bin';open(f,'wb').write(gzip.compress(struct.pack('<4i',x0,d0,X.shape[1],X.shape[0])+p.tobytes(),9,mtime=0));print('ground',f,os.path.getsize(f)//1024,'KB','from',q.min()/100,'to',q.max()/100,'m')
def sun(az,el,col,e,ang=.6): # az, el as the game's stage.js: x = sin az, z = cos az (behind you)
    a,b=math.radians(az),math.radians(el);v=Vector((math.sin(a)*math.cos(b),-math.cos(a)*math.cos(b),math.sin(b)));l=bpy.data.lights.new('sun','SUN');l.energy=e;l.color=col;l.angle=math.radians(ang);o=link(bpy.data.objects.new('sun',l));o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return v
def exr(path,W,H,spp):
    sc=bpy.context.scene;r=sc.render;r.resolution_x=W;r.resolution_y=H;sc.cycles.samples=spp;sc.cycles.adaptive_threshold=.04;sc.cycles.max_bounces=4;sc.cycles.transparent_max_bounces=8;vl=sc.view_layers[0];vl.use_pass_z=True;vl.use_pass_material_index=True;s=r.image_settings
    if os.environ.get('BORDER'):
        a=[float(q) for q in os.environ['BORDER'].split(',')];r.use_border=True;r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=a
    bpy.ops.render.render(write_still=False);im=bpy.data.images['Render Result']
    try:s.media_type='MULTI_LAYER_IMAGE'
    except Exception:pass
    s.file_format='OPEN_EXR_MULTILAYER';s.color_depth='32';im.save_render(path+'.exr')
def tufts(L,a,b,n,ok=None,hh=(.16,.42)): # grass on the slope under the tee: only the projector's eye sees it
    m=leafmat('tuft',a,b,.3);q=[]
    for k in range(5):
        r=np.random.default_rng(90+k);c=46;x,d=r.normal(0,.16,(2,c));t=r.uniform(0,6.283,c);h=r.uniform(.45,1,c);l=r.uniform(.10,.42,c)*h;w=.013;u=np.stack([-np.sin(t),np.cos(t),0*t],1)*w;p=np.stack([x,d,0*x-.05],1);mid=p+np.stack([np.cos(t)*l*.35,np.sin(t)*l*.35,h*.62],1);e=p+np.stack([np.cos(t)*l,np.sin(t)*l,h],1)
        v=np.stack([p-u,p+u,mid+u*.8,mid-u*.8,e],1).reshape(-1,3);f=[];[f.extend([(i*5,i*5+1,i*5+2,i*5+3),(i*5+3,i*5+2,i*5+4)]) for i in range(c)];q.append((mesh('tuft',v,f,m,col=np.repeat(r.uniform(.6,1.2,c),2)[:,None]*np.ones((1,3))),))
    hide(q);r=np.random.default_rng(7);R_=np.exp(r.uniform(math.log(2.0),math.log(44),n));A=r.uniform(-1.0,1.0,n);X=R_*np.sin(A);D=np.maximum(R_*np.cos(A),1.5);keep=vnoise(X,D,3.2,71,3)>-.55
    if ok is not None:keep&=ok(X,D)
    for x,d,y in zip(X[keep],D[keep],L.h(X[keep],D[keep])):put(random.choice(q),x,d,y,random.uniform(*hh)*(1+math.hypot(x,d)*.012))
