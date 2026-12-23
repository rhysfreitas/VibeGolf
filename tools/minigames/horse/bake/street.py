from houses import *
from gear import *
# The cul-de-sac. A stream once ran down this hollow. The road was laid up its bed, so it is flat and it can go no further than
# the hill that closes the hollow: that is the dead end. The houses stand up on the two banks, the big trees are the
# ones that lined the stream, the woods are what was too steep to build on, and the town's tank is on the hilltop.
sc=reset();DRAFT=SPP<30;ST=C['STREET'];SW=ST['half'];BE=-ST['end'];BR=ST['bulbR']
def sd(x,f):return np.minimum(np.maximum(np.maximum(np.abs(x)-SW,f-BE),-60-f),np.hypot(x,f-BE)-BR)
PADS=[];CUTS=[] # house pads (M inverse, base), drives (a, b, half width)
def h0(x,f):
    s=sd(x,f);y=G+.12+2.3*ss(6,20,s)+.10*vn(x,f,14,3,3)*ss(4,12,s);b=ss(34,150,s);end=ss(262,420,f);y=y+b*(17+7*vn(x,f,80,5,4))+end*(15+6*vn(x,f,70,6,3))+ss(150,420,s)*24;return np.where(s<3.4,G-.35,y)
def ht(x,f):
    x=np.asarray(x,float);f=np.asarray(f,float);y=h0(x,f)
    for A_,b in PADS:
        u=A_[0,0]*x+A_[0,1]*f+A_[0,3];v=A_[1,0]*x+A_[1,1]*f+A_[1,3];o=np.hypot(np.maximum(0,np.abs(u-A_[3,0])-11.5),np.maximum(0,np.abs(v-6)-7.5));w=1-ss(0,5,o);y=y*(1-w)+(b-.05)*w
    for a,b,w in CUTS:
        d=b-a;L=np.hypot(*d);t=np.clip(((x-a[0])*d[0]+(f-a[1])*d[1])/L**2,0,1);y=y-.16*(np.hypot(x-a[0]-t*d[0],f-a[1]-t*d[1])<w+.12)
    return y
h1=lambda x,f:float(ht(np.array([x]),np.array([f]))[0])
def outline(o,n=60,m=120): # the kerb's line, pushed out by o, left side round to right
    r=BR+o;w=SW+o;fj=BE-math.sqrt(r*r-w*w);a0=math.atan2(fj-BE,-w);a1=math.atan2(fj-BE,w);a0=a0+2*math.pi if a0<0 else a0;F=np.linspace(-40,fj,n);an=np.linspace(a0,a1,m)
    return np.array([(-w,q) for q in F]+[(r*math.cos(a),BE+r*math.sin(a)) for a in an[1:-1]]+[(w,q) for q in F[::-1]])
def ribbon(name,o0,o1,y0,y1,mat):
    a,b=outline(o0),outline(o1);n=len(a);v=np.concatenate([np.c_[a,np.full(n,y0)],np.c_[b,np.full(n,y1)]]);i=np.arange(n-1);o=mesh(name,v,np.stack([i,i+1,i+1+n,i+n],1),mat);return o
B_=Bag()
# ---- the road
n=N('asphalt');p=n.pos();a=n.img(TEX+'asphalt_04_d.jpg',p,1/3.2);b=n.img(TEX+'worn_asphalt_d.jpg',p,1/5.);c=hsv(n,n.mix(n.ramp(n.noise(.10,4,p),.4,.6),a,b),.35,.62);c=n.mix(n.ramp(n.noise(.035,3,p),.42,.60),c,n.mix(1,c,(.70,.70,.74),'MULTIPLY'));X,F_,_=sep(n,p)
wn=n.n('Mapping');nn=n.noise(.18,4,p);d=n.math('ABSOLUTE',n.math('SUBTRACT',n.noise(.055,3,p),.5));tar=n.math('MULTIPLY',n.math('SUBTRACT',1,n.ramp(d,.0016,.0030)),n.ramp(n.noise(.02,1,p),.44,.52));c=n.mix(tar,c,(.008,.008,.009))
tr=n.math('ABSOLUTE',n.math('SUBTRACT',n.math('ABSOLUTE',n.math('SUBTRACT',n.math('ABSOLUTE',X),4.2)),.85));c=n.mix(n.math('MULTIPLY',n.math('SUBTRACT',1,n.ramp(tr,.05,.55)),.28),c,n.mix(1,c,(.55,.55,.57),'MULTIPLY'));oil=n.ramp(n.noise(.33,5,p),.66,.74);c=n.mix(n.math('MULTIPLY',oil,.5),c,(.012,.012,.013))
AS=n.bsdf(c,n.mix(n.math('MAXIMUM',tar,oil),(.62,)*3,(.28,)*3),bump=n.math('ADD',bw(n,a),n.math('MULTIPLY',nn,.3)),bs=.45,bd=.02);ol=outline(0);mesh('road',np.c_[ol,np.full(len(ol),G)],[tuple(range(len(ol)))[::-1]],AS)
CO=tex('conc','concrete_pavement_02',3.,.35,1.05,uv=False,vc=False,dirt=.45);KB=tex('kerb','concrete_floor_worn_001',2.,.4,1.3,uv=False,vc=False);ribbon('gutter',-.45,0,G+.004,G+.012,KB);ribbon('kerbf',0,.03,G,G+.15,KB);ribbon('kerbt',.03,.32,G+.15,G+.155,KB);ribbon('verge',.30,3.4,G+.15,G+.15,None);ribbon('back',3.3,3.32,G+.15,G-.3,KB)
n=N('walk');p=n.pos();w=hsv(n,n.img(TEX+'concrete_pavement_02_d.jpg',p,1/4.),.4,1.25);X,F_,_=sep(n,p);r_=n.math('SQRT',n.math('ADD',n.math('MULTIPLY',X,X),n.math('MULTIPLY',n.math('SUBTRACT',F_,BE),n.math('SUBTRACT',F_,BE))));an=n.math('MULTIPLY',n.math('ARCTAN2',n.math('SUBTRACT',F_,BE),X),BR+2);st=n.math('LESS_THAN',F_,BE-45.6);co=n.mix(st,an,F_);j=n.math('FRACT',n.math('DIVIDE',co,1.5));jl=n.math('LESS_THAN',n.math('MINIMUM',j,n.math('SUBTRACT',1,j)),.016);w=n.mix(jl,w,(.05,.05,.05));w=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.4,5,p),.45,.7),.35),w,n.mix(1,w,(.55,.53,.50),'MULTIPLY'));WK=n.bsdf(w,.85,bump=n.math('SUBTRACT',1,jl),bs=.3,bd=.02);bpy.data.objects['verge'].data.materials.append(WK)
# ---- paint on the road, worn by tyres
def paint(name,col,wear=.5,k=1.):
    n=N(name);p=n.pos();a=n.ramp(n.math('ADD',n.math('MULTIPLY',n.noise(2.6,8,p,.72),.75),n.math('MULTIPLY',n.noise(.16,3,p),.45)),.70+.10*wear,.58+.08*wear);a=n.math('SUBTRACT',1,n.math('MULTIPLY',n.math('SUBTRACT',1,a),k));c=n.mix(n.ramp(n.noise(1.2,5,p),.4,.7),col,tuple(v*.78 for v in col));return n.bsdf(c,.62,alpha=a)
