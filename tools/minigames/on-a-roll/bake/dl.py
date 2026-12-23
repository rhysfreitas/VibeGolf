# what Cannon Duel's three places share: its two eyes, stone and boards laid in metres, scanned props, layers.
from bl import *
from bl import B as FB
from paths import MD
EYE_Y=1.65;BACK=5.2;T23=math.tan(math.radians(23));PITCH=math.atan2(1.6,BACK)-math.atan(.91*T23) # negative: looking up a little
EYES={'wide':(2700,1080),'screen':(2560,1498)}
def duelcam(eye='wide'):
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.clip_end=250000;c.clip_start=.05;o=link(bpy.data.objects.new('c',c))
    if eye=='screen':c.angle=2*math.atan(.585);c.shift_y=-.115/1.17;o.location=(0,0,EYE_Y);o.rotation_euler=(math.pi/2,0,0)
    else:c.angle=math.radians(46);o.location=(0,-BACK,EYE_Y);o.rotation_euler=(math.pi/2-PITCH,0,0)
    bpy.context.scene.camera=o;return o
class U: # quads that carry their own metres (u along, v up), so courses of stone and runs of board lie the way they are laid
    def __init__(s):s.v=[];s.f=[];s.uv=[];s.c=[];s.m=[]
    def q(s,p,uv,col=(1,1,1),m=0):n=len(s.v);s.v+=[tuple(x) for x in p];s.f.append((n,n+1,n+2,n+3));s.uv+=uv;s.c.append(col);s.m.append(m)
    def box(s,M,w,d,h,col=(1,1,1),m=0,o=None):
        P=[M@Vector((sx*w/2,sy*d/2,z)) for z in(0,h) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))];a=random.random()*20 if o is None else o;b=random.random()*9 if o is None else 0
        for i,(q,l) in enumerate((((0,1,5,4),w),((1,2,6,5),d),((2,3,7,6),w),((3,0,4,7),d))):s.q([P[k] for k in q],[(a+i*3.3,b),(a+i*3.3+l,b),(a+i*3.3+l,b+h),(a+i*3.3,b+h)],col,m)
        for q in((4,5,6,7),(3,2,1,0)):s.q([P[k] for k in q],[(a,b),(a+w,b),(a+w,b+d),(a,b+d)],col,m)
    def lathe(s,M,prof,n=32,a0=0,a1=2*math.pi,col=(1,1,1),m=0,rr=None,caps=False):
        rr=rr or max(p[0] for p in prof);vv=0
        for (r0,z0),(r1,z1) in zip(prof,prof[1:]):
            dv=math.hypot(r1-r0,z1-z0)
            for i in range(n):
                a,b=a0+(a1-a0)*i/n,a0+(a1-a0)*(i+1)/n;g=lambda r,t,z:M@Vector((r*math.sin(t),-r*math.cos(t),z))
                s.q((g(r0,a,z0),g(r0,b,z0),g(r1,b,z1),g(r1,a,z1)),[(a*rr,vv),(b*rr,vv),(b*rr,vv+dv),(a*rr,vv+dv)],col,m)
            vv+=dv
    def obj(s,name,mats,smooth=False,split=35):
        mats=mats if isinstance(mats,(list,tuple)) else [mats];o=mesh(name,s.v,np.array(s.f,np.int32),None,smooth,col=np.array(s.c,np.float32));m=o.data;m.uv_layers.new(name='UVMap').data.foreach_set('uv',np.array(s.uv,np.float32).ravel());[m.materials.append(q) for q in mats];m.polygons.foreach_set('material_index',np.array(s.m,np.int32))
        if smooth:
            import bmesh;b=bmesh.new();b.from_mesh(m);bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-3);b.to_mesh(m);b.free();m.set_sharp_from_angle(angle=math.radians(split))
        return o
def uvn(n):return n.n('UVMap').outputs[0]
def uimg(n,path,uv,k,cs='sRGB'):
    o=n.n('TexImage');o.image=bpy.data.images.load(path,check_existing=True);o.image.colorspace_settings.name=cs;n.l(n.scale(uv,(1/k,1/k,1)) if not isinstance(k,tuple) else n.scale(uv,(1/k[0],1/k[1],1)),o.inputs[0]);return o.outputs[0]
