# sh build.sh        the land, the rock and the course module (about two minutes)
set -e
cd "$(dirname "$0")"; mkdir -p out data
for f in mesh light vis; do [ -x $f ] && [ $f -nt $f.c ] || gcc -O3 -march=native -ffast-math $f.c -o $f -lm; done
python3 land.py > out/land.txt
./mesh 1.5 1760 1720 data/rock.bin data/cols.f32   # what a ball meets, metre by metre
./mesh 1.5 1760 1720 data/rock.bin                 # the same rock as a mesh
python3 module.py
