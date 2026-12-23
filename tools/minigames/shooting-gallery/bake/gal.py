import bpy,math,json,numpy as np,os,sys,random
from mathutils import Vector,Matrix
from paths import HERE,LIB,TEX,OUT
import bl
bl.TEX,bl.OUT=TEX,OUT
from bl import *
CUR=None # the target being built: what is made now is its own, so it can be lifted out of the picture
_link=bl.link
def link(o):
    _link(o)
    if CUR:o['tg']=CUR
    return o
bl.link=link
def grp(n=None):
    global CUR;CUR=n
A=json.load(open(HERE+'assets.json'));PROTO={}
TX=lambda n:TEX+n+'_d.jpg'
def data(s):
    J=json.load(open(OUT+s+'.json'));return J,{t['name']:t for t in J['T']}
def _in(path):
    b=set(bpy.data.objects);ib=set(bpy.data.images);bpy.ops.import_scene.gltf(filepath=path)
    for i in bpy.data.images: # nothing here is ever seen closer than a target's length
        if i not in ib and max(i.size)>1024:k=1024/max(i.size);i.scale(max(1,int(i.size[0]*k)),max(1,int(i.size[1]*k)))
    return [o for o in bpy.data.objects if o not in b]
def proto(key,yaw=0,drop=None,tilt=None,keep=None):
    """a model once, joined, z up, turned by yaw, its foot at the origin; returns (mesh object hidden, size)"""
    k=(key,yaw,tilt,id(keep) if keep else 0)
    if k in PROTO: return PROTO[k]
    p=LIB+(f'ph/{key[3:]}/{key[3:]}.gltf' if key.startswith('ph:') else f"glb/{A[key]['uid']}.glb");os_=_in(p);bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();ms=[]
    for o in os_:
        if o.type=='MESH' and not o.name.startswith('Icosphere') and len(o.data.polygons) and not(drop and drop(o)) and (not keep or keep(o)):
            m=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg);n=link(bpy.data.objects.new(key,m));n.matrix_world=o.matrix_world.copy();ms.append(n)
    for o in os_: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for n in ms:n.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;M=o.matrix_world.copy();R=Matrix.Rotation(math.radians(yaw),4,'Z')
    if tilt:R=R@Matrix.Rotation(math.radians(tilt[1]),4,tilt[0])
    o.data.transform(R@M);o.matrix_world=Matrix.Identity(4);v=np.empty(len(o.data.vertices)*3,np.float32);o.data.vertices.foreach_get('co',v);v=v.reshape(-1,3);a,b=v.min(0),v.max(0)
    o.data.transform(Matrix.Translation((-(a[0]+b[0])/2,-a[1],-a[2])));o.hide_render=True
    PROTO[k]=(o,b-a)
    if 'tg' in o:del o['tg']
    return PROTO[k]
def put(key,x,d,foot,w=None,h=None,yaw=0,rot=0,tilt=None,drop=None,keep=None,fit='in',mul=1):
    """stand a model with its front at d and its foot at `foot`, as big as fits w x h; it faces the tee"""
    o,s=proto(key,yaw,drop,tilt,keep);k=[z for z in((w/s[0]) if w else None,(h/s[2]) if h else None) if z];k=(min if fit=='in' else max)(k)*mul
    n=o.copy();n.hide_render=False;link(n);n.location=(x,d,foot);n.scale=(k,k,k);n.rotation_euler[2]=math.radians(rot)+math.atan2(-x,d+4.5)*-1*0;return n
def at(T,key,name,yaw=0,m=1.12,foot=None,dx=0,dd=0,fit='in',**k):
    t=T[name];f=t['y']-t['h']/2;H=t['h']*m
    if foot is not None:H=t['h']*m+(f-foot);f=foot
    k_=proto(key,yaw,k.get('drop'),k.get('tilt'),k.get('keep'))[1];k_=k_[1]*min(t['w']*m/k_[0],H/k_[2]) # its middle on the target's own line from the tee, however deep it is
    was=CUR;grp(name);o=put(key,t['x']*(t['d']+.25+dd+k_/2+4.5)/(t['d']+4.5)+dx,t['d']+.25+dd,f,t['w']*m,H,yaw,fit=fit,**k);grp(was);return o
