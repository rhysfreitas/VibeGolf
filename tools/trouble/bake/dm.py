from build import *
import time
from scipy.ndimage import minimum_filter
from collections import defaultdict
t0=time.time();random.seed(5);EYE,out,W,H,SPP=args();LO='lo' in sys.argv
sc=reset();L=Land('dam');sp=L.sp;J=L.J;WAT=J['water'];K=J['c'];U,Nn=np.array(J['U']),np.array(J['N']);C=np.array(J['C']);CR,TAN,RAD,TH,LEN,THK,CHD=K['CREST'],K['TAN'],K['RAD'],K['TH0'],K['LEN'],K['THICK'],K['CH'];A0=np.array(J['at0']);BG=J['barge'];HP=J['beacon'];RMAX=(CR+21)/TAN
def arc(s,off=0):
    th=(2*np.asarray(s,float)-1)*TH;r=RAD+off;return C[0]+r*(-Nn[0]*np.cos(th)+U[0]*np.sin(th)),C[1]+r*(-Nn[1]*np.cos(th)+U[1]*np.sin(th)),th
def face(s,r,lift=0): # a point on the sloping face, lift metres off it
    x,d,th=arc(s,-r);hx,hd=Nn[0]*np.cos(th)-U[0]*np.sin(th),Nn[1]*np.cos(th)-U[1]*np.sin(th);q=math.hypot(TAN,1);return x+hx*TAN/q*lift,d+hd*TAN/q*lift,CR-r*TAN+lift/q
def PQ(x,d):return (x-A0[0])*U[0]+(d-A0[1])*U[1],(x-A0[0])*Nn[0]+(d-A0[1])*Nn[1]
def atp(p,q):return A0+p*U+q*Nn
def onD(x,d):vx,vd=x-C[0],d-C[1];th=np.arctan2(vx*U[0]+vd*U[1],-(vx*Nn[0]+vd*Nn[1]));return (th/TH+1)/2,RAD-np.hypot(vx,vd)
P_=[]
for s in np.linspace(.0,1,60):
    for r in np.linspace(0,RMAX-2,9):P_.append(face(s,r))
for a in np.linspace(-17,17,12):
    for b in(-6,6):P_.append((BG['x']+Nn[0]*a+U[0]*b,BG['d']+Nn[1]*a+U[1]*b,WAT))
P_+=[(*atp(CHD/2+a,14.5),WAT+1) for a in np.linspace(-13,13,8)]
L.sights(P_)
# ---- the land: ice planed a gorge down through granite; the river cut the slot the dam plugs
def mir(x,d):p,q=PQ(x,d);m=p>CHD/2;p2=np.where(m,CHD-p,p);return p2,q
def fold(x,d): # the canyon is a mirror image about its centre line (the far ledge is for online co-op)
    p,q=PQ(x,d);m=p>CHD/2;p=np.where(m,CHD-p,p);return np.where(m,A0[0]+p*U[0]+q*Nn[0],x),np.where(m,A0[1]+p*U[1]+q*Nn[1],d)
def fn(x,d):
    X0_,D0_=x,d;x,d=fold(x,d)
    y0=L.raw(x,d);p,q=mir(x,d);s,r=onD(x,d);ld=np.hypot(np.maximum(0,np.abs(x)-9),np.maximum(0,d-1.2));inD=(s>-.02)&(s<1.02)&(r>-THK-3)&(r<34);w=ss(3,14,ld)*np.where(inD,0,1)
    wall=ss(-6,-34,p) # up the canyon's sides: planed slabs in steps, split by upright joints
    y=y0+wall*ss(25,60,ld)*(np.minimum(150,1.05*np.maximum(0,-p-10))*(.72+.18*vnoise(x,d,130,3,3))-np.maximum(0,y0-14)*.55)
    qv=y+5*vnoise(x,d,70,4,3)+1.5*vnoise(x,d,15,5,3);st=26.;k=np.floor(qv/st);f=qv/st-k;t=(k+ss(.24,.40,f)*.82+.18*f)*st;y=y+(t-qv)*wall*w*.9
    a=p*.35+q;j=np.abs(vnoise(a,p*.15,17,21,3));y=y-w*wall*7*np.exp(-(j/.12)**2);y=y+w*(1.3*vnoise(x,d,16,7,4)+.45*vnoise(x,d,4,8,3))*(.35+.65*wall)
    up=ss(-20,-120,q);y=y+up*ss(140,420,-q)*(30+40*vnoise(x,d,200,9,4)) # the high country behind the lake
    p,q=PQ(x,d);c=np.minimum(CAP(x,d),CAP(A0[0]+(CHD-p)*U[0]+q*Nn[0],A0[1]+(CHD-p)*U[1]+q*Nn[1])) if CAP else 1e4;y=np.where(w>.01,np.minimum(y,np.maximum(c-.5,np.minimum(y0,y))),y);y=np.where(inD&(r>0),np.minimum(y,CR-r*TAN-1.5),y);return y-1.4*(1-ss(1.2,3,ld))
