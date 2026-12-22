# python3 bake.py [module] : src/course/fallenking.js (what the ball plays on) and assets/king/ (what is drawn). Run mk.py first.
import gzip,base64,struct,sys,time
T0_=time.time();ARGV=sys.argv[1:]
exec(open('land.py').read());exec(open('wood.py').read())
from scipy.spatial import cKDTree
from skimage.measure import find_contours
ROOT='../../../';AS=ROOT+'assets/king/';os.makedirs(AS,exist_ok=True)
SF=np.load('data/surf.npy');PROPS=json.load(open('data/props.json'));say=lambda *a:print(f'{time.time()-T0_:5.0f}s',*a,flush=True)
CELL=2;GAP=-32768;CODES=['rough','fairway','fringe','tee','water','sand','desert','void','firstcut','waste']
r2=lambda v:round(float(v),2);b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def packh(q):   # src/course/field-code.js packHeights
    q=q.astype(np.int32);p=np.zeros_like(q);L=np.zeros_like(q);L[:,1:]=q[:,:-1];U=np.zeros_like(q);U[1:]=q[:-1];UL=np.zeros_like(q);UL[1:,1:]=q[:-1,:-1]
    p[:,1:]=np.where((L==GAP)|(U==GAP)|(UL==GAP),L,L+U-UL)[:,1:];p[0,1:]=L[0,1:];p[1:,0]=U[1:,0];p[0,0]=0
    return np.where((q==GAP)|(p==GAP),q,q-p).astype(np.int16)
def level(x,y): s=samp(sV,x,y);return np.where(y>-34,0.,np.interp(s,[0,lip-4,lip+6,ks[-1]],[0,-.05,-16.9,-29.4]))
def loops(A,x0,y0,st):
    o=[]
    for c in find_contours(A,0.):
        if len(c)<8: continue
        p=np.c_[c[:,1]*st+x0,c[:,0]*st+y0];d=[p[0]]
        for q in p[1:]:
            if np.hypot(*(q-d[-1]))>.7: d.append(q)
        if len(d)>5: o.append(np.array(d))
    return o
def dens(P,st):
    P=np.array([p[:2] for p in P],float);o=[]
    for a,b in zip(P[:-1],P[1:]): n=max(1,int(np.hypot(*(b-a))/st));o+=[a+(b-a)*t for t in np.linspace(0,1,n,endpoint=False)]
    return np.array(o+[P[-1]])
META={m['n']:m for m in json.load(open('words.json'))}
def left(h,p):
    L=np.array(h['line'],float);b=(1e9,0);acc=0
    for a,c in zip(L,L[1:]):
        l=np.hypot(*(c-a));u=(c-a)/l;t=(np.array(p[:2])-a)@u;t=np.clip(t,-30 if acc==0 else 0,l);d=np.hypot(*(np.array(p[:2])-a-u*t))
        if d<b[0]-.5: b=(d,acc+t)
        acc+=l
    return (acc-b[1])/.9144
