# Photo Finish: what its three places share: the two eyes, models, painted pictures, enamel and brass, and the bake.
# game (x right, d downrange, y up) -> blender (x, d, y)
import paths
from paths import *
from build import *
import cairocffi as cairo,time,glob
YD=.9144;LANE=44;LX=[-44,0,44,88];COLH=[0xd23a2e,0x2f78c8,0xf0b429,0x3fa35c];COL=[hexc(h) for h in COLH]
SHOT=dict(derby=(46,.975),clown=(56,.953),rocket=(52,.93))
EYES={'wide':(2700,1080),'screen':(2560,1498)} # the two eyes: the stance (5.2 back, 1.6 up), 2.5 times as wide as tall, and the projector's (src/stance.js screenView). derby-plates.js `eyesFor` says the same
def eye(s,screen=False):
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.clip_end=20000;c.clip_start=.05;o=link(bpy.data.objects.new('c',c));bpy.context.scene.camera=o
    if screen:c.angle=2*math.atan(.585);c.shift_y=-.115/1.17;o.location=(0,0,1.6);o.rotation_euler=(math.pi/2,0,0);return o
    vf,b=SHOT[s];c.angle=math.radians(vf);p=math.atan2(1.6,5.2)-math.atan((2*b-1)*math.tan(math.radians(vf/2)));o.location=(0,-5.2,1.6);o.rotation_euler=Vector((0,100,-100*math.tan(p))).to_track_quat('-Z','Y').to_euler();return o
LAY={} # name -> objects: what the game switches, moves or draws at another size, each a picture of its own
class layer:
    def __init__(s,n):s.n=n
    def __enter__(s):s.b=set(bpy.data.objects)
    def __exit__(s,*a):LAY.setdefault(s.n,[]).extend(o for o in bpy.data.objects if o not in s.b)
