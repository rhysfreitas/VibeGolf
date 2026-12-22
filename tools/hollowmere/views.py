import json,numpy as np
from scipy.ndimage import map_coordinates
H=json.load(open('data/holes2.json'));Z=np.load('data/land.npz');G,FS=Z['G'],Z['FS'];X0,Y0=-100,20
g=lambda A,x,y:float(map_coordinates(A,[[y-Y0],[x-X0]],order=1)[0]);out={}
def P(n,p,l,f=62,ex=1.,den=.0014,bmk=1.): out[n]=dict(bmk=bmk,pos=[float(v) for v in p],look=[float(v) for v in l],fov=f,ex=ex,den=den)
def tee(h,k='line',back=-3.6,up=2.2,lz=0,f=62,to=None,**q):
    A=FS if h['lev']=='S' else G;a=np.array(h['tees'][0],float);b=np.array(to or h[k][1],float);u=(b-a)/np.hypot(*(b-a));p=a-u*back;P(f"{h['n']}t",[*p,h['tz']['0']+up],[*b,(g(A,*b) if len(b)<3 else b[2])+lz],f,**q)
h={q['n']:q for q in H}
exec(open('poses.txt').read())
json.dump(out,open('data/poses.json','w'));print(' '.join(out))
