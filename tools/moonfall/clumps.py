# The clumps round your feet: python3 clumps.py  ->  assets/moonfall/clumps.webp. Top row grass (Eldergrove's tufts), bottom row
# heather, drawn here: woody stems that fan out of one root, small dark leaves up them, bells round the top third.
import numpy as np,cv2,cairocffi as C
W,H=1024,512;s=C.ImageSurface(C.FORMAT_ARGB32,W,256);c=C.Context(s);c.set_line_cap(C.LINE_CAP_ROUND);g=np.random.default_rng(12)
for k in range(4):
    c.save();c.rectangle(k*256+1,0,254,256);c.clip();n=210;o=g.permutation(n)
    for q,i in enumerate(o):
        f=q/n;z=g.uniform(-1,1);a=z*.62+g.normal(0,.16);l=(205*np.sqrt(max(.05,1-(z*.93)**2)))*g.uniform(.80,1.06)*(1-.55*f);x0=k*256+128+z*66;t=np.linspace(0,1,26);X=x0+np.sin(a)*l*(t*.62+.38*t*t)+3*np.sin(t*7+i);Y=258-np.cos(a*.9)*l*t;d=.62+.38*g.uniform(.4,1)
        c.set_source_rgb(.20*d,.15*d,.12*d);c.set_line_width(1.9);c.move_to(X[0],Y[0]);[c.line_to(x,y) for x,y in zip(X,Y)];c.stroke()
        up=g.uniform(.50,.74)
        for j in range(int(l*.85)):      # leaves
            u=g.uniform(.12,up+.12);x,y=np.interp(u,t,X),np.interp(u,t,Y);e=g.choice([-1,1]);m=d*(.45+.75*u)*g.uniform(.75,1.2);c.set_source_rgb(.30*m,.35*m,.24*m);c.set_line_width(1.8);c.move_to(x,y);c.line_to(x+e*g.uniform(2.5,5.5),y-g.uniform(1,5));c.stroke()
        for j in range(int(l*(1-up)*.95)):      # bells
            u=up+(1-up)*g.uniform(0,1)**.8;x,y=np.interp(u,t,X),np.interp(u,t,Y);r=(4.6*(1-u)/(1-up)+1.6);x+=g.uniform(-r,r);y+=g.uniform(-2,2);m=d*g.uniform(.62,1.12);b=g.uniform();c.set_source_rgb(*(np.array([.62,.44,.58])*m*(.85+.35*b) if g.uniform()<.72 else np.array([.50,.40,.33])*m));c.save();c.translate(x,y);c.rotate(g.uniform(-.5,.5));c.scale(1.35,2.);c.arc(0,0,1,0,6.3);c.restore();c.fill()
    c.restore()
b=np.frombuffer(s.get_data(),np.uint8).reshape(256,W,4).astype(np.float32)/255;A=b[...,3:];h=np.dstack([b[...,:3]/np.maximum(A,1e-3),A]);t=cv2.imread('../../assets/king/tex/tuft.webp',-1).astype(np.float32)/255
o=np.vstack([t,h]);al=o[...,3:].copy();x=o[...,:3]*al;w=al.copy()      # the colour runs on past every edge, or far clumps get dark rims
for r in(1,2,4,8,16): B=cv2.GaussianBlur(np.dstack([x,w]),(0,0),r);m=(w<.02);x=np.where(m,B[...,:3]/np.maximum(B[...,3:],1e-4),x/np.maximum(w,1e-4));w=np.where(m,(B[...,3:]>1e-3)*1.,1.);x=x*w
cv2.imwrite('../../assets/moonfall/clumps.webp',(np.clip(np.dstack([x,al]),0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
import os;print(os.path.getsize('../../assets/moonfall/clumps.webp')//1000,'KB');cv2.imwrite('/tmp/a4/cl.png',((x*al+.22*(1-al))*255).clip(0,255).astype(np.uint8))
