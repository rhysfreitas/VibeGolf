# Everything Shape It's three scenes show, from nothing: about an hour and a half on two cores with no GPU.
#   pip install bpy OpenEXR opencv-python-headless scikit-image scipy;  sh get-textures.sh;  sh build.sh [fountains|bay|fiesta|props]
# Each step can be run alone; pack.py packs whatever is in out/.
set -e; cd "$(dirname "$0")"; mkdir -p out/cards; what=${1:-all}
is() { [ $what = all ] || [ $what = $1 ]; }
gcc -O3 -march=native -ffast-math -o out/cloud cloud.c -lm -lpthread; gcc -O3 -march=native -ffast-math -o out/jet jet.c -lm
if is fountains; then python3 land_f.py; fi
if is bay; then python3 land_b.py; python3 bay.py wide out/ships.bin 64 64 96 export; cp out/ships.bin ../../../../assets/plates/bay_ships.bin; fi
for e in "wide 2700 1080" "screen 2560 1498"; do set -- $e
  if is fiesta; then
    if [ $1 = wide ]; then ./out/cloud $2 $3 0 1.55 -3.2 0 -0.1109 1 50 out/cloud_$1.bin 0; else ./out/cloud $2 $3 0 1.55 0 0 0 1 60.66 out/cloud_$1.bin -0.115; fi
    python3 deck.py $1 out/deck_$1 $2 $3 64 exr; fi
  if is fountains; then python3 fount.py $1 $2 $3 48 out/fount_$1 90 .38 exr; fi
  if is bay; then python3 bay.py $1 out/bay_$1 $2 $3 56 exr; python3 bay.py $1 out/bayno_$1 $(($2 / 2)) $(($3 / 2)) 96 noships; fi
done
if is all || is props; then python3 props.py; ./out/jet out/jet.bin; python3 packcards.py; fi
if [ $what = all ]; then python3 pack.py; elif [ $what != props ]; then python3 pack.py $what; fi
