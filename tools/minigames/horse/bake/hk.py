# Golf HORSE look test: what both places share. game (x right, y up, -z out) -> blender (x, f, y); 0 is the ball's deck, G the ground
from dl import *
import json,os,time
from paths import *
from scipy.ndimage import map_coordinates
C=json.load(open(OUT+'cam.json'));G=-C['TEE_H'];TG=[(t['px'],-t['pz'],r,t) for t,r in zip(C['T'],C['R'])];HX,HF,HY=C['HOOP']['x'],-C['HOOP']['z'],C['HOOP']['y']
rg=np.random.default_rng(7);random.seed(7);t0=time.time()
def clock(s):print('::',s,round(time.time()-t0,1),flush=True)
A=sys.argv[1:];VIEW=A[0] if A else 'tee';W_,H_,SPP=(int(v) for v in A[1:4]) if len(A)>3 else (800,450,16)
def ss(a,b,t):t=np.clip((np.asarray(t,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def vn(x,d,s,seed,oct=4,rough=.5):
    o=0;a=1;t=0
    for k in range(oct):
        g=np.random.default_rng(seed*31+k).standard_normal((256,256)).astype(np.float32);q=s/2**k;o=o+a*map_coordinates(g,[np.asarray(x,float)/q+17.3*k,np.asarray(d,float)/q+9.1*k],order=1 if k>1 else 3,mode='grid-wrap');t+=a*a;a*=rough
    return o/np.sqrt(t)
Tr=lambda x,y,z:Matrix.Translation((x,y,z))
Rx,Ry,Rz=(lambda a,k=k:Matrix.Rotation(a,4,k) for k in 'XYZ')
def sep(n,v):s=n.n('SeparateXYZ');n.l(v,s.inputs[0]);return s.outputs
def nz(n):return sep(n,n.n('NewGeometry').outputs['True Normal'])[2]
def at(n,name='col'):a=n.n('Attribute');a.attribute_name=name;return a.outputs[0]
def pat(o,name,c):
    c=np.asarray(c,np.float32);q=np.ones((len(c),4),np.float32);q[:,:c.shape[1]]=c;a=o.data.attributes.new(name,'FLOAT_COLOR','POINT');a.data.foreach_set('color',q.ravel());return o
def grid(name,x,d,y,mat,col=None,smooth=True):
    n,m=x.shape;i=np.arange(n*m).reshape(n,m);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);o=mesh(name,np.stack([x,d,y],-1).reshape(-1,3),f,mat,smooth)
    return pat(o,'w',col.reshape(-1,col.shape[-1])) if col is not None else o
def polar(name,h,mat,r0,r1,nr,na,half=40,col=None):
    r=np.exp(np.linspace(math.log(r0),math.log(r1),nr));a=np.radians(np.linspace(-half,half,na));Q,P=np.meshgrid(r,a,indexing='ij');x=Q*np.sin(P);d=Q*np.cos(P)-7;return grid(name,x,d,h(x,d),mat,col(x,d) if col else None)
def eye(screen=False): # the two eyes (plate-horse.js `EYES`, change them together): the stance, 2.5 times as wide as tall, and the projector's over the ball
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.clip_end=40000;c.clip_start=.05;o=link(bpy.data.objects.new('c',c));bpy.context.scene.camera=o;p=C['pitch']
    if screen:c.angle=2*math.atan(.585);c.shift_y=-.115/1.17;o.location=(0,0,C['eye']);o.rotation_euler=(math.pi/2,0,0)
    else:c.angle=math.radians(C['fov']);o.location=(0,-C['stance']['back'],C['eye']);o.rotation_euler=(math.pi/2-p,0,0)
    return o
SIZE={'wide':(2700,1080),'screen':(2560,1498)}
def ground(name,h): # what the picture's ground is, for the ball: every 2 m, centimetres
    x=np.arange(-250,251,2);f=np.arange(-70,451,2);X,F=np.meshgrid(x,f);y=np.round(h(X,F)*100).astype(np.int32);y[:,1:]-=y[:,:-1].copy();import gzip;d=REPO+'assets/plates/';open(d+f'gh_{name}.bin','wb').write(gzip.compress(np.array([-250,-70,len(x),len(f),2],np.int32).tobytes()+y.astype(np.int16).tobytes(),9))
def kinds(**k): # what moves in the picture, by material: the depth picture's B channel
    for m,i in k.items():
        for q in bpy.data.materials:
            if q.name.split('.')[0]==m:q.pass_index=i
def shoot(name,views={}):
    if VIEW in SIZE:eye(VIEW=='screen')
    else:p,t,f=views[VIEW];viewcam(p,t,f)
    sc=bpy.context.scene;r=sc.render;k=float(os.environ.get('K','1'));w,h=(int(v*k) for v in SIZE[VIEW]) if VIEW in SIZE else (W_,H_);r.resolution_x=w;r.resolution_y=h;sc.view_layers[0].use_pass_material_index=True;sc.cycles.samples=SPP;sc.cycles.adaptive_threshold=.03 if SPP>30 else .08;sc.cycles.transparent_max_bounces=10;sc.view_layers[0].use_pass_z=True;s=r.image_settings;r.use_persistent_data=False
    if os.environ.get('BORDER'):r.use_border=True;r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=[float(q) for q in os.environ['BORDER'].split(',')]
    clock('built');bpy.ops.render.render(write_still=False);im=bpy.data.images['Render Result']
    try:s.media_type='MULTI_LAYER_IMAGE'
    except Exception:pass
    s.file_format='OPEN_EXR_MULTILAYER';s.color_depth='32';im.save_render(OUT+f'{name}_{VIEW}.exr');clock('done')
def sunl(v,col,e,ang=.6):
    l=bpy.data.lights.new('sun','SUN');l.energy=e;l.color=col;l.angle=math.radians(ang);o=link(bpy.data.objects.new('sun',l));o.rotation_euler=Vector(v).normalized().to_track_quat('Z','Y').to_euler()
# ---- materials
def bw(n,c):o=n.n('RGBToBW');n.l(c,o.inputs[0]);return o.outputs[0]
def tex(name,t,k,s=1,v=1,tint=None,tf=.5,rough=.8,bs=.4,bd=.03,metal=0,uv=True,vc=True,dirt=.35):
    n=N(name);p=n.pos();i=uimg(n,TEX+t+'_d.jpg',uvn(n),k) if uv else n.img(TEX+t+'_d.jpg',p,1/k);c=hsv(n,i,s,v)
    if tint:c=n.mix(tf,c,n.mix(1,(1,1,1),tint,'MULTIPLY'))
    if vc:c=vcol(n,c)
    if dirt:c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.55,5,p),.42,.75),dirt),c,n.mix(1,c,(.45,.40,.34),'MULTIPLY'))
    return n.bsdf(c,rough,metal,bump=bw(n,i),bs=bs,bd=bd)
