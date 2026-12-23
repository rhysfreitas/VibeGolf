# python3 untex.py : data/tex.npz back from the pictures the game ships, when the scans tex.py reads aren't to hand. Good enough to
# work the light out again (the rock, sand and block scans come back grey); don't run bake.py with "tex" after it.
import cv2,numpy as np,gzip,json
A='../../../assets/dune/';L=lambda n:cv2.imread(A+n)[...,::-1].astype(np.float32)/255;d=json.loads(gzip.open(A+'index.bin').read())
o={'0':L('cliff-a.webp')**2.2,'1':L('cliff-b.webp')**2.2,'5':L('turf.webp')**2.2,'6':L('relief.webp'),'sky':L('sky.webp')**2.2*2.6};g=L('grain.webp')**2.2
for k,c in(('4',0),('3',1),('2',2)): o[k]=np.repeat(g[...,c:c+1],3,2).copy()
s=d['sun'];u=(np.arctan2(s[0],s[1])/6.2831853)%1;o['skysun']=np.array([0,(d['srot']+u)*o['sky'].shape[1]]);np.savez('data/tex.npz',**o)
