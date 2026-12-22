# python3 module.py : the course module, src/course/aerie.js: each hole's ground and surfaces as the ball meets them,
# tees, pins, targets, and the rock that hangs over the ground (field.over: the mountain over the 8th). After land.py and
# ./mesh (build.sh runs all of it in order). bake.py makes what is drawn, from the same shapes.
import base64,time,os
exec(open('land.py').read().split("if __name__=='__main__':")[0])
from skimage.measure import find_contours
T0_=time.time();ROOT='../../../'
say=lambda *a:print(f'{time.time()-T0_:5.0f}s',*a,flush=True)
edge=[np.fromfile(f'data/edge{L}.f32',np.float32).reshape(NY,NX) for L in range(3)];COL=[None]+[np.fromfile(f'data/cols{L}.f32',np.float32).reshape(NY//2,NX//2,2) for L in(1,2)]
WALL=[np.isin(layers[L]['own'],[i for i,b in enumerate(B) if b.get('wall') and b['layer']==L]) for L in range(3)]
HH={h['n']:h for h in json.load(open('data/holes.json'))}
def near_(A_,x,y,s=1): return A_[np.clip(np.round((y-Y0)/s).astype(int),0,A_.shape[0]-1),np.clip(np.round((x-X0)/s).astype(int),0,A_.shape[1]-1)]
# what a ball meets at a spot on a hole of layer L: 1 its own ground, 2 the top of a loose piece or a wall (lost), 0 open air
def stand(L,x,y):
    e=samp(edge[L],x,y);z=samp(layers[L]['T'],x,y);r=np.where(e<-.2,np.where(near_(WALL[L],x,y),2,1),0);e2=samp(edge[2],x,y);k=(r==0)&(e2<-.2);return np.where(k,2,r).astype(np.uint8),np.where(k,samp(layers[2]['T'],x,y),z)
CODES=['rough','fairway','fringe','tee','water','sand','desert','void','firstcut','waste']
def surfs(L,x,y,r):
    dg,df,dt,db,dr=[samp(A_[L],x,y) for A_ in(dG,dF,dT,dB,dR)];tf=np.minimum(np.minimum(df-7,dg-7),dt-3);s=np.full(x.shape,6,np.uint8)
    s[tf<0]=0;s[df<2]=8;s[df<0]=1;s[dg<2.6]=2;s[dg<0]=1;s[dt<0]=3;s[db<0]=5;s[dr<-.3]=4;s[r==2]=7;s[r==0]=7
    return s
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode();GAP=-32768
def packh(q):   # src/course/field-code.js packHeights
    q=q.astype(np.int32);p=np.zeros_like(q);Lf=np.zeros_like(q);Lf[:,1:]=q[:,:-1];U=np.zeros_like(q);U[1:]=q[:-1];UL=np.zeros_like(q);UL[1:,1:]=q[:-1,:-1]
    p[:,1:]=np.where((Lf==GAP)|(U==GAP)|(UL==GAP),Lf,Lf+U-UL)[:,1:];p[0,1:]=Lf[0,1:];p[1:,0]=U[1:,0];p[0,0]=0
    return np.where((q==GAP)|(p==GAP),q,q-p).astype(np.int16)
def loops(A_,x0,y0,st,lv=0.):
    o=[]
    for c in find_contours(A_,lv):
        if len(c)<8: continue
        p=np.c_[c[:,1]*st+x0,c[:,0]*st+y0];d=[p[0]]
        for q in p[1:]:
            if np.hypot(*(q-d[-1]))>.7: d.append(q)
        if len(d)>5: o.append(np.array(d))
    return o
CELL=1.5;OC=3.;OUTH=[];FR={};r2=lambda v:round(float(v),2)
for h in H:
    n=h['n'];LY=h['L'];hh_=HH[n];h['line']=hh_['line'];h['bold']=hh_['bold'];h['ty']=hh_['ty'];t=h['tz'][0];be=np.pi/2-t[2];c,s_=np.cos(be),np.sin(be);base=r2(t[3])
    def Lf(x,y,t=t,c=c,s_=s_): X=np.asarray(x,float)-t[0];Zz=-(np.asarray(y,float)-t[1]);return X*c+Zz*s_,-X*s_+Zz*c       # course -> hole frame
    def Wd(x,z,t=t,c=c,s_=s_): return t[0]+x*c-z*s_,t[1]-(x*s_+z*c)                                                        # and back
    FR[n]=(Lf,Wd,be,base)
    PT=np.concatenate([np.array(h[k],float) for k in('line','bold') if h.get(k)]+[np.array([q[:2] for q in h['tees']])]);lx,lz=Lf(PT[:,0],PT[:,1]);m=80
    x0=np.floor((lx.min()-m)/CELL)*CELL;z0=np.floor((lz.min()-m)/CELL)*CELL;nx=int((lx.max()+m-x0)/CELL)+1;nz=int((lz.max()+m-z0)/CELL)+1
    X,Y=Wd(*np.meshgrid(x0+np.arange(nx)*CELL,z0+np.arange(nz)*CELL));r,z=stand(LY,X,Y);s=surfs(LY,X,Y,r);hh=z-base;ok=r>0
    lo=np.floor(hh[ok].min());q=np.where(ok,np.round((hh-lo)*50),GAP).astype(np.int32)
    ox=np.arange(x0,x0+nx*CELL,OC);oz=np.arange(z0,z0+nz*CELL,OC);over=None
    if n==8:
        c_=near_(COL[1],*Wd(*np.meshgrid(ox,oz)),2);en=lambda a:np.where(a<-900,GAP,np.round((a-base)*10)).astype(np.int32);over=dict(cell=OC,nx=len(ox),nz=len(oz),lo=b64(packh(en(c_[...,0]))),hi=b64(packh(en(np.where(c_[...,0]<-900,-999,c_[...,1])))))
    gc=np.array(h['pin']);st=.4;ax=np.arange(gc[0]-45,gc[0]+45,st);ay=np.arange(gc[1]-45,gc[1]+45,st);AX,AY=np.meshgrid(ax,ay);GD=samp(dG[LY],AX,AY);lp=max(loops(GD,ax[0],ay[0],st),key=len)
    outl=lambda p:[[r2(a),r2(b)] for a,b in zip(*Lf(p[:,0],p[:,1]))]
    gm=np.argwhere(GD<-3.2);XY=np.c_[ax[gm[:,1]],ay[gm[:,0]]][::3];zf=lambda x,y:samp(layers[LY]['T'],x,y);sl=np.zeros(len(XY))     # pins: the flattest spots well inside, spread out
    for a in np.arange(8)/8*6.283:
        for q_ in(1.,1.6): sl=np.maximum(sl,np.abs(zf(XY[:,0]+q_*np.cos(a),XY[:,1]+q_*np.sin(a))-zf(XY[:,0],XY[:,1]))/q_)
    okp=XY[sl<.026]
    if len(okp)<4: okp=XY[np.argsort(sl)[:12]]
    pins=[okp[np.argmin(np.hypot(*(okp-gc).T))]]
    while len(pins)<4:
        d=np.min([np.hypot(*(okp-p).T) for p in pins],0);k=np.argmax(d)
        if d[k]<3.4: break
        pins.append(okp[k])
    bks=[]
    for b in h['bk']:
        c0=np.mean(b,0);bx=np.arange(c0[0]-40,c0[0]+40,.4);by=np.arange(c0[1]-40,c0[1]+40,.4);D=np.full((len(by),len(bx)),9.);pb=bunkp(b)
        from shapely import contains_xy,distance,points
        BX,BY=np.meshgrid(bx,by);D=samp(dB[LY],BX,BY);inb=contains_xy(pb.buffer(3),BX,BY);D=np.where(inb,D,9.)
        for p in loops(D,bx[0],by[0],.4):
            o=outl(p);cx_,cz_=np.mean(o,0);bks.append(dict(x=r2(cx_),z=r2(cz_),rx=r2(np.ptp([v[0] for v in o])/2),rz=r2(np.ptp([v[1] for v in o])/2),outline=o,keepGround=True,lie='sand'))
    pl=[[r2(v) for v in Lf(*p)] for p in pins];go=np.mean(outl(lp),0);yd_=dict(zip(SETS,h['ty']))
    tg=[dict(name=t_[0],x=r2(Lf(*t_[1])[0]),z=r2(Lf(*t_[1])[1]),**({'bold':True} if len(t_)>2 else {})) for t_ in TG[n]]+[dict(name='Green',pin=True,**({'bold':True} if n in BOLDG else {}))]
    H_=dict(n=n,name=h['name'],par=h['par'],heading=int(round(np.degrees(be)))%360,line=[[r2(v) for v in Lf(*p)] for p in h['line'][:-1]]+[pl[0]],tees={k:[r2(v) for v in Lf(*t_[:2])] for k,t_ in zip(SETS,h['tees'])},teePads={k:dict(w=7.2,l=6,h=.03) for k in SETS},yards=yd_,tips=dict(tee=[r2(v) for v in Lf(*h['tees'][4][:2])],yards=h['ty'][4]),pin=pl[0],
        targets=tg,drops=[],voidY=r2(min(lo,-10)-45),field=dict(x0=float(x0),z0=float(z0),cell=CELL,nx=nx,nz=nz,y0=float(lo),codes=CODES,pred=1,h=b64(packh(q)),s=b64(s),m=b64(np.uint8(np.where(r==1,1+(samp(edge[LY],X,Y)>-5),r+1)))),
        frame=dict(x=t[0],y=t[1],heading=round(float(np.degrees(be)),3),base=base),green=dict(x=r2(go[0]),z=r2(go[1]),outline=outl(lp),keepGround=True,apron=2.6,pins=pl),bunkers=bks,stance=dict(up=2.3,back=3.7,tees=SETS+['albatross']),rocks=[],plants=[],idea=list(IDEA[n]))
    if over: H_['field']['over']=over
    if n==8:                                                                                                              # the falls: a ball that flies into them is knocked down
        a,b=[A(p) for p in FALLS[0]['p']];mid=(a+b)/2+A([5.,1.]);u=b-a;w=float(np.hypot(*u));q0,q1=[A([float(v) for v in Lf(*p)]) for p in(a,b)];v=(q1-q0)/np.hypot(*(q1-q0));mm=[r2(k) for k in Lf(*mid)];H_['curtains']=[dict(x=mm[0],z=mm[1],w=round(w*.8,1),top=r2(FALLS[0]['z0']-base),tx=round(float(v[0]),3),tz=round(float(v[1]),3))]
    OUTH.append(H_);say('hole',n,nx,'x',nz,'pins',len(pl),'bunkers',len(bks))
if os.path.exists('data/bodies.json'):                   # the pines near the play, from bake.py
    for o,p in zip(OUTH,json.load(open('data/bodies.json'))):
        Lf=FR[o['n']][0];LY=H[o['n']-1]['L'];o['plants']=[dict(type='tableland',x=r2(Lf(a,b)[0]),z=r2(Lf(a,b)[1]),h=hh,cr=cr,low=lw,tr=tr,dy=round(z-float(stand(LY,np.array([a]),np.array([b]))[1][0]),2)) for a,b,z,hh,cr,lw,tr in p]
COURSE=dict(id='aerie',name='Glenn Aerie',theme='tableland',layout=2,altFt=0,wallSoak=.45,
  blurb='One great tableland tore loose, rose into the sky and broke apart on the way up. Play over the pieces: one split, one shattered, one tipped on end, one jammed between two cliffs, and the last on top of the mountain you just played under. The clouds are a stroke and a drop.',
  voidText=['Into the clouds','Ends in the clouds'],signature=dict(time='morning',wind='light',windFrom='random',weather='clear',temp='mild'),
  teeSets=[dict(id='eagle',name='Eagle',color='#2f5fa8',minDrive=260),dict(id='hawk',name='Hawk',color='#f2efe6',minDrive=230),dict(id='swift',name='Swift',color='#c94a3a',minDrive=200),dict(id='wren',name='Wren',color='#e0b84a',minDrive=0)],
  tipsSet=dict(id='albatross',name='Albatross',color='#23272d',minDrive=290))
js='''// Glenn Aerie (course.html?c=aerie): nine holes laid onto one tableland that broke apart as it rose, the land
// drawn first. GENERATED by tools/aerie/tableland/ (golf.py is the land's outlines and the golf, land.py its heights,
// module.py writes this): don't edit by hand. Each hole's ground is a sampled field (terrain.js prepField; gaps are open
// air, a cloud drop); the mountain over the 8th is field.over, its waterfall hole.curtains. Loose pieces and the cliffs'
// tops are 'void' (lost up there). aerie-world.js draws it from assets/aerie/.
export const COURSE = %s;
export const HOLES = %s;
'''%(json.dumps(COURSE,separators=(',',':'),ensure_ascii=False),json.dumps(OUTH,separators=(',',':'),ensure_ascii=False,default=float))
open(ROOT+'src/course/aerie.js','w').write(js);say('module',round(len(js)/1e6,2),'MB')