def vc(name,rough=.5,metal=0,dirt=.25,bs=.05,coat=0):
    n=N(name);p=n.pos();c=at(n);c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(1.4,6,p),.45,.8),dirt),c,n.mix(1,c,(.45,.40,.33),'MULTIPLY'));m=n.bsdf(c,rough,metal,bump=n.noise(9,3,p),bs=bs,bd=.02);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.05;return m
def emi(name,e,sample=True): # colour from the face, a light in its own right
    n=N(name);x=n.n('Emission');n.l(at(n),x.inputs[0]);x.inputs[1].default_value=e;n.l(x.outputs[0],n.out.inputs[0])
    if not sample:n.m.cycles.emission_sampling='NONE'
    return n.m
def hexc(h):h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)];return tuple(x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in c)
class K(U): # U with rounded things as well; bevelled when it is close to you
    def rod(s,a,b,r,col=(1,1,1),n=8,r1=None,m=0):s.path([a,b],r,col,n,r1,m)
    def path(s,P,r,col=(1,1,1),n=8,r1=None,m=0):
        P=[Vector(p) for p in P];r1=r if r1 is None else r1;pu=None;R_=[];ln=0;L=[]
        for i,p in enumerate(P):
            t=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized();u=(pu-t*pu.dot(t)).normalized() if pu is not None and (pu-t*pu.dot(t)).length>.01 else t.orthogonal().normalized();pu=u;v=t.cross(u);rr=r+(r1-r)*i/(len(P)-1);ln+=(p-P[i-1]).length if i else 0;L.append(ln);R_.append([p+(u*math.cos(j*6.28319/n)+v*math.sin(j*6.28319/n))*rr for j in range(n)])
        for i in range(len(P)-1):
            for j in range(n):k=(j+1)%n;s.q((R_[i][j],R_[i][k],R_[i+1][k],R_[i+1][j]),[(j/n*6.28*r,L[i]),((j+1)/n*6.28*r,L[i]),((j+1)/n*6.28*r,L[i+1]),(j/n*6.28*r,L[i+1])],col,m)
        for q,o in((0,1),(-1,-1)):
            c=P[q]
            for j in range(0,n,2):a=R_[q][j],R_[q][(j+1)%n],R_[q][(j+2)%n];s.q((c,*(a[::-1] if o>0 else a)),[(0,0)]*4,col,m)
    def sph(s,M,r,col=(1,1,1),n=16,k=9,m=0):s.lathe(M,[(max(1e-4,r*math.sin(math.pi*j/k)),-r*math.cos(math.pi*j/k)) for j in range(k+1)],n,col=col,m=m)
    def poly(s,P,col=(1,1,1),m=0): # a flat fan
        for i in range(1,len(P)-1):s.q((P[0],P[i],P[i+1],P[i+1]),[(q[0],q[1]) for q in(P[0],P[i],P[i+1],P[i+1])],col,m)
    def done(s,name,mat,bev=0,smooth=0):
        if not s.v:return None
        o=s.obj(name,mat,bool(smooth),smooth or 35)
        if bev:m=o.modifiers.new('b','BEVEL');m.width=bev;m.segments=2;m.limit_method='ANGLE';m.angle_limit=math.radians(40)
        return o
