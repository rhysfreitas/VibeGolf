# shared Blender helpers. game coords (x right, y up, z = -downrange) -> blender (x, f, y)
import bpy,math,random,numpy as np,sys
from mathutils import Vector,Matrix
from paths import TEX,OUT
TURF=[[[.16,.22,.05]],[[.035,.135,.028]]] # the hitting mat's blades: the odd dry one, the rest (a place may set its own)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.render.engine='CYCLES';c=sc.cycles;c.device='CPU';c.use_denoising=True
    try:c.denoiser='OPENIMAGEDENOISE'
    except Exception as e:print(e)
    c.use_adaptive_sampling=True;c.adaptive_threshold=.03;c.max_bounces=5;c.diffuse_bounces=2;c.glossy_bounces=3;c.transparent_max_bounces=16;c.sample_clamp_indirect=4;c.sample_clamp_direct=30
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';return sc
def link(o):bpy.context.scene.collection.objects.link(o);return o
def mesh(name,v,f,mat=None,smooth=False,uv=None,col=None):
    v=np.asarray(v,np.float32);m=bpy.data.meshes.new(name)
    if isinstance(f,np.ndarray):
        n=f.shape[1];m.vertices.add(len(v));m.vertices.foreach_set('co',v.ravel());m.loops.add(f.size);m.loops.foreach_set('vertex_index',f.ravel().astype(np.int32));m.polygons.add(len(f));m.polygons.foreach_set('loop_start',np.arange(0,f.size,n,dtype=np.int32));m.update(calc_edges=True)
    else:m.from_pydata(v.tolist(),[],f);m.update()
    if smooth:m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
    if col is not None:
        a=m.attributes.new('col','FLOAT_COLOR','FACE');c=np.ones((len(m.polygons),4),np.float32);c[:,:np.shape(col)[1]]=col;a.data.foreach_set('color',c.ravel())
    if mat:m.materials.append(mat)
    return link(bpy.data.objects.new(name,m))