def nrm(n,path,uv,k,b,s=1.):
    a=uimg(n,path,uv,k,'Non-Color');m=n.n('NormalMap');m.inputs[0].default_value=s;n.l(a,m.inputs[1]);b=[x for x in n.t.nodes if x.type=='BSDF_PRINCIPLED'][0];u=[x for x in n.t.nodes if x.type=='BUMP'];n.l(m.outputs[0],u[0].inputs['Normal'] if u else b.inputs['Normal'])
def hsv(n,c,s=1,v=1,h=.5):
    o=n.n('HueSaturation');o.inputs['Saturation'].default_value=s;o.inputs['Value'].default_value=v;o.inputs['Hue'].default_value=h;n.l(c,o.inputs['Color']);return o.outputs[0]
def vcol(n,c,name='col'):
    a=n.n('Attribute');a.attribute_name=name;return n.mix(1,c,a.outputs[0],'MULTIPLY')
def model(s,pick=lambda n:True,M=None):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{MD}{s}/{s}.gltf');out=[]
    for o in [q for q in bpy.data.objects if q not in before]:
        if o.type!='MESH' or 'Icosphere' in o.name or not pick(o.name):bpy.data.objects.remove(o);continue
        out.append(o)
    bpy.context.view_layer.update()
    for o in out:
        w=(M@o.matrix_world) if M is not None else o.matrix_world.copy();o.parent=None;o.matrix_world=w
    return out
def copies(obs,M):
    r=[]
    for o in obs:d=o.copy();link(d);d.matrix_world=M@o.matrix_world;r.append(d)
    return r
def join(obs,name=None):
    bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in obs];bpy.context.view_layer.objects.active=obs[0];bpy.ops.object.join();o=bpy.context.object
    if name:o.name=name
    return o
def sun(d,e,col,ang=.009):
    l=bpy.data.lights.new('sun','SUN');l.energy=e;l.color=col;l.angle=ang;o=link(bpy.data.objects.new('sun',l));o.rotation_euler=Vector(d).to_track_quat('-Z','Y').to_euler();return o
def tube(pts,r,m,name='tube',cyc=False):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2;s=c.splines.new('POLY');s.points.add(len(pts)-1);[setattr(s.points[i],'co',(*q,1)) for i,q in enumerate(pts)];s.use_cyclic_u=cyc;c.materials.append(m);return link(bpy.data.objects.new(name,c))
def tubes(lines,r,m,name='tubes',res=1):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res;c.materials.append(m)
    for pts in lines:s=c.splines.new('POLY');s.points.add(len(pts)-1);[setattr(s.points[i],'co',(*q,1)) for i,q in enumerate(pts)]
    return link(bpy.data.objects.new(name,c))
LAY={}   # name -> objects: the parts of the scene the game switches or moves
class layer:
    def __init__(s,n):s.n=n
    def __enter__(s):s.b=set(bpy.data.objects)
    def __exit__(s,*a):LAY.setdefault(s.n,[]).extend(o for o in bpy.data.objects if o not in s.b)
def only(show,hide=()): # which layers the camera sees; the rest still throw their shade and bounce unless hidden outright
    for k,v in LAY.items():
        for o in v:o.visible_camera=k in show;o.hide_render=k in hide
def bbox(names,eye,pad=.006):
    cam=bpy.context.scene.camera;bpy.context.view_layer.update();from bpy_extras.object_utils import world_to_camera_view as w2;P=[]
    dg=bpy.context.evaluated_depsgraph_get()
    for k in names:
        for o in LAY[k]:
            if o.type in('MESH','CURVE'):P+=[w2(bpy.context.scene,cam,o.matrix_world@Vector(c)) for c in o.evaluated_get(dg).bound_box]
    P=[p for p in P if p.z>.1];return max(0,min(p.x for p in P)-pad),min(1,max(p.x for p in P)+pad),max(0,min(p.y for p in P)-pad),min(1,max(p.y for p in P)+pad)