# ---------------- materials
_m={}
def wood(tex='weathered_brown_planks',k=.45,vert=False,tint=(1,1,1),rough=.85,bump=.35):
    key=('w',tex,k,vert,tint)
    if key in _m:return _m[key]
    n=N('wood%d'%len(_m));c=n.n('TexCoord').outputs['Object'];r=n.n('Mapping');r.inputs['Rotation'].default_value=(0,math.pi/2,0) if vert else (0,0,0);n.l(c,r.inputs[0])
    i=n.n('TexImage',projection='BOX');i.projection_blend=.1;i.image=bpy.data.images.load(TX(tex),check_existing=True);n.l(n.scale(r.outputs[0],k),i.inputs[0])
    col=n.mix(1,i.outputs[0],tint,'MULTIPLY');col=n.mix(.55,col,n.mix(n.ramp(n.noise(.35,4,c),.3,.7),(.55,.5,.45),(1.15,1.1,1.05)),'MULTIPLY');_m[key]=n.bsdf(col,rough,bump=i.outputs[0],bs=bump,bd=.05);return _m[key]
def paint(col,rough=.45,metal=0,wear=.5,k=1.2,under=(.10,.055,.03)):
    key=('p',col,rough,metal,wear)
    if key in _m:return _m[key]
    n=N('paint%d'%len(_m));c=n.n('TexCoord').outputs['Object'];f=n.ramp(n.noise(k,9,c,.68),.52+.12*(1-wear),.60+.12*(1-wear));q=n.mix(n.ramp(n.noise(.5,5,c),.3,.75),tuple(x*.72 for x in col),col)
    _m[key]=n.bsdf(n.mix(f,q,under),rough,metal,bump=f,bs=.2,bd=.03);return _m[key]
class W: # timber built of beams and boxes, one mesh a material
    def __init__(s,mat):s.b=B();s.m=mat
    def beam(s,a,b,w,h=None):
        a,b=Vector(a),Vector(b);z=(b-a);L=z.length;q=z.to_track_quat('Z','Y').to_matrix().to_4x4();s.b.box(Matrix.Translation(a)@q,w,h or w,L);return s
    def box(s,x,d,y,w,dp,h,rot=0):s.b.box(T(x,d,y,rot),w,dp,h);return s
    def done(s,bevel=.04):
        o=s.b.obj('w',s.m);m=o.modifiers.new('b','BEVEL');m.width=bevel;m.segments=2;m.limit_method='ANGLE';return o
def lathe(p,prof,mat,n=32,rot=None):
    b=B();b.lathe(Matrix.Translation(p)@(rot or Matrix.Identity(4)),prof,n);o=b.obj('l',mat,True);return o
FACE=Matrix.Rotation(math.pi/2,4,'X') # a lathe's axis toward the tee
def tube(pts,r,mat,cyc=False):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for i,p in enumerate(pts):s.points[i].co=(*p,1)
    s.use_cyclic_u=cyc;o=link(bpy.data.objects.new('t',c));c.materials.append(mat);return o
def text(s,p,h,mat,rot=(math.pi/2,0,0),ext=.04,font=None):
    c=bpy.data.curves.new('x','FONT');c.body=s;c.size=h;c.extrude=ext;c.align_x='CENTER';c.align_y='CENTER';c.bevel_depth=.008
    f=font or '/usr/share/fonts/truetype/dejavu/DejaVuSerifCondensed-Bold.ttf'
    if os.path.exists(f):c.font=bpy.data.fonts.load(f,check_existing=True)
    o=link(bpy.data.objects.new('x',c));o.location=p;o.rotation_euler=rot;c.materials.append(mat);return o
# ---------------- the tee: camera and booth
def sky(cam,tint=(1,1,1)): # what the eye sees of the sky, apart from the light it gives
    t=bpy.context.scene.world.node_tree;o=[n for n in t.nodes if n.type=='OUTPUT_WORLD'][0];b=[n for n in t.nodes if n.type=='BACKGROUND'][0];x=[n for n in t.nodes if n.type=='MIX_RGB'][0]
    m=t.nodes.new('ShaderNodeMixRGB');m.blend_type='MULTIPLY';m.inputs[0].default_value=1;m.inputs[2].default_value=(*tint,1);t.links.new(x.outputs[0],m.inputs[1]);c=t.nodes.new('ShaderNodeBackground');c.inputs[1].default_value=cam;t.links.new(m.outputs[0],c.inputs[0])
    l=t.nodes.new('ShaderNodeLightPath');k=t.nodes.new('ShaderNodeMixShader');t.links.new(l.outputs['Is Camera Ray'],k.inputs[0]);t.links.new(b.outputs[0],k.inputs[1]);t.links.new(c.outputs[0],k.inputs[2]);t.links.new(k.outputs[0],o.inputs[0])
