# assets/canyon/land.bin: the whole canyon once, coarsely (a 5 m height map with its light, the river's distance map)
# assets/canyon/hole-N.bin: what is near hole N: walls by fineness, the arches, light for the hole's own ground, the
# shapes of the mown ground as distances, plants. All gzip; canyon-world.js reads them.
LC=5.;lx_=np.arange(X0+10,X1-10,LC,np.float32);ly_=np.arange(Y0+10,Y1-10,LC,np.float32);LX,LY=np.meshgrid(lx_,ly_);LZ=ground(LX,LY);LR=REG(LX,LY)
la,ls=light(LX,LY,LZ,1.6);B0=Blob();q=np.round((LZ+10)*50).astype(np.int32);dx=np.diff(q,axis=1,prepend=0).astype(np.int16)
hd=dict(x0=float(lx_[0]),y0=float(ly_[0]),cell=LC,nx=len(lx_),ny=len(ly_),h=B0.add(dx),sky=B0.add(la),sun=B0.add(ls),reg=B0.add(LR))
# the lodge by the last green, the trestle and its train
Zp=lambda x,y:float(ground(np.array([[x]],np.float32),np.array([[y]],np.float32))[0,0])
rv=np.round(np.clip(dR[::3,::3]*5,0,255)).astype(np.uint8);hd['river']=dict(o=B0.add(rv),x0=X0,y0=Y0,cell=3.,nx=rv.shape[1],ny=rv.shape[0],scale=5)
gm=np.stack([enc(dF[::2,::2]),enc(np.minimum(dG,dT)[::2,::2]),enc(dB[::2,::2]),enc(dW[::2,::2])]);hd['mask']=dict(o=B0.add(gm),nx=gm.shape[2],ny=gm.shape[1],x0=X0-1,y0=Y0-1,w=2.*gm.shape[2],h=2.*gm.shape[1])
hd['greens']=[[float(np.mean([g[0] for g in h['green']])),Zp(np.mean([g[0] for g in h['green']]),np.mean([g[1] for g in h['green']])),float(-np.mean([g[1] for g in h['green']]))] for h in H]
hd['sunDir']=[float(SUN[0]),float(SUN[1]),float(-SUN[2])]
hd['lodge']=dict(pos=[716.,Zp(716,356)+2.2,-356.],rot=-.35)
c0=np.array([960.,262.]);dd=np.array([-.80,.60])
c0=np.array([912.,214.]);dd=np.array([-.55,.835])
def rimof(sg):
    for t in np.arange(0,200,1.):
        q=c0+dd*t*sg
        if samp(dC,*q)<-4: return q
