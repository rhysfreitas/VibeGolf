# Everything Trouble Shooters' three scenes show, from nothing: about an hour and a half on two cores with no GPU.
#   pip install bpy OpenEXR opencv-python-headless scipy;  sh get-textures.sh;  sh build.sh [gk|wf|dm]
# gk = Greenkeeper's Nightmare, wf = Wildfire, dm = The Dam. Each step can be run alone; pack.py packs what is in out/.
set -e; cd "$(dirname "$0")"; mkdir -p out; node dump.mjs
for s in ${1:-gk wf dm}; do
  python3 $s.py wide x 1 1 ground                      # the ground the ball meets: assets/trouble/<scene>.bin
  python3 parts.py $s                                  # what moves, with its scene's light in it: assets/trouble/*.mesh
  for e in wide screen; do python3 $s.py $e out/${s}_$e 1 32; python3 pack.py $s $e; done
done