CAP=None;xs=np.arange(-160,260.1,1.);ds=np.arange(3,260,1.);DD,XX=np.meshgrid(ds,xs,indexing='ij');cg=minimum_filter(np.minimum(L.cap(XX,DD,.018),400.),3)
def CAP(x,d):return map_coordinates(cg,[d-3,x+160],order=1,mode='constant',cval=400.)
L.fn=fn
if 'ground' in sys.argv: # ledge 1's half; the game folds the far half onto it
    def mk(x,d):
        p,q=PQ(x,d);s,r=onD(x,d);ld=np.hypot(np.maximum(0,np.abs(x)-9),np.maximum(0,d-1.2));inD=(s>-.02)&(s<1.02)&(r>-THK-3)&(r<34);return np.where(inD,0,1)*ss(3,14,ld)*(p<CHD/2+3)*ss(-250,-235,x)*ss(180,170,x)*ss(330,315,d)
    ground(L,-250,180,3,330,mk);sys.exit()
n=N('ground');p=n.pos();xyz=n.n('SeparateXYZ');n.l(p,xyz.inputs[0]);ta=n.img(TEX+'rock_face_03_d.jpg',p,1/13);tb=n.img(TEX+'rock_boulder_dry_d.jpg',p,1/6);mid=n.noise(.2,6,p);big=n.noise(.03,4,p)
rk=hsv(n,n.mix(.5,ta,tb),.5,.22,1.25);rk=n.mix(.42,rk,(.345,.345,.35));stk=n.ramp(n.noise(.35,5,n.scale(p,(1,1,.07)),.6),.47,.66);rk=n.mix(n.math('MULTIPLY',stk,.62),rk,(.10,.10,.105));rk=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.22,4,n.scale(p,(1,1,.10))),.56,.70),.45),rk,(.40,.30,.20))
alp=n.mix(n.ramp(mid,.35,.65),(.058,.090,.026),(.150,.145,.060));alp=n.mix(n.ramp(big,.45,.65),alp,(.17,.15,.085));steep=n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',n.math('SUBTRACT',mid,.5),.35)),.84,.72);c=n.mix(steep,alp,rk)
c=n.mix(n.math('MULTIPLY',n.ramp(n.math('ADD',xyz.outputs[2],n.math('MULTIPLY',mid,60)),92,112),n.ramp(nz(n),.45,.7)),c,(.86,.89,.94));c=n.mix(n.ramp(xyz.outputs[2],WAT+2.6,WAT+.6),c,n.mix(1,c,(.42,.44,.44),'MULTIPLY'))
h=n.math('ADD',n.math('MULTIPLY',bw(n,ta),1.3),n.math('MULTIPLY',n.noise(1.1,7,p,.62),1.1));GM=n.bsdf(c,.85,bump=h,bs=1,bd=1.0)
R_=700 if LO else 1500;
if EYE=='screen':polar('close',L,GM,1.3,40,500,900,62,ey=0) # the slope under the tee: only the projector's eye sees it
polar('near',L,GM,38,340,R_,R_,60);polar('far',L,GM,336,1300,300,700,62);print('land',time.time()-t0)
def peaks(f0,base,amp,seed,m):
    X=np.linspace(-3400,3400,900);D=np.linspace(0,1300,70);DD,XX=np.meshgrid(D,X,indexing='ij');sk=np.clip(vnoise(XX,DD,900,seed,3,.5),-1.4,2);rd=1-np.abs(vnoise(XX,DD,420,seed+3,6,.55))*1.05;pr=np.sin(np.clip(DD/1300,0,1)*3.14)**.8;Y=-40+(base+amp*sk+amp*.9*rd)*pr;a=np.arange(XX.size).reshape(XX.shape);mesh('peak',np.stack([XX,f0+DD,Y],-1).reshape(-1,3),np.stack([a[:-1,:-1],a[:-1,1:],a[1:,1:],a[1:,:-1]],-1).reshape(-1,4),m,True)