WH=paint('white',(.80,.79,.74),.85);KY=paint('key',(.52,.085,.02),.75);TQ=paint('teal',(.012,.10,.15),.8);YL=paint('yel',(.75,.45,.04),.8);CK=[paint('ck%d'%i,c,2.1) for i,c in enumerate(((.8,.8,.78),(.75,.28,.42),(.30,.55,.80),(.80,.66,.20)))]
Z=[G+.014];
def flatq(P,mat):Z[0]+=.0007;P=np.array(P);o=mesh('pt',np.c_[P,np.full(len(P),Z[0])],[tuple(range(len(P)))],mat);return o
def line(a,b,w,mat=WH):a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.hypot(*(b-a));q=np.array([d[1],-d[0]])*w/2;flatq([a+q,b+q,b-q,a-q],mat)
def arc(cx,cf,r,w,a0,a1,mat=WH,n=60):
    t=np.radians(np.linspace(a0,a1,n));u=np.c_[np.cos(t),np.sin(t)];Z[0]+=.0007;v=np.concatenate([u*(r-w/2),u*(r+w/2)])+[cx,cf];i=np.arange(n-1);mesh('pa',np.c_[v,np.full(2*n,Z[0])],np.stack([i,i+n,i+n+1,i+1],1),mat)
BL=HF+5.5;YD=.9144
t=np.radians(np.linspace(0,360,121));flatq([(r*math.cos(a),HF-6+r*math.sin(a)) for a in t[:-1] for r in(31.,)],TQ) # the whole head of the street is a court
flatq([(-8.5,BL-20),(8.5,BL-20),(8.5,BL),(-8.5,BL)],KY);[line((s*8.5,BL-20),(s*8.5,BL),.42) for s in(-1,1)];line((-8.7,BL-20),(8.7,BL-20),.42);line((-28,BL),(28,BL),.42);arc(0,BL-20,6.3,.42,180,360);arc(0,HF,23.6,.45,193.5,346.5);[line((s*22.95,BL),(s*22.95,HF-5.6),.45) for s in(-1,1)];arc(0,HF-6,31,.5,0,359.9,WH,140);arc(0,BL-46,5.,.42,0,359.9)
for y in range(25,176,25):
    if y*YD<BE-46:line((-SW+.6,y*YD),(SW-.6,y*YD),.30 if y%50 else .42)
[line((0,f),(0,f+1.83),.24) for f in np.arange(6,158,3.66)]
def num(s):
    def dr(d,im):f=font(int(im.size[1]*.98));w=d.textlength(s,font=f);d.text(((im.size[0]-w)/2,-im.size[1]*.10),s,font=f,fill=(228,226,214,235))
    return dr
for y in(50,100,150):
    m=label('n%d'%y,num(str(y)),9.4,4.2,40,alpha=True)
    for s in(-1,1):o=quad(Tr(s*10.2,y*YD+.6,G+.03)@Rx(-math.pi/2),9.4 if y>50 else 6.6,4.2,m)
for x,f,cs in((-12.2,71,1),(11.8,57,0),(12.6,104,2)): # hopscotch and scribbles by the kerb
    for i in range(8):
        for q in((-.55,.55) if i in(2,4,6) else (0,)):P=[(x+q-.5,f+i),(x+q+.5,f+i),(x+q+.5,f+i+1),(x+q-.5,f+i+1)];[line(P[j],P[(j+1)%4],.10,CK[(cs+i)%4]) for j in range(4)]
