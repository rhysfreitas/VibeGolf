# The bakes packed for the game: assets/plates/roll_<place>_<eye>.webp + _z.png (the place with every ring dark), one
# picture an eye of the seven rings lit and one of them next (roll_<place>_lit|next_<eye>.webp + _z.png, tiles cut out
# with soft edges), the light a ball takes there, what it reflects, and roll.json with where every tile goes.
#   python3 pack.py [quick] [snow|pin|ham ...]
import os;os.environ.setdefault('OPENCV_IO_ENABLE_OPENEXR','1')
import cv2,json,math,numpy as np,sys
from post import layers
from paths import OUT,GAME
Q='quick' in sys.argv;B=OUT+('quick/' if Q else 'bake/');A=GAME+'assets/plates/';Y=.9144;MID=140*Y;FAR=2*MID
RINGS=[(0,MID),(-46,100),(44,96),(-44,FAR-96),(46,FAR-100),(-2,FAR-90),(2,90)];GROUPS=((1,2,5),(3,4,6),(0,));T17=math.tan(math.radians(17))
EYE={'wide':(4.5,math.radians(9.18),(-2.5*T17,2.5*T17,-T17,T17)),'screen':(0,0,(-.585*2560/1498,.585*2560/1498,-.7,.47))}
BLOOM={'snow':.55,'pin':.5,'ham':.12};NAME={'snow':'snow','pin':'pinball','ham':'hamster'}
def rd(n):im=cv2.imread(n+'.png',-1);return (im.astype(np.float32)/257 if im.dtype==np.uint16 else im.astype(np.float32))
def grade(c,p):
    b=np.clip(c-190,0,65);w=c.shape[1];f=lambda s:cv2.GaussianBlur(b,(0,0),s);c=c+(f(w/320)+.8*cv2.resize(cv2.GaussianBlur(cv2.resize(b,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),w/360),(w,c.shape[0])))*BLOOM[p];m=c.mean(2,keepdims=True);return np.clip(m+(c-m)*1.05,0,255)
