cd "$(dirname "$0")"
# the parts first (a plain run bakes those not in out/bake/ yet), then the place and the lift in runs of their own:
# all of it in one run needs more than 8 GB
for p in ${@:-forts pirate space}; do
  python3 -u $p.py tee x 100 100 8 bake && python3 -u $p.py tee x 100 100 8 bake only=plate,lift && python3 pack.py $p
done
