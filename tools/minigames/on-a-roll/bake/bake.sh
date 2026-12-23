# sh bake.sh [quick]: every place's pictures, one after another; what is already there is skipped
cd "$(dirname "$0")"
for s in ${PLACES:-snow pin ham}; do python3 -u $s.py tee x 480 270 6 bake $1 > out/bake_$s$1.log 2>&1; echo "$s exit $?"; done
