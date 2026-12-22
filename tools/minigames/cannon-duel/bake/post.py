# air between you and what is far off, laid in by depth, and a little glow. python3 post.py forts out/f1 -> out/f1p.jpg
import cv2,numpy as np,sys,OpenEXR
AIR={'forts':((.70,.79,.90),(.93,.88,.78),11000,.72),'pirate':((.95,.55,.30),(1.,.72,.40),5200,.62),'space':((0,0,0),(0,0,0),1e9,0)}
def layers(n):
    ch={k:v.pixels for p in OpenEXR.File(n+'.exr').parts for k,v in p.channels.items()};return [v for k,v in ch.items() if 'Depth' in k][0],np.round([v for k,v in ch.items() if 'Index' in k][0]).astype(np.uint8)
def air(c,z,place,far=30000):
    a,b,L,m=AIR[place];k=(1-np.exp(-np.minimum(z,far)/L))*m*(z<far);k=k[...,None].astype(np.float32);l=(c/255)**2.2;l=l*(1-k)+np.array(a[::-1],np.float32)**2.2*k;return 255*np.clip(l,0,1)**(1/2.2)
GR={'forts':((1.05,1.0,.92),1.18),'pirate':((1.02,1,.97),1.12),'space':((1,1,1),1.0)}
def grade(c,p):g,s=GR[p];c=c*np.array(g[::-1],np.float32);m=c.mean(2,keepdims=True);return m+(c-m)*s
if __name__=='__main__':
    p,n=sys.argv[1:3];z,i=layers(n);c=air(cv2.imread(n+'.png').astype(np.float32),z,p);b=cv2.GaussianBlur(np.clip(c-215,0,40),(0,0),c.shape[1]/90);c=grade(c+b*1.0,p);cv2.imwrite(n+'p.jpg',np.clip(c,0,255),[1,92])
