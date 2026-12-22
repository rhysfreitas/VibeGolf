# A piece of a place rendered again (`only=patch patch=<eye>:x0,x1,y0,y1`), laid into its picture with soft edges:
#   python3 patch.py space wide .10 .38 .15 .45
import cv2,numpy as np,sys,shutil,os
from paths import OUT
p,e=sys.argv[1:3];b=[float(v) for v in sys.argv[3:7]];n=OUT+f'bake/{p}_{e}';o=n+'_before.png'
if not os.path.exists(o):shutil.copy(n+'.png',o)
I=cv2.imread(n+'.png')[...,:3].astype(np.float32);q=cv2.imread(n+'_patch.png')[...,:3].astype(np.float32);H,W=I.shape[:2];h,w=q.shape[:2];x=int(round(b[0]*W));y=H-int(round(b[2]*H))-h
best=min(((np.abs(I[y+j:y+j+h,x+i:x+i+w]-q)[::3,::3].clip(0,40).mean(),i,j) for i in(-1,0,1) for j in(-1,0,1) if 0<=y+j<=H-h and 0<=x+i<=W-w));x+=best[1];y+=best[2]
m=np.zeros((h,w),np.float32);k=int(.012*W);m[k:-k,k:-k]=1;m=cv2.GaussianBlur(m,(0,0),k/2.5)[...,None];I[y:y+h,x:x+w]=I[y:y+h,x:x+w]*(1-m)+q*m
cv2.imwrite(n+'.png',I.astype(np.uint8));print('laid in',n,best)
