#!/bin/bash
# Build the zombie look test's assets from the Microsoft Rocketbox library (MIT): dump each avatar's
# rest mesh, repaint its textures in 3D (zombify.py), export the GLB with a far LOD (Blender),
# slim it (glTF-Transform), then the clips. See ../README.md.
#   RB=/path/to/Microsoft-Rocketbox/Assets BPY=/path/to/python-with-bpy tools/zombie-look/pipeline/build.sh [name ...]
# Needs: python3 with numpy and Pillow; a python with `bpy` (pip install bpy, Blender 5.x); node with
# @gltf-transform/core, functions and extensions installed where NODE_PATH or this folder can find them.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); REPO=$(cd "$HERE/../../.." && pwd)
: "${RB:?set RB to the Rocketbox checkout's Assets folder}"; : "${BPY:?set BPY to a python with bpy}"
WORK=${WORK:-/tmp/zombie-look-build}; mkdir -p "$WORK"
declare -A SEED=([Male_Adult_02]=1 [Delivery_Male_01]=2 [Business_Male_03]=3 [Female_Adult_08]=4 [Military_Male_02]=5 [Medical_Female_01]=6)
NAMES=${@:-Male_Adult_02 Delivery_Male_01 Business_Male_03 Female_Adult_08 Military_Male_02 Medical_Female_01}
for n in $NAMES; do
  d=$(ls -d "$RB"/Avatars/*/$n | head -1)
  SRC=$d/Export/$n.fbx OUT=$WORK/$n "$BPY" "$HERE/dump_avatar.py" 2>&1 | grep DONE
  python3 "$HERE/zombify.py" "$WORK/$n" "$d/Textures" "$WORK/tex_$n" ${SEED[$n]}
  SRC=$d/Export/$n.fbx TEX=$WORK/tex_$n OUT=$WORK/${n}_raw.glb RATIO=${RATIO:-0.14} "$BPY" "$HERE/export_avatar.py" 2>&1 | grep -E "EXPORTED|Traceback|Error" -A3
  node "$HERE/slim.mjs" model "$WORK/${n}_raw.glb" "$REPO/assets/zombies/$n.glb" | tail -1
done
if [ -z "$*" ]; then
  f() { ls "$RB"/Animations/*/$1.max.fbx | head -1; }
  MAXF=300 CLIPS="walk_bruised=$(f m_walk_bruised);walk_drunk=$(f m_walk_drunk);walk_injured=$(f f_walk_injured);run_injured=$(f m_run_injured);idle_drunk=$(f m_idle_drunk_01);try_door=$(f m_try_door_inwards);knock_door=$(f m_knock_door)" \
    OUT=$WORK/anims_raw.glb "$BPY" "$HERE/export_anims.py" 2>&1 | grep -E "ANIMS|Traceback" -A5
  node "$HERE/slim.mjs" anims "$WORK/anims_raw.glb" "$REPO/assets/zombies/anims.glb" | tail -1
  cp "$WORK/anims_raw.json" "$REPO/assets/zombies/anims.json"
fi
