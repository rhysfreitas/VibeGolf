# The bakes packed for the game (assets/plates/), with the lens, the haze and the glow:
#   spot_<place>_<eye>.webp + _z.png     the place (src/world/plate.js)
#   spot_<place>_f_<side>_<eye>.webp     the board's nine cells for each owner, one over another (nobody's at the bottom)
#   spot_<place>_tops_<eye>.webp         what stands on a claimed spot, a tile each; spot_<place>.json says where
#   spot_chess_ray_<eye>.webp            the sun's shafts, added live so they move
#   python3 pack.py [table|tourney|chess ...]
import sys,json,os,numpy as np,cv2,OpenEXR
from paths import OUT,REPO
A=REPO+'assets/plates/';SIDES=('s20','s14','s10','s7')
HZ={'table':((.42,.40,.36),2600,.35,300),'tourney':((.74,.80,.88),3600,.80,120),'chess':((.90,.88,.75),480,.80,150)};GL={'table':(.78,.5),'tourney':(.86,.28),'chess':(.80,.5)}
def rd(n,a=False):
    im=cv2.imread(OUT+n+'.png',-1 if a else 1).astype(np.float32)/255;ch={k:np.asarray(v.pixels) for p in OpenEXR.File(OUT+n+'.exr').parts for k,v in p.channels.items()}
    z=[v for k,v in ch.items() if 'Depth' in k or k.endswith('.Z')][0].astype(np.float32);i=np.round([v for k,v in ch.items() if 'Index' in k][0]).astype(np.uint8);return im,z if z.ndim==2 else z[...,0],i if i.ndim==2 else i[...,0]
def haze(im,z,p,W):
    c,L,m,z0=HZ[p];a=(1-np.exp(-np.clip(z-z0,0,1e5)/L))*m;a[z>19000]=0;a=np.where(z>2500,cv2.GaussianBlur(a,(0,0),W/1400),a)[...,None];return im*(1-a)+np.array(c[::-1],np.float32)*a
