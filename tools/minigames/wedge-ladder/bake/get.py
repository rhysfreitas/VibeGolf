import json,urllib.request,os,concurrent.futures as cf
import paths;os.chdir(paths.HERE);[os.makedirs(q,exist_ok=True) for q in('tex','models')]
def g(u):return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'vibegolf-look'}),timeout=90).read()
T='gravel_floor_02 clean_pebbles japanese_stone_wall mossy_rock mossy_cobblestone granite_tile_02 japanese_cedar_planks dark_wooden_planks plank_flooring_03 weathered_brown_planks grey_roof_tiles_02 plastered_wall forest_leaves_02 forest_leaves_03 leafy_grass forrest_ground_01 japanese_zelkova_bark rock_boulder_dry worn_asphalt asphalt_02 hangar_concrete_floor concrete_floor_worn_001 corrugated_iron_02 green_metal_rust red_brick_03 aerial_grass_rock grass_path_2 rusty_metal_02 grey_plaster concrete_slab_wall leaf_scattered_gravel aerial_asphalt_01'.split()
M='rock_moss_set_01 rock_moss_set_02 boulder_01 fern_02 shrub_02 shrub_03 grass_medium_01 grass_medium_02 grass_bermuda_01 wooden_lantern_01 metal_jerrycan_green wooden_crate_02 barrel_03 wooden_ladder_02 metal_toolbox wooden_bucket_01 old_military_crate painted_wooden_bench street_lamp_01 moss_01'.split()
H=json.loads(g('https://api.polyhaven.com/assets?t=hdris'));P=[k for k in H if 'puresky' in k];print(P)
def tx(t):
    try:open(f'tex/{t}_d.jpg','wb').write(g(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{t}/{t}_diff_2k.jpg'));return t,'ok'
    except Exception as e:return t,e
def md(m):
    try:
        f=json.loads(g(f'https://api.polyhaven.com/files/{m}'))['gltf']['1k']['gltf'];d=f'models/{m}/';os.makedirs(d,exist_ok=True);open(d+m+'.gltf','wb').write(g(f['url']))
        for k,v in f['include'].items():os.makedirs(os.path.dirname(d+k),exist_ok=True);open(d+k,'wb').write(g(v['url']))
        return m,'ok'
    except Exception as e:return m,e
def hd(h):
    try:open(f'tex/{h}.exr','wb').write(g(f'https://dl.polyhaven.org/file/ph-assets/HDRIs/exr/2k/{h}_2k.exr'));return h,'ok'
    except Exception as e:return h,e
with cf.ThreadPoolExecutor(10) as x:
    for r in list(x.map(tx,T))+list(x.map(md,M))+list(x.map(hd,[p for p in P])):
        if r[1]!='ok':print(r)
