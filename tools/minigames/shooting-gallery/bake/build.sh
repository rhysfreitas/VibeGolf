#!/bin/sh
# All of it, one render at a time (about four hours on two cores with no GPU; two at once run an 8 GB machine out of
# memory, and the camp is done in halves for the same reason). sh build.sh [wide|screen]; needs lib/ and tex/ (get.py)
cd "$(dirname "$0")"; mkdir -p out; node data.mjs
[ -f out/rock_backwoods.npz ] || { python3 land.py backwoods; python3 land.py oldwest; }
python3 solids.py
for e in ${1:-wide screen}; do
  for s in fair west; do python3 $s.py $e 1 40 > out/log_${s}_$e.txt 2>&1; done
  for p in A B T; do python3 camp.py $e 1 40 $p halves > out/log_camp_$e$p.txt 2>&1; done
done
python3 pack.py
