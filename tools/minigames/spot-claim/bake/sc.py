# Spot Claim's three places: shared pieces, the two eyes, and the bake. blender x right, y downrange, z up; the ball at 0,0,0; the board's middle at (0,132.588,-25)
from paths import LIB
from ts import *
from paths import LIB
import bmesh,glob
PITCH=30*.9144;MID=145*.9144;BY=-25.;SIDE=14*.9144
SPOT=[((i%3-1)*PITCH,MID-PITCH+(i//3)*PITCH) for i in range(9)] # row 0 near
SIDES=dict(s20=20*.9144,s14=14*.9144,s10=10*.9144,s7=7*.9144) # a spot's side for each level (spot-logic.js DIFFICULTIES)
rnd=random.Random(5);RG=np.random.default_rng(5)
TX=lambda n:TEX+n+'_d.jpg'
def imp(name):
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=LIB+f'{name}/{name}.gltf');return [o for o in bpy.data.objects if o not in b]
PR={}
def proto(name,pick=None,rot=None):
    """a scanned model joined, its foot at 0,0,0, one unit tall unless you ask otherwise; hidden"""
    k=(name,str(pick),str(rot))
    if k in PR:return PR[k]
    os_=imp(name);bpy.context.view_layer.update();ms=[]
    for o in os_:
        if o.type=='MESH' and (not pick or any(p in o.name for p in pick)):
            n=link(bpy.data.objects.new(name,o.data.copy()));n.matrix_world=o.matrix_world.copy();ms.append(n)
    for o in os_:bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT');[n.select_set(True) for n in ms];bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;Mx=o.matrix_world.copy()
    if rot:Mx=Matrix.Rotation(math.radians(rot[1]),4,rot[0])@Mx
    o.data.transform(Mx);o.matrix_world=Matrix.Identity(4);v=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',v);v=v.reshape(-1,3);a,b=v.min(0),v.max(0)
    o.data.transform(Matrix.Translation((-(a[0]+b[0])/2,-(a[1]+b[1])/2,-a[2])));o.hide_render=True;PR[k]=(o,b-a);return PR[k]
def stand(name,p,h=None,w=None,rot=0,pick=None,pre=None,mat=None,tilt=(0,0),k=None):
    o,s=proto(name,pick,pre);k=k or (h/s[2] if h else w/max(s[0],s[1]));n=o.copy();n.hide_render=False;link(n);n.location=p;n.scale=(k,k,k);n.rotation_mode='ZYX';n.rotation_euler=(math.radians(tilt[0]),math.radians(tilt[1]),math.radians(rot))
    if mat:n.data=n.data.copy();n.data.materials.clear();n.data.materials.append(mat)
    return n
def parts(name):
    r=[]
    for o in imp(name):
        if o.type=='MESH':
            bpy.context.view_layer.update();o.data=o.data.copy();o.data.transform(o.matrix_world);o.parent=None;o.matrix_world=Matrix.Identity(4);v=np.array([q.co for q in o.data.vertices]);a,b=v.min(0),v.max(0);o.data.transform(Matrix.Translation((-(a[0]+b[0])/2,-(a[1]+b[1])/2,-a[2])));o.hide_render=True;o['s']=[float(q) for q in b-a];r.append(o)
    return r
def inst(o,p,k=1,rot=None,tilt=(0,0)):
    n=o.copy();n.hide_render=False;link(n);n.location=p;n.scale=(k,k,k) if not isinstance(k,tuple) else k;n.rotation_mode='ZYX';n.rotation_euler=(math.radians(tilt[0]),math.radians(tilt[1]),rnd.uniform(0,6.283) if rot is None else math.radians(rot));return n
_m={}
def tmat(tex,k,tint=(1,1,1),rough=.6,bump=.3,bd=.05,obj=True,axis=None,vary=.35,vs=.05,metal=0,coat=0,blend=.12):
    key=(tex,k,tint,rough,bump,bd,obj,axis,coat)
    if key in _m:return _m[key]
    n=N('t_'+tex);c=n.n('TexCoord').outputs['Object'] if obj else n.pos()
    if axis:r=n.n('Mapping');r.inputs['Rotation'].default_value=[math.radians(q) for q in axis];n.l(c,r.inputs[0]);c=r.outputs[0]
    i=n.img(TX(tex),c,k,blend=blend);col=n.mix(1,i,tint,'MULTIPLY');col=n.mix(vary,col,n.mix(n.ramp(n.noise(vs,4,c),.3,.7),(.55,.52,.5),(1.3,1.28,1.25)),'MULTIPLY');m=n.bsdf(col,rough,metal,bump=i,bs=bump,bd=bd)
    if coat:
        b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.12
    _m[key]=m;return m
def pm(name,col,rough=.5,metal=0,coat=0,sss=0,var=.0,bump=0,bk=8.,bd=.02):
    """plain paint, plastic, lacquer"""
    if name in _m:return _m[name]
    n=N(name);c=n.n('TexCoord').outputs['Object'];q=col if not var else n.mix(n.ramp(n.noise(.35,5,c),.3,.7),tuple(x*(1-var) for x in col),tuple(min(1,x*(1+var*.5)) for x in col));m=n.bsdf(q,rough,metal,bump=n.noise(bk,3,c) if bump else None,bs=bump,bd=bd);b=[z for z in n.t.nodes if z.type=='BSDF_PRINCIPLED'][0]
    if coat:b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.08
    if sss:b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1,.6,.4);b.inputs['Subsurface Scale'].default_value=1.2
    _m[name]=m;return m
class W:
    def __init__(s,mat):s.b=B();s.m=mat
    def beam(s,a,b,w,h=None):
        a,b=Vector(a),Vector(b);z=b-a;L_=z.length;q=z.to_track_quat('Z','Y').to_matrix().to_4x4();s.b.box(Matrix.Translation(a)@q,w,h or w,L_);return s
    def box(s,x,d,y,w,dp,h,rot=0):s.b.box(T(x,d,y,math.radians(rot)),w,dp,h);return s
    def mbox(s,M,w,d,h):s.b.box(M,w,d,h);return s
    def done(s,bevel=.04,seg=2):
        if not s.b.v:return None
        o=s.b.obj('w',s.m)
        if bevel:m=o.modifiers.new('b','BEVEL');m.width=bevel;m.segments=seg;m.limit_method='ANGLE'
        return o
def lathe(p,prof,mat,n=32,rot=None,smooth=True):
    b=B();b.lathe(Matrix.Translation(p)@(rot or Matrix.Identity(4)),prof,n);return b.obj('l',mat,smooth)
def tubeo(pts,r,mat,cyc=False,res=3):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res;s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for i,p in enumerate(pts):s.points[i].co=(*p,1)
    s.use_cyclic_u=cyc;o=link(bpy.data.objects.new('t',c));c.materials.append(mat);return o
def imgmat(name,rgb,rough=.5,coat=0,bump=None,bs=.1): # a picture painted here (numpy rgb 0-255), laid by its own uv
    import cv2
    p=OUT+name+'.png';cv2.imwrite(p,rgb[:,:,::-1]);n=N(name);t=n.n('TexImage');t.image=bpy.data.images.load(p,check_existing=False);u=n.n('UVMap');n.l(u.outputs[0],t.inputs[0]);m=n.bsdf(t.outputs[0],rough,bump=t.outputs[0] if bump else None,bs=bs,bd=.05)
    if coat:b=[z for z in n.t.nodes if z.type=='BSDF_PRINCIPLED'][0];b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.15
    return m
def quad(M,w,d,mat,seg=1,fn=None): # a flat picture on M's xy, its uv square
    n=seg+1;X,Y=np.meshgrid(np.linspace(-.5,.5,n),np.linspace(-.5,.5,n));Z=fn(X,Y) if fn else X*0;v=np.stack([X*w,Y*d,Z],-1).reshape(-1,3);A=np.array(M);v=v@A[:3,:3].T+A[:3,3];i=np.arange(n*n).reshape(n,n);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);o=mesh('q',v,f,mat,seg>1);uv=o.data.uv_layers.new(name='UVMap');U=np.stack([X+.5,Y+.5],-1).reshape(-1,2)[f.ravel()];uv.data.foreach_set('uv',U.ravel().astype(np.float32));return o
