# python3 steps.py : any abrupt step left in mown ground (a metre of rise in under three), where and how big
import numpy as np
from scipy.ndimage import label,find_objects
Z=np.load('data/Z1.npy');l=lambda n:np.load(f'data/{n}.npy').astype('f');m=((l('dF')<-.5)|(l('dG')<0))&(l('dB')>2);gy,gx=np.gradient(Z);s=np.hypot(gx,gy);b,c=label(m&(s>.33),np.ones((3,3)))
for i,o in enumerate(find_objects(b)):
    k=b[o]==i+1
    if k.sum()>5: print('x',o[1].start-200,o[1].stop-200,'y',o[0].start-60,o[0].stop-60,'cells',k.sum(),'max %.1f'%s[o][k].max())
print('mown ground over 33%%: %.2f%%'%(100*(m&(s>.33)).sum()/m.sum()))
