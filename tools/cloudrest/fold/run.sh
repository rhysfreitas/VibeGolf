# sh run.sh name 'commands' : runs in the background, log in data/name.log, "OK" or "FAILED" at the end
nohup setsid sh -c "{ $2 ; } && echo OK || echo FAILED" > data/$1.log 2>&1 &
