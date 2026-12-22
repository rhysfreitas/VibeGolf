# The renders finished (haze by distance, film tone) and packed for the game: assets/plates/ts_<scene>_<eye>.webp (the
# picture) and _z.png (R, G: log2 of the depth in metres, 16 bits; B: what it is, for the parts that move: 1 falling
# water, 3 running water).   python3 pack.py [gk|wf|dm] [wide|screen]      (python3 pack.py look out/x gk: just look)
import OpenEXR,numpy as np,cv2,sys,os
HERE=os.path.dirname(os.path.abspath(__file__))+'/';A=HERE+'../../../assets/plates/'
NAME={'gk':'greenkeeper','wf':'wildfire','dm':'dam'};BALL={'gk':.86,'wf':.88,'dm':.88}
# haze: how far it takes to thicken (m), its colour (linear), how high it reaches (m), its most, where it begins; the sky's own distance; then exposure, colour, contrast, glow. trouble-scene.js `LOOK` hazes the live parts the same way
LOOK={'gk':(1500,(.62,.76,.93),260,.9,60,2600,.85,1.12,1.05,.06),'wf':(640,(.86,.60,.37),210,.88,70,3000,.85,1.10,1.06,.10),'dm':(3000,(.50,.68,.95),420,.85,90,1800,.66,1.12,1.05,.06)}
def layers(p):
    ch={k:v.pixels for q in OpenEXR.File(p+'.exr').parts for k,v in q.channels.items()};c=[v for k,v in ch.items() if 'Combined' in k]
    c=c[0][...,:3] if len(c)==1 else np.dstack([[v for k,v in ch.items() if k.endswith('Combined.'+q)][0] for q in 'RGB']);one=lambda n:next(v if v.ndim==2 else v[...,0] for k,v in ch.items() if n in k)
    return c.astype(np.float32),np.minimum(one('Depth').astype(np.float32),2e4),np.round(one('Index')).astype(np.uint8)
def raysy(W,H,eye,ballat): # how far each pixel's ray climbs a metre of depth
    v=1-(np.arange(H)+.5)/H
    if eye=='screen':y=-.7+1.17*v
    else:t=np.tan(np.radians(23));p=np.arctan2(1.6,4.5)-np.arctan((2*ballat-1)*t);y=(2*v-1)*t*np.cos(p)-np.sin(p)
    return np.repeat(y[:,None],W,1).astype(np.float32)
def haze(c,z,y,L,col,top,k,start):
    Y=1.6+y*z;dy=np.where(np.abs(Y-1.6)<.5,.5,Y-1.6);dens=np.clip(np.exp(-1.6/top)*(1-np.exp(-dy/top))*top/dy,0,3);a=((1-np.exp(-np.maximum(z-start,0)/L*dens))*k)[...,None];return c*(1-a)+np.array(col,np.float32)*a
def aces(x):x=np.maximum(x,0);y=np.clip((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1);return np.where(y<.0031,12.92*y,1.055*y**(1/2.4)-.055)
def grade(y,sat,con):g=y.mean(-1,keepdims=True);return np.clip((np.clip(g+(y-g)*sat,0,1)-.5)*con+.5,0,1)
def finish(s,c,z,y):
    L,col,top,k,st,far,ex,sat,con,gl=LOOK[s];c=haze(c,np.where(z>1.5e4,far,z),y,L,col,top,k,st);b=cv2.GaussianBlur(np.minimum(c,8).astype(np.float32),(0,0),c.shape[0]/51);return (grade(aces((c*(1-gl)+b*gl)*ex),sat,con)[...,::-1]*255).astype(np.uint8)
def tone(s,c):ex,sat,con=LOOK[s][6:9];return grade(aces(c*ex),sat,con) # for the live parts' baked light
if __name__=='__main__':
    if sys.argv[1:2]==['look']:c,z,i=layers(sys.argv[2]);H,W=z.shape;cv2.imwrite(sys.argv[2]+'.jpg',finish(sys.argv[3],c,z,raysy(W,H,'screen' if 'screen' in sys.argv else 'wide',BALL[sys.argv[3]])),[1,93]);sys.exit()
    for s in [a for a in sys.argv[1:] if a in NAME] or NAME:
        for e in [a for a in sys.argv[1:] if a in('wide','screen')] or ('wide','screen'):
            c,z,i=layers(HERE+f'out/{s}_{e}');H,W=z.shape;n=f'ts_{NAME[s]}_{e}';d=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);t=np.where(z<60,1,4);d=np.minimum((d+t//2)//t*t,65535)
            cv2.imwrite(A+n+'_z.png',np.dstack([np.where(i==9,0,i),d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9]);cv2.imwrite(A+n+'.webp',finish(s,c,z,raysy(W,H,e,BALL[s])),[cv2.IMWRITE_WEBP_QUALITY,90]);print(n,W,H,os.path.getsize(A+n+'.webp')//1024,'KB +',os.path.getsize(A+n+'_z.png')//1024,'KB')