n=N('peak');p=n.pos();s_=n.n('SeparateXYZ');n.l(p,s_.inputs[0]);nn=n.noise(.008,8,p,.62);sn=n.math('MULTIPLY',n.ramp(n.math('ADD',s_.outputs[2],n.math('MULTIPLY',nn,260)),300,390),n.ramp(n.math('ADD',nz(n),n.math('MULTIPLY',nn,.5)),.72,.90));PM=n.bsdf(n.mix(sn,n.mix(n.ramp(nn,.4,.6),(.13,.135,.15),(.24,.235,.235)),(.90,.93,.97)),.9,bump=nn,bs=1,bd=45);peaks(1500,150,120,3,PM);peaks(2900,430,220,8,PM)
# ---- water
n=N('pool');p=n.pos();PW=n.bsdf(n.mix(n.ramp(n.noise(.03,3,p),.35,.65),(.012,.095,.105),(.022,.135,.135)),.07,bump=n.noise(.9,5,p),bs=.22,bd=.18);mesh('pool',[(-260,5,WAT),(420,5,WAT),(420,330,WAT),(-260,330,WAT)],[(0,1,2,3)],PW)
WN=N('white');p=WN.pos();f_=WN.ramp(WN.noise(.9,7,WN.scale(p,(1.6,1.6,.16)),.72),.36,.66);WHW=WN.bsdf(WN.mix(f_,(.42,.60,.66),(.95,.97,.98)),.6,bump=WN.noise(2.4,5,WN.scale(p,(1,1,.3))),bs=.7,bd=.4)
# ---- the dam: poured in blocks and lifts, stained by eighty years of weather
ns,nr=(700,180) if LO else (1500,390);S_,R_2=np.meshgrid(np.linspace(-.012,1.012,ns),np.linspace(0,RMAX,nr),indexing='ij');al=(S_-.5)*LEN;sl=R_2*math.hypot(1,TAN);yy=CR-R_2*TAN
col=np.ones(S_.shape+(3,))*np.array([.33,.318,.288]);dsp=np.zeros(S_.shape)
bl=np.array([K['KS'][0],K['KS'][1]]+[c_[0] for c_ in J['cols']]+[c_[1] for c_ in J['cols']]+[(c_[0]+c_[1])/2 for c_ in J['cols']]);jd=np.min(np.abs(S_[...,None]-bl[None,None])*LEN,-1);rb=np.random.default_rng(3);bi=np.digitize(S_,np.sort(np.unique(np.round(bl,5))));lf=np.floor(sl/2.2).astype(int);tn=rb.uniform(.88,1.10,(40,40))[bi,lf%40];col*=tn[...,None]
col*=(1-.42*np.exp(-(jd/.10)**2)-.16*np.exp(-(((sl%2.2)-1.1+1.1)%2.2/.10)**2))[...,None];dsp-=.09*np.exp(-(jd/.12)**2)
drip=ss(.1,1.3,vnoise(al,sl*.05,2.1,11,4,.6)+.35*vnoise(al,sl*.12,.7,12,3))*(.35+.65*ss(0,30,sl));col=col*(1-.52*drip[...,None]*np.array([.9,.95,1.0]));lime=ss(.75,1.6,vnoise(al,sl*.04,1.6,15,3)-.2*vnoise(al,sl,5,16,2));col=col*(1-.45*lime[...,None])+.45*lime[...,None]*np.array([.66,.64,.58]);col*=(1+.10*vnoise(al,sl,7,17,4))[...,None];moss=ss(-9,-17,yy+3*vnoise(al,sl,6,18,3));col=col*(1-.55*moss[...,None])+.55*moss[...,None]*np.array([.085,.105,.055])
for g in sp: # the bays: a worn painted ring at the true landing edge, a shallow recessed panel within it
    c_=J['cols'][g['col']];sm_=g['s'];hw=(c_[1]-c_[0])/2;u=(S_-sm_)/hw;v=(R_2-g['r'])/g['rd'];e=np.hypot(u,v);wv=ss(-.9,.5,vnoise(al,sl,.8,40+g['i'],4)+.9);px=.30/9
    m=np.exp(-((e-.965)/px)**4)*wv*.85;col=col*(1-m[...,None])+m[...,None]*np.array([.66,.43,.03]);ins=1-ss(.90,.93,e);col*=(1+.13*ins)[...,None];dsp-=.12*ins
