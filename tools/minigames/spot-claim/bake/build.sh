cd "$(dirname "$0")"
# every picture not in out/ yet, then pack: sh build.sh [table|tourney|chess ...]
for p in ${@:-table tourney chess}; do python3 -u $p.py bake && python3 pack.py $p; done
