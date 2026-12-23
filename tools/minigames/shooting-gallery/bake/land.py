# the land as a volume: ledges cut in flat beds. usage: land.py backwoods|oldwest
import numpy as np,json,sys
from scipy.ndimage import gaussian_filter as gf,map_coordinates,zoom
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
S=sys.argv[1];J=json.load(open('out/'+S+'.json'));W=S=='oldwest'
V=.6;X0,X1,D0,D1,Y0,Y1=-105,105,2,232,-9,(48 if W else 46)
xs=np.arange(X0,X1,V,np.float32);ds=np.arange(D0,D1,V,np.float32);ys=np.arange(Y0,Y1,V,np.float32)
XX,DD=np.meshgrid(xs,ds,indexing='ij')
def n2(sc,seed,oct=3):
    r=np.random.default_rng(seed);o=0;a=1;t=0
    for k in range(oct):
        s=sc/2**k;g=r.standard_normal((int((X1-X0)/s)+4,int((D1-D0)/s)+4));o=o+a*map_coordinates(g,np.meshgrid((xs-X0)/s+1,(ds-D0)/s+1,indexing='ij'),order=3,mode='nearest');t+=a*a;a*=.5
    return (o/np.sqrt(t)).astype(np.float32)
sm=lambda e0,e1,x:(lambda t:t*t*(3-2*t))(np.clip((x-e0)/(e1-e0),0,1))
# ---- the ground between the ledges
if W:
    G=-6+.5*n2(30,1)*sm(20,60,DD)+sm(60,110,DD)*1.2
    G+=sm(150,230,DD)*7*sm(-20,40,XX)+sm(170,232,DD)*sm(20,-60,XX)*16
else:
    ax=np.abs(XX-2)
    G=-6+.35*n2(22,1)+sm(24,62,ax-DD*.10)*(9+DD*.10)+sm(52,105,ax)*(15+4*n2(50,2))+sm(150,232,DD)*20
    # the creek: a channel wandering down the middle, in the cause of it all
    cx=np.interp(ds,[0,18,34,50,63,76,88,99,140,160,232],[2,-1,1,3,4.5,4,4,4,1,2,6]);cw=np.interp(ds,[0,30,42,50,58,64,76,90,99,108,139,150,160,170,232],[3.5,3.5,13,17,13,3,4,3,6,3,3.5,13,15,12,4])
    ch=np.abs(XX-cx)/cw+.10*n2(9,4)
# ---- rock: each ledge a bed or three of the same stack
wx=XX+1.5*n2(16,5)+.5*n2(4,6);wd=DD+1.5*n2(16,7)+.5*n2(4,8)
A=[]
for s in J['SLABS']:
    if s['d']-s['rz']>D1 or s['i']==0 and not W: continue
    p=(s.get('p') or 2);p=max(p,2.6);k=1.0
    if abs(s['x'])>62:k=1.12
    r=((np.abs(wx-s['x'])/(s['rx']*k))**p+(np.abs(wd-s['d'])/(s['rz']*k))**p)**(1/p)
    A.append(((1-r)*min(s['rx'],s['rz'])*k,s['y0']-3,s['y1']))
if not W: # the back ledge the pond and the lookout stand on, run into the hills
    b=np.minimum(wd-191,95-np.abs(wx-5));A.append((b,-9,16.5));A.append((np.minimum(wd-143,34-np.abs(wx)),-9,11.2))
PAD=dict(backwoods={'Hound dog':0,'Barn owl':0,'Raccoon':0,'Eagle’s nest':0,'Turtle on a log':0,'Beehive':0,'Black bear':0,'Treehouse':0,'Buck':0,'Outhouse':0,'Rocking chair':0,'Campfire':0,'Tent':0,'Bullfrog':0,'Scarecrow':0},oldwest={'Pack mule':0,'Dynamite crate':0,'Lower adit':0,'Tunnel lantern':0,'Town flag':0,'Vulture':0,'Perched hawk':0,'Jail door':0,'Hoist bucket':0,'Headframe wheel':0})[S]
for t in J['T']:
    if t['name'] in PAD:
        fy=t['y']-t['h']/2;rx,rz=t['w']*.62+.8,3.4;r=((np.abs(XX-t['x'])/rx)**2.6+(np.abs(DD-t['d']-2.0)/rz)**2.6)**(1/2.6);A.append(((1-r)*min(rx,rz)+.9,fy-11,fy))
