# The faces of the live leaves and caps, as pictures of a flat disc: R, G how the surface leans (0.5 level), B the leaf's veins or
# the cap's warts. assets/plates/ih_leaf.webp, ih_cap.webp. python3 discs.py
import numpy as np,cv2
from paths import GAME
n=2048;y,x=np.mgrid[0:n,0:n].astype(np.float32);x=(x+.5)/n*2-1;y=(y+.5)/n*2-1;F=np.hypot(x,y);A=np.arctan2(y,x)%(2*np.pi);g=np.random.default_rng(5)
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def noise(s,seed):r=np.random.default_rng(seed).standard_normal((s+3,s+3)).astype(np.float32);return cv2.resize(r,(n,n),interpolation=cv2.INTER_CUBIC)
def save(name,h,b,k):
    h=h.astype(np.float32)
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8*n/36*k;gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8*n/36*k # h in metres on a disc 36 m across
    cv2.imwrite(GAME+f'assets/plates/{name}.webp',np.dstack([np.clip(b,0,1)*255,np.clip(.5+gy*.5,0,1)*255,np.clip(.5+gx*.5,0,1)*255]).astype(np.uint8)[::-1],[cv2.IMWRITE_WEBP_QUALITY,84])
nv=21;va=(np.arange(nv)+g.uniform(-.2,.2,nv))*2*np.pi/nv;ve=np.zeros_like(F);ad=lambda a:np.abs((A-a+np.pi)%(2*np.pi)-np.pi)
for v in va:
    ve=np.maximum(ve,np.exp(-((ad(v)*F*18+.02)/(.07+.17*(1-F)))**2)*ss(1.02,.3,F)**.5)
    for q,k,w,b0 in((.42,.27,.10,(0,)),(.66,.20,.06,(-.062,.062))):
        for sg in(-1,1):
            for b_ in b0:ve=np.maximum(ve,.8*np.exp(-((ad(v+b_+sg*np.clip(F-q,0,1)*k)*F*18)/(w*(1.25-.5*F)))**2)*ss(q,q+.05,F)*ss(1.02,.93,F))
ve=np.maximum(ve,ss(.045,.03,F))
net=1-np.abs(noise(150,3));net=ss(.86,1.,net)*.35
save('ih_leaf',.15*cv2.GaussianBlur(ve.astype(np.float32),(0,0),2)+.005*noise(220,1)+.10*noise(24,4)+.012*cv2.GaussianBlur(net.astype(np.float32),(0,0),1.5),ve+net*.25*(1-ve),1.)
wt=np.zeros_like(F);hh=np.zeros_like(F)
for i in range(230):
    q=np.sqrt(g.uniform(.09,.93));a=g.uniform(0,6.283);r=g.gamma(3,.0048)+.004;cx,cy=q*np.cos(a),q*np.sin(a);x0,x1,y0,y1=[int(np.clip((v+1)/2*n,0,n)) for v in(cx-2*r,cx+2*r,cy-2*r,cy+2*r)]
    if x1-x0<3 or y1-y0<3:continue
    X=x[y0:y1,x0:x1]-cx;Y=y[y0:y1,x0:x1]-cy;t=np.arctan2(Y,X);d=np.hypot(X,Y)/(r*(1+.18*np.sin(3*t+i)+.10*np.sin(7*t+2*i)));w=ss(1.05,.72,d);wt[y0:y1,x0:x1]=np.maximum(wt[y0:y1,x0:x1],w);hh[y0:y1,x0:x1]=np.maximum(hh[y0:y1,x0:x1],w*min(.22,r*9))
fib=cv2.warpPolar(cv2.resize(np.random.default_rng(9).standard_normal((900,40)).astype(np.float32),(n//2,n),interpolation=cv2.INTER_CUBIC),(n,n),(n/2,n/2),n/2,cv2.WARP_INVERSE_MAP+cv2.INTER_LINEAR)
save('ih_cap',cv2.GaussianBlur(hh,(0,0),2)*.7+.006*fib+.005*noise(260,5)+.12*noise(18,7)+wt*.008*noise(260,8),wt,1.)