KS=K['KS'];ik=((S_>KS[0])&(S_<KS[1])).astype(float);col=col*(1-ik[...,None]*.72)+ik[...,None]*.72*np.array([.52,.505,.465])*(1-.25*drip[...,None]);dsp+=ik*.35
for q in KS: # hazard bands down its sides
    m=(np.abs((S_-q)*LEN)<.62).astype(float);z=((al+sl)%2.4<1.2)[...,None]*1.;col=col*(1-m[...,None]*.9)+m[...,None]*.9*(z*np.array([.70,.45,.02])+(1-z)*np.array([.03,.03,.032]))
pm_=((np.abs(S_-.5)*LEN<2.6)&(R_2>1.6)&(R_2<14.5)).astype(float);col=col*(1-pm_[...,None])+pm_[...,None]*np.array([.50,.030,.018])*(1-.35*drip[...,None]);dsp+=pm_*.18
x,d,y=face(S_,R_2,dsp);i=np.arange(ns*nr).reshape(ns,nr);o=mesh('face',np.stack([x,d,y],-1).reshape(-1,3),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4),None,True);at=o.data.attributes.new('pc','FLOAT_COLOR','POINT');at.data.foreach_set('color',np.concatenate([np.clip(col,0,1),np.ones(S_.shape+(1,))],-1).astype(np.float32).ravel())
n=N('dam');at=n.n('Attribute');at.attribute_name='pc';p=n.pos();tc=n.img(TEX+'concrete_wall_008_d.jpg',p,1/5);DM=n.bsdf(n.mix(.6,at.outputs[0],n.mix(1,at.outputs[0],hsv(n,tc,.5,.3,2.6),'MULTIPLY')),.82,bump=n.math('ADD',bw(n,tc),n.noise(3,5,p)),bs=.35,bd=.08);o.data.materials.append(DM);print('dam',time.time()-t0)
CON=texmat('con','concrete_wall_008',1/4,.35,1.55,(.52,.50,.46),.4,.85,.25,.04,vc=True);cb=B();pl=B();NS=160
YL=(.78,.47,.02);ST=(.36,.38,.40);RD=(.58,.03,.018);DK=(.03,.032,.035);WHT=(.84,.84,.81)
def strip(off0,off1,y0,y1,col=(1,1,1),s0=-.012,s1=1.012):
    q=np.linspace(s0,s1,NS);xa,da,_=arc(q,off0);xb,db,_=arc(q,off1)
    for i in range(NS-1):
        a,b,c_,e_=(xa[i],da[i]),(xa[i+1],da[i+1]),(xb[i+1],db[i+1]),(xb[i],db[i]);cb.quad((*a,y1),(*b,y1),(*c_,y1),(*e_,y1),col);cb.quad((*a,y0),(*b,y0),(*b,y1),(*a,y1),col);cb.quad((*e_,y0),(*c_,y0),(*c_,y1),(*e_,y1),col)
strip(-.55,THK+.3,CR-1.1,CR);strip(-.75,-.35,CR-1.4,CR+1.05,(1.15,1.15,1.15));strip(THK-.1,THK+.3,CR-6,CR+1.05,(1.1,1.1,1.1))
for s in np.linspace(.004,.996,60): # corbels under the parapet
    x,d,th=arc(s,-.75);cb.box(T(float(x),float(d),CR-2.1,math.atan2(U[1],U[0])+float(th)*-1),.5,.7,1.2)
def fr(s,off,y=CR):x,d,th=arc(s,off);v=np.array([U[0]*math.cos(th)+Nn[0]*math.sin(th),U[1]*math.cos(th)+Nn[1]*math.sin(th)]);return T(float(x),float(d),y,math.atan2(v[1],v[0]))
for s in np.linspace(.03,.97,17): # lamps
    M=fr(s,.2);rod(pl,tuple(M@Vector((0,0,1))),tuple(M@Vector((0,0,5.6))),.09,DK,8,.05);path(pl,[tuple(M@Vector((0,1.5*(1-math.cos(a)),5.6+.5*math.sin(a)))) for a in np.linspace(0,1.57,6)],.05,DK,6);pl.lathe(M@Matrix.Translation((0,1.55,5.95)),[(.01,.1),(.30,-.02),(.28,-.08),(.01,-.10)],14,(.95,.92,.80))
