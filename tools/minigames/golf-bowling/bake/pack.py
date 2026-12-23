# the bakes packed for the game, into assets/plates/bowling/: <scene>_wide|_screen the tee's two eyes with the 110 yd deck,
# _wide_<lane>|_screen_<lane> what is different for another lane, laid over; _close_<lane> from in front of the pins; each with
# _z.png (R, G depth; B what stirs: 4 a warning light, 7 lamps that chase, 8 a tube that flickers, 9 lamps that twinkle);
# _floor_<lane> the lane from straight above, for the glide;
# film.png the film the pictures were put on, for what is live; <scene>.json the light among the pins, lane by lane.
#   python3 pack.py [room|neon ...]
import os,sys,json,gzip,math,numpy as np,cv2,OpenEXR
from eyes import *
from paths import OUT,REPO
A=REPO+'assets/plates/bowling/';B=OUT+os.environ.get('FROM','bake')+'/';os.makedirs(A,exist_ok=True);LANES=(85,110,130,150)
def layers(p):
    ch={k:v.pixels for q in OpenEXR.File(p+'.exr').parts for k,v in q.channels.items()};g=lambda s:[v for k,v in ch.items() if s in k]
    c=g('Combined');c=c[0][...,:3] if len(c)==1 else np.dstack([[v for k,v in ch.items() if k.endswith('Combined.'+q)][0] for q in 'RGB']);z=g('Depth')[0];z=z if z.ndim==2 else z[...,0];i=g('IndexMA') or g('Material Index');i=i[0] if i else np.zeros(z.shape);i=i if i.ndim==2 else i[...,0];return c.astype(np.float32),np.minimum(z.astype(np.float32),2.5e4),i
# ---------- the film: Blender's AgX, medium high contrast, read off Blender itself as a cube
NL=32;ENC=lambda x:np.log2(1+np.maximum(x,0)*512)/math.log2(1+32*512)
def film():
    p=A+'film.png'
    if not os.path.exists(p):
        import bpy
        bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';v=(2**(np.arange(NL)/(NL-1)*math.log2(1+32*512))-1)/512
        b,g,r=np.meshgrid(v,v,v,indexing='ij');a=np.stack([r,g,b,np.ones_like(r)],-1).transpose(1,0,2,3).reshape(NL,NL*NL,4).astype(np.float32);im=bpy.data.images.new('l',NL*NL,NL,float_buffer=True,alpha=False);im.colorspace_settings.name='Linear Rec.709';im.pixels.foreach_set(a[::-1].ravel());s=sc.render.image_settings;s.file_format='PNG';s.color_mode='RGB';s.color_depth='8';s.compression=100;im.save_render(p,scene=sc)
    return cv2.imread(p)[...,::-1].astype(np.float32)/255 # rows: green; columns: blue then red
def develop(c,F):
    from scipy.ndimage import map_coordinates
    q=np.clip(ENC(c),0,1)*(NL-1);cube=F.reshape(NL,NL,NL,3);H,W=c.shape[:2];return np.dstack([map_coordinates(cube[...,k],[q[...,1].ravel(),q[...,2].ravel(),q[...,0].ravel()],order=1).reshape(H,W) for k in range(3)]).astype(np.float32)
def rays(e,L,W,H):
    at,pt,(x,y0,y1),_=eye(e,L);U,V=np.meshgrid(-x+(np.arange(W)+.5)/W*2*x,y1-(np.arange(H)+.5)/H*(y1-y0));return np.array(at,np.float32),np.stack([U,math.cos(pt)+V*math.sin(pt),-math.sin(pt)+V*math.cos(pt)],-1).astype(np.float32)
def ss(a,b,t):t=np.clip((t-a)/(b-a),0,1);return t*t*(3-2*t)
def bloom(im,sig,ks,cut=.80,fn=None):
    H,W=im.shape[:2];b=np.clip(im-cut,0,1) if fn is None else fn(im);b=cv2.resize(b,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA);return cv2.resize(sum(cv2.GaussianBlur(b,(0,0),s*W/5120)*k for s,k in zip(sig,ks)),(W,H))
