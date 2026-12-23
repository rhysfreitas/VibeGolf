#!/bin/sh
# Both places, both eyes: rendered, finished and packed into assets/plates. sh build.sh [air|temple] [wide|screen]
cd "$(dirname "$0")"
for s in ${1:-air temple}; do for e in ${2:-wide screen}; do python3 $s.py $e out/${s}_$e 1 32 && python3 pack.py $s $e; done; done
