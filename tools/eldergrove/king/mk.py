# python3 mk.py : the land on a 1 m grid with the golf cut into it -> data/, out/map0.png, and a table of tees
import os;os.environ['NEW']='1';os.makedirs('data',exist_ok=True);os.makedirs('out',exist_ok=True)
exec(open('land.py').read())
wz=np.interp(sV,[0,lip-4,lip+6,ks[-1]],[0,-.05,-16.9,-29.4]);wat=np.where(GY>-34,(HM<0)&(GY<520),(HM<wz)&(dR<34))
k=np.zeros(HM.shape,np.uint8);k[turf<0]=1;k[dF<0]=2;k[dG<0]=3;k[dB<0]=4;k[wat]=5
np.save('data/surf.npy',k);json.dump(H,open('data/holes.json','w'))
gy,gx=np.gradient(HM);n=np.dstack([-gx,-gy,np.ones_like(HM)]);n/=np.linalg.norm(n,axis=2,keepdims=True);sh=np.clip(n@np.array([.6,.35,.7]),0,1)*.8+.25
col=np.dstack([np.interp(HM,[-28,-14,4,14,42,70],v) for v in([90,110,150,130,70,50],[80,100,130,130,95,75],[60,75,95,80,50,40])])*sh[...,None]
for i,v in{1:[55,105,40],2:[90,160,60],3:[150,215,95],4:[235,215,170],5:[40,80,95]}.items(): col[k==i]=np.array(v)*np.clip(sh[k==i][:,None]+.2,0,1.2)
m=np.uint8(np.clip(col,0,255)).copy()
def dl(Q,c):cv2.polylines(m,[np.round(np.array(Q)-[X0,Y0]).astype(np.int32)],False,c,2)
a=np.array([kxy(s,ka(s)) for s in range(0,498,8)]+[kxy(s,-ka(s)) for s in range(496,0,-8)]);cv2.polylines(m,[np.round(a-[X0,Y0]).astype(np.int32)],True,(190,110,60),3)
for h in H:
    dl(h['line'],(255,255,255));h['bold'] and dl(h['bold'],(250,200,50))
    for t in h['tees']: cv2.circle(m,(int(t[0]-X0),int(t[1]-Y0)),5,(255,60,60),-1)
cv2.imwrite('out/map0.png',m[::-1,:,::-1])
def left(h,p):   # yards still to play along the line from a spot
    L=np.array(h['line'],float);b=(1e9,0);acc=0
    for a,c in zip(L,L[1:]):
        l=np.hypot(*(c-a));u=(c-a)/l;t=(np.array(p[:2])-a)@u;t=np.clip(t,-30 if acc==0 else 0,l);d=np.hypot(*(np.array(p[:2])-a-u*t))
        if d<b[0]-.5: b=(d,acc+t)
        acc+=l
    return (acc-b[1])/.9144
for h in H: print(h['n'],h['name'],[(t[3],round(left(h,t) if h['par']>3 else np.hypot(*(np.array(t[:2])-h['line'][-1]))/.9144),round(t[2],1),*(t[4:])) for t in h['tees']])
