# On a Roll's three places: the game's own ground (src/minigames/roll-logic.js) in numpy, its two eyes, the wall's line.
# x right, d downrange, y up, metres; Blender (x, d, y).
from dl import *
import dl,land
from land import N1,N2,N3,ss
Y=.9144;MID=140*Y;FAR=2*MID;DROP=14.;HX,HD,COR=78.,62.,30.;SIDE,END=(30.,14.),(32.,7.);TOE=.22;Rb=14.
RINGS=[(0,MID),(-46,100),(44,96),(-44,FAR-96),(46,FAR-100),(-2,FAR-90),(2,90)]
clip=np.clip
def sdf(x,d):
    qx=np.abs(x)-(HX-COR);qd=np.abs(d-MID)-(HD-COR);return np.hypot(np.maximum(qx,0),np.maximum(qd,0))+np.minimum(np.maximum(qx,qd),0)-COR
def endness(x,d):
    qx=np.maximum(np.abs(x)-(HX-COR),0);qd=np.maximum(np.abs(d-MID)-(HD-COR),0);q=qx*qx+qd*qd;return np.where(q>0,qd*qd/np.maximum(q,1e-9),0)
def bankof(x,d):w=endness(x,d);return SIDE[0]+(END[0]-SIDE[0])*w,SIDE[1]+(END[1]-SIDE[1])*w
def past(x,d):return sdf(x,d)-bankof(x,d)[0]
def walltop(x,d):return 3.4+(.7-3.4)*ss(.6,.9,endness(x,d))*ss(0,1,(64+15-np.abs(x))/30)
def ground(x,d,shelf=True):
    """the pit and its banks exactly as the rules have them; past the rim the ground in front of each ledge stays down at
    the rim's own height (shelf) in place of climbing back up to the lip, so the whole floor shows from the tee"""
    x,d=np.broadcast_arrays(np.asarray(x,float),np.asarray(d,float));e=sdf(x,d);W,H=bankof(x,d);u=clip(e/W,0,1);k=np.minimum(1,TOE*W/H)
    y=-DROP+np.where(e>0,H*(k*u+(1-k)*u*u),0);up=(DROP-H)*ss(0,40,e-W)
    if shelf:
        near=np.minimum(d,FAR-d);m=ss(150,100,np.abs(x))*ss(64,46,near);up=up*(1-m)
    y=y+np.where(e>W,up,0)
    for td,s in((0,1),(FAR,-1)):
        k_=(d-td)*s;top=ss(2.6,1.2,k_)*ss(150,120,np.abs(x));y=y*(1-top)
    return y
def wallline(n,off=5.):
    a=np.linspace(0,2*math.pi,n,endpoint=False);lo=np.full(n,40.);hi=np.full(n,300.)
    for _ in range(34):
        m=(lo+hi)/2;p=past(np.cos(a)*m*1.25,MID+np.sin(a)*m);lo=np.where(p<off,m,lo);hi=np.where(p<off,hi,m)
    return np.c_[np.cos(a)*lo*1.25,MID+np.sin(a)*lo]
def cam(view):
    c=bpy.data.cameras.new('c');c.clip_start=.03;c.clip_end=60000;o=link(bpy.data.objects.new('c',c));sc=bpy.context.scene
    if view=='tee':c.sensor_fit='VERTICAL';c.angle=math.radians(34);o.location=(0,-4.5,1.651);o.rotation_euler=(math.pi/2-math.radians(9.18),0,0)
    elif view=='proj':c.sensor_fit='HORIZONTAL';c.angle=2*math.atan(1.8288/2.7432);c.shift_y=-.1*9/16;o.location=(0,0,1.651);o.rotation_euler=(math.pi/2,0,0)
    else:
        p,t,f={'over':((-150,-40,110),(0,150,-14),50),'ball':((-34,96,-9),(0,MID,2),50),'side':((-105,40,14),(60,190,0),52)}[view];c.angle=math.radians(f);o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    sc.camera=o;return o