[arc(x,f,r,.13,0,360,CK[i%4],40) for i,(x,f,r) in enumerate(((9.5,66,1.3),(-9,87,1.6),(-6.5,90,.9),(8.5,113,1.5),(-11.8,125,1.4),(11,72,.7),(-4.5,36,1.2)))]
clock('road')
# ---- the lots
WALL=dict(white=(.76,.75,.71),blue=(.27,.36,.44),sage=(.30,.36,.27),grey=(.42,.43,.43),butter=(.70,.58,.34),slate=(.12,.16,.20),red=(.32,.06,.04),tan=(.50,.42,.32));RF=dict(k=(.070,.068,.074),b=(.115,.082,.062),g=(.10,.115,.115))
LOTS=[ # side/angle, along, kind, wall, roof, shutters, garage side
 ('L',36,'crafts','sage','b',None,1),('R',36,'colonial','white','k',(.02,.03,.05),1),('L',63,'colonial','white','k',(.015,.05,.045),-1),('R',62,'crafts','slate','b',None,-1),('L',91,'ranch','butter','g',(.03,.09,.07),1),('R',94,'farmh','white','k',None,-1),('L',119,'tudor','white','b',None,1),('R',122,'ranch','blue','b',(.75,.73,.68),1),('L',147,'farmh','white','k',None,1),('R',149,'tudor','tan','k',None,-1),
 ('A',4,'crafts','red','k',None,1),('A',46,'colonial','blue','k',(.02,.02,.025),-1),('A',88,'farmh','white','k',None,1),('A',132,'colonial','butter','b',(.02,.06,.04),1),('A',176,'crafts','sage','k',None,-1)]
HS=[]
for i,(sd_,al,k,wa,ro,sh,m) in enumerate(LOTS):
    if sd_=='A':a=math.radians(al);u=np.array([math.cos(a),math.sin(a)]);p0=np.array([0,BE])+u*(BR+15.5)
    else:s=-1 if sd_=='L' else 1;u=np.array([s,0.]);p0=np.array([s*(SW+14.5),al])
    yaw=math.atan2(-u[0],u[1]);ex=np.array([math.cos(yaw),math.sin(yaw)]);p0=p0-ex*m*3.7;b=float(h0(np.array([p0[0]+u[0]*1.]),np.array([p0[1]+u[1]*1.]))[0])+.25;M=T(p0[0],p0[1],b,yaw);A_=np.array(M.inverted());A_=np.vstack([A_[:3],[m*3.7,0,0,0]]);PADS.append((A_,b));H=House(B_,M,WALL[wa],roof=RF[ro],shut=sh,rs=i+3);gx,gy=KIND[k](H,m);HS.append((M,m,k,u))
    e=lambda x,y:np.array((M@Vector((x,y,0)))[:2]);dx=m*3.0 if k=='crafts' else m*2.2 if k=='tudor' else m*.6 if k=='ranch' else m*1.4 if k=='farmh' else 0
    for a_,b_,w in((e(gx,gy-.1),e(gx,-11.3),3.15),(e(dx,-1.9),e(dx,-11.3),.75)):CUTS.append((a_,b_,w))
DR=tex('drive','concrete_pavement_02',3.6,.3,.95,uv=False,vc=False,dirt=.6)
for a_,b_,w in CUTS:
    d=b_-a_;L=np.hypot(*d);d=d/L;q=np.array([d[1],-d[0]]);n_=26;t=np.linspace(0,L,n_);X=a_[0]+d[0]*t[:,None]+q[0]*np.linspace(-w,w,5);F=a_[1]+d[1]*t[:,None]+q[1]*np.linspace(-w,w,5);s=np.sort(CUTS,0) if 0 else None;Y=ht(X,F)+.19;Y=np.where(sd(X,F)<3.5,G+.16,Y);grid('drv',X,F,Y,DR)
    if w>2: # the dropped kerb
        X=b_[0]+d[0]*np.linspace(-.2,3.4,6)[:,None]+q[0]*np.linspace(-w-.2,w+.2,5);F=b_[1]+d[1]*np.linspace(-.2,3.4,6)[:,None]+q[1]*np.linspace(-w-.2,w+.2,5);grid('apr',X,F,np.interp(sd(X,F),[-.05,.35,3.3],[G+.02,G+.165,G+.17]),DR)
