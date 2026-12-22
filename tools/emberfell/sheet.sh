#!/bin/sh
# sh sheet.sh <view> : the nine pictures of one view in one sheet, out/sheet-<view>.jpg
python3 - "$1" <<'P'
import cv2,numpy as np,sys
v=sys.argv[1];I=[cv2.resize(cv2.imread(f'out/look-{n}-{v}.jpg'),(960,443)) for n in range(1,10)];cv2.imwrite(f'out/sheet-{v}.jpg',np.vstack([np.hstack(I[i:i+2]+([I[i]*0] if i==8 else [])) for i in(0,2,4,6,8)]))
P
