import numpy as np,cv2
from land_lib import fbm,ss
def billow(name,W,Hh,n,cen,rad,seed,glow,alpha,soft=.55,lt=(1.05,.50,.27),dk=(.085,.06,.085),top=.75):
    rs=np.random.RandomState(seed);C=np.zeros((Hh,W,3),np.float32);A=np.zeros((Hh,W),np.float32);yy,xx=np.mgrid[0:Hh,0:W].astype(np.float32);N=fbm(xx/W*26+seed,yy/W*26,6)
    ts=np.sort(rs.uniform(0,1,n)**.8)[::-1];l=np.array([-.80,.42,.43])
    for t in ts:
        c,w=cen(t);r=rad(t)*rs.uniform(.6,1.25)*W;px=(c+w*np.clip(rs.normal()*.55,-1,1))*W;py=(1-t*.97-.012)*Hh;R=int(r*1.4)+2
        x0,x1,y0,y1=max(0,int(px-R)),min(W,int(px+R)),max(0,int(py-R)),min(Hh,int(py+R))
        if x1<=x0 or y1<=y0: continue
        s=(slice(y0,y1),slice(x0,x1));u=(xx[s]-px)/r;v=-(yy[s]-py)/r;q=N[s];d=np.hypot(u,v)+(q-.5)*1.5;a=ss(1.0,soft,d)*alpha*ss(1,top,t)
        nzv=np.sqrt(np.clip(1-np.minimum(d,1)**2,0,1));sh=np.clip(u*l[0]+v*l[1]+nzv*l[2]+(q-.5)*1.5,0,1)**1.2*.85+.06
        col=np.array(dk)+(np.array(lt)-np.array(dk))*sh[...,None]*(.35+.65*ss(.02,.35,t));col=col+np.array([2.4,.60,.10])*(glow*np.exp(-t*8)*(.3+q))[...,None]
        C[s]=C[s]*(1-a[...,None])+col*a[...,None];A[s]=A[s]*(1-a)+a
    C=C/np.maximum(A,1e-3)[...,None]
    cv2.imwrite(name,np.uint16(np.clip(np.dstack([C[...,::-1]/2.5,A]),0,1)*65535))
billow('tex/plume.png',1200,1700,1500,lambda t:(.30+.38*t**1.5,.035+.20*t**1.1),lambda t:.022+.085*t**.9,3,1.2,.92,top=.60)
billow('tex/steam.png',1000,640,420,lambda t:(.40+.22*t,.10+.26*t),lambda t:.05+.12*t,9,.35,.42,.1,(1.2,.72,.52),(.27,.22,.28),.35)
billow('tex/wisp.png',500,900,150,lambda t:(.38+.20*t+.06*np.sin(t*7),.02+.16*t),lambda t:.05+.16*t,14,.12,.13,.0,(1.1,.7,.55),(.30,.25,.3),.3)