def grid(x0,x1,d0,d1,s,fn,hole=None):
    """a sheet of the ground: fn(x,d)->y; quads whose middle hole(x,d) says are left out"""
    xs=np.arange(x0,x1+s*.5,s);ds=np.arange(d0,d1+s*.5,s);X,D=np.meshgrid(xs,ds);Z=fn(X,D);n=len(xs);v=np.c_[X.ravel(),D.ravel(),Z.ravel()];i=np.arange((len(ds)-1)*n).reshape(-1,n)[:,:-1].ravel();f=np.c_[i,i+1,i+n+1,i+n]
    if hole is not None:c=v[f].mean(1);f=f[~hole(c[:,0],c[:,1])]
    return v,f
def scatter(name,protos,P,rot,scl,mats=None):
    """thousands of copies: P (n,3), rot (n,3) euler, scl (n,), each a pick of protos (objects), through geometry nodes"""
    n=len(P);m=bpy.data.meshes.new(name);m.vertices.add(n);m.vertices.foreach_set('co',np.asarray(P,np.float32).ravel())
    for k,t,v in(('rot','FLOAT_VECTOR',rot),('scl','FLOAT',scl),('pick','INT',np.random.default_rng(3).integers(0,len(protos),n))):
        a=m.attributes.new(k,t,'POINT');a.data.foreach_set('vector' if t=='FLOAT_VECTOR' else 'value',np.asarray(v,np.int32 if t=='INT' else np.float32).ravel())
    o=link(bpy.data.objects.new(name,m));c=bpy.data.collections.new(name+'_p')
    for i,p in enumerate(protos):
        for q in p.users_collection:q.objects.unlink(p)
        p.name='%s_%02d'%(name,i);c.objects.link(p)
    g=bpy.data.node_groups.new(name,'GeometryNodeTree');g.interface.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry');g.interface.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    N_=g.nodes.new;L=g.links.new;i=N_('NodeGroupInput');u=N_('NodeGroupOutput');q=N_('GeometryNodeInstanceOnPoints');ci=N_('GeometryNodeCollectionInfo');ci.inputs[0].default_value=c;ci.inputs['Separate Children'].default_value=True;ci.inputs['Reset Children'].default_value=True
    def at(k,t):a=N_('GeometryNodeInputNamedAttribute');a.data_type=t;a.inputs[0].default_value=k;return a.outputs[0]
    L(i.outputs[0],q.inputs['Points']);L(ci.outputs[0],q.inputs['Instance']);q.inputs['Pick Instance'].default_value=True;L(at('pick','INT'),q.inputs['Instance Index']);e=N_('FunctionNodeEulerToRotation');L(at('rot','FLOAT_VECTOR'),e.inputs[0]);L(e.outputs[0],q.inputs['Rotation']);L(at('scl','FLOAT'),q.inputs['Scale']);L(q.outputs[0],u.inputs[0])
    o.modifiers.new('i','NODES').node_group=g;return o
def ringpts(k,n,r=15.6,a0=.2):
    x,d=RINGS[k];return [(x+r*math.cos(a0+i*2*math.pi/n),d+r*math.sin(a0+i*2*math.pi/n),a0+i*2*math.pi/n) for i in range(n)]
def annulus(name,k,r0,r1,up,m,n=96):
    x,d=RINGS[k];a=np.linspace(0,2*math.pi,n,endpoint=False);v=np.r_[np.c_[x+r0*np.cos(a),d+r0*np.sin(a),np.full(n,-DROP+up)],np.c_[x+r1*np.cos(a),d+r1*np.sin(a),np.full(n,-DROP+up)]];i=np.arange(n);j=(i+1)%n;return mesh(name,v,np.c_[i,i+n,j+n,j],m)