B_.done({**hmats(),**gmats()},SMOOTH);ground('street',lambda x,f:np.where(sd(x,f)<0,G,np.where(sd(x,f)<3.4,G+.15,ht(x,f))));clock('houses');B_=Bag()
# ---- lawns, hill, woods
n=N('lawn');p=n.pos();g=n.img(TEX+'leafy_grass_d.jpg',p,1/3.);a=hsv(n,g,1.05,.95,.53);X,F_,_=sep(n,p);sm=n.math('GREATER_THAN',n.math('SINE',n.math('MULTIPLY',F_,3.4)),0);a=n.mix(1,a,(.62,.80,.42),'MULTIPLY');a=n.mix(n.math('MULTIPLY',sm,.12),a,n.mix(1,a,(1.5,1.5,1.4),'MULTIPLY'));a=n.mix(n.ramp(n.noise(.07,4,p),.35,.7),a,n.mix(1,a,(.72,.80,.62),'MULTIPLY'));wd=n.ramp(at(n,'w'),.0,1.);a=n.mix(wd,a,n.mix(n.noise(.4,5,p),(.022,.032,.010),(.05,.05,.02)));LW=n.bsdf(a,.95,bump=bw(n,g),bs=.8,bd=.06)
q=(260,260) if DRAFT else (620,620);polar('lawn',ht,LW,20,330,q[0],int(q[1]*1.2),48,col=lambda x,f:np.stack([ss(30,46,sd(x,f)+4*vn(x,f,12,8,3))]*3,-1));polar('hill',lambda x,f:h0(x,f)-.0,LW,328,1500,90,230,48,col=lambda x,f:np.ones(x.shape+(3,)));clock('land')
BK=tex('bark','bark_brown_02',1.2,.6,.9,uv=True,vc=False);LF=leafm('lf',(.040,.095,.016),(.085,.125,.026));LF2=leafm('lf2',(.085,.095,.018),(.20,.115,.022));HG=leafm('hg',(.028,.070,.014),(.045,.09,.018),.15);N_=26000 if DRAFT else 105000
OK=[oak(i,LF,BK,13,[1,1.15,.85,1.2,1.05][i],n=N_) for i in range(5)]+[oak(9,LF2,BK,12,1.,n=N_)];hide(OK)
FL=[leafm('fl%d'%i,a,b,.3) for i,(a,b) in enumerate((((.55,.05,.12),(.65,.30,.36)),((.65,.42,.04),(.7,.62,.4)),((.28,.10,.45),(.5,.36,.62)),((.70,.68,.62),(.6,.55,.5))))];SH=[shrub(i,HG,4200,.055) for i in range(3)]+[shrub(10+i,HG,3600,.055,FL[i],.45,.55) for i in range(4)];hide(SH)
def boxh(seed,n=16000,L=3.,w=.8,h=1.0): # a clipped hedge, a length at a time
    r=np.random.default_rng(seed);A=[L*w,L*h,L*h,w*h,w*h];k=r.choice(5,n,p=np.array(A)/sum(A));u,v=r.uniform(-.5,.5,(2,n));P=np.zeros((n,3));Q=np.zeros((n,3))
    for i,(a,b,c,nm) in enumerate(((lambda u,v:(u*L,v*w,h+0*u),0,0,(0,0,1)),(lambda u,v:(u*L,-w/2+0*u,(v+.5)*h),0,0,(0,-1,0)),(lambda u,v:(u*L,w/2+0*u,(v+.5)*h),0,0,(0,1,0)),(lambda u,v:(-L/2+0*u,u*w,(v+.5)*h),0,0,(-1,0,0)),(lambda u,v:(L/2+0*u,u*w,(v+.5)*h),0,0,(1,0,0)))):s=k==i;P[s]=np.stack(a(u[s],v[s]),1);Q[s]=nm
    P+=r.normal(0,.035,P.shape);Q+=r.standard_normal(Q.shape)*.55;Q/=np.linalg.norm(Q,axis=1,keepdims=True);return [cards('hedge',P,Q,.055,HG,np.clip(.55+.4*P[:,2]/h+.15*r.standard_normal(n),.3,1.2),r)]
HD=[boxh(i,5000 if DRAFT else 16000) for i in range(3)];hide(HD)
inh=lambda x,f,p=1.5:any(-8-p<(A_[0,0]*x+A_[0,1]*f+A_[0,3])*np.sign(A_[3,0])<15+p and -3-p<(A_[1,0]*x+A_[1,1]*f+A_[1,3])<13+p for A_,b in PADS)
cut=lambda x,f,p=1.:any(np.hypot(x-a[0]-(t:=np.clip(((x-a[0])*(b-a)[0]+(f-a[1])*(b-a)[1])/((b-a)@(b-a)),0,1))*(b-a)[0],f-a[1]-t*(b-a)[1])<w+p for a,b,w in CUTS)
rgc=lambda x,f,p=4:any(math.hypot(x-t[0],f-t[1])<t[2]+p for t in TG)
sbd=lambda x,f:f<92 and f>0 and abs(x/(f+7)-25/95)<.085 # keep the scoreboard in sight
acc=[];rn=random.Random(5)
for x,f,z in((-22.6,77,8.5),(23.6,108,9),(-24,105.5,9.5),(24,136,10),(-23.5,133,9.5),(22.6,47.5,6.5),(-52,176,14),(50,176,14),(-47,243,15),(44,246,14),(-19,268,13),(17,270,15),(-44,52,15),(-46,78,16),(47,79,16),(45,108,15),(-47,106,15),(46,50,14)):
    if not rgc(x,f,3):put([OK[rn.randrange(5)],OK[5]][rn.random()<.22],x,f,h1(x,f)-.1,z/13);acc.append((x,f))
for _ in range(26000): # behind the houses and up the hill
    f=rn.uniform(8,430);x=rn.uniform(-1,1)*(f*.75+40);s=float(sd(np.array(x),np.array(f)))
    if s<30 or inh(x,f,3) or len(acc)>(420 if DRAFT else 1500):continue
    if abs(x)/(f+7)>.72:continue
    dm=5.2 if s>55 else 8
    if any((x-a)**2+(f-b)**2<dm*dm for a,b in acc):continue
    put(OK[5] if rn.random()<.13 else OK[rn.randrange(5)],x,f,h1(x,f)-.3,rn.uniform(.95,1.45));acc.append((x,f))
for _ in range(16000): # and out to the sides, as far as a phone or the projector sees
    f=rn.uniform(8,430);x=rn.choice((-1,1))*rn.uniform((f+7)*.70,max((f+7)*.90,f*1.1+4));s=float(sd(np.array(x),np.array(f)))
    if s<30 or inh(x,f,3) or len(acc)>(560 if DRAFT else 2000):continue
    dm=5.2 if s>55 else 8
    if any((x-a)**2+(f-b)**2<dm*dm for a,b in acc):continue
    put(OK[5] if rn.random()<.13 else OK[rn.randrange(5)],x,f,h1(x,f)-.3,rn.uniform(.95,1.45));acc.append((x,f))
clock(f'trees {len(acc)}')
def hedge(a,b,s=1.):
    a,b=np.array(a,float),np.array(b,float);L=np.hypot(*(b-a));n=max(1,round(L/3/s));y=math.atan2(*(b-a)[::-1])
    for i in range(n):q=a+(b-a)*(i+.5)/n;put(HD[i%3],q[0],q[1],h1(*q)-.05,L/n/3,y)
