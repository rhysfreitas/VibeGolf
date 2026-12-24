# The Practice Ground's trees
Scanned trees from Poly Haven (CC0), each drawn from three sides under an even white sky with its normals, packed into
`assets/practice/trees_d.webp` and `trees_n.webp`. `src/world/valley.js` `CELLS` is the sheet's layout (atlas.py prints it).

`pip install bpy OpenEXR opencv-python-headless`, then here:
`python3 get.py tree_small_02 island_tree_01 island_tree_02 fir_tree_01 fir_sapling_medium jacaranda_tree`, `mkdir t`,
`python3 trees.py <asset> t/<short name> <mesh names, comma separated>` for each (ts tree_small_02_LOD0, i1 island_tree_01_LOD1,
i2 island_tree_02_LOD1, jac jacaranda_tree_LOD1,jacaranda_tree_trunk_LOD1, fa fir_tree_01_a_LOD1, fb fir_tree_01_b_LOD1,
fs fir_sapling_medium_a_LOD0), then `python3 atlas.py`. About six minutes.