hs=Houses();M=fr(.5,THK*.5) # the gatehouse over the keystone
cb.box(M,11,7.4,9,(1.2,1.2,1.2));cb.box(M@Matrix.Translation((0,0,9)),12.4,8.6,.7,(1.25,1.25,1.25));cb.box(M@Matrix.Translation((0,0,9.7)),8.6,6,3.8,(1.2,1.2,1.2));cb.box(M@Matrix.Translation((0,0,13.5)),10,7.2,.5,(1.25,1.25,1.25))
for i in range(5):hs.g.box(M@Matrix.Translation((-4+i*2,-3.72,1.6)),1.0,.1,5.6);cb.box(M@Matrix.Translation((-5+i*2.0+(0 if i<5 else 0),-3.85,0)),.5,.5,9,(1.25,1.25,1.25))
cb.box(M@Matrix.Translation((5,-3.85,0)),.5,.5,9,(1.25,1.25,1.25));hs.g.box(M@Matrix.Translation((0,-3.02,10.5)),7.8,.1,2.1);[pl.box(M@Matrix.Translation((-3.9+i*1.3,-3.08,10.4)),.09,.12,2.3,DK) for i in range(7)]
rod(pl,tuple(M@Vector((0,0,14))),tuple(M@Vector((0,0,20.5))),.09,WHT);fl=B();k=len(fl.v);[fl.v.extend([tuple(M@Vector((u*4.2,.4*math.sin(u*7),20.3-u*.25))),tuple(M@Vector((u*4.2,.4*math.sin(u*7),18.0-u*.25)))]) for u in np.linspace(0,1,9)];fl.f+=[(k+2*i,k+2*i+1,k+2*i+3,k+2*i+2) for i in range(8)];fl.c+=[RD]*8
for s in(.24,.76): # intake towers standing in the lake
    M=fr(s,THK+7,CR-8);pl.lathe(M,[(4.6,0),(4.6,15),(5.6,15.4),(5.6,16.4),(4.2,16.5),(4.2,20.5),(5.2,20.8),(5.0,21.4),(.01,24.6)],40,(.62,.60,.55));[hs.g.box(M@Matrix.Rotation(a,4,'Z')@Matrix.Translation((0,-4.2,17.2)),1.3,.2,2.2) for a in np.arange(12)*.5236];cb.box(fr(s,THK+2.5,CR-1),3,7,1)
def gantry(s,flip):
    M=fr(s,THK*.5);P=lambda a,b,c_:tuple(M@Vector((a,b,c_)))
    for a in(-3.4,3.4):
        for b in(-3,3):rod(pl,P(a*1.1,b*1.05,.5),P(a,b,8.6),.26,YL,6);pl.box(M@Matrix.Translation((a*1.1,b*1.05,0)),1.6,.6,.7,DK)
        rod(pl,P(a*1.05,-3,4.6),P(a*1.05,3,4.6),.16,YL,6);rod(pl,P(a*1.05,-3,4.6),P(a,3,8.6),.12,YL,5)
    for b in(-3,3):pl.box(M@Matrix.Translation((flip*3.5,b,8.5)),17,.5,1.1,YL);[rod(pl,P(flip*3.5-8+i*2,b,8.6),P(flip*3.5-7+i*2,b,9.5),.07,DK,4) for i in range(8)]
    pl.box(M@Matrix.Translation((flip*1.0,0,9.6)),3.2,5.2,2.0,YL);pl.box(M@Matrix.Translation((flip*9.5,0,9.2)),1.4,6.2,.7,DK);[rod(pl,P(flip*9.5+a,0,9.2),P(flip*9.5+a*.3,0,3.4),.035,DK,4) for a in(-.4,.4)];pl.box(M@Matrix.Translation((flip*9.5,0,2.6)),.7,.5,.9,YL)
