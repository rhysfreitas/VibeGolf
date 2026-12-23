import json,numpy as np
from scipy.ndimage import map_coordinates
m=json.load(open('data/meta.json'));x0,y0,R,w,h=m['near'];Z=np.memmap('data/Z.f32',np.float32,'r',shape=(h,w));K=np.memmap('data/lie.u8',np.uint8,'r',shape=(h,w));H=json.load(open('data/holes.json'))
def s_(A,x,y,o=1):
    x=np.atleast_1d(np.asarray(x,float));y=np.atleast_1d(np.asarray(y,float));i=(x-x0)/R;j=(y-y0)/R;a,b=int(j.min())-2,int(j.max())+3;c,d=int(i.min())-2,int(i.max())+3
    return map_coordinates(np.asarray(A[max(a,0):b,max(c,0):d],float),[j-max(a,0),i-max(c,0)],order=o,mode='nearest')
out=[]
for h_ in H:
    P=np.array(h_['line'],float);d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];s=np.arange(0,d[-1]+1,3.);x=np.interp(s,d,P[:,0]);y=np.interp(s,d,P[:,1]);z=s_(Z,x,y);z[z<0]=0;ll=[]
    for a,b in zip(P[:-1],P[1:]):
        L=np.hypot(*(b-a));u=(b-a)/L
        for k in np.arange(0,L,2):
            o=np.arange(-40,41,3.);X=a[0]+u[0]*k-u[1]*o;Y=a[1]+u[1]*k+u[0]*o;q=np.round(s_(K,X,Y,0)).astype(int)==4
            if q.any(): X=X[q];Y=Y[q];g=(s_(Z,X-u[1]*2,Y+u[0]*2)-s_(Z,X+u[1]*2,Y-u[0]*2))/4;ll+=list(abs(g)*100)
    ll=np.array(ll or [0.]);p=h_['flag'];sl=100*np.hypot(s_(Z,p[0]+1.5,p[1])-s_(Z,p[0]-1.5,p[1]),s_(Z,p[0],p[1]+1.5)-s_(Z,p[0],p[1]-1.5))[0]/3
    zt=[float(s_(Z,*t)[0]) for t in h_['tees']];rise=float(s_(Z,*p)[0]-zt[0])
    from shapely.geometry import Polygon as PG
    gp=PG(h_['green']);bx=gp.bounds;xx,yy=np.meshgrid(np.arange(bx[0],bx[2],1.),np.arange(bx[1],bx[3],1.));import shapely
    ins=shapely.contains_xy(gp,xx,yy);X_,Y_=xx[ins],yy[ins];zz=s_(Z,X_,Y_);A_=np.c_[X_-X_.mean(),Y_-Y_.mean(),np.ones(len(X_))];q_,*_=np.linalg.lstsq(A_,zz,rcond=None);res=zz-A_@q_;sg=100*np.hypot(s_(Z,X_+1,Y_)-s_(Z,X_-1,Y_),s_(Z,X_,Y_+1)-s_(Z,X_,Y_-1))/2;ev=np.linalg.eigvalsh(np.cov(np.c_[X_,Y_].T))
    dd_=[round(PG(b['p']).distance(gp)) for b in h_['bk']];G_=dict(area=len(X_),fill=round(gp.area/gp.convex_hull.area,2),long=round(float((ev[1]/ev[0])**.5),1),rel=round(float(np.ptp(res))*100),tilt=round(float(np.hypot(*q_[:2]))*100,1),u3=round(float((sg<3).mean()*100)),sand=[d for d in dd_ if d<=14]);print('   green',G_)
    print(h_['no'],h_['name'],h_['yds'],'bold',h_['byd'],'tee z',round(zt[0]),'green z',round(float(s_(Z,*p)[0])),'rise',round(rise),'dead level %',round(float((ll<1).mean()*100)),'median side %',round(float(np.median(ll)),1),'pin %',round(sl,1))
    p=[float(v) for v in p];A=np.array(h_['line']+(h_['bold'] or [])+[q for r in (h_['routes'] or []) for q in r]+h_['tees']+[q for f in h_['fpoly'] for q in f[::6]],float);u=np.array(p)-np.array(h_['tees'][0]);u/=np.hypot(*u)
    r=np.array([u[1],-u[0]]);a_=A@u;b_=A@r;ca=(a_.min()+a_.max())/2;cb=(b_.min()+b_.max())/2;sz=max(np.ptp(a_)+70,np.ptp(b_)+70,170);c=u*ca+r*cb
    out.append(dict(g=G_,n=h_['n'],name=h_['name'],par=h_['par'],yds=h_['yds'],byd=h_['byd'],line=h_['line'],bold=h_['bold'],no=h_['no'],routes=h_['routes'],garea=h_['garea'],u=h_['u'],tees=h_['tees'],pin=p,up=u.tolist(),c=c.tolist(),w=float(sz),s=np.round(s/.9144).tolist(),z=np.round(z,1).tolist(),rise=round(rise)))
json.dump(out,open('page/holes.json','w'))