for (M,m,k,u) in HS:
    e=lambda x,y:tuple((M@Vector((x,y,0)))[:2])
    for x in np.arange(-6.2,6.3,1.15): # planting along the front
        w=e(x,-.55 if k not in('crafts','farmh') else (-3.0 if k=='crafts' else -.4))
        if not cut(*w,.35):put(SH[rn.choice((0,1,2,3,3,4,5,6))],w[0],w[1],h1(*w)-.05,rn.uniform(.75,1.15))
    a,b=e(-m*7.4,-10.6),e(-m*7.4,-2.5);hedge(a,b)
    if k in('colonial','tudor'):
        for x0,x1 in((-m*7,-m*1.2),(m*1.4,m*6.2)):
            a,b=e(x0,-10.9),e(x1,-10.9)
            if not rgc(*a,1) and not rgc(*b,1):hedge(a,b,.8)
    elif k in('farmh','ranch','crafts'): # a white picket fence
        xs=[x for x in np.arange(-6.8,6.8,.17) if not cut(*e(x*1.0,-10.8),.25)]
        if not any(rgc(*e(x,-10.8),.8) for x in(-6,0,6)):
            for x in xs:w=e(x,-10.8);y=h1(*w);F=T(w[0],w[1],y,math.atan2(-u[0],u[1]));B_['white'].box(F,.095,.025,.86,(.72,.71,.67));B_['white'].lathe(F@Tr(0,0,.86)@Rz(.785),[(.055,0),(.001,.09)],4,col=(.72,.71,.67))
            for x in xs[::1]:w=e(x,-10.8);y=h1(*w);F=T(w[0],w[1],y,math.atan2(-u[0],u[1]));[B_['white'].box(F@Tr(0,.035,z),.18,.03,.07,(.70,.69,.65)) for z in(.22,.64)]
    # mailbox, bin, a car in the drive
    w=e((m*10 if k!='crafts' else m*9.2)-m*4.2,-13.4);F=T(w[0],w[1],G+.15,math.atan2(-u[0],u[1]));B_['white'].box(F,.11,.11,1.05,(.70,.69,.65));B_['tank'].path([F@Vector((0,-.26,1.17)),F@Vector((0,.26,1.17))],.13,(.03,.05,.10),12);B_['flagm'].box(F@Tr(.15,0,1.18),.02,.05,.26,(.6,.02,.01))
CARS=[('sedan',(.045,.10,.19),1),('suv',(.55,.55,.54),2),('pickup',(.33,.018,.012),4),('suv',(.018,.022,.026),5),('sedan',(.50,.48,.43),6),('suv',(.03,.09,.07),7),('sedan',(.36,.02,.015),8),('suv',(.40,.42,.45),9),('pickup',(.55,.54,.50),11),('sedan',(.03,.035,.04),12),('suv',(.12,.16,.22),14)]
for k,col,i in CARS:
    M,m,kk,u=HS[i];gx=m*(9.2 if kk=='crafts' else 10.);w=M@Vector((gx+rn.choice((-1,1))*1.35,-4.4,0));B2=T(w.x,w.y,h1(w.x,w.y)+.20,math.atan2(-u[0],u[1])+(math.pi/2 if rn.random()<.7 else -math.pi/2));q=[(B2@Vector((v,0,0)))[:2] for v in(-1.4,1.4)];z=[h1(*v)+.20 for v in q];B2=Tr(0,0,sum(z)/2-w.z*0-B2.translation.z)@B2@Ry(-math.atan2(z[1]-z[0],2.8));car(B_,B2,col,k)
# small hoops by the drives, a trampoline, bikes left on the grass
for i in(2,5,7):
    M,m,kk,u=HS[i];F=M@Tr(m*6.0,-5.2,0)@Rz(m*.5);F=Tr(0,0,h1(*F.translation[:2])-F.translation.z+.05)@F;B_['steel'].rod(F@Vector((0,0,0)),F@Vector((0,0,3.3)),.06,(.10,.10,.11),8);B_['steel'].rod(F@Vector((0,0,3.2)),F@Vector((0,-.8,3.4)),.05,(.1,.1,.11),6);B_['white'].box(F@Tr(0,-.85,2.95),1.7,.05,1.05,(.72,.72,.70));[B_['orange'].box(F@Tr(a,-.885,2.95+b),w,.02,h,(.80,.12,.01)) for a,b,w,h in((0,.12,.62,.05),(0,.52,.62,.05),(-.29,.12,.05,.45),(.29,.12,.05,.45),(0,.01,1.66,.06),(0,.98,1.66,.06),(-.80,.01,.06,1.03),(.80,.01,.06,1.03))];B_['orange'].path([F@Vector((.23*math.cos(a),-1.15+.23*math.sin(a),3.05)) for a in np.linspace(0,6.283,17)],.018,(.9,.16,.01),6)
def bike(M,c):
    for x in(-.52,.52):B_['dark'].path([M@Vector((x+.33*math.cos(a),0,.34+.33*math.sin(a))) for a in np.linspace(0,6.283,21)],.022,(.02,.02,.02),5);[B_['steel'].rod(M@Vector((x,0,.34)),M@Vector((x+.32*math.cos(a),0,.34+.32*math.sin(a))),.004,(.5,.5,.5),3) for a in np.arange(8)*.785]
    for a,b in(((-.52,.34),(-.12,.36)),((-.12,.36),(-.25,.82)),((-.52,.34),(-.22,.72)),((-.22,.72),(.36,.76)),((-.12,.36),(.36,.70)),((.52,.34),(.34,.92))):B_['paint'].rod(M@Vector((a[0],0,a[1])),M@Vector((b[0],0,b[1])),.02,c,6)
    B_['dark'].rod(M@Vector((.33,-.26,.95)),M@Vector((.33,.26,.95)),.016,(.03,.03,.03),6);B_['dark'].box(M@Tr(-.26,0,.82),.24,.12,.05,(.03,.02,.02))