a_=rimof(-1);b_=rimof(1);zt=max(Zp(*a_),Zp(*b_))+.6;hd['trestle']=dict(a=[float(a_[0]),zt,float(-a_[1])],b=[float(b_[0]),zt,float(-b_[1])],legs=[[float((a_+(b_-a_)*t)[0]),Zp(*(a_+(b_-a_)*t)),float(-(a_+(b_-a_)*t)[1])] for t in np.linspace(0,1,13)])
open(AS+'land.bin','wb').write(pack(hd,B0.p));say('land.bin',os.path.getsize(AS+'land.bin')//1000,'kB','trestle',np.round(a_),np.round(b_))
tot=0
for h in H:
    n=h['n'];B_=Blob();K=KT[n];hd=dict(n=n,chunks=[],arches=[],tiles=[]);tri=[0,0,0]
    for wi,w in enumerate(WALLS):
        F_=strip(w,2);pr=F_['per'];nw=F_['nw']
        for k in range(nw):
            sl_=slice(k*pr,(k+1)*pr+1);
            if not F_['ok'][sl_].any(): continue
            pp=F_['pts'][sl_];d=K.query(pp)[0].min();
            Q=np.concatenate([np.c_[pp,F_['yt'][sl_]+1],np.c_[pp,(F_['yt']+F_['yb'])[sl_]/2],np.c_[pp,F_['yb'][sl_]+3]])
            if d>70 and not seen(h,Q): continue
            lod=0 if d<62 else 1 if d<330 else 2
            if w.name=='mesa': lod=max(lod,1) if d<200 else 2
            G=strip(w,lod);pr2=G['per'];a0=k*pr2;b0=min((k+1)*pr2+1+(1 if lod else 2),len(G['ok']));ok=G['ok'][a0:b0]
            i=0
            while i<len(ok):                              # runs of columns that stand
                if not ok[i]: i+=1;continue
                j=i
                while j<len(ok) and ok[j]: j+=1
                if j-i>2:
                    P=G['P'][a0+i:a0+j].astype(np.float64);P=np.stack([P[...,0],P[...,1],-P[...,2]],-1);org=np.floor(P.reshape(-1,3).min(0));qz=np.round((P-org)/.02).astype(np.int32)
                    hd['chunks'].append(dict(o=B_.add(np.stack([delta(qz[...,c]) for c in range(3)])),a=B_.add(np.round(np.clip(np.stack([G['sky'][a0+i:a0+j],G['sun'][a0+i:a0+j]]),0,1)*255).astype(np.uint8)),n=j-i,m=P.shape[1],s=round((a0+i)*G['ds'],2),ds=round(G['ds'],4),f=int(G['flip']),p=[int(v) for v in org],i=[round(float(v),2) for v in G['ins']],l=lod))
                    tri[lod]+=(j-i-1)*(P.shape[1]-1)*2
                i=j
    for q in ARCH:
        d=K.query(q['c'])[0]
        if d>900 or (d>200 and not seen(h,np.array([[q['c'][0],q['c'][1],q['y']+9]]))): continue
        P=q['P'].astype(np.float64);P=np.stack([P[...,0],P[...,1],-P[...,2]],-1);org=np.floor(P.reshape(-1,3).min(0));qz=np.round((P-org)/.02).astype(np.int32)
        hd['arches'].append(dict(o=B_.add(np.stack([delta(qz[...,c]) for c in range(3)])),uv=B_.add(np.round(np.moveaxis(q['UV'],-1,0)*1000).astype(np.int16)),a=B_.add(np.round(np.clip(np.stack([q['sky'],q['ap']]),0,1)*255).astype(np.uint8)),n=P.shape[0],m=P.shape[1],p=[int(v) for v in org]));tri[0]+=P.shape[0]*P.shape[1]*2
    # the far ground, in 80 m tiles
    nt=0
    for ty in range(0,len(ly_)-1,16):
        for tx in range(0,len(lx_)-1,16):
            xs=lx_[tx:tx+17];ys=ly_[ty:ty+17];c=[xs.mean(),ys.mean()];d=K.query(c)[0];zz=LZ[ty:ty+17:4,tx:tx+17:4];XX,YY=np.meshgrid(xs[::4],ys[::4])
            if d>140 and not seen(h,np.c_[XX.ravel(),YY.ravel(),zz.ravel()+1.5]): continue
            st=1 if d<150 else 2 if d<600 else 4;hd['tiles'].append([tx,ty,st]);nt+=2*(16//st)**2
    # light on the hole's own ground, every other node of its field
    f=OUTH[n-1]['field'];L,Wd,be,base=FR[n];ax=f['x0']+np.arange(0,f['nx']+1,2)*f['cell'];az=f['z0']+np.arange(0,f['nz']+1,2)*f['cell'];gx_,gz_=np.meshgrid(ax,az);X,Y=Wd(gx_,gz_);X=X.astype(np.float32);Y=Y.astype(np.float32);a,s=light(X,Y,ground(X,Y));hd['light']=dict(o=B_.add(np.stack([a,s])),nx=len(ax),nz=len(az))
    # the mown shapes as distances, half a metre a cell, in the course's own axes
    P=np.concatenate([dens(h['line'],20),np.array([t[:2] for t in h['tees']])]);x0,y0=np.floor(P.min(0)-62);x1,y1=np.ceil(P.max(0)+62);mx=np.arange(x0,x1,.5,np.float32)+.25;my=np.arange(y0,y1,.5,np.float32)+.25;MX,MY=np.meshgrid(mx,my)
    M_=np.stack([enc(samp(dF,MX,MY)),enc(np.minimum(samp(dG,MX,MY),samp(dT,MX,MY))),enc(samp(dB,MX,MY)),enc(samp(dW,MX,MY))]);hd['mask']=dict(o=B_.add(M_),nx=len(mx),ny=len(my),x0=float(x0),y0=float(y0),w=float(x1-x0),h=float(y1-y0))
    hd['props']={}
    for k,v in PROPS[n].items():
        o=v[:,0:3].min(0) if len(v) else np.zeros(3);o=np.floor(o);qv=np.stack([np.round((v[:,0]-o[0])*20),np.round((v[:,2]-o[2])*50),np.round((v[:,1]-o[1])*20),np.round(v[:,3]*1000),np.round(v[:,4]*1000),v[:,5]]).astype(np.uint16);hd['props'][k]=dict(o=B_.add(qv),n=len(v),p=[float(o[0]),float(o[2]),float(o[1])])
    open(AS+f'hole-{n}.bin','wb').write(pack(hd,B_.p));sz=os.path.getsize(AS+f'hole-{n}.bin');tot+=sz;say('hole',n,'chunks',len(hd['chunks']),'wall tris',tri,'far ground',nt,'kB',sz//1000)
say('all holes',round(tot/1e6,1),'MB')
