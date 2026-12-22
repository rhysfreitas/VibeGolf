#!/bin/sh
# everything, in order (about three minutes)
set -e
[ -f nz.so ] || gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC nz.c -o nz.so -lm
[ -f light.so ] || gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC light.c -o light.so -lm
mkdir -p data out
python3 land.py; python3 paint.py; python3 bake.py
