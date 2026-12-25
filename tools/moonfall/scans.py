# The scanned surfaces (Poly Haven, CC0): python3 scans.py  ->  assets/moonfall/{cliff,slate,moor}.webp
# cliff, slate: r,g which way the rock faces (right, up), b how light it is. moor: r grass, g heather's ground, b mown turf (how light).
# Only their relief and grain are used: the colours stay the course's own (moon-shaders.js).
import json,os,urllib.request as u
import numpy as np,cv2
D='data/scans/';AS='../../assets/moonfall/';os.makedirs(D,exist_ok=True);G=lambda x:u.urlopen(u.Request(x,headers={'User-Agent':'vibegolf'}),timeout=60).read()
def pic(n,k):
    f=f'{D}{n}_{k}.jpg'
    if not os.path.exists(f):open(f,'wb').write(G(json.loads(G('https://api.polyhaven.com/files/'+n))[k]['2k']['jpg']['url']))
    return cv2.resize(cv2.imread(f),(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32)/255
def even(a,s,mid,sd):      # take out what is lighter or darker over a wide patch, so the repeat doesn't show
    b=np.tile(a,(3,3));b=cv2.resize(cv2.GaussianBlur(cv2.resize(b,None,fx=.125,fy=.125,interpolation=3),(0,0),s/8),(3072,3072))[1024:2048,1024:2048];a=a-b*.8;return np.clip((a-a.mean())/a.std()*sd+mid,0,1)
lum=lambda n:cv2.cvtColor(pic(n,'Diffuse'),cv2.COLOR_BGR2GRAY)
def save(f,r,g,b):cv2.imwrite(AS+f,(np.dstack([b,g,r])*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,86]);print(f,os.path.getsize(AS+f)//1000,'KB')
for f,n,s in(('cliff.webp','marble_cliff_03',220),('slate.webp','lichen_rock',160)):
    m=pic(n,'nor_gl');save(f,m[...,2],m[...,1],even(lum(n)*pic(n,'AO')[...,0]**1.4,s,.5,.17))
save('moor.webp',even(lum('leafy_grass')*pic('leafy_grass','AO')[...,0],90,.5,.17),even(lum('forest_leaves_02')*pic('forest_leaves_02','AO')[...,0],90,.5,.17),even(lum('sparse_grass'),90,.5,.15))