class B: # face batch
    def __init__(s):s.v=[];s.f=[];s.c=[]
    def quad(s,a,b,c,d,col=(1,1,1)):n=len(s.v);s.v+=[a,b,c,d];s.f.append((n,n+1,n+2,n+3));s.c.append(col)
    def box(s,M,w,d,h,col=(1,1,1)): # base centred at M origin
        p=[M@Vector((sx*w/2,sy*d/2,z)) for z in(0,h) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))];n=len(s.v);s.v+=[tuple(q) for q in p]
        for q in((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):s.f.append(tuple(n+i for i in q));s.c.append(col)
    def lathe(s,M,prof,n=20,col=(1,1,1)):
        k=len(s.v)
        for r,z in prof:
            for i in range(n):a=i*2*math.pi/n;s.v.append(tuple(M@Vector((r*math.cos(a),r*math.sin(a),z))))
        for j in range(len(prof)-1):
            for i in range(n):s.f.append((k+j*n+i,k+j*n+(i+1)%n,k+(j+1)*n+(i+1)%n,k+(j+1)*n+i));s.c.append(col)
    def obj(s,name,mat,smooth=False):return mesh(name,s.v,s.f,mat,smooth,col=np.array(s.c,np.float32))
def T(x,f,y,rot=0):return Matrix.Translation((x,f,y))@Matrix.Rotation(rot,4,'Z')
class N: # node helper
    def __init__(s,name):s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.t=s.m.node_tree;s.t.nodes.clear();s.out=s.n('OutputMaterial')
    def n(s,k,**kw):
        o=s.t.nodes.new('ShaderNode'+k)
        for a,b in kw.items():
            if a.startswith('i_'):o.inputs[a[2:].replace('_',' ')].default_value=b
            else:setattr(o,a,b)
        return o
    def l(s,a,b):s.t.links.new(a,b)
    def mix(s,f,a,b,mode='MIX'):
        o=s.n('MixRGB',blend_type=mode)
        for i,x in((0,f),(1,a),(2,b)):
            if hasattr(x,'links') or hasattr(x,'is_linked'):s.l(x,o.inputs[i])
            else:o.inputs[i].default_value=x if i==0 else (*x,1)
        return o.outputs[0]
    def math(s,op,a,b=0,clamp=False):
        o=s.n('Math',operation=op,use_clamp=clamp)
        for i,x in((0,a),(1,b)):
            if hasattr(x,'is_linked'):s.l(x,o.inputs[i])
            else:o.inputs[i].default_value=x
        return o.outputs[0]
    def ramp(s,x,a,b):
        o=s.n('MapRange');o.clamp=True;s.l(x,o.inputs[0]);o.inputs[1].default_value=a;o.inputs[2].default_value=b;return o.outputs[0]
    def noise(s,scale,detail=5,vec=None,rough=.55):
        o=s.n('TexNoise');o.inputs['Scale'].default_value=scale;o.inputs['Detail'].default_value=detail;o.inputs['Roughness'].default_value=rough
        if vec is not None:s.l(vec,o.inputs['Vector'])
        return o.outputs[0]
    def pos(s):return s.n('NewGeometry').outputs['Position']
    def scale(s,v,k):
        o=s.n('Mapping');o.inputs['Scale'].default_value=k if isinstance(k,tuple) else (k,k,k);s.l(v,o.inputs[0]);return o.outputs[0]
    def img(s,path,v,k,cs='sRGB',blend=.25):
        o=s.n('TexImage',projection='BOX');o.projection_blend=blend;o.image=bpy.data.images.load(path,check_existing=True);o.image.colorspace_settings.name=cs;s.l(s.scale(v,k),o.inputs[0]);return o.outputs[0]
    def bsdf(s,col,rough=.8,metal=0,bump=None,bs=.5,bd=1,emit=None,es=0,alpha=None):
        b=s.n('BsdfPrincipled')
        for k,x in(('Base Color',col),('Roughness',rough),('Metallic',metal)):
            if hasattr(x,'is_linked'):s.l(x,b.inputs[k])
            else:b.inputs[k].default_value=(*x,1) if k=='Base Color' else x
        if bump is not None:
            u=s.n('Bump');u.inputs['Strength'].default_value=bs;u.inputs['Distance'].default_value=bd;s.l(bump,u.inputs['Height']);s.l(u.outputs[0],b.inputs['Normal'])
        if emit is not None:
            if hasattr(emit,'is_linked'):s.l(emit,b.inputs['Emission Color'])
            else:b.inputs['Emission Color'].default_value=(*emit,1)
            if hasattr(es,'is_linked'):s.l(es,b.inputs['Emission Strength'])
            else:b.inputs['Emission Strength'].default_value=es
        if alpha is not None:s.l(alpha,b.inputs['Alpha'])
        s.l(b.outputs[0],s.out.inputs[0]);return s.m
def flat(name,col,rough=.7,metal=0,emit=None,es=0):
    n=N(name);m=n.bsdf(col,rough,metal,emit=emit,es=es);return m
def glow(name,col,e):
    n=N(name);x=n.n('Emission');x.inputs[0].default_value=(*col,1);x.inputs[1].default_value=e;n.l(x.outputs[0],n.out.inputs[0]);n.m.cycles.emission_sampling='NONE';return n.m
def spot(p,to,col,w,ang=70,r=.4,blend=.8):
    l=bpy.data.lights.new('s','SPOT');l.energy=w;l.color=col;l.spot_size=math.radians(ang);l.spot_blend=blend;l.shadow_soft_size=r
    o=link(bpy.data.objects.new('s',l));o.location=p;o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler();return o
def point(p,col,w,r=.2):
    l=bpy.data.lights.new('p','POINT');l.energy=w;l.color=col;l.shadow_soft_size=r;o=link(bpy.data.objects.new('p',l));o.location=p;return o
def area(p,to,col,w,sx,sy):
    l=bpy.data.lights.new('a','AREA');l.energy=w;l.color=col;l.shape='RECTANGLE';l.size=sx;l.size_y=sy;o=link(bpy.data.objects.new('a',l));o.location=p;o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler();return o
def world(hdr,rotdeg,tint,strength):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;t=w.node_tree;t.nodes.clear()
    e=t.nodes.new('ShaderNodeTexEnvironment');e.image=bpy.data.images.load(hdr);c=t.nodes.new('ShaderNodeTexCoord');m=t.nodes.new('ShaderNodeMapping');m.inputs['Rotation'].default_value[2]=math.radians(rotdeg)
    x=t.nodes.new('ShaderNodeMixRGB');x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[2].default_value=(*tint,1);b=t.nodes.new('ShaderNodeBackground');b.inputs[1].default_value=strength;o=t.nodes.new('ShaderNodeOutputWorld')
    L=t.links.new;L(c.outputs['Generated'],m.inputs[0]);L(m.outputs[0],e.inputs[0]);L(e.outputs[0],x.inputs[1]);L(x.outputs[0],b.inputs[0]);L(b.outputs[0],o.inputs[0])
def gamecam(W=1280,H=720): # the game's own stance: 3.2 back, 1.55 up, src/stance.js; hfov 62 at the shot view's vfov rule
    asp=W/H;h=math.radians(62);vf=max(50,min(78,math.degrees(2*math.atan(math.tan(h/2)/asp))))
    half=math.radians(vf/2);al=math.atan2(1.55,3.2);be=math.atan((2*.88-1)*math.tan(half));pitch=al-be
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle=math.radians(vf);c.clip_end=20000;c.clip_start=.05
    o=link(bpy.data.objects.new('c',c));o.location=(0,-3.2,1.55);d=Vector((0,100,-100*math.tan(pitch)));o.rotation_euler=d.to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o;return o
EYES={'wide':(2700,1080),'screen':(2560,1498)} # the two eyes a plate is rendered from: the game's own stance (wide enough for any phone), and the projector's (src/stance.js screenView: over the ball, level, tan x +-1, y -.70..+.47)
def platecam(eye,W=None,H=None):
    if eye=='wide':return gamecam(2700,1080)
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle=2*math.atan(.585);c.shift_y=-.115/1.17;c.clip_end=20000;c.clip_start=.05
    o=link(bpy.data.objects.new('c',c));o.location=(0,0,1.55);o.rotation_euler=(math.pi/2,0,0);bpy.context.scene.camera=o;return o
def viewcam(p,to,fov=50):
    c=bpy.data.cameras.new('v');c.angle=math.radians(fov);c.clip_end=20000;o=link(bpy.data.objects.new('v',c));o.location=p;o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o;return o
def render(path,W,H,spp,passes=False,exposure=0,film=False):
    sc=bpy.context.scene;r=sc.render;r.resolution_x=W;r.resolution_y=H;r.resolution_percentage=100;sc.cycles.samples=spp;sc.view_settings.exposure=exposure;r.film_transparent=film
    sc.view_layers[0].use_pass_z=True;sc.view_layers[0].use_pass_material_index=True;s=r.image_settings;s.file_format='PNG';s.color_mode='RGBA';r.filepath=path
    bpy.ops.render.render(write_still=False);im=bpy.data.images['Render Result'];im.save_render(path+'.png' if not path.endswith('.png') else path)
    if passes:
        try:s.media_type='MULTI_LAYER_IMAGE'
        except Exception:pass
        s.file_format='OPEN_EXR_MULTILAYER';s.color_depth='32';im.save_render(path+'.exr')
def instance(o,p,rot=0,s=1):
    d=o.copy();link(d);d.location=p;d.rotation_euler[2]=rot;d.scale=(s,s,s) if not isinstance(s,tuple) else s;return d

def hitmat():
    """the mat you hit from: a rubber tray and tufted turf, blade by blade"""
    r=np.random.default_rng(4);n=230000;x=r.uniform(-.77,.77,n);f=r.uniform(-.95,.65,n);a=r.uniform(0,6.283,n);h=r.uniform(.010,.017,n);w=.0021;ln=r.uniform(.001,.008,n);b=r.uniform(0,6.283,n)
    v=np.stack([np.stack([x-w*np.cos(a),f-w*np.sin(a),0*x+.006],1),np.stack([x+w*np.cos(a),f+w*np.sin(a),0*x+.006],1),np.stack([x+ln*np.cos(b),f+ln*np.sin(b),h+.006],1)],1).reshape(-1,3);k=r.uniform(.6,1.25,n)[:,None]
    m=N('turf');at=m.n('Attribute');at.attribute_name='col';T1=m.bsdf(at.outputs[0],.55);mesh('turf',v,np.arange(3*n).reshape(n,3),T1,col=np.where(r.random(n)[:,None]<.12,*TURF)*k)
    q=B();q.box(T(0,-.15,0),1.60,1.66,.012,(.012,.02,.012));[q.box(T(s*.80,-.15,0),.045,1.70,.021,(.02,.02,.022)) for s in(-1,1)];[q.box(T(0,y,0),1.645,.045,.021,(.02,.02,.022)) for y in(-.98,.68)];m2=N('rub');at=m2.n('Attribute');at.attribute_name='col';q.obj('tray',m2.bsdf(at.outputs[0],.75));T1.pass_index=m2.m.pass_index=9 # pack.py lifts the mat a little


def blend(c,vi,fn): # one light a vertex where the surface is smooth there: evens the bake's grain, keeps the edges
    o=np.argsort(vi,kind='stable');st=np.flatnonzero(np.r_[True,vi[o][1:]!=vi[o][:-1]]);out=c.copy()
    for a,b in zip(st,np.r_[st[1:],len(o)]):
        q=o[a:b];w=(fn[q]@fn[q].T>.8).astype(np.float32);out[q]=w@c[q]/w.sum(1,keepdims=True)
    return out
def bakemesh(groups,mats,out,spp,last=None,lim=lambda n:.95 if n.startswith(('wing','acc')) else 1.6):
    """objects as one live mesh with the scene's own light baked to its corners: every group is the same shape at its own
    place (mats), so the geometry is written once and the light once a group. File: uint32 corners, uint32 corners before
    the triangles `last` picks (the landing gear); int16 xyz in half millimetres (game axes, nose toward -z); sRGB a group"""
    import bmesh,struct,cv2
    sc=bpy.context.scene;pos=None;cols=[]
    for k,g in enumerate(groups):
        bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();ms=[];Mi=mats[k].inverted()
        if k: # the others are the first one moved, in their own paint, so every corner matches
            m=first[0].copy();o=link(bpy.data.objects.new('copy',m));o.matrix_world=mats[k]@mats[0].inverted()@first[1];names={}
            for q in g:
                if q.type!='LIGHT':q.hide_render=True
                for x in getattr(q.data,'materials',()):names[x.name.split('.')[0]]=x
            for i,x in enumerate(m.materials):m.materials[i]=names.get(x.name.split('.')[0],x)
            bpy.context.view_layer.update();bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        else:
            for o in g:
                if o.type not in('MESH','CURVE'):continue
                m=bpy.data.meshes.new_from_object(o.evaluated_get(dg),depsgraph=dg)
                if o.type=='CURVE':
                    n=link(bpy.data.objects.new(o.name,m));n.matrix_world=o.matrix_world;bpy.data.objects.remove(o);o=n
                bm=bmesh.new();bm.from_mesh(m)
                for _ in range(3):
                    e=[q for q in bm.edges if q.calc_length()>lim(o.name)]
                    if not e:break
                    bmesh.ops.subdivide_edges(bm,edges=e,cuts=1,use_grid_fill=True)
                bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(m);bm.free();o.modifiers.clear();o.data=m;ms.append(o)
            bpy.ops.object.select_all(action='DESELECT')
            for o in ms:o.select_set(True)
            bpy.context.view_layer.objects.active=ms[0];bpy.ops.object.join();o=bpy.context.object;m=o.data;first=(m.copy(),o.matrix_world.copy())
        ca=m.color_attributes.new('bk','FLOAT_COLOR','CORNER');m.color_attributes.active_color=ca
        sc.cycles.samples=spp;sc.render.bake.target='VERTEX_COLORS';bpy.ops.object.bake(type='COMBINED')
        ca=m.color_attributes['bk'];n=len(m.loops);c=np.zeros(n*4,np.float32);ca.data.foreach_get('color',c);c=c.reshape(-1,4);c[:,3]=1;w=512;h=(n+w-1)//w
        im=bpy.data.images.new('c%d'%k,w,h,float_buffer=True);px=np.zeros((w*h,4),np.float32);px[:n]=c;px[:,3]=1;im.pixels.foreach_set(px.ravel());im.update()
        s=sc.render.image_settings;s.file_format='PNG';s.color_mode='RGB';im.save_render('/tmp/bakec.png',scene=sc) # through the same film as the pictures
        cols.append(cv2.imread('/tmp/bakec.png')[::-1,:,::-1].reshape(-1,3)[:n])
        vi=np.zeros(n,np.int32);m.loops.foreach_get('vertex_index',vi)
        fn=np.zeros(len(m.polygons)*3,np.float32);m.polygons.foreach_get('normal',fn);fn=np.repeat(fn.reshape(-1,3),3,0);cols[-1]=blend(cols[-1].astype(np.float32),vi,fn)
        v=np.zeros(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);v=v.reshape(-1,3);A=np.array(Mi@o.matrix_world);v=v@A[:3,:3].T+A[:3,3];p=v[vi]
        if pos is None:pos=p
        assert np.abs(p-pos).max()<.02
    tri=pos.reshape(-1,3,3);L=last(tri) if last else np.zeros(len(tri),bool);od=np.argsort(L,kind='stable');ix=(od[:,None]*3+np.arange(3)).ravel()
    P3=pos[ix];P3=np.stack([P3[:,0],P3[:,2],-P3[:,1]],1)
    with open(out,'wb') as fh:
        fh.write(struct.pack('<II',len(P3),int((~L).sum())*3));fh.write(np.round(P3*2000).astype('<i2').tobytes())
        for q in cols:fh.write(q[ix].astype(np.uint8).tobytes())
    print('baked',out,len(P3)//3,'triangles')
