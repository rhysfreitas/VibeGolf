# Dump an avatar's rest-pose mesh (per-triangle-corner UV, position, normal, material) and key bones.
import bpy, os, numpy as np, json
src = os.environ['SRC']; out = os.environ['OUT']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src, automatic_bone_orientation=False)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
mesh = next(o for o in bpy.data.objects if o.type == 'MESH')
arm.data.pose_position = 'REST'
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
ev = mesh.evaluated_get(dg); me = ev.to_mesh()
me.calc_loop_triangles()
M = mesh.matrix_world
uvl = me.uv_layers.active.data
P=[];N=[];UV=[];MI=[]
for t in me.loop_triangles:
    for li, vi in zip(t.loops, t.vertices):
        P.append(tuple(M @ me.vertices[vi].co)); N.append(tuple((M.to_3x3() @ me.vertices[vi].normal).normalized()))
        UV.append(tuple(uvl[li].uv))
    MI.append(t.material_index)
bones = {b.name: list(arm.matrix_world @ b.head_local) for b in arm.data.bones}
mats = []
for m in mesh.data.materials:
    imgs = {}
    for n in m.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image:
            for l in n.outputs[0].links: imgs.setdefault(l.to_socket.name, n.image.filepath)
    mats.append({'name': m.name, 'imgs': imgs})
np.savez_compressed(out + '.npz', P=np.array(P, np.float32), N=np.array(N, np.float32), UV=np.array(UV, np.float32), MI=np.array(MI, np.int16))
json.dump({'bones': bones, 'mats': mats, 'arm_scale': list(arm.scale), 'arm_rot': list(arm.rotation_euler)}, open(out + '.json', 'w'), indent=1)
print('DONE', len(MI), 'tris')
