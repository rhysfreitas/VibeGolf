# Zombie look test: asset credits

Everything in this folder is derived from the **Microsoft Rocketbox Avatar Library**
(https://github.com/microsoft/Microsoft-Rocketbox, commit 0943055, 2 October 2022),
© 2020 Microsoft, released under the **MIT License** (`LICENSE-rocketbox.md`, a copy of the
library's own). MIT allows copying, modifying and redistributing in a public repository,
provided the copyright notice and licence travel with the files, which is what that file is.

The originals are realistic rigged humans (3ds Max Biped skeleton, about 7,000–8,300
triangles) and motion-captured clips. VibeGolf's changes, made by the pipeline in
`tools/zombie-look/`: textures repainted as zombies (skin, eyes, blood, wounds, torn and
filthy clothes; see its README), resized to 1024 px or less, a decimated far mesh with baked
vertex colours added, animations trimmed to rotations and the pelvis's position.

| File | Rocketbox source | What it is |
|---|---|---|
| `Male_Adult_02.glb` | `Assets/Avatars/Adults/Male_Adult_02` | man in a sweater |
| `Delivery_Male_01.glb` | `Assets/Avatars/Professions/Delivery_Male_01` | man in a flannel shirt and cap |
| `Business_Male_03.glb` | `Assets/Avatars/Professions/Business_Male_03` | man in a suit |
| `Female_Adult_08.glb` | `Assets/Avatars/Adults/Female_Adult_08` | woman in a T-shirt and jeans |
| `Military_Male_02.glb` | `Assets/Avatars/Professions/Military_Male_02` | soldier in fatigues |
| `Medical_Female_01.glb` | `Assets/Avatars/Professions/Medical_Female_01` | nurse in scrubs |
| `anims.glb` | `Assets/Animations/…`: `m_walk_bruised`, `m_walk_drunk`, `f_walk_injured`, `m_run_injured`, `m_idle_drunk_01`, `m_try_door_inwards`, `m_knock_door` | motion-captured clips (walk_bruised, walk_drunk, walk_injured, run_injured, idle_drunk, try_door, knock_door) |
| `anims.json` | measured from the clips' motion-extraction helper | each walk's speed (m/s) and length |

The reaching arms, the lunge's lean, the jaw and the head tilt are added in code
(`src/zombie-look/`), not in the files.