RAY=lambda k,s:'%s%d'%(s,k)
def state(k,s): # what belongs to ring k in one state: 'lit', 'next', 'dark'
    return layer('%s%d'%(s,k))
EYES={'wide':(2700,1080),'screen':(2560,1498)}
def eyecam(eye):
    for o in [q for q in bpy.data.objects if q.type=='CAMERA']:bpy.data.objects.remove(o)
    if eye=='wide':cam('tee');return
    c=bpy.data.cameras.new('c');c.clip_start=.03;c.clip_end=60000;o=link(bpy.data.objects.new('c',c));c.sensor_fit='VERTICAL';c.angle=2*math.atan(.585);c.shift_y=-.115/1.17;o.location=(0,0,1.651);o.rotation_euler=(math.pi/2,0,0);bpy.context.scene.camera=o
GROUPS=((1,2,5),(3,4,6),(0,)) # rings far enough apart to be lit in one picture
def shoot(path,W,H,spp,box=None,film=False,exr=True,fmt='PNG'):
    import time;t=time.time();spp=4 if QUICK else spp;sc=bpy.context.scene;r=sc.render;r.resolution_x=W;r.resolution_y=H;r.resolution_percentage=100;r.use_border=box is not None;r.use_crop_to_border=True
    if box:r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=box
    sc.cycles.samples=spp;r.film_transparent=film;v=sc.view_layers[0];v.use_pass_z=True;v.use_pass_material_index=True;bpy.ops.render.render(write_still=False);im=bpy.data.images['Render Result'];s=r.image_settings;s.file_format='PNG';s.color_mode='RGBA';s.color_depth='16';im.save_render(path+'.png')
    if exr:
        try:s.media_type='MULTI_LAYER_IMAGE'
        except Exception:pass
        s.file_format='OPEN_EXR_MULTILAYER';s.color_depth='32';im.save_render(path+'.exr')
        try:s.media_type='IMAGE'
        except Exception:pass
        s.file_format='PNG';s.color_depth='16'
    print('SHOT',path.split('/')[-1],round(time.time()-t),'s',flush=True)