def contrast(im,k):im=np.clip(im,0,1);return im*im*(3-2*im)*k+im*(1-k)
# ---------- the toy room: the sun in the dusty air, the soft far wall, the lens
SUN=np.array((-66,18,44.));SUN/=np.linalg.norm(SUN);AIR=np.array((.98,.83,.62),np.float32)*.78
def room(im,z,e,L):
    H,W=z.shape;h,w=H//4,W//4;P,R=rays(e,L,w,h);zz=np.minimum(cv2.resize(z,(w,h),interpolation=cv2.INTER_NEAREST),240);acc=np.zeros((h,w));N=110;J=np.random.default_rng(1).random((h,w))
    for i in range(N):
        s=(i+J)/N*zz;q=P+R*s[...,None];k=(q[...,0]+66)/(-SUN[0]);wd=q[...,1]+SUN[1]*k;wz=q[...,2]+SUN[2]*k;lit=0
        for a,b in((44,82),(104,142)):m=(a+b)/2;f=ss(a-.4,a+1.2,wd)*(1-ss(b-1.2,b+.4,wd))*ss(26,27.4,wz)*(1-ss(60.6,62,wz));lit=lit+f*ss(.2,1.1,np.minimum(np.abs(wd-m),np.abs(wz-44)))
        acc+=lit*(.75+.25*np.sin(q[...,0]*.11+q[...,2]*.17+np.sin(q[...,1]*.07)*2))*zz/N
    sh=cv2.resize(1-np.exp(-cv2.GaussianBlur(acc.astype(np.float32),(0,0),1.6)/210.),(W,H),interpolation=cv2.INTER_CUBIC)
    wall=P_far(z,e,L)
    for s,t in((.8,WALLD[0]),(1.6,WALLD[1])):
        far=(wall>t).astype(np.float32);k=s*W/1600;num=cv2.GaussianBlur(im*far[...,None],(0,0),k);den=cv2.GaussianBlur(far,(0,0),k)[...,None];im=np.where(far[...,None]>0,num/np.maximum(den,1e-3),im)
    im=im*(1-.45*sh[...,None])+sh[...,None]*AIR;im=im+bloom(im,(5,14,40),(.45,.45,.45));return contrast(im,.18)
WALLD=(176,196)
def P_far(z,e,L):H,W=z.shape;at,R=rays(e,L,W,H);return at[1]+R[...,1]*z # how far down the room a pixel is
# ---------- the neon street: damp air, stars, the glow
def neon(im,z,e,L):
    H,W=z.shape;sky=z>4500;a=np.clip(1-np.exp(-np.clip(z-60,0,1e4)/900),0,1)*.55;a[sky]=0;im=im*(1-a[...,None])+np.array((.30,.20,.34),np.float32)*a[...,None]*.8;im=im.copy();at,pt,(x,y0,y1),_=eye(e,L);r=np.random.default_rng(3);lum=im.mean(-1)
    for _ in range(900):
        az,el,b=r.uniform(-.9,.9),r.uniform(.12,.95),r.uniform(.15,.75)**1.6;s=r.uniform(.4,.9);d=np.array((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)));f=d[1]*math.cos(pt)-d[2]*math.sin(pt);u,v=d[0]/f,(d[2]*math.cos(pt)+d[1]*math.sin(pt))/f;px,py=int((u+x)/2/x*W),int((y1-v)/(y1-y0)*H)
        if 3<px<W-3 and 3<py<H-3 and sky[py-2:py+3,px-2:px+3].all():b*=np.clip(1.2-lum[py,px]*2.2,0,1);cv2.circle(im,(px*16,py*16),int(16*s*1.3),tuple(float(q) for q in np.clip(im[py,px]+b,0,1)),-1,cv2.LINE_AA,4)
    g=bloom(im,(6,18,55,150),[k*(1+s/30) for s,k in((6,.30),(18,.30),(55,.34),(150,.26))],fn=lambda i:i*(np.clip((i.max(-1)-.62)/.3,0,1)*(.45+i.max(-1)-i.min(-1)))[...,None]);return contrast(1-(1-np.clip(im,0,1))*np.exp(-g*.80),.20)