for x,f,a,c in((-19.8,69.5,.4,(.5,.03,.02)),(-20.6,71.2,1.9,(.03,.2,.35)),(20.2,70.,-.8,(.6,.35,.02))):bike(T(x,f,h1(x,f)+.03,a)@Rx(1.35),c)
# ---- the party: tables, chairs, grills, coolers at the kerb, clear of the rings
def chair(M,c):
    [B_['steel'].path([M@Vector(v) for v in((s*.27,-.25,0),(s*.27,-.22,.40),(s*.27,.22,.36),(s*.27,.38,.95))],.014,(.6,.6,.62),5) for s in(-1,1)];[B_['steel'].rod(M@Vector((s*.27,.30,0)),M@Vector((s*.27,-.10,.40)),.013,(.6,.6,.62),5) for s in(-1,1)]
    for i in range(5):y=-.20+i*.10;B_['cloth'].q([M@Vector(v) for v in((-.27,y,.415),(.27,y,.415),(.27,y+.075,.41),(-.27,y+.075,.41))],[(0,0)]*4,c if i%2 else (.7,.7,.66))
    for i in range(6):z=.43+i*.09;B_['cloth'].q([M@Vector(v) for v in((-.27,.235+.27*(z-.40),z),(.27,.235+.27*(z-.40),z),(.27,.235+.27*(z-.325),z+.075),(-.27,.235+.27*(z-.325),z+.075))],[(0,0)]*4,c if i%2 else (.7,.7,.66))
def table(M,L=1.8,cl=(.62,.06,.04)):
    B_['cloth'].box(M@Tr(0,0,.72),L,.76,.03,cl);[B_['cloth'].q([M@Vector(v) for v in((-L/2,s*.385,.73),(L/2,s*.385,.73),(L/2,s*.40,.45),(-L/2,s*.40,.45))][::-s],[(0,0)]*4,tuple(v*.85 for v in cl)) for s in(-1,1)];[B_['steel'].rod(M@Vector((a*L*.42,b*.3,0)),M@Vector((a*L*.42,b*.3,.72)),.018,(.5,.5,.5),5) for a in(-1,1) for b in(-1,1)]
    for i in range(7):x=rn.uniform(-.45,.45)*L;y=rn.uniform(-.26,.26);r=rn.uniform(.05,.14);B_['white'].lathe(M@Tr(x,y,.75),[(r*.6,0),(r,.05+.06*(i%3)),(r*.9,.05+.06*(i%3)),(.001,.03)],10,col=rn.choice(((.7,.7,.66),(.6,.35,.05),(.1,.25,.4),(.5,.05,.04))))
for x,f,a in((18.9,66,1.57),(18.9,68.4,1.57),(-19.0,88,1.57),(-19.0,90.3,1.57),(18.6,117,1.57),(-18.7,135,1.57)):table(T(x,f,G+.15,a),2.,rn.choice(((.62,.06,.04),(.05,.20,.36),(.62,.45,.05))))
for i in range(22):
    s=rn.choice((-1,1));f=rn.uniform(58,152);x=s*rn.uniform(16.2,17.8)
    if not rgc(x,f,1.):chair(T(x,f,G+.15,-s*1.57+rn.uniform(-.5,.5)+math.pi),rn.choice(((.55,.05,.03),(.03,.22,.40),(.05,.28,.14),(.65,.35,.03))))
def cooler(M,c):B_['white'].box(M,.62,.38,.34,c);B_['white'].box(M@Tr(0,0,.34),.65,.41,.09,(.74,.74,.71));B_['white'].path([M@Vector((-.3,-.21,.30)),M@Vector((-.3,-.21,.46)),M@Vector((.3,-.21,.46)),M@Vector((.3,-.21,.30))],.014,(.7,.7,.68),5)
def ball_(M,r=.13):B_['ball'].sph(M@Tr(0,0,r),r,(.62,.17,.03),24,14)
for x,f in((17.4,65),(-17.5,92.3),(17.2,119)):cooler(T(x,f,G+.15,1.5),(.05,.16,.36))
for x,f in((-6,38.5),(9,51.6),(-12.4,95),(6.5,118),(-3,211),(5.5,214.5)):ball_(Tr(x,f,G))
for x,f in((20.6,64.6),(-20.8,86.4)): # kettle grills
    M=Tr(x,f,h1(x,f)+.05);[B_['steel'].rod(M@Vector((.26*math.cos(a),.26*math.sin(a),0)),M@Vector((.13*math.cos(a),.13*math.sin(a),.55)),.014,(.5,.5,.5),5) for a in(0,2.1,4.2)];B_['tank'].lathe(M@Tr(0,0,.55),[(.05,0),(.24,.10),(.29,.24),(.30,.26),(.26,.40),(.12,.49),(.001,.50)],20,col=(.03,.03,.033))
# ---- light: masts, street lamps, strings of bulbs from tree to post
mats=[(-29,57,(3,96,G)),(29,57,(-3,100,G)),(-34,158,(4,150,G)),(34,158,(-4,205,G)),(-40,212,(3,205,G))]
for x,f,aim in mats:mast(B_,x,f,h1(x,f),25-(h1(x,f)-G),aim,120000)
for x,f in((-18.6,40),(18.6,30),(-18.6,99),(18.6,92),(-18.6,150),(18.6,140)): # lantern posts on the walk
    y=G+.15;B_['iron'].lathe(Tr(x,f,y),[(.19,0),(.19,.12),(.12,.30),(.075,.42),(.055,3.4),(.09,3.45),(.05,3.55),(.12,3.70)],12,col=(.02,.024,.022));B_['iron'].lathe(Tr(x,f,y+4.22),[(.27,0),(.20,.12),(.05,.22),(.001,.34)],8,col=(.02,.024,.022));[B_['iron'].rod((x+.12*math.cos(a),f+.12*math.sin(a),y+3.7),(x+.23*math.cos(a),f+.23*math.sin(a),y+4.22),.014,(.02,.024,.022),4) for a in np.arange(6)*1.047];B_['bulb'].lathe(Tr(x,f,y+3.78),[(.06,0),(.10,.18),(.07,.34),(.001,.36)],10,col=(1,.62,.28));point((x,f,y+3.95),(1,.60,.27),620,.12)
