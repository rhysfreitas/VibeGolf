# the parked cars: three models by other people (CREDITS.md), each made one mesh, straight, nose along +x, its tyres at 0, a true length long
import bpy,math,numpy as np
from mathutils import Matrix
from bl import link
from paths import TEX
# uid, true length (m), turn to bring its nose to +x (degrees), and for a scan the box (in lengths, from its middle) that keeps the car and drops the ground and strays
CARS=dict(
 c10=('679354c151984747bb74310ec5af8995',5.0,90,None),
 wagon=('22732575b0644cc9b65cf21857288189',4.6,180,None),
 farm=('1cd8895e61bd40409e70330e9807cd12',5.2,180-9.4,(-32,14,14,33,-5.85,9)))
def vehicle(key):
    uid,Ln,yaw,box=CARS[key];b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=TEX+'cars/'+uid+'.glb');new=[o for o in bpy.data.objects if o not in b];bpy.context.view_layer.update();ms=[]
    for o in new:
        if o.type=='MESH' and len(o.data.polygons):n=link(bpy.data.objects.new(key,o.data.copy()));n.data.transform(o.matrix_world);ms.append(n)
    for o in new:bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for n in ms:n.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;me=o.data;co=lambda:(lambda v:(me.vertices.foreach_get('co',v),v.reshape(-1,3))[1])(np.empty(len(me.vertices)*3,np.float32))
    if box:
        import bmesh
        v=co();x0,x1,y0,y1,z0,z1=box;bad=(v[:,0]<x0)|(v[:,0]>x1)|(v[:,2]<z0)|(v[:,2]>z1);bm=bmesh.new();bm.from_mesh(me);bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.verts[i] for i in np.nonzero(bad)[0]],context='VERTS');bm.to_mesh(me);bm.free()
    me.transform(Matrix.Rotation(math.radians(yaw),4,'Z'));v=co();a,b_=np.percentile(v,.05,0),np.percentile(v,99.95,0);k=Ln/(b_[0]-a[0]);me.transform(Matrix.Scale(k,4)@Matrix.Translation((-(a[0]+b_[0])/2,-(a[1]+b_[1])/2,-v[:,2].min())))
    for m in me.materials: # clean showroom paint has been on a dirt road
        if m and m.use_nodes and not box:
            for q in[n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED']:
                if not q.inputs['Roughness'].is_linked:q.inputs['Roughness'].default_value=max(q.inputs['Roughness'].default_value,.22)
    if box: # a scan comes in unlit: its picture as paint, so the scene's sun lights it and it throws a shadow
        for i,m in enumerate(list(me.materials)):
            im=[n.image for n in m.node_tree.nodes if n.type=='TEX_IMAGE'][0];q=bpy.data.materials.new(key);q.use_nodes=True;t=q.node_tree;x=t.nodes.new('ShaderNodeTexImage');x.image=im;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.6;t.links.new(x.outputs[0],b.inputs['Base Color']);me.materials[i]=q
    print('car',key,len(me.polygons),((b_-a)*k).round(2).tolist(),flush=True);return o
