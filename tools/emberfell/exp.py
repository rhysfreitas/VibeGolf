import numpy as np,json
from spec import H
l=lambda n:np.load(f'data/{n}.npy').astype(np.float32)
Z=l('H')[::2,::2];k=np.zeros(Z.shape,np.uint8);dF,dG,dB,dT=l('dF'),l('dG'),l('dB'),l('dT')
k[dF<0]=1;k[dG<3]=1;k[dG<0]=2;k[dB<0]=3;k[(l('lav')<0)|(l('crk')<0)|(l('vent')<0)|(l('dK')<0)|(l('dSea')<0)]=4;k[dT<0]=1
Z.tofile('data/land.f32');k.tofile('data/surf.u8');json.dump(H,open('holes.json','w'));json.dump(dict(x0=-200,y0=-60,s=1,w=Z.shape[1],h=Z.shape[0]),open('data/land.json','w'))
