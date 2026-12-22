# open sky and sun at a point, from the height map hm() (vectors are x, up, y)
def skyvis(P,N,off=1.2):
    p=P+N*off;v=0;w=0
    for a in np.arange(12)/12*2*np.pi+.13:
        dx,df=np.cos(a),np.sin(a);mt=np.zeros(len(p),np.float32)
        for s in(2.5,5,9,16,28,48,80,140): mt=np.maximum(mt,(hm(p[:,0]+dx*s,p[:,2]+df*s)-p[:,1])/s)
        e=np.arctan(mt); k=np.clip(.35+.65*(N[:,0]*dx+N[:,2]*df)*.7+N[:,1]*.6,.03,2); v+=k*(1-np.sin(e));w+=k
    return v/w
def sunvis(P,N,off=1.5):
    p=P+N*off;m=np.full(len(p),1e9)
    for s in np.concatenate([np.arange(3,60,2.5),np.arange(60,420,8)]):
        g=p[:,1]+SUN[1]*s-hm(p[:,0]+SUN[0]*s,p[:,2]+SUN[2]*s); m=np.minimum(m,g/s)
    return np.clip(m/.05+.5,0,1)
def gridnormals(P):
    a=np.gradient(P,axis=0);b=np.gradient(P,axis=1);n=np.cross(a,b);n/=np.linalg.norm(n,axis=2,keepdims=True)+1e-9;return n
disp=cv2.imread('cliff-height.jpg',0).astype(np.float32)/255;disp=cv2.GaussianBlur(cv2.resize(disp,(512,512),interpolation=cv2.INTER_AREA),(0,0),1.5)
def dsamp(u,v): return map_coordinates(disp,[(1-(v%1))*511,(u%1)*511],order=1,mode='wrap')
# level beds, the same everywhere: (bottom height, how far the bed stands out)
beds=[];y=-60.
while y<260: t=rs.choice([1.1,1.7,2.4,3.6,5.2],p=[.24,.26,.24,.16,.10]);beds.append((y,rs.rand()));y+=t
by=np.array([b[0] for b in beds]);bh=np.array([b[1] for b in beds])
TS=17.  # metres a texture repeat