class Bag(dict): # one batch a material
    def __missing__(s,k):s[k]=K();return s[k]
    def done(s,mats,smooth=(),bev={}):
        for k,b in s.items():b.done('b_'+k,mats[k],bev.get(k,0),40 if k in smooth else 0)
# ---- leaves
def leafm(name,a,b,tr=.3,ran=1):
    n=N(name);o=n.n('ObjectInfo');c=n.mix(1,n.mix(o.outputs['Random'] if ran else .5,a,b),at(n,'k'),'MULTIPLY');p=n.n('BsdfPrincipled');n.l(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.55;t=n.n('BsdfTranslucent');n.l(n.mix(1,c,(1.25,1.2,.6),'MULTIPLY'),t.inputs[0]);m=n.n('MixShader');m.inputs[0].default_value=tr;n.l(p.outputs[0],m.inputs[1]);n.l(t.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);return n.m
def cards(name,c,nr,size,mat,k,r=rg,asp=.55): # leaves: folded diamonds facing out and about
    n=len(c);t=r.standard_normal((n,3));t-=nr*(t*nr).sum(1,keepdims=True);t/=np.linalg.norm(t,axis=1,keepdims=True);b=np.cross(nr,t);s=(size*r.uniform(.65,1.25,n))[:,None];v=np.stack([c-t*s,c-b*s*asp+nr*s*.18,c+t*s,c+b*s*asp+nr*s*.18],1).reshape(-1,3).astype(np.float32);o=mesh(name,v,np.arange(4*n).reshape(n,4),mat);return pat(o,'k',np.repeat(k,4)[:,None]*np.ones((1,3)))
def oak(seed,leaf,bark,H=13.,wide=1.,n=105000,ls=.125,trunk=.24,lobes=46): # a full shade tree: limbs to lobes, leaves on the lobes' outer skins
    r=np.random.default_rng(seed);b=K();th=H*trunk;cz=H*.62;P=[];Q=[];S=[];L=[]
    for i in range(lobes):
        for _ in range(30):
            u=r.standard_normal(3);u/=np.linalg.norm(u);q=u*np.array([H*.36*wide,H*.36*wide,H*.30])*r.uniform(.45,1.12)
            if q[2]>-H*.24 and all(np.linalg.norm(q-p)>H*.095 for p in L):break
        L.append(q)
    b.path([(0,0,-.4),(0,0,.25),(.03*H*r.normal()*.3,0,th*.6),(0,.02*H*r.normal(),th)],H*.032,n=10,r1=H*.021)
    for q in L:
        e=np.array([0,0,cz])+q;rad=H*r.uniform(.062,.125);m=np.array([q[0]*.35,q[1]*.35,th+(e[2]-th)*.55]);b.path([(0,0,th*.92),tuple(m),tuple(e)],H*.0085,n=5,r1=H*.002)
        k=n//lobes;u=r.standard_normal((k,3));u/=np.linalg.norm(u,axis=1,keepdims=True);d=r.uniform(0,1.12,k)**.45;bump=1+.22*np.sin(u[:,0]*5+q[0])*np.sin(u[:,1]*6+q[1])*np.cos(u[:,2]*5+q[2]);c=e+u*(rad*(.45+.62*d)*bump)[:,None]*[1,1,.82];P.append(c);nn=u+r.standard_normal((k,3))*.65+[0,0,.25];Q.append(nn/np.linalg.norm(nn,axis=1,keepdims=True))
        g=np.array([0,0,cz]);S.append(np.clip(.50+.42*(c[:,2]-(e[2]-rad))/(2*rad)+.12*np.linalg.norm((c-g)/[H*.45,H*.45,H*.38],axis=1)+.10*r.standard_normal(k),.25,1.25))
    return [b.done('trunk',bark,0,60),cards('leaf',np.concatenate(P),np.concatenate(Q),ls,leaf,np.concatenate(S),r)]
def shrub(seed,leaf,n=5000,ls=.05,bl=None,frac=0,flat=.7):
    r=np.random.default_rng(seed);P=[];Q=[];S=[]
    for i in range(7):a=r.uniform(0,6.28);q=r.uniform(0,.5);c=np.array([q*math.cos(a),q*math.sin(a),r.uniform(.15,.5)*flat]);k=n//7;u=r.standard_normal((k,3));u/=np.linalg.norm(u,axis=1,keepdims=True);p=c+u*(r.uniform(.3,.5)*(.4+.6*r.random(k)**.4))[:,None];p[:,2]=np.abs(p[:,2]);P.append(p);m=u+r.standard_normal((k,3))*.6;Q.append(m/np.linalg.norm(m,axis=1,keepdims=True));S.append(np.clip(.6+.4*u[:,2]+.15*r.standard_normal(k),.25,1.2))
    P,Q,S=map(np.concatenate,(P,Q,S));o=[cards('shr',P,Q,ls,leaf,S,r)]
    if bl:s=r.permutation(len(P))[:int(frac*len(P))];s=s[Q[s][:,2]>-.2];o.append(cards('blm',P[s]*1.05,Q[s],ls*1.1,bl,S[s]*1.1,r,.9))
    return o
def hide(q):
    for o in sum(q,[]):o.location=(0,-6000,-3000);o.hide_render=False
def put(q,x,d,y,s=1,rot=None,sz=1.):
    a=rot if rot is not None else random.random()*6.283
    for o in q:instance(o,(x,d,y),a,(s,s,s*sz))
def blades(name,mat,size=2.5,n=3600,h=.10,w=.016,seed=1,lean=.5,k0=.55): # a patch of turf
    r=np.random.default_rng(seed);x,y=r.uniform(-size/2,size/2,(2,n));a,b=r.uniform(0,6.283,(2,n));hh=h*r.uniform(.6,1.3,n);l=hh*lean*r.random(n);z=0*x
    v=np.stack([np.stack([x-w*np.cos(a),y-w*np.sin(a),z-.02],1),np.stack([x+w*np.cos(a),y+w*np.sin(a),z-.02],1),np.stack([x+l*np.cos(b),y+l*np.sin(b),hh],1)],1).reshape(-1,3);o=mesh(name,v,np.arange(3*n).reshape(n,3),mat);q=r.uniform(.75,1.2,n);return [pat(o,'k',np.stack([q*k0,q*k0,q*1.15],1).reshape(-1)[:,None]*np.ones((1,3)))]
def scatter(q,h,xs,ds,keep,y0=0,s=1.,lean=True): # patches laid on the ground's slope
    e=.6
    for x in xs:
        for d in ds:
            if not keep(x,d):continue
            z=float(h(np.array([x]),np.array([d]))[0]);gx=float(h(np.array([x+e]),np.array([d]))[0]-z)/e;gy=float(h(np.array([x]),np.array([d+e]))[0]-z)/e;o=random.choice(q)[0].copy();link(o);o.matrix_world=Matrix(((1,0,0,x),(0,1,0,d),(gx,gy,1,z+y0),(0,0,0,1)))@Rz(random.randrange(4)*1.5708)@Matrix.Scale(s,4)
# ---- text and pictures on flat things
def label(name,draw,w,h,px=64,e=0,alpha=False):
    from PIL import Image,ImageDraw;im=Image.new('RGBA',(int(w*px),int(h*px)),(0,0,0,0));draw(ImageDraw.Draw(im),im);p=OUT+f'tx_{name}.png';im.save(p);n=N('tx_'+name);i=n.n('TexImage');i.image=bpy.data.images.load(p);n.l(uvn(n),i.inputs[0])
    m=n.bsdf(i.outputs[0],.55,emit=i.outputs[0] if e else None,es=e,alpha=i.outputs[1] if alpha else None);return m
def quad(M,w,h,mat,name='pic'): # stands up, facing -y of M
    o=mesh(name,[tuple(M@Vector(q)) for q in((-w/2,0,0),(w/2,0,0),(w/2,0,h),(-w/2,0,h))],np.array([[0,1,2,3]]),mat);o.data.uv_layers.new(name='UVMap').data.foreach_set('uv',np.array([0,0,1,0,1,1,0,1],np.float32));return o
FT='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(s,p=FT):from PIL import ImageFont;return ImageFont.truetype(p,s)
def flags(B_,M,w,h,col,ph=0,kk='cloth',n=10): # a flag flying toward +x of M
    V=[[M@Vector((w*i/n,.10*w*math.sin(i*.9+ph)*(i/n),z*h-.07*w*(i/n)**2)) for z in(0,1)] for i in range(n+1)]
    for i in range(n):B_[kk].q((V[i][0],V[i+1][0],V[i+1][1],V[i][1]),[(0,0)]*4,tuple(c*(.85+.3*math.sin(i*.9+ph)) for c in col))
