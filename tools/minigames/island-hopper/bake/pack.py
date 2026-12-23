# The bakes packed for the game: haze, glow and film, then assets/plates/ih_<place>_<eye>.webp and _z.png (depth; blue: 8 is
# the pond's water). The haze and film here are what the live leaves and mushrooms use too (src/minigames/scenes/hop-plates.js
# `AIR`): change them together. python3 pack.py lotus|glow wide|screen bakename [draft.png]
import sys,numpy as np,cv2
from paths import OUT,GAME
from air import AIR,film
p,eye,n=sys.argv[1:4];P=AIR[p];a=np.load(OUT+n+'.npz');c,z,m=a['c'],np.minimum(a['z'],9e3),a['m'];H,W=z.shape;al=np.clip(c[...,3:],0,1)
T=np.tan(np.radians(25));sp=(-2.5*T,2.5*T,-T,T) if eye=='wide' else(-.585*2560/1498,.585*2560/1498,-.7,.47);q=np.radians(16.43) if eye=='wide' else 0
X=sp[0]+(np.arange(W)+.5)/W*(sp[1]-sp[0]);Y=sp[3]-(np.arange(H)+.5)/H*(sp[3]-sp[2]);DX,DY=np.meshgrid(X,Y);ry=DY*np.cos(q)-np.sin(q);rf=np.cos(q)+DY*np.sin(q)
R=np.stack([DX,ry,rf],-1);Rn=R/np.linalg.norm(R,axis=-1,keepdims=True);s=np.array(P['sun'],float);s/=np.linalg.norm(s);d=np.clip((Rn*s).sum(-1),0,1)[...,None];g=np.array(P['sg'])*(.55*d**8+.45*d**60);disc=np.array(P['sg'])*P['disc']*d**900
e=np.clip(Rn[...,1:2],0,1)**.55;sky=np.array(P['hz'])*(1-e)+np.array(P['up'])*e+g+disc;hgt=4.25135+ry*z
k=np.maximum(z*rf-P['d0'],0)/P['L']*(1+P['low']*2*np.exp(-np.maximum(hgt-P['h0'],0)/P['hh']));f=(1-np.exp(-k-(np.clip((z-850)/300,0,2.6) if p=='lotus' else 0)))[...,None] # the pond's far bank goes back into the morning
f=np.minimum(f,.97);far=np.clip((z-850)/400,0,1)[...,None] if p=='lotus' else 0;fog=(np.array(P['hz'])+g*.8)*(1-far)+sky*far;o=c[...,:3]*(1-f)+fog*f*al+sky*(1-al);img=film(o,P['ex'],P['bl'],1.1)
if len(sys.argv)>4:cv2.imwrite(OUT+sys.argv[4],img)
else:
    B=GAME+f'assets/plates/ih_{p}_{eye}';cv2.imwrite(B+'.webp',img,[cv2.IMWRITE_WEBP_QUALITY,90]);z=np.where(al[...,0]>.5,z,9e3);u=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);u=np.minimum((u+8)//16*16,65535);cv2.imwrite(B+'_z.png',np.dstack([np.where(m==8,8,0),u&255,u>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
    import os;print(p,eye,os.path.getsize(B+'.webp')//1024,os.path.getsize(B+'_z.png')//1024,'KB')
