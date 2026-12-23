# both places from both eyes, the horses' strip, then packed: about 75 minutes on two cores with no GPU.   sh build.sh [street|farm]
cd "$(dirname "$0")"; mkdir -p out; node cam.mjs; for s in ${*:-farm street}; do for e in wide screen; do python3 $s.py $e 0 0 44 > out/$s.$e.log 2>&1; python3 pack.py $s $e; done; done
case "${*:-farm}" in *farm*) python3 gallop.py > out/gallop.log 2>&1;; esac