def bake(place,exp,spp=48,probes=('light',),ballz=None):
    import os,json;d=OUT+('quick/' if QUICK else 'bake/');os.makedirs(d,exist_ok=True);sc=bpy.context.scene;sc.view_settings.exposure=exp;sc.render.use_persistent_data=True;meta={}
    from bpy_extras.object_utils import world_to_camera_view as w2
    want=next((a[5:].split(',') for a in sys.argv if a.startswith('only=')),None);do=lambda n:(n.split('_')[0] in want) if want else not os.path.exists(d+place+'_'+n+'.png')
    def show(on): # on: ring -> state; the rest are dark
        for k,v in LAY.items():
            m=k.rstrip('0123456789');i=k[len(m):];h=False
            if m in('lit','next','dark') and i:h=on.get(int(i),'dark')!=m
            elif k in('ball','live'):h=True
            for o in v:o.hide_render=h
        bpy.context.view_layer.update()
    for eye in('wide','screen'):
        W,H=EYES[eye];eyecam(eye);r=sc.render;r.resolution_x,r.resolution_y=W,H;show({});bpy.context.view_layer.update()
        if do('plate_'+eye):shoot(d+f'{place}_plate_{eye}',W,H,spp)
        for s in('lit','next'):
            for g,ks in enumerate(GROUPS):
                P=[w2(sc,sc.camera,Vector((RINGS[k][0]+27*math.cos(a),RINGS[k][1]+27*math.sin(a),-DROP+z))) for k in ks for a in np.arange(0,6.28,.3) for z in(0,8)];b=(max(0,min(p.x for p in P)),min(1,max(p.x for p in P)),max(0,min(p.y for p in P)),min(1,max(p.y for p in P)))
                f=.8;w_,h_=int(W*f),int(H*f);b=(int(b[0]*w_)/w_,int(b[1]*w_)/w_,int(b[2]*h_)/h_,int(b[3]*h_)/h_);meta[f'{s}{g}_{eye}']=b
                if do(f'{s}{g}_{eye}'):show({k:s for k in ks});shoot(d+f'{place}_{s}{g}_{eye}',w_,h_,int(spp*.75),b)
    show({});C=Vector((0,MID,-DROP+Rb*(.985 if place!='snow' else .94)))
    def ortho(p,to,scale):
        eyecam('wide');c=sc.camera;c.data.type='ORTHO';c.data.ortho_scale=scale;c.data.shift_y=0;c.location=p;c.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    if do('light_a'): # what light a white ball takes there, from this side and from the other
        bm=__import__('bmesh').new();__import__('bmesh').ops.create_uvsphere(bm,u_segments=96,v_segments=64,radius=Rb);m=bpy.data.meshes.new('probe');bm.to_mesh(m);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));m.materials.append(flat('pw',(.8,.8,.8),1.));o=link(bpy.data.objects.new('probe',m));o.location=C
        for n,s in(('a',-1),('b',1)):ortho(C+Vector((0,s*14.6,0)),C,2*Rb);sc.camera.data.clip_start=.01;shoot(d+f'{place}_light_{n}',256,256,128,None,True,False)
        bpy.data.objects.remove(o)
    if 'env' in probes and do('env_x'): # what it reflects
        eyecam('wide');c=sc.camera;c.data.type='PANO'
        try:c.data.panorama_type='EQUIRECTANGULAR'
        except Exception:c.data.cycles.panorama_type='EQUIRECTANGULAR'
        c.location=C;c.rotation_euler=(math.pi/2,0,0);c.data.clip_start=.05;shoot(d+f'{place}_env_x',2048,1024,40,None,False,False)
    json.dump(meta,open(d+place+'.json','w'));print('DONE',place,flush=True);return show,ortho,C,shoot,d,do
def export(path,objs,inv,cols): # a mesh for the game: corners in half centimetres, a normal, a colour (linear, 0..255)
    import struct;P=[];N_=[];C=[];bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
    for o,c in zip(objs,cols):
        e=o.evaluated_get(dg);m=e.to_mesh();m.calc_loop_triangles();n=len(m.loop_triangles);li=np.zeros(n*3,np.int32);m.loop_triangles.foreach_get('loops',li);vi=np.zeros(len(m.loops),np.int32);m.loops.foreach_get('vertex_index',vi);co=np.zeros(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',co);co=co.reshape(-1,3);nr=np.zeros(len(m.loops)*3,np.float32);m.corner_normals.foreach_get('vector',nr);nr=nr.reshape(-1,3);A=np.array(inv@o.matrix_world);R3=A[:3,:3]
        P.append(co[vi[li]]@R3.T+A[:3,3]);q=nr[li]@np.linalg.inv(R3);N_.append(q/np.linalg.norm(q,axis=1)[:,None]);C.append(np.tile(c,(n*3,1)))
    P=np.concatenate(P);N_=np.concatenate(N_);C=np.concatenate(C);sw=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],1);n=len(P)
    with open(path,'wb') as f:f.write(struct.pack('<I',n));f.write(np.round(sw(P)*200).astype('<i2').tobytes());f.write(np.round(sw(N_)*127).astype(np.int8).tobytes());f.write(clip(np.round(C*255),0,255).astype(np.uint8).tobytes())
    print('mesh',path.split('/')[-1],n//3,'triangles')
BAKE='bake' in sys.argv;QUICK='quick' in sys.argv
if QUICK:EYES={'wide':(900,360),'screen':(854,500)}
def go(view,out,W=1280,H=720,spp=48,exp=0.,bounces=None):
    import time;cam(view);t=time.time();render(OUT+out,W,H,spp,True,exp);print('RENDERED',out,round(time.time()-t),'s',flush=True)
LIT,NEXT=2,3