gantry(.355,1);gantry(.665,1)
# ---- the spillways at the two ends, the powerhouse, the barge
wb=B()
for s,sg in((-.030,-1),(1.030,1)):
    pr=[]
    for r in np.linspace(-3,RMAX+3,46):
        x,d,th=arc(s,-r);y=CR-1.2 if r<1 else CR-1.2-(r-1)*TAN*1.0;pr.append((float(x),float(d),y))
    for w_,(a_,b_) in ((0,(-2.7,2.7)),):
        for i in range(45):
            P0,P1=pr[i],pr[i+1];v=np.array([U[0],U[1]])
            for j in range(6):
                u0,u1=a_+(b_-a_)*j/6,a_+(b_-a_)*(j+1)/6;bu=lambda u,q:.35+.25*math.sin(u*3+q*.9)+.15*math.sin(u*7+q*2.3);wb.quad((P0[0]+v[0]*u0,P0[1]+v[1]*u0,P0[2]+bu(u0,i)),(P0[0]+v[0]*u1,P0[1]+v[1]*u1,P0[2]+bu(u1,i)),(P1[0]+v[0]*u1,P1[1]+v[1]*u1,P1[2]+bu(u1,i+1)),(P1[0]+v[0]*u0,P1[1]+v[1]*u0,P1[2]+bu(u0,i+1)))
            for e_ in(-3.1,3.1):
                q=[(p_[0]+v[0]*(e_+o_),p_[1]+v[1]*(e_+o_),p_[2]+z) for p_ in(P0,P1) for o_ in(-.4,.4) for z in(-3,1.6)];cb.quad(q[1],q[3],q[7],q[5]);cb.quad(q[0],q[1],q[5],q[4]);cb.quad(q[2],q[3],q[7],q[6])
WHW.pass_index=1;wb.obj('spill',WHW,True)
c0=atp(CHD/2,14.5);an=math.atan2(U[1],U[0]);M=T(*c0,WAT-1,an);hs.house(M,26,8,6.2,.01,(.78,.76,.70),(.16,.17,.18),win=False);cb.box(M@Matrix.Translation((0,0,6.2)),27.4,9.4,.8,(1.2,1.2,1.2));cb.box(M@Matrix.Translation((0,0,-3)),30,12,4.2,(.9,.9,.9))
for i in range(8):hs.g.box(M@Matrix.Translation((-11.2+i*3.2,-4.02,2.2)),2.1,.1,3.7);cb.box(M@Matrix.Translation((-12.8+i*3.2,-4.1,0)),.7,.5,6.2,(1.3,1.3,1.3));[pl.box(M@Matrix.Translation((-11.2+i*3.2+a,-4.1,2.2)),.07,.1,3.7,DK) for a in(-.5,.0,.5)]
cb.box(M@Matrix.Translation((12.8,-4.1,0)),.7,.5,6.2,(1.3,1.3,1.3));[pl.lathe(M@Matrix.Translation((-8+i*8,0,7)),[(1.3,0),(1.3,.9),(.9,1.3),(.01,1.35)],18,ST) for i in range(3)]
bA=math.atan2(Nn[1],Nn[0]);M=T(BG['x'],BG['d'],WAT,bA);bb=B();dk=BG['deck'];hl=[(-16,-5.2),(-14.6,-6.1),(14.6,-6.1),(16,-5.2),(16,5.2),(14.6,6.1),(-14.6,6.1),(-16,5.2)]
for i in range(8):
    a,b=hl[i],hl[(i+1)%8];Q=lambda q,z,k=1.:tuple(M@Vector((q[0]*k,q[1]*k,z)));bb.quad(Q(a,-1),Q(b,-1),Q(b,.35),Q(a,.35),(.30,.05,.03));bb.quad(Q(a,.35),Q(b,.35),Q(b,dk-.25),Q(a,dk-.25),(.035,.06,.085));bb.quad(Q(a,dk-.25,1.01),Q(b,dk-.25,1.01),Q(b,dk+.12,1.01),Q(a,dk+.12,1.01),YL)
