import json,numpy as np,shapely
from shapely.geometry import Polygon as P
m=json.load(open('data/meta.json'));x0,y0,R,w,h=m['near'];Z=np.memmap('data/Z.f32',np.float32,'r',shape=(h,w));L=np.memmap('data/lie.u8',np.uint8,'r',shape=(h,w))
# sand by each green: area m2, gap to the green m, how far its floor is below the nearest edge of the green m
for q in sorted(json.load(open('data/holes.json')),key=lambda q:q['no']):
    G=P(q['green']);gz=[]
    for b in q['bk']:
        B=P(b['p']).buffer(0)
        a=B.bounds;i0,i1=int((a[0]-x0)/R)-3,int((a[2]-x0)/R)+4;j0,j1=int((a[1]-y0)/R)-3,int((a[3]-y0)/R)+4
        xx,yy=np.meshgrid(x0+np.arange(i0,i1)*R,y0+np.arange(j0,j1)*R);k=(L[j0:j1,i0:i1]==6)&shapely.contains_xy(B.buffer(1.5),xx,yy);z=Z[j0:j1,i0:i1]
        if not k.any(): gz.append('none');continue
        pts=shapely.points(xx[k],yy[k]);d=shapely.distance(pts,G).min()
        if d>14: continue
        near=pts[shapely.distance(pts,G).argmin()];ga=min(G.exterior.coords,key=lambda c:near.distance(shapely.Point(c)));zg=float(Z[int((ga[1]-y0)/R),int((ga[0]-x0)/R)])
        gz.append((round(k.sum()*R*R),round(float(d),1),round(zg-float(np.percentile(z[k],20)),1)))
    print(q['no'],q['name'],len(q['bk']),'in all; by the green',gz)
