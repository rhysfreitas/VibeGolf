# The props' renders packed for the game: assets/cards/*.webp, the fleet's atlas, the biplane, the jets' loop
from paths import OUT,CARDS
import shutil
import cv2,numpy as np,glob,os
def bleed(i):
    a=i[...,3:].astype(np.float32)/255;c=i[...,:3].astype(np.float32);n=c*a;w=a.copy()
    for s in(1.5,4,12,40):
        bn=cv2.GaussianBlur(n,(0,0),s);bw=cv2.GaussianBlur(w,(0,0),s)[...,None];f=np.where(bw>1e-4,bn/np.maximum(bw,1e-4),0);c=np.where(a>.02,c,np.where((c.sum(2,keepdims=True)<1)|(a<.02),np.where(bw>1e-4,f,c),c)) if s==1.5 else np.where((a<=.02)&(c.sum(2,keepdims=True)<3),f,c)
    return np.dstack([np.clip(c,0,255),i[...,3]]).astype(np.uint8)
W=lambda n,i:cv2.imwrite(CARDS+f'{n}.webp',i,[cv2.IMWRITE_WEBP_QUALITY,93])
at=[]
for k in range(8):
    i=bleed(cv2.imread(OUT+f'cards/balloon{k}.png',-1));W(f'balloon{k}',i);at.append(cv2.resize(i,(256,324),interpolation=cv2.INTER_AREA))
W('fleet',np.hstack(at))
for n in 'stream0 stream1 stream2 hoop blimp pylon ring monitor board golfball teapot fish'.split():W(n,bleed(cv2.imread(OUT+f'cards/{n}.png',-1)))
shutil.copy(OUT+'cards/biplane.bin',CARDS+'biplane.bin')
if os.path.exists(OUT+'jet.bin'): # sixteen moments of a jet of droplets, side by side
    a=np.fromfile(OUT+'jet.bin',np.float32).reshape(16,768,192);W('jet',cv2.cvtColor((255*(1-np.exp(-np.hstack(list(a))/66))**.72).astype(np.uint8),cv2.COLOR_GRAY2BGR))
print(sum(os.path.getsize(f) for f in glob.glob(CARDS+'*'))//1024,'KB cards')
