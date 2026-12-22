# sh build.sh        the land, the rock and the course module (about a minute)
set -e
cd "$(dirname "$0")"; mkdir -p data out
[ -x mesh ] && [ mesh -nt mesh.c ] || gcc -O3 -march=native -ffast-math -fopenmp mesh.c -o mesh -lm
[ -x light ] && [ light -nt light.c ] || gcc -O3 -march=native -ffast-math -fopenmp light.c -o light -lm
[ -x vis ] && [ vis -nt vis.c ] || gcc -O3 -march=native -ffast-math vis.c -o vis -lm
python3 land.py > out/land.txt; cat out/land.txt
./mesh 1.6 1480 1380 30 110 data/rock
python3 module.py
