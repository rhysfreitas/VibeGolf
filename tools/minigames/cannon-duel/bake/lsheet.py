import cv2,numpy as np,glob,sys
r=[]
for f in sorted(glob.glob(f'out/bake/{sys.argv[1]}*.png')):
    i=cv2.imread(f,-1)
    if i.shape[2]==4:a=i[...,3:]/255;i=(i[...,:3]*a+np.array([90,60,90])*(1-a)).astype(np.uint8)
    j=i;k=min(480/j.shape[1],340/j.shape[0]);j=cv2.resize(j,None,fx=k,fy=k,interpolation=cv2.INTER_AREA);c=np.zeros((360,480,3),np.uint8);c[:j.shape[0],:j.shape[1]]=j;cv2.putText(c,f.split('/')[-1][:-4]+str(i.shape[:2]),(4,354),0,.5,(0,255,255),1);r.append(c)
while len(r)%4:r.append(r[0]*0)
cv2.imwrite('out/l.jpg',np.vstack([np.hstack(r[i:i+4]) for i in range(0,len(r),4)]))