OUT=[]
for h in H:
    n=h['n'];M=META[n];t=h['tees'][0];d=np.array((h['bold'] or h['line'])[1] if n==7 else h['line'][1])-np.array(t[:2]);head=int(round(np.degrees(np.arctan2(d[0],d[1]))/90))%4*90;a=np.radians(head);c,s_=round(np.cos(a)),round(np.sin(a))
    fx,fz=2*round(t[0]/2),-2*round(t[1]/2);base=r2(t[2])
    def L(x,y): X=np.asarray(x,float)-fx;Zz=-np.asarray(y,float)-fz;return X*c+Zz*s_,-X*s_+Zz*c
    def Wd(x,z): return fx+x*c-z*s_,-(fz+x*s_+z*c)
    PT=np.concatenate([np.array(h['line'],float),np.array([q[:2] for q in h['tees']])]+([np.array(h['bold'],float)] if h['bold'] else []));lx,lz=L(PT[:,0],PT[:,1]);m=118
    x0=np.floor((lx.min()-m)/2)*2;z0=np.floor((lz.min()-m)/2)*2;nx=int((lx.max()+m-x0)/2)+1;nz=int((lz.max()+m-z0)/2)+1
    gx_,gz_=np.meshgrid(x0+np.arange(nx)*2,z0+np.arange(nz)*2);X,Y=Wd(gx_,gz_);X=np.clip(X,X0,X1-2);Y=np.clip(Y,Y0,Y1-2);z=samp(HM,X,Y);k=SF[np.round(Y-Y0).astype(int),np.round(X-X0).astype(int)]
    dg,df,dt,db,tf=[samp(A,X,Y) for A in(dG,dF,dT,dB,turf)]
    s=np.full(z.shape,6,np.uint8);rg=np.where((Y>-40)&(z<9.6)&(np.hypot(X-20,Y-350)<260),1,np.where((Y<-20)&(z<4),2,0)).astype(np.uint8)
    s[rg==1]=9;s[tf<0]=0;s[(df<2.2)]=8;s[df<0]=1;s[dg<2.6]=2;s[dt<0]=3;s[db<0]=5;w=(k==5);s[w]=4;lv=level(X,Y);z=np.where(w,np.clip(z,lv-.8,lv-.25),z)
    if n==2:                                              # along the trunk; off its sides is gone
        so,oo=kso(X,Y);A=ka(so);on=(so>-13)&(so<=KL)&(np.abs(oo)<A*.85);zk=ktop(so,oo);z=np.where(on,zk,z);fF=kfw(so,oo);kn=kknot(so,oo);sk=np.full(z.shape,6,np.uint8);sk[fF<4.5]=0;sk[fF<2]=8;sk[fF<0]=1;sk[kn<0]=5
        for a_,b_,_,_ in KT: sk[np.maximum(np.abs(so-a_),np.abs(oo-b_))<5]=3
        s=np.where(on,sk,s);rg=np.where(on,3,rg).astype(np.uint8);v=~on&(so<=KL+1);z=np.where(v,np.nan,z);s[v]=7
    if n==8:
        for D in DECKS: on=deckd(X,Y,D)<1;z=np.where(on,D['z'],z);s[on]=3;rg[on]=4
    if n==4: st_=np.hypot(X-66,Y-302)<25.5;rg[st_]=3
    hh=z-base;lo=np.floor(np.nanmin(hh));q=np.where(np.isnan(hh),GAP,np.round((np.nan_to_num(hh)-lo)*50)).astype(np.int32)
    ox,oy=np.mean([g[:2] for g in h['green']],0);st=.4;ax=np.arange(ox-40,ox+40,st);ay=np.arange(oy-40,oy+40,st);AX_,AY_=np.meshgrid(ax,ay);GD=samp(dG,AX_,AY_);lp=max(loops(GD,ax[0],ay[0],st),key=len)
    outl=lambda p:[[r2(a),r2(b)] for a,b in zip(*L(p[:,0],p[:,1]))]
    def zf(x,y): i=(L(x,y)[0]-x0)/2;j=(L(x,y)[1]-z0)/2;return map_coordinates(hh,[j,i],order=1)          # the field, as the ball meets it
    gm=np.argwhere(GD<-3.4);XY=np.c_[ax[gm[:,1]],ay[gm[:,0]]][::5];sl=np.zeros(len(XY))
    for e in(.6,1.,1.6):
        for k_ in range(8): q_=k_/8*6.283;sl=np.maximum(sl,np.abs(zf(XY[:,0]+e*np.cos(q_),XY[:,1]+e*np.sin(q_))-zf(XY[:,0],XY[:,1]))/e)
    ok=XY[sl<.025]
    if len(ok)<40: ok=XY[np.argsort(sl)[:40]];say('steep green',n,r2(np.sort(sl)[39]))
    P0=ok[np.argmin(np.hypot(*(ok-np.array(h['line'][-1])).T))];pins=[P0]
    while len(pins)<4: dd=np.min([np.hypot(*(ok-p).T) for p in pins],0);pins.append(ok[np.argmax(dd)])
    bks=[]
    for b in h['bk']:
        c0=np.mean([l[:2] for l in b],0);bx=np.arange(c0[0]-26,c0[0]+26,.4);by_=np.arange(c0[1]-26,c0[1]+26,.4);BX,BY=np.meshgrid(bx,by_);D=samp(dB,BX,BY);near=np.min([np.hypot(BX-l[0],BY-l[1])-max(l[2],l[3]) for l in b],0);D=np.where(near<4,D,5.)
        for p in loops(D,bx[0],by_[0],.4): o=outl(p);cx,cz=np.mean(o,0);bks.append(dict(x=r2(cx),z=r2(cz),rx=r2(np.ptp([v[0] for v in o])/2),rz=r2(np.ptp([v[1] for v in o])/2),outline=o,keepGround=True,lie='sand'))
    if n==2:
        ss_=np.arange(288,322,.4);oo_=np.arange(-20,12,.4);SS,OO=np.meshgrid(ss_,oo_)
        for p in loops(kknot(SS,OO),288,-20,.4): xy=np.array([kxy(*v) for v in p]);o=outl(xy);cx,cz=np.mean(o,0);bks.append(dict(x=r2(cx),z=r2(cz),rx=8,rz=6,outline=o,keepGround=True,lie='sand'))
    # the wood and the trees near the play
    K=cKDTree(np.concatenate([dens(h['line'],6)]+([dens(h['bold'],6)] if h['bold'] else [])+[np.array([q[:2] for q in h['tees']])]))
    P3=lambda p:[r2(v) for v in L(p[0],p[1])]+[r2(p[2]-base)]
    rocks=[]
    for S in SOLID+([] if n==2 else KING):
        f,tt=np.array(S['f']),np.array(S['t']);l=np.hypot(*(tt-f)[:2]);pp=np.array([f[:2]+(tt-f)[:2]*q for q in(0,.25,.5,.75,1)])
        if K.query(pp)[0].min()<62+max(S['w'])/2: rocks.append(dict(type='wedge',**{'from':P3(f)},to=P3(tt),w=S['w'],h=S['h'],soak=S['soak'],draw=False))
    plants=[]
    for p in PROPS['giant']:
        if K.query([p[0],-p[2]])[0]<105: x,zz=L(p[0],-p[2]);plants.append(dict(x=r2(x),z=r2(zz),type='redwood',h=round(p[4],1),cr=round(p[4]*.15,1),low=.34,tr=r2(p[3]*1.02),soak=.45,s=1,r=.5))
    for p in PROPS['fir']:
        if K.query([p[0],-p[2]])[0]<62: x,zz=L(p[0],-p[2]);plants.append(dict(x=r2(x),z=r2(zz),type='sapling',h=round(p[3],1),cr=round(p[3]*.17,1),low=.12,tr=.3,s=1,r=.5))
    if K.query(HT)[0]<150: x,zz=L(*HT);plants.append(dict(x=r2(x),z=r2(zz),type='heart',h=330,cr=70,low=.5,tr=28,soak=.45,s=1,r=.5))
    if n in(4,5):
        for p in PROPS['snag']:
            if K.query([p[0],-p[2]])[0]<70: x,zz=L(p[0],-p[2]);plants.append(dict(x=r2(x),z=r2(zz),type='snag',h=round(p[4],1),cr=.8,low=.9,tr=r2(p[3]*.8),soak=.3,s=1,r=.5))
    yds=lambda q:int(round(left(h,q) if h['par']>3 else np.hypot(*(np.array(q[:2])-h['line'][-1]))/.9144));T_=h['tees'];go=np.mean(outl(lp),0);pl=[[r2(v) for v in L(*p)] for p in pins]
    o=dict(n=n,name=h['name'],par=h['par'],heading=head,line=[[r2(v) for v in L(*p)] for p in h['line'][:-1]]+[pl[0]],tees={q[3]:[r2(v) for v in L(*q[:2])] for q in T_[:4]},teePads={q[3]:dict(w=9,l=6 if n not in(2,8) else 8 if n==2 else 4,h=.03) for q in T_[:4]},yards={q[3]:yds(q) for q in T_[:4]},pin=pl[0],
        targets=[dict(name=q['name'],x=r2(L(*q['at'])[0]),z=r2(L(*q['at'])[1]),**({'bold':True} if q.get('bold') else {})) for q in M['targets'] if 'at' in q]+[dict(name=q['name'],x=r2(L(*kp(*q['so']))[0]),z=r2(L(*kp(*q['so']))[1]),**({'bold':True} if q.get('bold') else {})) for q in M['targets'] if 'so' in q]+[dict(name='Green',pin=True,**({'bold':True} if M.get('goGreen') else {}))],drops=[],
        tips=dict(tee=[r2(v) for v in L(*T_[4][:2])],yards=yds(T_[4])),field=dict(x0=float(x0),z0=float(z0),cell=2,nx=nx,nz=nz,y0=float(lo),codes=CODES,pred=1,h=b64(packh(q)),s=b64(s),m=b64(rg)),frame=dict(x=fx,z=fz,heading=head,base=base),
        green=dict(x=r2(go[0]),z=r2(go[1]),outline=outl(lp),keepGround=True,apron=3,pins=pl),bunkers=bks,rocks=rocks,plants=plants,idea=M['idea'],card=M['card'])
    if n==2: o['voidY']=round(38-base,1)
    OUT.append(o);say('hole',n,head,o['yards'],o['tips']['yards'],'rocks',len(rocks),'plants',len(plants),'sand',len(bks),'pins',len(set(map(tuple,pl))))