rng=np.random.default_rng(5);beds=[];y=-14.
while y<60:h=rng.uniform(1.0,3.0);beds.append((y,y+h));y+=h
E=np.array([b[0] for b in beds])
def cells(sz,seed):
    g=np.random.default_rng(seed);m=int((X1-X0)*(D1-D0)/sz**2);P=np.c_[g.uniform(X0,X1,m),g.uniform(D0,D1,m)];q=cKDTree(P).query(np.c_[XX.ravel(),DD.ravel()],2);return q[1][:,0].reshape(XX.shape),m,(q[0][:,1]-q[0][:,0]).reshape(XX.shape).astype(np.float32)
CI=[cells(4.2,31),cells(6.5,32),cells(3.4,33)]
bt=[np.random.default_rng(40+i).uniform(-.8,.9,(len(beds),c[1])).astype(np.float32) for i,c in enumerate(CI)]
bo=np.random.default_rng(9).uniform(-1.1,.7,len(beds))
F=np.empty((len(xs),len(ds),len(ys)),np.float32);R=np.zeros(F.shape,bool)
for k,yy in enumerate(ys):
    i=int(np.clip(np.searchsorted(E,yy)-1,0,len(beds)-1));c=CI[i%3];off=bo[i]+bt[i%3][i,c[0]]-.7*np.exp(-c[2]/.35)-.5*np.exp(-min(yy-beds[i][0],beds[i][1]-yy)/.25)
    f=np.full(XX.shape,-9.,np.float32)
    for a,y0,y1 in A:
        if yy<y0 or yy>y1+2: continue
        f=np.maximum(f,np.minimum(a+off,(y1-yy)*1.0))
    g=(G-yy)*.8
    if not W:
        lev=np.where(DD>142,10.4,np.where(DD>89,.9,np.where(DD>63.5,-4.7,-6.9)));cut=np.maximum(ch-1,(lev-yy)*.6) ;cut=np.where(ch<1.3,cut,9)
        f=np.minimum(f,cut*1.2);g=np.minimum(g,cut*1.2)
    F[:,:,k]=np.maximum(f,g);R[:,:,k]=f>g-.05
F=gf(F,.45)
top=np.full(XX.shape,-9.,np.float32)
for k in range(len(ys)-1):
    a,b=F[:,:,k],F[:,:,k+1];m=(a>0)&(b<=0);top[m]=(ys[k]+V*a/(a-b+1e-6))[m]
at=lambda x,d:top[np.clip(np.round((np.asarray(x)-X0)/V).astype(int),0,len(xs)-1),np.clip(np.round((np.asarray(d)-D0)/V).astype(int),0,len(ds)-1)]
for t in J['T']:
    foot=t['y']-t['h']/2;g=at(t['x']+np.linspace(-t['w']*.35,t['w']*.35,7),t['d']+1.0);print(f"{t['name']:18s} foot {foot:6.1f}  ground {g.min():6.1f}..{g.max():6.1f}")
np.savez_compressed('out/land_'+S+'.npz',top=top,xs=xs,ds=ds,G=G)
v,fc,_,_=marching_cubes(np.pad(F,1,constant_values=-3),0.);v=((v-1)*V+np.array([X0,D0,Y0])).astype(np.float32)
q=v[fc];keep=~((q[:,:,1].max(1)>D1-1.5)|(np.abs(q[:,:,0]).max(1)>X1-1.5)|(q[:,:,1].min(1)<D0+.7)|(q[:,:,2].min(1)<Y0+.7));fc=fc[keep]
np.savez('out/rock_'+S+'.npz',v=v,f=fc.astype(np.int32));print(v.shape,fc.shape)
