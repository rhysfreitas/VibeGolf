#!/bin/sh
# Builds Hollowmere from its land: about 5 minutes at SPP=64 (the light's quality), 3 at SPP=24 for a draft. Needs python3
# with numpy, scipy, opencv and scikit-image, g++, and `npm i meshoptimizer` in this folder. See README.md.
set -e
cd "$(dirname "$0")"; mkdir -p data/raw; export SPP="${SPP:-64}"
for f in cave vis sunv; do g++ -O3 -march=native -ffast-math -fopenmp -shared -fPIC $f.cpp -o $f.so; done
python3 spec.py; python3 mesh.py; python3 props.py; python3 views.py; python3 pack.py; node pack.mjs; node emit.mjs