COURSE=dict(id='fallenking',name='The Fallen King',theme='king',altFt=1200,wallSoak=.3,
  blurb="The biggest tree in Eldergrove fell across a valley. It dammed a lake, and the water burst out underneath and tore a gorge. You play along its back, under its ribs, through its forest and out from beneath it.",
  voidText=["Off the King's back","Ends off the trunk"],signature=dict(time='morning',wind='light',windFrom='random',weather='clear',temp='cool'),
  teeSets=[dict(id='king',name='King',color='#7a2e1f',minDrive=260),dict(id='root',name='Root',color='#b5762e',minDrive=220),dict(id='bough',name='Bough',color='#4f7f3a',minDrive=185),dict(id='twig',name='Twig',color='#d9c27a',minDrive=0)],
  tipsSet=dict(id='crown',name='Crown',color='#3b3f44',minDrive=290))
js='''// The Fallen King (Eldergrove, land first): nine holes round one enormous fallen tree. GENERATED by tools/eldergrove/king/bake.py
// from land.py (the land), wood.py (roots, ribs, stilts, limbs) and words.json: don't edit by hand. Each hole's ground is a
// sampled field (terrain.js prepField); the 2nd's is the top of the trunk, open air off its sides, and the 8th's tees are decks
// on limbs. The wood is rock for the ball (wedges that soak), the trees are plants. king-world.js draws it from assets/king/.
// The tips tee is in the data, switched off (COURSE.tipsSet is not in teeSets).
export const COURSE = %s;
export const HOLES = %s;
'''%(json.dumps(COURSE,separators=(',',':'),ensure_ascii=False),json.dumps(OUT,separators=(',',':'),ensure_ascii=False))
open(ROOT+'src/course/fallenking.js','w').write(js);say('module',round(len(js)/1e6,2),'MB',[sum(o['yards'][k] for o in OUT) for k in SETS[:4]],'tips',sum(o['tips']['yards'] for o in OUT))
if 'module' in ARGV: raise SystemExit
exec(open('assets.py').read())
