import json,numpy as np,cv2,cairocffi as C
from scipy.ndimage import map_coordinates,maximum_filter
m=json.load(open('data/meta.json'));x0,y0,R,w,h=m['near'];Z=np.memmap('data/Z.f32',np.float32,'r',shape=(h,w));MK=np.memmap('data/mask.i16',np.int16,'r',shape=(h,w,4));H=json.load(open('data/holes.json'))
WANT={1:(-5,-4),2:(2,-17),3:(-1,-14),4:(9,-12),5:(8,-7),6:(17,0),7:(-1,14),8:(9,8),9:(-7,3)}
for q in H:
    p=np.array(q['pin']);u=np.array(q['u']);v=np.array([u[1],-u[0]]);S_=np.arange(-46,34.01,.5);T_=np.arange(-40,40.01,.5);T,S=np.meshgrid(T_,S_[::-1]);X=p[0]+u[0]*S+v[0]*T;Y=p[1]+u[1]*S+v[1]*T
    g=lambda A,o=1:map_coordinates(np.asarray(A,np.float32),[(Y-y0)/R,(X-x0)/R],order=o);a,b=int((p[1]-60-y0)/R),int((p[0]-60-x0)/R);sub=lambda A:map_coordinates(np.asarray(A[a:a+240,b:b+240],np.float32),[(Y-y0)/R-a,(X-x0)/R-b],order=1)
    z=sub(Z);G=sub(MK[...,1])/100;B=sub(MK[...,2])/100;F=sub(MK[...,0])/100;zs=cv2.GaussianBlur(z,(0,0),1.2);gy,gx=np.gradient(zs,.5);sl=100*np.hypot(gx,gy);sm=cv2.blur(sl.astype(np.float32),(9,9));mx=maximum_filter(sm,5)
    ok=(G>3.6)&(mx<2.8);wd=WANT[q['n']]
    if not ok.any(): ok=(G>3)&(mx<3.6)
    d=np.hypot(S-wd[0],T-wd[1]);d[~ok]=1e9;i=np.unravel_index(d.argmin(),d.shape);pk=[i]
    while len(pk)<4:
        dd=np.min([np.hypot(S-S[k],T-T[k]) for k in pk],0);dd[~ok]=-1;k=np.unravel_index(dd.argmax(),dd.shape)
        if dd[k]<8: break
        pk.append(k)
    q['flag']=[float(X[i]),float(Y[i])];q['pins']=[[float(X[k]),float(Y[k])] for k in pk];q['pslope']=round(float(sm[i]),1);print(q['no'],q['name'],'pin slope',q['pslope'],'pins',len(pk),'share under 3%',round(float((sl[G>0]<3).mean()*100)),'relief cm',round(float(np.ptp(zs[G>0])*100)))
    # the picture: height in colour, a line every 10 cm, arrows downhill
    k=5;W_,H_=T.shape[1]*k,T.shape[0]*k;U=lambda A:cv2.resize(A.astype(np.float32),(W_,H_),interpolation=cv2.INTER_CUBIC);Gz=U(G);Bz=U(B);Fz=U(F);zz=U(zs);im=np.zeros((H_,W_,3),np.float32);im[:]=(214,226,205);im[Fz>0]=(178,205,158)
    lo,hi=zs[G>0].min(),zs[G>0].max();t=np.clip((zz-lo)/(hi-lo),0,1);cm=np.array([[38,92,112],[70,140,120],[140,186,110],[226,214,120],[232,160,84]],float);tt=t*4;ii=np.clip(tt.astype(int),0,3);fr=(tt-ii)[...,None];col=cm[ii]*(1-fr)+cm[ii+1]*fr;im[Gz>0]=col[Gz>0];im[Bz>0]=(246,238,218)
    K=sub(np.memmap('data/kind.u8',np.uint8,'r',shape=(h,w)).astype(np.float32)[a:a+240,b:b+240] if 0 else np.asarray(np.memmap('data/kind.u8',np.uint8,'r',shape=(h,w)),np.float32) if 0 else Z*0) if 0 else None
    im8=np.clip(im,0,255).astype(np.uint8).copy();lv=np.arange(np.floor(lo*10)/10,hi+.1,.1)
    for n_,l in enumerate(lv):
        cs,_=cv2.findContours(((zz>l)&(Gz>-.0)).astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE)
        for c in cs:
            pts=c[:,0];kp=(Gz[pts[:,1],pts[:,0]]>.35)
            for s0 in range(len(pts)-1):
                if kp[s0] and kp[s0+1]: cv2.line(im8,tuple(map(int,pts[s0])),tuple(map(int,pts[s0+1])),(30,60,60) if 1 else 0,1,cv2.LINE_AA)
    for A,c_,th in((Gz,(24,70,50),2),(Bz,(150,130,95),1)):
        cs,_=cv2.findContours((A>0).astype(np.uint8),cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE);cv2.drawContours(im8,cs,-1,c_,th,cv2.LINE_AA)
    for r in range(8,T.shape[0],9):
        for c_ in range(8,T.shape[1],9):
            if G[r,c_]>1.8 and sl[r,c_]>.8:
                L=min(6+sl[r,c_]*2.6,26);d_=-np.array([gx[r,c_],gy[r,c_]])/(np.hypot(gx[r,c_],gy[r,c_])+1e-9);a_=np.array([c_*k,r*k]);cv2.arrowedLine(im8,tuple(np.int32(a_-d_*L/2)),tuple(np.int32(a_+d_*L/2)),(15,30,30),1,cv2.LINE_AA,tipLength=.38)
    for n_,(r,c_) in enumerate(pk): cv2.circle(im8,(int(c_)*k,int(r)*k),8,(255,255,255),-1,cv2.LINE_AA);cv2.circle(im8,(int(c_)*k,int(r)*k),8 if n_ else 9,(190,40,30) if n_==0 else (60,60,60),-1 if n_==0 else 2,cv2.LINE_AA)
    cv2.putText(im8,'10 yd',(18,H_-30),0,.55,(40,50,50),1,cv2.LINE_AA);cv2.line(im8,(18,H_-18),(18+int(9.144/.5*k),H_-18),(40,50,50),2)
    cv2.arrowedLine(im8,(W_//2,H_-14),(W_//2,H_-60),(255,255,255),4,cv2.LINE_AA,tipLength=.4);cv2.imwrite(f"out/green-{q['no']}.webp",im8[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,88])
json.dump(H,open('data/holes.json','w'))
