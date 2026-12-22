exec(open('land.py').read())
import csv
prof={}
def Zat(h,x,y): return samp(FS if h['lev']=='S' else G,x,y)
for h in H:
    P=np.array(h['line'],float);d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];s=np.arange(0,d[-1]+1,3.);x=np.interp(s,d,P[:,0]);y=np.interp(s,d,P[:,1]);z=Zat(h,x,y)
    if h['n']==7: A=np.load('data/A.npy',mmap_mode='r');k=y>795;z=np.where(k,samp(FS,x,y),z)
    if h['n']==3: z=np.where(samp(DB,x,y)<0,samp(FB,x,y),samp(G,x,y))
    A_=LV[h['lev']];ll=[]
    for a,b in zip(P[:-1],P[1:]):
        L=np.hypot(*(b-a));u=(b-a)/L
        for k in np.arange(0,L,2):
            o_=np.arange(-30,31,3.);X=a[0]+u[0]*k+u[1]*o_;Y=a[1]+u[1]*k-u[0]*o_;m=(samp(A_['F'],X,Y)<0)&(samp(A_['B'],X,Y)>0)
            if m.any(): X=X[m];Y=Y[m];gx_=(Zat(h,X+1,Y)-Zat(h,X-1,Y))/2;gy_=(Zat(h,X,Y+1)-Zat(h,X,Y-1))/2;ll+=list(np.abs(gx_*u[1]-gy_*u[0])*100)
    ll=np.array(ll);prof[h['n']]=dict(s=np.round(s/.9144,1).tolist(),z=np.round(z,1).tolist(),lev=round(float((ll<1).mean()*100)) if len(ll) else None,side=round(float(np.median(ll)),1) if len(ll) else None);g_=h['green'][0];r=samp(LV[h['lev']]['G'],GX,GY,0)<-3 if 0 else None
    e=1.;px=(Zat(h,g_[0]+e,g_[1])-Zat(h,g_[0]-e,g_[1]))/2;py=(Zat(h,g_[0],g_[1]+e)-Zat(h,g_[0],g_[1]-e))/2;print(h['n'],h['name'],h['yds'],h.get('byd'),'tee-green',round(z[0]-0),round(z[-1]),'level%',prof[h['n']]['lev'],'side',prof[h['n']]['side'],'pin%',round(100*np.hypot(px,py),1))
json.dump(prof,open('data/prof.json','w'))