def recolor(o,hue=.5,sat=1,val=1,mul=None):
    for i,m in enumerate(list(o.data.materials)):
        if not m or not m.use_nodes:continue
        m=m.copy();o.data.materials[i]=m;t=m.node_tree
        for b in[n for n in t.nodes if n.type=='BSDF_PRINCIPLED']:
            q=b.inputs['Base Color'];h=t.nodes.new('ShaderNodeHueSaturation');h.inputs['Hue'].default_value=hue;h.inputs['Saturation'].default_value=sat;h.inputs['Value'].default_value=val
            if q.is_linked:t.links.new(q.links[0].from_socket,h.inputs['Color'])
            else:h.inputs['Color'].default_value=q.default_value
            out=h.outputs[0]
            if mul:x=t.nodes.new('ShaderNodeMixRGB');x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[2].default_value=(*mul,1);t.links.new(out,x.inputs[1]);out=x.outputs[0]
            t.links.new(out,q)
    return o
def leafcol(vs,lo,hi): # a scanned bush in this place's own colour, its cut-out leaves kept
    for o in vs:
        for i,m in enumerate(list(o.data.materials)):
            if not m or not m.use_nodes:continue
            m=m.copy();o.data.materials[i]=m;t=m.node_tree
            for b in[n for n in t.nodes if n.type=='BSDF_PRINCIPLED']:
                q=b.inputs['Base Color'];
                for l in list(q.links):t.links.remove(l)
                g=t.nodes.new('ShaderNodeNewGeometry');n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=3;t.links.new(g.outputs['Position'],n.inputs['Vector']);x=t.nodes.new('ShaderNodeMixRGB');x.inputs[1].default_value=(*lo,1);x.inputs[2].default_value=(*hi,1);t.links.new(n.outputs[0],x.inputs[0]);t.links.new(x.outputs[0],q)
                for k in('Normal','Roughness','Metallic'):
                    for l in list(b.inputs[k].links):t.links.remove(l)
                b.inputs['Roughness'].default_value=.8;b.inputs['Metallic'].default_value=0
    return vs
def teecam(W_=1280,H_=720):
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle=math.radians(46);c.clip_end=20000;c.clip_start=.05;o=link(bpy.data.objects.new('c',c));o.location=(0,-4.5,1.6)
    al=math.atan2(1.6,4.5);be=math.atan(.9*math.tan(math.radians(23)));o.rotation_euler=Vector((0,100,-100*math.tan(al-be))).to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o;return o
def booth(lamp=(1,.62,.28),on=True,dark=(1,1,1),planks='weathered_brown_planks',posts=(-4.32,4.32)):
    f=W(wood(planks,.5,tint=dark));[f.box(-8+i*.62,-1.6,-.16+random.uniform(-.006,.006),.605,6.6,.16) for i in range(27)];f.done(.012)
    p=W(wood('dark_wooden_planks',.45,True,tint=tuple(1.5*x for x in dark)));[p.box(x,1.35,-.2,.42,.42,5) for x in posts]
    [p.beam((x,1.35,3.2),(x-math.copysign(1.15,x),1.35,4.2),.24) for x in posts];p.done(.03)
    p=W(wood('dark_wooden_planks',.45,tint=tuple(1.5*x for x in dark)));p.box(0,1.4,4.2,17,.5,.55);p.done(.03)
    r=W(wood('dark_wooden_planks',.45,tint=dark));[r.box(s*6.1,1.4,.86,3.7,.28,.12) for s in(-1,1)];r.done(.02)
    g=glow('lampglow',lamp,14);im=flat('iron',(.02,.02,.022),.5,.8)
    for x in(-3.25,3.25):
        z=3.62;tube([(x,1.35,4.15),(x,1.35,z+.3)],.014,im);lathe((x,1.35,z),[(.02,.3),(.09,.28),(.30,.12),(.32,.10)],im);lathe((x,1.35,z-.06),[(math.sin(a_)*.10,.10-math.cos(a_)*.10) for a_ in np.linspace(0,math.pi,14)],g,28)
        if on:point((x,1.0,z-.15),lamp,70,.12)
    hitmat()
    b=bpy.data.meshes.new('ball');bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.0427,location=(0,0,.075));o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(flat('ballm',(.85,.85,.85),.25))