def bbox(k,pad=.004):
    from bpy_extras.object_utils import world_to_camera_view as w2
    sc=bpy.context.scene;bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();P=[]
    for o in LAY[k]:
        if o.type not in('MESH','FONT','CURVE'):continue
        e=o.evaluated_get(dg);m=e.to_mesh();v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);v=v.reshape(-1,3);v=v[::max(1,len(v)//400)];P+=[w2(sc,sc.camera,o.matrix_world@Vector(q)) for q in v]+[w2(sc,sc.camera,o.matrix_world@Vector(c)) for c in o.bound_box if len(v)<9]
    P=[p for p in P if p.z>.1];return [max(0,min(p.x for p in P)-pad),min(1,max(p.x for p in P)+pad),max(0,min(p.y for p in P)-pad*2),min(1,max(p.y for p in P)+pad*2)]
def bake(s,shade=(),pct=2,exposure=0,look='AgX - Medium High Contrast',size={},spp=(56,64)):
    """python3 <scene>.py [only=plate,parts,<part>...] [w W s SPP: a quick look instead, `mid` for a race half run]
    the place from both eyes with every part of LAY out of sight (those in `shade` still throw their shade), then each part alone from the stance's eye at `pct` times the size, lit by all the rest"""
    import json;a=sys.argv;sc=bpy.context.scene;sc.view_settings.look=look;sc.cycles.max_bounces=5;sc.cycles.transparent_max_bounces=12;sc.cycles.adaptive_threshold=.04;sc.view_settings.exposure=exposure;r=sc.render;r.resolution_percentage=100
    def state(cam,there):
        for k,v in LAY.items():
            for o in v:o.visible_camera=k in cam;o.hide_render=not(k in cam or k in there)
    for o in [q for q in bpy.data.objects if q.name.split('.')[0]=='ball' and 'w' not in a]:bpy.data.objects.remove(o) # the ball is the game's
    laid={o for v in LAY.values() for o in v};base=[o for o in bpy.data.objects if o not in laid and o.type in('MESH','FONT','CURVE','LIGHT')]
    for o in base:
        if o.type=='LIGHT':o.visible_camera=False
    if 'w' in a: # a look
        W=int(a[a.index('w')+1]);scr='screen' in a;state([k for k in LAY if k in shade or k.endswith(('_a','_0'))],());eye(s,scr);sc.cycles.adaptive_threshold=.08
        if 'view' in a:v=[float(q) for q in a[a.index('view')+1].split(',')];viewcam(v[:3],v[3:6],v[6])
        t=time.time();render(OUT+s,W,int(W*.585) if scr else int(W*.4),int(a[a.index('s')+1]),exposure=exposure,passes=False);print('rendered',round(time.time()-t));return
    want=next((q[5:].split(',') for q in a if q.startswith('only=')),['plate','parts']);d=OUT+'bake/';mp=d+s+'.json';meta=json.load(open(mp)) if os.path.exists(mp) else {}
    def shot(n,W,H,sp,film,box=None):
        t=time.time();r.use_border=box is not None;r.use_crop_to_border=True
        if box:r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=box
        r.resolution_x,r.resolution_y=int(W),int(H);sc.cycles.samples=sp;r.film_transparent=film;vl=sc.view_layers[0];vl.use_pass_z=vl.use_pass_material_index=True;i=r.image_settings;i.file_format='PNG';i.color_mode='RGBA';i.color_depth='8';bpy.ops.render.render();im=bpy.data.images['Render Result'];im.save_render(d+n+'.png')
        try:i.media_type='MULTI_LAYER_IMAGE'
        except Exception:pass
        i.file_format='OPEN_EXR_MULTILAYER';i.color_depth='32';im.save_render(d+n+'.exr')
        try:i.media_type='IMAGE'
        except Exception:pass
        print('SHOT',n,W,H,box and [round(q,3) for q in box],round(time.time()-t),'s',flush=True)
    if 'plate' in want:
        for e in('wide','screen'):
            if 'eye='+('screen' if e=='wide' else 'wide') in a:continue
            for o in [q for q in bpy.data.objects if q.type=='CAMERA']:bpy.data.objects.remove(o)
            state((),shade);eye(s,e=='screen');shot(f'{s}_{e}',*EYES[e],spp[0],False)
    for o in [q for q in bpy.data.objects if q.type=='CAMERA']:bpy.data.objects.remove(o)
    eye(s);r.use_persistent_data=True;r.resolution_x,r.resolution_y=EYES['wide'];there=[k for k in shade]
    for o in base:
        o.visible_camera=False
        if o.get('beside'):o.hide_render=True # what stands against a part and would leave it black there
    for k in LAY:
        if not('parts' in want or k in want):continue
        fam=k.split('_')[0];state((k,),[q for q in there if q.split('_')[0]!=fam]);b=bbox(k)
        if k in size:b=size[k][1] or b
        p=size[k][0] if k in size else pct;meta[k]=b;shot(f'{s}_{k}',2700*p,1080*p,spp[1],True,b);json.dump(meta,open(mp,'w'))
def model(path,yaw=0,pitch=0,box=None,frame=None,keep=None,mx=1024):
    b=set(bpy.data.objects);ib=set(bpy.data.images);bpy.ops.import_scene.gltf(filepath=path);new=[o for o in bpy.data.objects if o not in b]
    for i in bpy.data.images:
        if i not in ib and max(i.size)>mx:k=mx/max(i.size);i.scale(max(1,int(i.size[0]*k)),max(1,int(i.size[1]*k)))
    if frame is not None:bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();ms=[]
    for o in new:
        if o.type=='MESH' and len(o.data.polygons) and not o.name.startswith('Icosphere') and (not keep or keep(o)):
            m=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg);n=link(bpy.data.objects.new('m',m));n.data.transform(o.matrix_world);ms.append(n)
    for o in new:bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT');[n.select_set(True) for n in ms];bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;o.data.transform(Matrix.Rotation(math.radians(yaw),4,'Z')@Matrix.Rotation(math.radians(pitch),4,'X'));v=co(o);a,e=v.min(0),v.max(0);o.data.transform(Matrix.Translation((-(a[0]+e[0])/2,-(a[1]+e[1])/2,-a[2])));o.hide_render=True;o['s']=list(map(float,e-a));o['c']=[float(a[0]+e[0])/2,float(a[1]+e[1])/2,float(a[2])];return o
def co(o):v=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',v);return v.reshape(-1,3)
def ph(n,**k):return model(PH+f'{n}/{n}.gltf',**k)
def stand(o,x,d,y,h=None,w=None,rot=0,mat=None):
    s=o['s'];k=h/s[2] if h else w/max(s[0],s[1]);n=o.copy();n.hide_render=False;link(n)
    if mat:n.data=o.data.copy();n.data.materials.clear();n.data.materials.append(mat)
    n.location=(x,d,y);n.scale=(k,k,k);n.rotation_mode='XYZ';n.rotation_euler=(0,0,rot);return n
def paint(name,w,h,fn): # a picture drawn with cairo -> a texture; y down
    p=OUT+'p_'+name+'.png';s=cairo.ImageSurface(cairo.FORMAT_ARGB32,w,h);c=cairo.Context(s);fn(c,w,h);s.write_to_png(p);return p
def rgb(c,h,a=1):c.set_source_rgba(((h>>16)&255)/255,((h>>8)&255)/255,(h&255)/255,a)
def picmat(name,path,rough=.35,metal=0,wear=.4,under=(.16,.13,.11),em=0,scale=.35,spec=.5): # a picture on UVs as lithographed enamel: scuffed, chipped to metal
    n=N(name);u=n.n('UVMap').outputs[0];i=n.n('TexImage');i.image=bpy.data.images.load(path,check_existing=True);n.l(u,i.inputs[0]);p=n.pos();c=i.outputs[0]
    ch=n.ramp(n.math('ADD',n.noise(scale,9,p,.72),n.math('MULTIPLY',n.noise(scale*.18,3,p),.35)),.80-.10*wear,.83-.10*wear);gr=n.ramp(n.noise(scale*.35,6,p),.35,.75)
    c=n.mix(n.math('MULTIPLY',gr,.35*wear+.08),c,n.mix(1,c,(.55,.45,.32),'MULTIPLY'));c=n.mix(ch,c,under);r=n.math('ADD',n.math('MULTIPLY',gr,.18),rough);m=n.bsdf(c,r,metal,bump=ch,bs=-.25,bd=.05,emit=c if em else None,es=em);return m
def quad(name,P,mat,uv=((0,0),(1,0),(1,1),(0,1))): # P: bl,br,tr,tl
    o=mesh(name,P,[(0,1,2,3)],mat);l=o.data.uv_layers.new(name='UVMap');[setattr(l.data[i],'uv',uv[i]) for i in range(4)];return o
def enamel(name,col,rough=.28,wear=.5,under=(.20,.17,.15),k=.5,metal=0,coat=.4):
    n=N(name);p=n.pos();nb=n.noise(k,10,p,.72);ch=n.ramp(nb,.70-.09*wear,.72-.09*wear);g=n.ramp(n.noise(k*.3,6,p),.3,.75);c=n.mix(n.math('MULTIPLY',g,.3),col,tuple(q*.55 for q in col));c=n.mix(ch,c,under);m=n.bsdf(c,n.math('ADD',n.math('MULTIPLY',g,.2),rough),metal,bump=ch,bs=-.3,bd=.05);b=m.node_tree.nodes['Principled BSDF'];b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.15;return m
def brass(name='brass',col=(.80,.52,.17),rough=.22,wear=.5):
    n=N(name);p=n.pos();g=n.ramp(n.noise(.9,7,p,.65),.35,.75);return n.bsdf(n.mix(n.math('MULTIPLY',g,wear),col,(.20,.11,.04)),n.math('ADD',n.math('MULTIPLY',g,.25),rough),1,bump=n.noise(3,4,p),bs=.06,bd=.05)
def text(s,p,h,mat,font='rye',ext=.4,rot=(math.pi/2,0,0),bev=.12,align='CENTER',w=None):
    c=bpy.data.curves.new('x','FONT');c.body=s;c.size=h;c.extrude=ext;c.align_x=align;c.align_y='CENTER';c.bevel_depth=bev;c.bevel_resolution=2;c.font=bpy.data.fonts.load(FONT+font+'.ttf',check_existing=True);o=link(bpy.data.objects.new('x',c));o.location=p;o.rotation_euler=rot;c.materials.append(mat)
    if w:bpy.context.view_layer.update();o.scale=(w/o.dimensions[0],)*3
    return o
class Bulbs:
    def __init__(s):s.p=[]
    def add(s,x,d,y,r=.3):s.p.append((x,d,y,r))
    def line(s,a,b,step,r):
        a,b=np.array(a,float),np.array(b,float);n=max(1,round(np.linalg.norm(b-a)/step));[s.add(*(a+(b-a)*i/n),r) for i in range(n+1)]
    def ring(s,x,d,y,R,n,r,e=1):[s.add(x+R*math.cos(a),d,y+R*e*math.sin(a),r) for a in np.arange(n)*2*math.pi/n]
    def obj(s,name,col=(1,.62,.26),e=9,kind=0):
        import bmesh
        bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1);bv=np.array([v.co[:] for v in bm.verts],np.float32);bf=np.array([[v.index for v in f.verts] for f in bm.faces]);bm.free();q=np.array(s.p,np.float32);v=(bv[None]*q[:,None,3:]+q[:,None,:3]).reshape(-1,3);f=(bf[None]+np.arange(len(q))[:,None,None]*len(bv)).reshape(-1,3);m=glow(name,col,e);m.pass_index=kind;return mesh(name,v,f,m,True)
def sdfmesh(fn,lo,hi,res,mat,colfn=None,name='sdf'):
    from skimage.measure import marching_cubes
    ax=[np.arange(lo[i],hi[i]+res,res,np.float32) for i in range(3)];X,Y,Z=np.meshgrid(*ax,indexing='ij');F=fn(X,Y,Z).astype(np.float32);v,f,_,_=marching_cubes(F,0.);v=v*res+np.array(lo,np.float32);o=mesh(name,v,f[:,::-1].astype(np.int32),mat,True)
    if colfn is not None:c=np.ones((len(v),4),np.float32);c[:,:3]=colfn(*v.T);a=o.data.attributes.new('w','FLOAT_COLOR','POINT');a.data.foreach_set('color',c.ravel())
    return o
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def ell(X,Y,Z,c,r):q=np.sqrt(((X-c[0])/r[0])**2+((Y-c[1])/r[1])**2+((Z-c[2])/r[2])**2);return (q-1)*min(r)
