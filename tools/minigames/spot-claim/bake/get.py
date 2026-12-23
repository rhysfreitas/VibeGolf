import json,os,sys,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as P
U={'User-Agent':'VibeGolf-scenery/1.0'}
def g(url,p):
    if os.path.exists(p) and os.path.getsize(p):return
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for i in range(3):
        try:
            d=u.urlopen(u.Request(url,headers=U),timeout=90).read();open(p,'wb').write(d);return
        except Exception as e:er=e
    print('FAIL',p,er)
def model(n,r='1k'):
    try:
        j=json.load(u.urlopen(u.Request('https://api.polyhaven.com/files/'+n,headers=U),timeout=60))['gltf'];r=r if r in j else sorted(j)[0];f=j[r]['gltf'];g(f['url'],f'lib/{n}/{n}.gltf')
        for k,v in f['include'].items():g(v['url'],f'lib/{n}/{k}')
        print(n,sum(v['size'] for v in f['include'].values())//1024,'KB')
    except Exception as e:print('ERR',n,e)
def tex(n):
    g(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{n}/{n}_diff_2k.jpg',f'tex/{n}_d.jpg')
def hdr(n):g(f'https://dl.polyhaven.org/file/ph-assets/HDRIs/exr/2k/{n}_2k.exr',f'tex/{n}.exr')
M='''chess_set WoodenChair_01 vintage_grandfather_clock_01 ArmChair_01 tea_set_01 book_encyclopedia_set_01 decorative_book_set_01 fancy_picture_frame_01 fancy_picture_frame_02 desk_lamp_arm_01 wooden_bookshelf_worn croissant wooden_bowl_01 wooden_bowl_02 mantel_clock_01 vintage_oil_lamp brass_candleholders potted_plant_01 potted_plant_02 potted_plant_04 GothicCabinet_01 GothicCommode_01 dutch_ship_medium food_apple_01 magnifying_glass_01 pocket_watch sungka_board binoculars food_pears_asian_01 dining_chair_02 throw_pillows_01 ornate_mirror_01 brass_vase_01 ceramic_vase_01 round_spectacles brass_goblets
kite_shield ornate_medieval_mace horse_statue_01 wooden_barrels_01 wooden_crate_02 wine_barrel_01 large_castle_door wooden_bucket_01 wooden_ladder wooden_stool_01
fern_02 shrub_01 shrub_02 shrub_04 rock_moss_set_01 rock_moss_set_02 root_cluster_01 root_cluster_02 pine_roots dead_tree_trunk dead_tree_trunk_02 tree_stump_01 boulder_01 namaqualand_boulder_02 namaqualand_boulder_03 namaqualand_boulder_05 rock_face_01 rock_face_02 namaqualand_cliff_01 namaqualand_cliff_02 mountainside grass_medium_01 grass_medium_02 grass_bermuda_01 lion_head gothic_statue marble_bust_01 anthurium_botany_01 calathea_orbifolia_01 pachira_aquatica_01 nettle_plant periwinkle_plant island_tree_01 tree_small_02 moss_01'''.split()
T='''wood_table_001 wood_table_worn rosewood_veneer1 dark_wood oak_wood_planks weathered_brown_planks dark_wooden_planks weathered_planks fabric_pattern_05 fabric_pattern_07 quatrefoil_jacquard_fabric brown_leather leather_red_02 plastered_wall_04 herringbone_parquet
leafy_grass grass_path_2 grass_path_3 brown_mud_leaves_01 castle_wall_slates castle_brick_02_white medieval_blocks_02 stone_wall_03 roof_tiles_14 clay_roof_tiles_02 roof_slates_02 white_sandstone_blocks_02 cobblestone_floor_08 thatch_roof_angled cliff_side rock_face_03 rock_face rock_boulder_dry aerial_rocks_02 aerial_grass_rock
mossy_sandstone mossy_rock mossy_cobblestone mossy_stone_wall monastery_stone_floor large_sandstone_blocks_01 marble_01 marble_rock_01 forest_floor forrest_ground_01 rock_pitted_mossy worn_rock_natural_01 bark_willow_02 bark_brown_02 concrete_moss granite_tile_03 slab_tiles'''.split()
Hs='kloofendal_48d_partly_cloudy_puresky qwantani_late_afternoon_puresky kloofendal_overcast_puresky kloofendal_misty_morning_puresky qwantani_afternoon_puresky kloppenheim_06_puresky'.split()
with P(12) as p:list(p.map(model,M));list(p.map(tex,T));list(p.map(hdr,Hs))
