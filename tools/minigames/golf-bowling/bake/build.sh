# everything from nothing: about two hours on two cores with no GPU.   sh get.sh first, then   sh build.sh [room|neon ...]
cd "$(dirname "$0")"; export PYTHONHASHSEED=0
for s in ${@:-room neon}; do
  for l in 110 85 130 150; do LANE=$l python3 $s.py bake 24; done
  LANE=110 python3 $s.py live
done
python3 pack.py $@
