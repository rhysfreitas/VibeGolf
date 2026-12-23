# python3 untex.py : data/tex.npz back from the picture the game ships, when the scans tex.py reads aren't to hand. Good enough to
# work the light out again (the scans come back grey); don't run bake.py with "tex" after it.
import cv2,numpy as np
g=(cv2.imread('../../../assets/glacier/grain.webp')[...,::-1].astype(np.float32)/255)**2.2
np.savez('data/tex.npz',**{k:np.repeat(g[...,c:c+1],3,2) for k,c in(('5',0),('1',1),('0',2))})
