# Everything again: about an hour on two cores. tex/ and md/ come from getm.py (README).
set -e; mkdir -p out
for p in ${PLACES:-sky lotus glow}; do for e in wide screen; do
  [ $e = wide ] && S="2700 1080" || S="2560 1498"
  python3 $p.py $e P_${p}_$e $S ${SPP:-40}; python3 pack.py $p $e P_${p}_$e
done; done
python3 isle.py; python3 props.py; echo BAKED
