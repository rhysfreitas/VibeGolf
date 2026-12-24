# the air and the film of each place (hop-plates.js has the same numbers)
import numpy as np,cv2
AIR=dict(lotus=dict(hz=(.80,.64,.42),up=(.30,.47,.62),d0=110,L=1500,low=1.2,h0=-30,hh=26,sun=(.36,.13,1.0),sg=(1.6,1.0,.42),disc=1.5,ex=1.,bl=.10),
 sky=dict(hz=(.74,.80,.90),up=(.10,.24,.60),d0=90,L=3400,low=0,h0=-90,hh=26,sun=(-.80,.46,-.20),sg=(.10,.07,.03),disc=0,ex=1.05,bl=.07),
 glow=dict(hz=(.020,.060,.095),up=(.010,.022,.055),d0=30,L=330,low=1.,h0=-50,hh=26,sun=(.25,.5,1.0),sg=(.06,.09,.14),disc=0,ex=1.55,bl=.16))
def tone(x,ex=1.):
    x=np.maximum(x*ex,0);a,b,c,d,e=2.0,.03,1.9,.59,.12;y=np.clip((x*(a*x+b))/(x*(c*x+d)+e),0,1);return np.where(y<.0031,12.92*y,1.055*y**(1/2.4)-.055)
def film(o,ex=1.,bl=.06,sat=1.12):
    o=np.maximum(np.nan_to_num(o),0).astype(np.float32);w=o.shape[1];h=np.minimum(o,8);b=.6*cv2.GaussianBlur(h,(0,0),w/200)+.4*cv2.GaussianBlur(h,(0,0),w/45);o=o*(1-bl)+b*bl;y=tone(o,ex);g=y.mean(2,keepdims=True);y=np.clip(g+(y-g)*sat,0,1);return (255*y[...,::-1]).astype(np.uint8)
