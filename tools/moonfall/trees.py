# The spruces: python3 trees.py  ->  assets/moonfall/{tree,bough}.webp and trees.json. Three trees grown from scanned fir twigs (Poly Haven
# fir_sapling_medium, CC0). bough.webp: four boughs from above, and hanging from the side; trees.json where each stands on its tree (what
# is near is drawn from these). tree.webp: the same trees whole, from eight sides, and from above (what is far). Each picture holds which
# way the needles face (r right, g up; the crown's own roundness mixed in), how light they are (b, shade among the boughs in it), alpha.
# A tree is one metre tall and stays inside .195*(1-z)^.75, narrower than what bake.py's clear() and the test allow for.
import json,os,subprocess,ctypes,urllib.request as u
import numpy as np,cv2
D='data/scans/';AS='../../assets/moonfall/';os.makedirs(D,exist_ok=True);g=np.random.default_rng(4)
def pic(k,s):
    f=D+'fir_'+s+'.jpg'
    if not os.path.exists(f):
        G=lambda x:u.urlopen(u.Request(x,headers={'User-Agent':'vibegolf'}),timeout=120).read();j=json.loads(G('https://api.polyhaven.com/files/fir_sapling_medium'))['gltf']['2k']['gltf']['include'];open(f,'wb').write(G([v['url'] for q,v in j.items() if k in q][0]))
    return cv2.imread(f)
d=pic('twigs_diff','d');n=pic('twigs_nor','n');lum=d[...,1].astype(np.float32)*.6+d[...,2]*.4;al=np.clip((d.max(2).astype(np.float32)-22)*9,0,255);TX=np.dstack([n[...,2],n[...,1],np.clip(lum*1.75,0,255),al]).astype(np.uint8).copy()
subprocess.run('gcc -O3 -march=native -ffast-math -shared -fPIC ras.c -o data/ras.so -lm',shell=True,check=True);L=ctypes.CDLL('./data/ras.so').ras;p=lambda a:a.ctypes.data_as(ctypes.c_void_p);cf=ctypes.c_float
TW=np.array([[213,217,35,135,300],[566,257,30,458,656],[339,543,283,215,448],[552,580,318,443,668]])/700.      # base x, base y, tip y, left, right
nz=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
def twig(P,A,S,N,L_):      # quads: from P along A, S to the side; L_ long
    k=g.integers(0,4,len(P));T=TW[k];h=T[:,1]-T[:,2];s=(L_/h)[:,None];l=(T[:,0]-T[:,3])[:,None]*s;r=(T[:,4]-T[:,0])[:,None]*s;Q=np.stack([P-S*l,P+S*r,P+S*r+A*L_[:,None],P-S*l+A*L_[:,None]],1);U=np.stack([np.c_[T[:,3],T[:,1]],np.c_[T[:,4],T[:,1]],np.c_[T[:,4],T[:,2]],np.c_[T[:,3],T[:,2]]],1);return Q,U,N,A
def bough(full):      # one bough lying along x, one long: side branches both ways, more hanging under it; twigs all along
    P=[];A=[];S=[];ln=[]
    def put(a,b,hang):
        m=max(2,int(np.linalg.norm(b-a)/.050*full));dr=nz(b-a)
        for t in np.linspace(.12,1,m):
            q=a+(b-a)*t
            for e in((-1,1) if t<.97 else(0,)):
                side=nz(np.cross([0,0,1.],dr)) if not hang else np.array([1.,0,0]);v=nz(dr*g.uniform(.7,1.1)+side*e*g.uniform(.45,.95)+np.array([0,0,g.normal(-.10,.16)]));P.append(q);A.append(v);S.append(nz(np.cross(v,nz(np.array([g.normal(0,.35),g.normal(0,.35),1.]))if not hang else nz(np.array([g.normal(0,.4),1.,g.normal(0,.4)])))));ln.append(g.uniform(.085,.135)*(1-.25*t))
    for x in np.arange(.10,.97,.052):
        w=.42*np.sin(np.pi*min(1,(x+.10)*.93))**.8*g.uniform(.72,1.08)
        for e in(-1,1): o=np.array([x,0,0]);put(o,o+np.array([w*g.uniform(.55,.8),e*w,-.16*w]),False)
        for _ in range(2): o=np.array([x+g.uniform(-.03,.03),g.normal(0,.05),0]);put(o,o+np.array([g.uniform(.01,.07),g.normal(0,.03),-g.uniform(.45,1.)*.36*np.sin(np.pi*min(1,x*.8+.22))]),True)
    put(np.array([.7,0,0]),np.array([.93,0,0]),False);P,A,S=map(np.array,(P,A,S));return twig(P,A,S,nz(np.cross(S,A)),np.array(ln))
