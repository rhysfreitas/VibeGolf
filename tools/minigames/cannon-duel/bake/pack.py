# The bakes packed for the game: assets/plates/duel_<place>_<eye>.webp + _z.png (the place), duel_<place>_lift_<eye>.webp
# (your deck with your own things gone, over 4), and assets/plates/duel/<place>_<part>_<eye>.* with <place>.json.
#   python3 pack.py [forts|pirate|space ...]
import cv2,json,numpy as np,os,sys
from post import layers,air,grade
from paths import OUT,GAME
B=OUT+'bake/';A=GAME+'assets/plates/';os.makedirs(A+'duel',exist_ok=True)
WD,HT={'wide':2700,'screen':2560},{'wide':1080,'screen':1498}
def zpng(p,z,kind,step=8):
    d=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);st=np.where(z<12,1,step);d=np.minimum((d+st//2)//st*st,65535);cv2.imwrite(p,np.dstack([kind,d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
def mat(c,i,k=1.3,g=.70):m=cv2.GaussianBlur(cv2.dilate((i==9).astype(np.float32),np.ones((5,5))),(0,0),1.2)[...,None];return c*(1-m)+255*np.clip(k*(c/255)**g,0,1)*m
def bleed(c,a): # the outline's own colour carried out past it, so no dark or pale rim shows when it is laid over the place
    c=c.astype(np.float32);w=(a>.6).astype(np.float32);n=c*w[...,None];out=np.where((a>.6)[...,None],c,0);done=a>.6
    for s in(1.2,3,9,30):
        bn=cv2.GaussianBlur(n,(0,0),s);bw=cv2.GaussianBlur(w,(0,0),s);k=(~done)&(bw>1e-3);out[k]=(bn[k]/bw[k][:,None]);done|=k
    return out
def fillz(z,a): # and its depth
    v=np.where(a>.35,z,1e9).astype(np.float32);o=v
    for _ in range(7):e=cv2.erode(o,np.ones((3,3)));o=np.where(o>1e8,e,o)
    return np.where(o>1e8,np.median(z[a>.5]) if (a>.5).any() else 100,o)
for p in sys.argv[1:] or ('forts','pirate','space'):
    M=json.load(open(B+p+'.json'));out={}
    for eye in('wide','screen'):
        n=B+f'{p}_{eye}'
        if os.path.exists(n+'.exr'):
            z,i=layers(n);c=air(mat(cv2.imread(n+'.png')[...,:3].astype(np.float32),i),z,p);b=cv2.GaussianBlur(np.clip(c-215,0,40),(0,0),30);c=np.clip(grade(c+b,p),0,255);cv2.imwrite(A+f'duel_{p}_{eye}.webp',c.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90]);zpng(A+f'duel_{p}_{eye}_z.png',z,np.where(np.isin(i,(2,4)),i,0))
            if os.path.exists(n+'_no.png'):
                e=cv2.imread(n+'_no.png')[...,:3].astype(np.float32);s=cv2.resize(cv2.imread(n+'.png')[...,:3].astype(np.float32),(e.shape[1],e.shape[0]),interpolation=cv2.INTER_AREA);L=lambda x:(cv2.GaussianBlur(x,(0,0),2.6)/255)**2.2+.006;cv2.imwrite(A+f'duel_{p}_lift_{eye}.webp',np.clip(L(e)/L(s)*.25*255,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,95])
    for k,es in M['layers'].items():
        for eye,b in es.items():
            n=B+f'{p}_{k}_{eye}';im=cv2.imread(n+'.png',-1)
            if im is None:continue
            z,i=layers(n);a=im[...,3].astype(np.float32)/255;H,W=a.shape;ys,xs=np.where(a>.02)
            if len(ys)<60:continue
            y0,y1,x0,x1=max(ys.min()-3,0),min(ys.max()+4,H),max(xs.min()-3,0),min(xs.max()+4,W);bx=[b[0]+(b[1]-b[0])*x0/W,b[0]+(b[1]-b[0])*x1/W,b[2]+(b[3]-b[2])*(1-y1/H),b[2]+(b[3]-b[2])*(1-y0/H)];c,a,z,i=im[y0:y1,x0:x1,:3],a[y0:y1,x0:x1],z[y0:y1,x0:x1],i[y0:y1,x0:x1]
            z=fillz(z,a);c=grade(air(bleed(c,a),z,p),p);f=A+f'duel/{p}_{k}_{eye}';cv2.imwrite(f+'.webp',np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88]);zpng(f+'_z.png',z,np.where(np.isin(i,(4,6)),i,0),16);out.setdefault(k,{})[eye]=dict(box=[round(float(q),6) for q in bx],d=round(float(np.median(z[a>.5])),3))
            if k[0]=='m' and k[1].isdigit() or k=='lanterns':out[k]['near']=1
            elif k[:2]!='m' :out[k][eye]['mip']=1
    M['layers']=out;json.dump(M,open(A+f'duel/{p}.json','w'),separators=(',',':'));print(p,len(out),sum(os.path.getsize(A+'duel/'+f) for f in os.listdir(A+'duel') if f.startswith(p))//1024,'KB of parts',sum(os.path.getsize(A+f) for f in os.listdir(A) if f.startswith('duel_'+p))//1024,'KB of place')