POST=dict(room=room,neon=neon)
def zpng(p,z,kind,step=8):d=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);st=np.where(z<12,1,step);d=np.minimum((d+st//2)//st*st,65535);cv2.imwrite(p,np.dstack([kind,d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
def out(n,im,z,i,q=88):cv2.imwrite(A+n+'.webp',(np.clip(im,0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q]);zpng(A+n+'_z.png',z,np.where(np.isin(i,(4,7,8,9)),i,0))
def light(S,l): # the view all round from among the pins: small, as half floats, and its diffuse light as nine numbers a colour
    c=np.minimum(layers(B+f'{S}_{l}_probe')[0],30);h,w=c.shape[:2];th=((np.arange(w)+.5)/w-.5)*2*np.pi;ph=(.5-(np.arange(h)+.5)/h)*np.pi;T,P=np.meshgrid(th,ph);d=np.stack([np.sin(T)*np.cos(P),np.sin(P),-np.cos(T)*np.cos(P)],-1);dw=np.cos(P)*(np.pi/h)*(2*np.pi/w);x,y,z=d[...,0],d[...,1],d[...,2]
    Y=[.282095+0*x,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)];K=[1]+[2/3]*3+[1/4]*5;s=cv2.resize(c,(128,64),interpolation=cv2.INTER_AREA);open(A+f'{S}_{l}_env.bin','wb').write(gzip.compress(s.astype('<f2').tobytes(),9))
    return [[round(float((c[...,k]*y_*dw).sum()*k_),5) for k in range(3)] for y_,k_ in zip(Y,K)]
if __name__=='__main__':
    F=film()
    for S in [a for a in sys.argv[1:] if a in POST] or('room','neon'):
        J={'light':{},'patch':{}};base={}
        for l in(110,85,130,150):
            if os.path.exists(B+f'{S}_{l}_probe.exr'):J['light'][l]=light(S,l)
            for e in('wide','screen','close'):
                p=B+f'{S}_{l}_{e}'
                if not os.path.exists(p+'.exr'):print('no',S,l,e);continue
                c,z,i=layers(p);H,W=z.shape
                if e!='close':
                    if l==110:base[e]=(c,z,i)
                    else:
                        a=rect(e,S);x0,x1,y0,y1=math.ceil(a[0]*W)+2,math.floor(a[1]*W)-2,math.ceil((1-a[3])*H)+2,math.floor((1-a[2])*H)-2;q=[v.copy() for v in base[e]]
                        for b_,n_ in zip(q,(c,z,i)):b_[y0:y1,x0:x1]=n_[y0:y1,x0:x1]
                        c,z,i=q
                im=POST[S](develop(c,F),z,e,l*YD)
                if e=='close':out(f'{S}_close_{l}',im,z,i)
                elif l==110:out(f'{S}_{e}',im,z,i)
                else:out(f'{S}_{e}_{l}',im[y0:y1,x0:x1],z[y0:y1,x0:x1],i[y0:y1,x0:x1]);J['patch'][f'{e}_{l}']=[round(v,6) for v in(x0/W,1-y1/H,x1/W,1-y0/H)]
                print('PACKED',S,l,e,flush=True)
            p=B+f'{S}_{l}_floor'
            if os.path.exists(p+'.exr'):cv2.imwrite(A+f'{S}_floor_{l}.webp',(np.clip(develop(layers(p)[0],F),0,1)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,90])
        json.dump(J,open(A+S+'.json','w'),separators=(',',':'))
        print(S,sum(os.path.getsize(A+f) for f in os.listdir(A) if f.startswith(S))//1024,'KB')