def zpng(p,z,kind,step=8):
    d=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);st=np.where(z<12,1,step);d=np.minimum((d+st//2)//st*st,65535);cv2.imwrite(p,np.dstack([kind,d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
def proj(eye,x,d,y): # to shares of the eye's picture, y down
    back,pit,s=EYE[eye];D=d+back;h=y-1.651;f=D*math.cos(pit)-h*math.sin(pit);u=h*math.cos(pit)+D*math.sin(pit);return (x/f-s[0])/(s[1]-s[0]),1-(u/f-s[2])/(s[3]-s[2])
J=json.load(open(A+'roll.json')) if os.path.exists(A+'roll.json') else {}
for p in [a for a in sys.argv[1:] if a!='quick'] or ('snow','pin','ham'):
    M=json.load(open(B+p+'.json'));o=J.setdefault(NAME[p],{});n0=A+'roll_'+NAME[p]
    for eye in('wide','screen'):
        raw=rd(B+f'{p}_plate_{eye}')[...,:3];z,i=layers(B+f'{p}_plate_{eye}');base=grade(raw,p);cv2.imwrite(f'{n0}_{eye}.webp',base.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90]);zpng(f'{n0}_{eye}_z.png',z,np.where(np.isin(i,(6,8)),i,0));H,W=raw.shape[:2];w,h=int(W*.8),int(H*.8);small=cv2.resize(raw,(w,h),interpolation=cv2.INTER_AREA);bs=grade(small.copy(),p);e=o.setdefault(eye,{})
        for s in('lit','next'):
            tiles=[]
            for g,ks in enumerate(GROUPS):
                b=M[f'{s}{g}_{eye}'];im=rd(B+f'{p}_{s}{g}_{eye}')[...,:3];tz,ti=layers(B+f'{p}_{s}{g}_{eye}');th,tw=im.shape[:2];x0=round(b[0]*w);y1=round((1-b[2])*h);y0=y1-th;fm=cv2.GaussianBlur((ti==6).astype(np.float32),(0,0),.7)[...,None] if p=='snow' else 0
                if p=='snow':v=cv2.GaussianBlur(cv2.erode((ti==6).astype(np.uint8),np.ones((3,3))).astype(np.float32),(0,0),w/900)[...,None];im=im*(1-fm)+fm*(np.array([40,120,255],np.float32)*(1-v)+np.array([165,225,255],np.float32)*v)   # white-hot to the lens; a fire is yellow inside and orange at its edge
                full=small.copy();full[y0:y1,x0:x0+tw]=im[:,:w-x0];full=grade(full,p);zz=np.full((h,w),1e4,np.float32);zz[y0:y1,x0:x0+tw]=tz;kk=np.zeros((h,w),np.uint8);kk[y0:y1,x0:x0+tw]=np.where(ti==6,6,0)
                yy,xx=np.mgrid[y0:y1,x0:x0+tw];E=[]
                for k in ks:
                    P=np.array([proj(eye,RINGS[k][0]+27*math.cos(a),RINGS[k][1]+27*math.sin(a),-14+q) for a in np.arange(0,6.28,.2) for q in(0,8)]);E.append((P.min(0)*(w,h),P.max(0)*(w,h)))
                dd=np.stack([np.hypot((xx-(lo[0]+hi[0])/2)/(hi[0]-lo[0]),(yy-(lo[1]+hi[1])/2)/(hi[1]-lo[1])) for lo,hi in E])
                df=np.abs(cv2.GaussianBlur(full-bs,(0,0),w/900)).max(2);df=cv2.dilate(df,np.ones((3,3)));a=np.clip((df-(9 if p=='ham' else 5))/11,0,1);a=cv2.GaussianBlur(a,(0,0),w/1400)
                for j,k in enumerate(ks):
                    lo,hi=E[j];S_=lambda v:v*v*(3-2*v);u=S_(np.clip((1-2*np.abs(xx-(lo[0]+hi[0])/2)/(hi[0]-lo[0]))*2.6,0,1))*S_(np.clip((1-2*np.abs(yy-(lo[1]+hi[1])/2)/(hi[1]-lo[1]))*7,0,1));ot=[dd[m] for m in range(len(ks)) if m!=j];t=a[y0:y1,x0:x0+tw]*(np.clip((np.min(ot,0)-dd[j])*6,0,1) if ot else 1)*np.clip(u,0,1);ys,xs=np.where(t>.02)
                    if len(ys)<20:print('EMPTY',p,eye,s,k);continue
                    q=(ys.min()+y0,min(ys.max()+1+y0,h),xs.min()+x0,min(xs.max()+1+x0,w));c=full[q[0]:q[1],q[2]:q[3]];tiles.append((k,q,np.dstack([c,t[q[0]-y0:q[1]-y0,q[2]-x0:q[3]-x0]*255]),zz[q[0]:q[1],q[2]:q[3]],kk[q[0]:q[1],q[2]:q[3]]))
            tiles.sort(key=lambda t:-t[2].shape[0]);AW=2048 if not Q else 1024;cx=cy=rowh=2;pos=[]
            for t in tiles:
                hh,ww=t[2].shape[:2]
                if cx+ww+2>AW:cx=2;cy+=rowh+4;rowh=0
                pos.append((cx,cy));cx+=ww+4;rowh=max(rowh,hh)
            AH=(cy+rowh+2+3)//4*4;C=np.zeros((AH,AW,4),np.float32);Z=np.full((AH,AW),1e4,np.float32);K=np.zeros((AH,AW),np.uint8);R=[None]*7
            for (k,q,c,zt,kt),(x,y) in zip(tiles,pos):
                hh,ww=c.shape[:2];c=cv2.copyMakeBorder(c,1,1,1,1,cv2.BORDER_REPLICATE);C[y-1:y+hh+1,x-1:x+ww+1]=c;Z[y:y+hh,x:x+ww]=zt;K[y:y+hh,x:x+ww]=kt;R[k]=[round(v,6) for v in(q[2]/w,q[3]/w,1-q[1]/h,1-q[0]/h,x/AW,(x+ww)/AW,1-(y+hh)/AH,1-y/AH)]
            cv2.imwrite(f'{n0}_{s}_{eye}.webp',C.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90]);zpng(f'{n0}_{s}_{eye}_z.png',Z,K,16);e[s]=R
    li=rd(B+p+'_light_a')[...,:3];n=li.shape[0];yy,xx=np.mgrid[0:n,0:n];r=np.hypot(xx-n/2+.5,yy-n/2+.5)/(n/2);m=(r<.97).astype(np.float32);v=li*m[...,None];bl=cv2.GaussianBlur(v,(0,0),n/40)/np.maximum(cv2.GaussianBlur(m,(0,0),n/40),1e-3)[...,None];cv2.imwrite(n0+'_light.webp',cv2.resize(np.where(m[...,None]>0,.5*li+.5*bl,bl).clip(0,255).astype(np.uint8),(128,128),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,95])
    if os.path.exists(B+p+'_env_x.png'):cv2.imwrite(n0+'_env.webp',np.clip(rd(B+p+'_env_x')[...,:3],0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
    if p=='ham':
        S=256;C=np.zeros((8*S,16*S,4),np.uint8)
        for s in range(4):
            for y in range(32):f=rd(B+f'ham_run_{s}{y:02d}');C[(s*2+y//16)*S:(s*2+y//16+1)*S,(y%16)*S:(y%16+1)*S]=np.clip(cv2.resize(f,(S,S)),0,255)
        a=C[...,3:]/255.;w_=(a[...,0]>.6).astype(np.float32);n=cv2.GaussianBlur(C[...,:3]*w_[...,None],(0,0),3);d=cv2.GaussianBlur(w_,(0,0),3);C[...,:3]=np.where(a>.6,C[...,:3],np.clip(n/np.maximum(d,1e-3)[...,None],0,255)).astype(np.uint8);cv2.imwrite(n0+'_run.webp',C,[cv2.IMWRITE_WEBP_QUALITY,86])
        for q in('shell','wheel'):open(f'{n0}_{q}.bin','wb').write(open(OUT+f'bake/ham_{q}.bin','rb').read())
    print(p,sum(os.path.getsize(A+f) for f in os.listdir(A) if f.startswith('roll_'+NAME[p]))//1024,'KB')
json.dump(J,open(A+'roll.json','w'),separators=(',',':'))
