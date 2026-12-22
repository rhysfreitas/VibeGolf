# The scans the bake uses, all CC0 from Poly Haven (polyhaven.com), into tex/.   sh get-textures.sh
cd "$(dirname "$0")" && mkdir -p tex && cd tex
tx(){ curl -sfL -o "$1_d.jpg" "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/$1/$1_diff_2k.jpg" || echo "missing $1"; }
for t in rock_face_03 rock_boulder_dry leafy_grass grass_path_2 concrete_wall_008 concrete_floor_worn_001 cliff_side weathered_brown_planks brown_mud_leaves_01 corrugated_iron_02; do tx $t & done; wait
for h in kloofendal_48d_partly_cloudy_puresky qwantani_afternoon_puresky; do curl -sfL -o $h.exr "https://dl.polyhaven.org/file/ph-assets/HDRIs/exr/4k/${h}_4k.exr" || echo "missing $h"; done
# the parked cars in Wildfire: CC Attribution, credited in assets/plates/CREDITS.md
mkdir -p cars; for m in glbs/000-157/679354c151984747bb74310ec5af8995.glb glbs/000-043/22732575b0644cc9b65cf21857288189.glb glbs/000-151/1cd8895e61bd40409e70330e9807cd12.glb; do curl -sfL -o cars/$(basename $m) "https://huggingface.co/datasets/allenai/objaverse/resolve/main/$m" || echo "missing $m"; done
