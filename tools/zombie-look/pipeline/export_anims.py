# Combine Rocketbox mocap clips into one GLB of animations (skeleton only), named for the test.
# Each clip's travel (metres per second) is read off its motion-extraction helper and written
# beside it as JSON, so the game moves an in-place walk at the speed its feet planted.
#   CLIPS="name=file.fbx;..." OUT=anims.glb python export_anims.py
import bpy, os, json

clips = [c.split('=', 1) for c in os.environ['CLIPS'].split(';') if c]
out = os.environ['OUT']
bpy.ops.wm.read_factory_settings(use_empty=True)
base = None; speeds = {}
for name, path in clips:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=path, automatic_bone_orientation=False)
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == 'ARMATURE')
    act = arm.animation_data.action
    fs, fe = act.frame_range
    fe = min(fe, fs + float(os.environ.get('MAXF', '300')))
    fps = bpy.context.scene.render.fps
    # travel from the helper (or the armature's own root) over the clip
    sp = 0.0
    helper = next((o for o in new if o.name.startswith('MotionExtractionHelper')), None)
    if helper and helper.animation_data and helper.animation_data.action:
        sc = bpy.context.scene
        sc.frame_set(int(fs)); a = helper.matrix_world.translation.copy()
        sc.frame_set(int(fe)); b = helper.matrix_world.translation.copy()
        d = (b - a); d.z = 0
        sp = d.length / max((fe - fs) / fps, 1e-3)
    speeds[name] = {'speed': round(sp, 3), 'dur': round((fe - fs) / fps, 3)}
    act.name = name
    if base is None:
        base = arm; base.name = 'ZombieAnim'
    else:
        base.animation_data.action = act
    tr = base.animation_data.nla_tracks.new(); tr.name = name
    st = tr.strips.new(name, int(fs), act); st.action_frame_start, st.action_frame_end = fs, fe
    base.animation_data.action = None
    for o in new:
        if o != base: bpy.data.objects.remove(o)
# keep the actions as NLA strips; export each as its own clip
for o in bpy.data.objects: o.select_set(o == base)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_animations=True,
    export_animation_mode='NLA_TRACKS', export_skins=True, export_yup=True, export_force_sampling=True,
    export_frame_step=int(os.environ.get('STEP', '1')), export_optimize_animation_size=True)
json.dump(speeds, open(out.replace('.glb', '.json'), 'w'), indent=1)
print('ANIMS', out, os.path.getsize(out), speeds)
