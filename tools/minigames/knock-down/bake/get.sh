# The scans the bake uses, all CC0 from Poly Haven (polyhaven.com), into tex/.   sh get.sh
cd "$(dirname "$0")" && mkdir -p tex && cd tex
get() { curl -sfL -o "$1" "https://dl.polyhaven.org/file/ph-assets/$2" || echo "missing $1"; }
for t in cliff_side concrete_wall_008 gravel_floor_02 gravelly_sand leafy_grass plastered_wall red_brick_03 rock_boulder_dry rock_face_03 rocky_trail rough_wood ; do get ${t}_d.jpg Textures/jpg/2k/$t/${t}_diff_2k.jpg; done
for h in kloofendal_48d_partly_cloudy_puresky syferfontein_1d_clear_puresky; do get $h.exr HDRIs/exr/4k/${h}_4k.exr; done
