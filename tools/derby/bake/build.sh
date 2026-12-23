# every picture, from nothing: about two hours on two cores with no GPU.   sh build.sh [derby|clown|rocket ...]
cd "$(dirname "$0")"; for s in ${*:-derby clown rocket}; do python3 $s.py only=parts > out/$s.parts.log 2>&1; [ $s = rocket ] && python3 rocket.py only=padlit > out/padlit.log 2>&1; python3 $s.py only=plate > out/$s.log 2>&1; done; python3 pack.py $*
