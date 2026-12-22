import cv2,numpy as np
from PIL import Image
sv=lambda n,a,q=88:Image.fromarray(a).save(f'tex/{n}.webp',quality=q,method=4)
rd=lambda f,s:cv2.cvtColor(cv2.resize(cv2.imread(f'raw/{f}.jpg'),(s,s),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB)
for a,b,s in(('marble_cliff_04','m4',2048),('marble_cliff_01','m1',1024),('marble_cliff_05','m5',1024)):
    sv(b+'_d',rd(a+'_Diffuse',s));sv(b+'_n',rd(a+'_nor_gl',s),92)
sv('beach_d',rd('aerial_beach_01_Diffuse',1024));sv('beach_n',rd('aerial_beach_01_nor_gl',1024),92);sv('coral_d',rd('coral_ground_02_Diffuse',1024))
r=np.random.RandomState(4)
# leaf clumps: four sprays of leaves, drawn leaf by leaf, back to front
S=512;out=np.zeros((S*2,S*2,4),np.uint8)
for k in range(4):
    im=np.zeros((S,S,4),np.float32);n=1700;order=np.linspace(0,1,n)
    for i in range(n):
        t=order[i];a=r.uniform(0,2*np.pi);q=np.sqrt(r.rand())*(1.-.18*r.rand());j=1+.22*np.sin(a*3+k*2)+.16*np.sin(a*7+k);cx=S/2+q*np.cos(a)*S*.36*j;cy=S/2+q*np.sin(a)*S*.33*j
        L=r.uniform(8,17)*(1 if k<3 else 1.35);w=L*r.uniform(.28,.46);rot=a+r.normal(0,.8)
        u=np.linspace(-1,1,15);pr=np.sin((u+1)/2*np.pi)**.8;pts=np.r_[np.c_[u*L,pr*w],np.c_[u[::-1]*L,-pr[::-1]*w]];c,s=np.cos(rot),np.sin(rot);pts=pts@np.array([[c,s],[-s,c]])+[cx,cy]
        lum=(.22+.78*t**1.3)*r.uniform(.66,1.22);hue=r.rand();col=np.array([np.interp(hue,[0,.7,1],[74,104,150]),np.interp(hue,[0,.7,1],[122,146,160]),np.interp(hue,[0,.7,1],[38,42,52])])*lum
        cv2.fillPoly(im,[np.round(pts*16).astype(np.int32)],(*[float(v) for v in col],255.),16,4)
        half=pts[:15];cv2.fillPoly(im,[np.round(np.r_[half,[[cx,cy]]]*16).astype(np.int32)],(*[float(v)*1.16 for v in col],255.),16,4)
    out[(k//2)*S:(k//2+1)*S,(k%2)*S:(k%2+1)*S]=np.clip(im,0,255)
m=out[...,3:]>8
bl=cv2.GaussianBlur(out[...,:3].astype(np.float32)*m,(0,0),9)/(cv2.GaussianBlur(m.astype(np.float32),(0,0),9)[...,None]+1e-3);out[...,:3]=np.where(m,out[...,:3],np.clip(bl,0,255));Image.fromarray(out).save('tex/leaf.png')
# palm frond
W,Hh=256,1024;im=np.zeros((Hh,W,4),np.uint8)
for i in range(120):
    t=i/119;y=int(30+t*(Hh-90));L=(np.sin((t*.93+.05)*np.pi)**.55)*118
    for sd in(-1,1):
        a=np.deg2rad(38+26*t);c=np.array([W/2,Hh-y]);e=c+[sd*L*np.sin(a),-L*np.cos(a)*.62];md=(c+e)/2+[0,-4];col=[int(v*r.uniform(.8,1.15)) for v in(98,134,46)]
        cv2.fillPoly(im,[np.int32([c+[0,3.4],md+[0,3.6],e,md-[0,3.6],c-[0,3.4]])],(*col,255),16)
cv2.line(im,(W//2,Hh-10),(W//2,40),(150,150,80,255),5,16);m=im[...,3:]>8;im[...,:3]=np.where(m,im[...,:3],[90,125,44]);Image.fromarray(im).save('tex/frond.png')
