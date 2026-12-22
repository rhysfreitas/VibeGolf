# The rendered plates packed for the game: assets/plates/<place>_<eye>.webp (the picture), _z.png (R,G: log2 depth, 16
# bits; B: what it is, for the parts that move) and bay_lift_<eye>.webp (the hangar floor with the ships gone, over 4).
#   python3 pack.py [fountains|bay|fiesta ...]
import cv2,numpy as np,OpenEXR,os,sys
from tone import load,tone
HERE=os.path.dirname(os.path.abspath(__file__));O=HERE+'/out/';A=HERE+'/../../../../assets/plates/';os.makedirs(A,exist_ok=True)
def layers(n):
    ch={k:v.pixels for p in OpenEXR.File(n+'.exr').parts for k,v in p.channels.items()}
    z=[v for k,v in ch.items() if 'Depth' in k][0];i=[v for k,v in ch.items() if 'Index' in k or 'IndexMA' in k][0];return z,np.round(i).astype(np.uint8)
def save(n,rgb,z,kind,q=90,coarse=8):
    d=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32)
    st=np.where(z<12,1,coarse);d=np.minimum((d+st//2)//st*st,65535) # far depth in steps of 0.13% (cloud 0.5%): the file is a third of the size
    cv2.imwrite(A+n+'_z.png',np.dstack([kind,d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
    cv2.imwrite(A+n+'.webp',np.clip(rgb,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q]);print(n,rgb.shape[1],rgb.shape[0],os.path.getsize(A+n+'.webp')//1024,'KB +',os.path.getsize(A+n+'_z.png')//1024,'KB')
def mat(c,i,k,g): # the hitting mat (index 9) lifted a little: it is the one thing that has to read at a glance
    m=cv2.GaussianBlur(cv2.dilate((i==9).astype(np.float32),np.ones((5,5))),(0,0),1.2)[...,None];return c*(1-m)+255*np.clip(k*(c/255)**g,0,1)*m
def under(eye,z,W,H): # the picture's own lake, 4 m down, set deeper: one row of it far out spans metres, and the live lake lies over it
    T=np.tan(np.radians(25));P=np.arctan2(1.55,3.2)-np.arctan(.76*T) if eye=='wide' else 0;v=1-(np.arange(H)+.5)/H;t=(-T+2*T*v if eye=='wide' else -.7+1.17*v)[:,None]
    y=1.55+z*(t*np.cos(P)-np.sin(P));return np.where((np.abs(y+4)<.08)&(z>12),z*1.12,z)
want=sys.argv[1:] or ['fountains','bay','fiesta']
for eye,W,H in(('wide',2700,1080),('screen',2560,1498)):
    if 'fountains' in want and os.path.exists(O+f'fount_{eye}.exr'):
        z,i=layers(O+f'fount_{eye}');save(f'fountains_{eye}',mat(cv2.imread(O+f'fount_{eye}.png').astype(np.float32),i,1.25,.68),under(eye,z,W,H),np.where(i==9,0,i))
    if 'bay' in want and os.path.exists(O+f'bay_{eye}.exr'):
        z,i=layers(O+f'bay_{eye}');c=cv2.imread(O+f'bay_{eye}.png').astype(np.float32);save(f'bay_{eye}',c,z,np.where(i==9,0,i))
        e=O+f'bayno_{eye}.png'
        if os.path.exists(e):
            e=cv2.imread(e).astype(np.float32);s=cv2.resize(c,(e.shape[1],e.shape[0]),interpolation=cv2.INTER_AREA);L=lambda x:(cv2.GaussianBlur(x,(0,0),1.6)/255)**2.2+.0015
            cv2.imwrite(A+f'bay_lift_{eye}.webp',np.clip(L(e)/L(s)*.25*255,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
    if 'fiesta' in want and os.path.exists(O+f'deck_{eye}.exr') and os.path.exists(O+f'cloud_{eye}.bin'):
        im,zc=load(O+f'cloud_{eye}.bin',W,H);bg=tone(cv2.bilateralFilter(im,7,.10,2.0),.64);g=bg.mean(2,keepdims=True);bg=255*np.clip(g+(bg-g)*1.22,0,1)[...,::-1]
        d=cv2.imread(O+f'deck_{eye}.png',-1).astype(np.float32);a=d[...,3:]/255;z,i=layers(O+f'deck_{eye}');rgb=np.where(a>.99,d[...,:3],d[...,:3]*a+bg*(1-a))
        # cloud has no surface: near cloud sits deeper than its first wisp, so a balloon close by isn't cut by it
        save(f'fiesta_{eye}',mat(rgb,np.where(a[...,0]>.5,i,0),1.3,.76),np.where(a[...,0]>.5,z,np.where(zc<400,zc*1.6,zc)),np.zeros_like(i),coarse=32)
