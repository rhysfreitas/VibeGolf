# A render finished (haze by distance, bloom, film) and packed with its depth for the game: assets/plates/gh_<place>_<eye>.webp + _z.png
#   python3 pack.py street|farm [wide|screen] [look]      look: only out/<place>_<eye>.jpg
import OpenEXR,numpy as np,cv2,sys,os
from paths import OUT,REPO
LOOK={'street':dict(L=1500,col=(.30,.26,.40),k=.8,start=80,ex=1.15,sat=1.1,con=1.08,glow=.10,wide=.06),'farm':dict(L=1700,col=(.80,.66,.50),k=.62,start=90,ex=.9,sat=1.1,con=1.08,glow=.05,wide=.04)}
def layers(p):
    ch={k:v.pixels for q in OpenEXR.File(p).parts for k,v in q.channels.items()};c=[v for k,v in ch.items() if 'Combined' in k]
    c=c[0] if len(c)==1 and c[0].ndim==3 else np.dstack([[v for k,v in ch.items() if k.endswith('Combined.'+q)][0] for q in 'RGBA']);one=lambda n:next(v if v.ndim==2 else v[...,0] for k,v in ch.items() if n in k)
    return c.astype(np.float32),np.minimum(one('Depth').astype(np.float32),3e4),np.round(one('Index')).astype(np.uint8)
def aces(x):x=np.maximum(x,0);y=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1);return np.where(y<.0031,12.92*y,1.055*np.maximum(y,1e-6)**(1/2.4)-.055)
def tone(c,ex=1,sat=1.05,con=1.05,**_):y=aces(c*ex);m=y.mean(2,keepdims=True);y=np.clip(m+(y-m)*sat,0,1);return np.clip((y-.5)*con+.5,0,1)
def finish(c,z,L=2500,col=(.5,.5,.6),k=.8,start=60,ex=1,glow=.08,wide=.05,thr=1.2,**kw):
    a=((1-np.exp(-np.maximum(np.where(z>2e4,0,z)-start,0)/L))*k);a=cv2.medianBlur(a.astype(np.float32),5)[...,None];c=c*(1-a)+np.array(col,np.float32)*a;H,W=z.shape;u=H*16/9;q=cv2.resize(c,(W//4,H//4),interpolation=cv2.INTER_AREA);hi=np.maximum(0,np.minimum(q,14)-thr/ex)
    g=cv2.GaussianBlur(hi,(0,0),u/1100)*glow*3+cv2.GaussianBlur(hi,(0,0),u/260)*glow*1.6+cv2.GaussianBlur(hi,(0,0),u/60)*wide;c=c+cv2.resize(g,(W,H),interpolation=cv2.INTER_LINEAR);return tone(c,ex,**kw)
def zpng(p,z,kind,step=8):d=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);st=np.where(z<12,1,step);d=np.minimum((d+st//2)//st*st,65535);cv2.imwrite(p,np.dstack([kind,d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
if __name__=='__main__':
    # material 9 is the mat you hit from: lifted, or by this light it reads as a hole
    for s in [a for a in sys.argv[1:] if a in LOOK] or LOOK:
        for e in [a for a in sys.argv[1:] if a in('wide','screen')] or('wide','screen'):
            c,z,i=layers(OUT+f'{s}_{e}.exr');c[i==9]*={'street':2.6,'farm':1.3}[s];im=(finish(c[...,:3],z,**LOOK[s])[...,::-1]*255+.5).astype(np.uint8);cv2.imwrite(OUT+f'{s}_{e}.jpg',im,[1,93])
            if 'look' in sys.argv:continue
            n=REPO+f'assets/plates/gh_{s}_{e}';cv2.imwrite(n+'.webp',im,[cv2.IMWRITE_WEBP_QUALITY,90]);zpng(n+'_z.png',z,np.where(np.isin(i,(2,4,6,8,10)),i,0));print(s,e,os.path.getsize(n+'.webp')//1024,'+',os.path.getsize(n+'_z.png')//1024,'KB')