k=len(bb.v);bb.v+=[tuple(M@Vector((*q,dk))) for q in hl];bb.f.append(tuple(range(k,k+8)));bb.c.append((.24,.23,.215))
hx=BG['hopper'][0];HM=M@Matrix.Translation((hx,0,dk));bb.lathe(HM,[(4.5,-.02),(4.75,0),(4.8,.55),(4.62,.62),(4.45,.55),(4.3,.1),(1.4,-1.2),(.01,-1.25)],52,YL)
bb.lathe(HM@Matrix.Translation((0,0,-.0)),[(4.32,.12),(.01,.17)],48,(.40,.39,.37))
for i in range(26):a=i*6.283/26;bb.lathe(HM@Matrix.Translation((4.70*math.cos(a),4.70*math.sin(a),.32)),[(.5,-.33),(.5,.34),(.01,.34)],4,(.62,.03,.018) if i%2 else WHT)
SI=M@Matrix.Translation((7.2,2.2,dk));bb.lathe(SI,[(.7,1.5),(2.5,3.4),(2.5,9.6),(2.3,10.0),(.01,10.9)],36,(.80,.79,.75));bb.lathe(SI,[(2.53,7.6),(2.53,8.5)],36,RD)
for a in np.arange(4)*1.571+.785:rod(bb,tuple(SI@Vector((2.3*math.cos(a),2.3*math.sin(a),0))),tuple(SI@Vector((2.3*math.cos(a),2.3*math.sin(a),3.9))),.14,ST,6)
[rod(bb,tuple(SI@Vector((-2.6,s_*.25,.2))),tuple(SI@Vector((-2.6,s_*.25,10.2))),.045,YL,5) for s_ in(-1,1)];[rod(bb,tuple(SI@Vector((-2.6,-.25,.5+i*.45))),tuple(SI@Vector((-2.6,.25,.5+i*.45))),.03,YL,4) for i in range(21)]
bb.box(M@Matrix.Translation((12.4,-1.6,dk)),4.2,5,2.6,(.62,.05,.025));bb.box(M@Matrix.Translation((12.4,-1.6,dk+2.6)),4.6,5.4,.2,WHT);[hs.g.box(M@Matrix.Translation((10.28,-3+i*1.5,dk+1.2)),.1,1.0,.9) for i in range(3)];bb.lathe(M@Matrix.Translation((3.0,-3.6,dk+1.6))@Matrix.Rotation(1.35,4,'Y'),[(.3,-2),(1.2,-1.4),(1.35,0),(1.0,1.3),(.4,2),(.01,2)],26,(.72,.42,.03));bb.box(M@Matrix.Translation((3.0,-3.6,dk)),4.4,1.6,.7,ST)
path(bb,[tuple(M@Vector(q)) for q in((7.2,-3.6,dk+.6),(4.8,-1,dk+3.4),(1.2,1.0,dk+6.2),(-6,3.2,dk+8.8),(-11,4.4,dk+6.5))],.20,ST,8);path(bb,[tuple(M@Vector(q)) for q in((-11,4.4,dk+6.5),(-11.3,4.5,dk+3))],.14,DK,8)
for a in range(-7,8): # rails, tyres
    for s_ in(-1,1):rod(bb,tuple(M@Vector((a*2,s_*5.8,dk))),tuple(M@Vector((a*2,s_*5.8,dk+1.1))),.045,YL,5)
for s_ in(-1,1):path(bb,[tuple(M@Vector((a*2,s_*5.8,dk+1.08))) for a in(-7,7)],.04,YL,5);[wheel(bb,M@Matrix.Translation((a*4.4-2,s_*6.25,.75)),.72,.35,DK,DK) for a in range(-2,4)]
for x_,y_ in((-21,-7.5),(-21,7.5),(20.5,8)):v=M@Vector((x_,y_,0));bb.lathe(T(v.x,v.y,WAT),[(.01,-.6),(1.1,-.3),(1.3,.3),(1.0,.9),(.25,1.2),(.18,2.4),(.01,2.5)],22,(.75,.09,.02))
smooth(bb.obj('barge',vcmat('bargem',.42,0,.5)),38)
for a_,b_ in(((-30,-14),(CHD+30,-14)),): # the cableway across the gorge
    A_,B__=atp(*a_),atp(*b_);path(pl,[(A_[0]+(B__[0]-A_[0])*t,A_[1]+(B__[1]-A_[1])*t,58-4*13*t*(1-t)) for t in np.linspace(0,1,40)],.10,DK,5);t=.40;v=(A_[0]+(B__[0]-A_[0])*t,A_[1]+(B__[1]-A_[1])*t,58-4*13*t*(1-t));pl.box(T(*v[:2],v[2]-.8,an),3.4,1,.9,YL);[rod(pl,(v[0]+q,v[1],v[2]-.5),(v[0]+q*.6,v[1],v[2]-8),.04,DK,4) for q in(-.8,.8)];pl.lathe(T(v[0],v[1],v[2]-11),[(1.0,0),(1.6,1.2),(1.7,3.0),(.01,3.0)],20,YL)
