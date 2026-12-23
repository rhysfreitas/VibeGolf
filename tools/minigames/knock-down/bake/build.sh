# everything from nothing: about four hours on two cores with no GPU.   sh build.sh [mine|ice|yard ...]
cd "$(dirname "$0")" && [ -f out/mine.json ] || node dump.mjs
for s in ${@:-mine ice yard}; do
  FUR=1800 python3 export_live.py $s && python3 export_live.py $s tex
  for v in bakeA bakeB bakeC0 bakeC1 bakeC2 bakeC3; do python3 $s.py $v 1 1 1; done
done
python3 pack.py $@