# ---------------- land, plants
def rock(s,mat):
    z=np.load(OUT+'rock_'+s+'.npz');return mesh('rock',z['v'],z['f'][:,::-1].copy() if False else z['f'],mat,True)
class Land:
    def __init__(s,n):z=np.load(OUT+'land_'+n+'.npz');s.t=z['top'];s.x=z['xs'];s.d=z['ds'];s.V=.6
    def __call__(s,x,d):return float(s.t[int(np.clip(round((x-s.x[0])/s.V),0,len(s.x)-1)),int(np.clip(round((d-s.d[0])/s.V),0,len(s.d)-1))])
    def flat(s,x,d,r=1.0):q=[s(x+a*r,d+b*r) for a in(-1,0,1) for b in(-1,0,1)];return max(q)-min(q)
def variants(name,ks=None):
    os_=[o for o in _in(LIB+f'ph/{name}/{name}.gltf')];r=[]
    for o in os_:
        if o.type=='MESH':
            if ks and not any(o.name.endswith(k) or k in o.name for k in ks):bpy.data.objects.remove(o);continue
            o.parent=None;o.location=(0,0,0);o.rotation_mode='XYZ';o.rotation_euler=(0,0,0) if False else o.rotation_euler;o.hide_render=True;r.append(o)
        else:o.hide_render=True
    return r
def inst(o,x,d,y,s,rot=None):
    n=o.copy();n.hide_render=False;link(n);n.location=(x,d,y);n.scale=(s,s,s)
    n.rotation_mode='XYZ';n.rotation_euler=(o.rotation_euler[0],o.rotation_euler[1],random.uniform(0,6.28) if rot is None else rot);return n
class Sight: # does something standing here hide a target from the tee?
    def __init__(s,T,grow=1.15):s.T=[(t['x'],t['y'],t['d'],t['w']*grow/2,t['h']*grow/2) for t in T if not t.get('away')]
    def hides(s,x,y,d,h,r):
        for tx,ty,td,w,hh in s.T:
            if d>td+1.5:continue
            f=(d+4.5)/(td+4.5);X=tx*f;Y0=1.6+(ty-hh-1.6)*f;Y1=1.6+(ty+hh-1.6)*f
            if abs(x-X)<w*f+r and y<Y1 and y+h>Y0:return True
        return False
def dimtree(o):return max(o.dimensions[2],.01)

# ---------------- the pictures the game shows (pack.py puts them together)
SIZE={'wide':(2700,1080),'screen':(2560,1460)}
T23=math.tan(math.radians(23));EYE_={'wide':(math.atan2(1.6,4.5)-math.atan(.9*T23),-2.5*T23,2.5*T23,-T23,T23),'screen':(0,-1,1,-.42,1460/1280-.42)}
def eyecam(eye): # EYES in src/minigames/scenes/gallery-scene.js: change them together
    if eye=='wide':return teecam()
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';h=1460/1280;c.angle=2*math.atan(h/2);c.shift_y=(-.42+h/2)/h;c.clip_end=20000;c.clip_start=.05
    o=link(bpy.data.objects.new('c',c));o.location=(0,0,1.6);o.rotation_euler=(math.pi/2,0,0);bpy.context.scene.camera=o;return o
