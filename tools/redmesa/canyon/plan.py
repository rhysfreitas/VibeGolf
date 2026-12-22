# python3 plan.py [holes...] : a plan of each hole on the land (height lines every 2 m, surfaces, tees, drives) to out/plan-N.png
import sys;ARG=[int(v) for v in sys.argv[1:]]
exec(open('land.py').read())
import os;os.makedirs('out',exist_ok=True)
SETC={'canyon':(47,83,181),'mesa':(33,165,217),'sage':(90,154,111),'lizard':(156,199,220),'butte':(26,42,107)}
def surf(x,y):
    f=samp(dC,x,y)>0;c=np.full(x.shape+(3,),(110,150,190),np.uint8);t=samp(turf,x,y)
    c[f]=(120,150,165);c[t<0]=(70,120,80);c[samp(dF,x,y)<0]=(90,180,110);c[samp(dG,x,y)<3]=(110,205,130);c[samp(dG,x,y)<0]=(140,235,160)
    c[(samp(dW,x,y)<0)]=(120,190,225);c[samp(dB,x,y)<0]=(170,225,245);c[(samp(dR,x,y)<11.5)&~((np.abs(x-760)<120)&(np.abs(y-196)<110)&(slide(x,y)[0]-.8*np.clip(slide(x,y)[1],0,99)>1))]=(170,120,60);c[samp(dT,x,y)<0]=(140,220,140);c[(samp(dM,x,y)>0)|(samp(dFin,x,y)>0)|(knA(x,y)<0)|(knB(x,y)<0)|(spd(x,y)<0)]=(60,70,110);return c
def grid(x0,x1,y0,y1,s):
    x,y=np.meshgrid(np.arange(x0,x1,s,np.float32),np.arange(y1,y0,-s,np.float32));return x,y
def ground(x,y):
    h=fland(x.ravel(),y.ravel()).reshape(x.shape);m=samp(dM,x,y)>0;h[m]=mesa(x,y)[m];m=samp(dFin,x,y)>0;h[m]=fintop(x,y)[m]
    for fn,z in((knA,86),(knB,80)): h[fn(x,y)<0]=z
    return h
def draw(h,s=.5):
    P=[p[:2] for k in('line','bold') if h.get(k) for p in h[k]]+[t[:2] for t in h['tees']];P=np.array(P);x0,y0=P.min(0)-75;x1,y1=P.max(0)+75
    x,y=grid(x0,x1,y0,y1,s);c=surf(x,y).astype(np.float32);z=ground(x,y);gy,gx=np.gradient(z,s);sh=np.clip(1+.55*(-gx*.6+gy*.6),.45,1.35);c=np.clip(c*sh[...,None],0,255).astype(np.uint8);c=np.ascontiguousarray(c)
    k=np.floor(z/2);e=(np.abs(np.diff(k,axis=0,prepend=k[:1]))>0)|(np.abs(np.diff(k,axis=1,prepend=k[:,:1]))>0);st=np.hypot(gx,gy)>1;c[e&~st]=(c[e&~st]*.72).astype(np.uint8)
    f=2;c=cv2.resize(c,None,fx=f,fy=f,interpolation=cv2.INTER_LINEAR);q=lambda p:(int((p[0]-x0)/s*f),int((y1-p[1])/s*f))
    cv2.polylines(c,[np.array([q(p) for p in h['line']])],False,(255,255,255),2,cv2.LINE_AA)
    if h.get('bold'): cv2.polylines(c,[np.array([q(p) for p in h['bold']])],False,(60,60,255),2,cv2.LINE_AA)
    for i,p in enumerate(h['line']): cv2.putText(c,f"{float(ground(np.array([[p[0]]],np.float32),np.array([[p[1]]],np.float32))[0,0]):.0f}m",(q(p)[0]+8,q(p)[1]-8),0,.55,(0,0,0),2,cv2.LINE_AA)
    T=np.array(h['line'][1])-np.array(h['line'][0]);
    for d in (100,150,200,250): cv2.ellipse(c,q(h['line'][0]),(int(d*.9144/s*f),)*2,-np.degrees(np.arctan2(T[1],T[0])),-20,20,(255,255,255),1,cv2.LINE_AA);a=np.arctan2(T[1],T[0])+.36;cv2.putText(c,str(d),q((h['line'][0][0]+np.cos(a)*d*.9144,h['line'][0][1]+np.sin(a)*d*.9144)),0,.5,(255,255,255),1,cv2.LINE_AA)
    for t in h['tees']: cv2.circle(c,q(t),6,SETC.get(t[4] if len(t)>4 else 'canyon',(0,0,255)),-1,cv2.LINE_AA)
    for t in h.get('targets',[]): cv2.drawMarker(c,q(t['at']),(60,60,255) if t.get('bold') else (255,255,255),cv2.MARKER_CROSS,16,2)
    for gx_ in np.arange(np.ceil(x0/50)*50,x1,50): cv2.putText(c,str(int(gx_)),(q((gx_,0))[0]-12,12),0,.4,(0,0,0),1,cv2.LINE_AA);cv2.line(c,(q((gx_,0))[0],14),(q((gx_,0))[0],20),(0,0,0),1)
    for gy_ in np.arange(np.ceil(y0/50)*50,y1,50): cv2.putText(c,str(int(gy_)),(2,q((0,gy_))[1]+4),0,.4,(0,0,0),1,cv2.LINE_AA)
    cv2.putText(c,f"{h['n']} {h['name']} par {h['par']} {h['yd']}yd",(40,34),0,.8,(0,0,0),2,cv2.LINE_AA);cv2.imwrite(f"out/plan-{h['n']}.png",c);print(h['n'],c.shape)
if __name__=='__main__':
    for h in H:
        if not ARG or h['n'] in ARG: draw(h)