from functools import partial
R=random.random
def plaster(name,c0,tim=True):
    n=N(name);uv=uvn(n);p=n.pos();c=n.mix(n.ramp(n.noise(.7,5,p),.3,.7),c0,tuple(q*.75 for q in c0));sp=n.n('SeparateXYZ');n.l(uv,sp.inputs[0])
    if tim: # frames: posts, rails, a brace
        fr=lambda s,k,w:n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',n.math('FRACT',n.math('DIVIDE',s,k)),.5)),w/k);g=n.math('MAXIMUM',fr(sp.outputs[0],2.1,.12),fr(sp.outputs[1],2.7,.12));c=n.mix(g,c,(.09,.055,.035))
    return n.bsdf(vcol(n,c),.9)
def house(H,W,Rf,Dk,x,f,w,d,h,a,m=0,y=None):
    y=min(H(x+q*w*.4,f+r*w*.4) for q in(-1,1) for r in(-1,1)) if y is None else y;M=T(x,f,y,a);k=.8+.35*R();W.box(M@Matrix.Translation((0,0,-2)),w,d,h+2,(k,k,k),m);rh=d*.62
    for s in(-1,1): # the gable ends and the two slopes
        W.q([M@Vector(q) for q in((s*w/2,-d/2,h),(s*w/2,d/2,h),(s*w/2,0,h+rh),(s*w/2,0,h+rh))],[(0,h),(d,h),(d/2,h+rh),(d/2,h+rh)],(k,k,k),m);l=math.hypot(d/2+.5,rh*(d/2+.5)/(d/2));z0=h-rh*.5/(d/2);t=.75+.5*R()
        Rf.q([M@Vector(q) for q in((-w/2-.5,s*(d/2+.5),z0),(w/2+.5,s*(d/2+.5),z0),(w/2+.5,0,h+rh+.12),(-w/2-.5,0,h+rh+.12))],[(0,0),(w+1,0),(w+1,l),(0,l)],(t,t*.95,t*.9));Rf.q([M@Vector(q) for q in((-w/2-.5,s*(d/2+.5),z0-.18),(w/2+.5,s*(d/2+.5),z0-.18),(w/2+.5,s*(d/2+.5),z0),(-w/2-.5,s*(d/2+.5),z0))],[(0,0),(1,0),(1,1),(0,1)],(.4,.35,.3))
        for q in range(max(2,int(w/2.4))):
            for z in np.arange(1.1,h-1.2,2.7):Dk.box(M@Matrix.Translation(((q+.5)*w/max(2,int(w/2.4))-w/2,s*(d/2+.02),z)),.85,.1,1.25)
        for z in np.arange(1.1,h+rh*.35,2.7):Dk.box(M@Matrix.Translation((s*(w/2+.02),0,z)),.1,.85,1.2)
    W.box(M@Matrix.Translation((w*.28,d*.12,h)),.9,.9,rh+1.2,(.7,.55,.45),3)
# ---- the bake: one picture of the place, then every part the game switches or moves on its own, each with its depth.
FLAGS=[];CUR=[None]
_en,_ex=layer.__enter__,layer.__exit__
def _e(s):CUR[0]=s.n;_en(s)
def _x(s,*a):_ex(s,*a);CUR[0]=None
layer.__enter__,layer.__exit__=_e,_x
def flagrec(o,x,f,y,w,h,s): # a flying flag is drawn live: note where it hangs and leave it out of the pictures
    o['flag']=1;FLAGS.append(dict(l=CUR[0],p=[round(v,3) for v in(x,y,-f)],w=w,h=h,s=s,c=o.data.materials[0].name.split('.')[0]));return o