# bay numbers, stencilled at the head of each bay
for g in sp:
    c_=bpy.data.curves.new('num','FONT');c_.body=str(g['n']);c_.size=3.1;c_.align_x='CENTER';c_.align_y='CENTER';c_.extrude=.01;o=link(bpy.data.objects.new('num',c_));x,d,y=face(g['s'],g['r']-g['rd']*.62,.05);_,_,th=arc(g['s']);t_=Vector((U[0]*math.cos(th)+Nn[0]*math.sin(th),U[1]*math.cos(th)+Nn[1]*math.sin(th),0));q=np.array(face(g['s'],g['r']-1))-np.array(face(g['s'],g['r']+1));up=Vector(q).normalized();n_=t_.cross(up);o.matrix_world=Matrix(((t_.x,up.x,n_.x,x),(t_.y,up.y,n_.y,d),(t_.z,up.z,n_.z,y),(0,0,0,1)));c_.materials.append(NUM if 'NUM' in globals() else (NUM:=flat('num',(.62,.60,.54),.8)))
# ---- pines on the ledges, blocks at the wall's foot
BK=flat('bark',(.14,.10,.075),.9);LP=leafmat('pine',(.022,.055,.024),(.048,.088,.034),.15);pn=[fir(i,LP,BK,26,(.15,.12,.18)[i],.22,(.10,.2,.14)[i]) for i in range(3)];LS=leafmat('scrub',(.05,.085,.022),(.12,.135,.04));bs=[bush(i,LS) for i in range(4)];n=N('stone');pp=n.n('TexCoord').outputs['Object'];RKM=n.bsdf(n.mix(n.ramp(n.noise(1.6,5,pp),.4,.65),(.36,.355,.35),(.19,.19,.185)),.9,bump=n.noise(4,6,pp),bs=.7,bd=.12);rs=[rockm(i,RKM) for i in range(5)];hide(pn+bs+rs)
gx_=np.arange(-420,621.);gd_=np.arange(3,700.);GD_,GX_=np.meshgrid(gd_,gx_,indexing='ij');gH=L.h(GX_,GD_);gC=CAP(GX_,GD_);sl_=np.hypot(*np.gradient(gH));gS,gR=onD(GX_,GD_);gN=vnoise(GX_,GD_,34,41,3)
def at_(g,x,d):return float(g[min(max(int(round(d-3)),0),696),min(max(int(round(x+420)),0),1040)])
cell=defaultdict(list);nt=0
def far_(x,d,r):a,b=int(x//10),int(d//10);return all((x-q[0])**2+(d-q[1])**2>(r+q[2])**2 for i in range(-1,2) for j in range(-1,2) for q in cell[a+i,b+j])
random.seed(9)
for k in range(40000):
    d=random.uniform(16,680);x=random.uniform(-.85,1.0)*(40+d*.85)
    if not -415<x<615:continue
    y=at_(gH,x,d);s_=at_(gS,x,d);r_=at_(gR,x,d)
    if y<WAT+1.2 or (-.05<s_<1.05 and -THK-60<r_<40) or (r_<-THK-3 and y<K['RES']+1) or at_(sl_,x,d)>1.15 or at_(gN,x,d)<-.35+random.random()*.5 or y>150:continue
    hh=min(random.uniform(8,17),at_(gC,x,d)-y-.3);rad=hh*.13
    if d<112 and -.13<x/d<.62:continue
    if k%5==0 and d<240:
        q=random.uniform(.5,2.2)
        if at_(gC,x,d)>y+q*1.1 and far_(x,d,q*.6):put(random.choice(rs if random.random()<.6 else bs),x,d,y-.25*q,q*.8,None,.8);cell[int(x//10),int(d//10)].append((x,d,q*.6))
        continue
    if hh<4.5 or not far_(x,d,rad*1.2):continue
    put(random.choice(pn),x,d,y-.25,hh,None,random.uniform(.95,1.2));cell[int(x//10),int(d//10)].append((x,d,rad*1.2));nt+=1
if EYE=='screen':tufts(L,(.055,.10,.03),(.16,.17,.065),15000)
print('trees',nt,time.time()-t0)
hs.obj(CON,CON,vcmat('trim',.6),glass());cb.obj('concrete',CON);pl.obj('parts',vcmat('partm',.5));fl.obj('flag',vcmat('fl',.8))
exec(open(paths.HERE+'dm_ledge.py').read())
world(TEX+'qwantani_afternoon_puresky.exr',float(os.environ.get('ROT','150')),(1,1,1),.62);sun(36,40,(1,.94,.84),3.7,.6);cam(EYE,0.88)
hitmat();print('built',time.time()-t0)
exr(out,W,H,SPP);print('done',time.time()-t0)