def paint(w,h,fn): # cairo -> rgb
    import cairocffi as C
    s=C.ImageSurface(C.FORMAT_RGB24,w,h);c=C.Context(s);fn(c,w,h);return np.frombuffer(s.get_data(),np.uint8).reshape(h,w,4)[:,:,2::-1].copy()
def txt(c,s,x,y,size,col,font='DejaVu Serif',bold=True,ang=0):
    c.save();c.select_font_face(font,0,1 if bold else 0);c.set_font_size(size);e=c.text_extents(s);c.translate(x,y);c.rotate(ang);c.move_to(-e[2]/2-e[0],-e[1]/2-e[3]*0-e[3]/2*0);c.set_source_rgb(*col);c.show_text(s);c.restore()
def grid(name,xs,ds,fn,mat,smooth=True):
    X,D=np.meshgrid(xs,ds,indexing='ij');Z=fn(X,D);a,b=X.shape;i=np.arange(a*b).reshape(a,b);f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);return mesh(name,np.stack([X,D,Z],-1).reshape(-1,3),f,mat,smooth)
# ---------- the two eyes the game has (src/minigames/scenes/spot-plates.js SPOT_EYES: change them together)
EYES={'wide':(2700,1080),'screen':(2560,1498)}
def scam(eye='wide'):
    [bpy.data.objects.remove(o) for o in [q for q in bpy.data.objects if q.type=='CAMERA']];t=math.tan(math.radians(23));p=math.atan2(1.6,4.5)-math.atan(.6*t)
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.clip_end=20000;c.clip_start=.05;o=link(bpy.data.objects.new('c',c));bpy.context.scene.camera=o
    if eye=='screen':c.angle=2*math.atan(.585);c.shift_y=-.115/1.17;o.location=(0,0,1.65);o.rotation_euler=(math.pi/2,0,0)
    else:c.angle=math.radians(46);o.location=(0,-4.5,1.65);o.rotation_euler=(math.pi/2-p,0,0)
    return o