def string_(a,b,sag=.9,n=16,r=.055):
    a,b=Vector(a),Vector(b);P=[a.lerp(b,i/n)-Vector((0,0,4*sag*i/n*(1-i/n))) for i in range(n+1)];B_['dark'].path(P,.013,(.01,.01,.01),4);[(B_['dark'].rod(p,p-Vector((0,0,.09)),.018,(.01,.01,.01),5),B_['bulb'].sph(Tr(*(p-Vector((0,0,.15)))),r,(1,.62,.27),8,6)) for p in P[1:-1]]
    m=(a+b)/2-Vector((0,0,sag+.4));point(tuple(m),(1,.60,.27),90,.5)
R_=30.5;PO=[(R_*math.cos(math.radians(a)),HF-6+R_*math.sin(math.radians(a))) for a in(-18,8,34,62,90,118,146,172,198)] # round the court
for i,(x,f) in enumerate(PO):B_['white'].box(T(x,f,G,math.radians(45)),.20,.20,5.4,(.30,.20,.12));B_['white'].box(T(x,f,G,math.radians(45)),.62,.62,.5,(.10,.12,.14))
for a,b in zip(PO,PO[1:]):string_((*a,G+5.3),(*b,G+5.3),1.1,18,.075)
for s in(-1,1): # and along both walks
    Q=[(s*17.9,f) for f in np.arange(28,158,13)]
    for x,f in Q:B_['white'].box(Tr(x,f,G+.1),.13,.13,4.2,(.32,.22,.13))
    for a,b in zip(Q,Q[1:]):string_((*a,G+4.2),(*b,G+4.2),.8,13,.062)
# ---- the tank on the hill, painted for what everybody here plays
wx,wf=-82,455.;wy=h1(wx,wf)-2;r=11.;zc=wy+36
for a in np.arange(6)*1.0472:B_['tower'].rod((wx+14*math.cos(a),wf+14*math.sin(a),wy),(wx+8.6*math.cos(a),wf+8.6*math.sin(a),zc-5),.55,(.55,.56,.56),8);[B_['tower'].rod((wx+q0*math.cos(a),wf+q0*math.sin(a),z0),(wx+q1*math.cos(a+1.0472),wf+q1*math.sin(a+1.0472),z1),.10,(.5,.5,.5),4) for q0,z0,q1,z1 in((14,wy,12,wy+12),(12,wy+12,10,wy+24))]
B_['tower'].rod((wx,wf,wy),(wx,wf,zc-9),1.3,(.55,.56,.56),12);B_['tower'].lathe(Tr(wx,wf,zc-1.2),[(r*1.0,0),(r*1.13,0),(r*1.13,.35),(r,.35)],40,col=(.5,.5,.5));B_['tball'].sph(Tr(wx,wf,zc),r,(.62,.17,.03),48,28)
for M in(Rx(0),Rx(math.pi/2),Rx(math.pi/2)@Rx(math.pi/2)@Ry(math.pi/2)):B_['dark'].path([Tr(wx,wf,zc)@Rz(.5)@M@Vector((r*1.004*math.cos(a),r*1.004*math.sin(a),0)) for a in np.linspace(0,6.283,60)],.17,(.02,.015,.012),5)
for s in(-1,1):B_['dark'].path([Tr(wx,wf,zc)@Rz(.5)@Vector((r*1.004*math.sin(t)*math.cos(p_),r*1.004*math.sin(t)*math.sin(p_),r*1.004*math.cos(t))) for t,p_ in[(1.57+.95*math.sin(v),s*(.0)+1.57*(s+1)+ .95*math.cos(v)) for v in np.linspace(0,6.283,50)]],.17,(.02,.015,.012),5)
B_['beacon'].sph(Tr(wx,wf,zc+r+1.2),.5,(3,.05,.02),8,6);spot((wx-20,wf-34,wy+4),(wx,wf,zc),(1,.86,.66),26000,50,1)
# ---- the board that shows the call, on the lawn
x,f=25.,88.;y=h1(x,f);yaw=-math.atan2(x,f+7)*.8;M=T(x,f,G,yaw);w,hh=8.4,4.7;z=5.2;[B_['white'].box(M@Tr(s*3.1,.25,0),.34,.34,z+hh+.2,(.16,.10,.06)) for s in(-1,1)];B_['dark'].box(M@Tr(0,.1,z),w,.45,hh,(.03,.035,.04));[B_['white'].box(M@Tr(0,-.06,z+q),w+.3,.42,.22,(.16,.10,.06)) for q in(-.12,hh-.08)];[B_['white'].box(M@Tr(s*w/2,-.06,z-.1),.24,.42,hh+.2,(.16,.10,.06)) for s in(-1,1)];quad(M@Tr(0,-.15,z+.12),w-.3,hh-.25,flat('scr',(.004,.004,.005)),'scr');q=M@Tr(0,.1,z+hh+.2);B_['roofb'].q([q@Vector(v) for v in((-w/2-.4,-.7,0),(w/2+.4,-.7,0),(w/2+.4,0,.55),(-w/2-.4,0,.55))],[(0,0)]*4,(.05,.05,.055));B_['roofb'].q([q@Vector(v) for v in((w/2+.4,.7,0),(-w/2-.4,.7,0),(-w/2-.4,0,.55),(w/2+.4,0,.55))],[(0,0)]*4,(.05,.05,.055))
hoop(B_,HX,HF,HY,G,board=label('bb',boardart,6.3,3.7,130,.35));spot((-5,HF-9,HY-3.5),(0,HF+1.3,HY+1.2),(1,.9,.75),2600,60,.3);clock('gear')
# ---- your deck, over the garage
DK=C['DECK'];dw=DK['x']
for i in range(int(2*dw/.142)):x=-dw+(i+.5)*.142;q=rn.uniform(.75,1.2);m=rn.uniform(-4,-1);[B_['plank'].box(Tr(x,(a+b)/2,-.045+rn.uniform(-.002,.002)),.136,b-a-.006,.045,(q,q*.97,q*.94)) for a,b in((-8.5,m),(m,1.6))]
B_['plank'].box(Tr(0,1.62,-.32),2*dw,.05,.32,(.8,.78,.75));B_['white'].box(Tr(0,1.70,-.42),2*dw+.5,.14,.12,(.72,.71,.67))
for s in(-1,1):
    X=s*(dw-.08)
    for f in(1.45,-.35,-2.15,-3.95):B_['white'].box(Tr(X,f,-.02),.13,.13,1.16,(.72,.71,.67));B_['white'].box(Tr(X,f,1.14),.18,.18,.05,(.74,.73,.69));B_['white'].lathe(Tr(X,f,1.19)@Rz(.785),[(.10,0),(.001,.08)],4,col=(.74,.73,.69))
    B_['white'].box(Tr(X,-1.8,.98),.10,6.6,.07,(.72,.71,.67));B_['white'].box(Tr(X,-1.8,.10),.06,6.6,.07,(.72,.71,.67));[B_['white'].box(Tr(X,1.35-i*.125,.16),.035,.035,.84,(.72,.71,.67)) for i in range(48)]
    B_['white'].box(Tr(X,1.45,1.1),.10,.10,1.55,(.72,.71,.67));B_['white'].box(Tr(X,-3.95,1.1),.10,.10,1.55,(.72,.71,.67));string_((X,1.45,2.62),(X,-3.95,2.62),.32,14,.034);point((X-s*.3,-.6,2.0),(1,.60,.27),16,.3)