def bake(place,out,standing,far,near,swap,spp=(64,56),ghosts=(),lift=False,extra=None,exp=0.):
    """standing: layers up at the start. far: drawn from one eye at twice the size. near: your own things, one a eye.
    swap: a fallen layer -> what must be gone for it. ghosts: off the place's own picture but still mirrored and shading in it."""
    import json,os,time;d=OUT+'bake/';os.makedirs(d,exist_ok=True);sc=bpy.context.scene;mp=d+place+'.json';meta=json.load(open(mp)) if os.path.exists(mp) else dict(layers={});meta['flags']=FLAGS;meta.update(extra or {})
    want=next((a[5:].split(',') for a in sys.argv if a.startswith('only=')),None);perm={o.name for o in bpy.data.objects if o.hide_render}
    def state(cam,present,shade=()): # cam: camera sees; present/shade: there but unseen
        for k,v in LAY.items():
            for o in v:o.visible_camera=k in cam;o.hide_render=not(k in cam or k in shade or k in present) or bool(o.get('flag'))
    laid={o for v in LAY.values() for o in v};base=[o for o in bpy.data.objects if o.type!='CAMERA' and o not in laid]
    BARE=('land','curtain','ctrim','causeway','river','sea','rim','foam','houses','hroofs','roofs','hfort','rng','world','weather')
    def bg(on,bare=False): # a far part is lit with no ground in the way: it is drawn at four sizes, and rides the swell
        for o in base:
            o.visible_camera=on
            if o.name not in perm and o.name.startswith(('moon_rock','tree_small','island_tree','fir_sapling','pfr','ptr','far')):o.hide_render=not on # what is far off adds nothing to a part's own light
            if o.name not in perm and o.name.startswith(BARE):o.hide_render=bare
        for o in bpy.data.objects:
            if o.type=='LIGHT':o.visible_camera=False
        for o in bpy.data.objects:
            if o.get('flag'):o.hide_render=True
    def shot(n,pct,sp,film,box=None):
        t=time.time();r=sc.render;r.use_border=box is not None;r.use_crop_to_border=True
        if box:r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=box
        W,H=EYES[eye];r.resolution_x=int(W*pct);r.resolution_y=int(H*pct);sc.cycles.samples=sp;sc.view_settings.exposure=exp;r.film_transparent=film;r.resolution_percentage=100;sc.view_layers[0].use_pass_z=sc.view_layers[0].use_pass_material_index=True;s=r.image_settings;s.file_format='PNG';s.color_mode='RGBA';s.color_depth='8';bpy.ops.render.render();im=bpy.data.images['Render Result'];im.save_render(d+n+'.png')
        try:s.media_type='MULTI_LAYER_IMAGE'
        except Exception:pass
        s.file_format='OPEN_EXR_MULTILAYER';s.color_depth='32';im.save_render(d+n+'.exr');s.color_depth='16'
        try:s.media_type='IMAGE'
        except Exception:pass
        print('SHOT',n,round(time.time()-t),'s',flush=True)
    skip=lambda n,l:(want and l not in want) or (not want and os.path.exists(d+n+'.exr'))
    for eye in('wide','screen'):
        for o in [q for q in bpy.data.objects if q.type=='CAMERA']:bpy.data.objects.remove(o)
        duelcam(eye);sc.render.resolution_x,sc.render.resolution_y=EYES[eye];sc.render.resolution_percentage=100;sc.render.use_persistent_data=not want or not any(k in want for k in('plate','lift'));mine=[k for k in standing if k in near]
        for k in(far if eye=='wide' else ())+tuple(near):
            n=f'{place}_{k}_{eye}'
            if skip(n,k):continue
            gone=swap.get(k,());here=[q for q in standing if q not in gone and q!=k];state((k,),here);bg(False,k in far);b=bbox([k],eye)
            if b[1]<=b[0]+.004 or b[3]<=b[2]+.004:print('out of view',n);continue
            meta['layers'].setdefault(k,{})[eye]=b;shot(n,2 if k in far else 1,spp[1],True,b);json.dump(meta,open(mp,'w'))
        n=f'{place}_{eye}'
        if want and 'patch' in want: # a piece of the place again, laid into its picture (the depth must not have changed): patch=<eye>:x0,x1,y0,y1 shares, from the bottom
            for a in sys.argv:
                if a.startswith('patch='+eye):state((),mine+list(ghosts));bg(True);shot(n+'_patch',1,spp[0],False,[float(q) for q in a.split(':')[1].split(',')])
            continue
        if not want:continue # the place itself in a run of its own: it needs the memory
        if not skip(n,'plate'):state((),mine+list(ghosts));bg(True);shot(n,1,spp[0],False)
        if lift and not skip(n+'_no','lift'):state((),[k+'_x' for k in mine if k+'_x' in LAY]+list(ghosts));bg(True);shot(n+'_no',.5,40,False)
    json.dump(meta,open(mp,'w'));print('baked',place)
