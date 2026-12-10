# Build one zombie GLB from a Rocketbox avatar: the near mesh with the zombified textures,
# and a far mesh (decimated, colours baked into the vertices, one material, no hair cards)
# bound to the same skeleton, so the game swaps them by distance with one mixer.
#   SRC=avatar.fbx TEX=processed dir OUT=file.glb RATIO=0.15 python export_avatar.py
import bpy, os, json, numpy as np

src, tex, out = os.environ['SRC'], os.environ['TEX'], os.environ['OUT']
ratio = float(os.environ.get('RATIO', '0.15'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=src, automatic_bone_orientation=False)
for o in list(bpy.data.objects):
    if o.type not in ('MESH', 'ARMATURE'): bpy.data.objects.remove(o)
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
mesh = next(o for o in bpy.data.objects if o.type == 'MESH')
arm.animation_data_clear(); mesh.animation_data_clear()
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
arm.name = 'Zombie'; mesh.name = 'near'
kinds = json.load(open(os.path.join(tex, 'mats.json')))

def img(name, srgb=True):
    p = os.path.join(tex, name)
    if not os.path.exists(p): return None
    im = bpy.data.images.load(p); im.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'
    return im

def make_mat(kind):
    m = bpy.data.materials.new('zombie_' + kind); m.use_nodes = True
    nt = m.node_tree; bsdf = nt.nodes['Principled BSDF']
    c = nt.nodes.new('ShaderNodeTexImage'); c.image = img(kind + ('_color.png' if kind == 'hair' else '_color.jpg'))
    nt.links.new(c.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Metallic'].default_value = 0.0
    if kind == 'hair':
        nt.links.new(c.outputs['Alpha'], bsdf.inputs['Alpha'])
        m.surface_render_method = 'DITHERED'
        bsdf.inputs['Roughness'].default_value = 0.7
        m['alphaCut'] = 1
    else:
        n = img(kind + '_normal.jpg', False)
        if n:
            nn = nt.nodes.new('ShaderNodeTexImage'); nn.image = n
            nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(nn.outputs['Color'], nm.inputs['Color']); nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
        r = img(kind + '_rough.jpg', False)
        if r:
            rt = nt.nodes.new('ShaderNodeTexImage'); rt.image = r
            sep = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(rt.outputs['Color'], sep.inputs['Color'])
            nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
    return m

for i, slot in enumerate(mesh.material_slots):
    kind = kinds.get(slot.material.name, 'body')
    slot.material = make_mat(kind)

# the FBX's own vertex colours would tint the textures (three multiplies them in): drop them from the near mesh
while mesh.data.color_attributes: mesh.data.color_attributes.remove(mesh.data.color_attributes[0])
# ---- far LOD ----
far = mesh.copy(); far.data = mesh.data.copy(); far.name = 'far'; bpy.context.collection.objects.link(far)
me = far.data
# sample each corner's colour from its material's texture (before decimating; the collapse interpolates corners)
pix = {}
for i, slot in enumerate(far.material_slots):
    im = slot.material.node_tree.nodes['Image Texture'].image
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); pix[i] = (a.reshape(h, w, 4), w, h)
uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2) % 1.0
col = np.zeros((len(me.loops), 4), np.float32); col[:, 3] = 1
for p in me.polygons:
    A, w, h = pix[p.material_index]
    for li in p.loop_indices:
        x = min(w - 1, int(uv[li, 0] * w)); y = min(h - 1, int(uv[li, 1] * h))
        col[li, :3] = A[y, x, :3]
attr = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
for i, c in enumerate(col): attr.data[i].color_srgb = (float(c[0]), float(c[1]), float(c[2]), 1.0)
me.color_attributes.active_color = attr
# drop the hair cards (alpha-cut quads would read as slabs without their texture)
import bmesh
bm = bmesh.new(); bm.from_mesh(me)
hair_i = [i for i, s in enumerate(far.material_slots) if 'hair' in s.material.name]
bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in hair_i], context='FACES')
bm.to_mesh(me); bm.free()
bpy.context.view_layer.objects.active = far
for o in bpy.context.selected_objects: o.select_set(False)
far.select_set(True)
dec = far.modifiers.new('dec', 'DECIMATE'); dec.ratio = ratio
# keep the armature modifier last so the decimate applies on the rest mesh
bpy.ops.object.modifier_move_to_index(modifier='dec', index=0)
bpy.ops.object.modifier_apply(modifier='dec')
fm = bpy.data.materials.new('zombie_far'); fm.use_nodes = True
nt = fm.node_tree; bsdf = nt.nodes['Principled BSDF']
ca = nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name = 'Col'; nt.links.new(ca.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.85
me.materials.clear(); me.materials.append(fm)
tris = sum(len(p.vertices) - 2 for p in far.data.polygons)
ntris = sum(len(p.vertices) - 2 for p in mesh.data.polygons)

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=False,
    export_skins=True, export_yup=True, export_vertex_color='ACTIVE', export_image_format='AUTO',
    export_extras=True, export_apply=False)
print('EXPORTED', out, os.path.getsize(out), 'near tris', ntris, 'far tris', tris)