def bbig(M,r=.12):
    B_['ball'].sph(M@Tr(0,0,r),r,(.60,.16,.03),36,20)
    for Q in(Rx(.2),Rx(math.pi/2+.2),Ry(math.pi/2)@Rx(.2)):B_['dark'].path([M@Tr(0,0,r)@Q@Vector((r*1.002*math.cos(a),r*1.002*math.sin(a),0)) for a in np.linspace(0,6.283,40)],.0032,(.012,.01,.01),5)
bbig(T(-2.45,.85,0,.5));bbig(T(-2.75,1.12,0,2.));bbig(T(-2.57,1.0,.205,1.1));cooler(T(3.05,.95,0,-.25)@Matrix.Scale(1.05,4),(.50,.035,.025));chair(T(-3.15,-.35,0,.95),(.03,.22,.40));chair(T(3.1,-.45,0,-1.0+0),(.60,.30,.03))
[B_['tank'].lathe(T(x,f,z),[(.030,0),(.032,.01),(.032,.11),(.028,.12),(.001,.121)],14,col=c) for x,f,z,c in((2.93,.90,.455,(.55,.04,.03)),(3.12,1.02,.455,(.6,.6,.6)),(3.22,.88,.455,(.05,.2,.4)))]
hitmat();mm={**hmats(),**gmats(),'white':vc('wht',.55,0,.22),'cloth':vc('clothm',.85),'tank':vc('tankm',.25,.2,.1,0,.6),'flagm':vc('flm',.5),'tower':vc('tow',.5,.2,.35),'tball':vc('tbl',.55,0,.35),'ball':vc('bbl',.65,0,.15,.3),'roofb':vc('rfb',.8),'plank':tex('plank','weathered_brown_planks',1.3,.75,.9,bs=.5,bd=.01,rough=.65)};mm['iron']=vc('iron2',.4,.5);mm['beacon']=emi('sbeac',9,False);B_.done(mm,SMOOTH+('tball',),{'white':.006,'plank':.004});clock('props')
# ---- turf you can see blade by blade, near enough to matter
GR=leafm('gr',(.045,.105,.020),(.060,.125,.026),.35);P_=[blades('tf%d'%i,GR,2.5,1500 if DRAFT else 5200,.085,.017,i) for i in range(3)];hide(P_);lim=95 if not DRAFT else 60
def keep(x,f):
    s=float(sd(np.array(x),np.array(f)));return 4.7<s<34 and abs(x)/(f+7)<.66 and not cut(x,f,1.2) and not inh(x,f,-1.2)
scatter(P_,ht,np.arange(-62,62,2.3),np.arange(26,lim,2.3),keep,.0);clock('turf')
world(TEX+os.environ.get('SKY','qwantani_dusk_2_puresky')+'_4k.hdr',float(os.environ.get('ROT','238')),(1.0,.86,.98),float(os.environ.get('SKYE','.15')))
kinds(bulb=8,sbeac=4,panetv=10);shoot('street',{'air':((-60,-60,75),(0,130,-10),50),'court':((-26,160,2),(4,228,-4),60),'left':((8,48,-6),(-34,86,-8),62),'back':((20,30,16),(0,-3,0),45)})
