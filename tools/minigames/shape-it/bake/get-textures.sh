# The scans the bake uses, all CC0 from Poly Haven (polyhaven.com), into tex/.   sh get-textures.sh
cd "$(dirname "$0")" && mkdir -p tex && cd tex
get() { curl -sf -o "$1" "https://dl.polyhaven.org/file/ph-assets/$2" || echo "missing $1"; }
for t in rock_face_03 rock_boulder_dry aerial_rocks_02 metal_plate_02; do get ${t}_d.jpg Textures/jpg/2k/$t/${t}_diff_2k.jpg; done
get oak_d.jpg Textures/jpg/2k/oak_veneer_01/oak_veneer_01_diff_2k.jpg
get pave_d.jpg Textures/jpg/2k/rectangular_paving/rectangular_paving_diff_2k.jpg
get qwantani_dusk_2_puresky.exr HDRIs/exr/4k/qwantani_dusk_2_puresky_4k.exr