B=[bough(1.) for _ in range(4)]
def bend(P,s):      # s: root x,y,z; way; long; rise at the root, droop, tip up; roll
    x,y,z=P[...,0],P[...,1],P[...,2];X=x*s[4]*np.cos(s[5]*.8);Z=s[4]*(np.sin(s[5])*x-s[6]*x*x+s[7]*np.maximum(x-.55,0)**2*2)+z*s[4]*.95;Y=y*s[4];c,t=np.cos(s[3]),np.sin(s[3]);return np.stack([s[0]+X*c-Y*t,s[1]+X*t+Y*c,s[2]+Z],-1)
env=lambda z:.195*np.maximum(0,1-z)**.75
def tree(k):
    n,lo,rag,dr=[(168,.05,.20,.30),(142,.09,.42,.44),(156,.06,.30,.36)][k];o=[];a=g.uniform(0,6)
    for i in range(n):
        z=lo+(.965-lo)*(i/n)**.86+g.normal(0,.006);a+=2.39996+g.normal(0,.35);R=env(z)*(1-rag*g.uniform(0,1)**1.4)*(.90+.10*np.sin(z*46+k*2))
        if R<.012: R=.012
        o.append([0,0,z,a,R,np.interp(z,[0,.35,.75,1],[-.10,.10,.45,1.0])+g.normal(0,.07),dr*np.interp(z,[0,.6,1],[1.25,.9,.2]),g.uniform(.2,.5),g.integers(0,4)])
        # the bough's sag counts from its root, so lift the root by half of it: tiers stay where they were asked for
    return np.array(o)
TR=[tree(k) for k in range(3)]
def shot(q,R,x0,y0,k,W,H,ss=3):
    Q,U,N,A=[np.ascontiguousarray(a,np.float32) for a in q];w,h=W*ss,H*ss;Z=np.full((h,w),-1e9,np.float32);O=np.zeros((h,w,5),np.float32);R=np.asarray(R,np.float32).copy();L(len(Q),p(Q),p(U),p(N),p(A),p(TX),TX.shape[0],w,h,p(R),cf(x0),cf(y0),cf(k*ss),p(Z),p(O));return Z,O
def finish(Z,O,R,crown,W,H,span,ss=3):      # shade among the boughs from how deep a spot lies behind what is round it; then down to size
    m=(Z>-1e8).astype(np.float32);z=np.where(m>0,Z,0);occ=0
    for r,w in((W*ss*.012,.5),(W*ss*.045,.6)): b=cv2.GaussianBlur(m,(0,0),r)+1e-4;q=cv2.GaussianBlur(z,(0,0),r)/b;occ=occ+w*np.clip((q-z)/span,0,1)*np.clip(b*1.3,0,1)
    N=nz(O[...,1:4]);N=nz(N*.75+crown) if crown is not None else N;v=N@np.asarray(R,float).T;li=O[...,0]*np.clip(1-occ,.12,1);c=np.dstack([v[...,0]*.5+.5,v[...,1]*.5+.5,li])*m[...,None];c=cv2.resize(c.astype(np.float32),(W,H),interpolation=3);a=cv2.resize(m,(W,H),interpolation=3)[...,None];x=np.where(a>.02,c/np.maximum(a,.02),0);w=(a>.02).astype(np.float32);x=x*w
    for r in(1,2,4,9,20): b=cv2.GaussianBlur(np.dstack([x,w]),(0,0),r);f=(b[...,:3]/np.maximum(b[...,3:],1e-4));k=w<.5;x=np.where(k,f*(b[...,3:]>1e-3),x);w=np.where(k,(b[...,3:]>1e-3)*1.,w)
    return np.dstack([np.where(w>.5,x,[.5,.5,.3]),np.clip(a*1.25,0,1)])
