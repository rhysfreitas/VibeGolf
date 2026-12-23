# What the bake uses, fetched into tex/, ph/, glb/ and fonts/.   sh get.sh
# Textures, skies and small props: Poly Haven, CC0. Fonts: @fontsource on npm (open font licence). Models: CC Attribution,
# from Objaverse's copy of Sketchfab, credited in assets/plates/CREDITS.md.
cd "$(dirname "$0")" && mkdir -p tex ph glb fonts
for t in aerial_grass_rock brown_planks_03 coast_sand_01 concrete_floor_02 cracked_concrete dark_wood rough_linen sparse_grass wood_floor_worn wood_table_worn concrete_wall_006 concrete_floor_worn_001 beige_wall_001; do curl -sfL -o tex/${t}_d.jpg "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/$t/${t}_diff_2k.jpg" || echo "missing $t"; done
for h in belfast_sunset_puresky cowboy_town_saloon; do curl -sfL -o tex/$h.exr "https://dl.polyhaven.org/file/ph-assets/HDRIs/exr/4k/${h}_4k.exr" || echo "missing $h"; done
python3 - <<'P'
import os,json,urllib.request as u
os.environ['OPENCV_IO_ENABLE_OPENEXR']='1';import cv2 # the pub, a little out of focus
cv2.imwrite('tex/pub.exr',cv2.GaussianBlur(cv2.imread('tex/cowboy_town_saloon.exr',-1),(0,0),5))
G=lambda q:u.urlopen(u.Request(q,headers={'User-Agent':'vibegolf-bake'})).read()
for s in 'brass_goblets chess_set vintage_oil_lamp wine_bottles_01 wooden_bowl_01'.split():
    g=json.loads(G('https://api.polyhaven.com/files/'+s))['gltf']['1k']['gltf'];os.makedirs(f'ph/{s}/textures',exist_ok=True);open(f'ph/{s}/{s}.gltf','wb').write(G(g['url']));[open(f'ph/{s}/{k}','wb').write(G(v['url'])) for k,v in g['include'].items()]
P
for m in 000-045/b08743c2c4734fb98a4e0a2f5767c318 000-028/459ce5b99da947438d3ea11d7c0d4225 000-113/23d22ba864ab495f82ea6efba5d3d1ee 000-011/1bc786bf78a34e7cad0b559fb7391a47 000-037/ea2a8f4ddbc749a4ae6cfeb70285baa7; do curl -sfL -o glb/$(basename $m).glb "https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/$m.glb" || echo "missing $m"; done
for f in rye sancreek alfa-slab-one; do npm pack --silent --pack-destination fonts @fontsource/$f >/dev/null && tar -xzf fonts/fontsource-$f-*.tgz -C fonts --strip-components=2 && python3 -c "
import glob,sys;from fontTools.ttLib import TTFont
f=TTFont(sorted(glob.glob('fonts/$f-latin-400-normal.woff2'))[0]);f.flavor=None;f.save('fonts/$f.ttf')"; done # needs fonttools and brotli
