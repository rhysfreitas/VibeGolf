# sh build.sh        the land, the rock and the course module (about a minute and a half)
set -e
cd "$(dirname "$0")"
[ -x mesh ] && [ mesh -nt mesh.c ] || gcc -O3 -march=native -ffast-math mesh.c -o mesh -lm
[ -x light ] && [ light -nt light.c ] || gcc -O3 -march=native -ffast-math light.c -o light -lm
python3 land.py > out/land.txt
./mesh 1.6 2060 1852 -60 -42 data/rock.bin data/cols.f32
./mesh 1.6 2060 1852 -60 -42 data/rock.bin              # the same rock as a mesh (the line above only writes the columns)
python3 module.py