def save(f,a): cv2.imwrite(AS+f,(np.clip(a[...,[2,1,0,3]],0,1)*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84]);print(f,a.shape,os.path.getsize(AS+f)//1000,'KB')
# boughs, four across. from above, 384 square: x -.02..1.06 right, y +-.54 up; under them hanging, 384 x 192: z .14 at the top to -.40
at=np.zeros((576,1536,4),np.float32)
for i,b in enumerate(B):
    c=i*384;Z,O=shot(b,[[1,0,0],[0,1,0],[0,0,1]],-.02,.54,384/1.08,384,384);at[:384,c:c+384]=finish(Z,O,[[1,0,0],[0,1,0],[0,0,1]],None,384,384,.12)
    Z,O=shot(b,[[1,0,0],[0,0,1],[0,-1,0]],-.02,.14,384/1.08,384,192);at[384:,c:c+384]=finish(Z,O,[[1,0,0],[0,0,1],[0,-1,0]],None,384,192,.3)
save('bough.webp',at)
def grow(k):
    Q=[];U=[];N=[];A=[]
    for s in TR[k]: b=B[int(s[8])];q=bend(b[0],s);Q.append(q);U.append(b[1]);a=nz(q[:,3]-q[:,0]);A.append(a);N.append(nz(np.cross(q[:,1]-q[:,0],a)))
    h=[]      # the trunk, as flat strips of bark facing eight ways
    for i in range(8):
        a=i*np.pi/4;c,t=np.cos(a),np.sin(a)
        for z in np.arange(0,.94,.02): w=.0125*(1-z)**.8+.0010;v=np.array([[c*w-t*w*.42,t*w+c*w*.42,z],[c*w+t*w*.42,t*w-c*w*.42,z],[c*w+t*w*.42,t*w-c*w*.42,z+.0201],[c*w-t*w*.42,t*w+c*w*.42,z+.0201]]);h.append((v,np.array([c,t,0.])))
    V=np.array([x[0] for x in h]);uu=np.zeros((len(h),4,2));f=(np.arange(len(h))*.0137)%.8;uu[:,:,0]=[.045,.10,.10,.045];uu[:,:2,1]=f[:,None]+.03;uu[:,2:,1]=f[:,None];return np.concatenate(Q+[V]),np.concatenate(U+[uu]),np.concatenate(N+[np.array([x[1] for x in h])]),np.concatenate(A+[np.tile([0,0,1.],(len(h),1))])
TB=TX[:,:220].copy();b=TB[...,2].astype(np.float32);TX[:,:220,2]=np.clip(b*.36,0,255);TX[:,:220,3]=255
im=np.zeros((1792,2048,4),np.float32);im[...,:3]=[.5,.5,.3]
for k in range(3):
    q=grow(k);print('tree',k,len(q[0]),'twigs, widest',np.hypot(q[0][...,0],q[0][...,1]).max().round(3),'over the outline',(np.hypot(q[0][...,0],q[0][...,1])-.2*np.maximum(0,1-q[0][...,2])**.75).max().round(3))
    def one(R,x0,y0,s,W,H,span,top=False):
        Z,O=shot(q,R,x0,y0,s,W,H);h,w=Z.shape;yy,xx=np.mgrid[0:h,0:w];a=(xx+.5)/s/3+x0;b=y0-(yy+.5)/s/3;X=a[...,None]*np.array(R[0])+b[...,None]*np.array(R[1])+np.where(Z>-1e8,Z,0)[...,None]*np.array(R[2]);c=nz(np.dstack([X[...,0],X[...,1],np.hypot(X[...,0],X[...,1])*.35+.004]));return finish(Z,O,R,c*1.15,W,H,span)
    for i in range(8): a=i*np.pi/4;c,t=np.cos(a),np.sin(a);im[k*512:k*512+512,i*256:i*256+256]=one([[-t,c,0],[0,0,1],[c,t,0]],-.25,.99,512.,256,512,.10)
    im[1536:1792,k*256:k*256+256]=one([[1,0,0],[0,1,0],[0,0,1]],-.21,.21,256/.42,256,256,.35)
save('tree.webp',im);json.dump([[[round(float(v),4) for v in s[2:]] for s in t] for t in TR],open(AS+'trees.json','w'),separators=(',',':'))
prev=lambda a:((a[...,2:3]*np.array([.6,1.,.75])*1.3*(.45+.9*np.clip((a[...,:2]*2-1)@np.array([.6,.5]),0,1))[...,None]*a[...,3:]+.30*(1-a[...,3:]))*255).clip(0,255).astype(np.uint8)
cv2.imwrite('/tmp/a4/tree.jpg',np.vstack([prev(im[:512,:1536]),prev(im[512:1024,:1536]),prev(im[1024:1536,:1536])]));cv2.imwrite('/tmp/a4/bough.jpg',prev(at))
