#!/bin/sh
# everything, from the golf to the module (about a minute); "sh all.sh"
set -e
[ -f rt.so ] && [ rt.so -nt rt.c ] || gcc -O3 -march=native -ffast-math -fno-finite-math-only -fopenmp -shared -fPIC rt.c -o rt.so -lm
python3 land.py | tail -1; python3 things.py game; python3 bake.py
