# each tree from several sides, ortho, under an even white sky: colour with its own shade, and normals to relight by
import bpy,sys,math,mathutils,os
name,out,K=sys.argv[1],sys.argv[2],3
want=sys.argv[3]
bpy.ops.wm.open_mainfile(filepath=f'md/{name}/{name}.blend')
S=bpy.context.scene
objs=[o for o in bpy.data.objects if o.type=='MESH' and o.name in want.split(',')]
print('OBJ',[o.name for o in objs])
for o in bpy.data.objects:
    o.hide_render = o not in objs
    if o in objs: o.hide_viewport=False; o.hide_set(False) if o.name in bpy.context.view_layer.objects else None
for lc in bpy.context.view_layer.layer_collection.children: lc.exclude=False; lc.collection.hide_render=False
for o in list(bpy.data.objects):
    if o.type in('LIGHT','CAMERA'): bpy.data.objects.remove(o)
bpy.context.view_layer.update()
pts=[o.matrix_world@mathutils.Vector(c) for o in objs for c in o.bound_box]
lo=[min(p[i] for p in pts) for i in range(3)];hi=[max(p[i] for p in pts) for i in range(3)]
c=[(a+b)/2 for a,b in zip(lo,hi)]; H=hi[2]-max(lo[2],-0.1); 
org=objs[0].matrix_world.translation
W=S.world or bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; nt=W.node_tree; nt.nodes.clear()
bg=nt.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value=(1,1,1,1); bg.inputs[1].default_value=1.0
nt.links.new(bg.outputs[0],nt.nodes.new('ShaderNodeOutputWorld').inputs[0])
S.render.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=24; S.cycles.use_denoising=False; S.cycles.max_bounces=5; S.cycles.transparent_max_bounces=24
S.render.film_transparent=True; S.view_settings.view_transform='Standard'
S.render.resolution_x,S.render.resolution_y,S.render.resolution_percentage=384,512,100
VL=bpy.context.view_layer; VL.use_pass_normal=True
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; co=bpy.data.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
R=max(math.hypot(p.x-org.x,p.y-org.y) for p in pts)
sz=max(H*1.03, 2*R*0.72*512/384) ; cam.ortho_scale=sz
S.render.image_settings.file_format='OPEN_EXR_MULTILAYER' if hasattr(S.render.image_settings,'media_type') is False else S.render.image_settings.file_format
try: S.render.image_settings.media_type='MULTI_LAYER_IMAGE'
except Exception as e: print(e)
S.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; S.render.image_settings.color_depth='16'
cz=max(lo[2],-0.1)+sz/2-sz*0.008
for k in range(K):
    a=k*2*math.pi/K+0.4; d=60
    co.location=(org.x+math.sin(a)*d,org.y-math.cos(a)*d,cz); co.rotation_euler=(math.pi/2,0,a)
    S.render.filepath=os.path.abspath(f'{out}_{k}.exr'); bpy.ops.render.render(write_still=True)
print('SIZE',name,want,round(H,1),round(sz,1))
