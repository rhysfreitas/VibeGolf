cd "$(dirname "$0")" && mkdir -p tex md out
sh ../../shape-it/bake/get-textures.sh && cp -n ../../shape-it/bake/tex/*.jpg tex/
for i in moon_01 moon_02 cliff_side; do curl -sf -o tex/${i}_d.jpg "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/$i/${i}_diff_2k.jpg"; done
python3 get.py m:cannon_01@2k m:ship_pinnace@4k m:large_castle_door@2k m:wine_barrel_01@2k m:wooden_bucket_02@1k m:wooden_lantern_01@1k m:moon_rock_01@2k m:moon_rock_03@2k m:moon_rock_04@2k m:island_tree_02 m:tree_small_02 m:fir_sapling_medium \
  h:kloofendal_48d_partly_cloudy_puresky@8k h:table_mountain_2_puresky@8k t:medieval_blocks_03 t:medieval_blocks_05 t:clay_roof_tiles_02 t:roof_slates_02 t:wood_floor_deck t:marble_cliff_01 t:cliff_side
python3 prep.py   # the scanned trees, thinned