def finish(name,exposure,T,movers={}):
    """argv: eye scale samples [stages]. A everything, B with no targets, T the targets alone with the rest cut out of them,
    M what moves, each alone. movers: target name -> (x, y, d) where it is rendered"""
    a=sys.argv;eye=a[1];k=float(a[2]);spp=int(a[3]);st=a[4] if len(a)>4 else 'ABTM';sc=bpy.context.scene;W_,H_=[round(q*k) for q in SIZE[eye]];eyecam(eye)
    vl=sc.view_layers[0];vl.use_pass_object_index=True;bpy.context.view_layer.update();names=[t['name'] for t in T];G={}
    for o in bpy.data.objects:
        if 'tg' in o and not o.hide_render and o.type!='LIGHT':G.setdefault(o['tg'],[]).append(o);o.pass_index=names.index(o['tg'])+1
    print('no prop:',[n for n in names if n not in G]);dg=bpy.context.evaluated_depsgraph_get();info=[];C=sc.camera;ci=C.matrix_world.inverted()
    for t in T:
        P=[]
        for o in G.get(t['name'],[]):
            e=o.evaluated_get(dg);m=e.to_mesh();v=np.empty(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);M=np.array(o.matrix_world);P.append(v.reshape(-1,3)@M[:3,:3].T+M[:3,3]);e.to_mesh_clear()
        if not P:continue
        P=np.concatenate(P);cy=C.location[1];u=P[:,0]/(P[:,1]-cy);v=(P[:,2]-1.6)/(P[:,1]-cy);Z=t['d']-cy
        q=dict(i=t['i'],name=t['name'],front=float(np.percentile(P[:,1],1)),u=[float(u.min()),float(u.max())],v=[float(v.min()),float(v.max())],moving=t['moving'],pose=movers.get(t['name']));info.append(q)
        cu,cv=(u.min()+u.max())/2,(v.min()+v.max())/2;ou=(cu*Z-t['x'])/t['w'];ov=(cv*Z+1.6-t['y'])/t['h']
        if (abs(ou)>.2 or abs(ov)>.2) and not t['moving']:print('  off its mark: %-18s %+.2f wide %+.2f high  (size %.2f x %.2f of the plate)'%(t['name'],ou,ov,np.ptp(u)*Z/t['w'],np.ptp(v)*Z/t['h']))
    json.dump(dict(eye=eye,w=W_,h=H_,T=info),open(OUT+f'{name}_{eye}.json','w'))
    mv=[o for t in T if t['moving'] for o in G.get(t['name'],[])];fx=[o for t in T if not t['moving'] for o in G.get(t['name'],[])];rest=[o for o in bpy.data.objects if o.type in('MESH','CURVE','FONT') and not o.hide_render and o not in mv and o not in fx]
    def go(s,film=False,sp=spp):
        try:sc.render.image_settings.media_type='IMAGE'
        except Exception:pass
        sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_depth='8';r=sc.render;half='halves' in a and s!='M' # two overlapping halves: denoising a whole one takes more memory than 8 GB leaves the camp
        for h in range(2 if half else 1):
            if half and 'resume' in a and os.path.exists(OUT+f'{name}_{eye}_{s}_{h}.exr'):continue # a queue that was stopped: keep the halves that are done
            if half:o=24/W_;r.use_border=r.use_crop_to_border=True;r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=((0,.5+o),(.5-o,1))[h]+(0,1)
            try:sc.render.image_settings.media_type='IMAGE'
            except Exception:pass
            sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_depth='8'
            render(OUT+f'{name}_{eye}_{s}'+(f'_{h}' if half else ''),W_,H_,sp,passes=True,exposure=exposure,film=film);print('done',s,h,flush=True)
    for o in mv:o.hide_render=True
    if 'A' in st:go('A')
    for o in fx:o.hide_render=True
    if 'B' in st:go('B')
    for o in fx:o.hide_render=False
    if 'T' in st:
        for o in rest:o.is_holdout=True
        go('T',True)
        for o in rest:o.is_holdout=False
    if 'M' in st and mv and len(st)>1:sys.stdout.flush();os.execv(sys.executable,[sys.executable,a[0],eye,a[2],a[3],'M']) # a fresh process: the memory of three big renders is gone
    if 'M' in st and mv:
        for o in mv:o.hide_render=False
        for o in rest+fx:o.visible_camera=False
        E=EYE_[eye];P=[];r=sc.render
        for q in info:
            if q['moving']:P+=[(x,y) for x in q['u'] for y in q['v']]
        cp,sp=math.cos(E[0]),math.sin(E[0]);X=[(p[0]/(cp-p[1]*sp)-E[1])/(E[2]-E[1]) for p in P];Y=[((p[1]*cp+sp)/(cp-p[1]*sp)-E[3])/(E[4]-E[3]) for p in P]
        r.use_border=True;r.use_crop_to_border=False;r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=max(min(X)-.02,0),min(max(X)+.02,1),max(min(Y)-.03,0),min(max(Y)+.03,1)
        go('M',True)
