import OpenEXR,numpy as np,cv2,math,json,os
def rd(n,k):
    c=OpenEXR.File(f't/{n}_{k}.exr',separate_channels=True).parts[0].channels
    g=lambda s:np.array(c[s].pixels,np.float32)
    rgba=np.stack([g('ViewLayer.Combined.'+x) for x in 'RGBA'],-1); N=np.stack([g('ViewLayer.Normal.'+x) for x in 'XYZ'],-1)
    a=k*2*math.pi/3+0.4; ca,sa=math.cos(a),math.sin(a)
    right=np.array([ca,sa,0]);back=np.array([sa,-ca,0]);up=np.array([0,0,1.])
    return rgba,np.stack([N@right,N@up,N@back],-1)
cells=[('ts',0,0,0,512),('i1',0,512,0,512),('jac',0,1024,0,512),('i2',1,1536,0,512),('ts',1,0,512,512),('jac',1,512,512,512),('fa',0,1024,512,256),('fb',0,1280,512,256),('fs',0,1536,512,256),('fa',2,1792,512,256)]
D=np.zeros((1024,2048,4),np.float32);Nn=np.zeros((1024,2048,3),np.float32);info=[]
for n,k,x,y,w in cells:
    c,N=rd(n,k); al=c[...,3]; ys,xs=np.where(al>.15); x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    c=c[y0:y1,x0:x1];N=N[y0:y1,x0:x1]; h,ww=c.shape[:2]
    sc=min((w-12)/ww,(500)/h); W2,H2=int(ww*sc),int(h*sc); it=cv2.INTER_AREA if sc<1 else cv2.INTER_CUBIC
    c=np.clip(cv2.resize(c,(W2,H2),interpolation=it),0,4);N=cv2.resize(N,(W2,H2),interpolation=it)
    yy,xx=np.mgrid[0:H2,0:W2]; sx=(xx/W2*2-1);sy=1-yy/H2*2+.25
    sph=np.stack([sx,sy,np.sqrt(np.clip(1.1-sx**2-sy**2,.05,1))],-1)
    N=N*.55+sph*.8*c[...,3:]; 
    ox=x+(w-W2)//2;oy=y+512-H2-2
    D[oy:oy+H2,ox:ox+W2]=c;Nn[oy:oy+H2,ox:ox+W2]=N
    info.append([n,ox/2048,1-(oy+H2)/1024,W2/2048,H2/1024,W2/H2])
a=np.clip(D[...,3],0,1); col=D[...,:3]/np.maximum(a[...,None],1e-3)
# bleed colour out under the clear part
m=(a>.35).astype(np.float32);acc=col*m[...,None];w=m.copy();c2=acc.copy();w2=w.copy()
fill=col.copy();ok=m>0;nf=Nn/np.maximum(np.linalg.norm(Nn,axis=-1,keepdims=True),1e-4);nfill=nf.copy()
for s in(3,9,31,101):
    b=cv2.blur(m,(s,s));bc=cv2.blur(col*m[...,None],(s,s))/np.maximum(b,1e-6)[...,None];bn=cv2.blur(nf*m[...,None],(s,s))/np.maximum(b,1e-6)[...,None]
    t=(~ok)&(b>1e-4);fill[t]=bc[t];nfill[t]=bn[t];ok|=t
srgb=np.where(fill<=.0031308,fill*12.92,1.055*np.clip(fill,1e-6,None)**(1/2.4)-.055)
for i,nme in enumerate(cells): 
    x,y,w=nme[2:]; q=a[y:y+512,x:x+w]>.5; print(nme[:2],fill[y:y+512,x:x+w][q].mean(0).round(3),round(q.mean(),2))
out='../../../assets/practice';os.makedirs(out,exist_ok=True)
sr=(np.clip(srgb,0,1)*255).astype(np.uint8);A=(a*255).astype(np.uint8)
from PIL import Image
Image.fromarray(np.dstack([sr,A])).save(out+'/trees_d.webp',quality=82,alpha_quality=80,method=6,exact=True)
Image.fromarray(((nfill/np.maximum(np.linalg.norm(nfill,axis=-1,keepdims=True),1e-4)*.5+.5)*255).astype(np.uint8)).save(out+'/trees_n.webp',quality=80,method=6)
json.dump([[round(v,5) if not isinstance(v,str) else v for v in r] for r in info],open('atlas.json','w'));print(json.dumps([[r[0]]+[round(v,5) for v in r[1:]] for r in info]))
bg=np.full((1024,2048,3),(70,60,90),np.uint8);Image.fromarray((sr*(a[...,None])+bg*(1-a[...,None])).astype(np.uint8)).resize((1024,512)).save('/tmp/atl.jpg');print(os.path.getsize(out+'/trees_d.webp'),os.path.getsize(out+'/trees_n.webp'))