# ---------- what the game switches: layers. f<state>_<side> the ground of all nine spots (state 0 nobody's, 1-4 a
# player's), p<state>_r<row> what stands on them
LAY={}
class layer:
    def __init__(s,n):s.n=n
    def __enter__(s):s.b=set(bpy.data.objects)
    def __exit__(s,*a):LAY.setdefault(s.n,[]).extend(o for o in bpy.data.objects if o not in s.b)
def tag(m,i):m=m.copy();m.pass_index=i;return m # what moves in the picture (pack.py, and the plate's shader): 11 cloth, 12 a rainy window, 13 people, 14 the cat's tail, 1 a fall, 15 water
def about(o,p,k):o.matrix_world=Matrix.Translation(p)@Matrix.Scale(k,4)@Matrix.Translation(-Vector(p))
def cells(eye,m=0): # the board's nine cells in the picture: left, right, bottom, top as shares
    from bpy_extras.object_utils import world_to_camera_view as w2
    bpy.context.view_layer.update();h=1.5*PITCH+m;P=[w2(bpy.context.scene,bpy.context.scene.camera,Vector((x,MID+y,BY))) for x in(-h,h) for y in(-h,h)];return [min(p.x for p in P),max(p.x for p in P),min(p.y for p in P),max(p.y for p in P)]
def bbox(objs,pad=.004):
    from bpy_extras.object_utils import world_to_camera_view as w2
    bpy.context.view_layer.update();c=bpy.context.scene.camera;P=[w2(bpy.context.scene,c,o.matrix_world@Vector(q)) for o in objs if o.type in('MESH','CURVE') for q in o.bound_box];return [max(0,min(p.x for p in P)-pad),min(1,max(p.x for p in P)+pad),max(0,min(p.y for p in P)-pad),min(1,max(p.y for p in P)+pad)]
