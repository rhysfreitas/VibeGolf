# the bakes packed for the game, into assets/plates/tumble/: <scene>_<eye>.webp and _z.png (R, G depth, B what moves: 1 falling
# water, 6 a flame), _p for what is piled on the pads not in play, <scene>_sky.bin the light all round, and the live things'
# textures and creatures.   python3 pack.py [mine|ice|yard ...]
from post import *
import os,gzip
LK=dict(mine=dict(L=2600,col=(.60,.72,.90),top=320,k=.85,start=90,ex=.82,sat=1.10,con=1.06,sky=6000),ice=dict(L=1500,col=(.50,.66,.92),top=260,k=.85,start=130,ex=.72,sat=1.12,con=1.10,sky=6000),yard=dict(L=1300,col=(.98,.83,.62),top=150,k=.82,start=110,ex=.66,sat=1.10,con=1.12,sky=330))
T23=np.tan(np.radians(23));PT=np.arctan2(1.6,5.2)-np.arctan(.76*T23)
D,UP,LOOK=62,21,9
def eye(J,e): # position, pitch, yaw, span
    if e=='wide':return (0,-5.2,1.65),PT,0,(-2.5*T23,2.5*T23,-T23,T23)
    if e=='screen':return (0,0,1.65),0,0,(-1,1,-.5,.8)
    p=J['pads'][int(e[1])];L=np.hypot(p['x'],p['d']);return (p['x']-p['x']/L*D,p['d']-p['d']/L*D,p['y']+UP),np.arctan2(UP-LOOK,D),np.arctan2(p['x'],p['d']),(-1.15,1.15,-.66,.84)
def rays(E,W,H):
    at,pt,yw,s=E;u=s[0]+(np.arange(W)+.5)/W*(s[1]-s[0]);v=s[3]-(np.arange(H)+.5)/H*(s[3]-s[2]);U,V=np.meshgrid(u,v);f=np.cos(pt)+V*np.sin(pt);h=-np.sin(pt)+V*np.cos(pt);return np.stack([U*np.cos(yw)+f*np.sin(yw),-U*np.sin(yw)+f*np.cos(yw),h],-1).astype(np.float32)
def ids(p):
    import OpenEXR;ch={k:v.pixels for q in OpenEXR.File(p+'.exr').parts for k,v in q.channels.items()};i=[v for k,v in ch.items() if 'IndexMA' in k or 'Material Index' in k]
    i=i[0] if i else None;return i if i is None or i.ndim==2 else i[...,0]
def look(S,c,z,E):
    k=LK[S];H,W=z.shape;c=haze(c,np.where(z>2e4,k['sky'],z),rays(E,W,H),np.array(E[0]),k['L'],k['col'],k['top'],k['k'],k['start']);return finish(c.astype(np.float32),k['ex'],k['sat'],k['con'],.07)
from paths import GAME
A=GAME+'assets/plates/tumble/';B='out/bake/'
def zpng(p,z,kind,step=8):
    d=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);st=np.where(z<12,1,step);d=np.minimum((d+st//2)//st*st,65535);cv2.imwrite(p,np.dstack([kind,d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
def q(p):return cv2.IMWRITE_WEBP_QUALITY,p
def patch(S,J,e,base): # what is piled on the pads: only where it changes the picture, each pixel marked with its pad
    p=B+f'{S}_{e}_p';c,z=layers(p);E=eye(J,e);im=look(S,c,z,E);H,W=z.shape;r=rays(E,W,H);P=np.array(E[0])+r*np.where(z>2e4,1e4,z)[...,None];df=np.abs(im.astype(np.float32)-base[0]).max(-1);dz=np.abs(z-base[1])>.12;id_=np.zeros((H,W),np.uint8)
    for i,pd in enumerate(J['pads']):
        m=(P[...,0]>pd['x']-13)&(P[...,0]<pd['x']+16)&(P[...,1]>pd['d']-6.5)&(P[...,1]<pd['d']+pd['hd']+.5)&(P[...,2]>pd['y']-.6)&(P[...,2]<pd['y']+9.5);id_[m]=i+1
    a=((cv2.GaussianBlur(df,(0,0),1)>11)|dz)&(id_>0);a=cv2.morphologyEx(a.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2)));a=cv2.dilate(a,np.ones((5,5)));a=np.minimum(cv2.GaussianBlur(a.astype(np.float32),(0,0),1.3)*1.3,1)*(id_>0)
    ys,xs=np.where(a>.02);y0,y1,x0,x1=ys.min()-2,ys.max()+3,xs.min()-2,xs.max()+3;cv2.imwrite(A+f'{S}_{e}_p.webp',np.dstack([im[y0:y1,x0:x1],(a[y0:y1,x0:x1]*255)]).astype(np.uint8),[*q(90)]);zpng(A+f'{S}_{e}_p_z.png',z[y0:y1,x0:x1],np.where(a[y0:y1,x0:x1]>.02,id_[y0:y1,x0:x1],0),4)
    return [round(float(v),6) for v in(x0/W,1-y1/H,x1/W,1-y0/H)]
def sky(S): # the view all round from the pad, turned to three.js's zero, as half floats
    c=layers(B+f'{S}_probe')[0];c=cv2.resize(np.minimum(c,24),(128,64),interpolation=cv2.INTER_AREA);c=np.roll(c,-32,1)[::-1];open(A+f'{S}_sky.bin','wb').write(gzip.compress(c.astype('<f2').tobytes(),9));return c.mean((0,1))
import gzip
if __name__=='__main__':
    for S in sys.argv[1:] or('mine','ice','yard'):
        J=json.load(open(f'out/{S}.json'));M={'patch':{}}
        for e in('wide','screen','c0','c1','c2','c3'):
            p=B+f'{S}_{e}'
            if not os.path.exists(p+'.exr'):print('no',S,e);continue
            c,z=layers(p);i=ids(p);im=look(S,c,z,eye(J,e));cv2.imwrite(A+f'{S}_{e}.webp',im,[*q(88)]);zpng(A+f'{S}_{e}_z.png',z,np.where(np.isin(i,(1,6)),i,0))
            M['patch'][e]=patch(S,J,e,(im.astype(np.float32),z)) if os.path.exists(p+'_p.exr') else None
        if os.path.exists(B+f'{S}_probe.exr'):print('sky',sky(S))
        for k,v in(('col',88),('nrm',86)):cv2.imwrite(A+f'{S}_{k}.webp',cv2.imread(f'out/live/{S}_{k}.png'),[*q(v)])
        open(A+f'{S}_creature.bin','wb').write(gzip.compress(open(f'out/live/{S}_creature.bin','rb').read(),9))
        json.dump(M,open(A+S+'.json','w'),separators=(',',':'));print(S,M,sum(os.path.getsize(A+f) for f in os.listdir(A) if f.startswith(S))//1024,'KB')