def film(im):im=np.clip(im,0,1);k=.22;return im*im*(3-2*im)*k+im*(1-k)
def zpng(p,z,kind,step=8):
    d=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);st=np.where(z<12,1,step);d=np.minimum((d+st//2)//st*st,65535);cv2.imwrite(p,np.dstack([kind,d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9])
def bleed(c,a): # the outline's own colour carried out past it
    w=(a>.6).astype(np.float32);n=c*w[...,None];out=np.where((a>.6)[...,None],c,0);done=a>.6
    for s in(1.2,3,9,30):bn=cv2.GaussianBlur(n,(0,0),s);bw=cv2.GaussianBlur(w,(0,0),s);k=(~done)&(bw>1e-3);out[k]=bn[k]/bw[k][:,None];done|=k
    return out
def save(p,im,q=90):cv2.imwrite(p,(np.clip(im,0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,q])
for p in sys.argv[1:] or ('table','tourney','chess'):
    J=json.load(open(OUT+p+'.json'));M={};th,gl=GL[p]
    for eye in('wide','screen'):
        n=f'{p}_{eye}'
        if not os.path.exists(OUT+n+'.png') or eye not in J:continue
        im,z,i=rd(n);H,W=z.shape;sky=z>19000
        if p=='table': # past the table's far edge the room goes soft, the cat on the sill a little less
            for a,s in((430,.9),(620,1.8),(900,2.2)):
                m=(z>a).astype(np.float32);k=s*W/1920*.8;num=cv2.GaussianBlur(im*m[...,None],(0,0),k);den=cv2.GaussianBlur(m,(0,0),k)[...,None];im=np.where(m[...,None]>0,num/np.maximum(den,1e-3),im)
        im=haze(im,z,p,W)
        if p=='chess':
            im[sky]=im[sky]*.45+np.array((.88,.93,.95),np.float32)*.55;rg=np.random.default_rng(6);w,h=W//4,H//4;ray=np.zeros((h,w),np.float32);cx=.5*w;hh=w*.42 # the same shafts in both eyes, about the middle
            ox,oy=cx-1.05*hh*1.2,-.75*hh
            for a0 in(.50,.575,.72,.765,.93):r=rg.uniform(.008,.026);L=3*w;P=np.array([[ox,oy],[ox+L*np.cos(a0-r),oy+L*np.sin(a0-r)],[ox+L*np.cos(a0+r),oy+L*np.sin(a0+r)]]).astype(np.int32);t=np.zeros((h,w),np.float32);cv2.fillPoly(t,[P],float(rg.uniform(.5,1)));ray+=cv2.GaussianBlur(t,(0,0),hh*.024)
            zz=cv2.resize(z,(w,h),interpolation=cv2.INTER_NEAREST);ss=cv2.resize(sky.astype(np.float32),(w,h),interpolation=cv2.INTER_AREA);ray*=np.clip(1.05-np.linspace(0,1,h)[:,None]*1.25,0,1)*np.clip((zz-110)/260,0,1)*cv2.GaussianBlur(1-ss,(0,0),hh*.02);cv2.imwrite(A+f'spot_chess_ray_{eye}.webp',(np.clip(ray,0,1)*255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,92])
        q=cv2.resize(np.clip(im-th,0,1),None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA);g=cv2.resize(sum(cv2.GaussianBlur(q,(0,0),s*W/5120) for s in(5,14,40)),(W,H))*gl
        save(A+f'spot_{p}_{eye}.webp',film(im+g));zpng(A+f'spot_{p}_{eye}_z.png',z,np.where(np.isin(i,(1,11,12,13,14,15)),i,0));m=M[eye]={'cells':[round(v,6) for v in J[eye]['cells']]}
        if (i==14).any():ys,xs=np.where(i==14);m['tail']=[round(float(v),5) for v in(xs.min()/W,(xs.max()+1)/W,1-(ys.max()+1)/H,1-ys.min()/H)]
        l,r,b,t=J[eye]['cells'];gc=g[round((1-t)*H):round((1-b)*H),round(l*W):round(r*W)]
        for sd in SIDES:
            S=[]
            for q_ in range(5):
                c,cz,_=rd(f'{p}_f{q_}_{sd}_{eye}');S.append(film(haze(c,cz,p,W)+cv2.resize(gc,(c.shape[1],c.shape[0]))))
            save(A+f'spot_{p}_f_{sd}_{eye}.webp',np.vstack(S[::-1]),88)
        T=[]
        for k,bx in J[eye].items():
            if k[0]!='p':continue
            c,cz,_=rd(f'{p}_{k}_{eye}',True);a=c[...,3];h,w=a.shape;c=film(haze(bleed(c[...,:3],a),np.where(a>.3,cz,float(np.median(cz[a>.6]))),p,W));lab,nn=cv2.connectedComponents(cv2.dilate((a>.02).astype(np.uint8),np.ones((9,9))))[::-1];cols=[]
            for j in range(1,lab.max()+1):
                ys,xs=np.where((lab==j)&(a>.02))
                if len(ys)>200:cols.append((xs.min(),xs.max()+1,ys.min(),ys.max()+1))
            cols.sort();assert len(cols)==3,(k,eye,cols);row=int(k[-1])
            for x,(x0,x1,y0,y1) in enumerate(cols):x0,x1,y0,y1=max(x0-2,0),min(x1+2,w),max(y0-2,0),min(y1+2,h);T.append((int(k[1]),row*3+x,np.dstack([c[y0:y1,x0:x1],a[y0:y1,x0:x1]]),[bx[0]+(bx[1]-bx[0])*x0/w,bx[0]+(bx[1]-bx[0])*x1/w,bx[2]+(bx[3]-bx[2])*(1-y1/h),bx[2]+(bx[3]-bx[2])*(1-y0/h)]))
        if T:
            cw=max(q.shape[1] for _,_,q,_ in T)+2;chh=[max(q.shape[0] for _,s,q,_ in T if s//3==r)+2 for r in range(3)];st=sorted({s for s,*_ in T});Y=[];y=0 # a line for each owner's row of three, all three rows side by side
            AT=np.zeros((max(chh)*len(st),cw*9,4),np.float32);m['tops']={}
            for s,i_,q,bx in T:
                y0=st.index(s)*max(chh);x0=i_*cw;h,w=q.shape[:2];AT[y0:y0+h,x0:x0+w]=q;m['tops'][f'{s}_{i_}']=[round(v,6) for v in bx+[x0/AT.shape[1],(x0+w)/AT.shape[1],1-(y0+h)/AT.shape[0],1-y0/AT.shape[0]]]
            save(A+f'spot_{p}_tops_{eye}.webp',AT,88)
    json.dump(M,open(A+f'spot_{p}.json','w'),separators=(',',':'));print(p,sum(os.path.getsize(A+f) for f in os.listdir(A) if f.startswith('spot_'+p))//1024,'KB')
