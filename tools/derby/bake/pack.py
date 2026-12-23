# The bakes packed for the game: assets/plates/pf_<place>_<eye>.webp + _z.png (the place), and assets/plates/derby/: each
# part <place>_<part>_wide.webp + _z.png with <place>.json, the horses' strip, the pads' light and the drums' concrete.
#   python3 pack.py [derby|clown|rocket ...] [plate|parts]
import OpenEXR,cv2,json,numpy as np,os,sys
from paths import OUT,REPO,TEX
B=OUT+'bake/';A=REPO+'assets/plates/';D=A+'derby/';os.makedirs(D,exist_ok=True)
CAM={'derby':(46,.975),'clown':(56,.953),'rocket':(52,.93)}
HZ=((.93,.66,.47),520,60,.62,90) # Lift-off's morning haze: its colour, how far it takes to thicken, where it begins, its most, how high it reaches (derby-rocket.js HAZE)
def layers(p):
    ch={k:v.pixels for q in OpenEXR.File(p+'.exr').parts for k,v in q.channels.items()};one=lambda n:next(v if v.ndim==2 else v[...,0] for k,v in ch.items() if n in k);return np.minimum(one('Depth').astype(np.float32),2e4),np.round(one('Index')).astype(np.uint8)
def climb(s,eye,H,b=(0,1)): # how far each row's ray climbs a metre of depth
    v=b[1]-(np.arange(H)+.5)/H*(b[1]-b[0])
    if eye=='screen':return (-.7+1.17*v)[:,None]
    f,k=CAM[s];t=np.tan(np.radians(f/2));p=np.arctan2(1.6,5.2)-np.arctan((2*k-1)*t);return ((2*v-1)*t*np.cos(p)-np.sin(p))[:,None]
def air(s,c,z,y):
    if s!='rocket':return c
    q,L,st,k,top=HZ;zz=np.minimum(z,2600);a=((1-np.exp(-np.maximum(zz-st,0)/L))*k*np.clip(np.exp(-np.maximum(1.6+y*zz+14,0)/top),0,1))[...,None];return c*(1-a)+255*np.array(q[::-1],np.float32)*a
def bloom(s,c):g={'derby':.30,'clown':.26,'rocket':.62}[s];H=c.shape[0];b=np.clip(c-(184 if s=='rocket' else 215),0,255);return c+g*sum(cv2.GaussianBlur(b,(0,0),q*H/650) for q in(3,12,45))
def zpng(p,z,kind,step=8):d=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);st=np.where(z<12,1,step);d=np.minimum((d+st//2)//st*st,65535);cv2.imwrite(p,np.dstack([kind,d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
def bleed(c,a): # the outline's own colour carried out past it, so no dark rim shows
    c=c.astype(np.float32);w=(a>.6).astype(np.float32);n=c*w[...,None];out=np.where((a>.6)[...,None],c,0);done=a>.6
    for s in(1.2,3,9,30):
        bn=cv2.GaussianBlur(n,(0,0),s);bw=cv2.GaussianBlur(w,(0,0),s);k=(~done)&(bw>1e-3);out[k]=(bn[k]/bw[k][:,None]);done|=k
    return out
def fillz(z,a):
    v=np.where(a>.35,z,1e9).astype(np.float32);o=v
    for _ in range(7):e=cv2.erode(o,np.ones((3,3)));o=np.where(o>1e8,e,o)
    return np.where(o>1e8,np.median(z[a>.5]),o)
Q=lambda q:[cv2.IMWRITE_WEBP_QUALITY,q]
def plate(s):
    for e in('wide','screen'):
        n=B+f'{s}_{e}'
        if not os.path.exists(n+'.exr'):print('no',n);continue
        z,i=layers(n);c=cv2.imread(n+'.png')[...,:3].astype(np.float32);c=bloom(s,air(s,c,z,climb(s,e,len(z))));cv2.imwrite(A+f'pf_{s}_{e}.webp',np.clip(c,0,255).astype(np.uint8),Q(90));zpng(A+f'pf_{s}_{e}_z.png',z,np.where(np.isin(i,(2,4,8)),i,0));print(s,e,os.path.getsize(A+f'pf_{s}_{e}.webp')//1024,'+',os.path.getsize(A+f'pf_{s}_{e}_z.png')//1024,'KB')
def parts(s):
    M=json.load(open(B+s+'.json'));out={}
    for k,b in M.items():
        if k[:2] in('h_','pl'):continue
        im=cv2.imread(B+f'{s}_{k}.png',-1);z,i=layers(B+f'{s}_{k}');a=im[...,3].astype(np.float32)/255;H,W=a.shape;ys,xs=np.where(a>.02);y0,y1,x0,x1=max(ys.min()-3,0),min(ys.max()+4,H),max(xs.min()-3,0),min(xs.max()+4,W);bx=[b[0]+(b[1]-b[0])*x0/W,b[0]+(b[1]-b[0])*x1/W,b[2]+(b[3]-b[2])*(1-y1/H),b[2]+(b[3]-b[2])*(1-y0/H)];c,a,z=im[y0:y1,x0:x1,:3],a[y0:y1,x0:x1],z[y0:y1,x0:x1];z=fillz(z,a);c=air(s,bleed(c,a),z,climb(s,'wide',len(z),bx[2:]));f=D+f'{s}_{k}_wide';cv2.imwrite(f+'.webp',np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8),Q(88));zpng(f+'_z.png',z,0*z,16);out[k]={'wide':dict(box=[round(float(q),6) for q in bx],d=round(float(np.median(z[a>.5])),3),mip=1)}
    json.dump(dict(layers=out),open(D+s+'.json','w'),separators=(',',':'))
    if s=='derby': # eight frames across, four lanes up (lane 1 on top); a cell is 18 m by 10, its foot 1 m over the slot's (derby-toy.js)
        cw,chh=320,178;S=np.zeros((4*chh,8*cw,4),np.uint8)
        for f in range(8):
            im=cv2.imread(B+f'derby_h_{f}.png',-1);a=im[...,3]/255.;im=np.dstack([bleed(im[...,:3],a),im[...,3:].astype(np.float32)]);H,W=im.shape[:2]
            for i in range(4):y0=1-((3-i)*10+12)/42;m=cv2.warpAffine(im,np.float32([[cw/W,0,0],[0,chh/(H*10/42),-y0*H*chh/(H*10/42)]]),(cw,chh),flags=cv2.INTER_AREA);m[-1:]=0;m[:1]=0;S[i*chh:(i+1)*chh,f*cw:(f+1)*cw]=np.clip(m,0,255)
        cv2.imwrite(D+'derby_horses.webp',S,Q(92))
    if s=='rocket':
        P=[]
        for k in range(3):im=cv2.imread(B+f'padlit{k}.png',-1);P.append(cv2.resize(np.clip(bleed(im[...,:3],im[...,3]/255.),0,255).astype(np.uint8),(512,512),interpolation=cv2.INTER_AREA))
        cv2.imwrite(D+'rocket_pads.webp',np.hstack(P),Q(90));cv2.imwrite(D+'rocket_drum.webp',cv2.resize(cv2.imread(TEX+'concrete_floor_worn_001_d.jpg'),(512,512),interpolation=cv2.INTER_AREA),Q(85))
    print(s,len(out),'parts',sum(os.path.getsize(D+f) for f in os.listdir(D) if f.startswith(s))//1024,'KB')
for s in [a for a in sys.argv[1:] if a in CAM] or CAM:
    if 'plate' not in sys.argv:parts(s)
    if 'parts' not in sys.argv:plate(s)
