#!/bin/sh
# Renders each toy diorama to out/<name>.png and its depth to out/<name>-depth.png, then post.py finishes them (software WebGL, a few seconds each).  sh render.sh [names...]
cd "$(dirname "$0")"; mkdir -p out
for s in ${@:-cannon zombies shape}; do
  timeout 180 google-chrome --headless=new --no-sandbox --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist \
    --allow-file-access-from-files --hide-scrollbars --window-size=1280,720 --virtual-time-budget=8000 --enable-logging=stderr --v=0 \
    --screenshot=out/$s.png "file://$PWD/scene.html?s=$s" 2>&1 | grep -E "CONSOLE.*(Error|Uncaught)" | head -5
  timeout 180 google-chrome --headless=new --no-sandbox --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist \
    --allow-file-access-from-files --hide-scrollbars --window-size=1280,720 --virtual-time-budget=8000 \
    --screenshot=out/$s-depth.png "file://$PWD/scene.html?s=$s&depth=1" 2>/dev/null
done
python3 post.py ${@:-cannon zombies shape}
