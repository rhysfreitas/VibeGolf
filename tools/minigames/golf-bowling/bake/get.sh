# The scans and models the bake uses, all CC0 from Poly Haven (polyhaven.com), into tex/ and lib/, and the two parked cars
# (CC Attribution, credited in assets/plates/CREDITS.md).   sh get.sh
cd "$(dirname "$0")" && mkdir -p tex/cars lib && python3 - <<'P'
import json,os,urllib.request as u
U={'User-Agent':'VibeGolf-scenery/1.0'}
def g(url,p):
    if os.path.exists(p) and os.path.getsize(p):return
    os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(u.urlopen(u.Request(url,headers=U),timeout=120).read())
for n in 'asphalt_04 concrete_pavement_02 gingham_check gravelly_sand oak_wood_planks polar_fleece red_sandstone_wall ribbed_corduroy rough_linen terry_cloth waffle_pique_cotton wood_floor'.split():g(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{n}/{n}_diff_2k.jpg',f'tex/{n}_d.jpg')
n='qwantani_dusk_2_puresky';g(f'https://dl.polyhaven.org/file/ph-assets/HDRIs/exr/2k/{n}_2k.exr',f'tex/{n}.exr')
for n in 'alarm_clock_01 baseball_01 cardboard_box_01 carved_wooden_elephant cheiridopsis_succulent desk_lamp_arm_01 football old_tyre painted_wooden_chair_01 painted_wooden_nightstand potted_plant_04 quiver_tree_01 quiver_tree_02 rubber_duck_toy standing_chalkboard_01 treasure_chest vintage_suitcase wicker_basket_02 wooden_display_shelves_01'.split():
    f=json.load(u.urlopen(u.Request('https://api.polyhaven.com/files/'+n,headers=U),timeout=60))['gltf']['1k']['gltf'];g(f['url'],f'lib/{n}/{n}.gltf');[g(v['url'],f'lib/{n}/{k}') for k,v in f['include'].items()]
P
for m in 000-157/679354c151984747bb74310ec5af8995.glb 000-043/22732575b0644cc9b65cf21857288189.glb; do curl -sfL -o tex/cars/$(basename $m) "https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/$m" || echo "missing $m"; done