def ball():
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,radius=.0427,location=(0,0,.075));o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(flat('ballm',(.85,.85,.85),.25))
def go(place,states=5,tops=(),scale=None,always=(),keep=None):
    """python3 <place>.py bake [wide|screen] [plate|flats|tops] [k=1] [spp=..]     or  look <out> <k> <spp> [wide|screen]
    tops: the states that have something standing. scale(side): how big it stands there. always: the state standing in the place's own picture (unseen, for its shade)"""
    import json,time
    a=sys.argv;sc=bpy.context.scene;b0=set(bpy.data.objects);hitmat();[setattr(o,'location',(0,-.25,.0)) for o in bpy.data.objects if o not in b0]
    for m in bpy.data.materials:
        if m.name.startswith('turf'):
            for n in m.node_tree.nodes:
                if n.type=='BSDF_PRINCIPLED':
                    l=n.inputs['Base Color'].links[0];x=m.node_tree.nodes.new('ShaderNodeMixRGB');x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[2].default_value=(2.0,1.85,1.7,1);m.node_tree.links.new(l.from_socket,x.inputs[1]);m.node_tree.links.new(x.outputs[0],n.inputs['Base Color'])
    laid={o for v in LAY.values() for o in v};base=[o for o in bpy.data.objects if o not in laid and o.type not in('CAMERA','LIGHT')];vis={o:(o.visible_camera,o.hide_render) for o in base};H={o:o.hide_render for o in laid}
    def state(cam,there=(),bg=True):
        for k,v in LAY.items():
            on=k in cam or k in there
            for o in v:o.hide_render=not on or H[o];o.visible_camera=k in cam
        for o in base:o.visible_camera=vis[o][0] and bg
    def size(st,sd):
        for r in range(3):
            for o in LAY.get(f'p{st}_r{r}',()):about(o,o['foot'],scale(SIDES[sd]) if scale else 1)
    def shot(n,eye,k,sp,box=None,film=False):
        t=time.time();r=sc.render;r.use_border=box is not None;r.use_crop_to_border=True
        if box:r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=box
        W_,H_=EYES[eye];r.resolution_x=round(W_*k);r.resolution_y=round(H_*k);r.resolution_percentage=100;r.film_transparent=film;r.use_persistent_data=True;c=sc.cycles;c.samples=sp;c.adaptive_threshold=.04;c.max_bounces=4;c.transparent_max_bounces=8;vl=sc.view_layers[0];vl.use_pass_z=vl.use_pass_material_index=True
        s=r.image_settings;s.file_format='PNG';s.color_depth='8';s.color_mode='RGBA' if film else 'RGB';bpy.ops.render.render();im=bpy.data.images['Render Result'];im.save_render(OUT+n+'.png')
        try:s.media_type='MULTI_LAYER_IMAGE'
        except Exception:pass
        s.file_format='OPEN_EXR_MULTILAYER';s.color_depth='32';im.save_render(OUT+n+'.exr');s.color_depth='16'
        try:s.media_type='IMAGE'
        except Exception:pass
        print('SHOT',n,round(time.time()-t),'s',flush=True)
    st=[f'p{always[0]}_r{r}' for r in range(3)] if always else []
    if 'look' in a:
        i=a.index('look');eye='screen' if 'screen' in a else 'wide';scam(eye);ball();j=[f'p{q}_r{r}' for q,r in((1,0),(2,1),(3,2))] if tops else [];state(['f0_s14']+j);shot(a[i+1],eye,float(a[i+2]),int(a[i+3]));return
    for eye in('wide','screen'):
        if ('wide' in a or 'screen' in a) and eye not in a:continue
        scam(eye);do=lambda w:not({'plate','flats','tops'}&set(a)) or w in a;new=lambda n:'again' in a or not os.path.exists(OUT+n+'.exr');mp=OUT+place+'.json';J=json.load(open(mp)) if os.path.exists(mp) else {}
        if do('plate') and new(f'{place}_{eye}'):state(['f0_s14'],st);shot(f'{place}_{eye}',eye,1,60)
        if do('flats'):
            c=cells(eye);W_,H_=EYES[eye];k=1.25 if eye=='wide' else 1.;c=[math.floor(c[0]*W_)/W_,math.ceil(c[1]*W_)/W_,math.floor(c[2]*H_)/H_,math.ceil(c[3]*H_)/H_];J.setdefault(eye,{})['cells']=c;json.dump(J,open(mp,'w'))
            for q in range(states):
                for sd in SIDES:
                    n=f'{place}_f{q}_{sd}_{eye}'
                    if not new(n):continue
                    size(q,sd);state([f'f{q}_{sd}'],[f'p{q}_r{r}' for r in range(3)] if q in tops else st);shot(n,eye,k,30,c)
                size(q,'s14')
        if do('tops'):
            for q in tops:
                for r in range(3):
                    n=f'{place}_p{q}_r{r}_{eye}';L=LAY[f'p{q}_r{r}'];b=bbox(L);J.setdefault(eye,{})[f'p{q}_r{r}']=b;json.dump(J,open(mp,'w'))
                    if not new(n):continue
                    state([f'p{q}_r{r}'],[f'f{q}_s14']+([f'p{q}_r{x}' for x in range(3) if x!=r] if always else []),False);shot(n,eye,1.5 if eye=='wide' else 1.25,48,b,True)
