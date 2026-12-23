# Moonfall: the land, the fallen moon, then the nine. Metres; x east, y north, z up. The valley falls from the pass (+x) to the lake (-x, z=0).
import numpy as np
from scipy.ndimage import map_coordinates, spline_filter, gaussian_filter, distance_transform_edt as edt
from scipy.interpolate import PchipInterpolator as PC
from scipy.spatial import cKDTree
from PIL import Image, ImageDraw
rg=np.random.default_rng(11)
NZ=[spline_filter(rg.uniform(-1,1,(256,256)),mode='grid-wrap') for _ in range(6)]
def n1(x,y,l,k=0): return map_coordinates(NZ[k%6],[(y/l+17.3*k)%256,(x/l+9.1*k)%256],order=3,mode='grid-wrap',prefilter=False)
def fbm(x,y,l,o=4,k=0,g=.5): return sum(n1(x,y,l/2**i,k+i)*g**i for i in range(o))
def ridg(x,y,l,o=5,k=0):
    s=0;a=1
    for i in range(o): s=s+a*(1-np.abs(n1(x,y,l/2**i,k+i))*1.7); a*=.5
    return s/1.9
S=lambda t:(lambda u:u*u*(3-2*u))(np.clip(t,0,1))
z0=lambda x:75+np.asarray(x,float)*.053
FP=np.array([(1010,50),(809,4),(560,-70),(250,-115),(-60,-70),(-350,-45),(-600,-95),(-850,-130),(-1010,-150)],float)
_t=np.r_[0,np.cumsum(np.hypot(*np.diff(FP,axis=0).T))]; FS=np.arange(0,_t[-1],3.); FC=np.c_[PC(_t,FP[:,0])(FS),PC(_t,FP[:,1])(FS)]; FT=cKDTree(FC); FL=_t[-1]
def ell(x,y,cx,cy,rx,ry,rot,w=.12,k=2):
    c,s=np.cos(rot),np.sin(rot); X=((x-cx)*c+(y-cy)*s)/rx; Y=(-(x-cx)*s+(y-cy)*c)/ry
    return np.hypot(X,Y)*(1+w*n1(x,y,max(rx,ry)*.6,k)+w*.4*n1(x,y,max(rx,ry)*.2,k+1))
# craters: x,y,rx,ry,rot,depth,rim, water level below rim ground (or None)
CR=[(1400,120,240,95,.1,40,11,15),(1130,-420,120,85,.3,26,7,11),(1010,-560,85,62,.5,20,5,None),(-60,300,130,95,.2,30,8,13),(110,390,85,66,.4,20,6,8),(250,330,60,45,.1,14,5,None),
(520,520,95,70,-.3,22,6,None),(-240,-640,110,80,.2,24,7,10),(-700,-480,130,90,.15,26,7,11),(-900,560,95,70,.3,20,6,None),(-1000,-560,80,56,0,18,5,None),(420,-720,80,60,.4,18,5,None),(1420,-240,60,44,.2,13,4,None)]
g2=np.random.default_rng(5)
HL={1:((1650,780),(1262,650)),2:((1205,560),(1078,448)),3:((1105,75),(722,-22)),4:((690,-245),(215,-437)),5:((60,-430),(-127,-452)),6:((-75,-69),(-440,-64)),7:((-628,143),(-418,442)),8:((-505,512),(-841,398)),9:((-914.4,193.3),(-1203,-178))}
def fr(h):
    T,G=map(np.array,HL[h]); d=(G-T)/np.hypot(*(G-T)); r=np.array([d[1],-d[0]]); return T.astype(float),d,r,float(np.hypot(*(G-T)))
def P(h,s,l): T,d,r,_=fr(h); return T+d*s+r*l
STR=[(1-0,)]
for s,l,rr in [(128,-4,44),(202,10,36)]: p=P(8,s,l); CR.append((p[0],p[1],rr*1.25,rr*1.0,np.arctan2(*fr(8)[1][::-1])+.25,9.5,3.2,None))
for _ in range(46):
    x,y=g2.uniform(-1200,1700),g2.uniform(-800,850); r=g2.uniform(12,38)
    if min(np.hypot(*(np.array([x,y])-P(h,s,0))) for h in HL for s in np.linspace(0,fr(h)[3],9))<r+75 or FT.query([x,y])[0]<150: continue
    CR.append((x,y,r*1.25,r,.1,r*.22,r*.06,None))
def bump(x,y,cx,cy,R,h,k=1): return h*S(1-ell(x,y,cx,cy,R,R*.85,.3,.16,k))
CK=[[(-790,212,3),(-745,226,7),(-700,238,9),(-620,262,13),(-527,285,25),(-430,312,36),(-330,322,30),(-215,350,12),(-120,365,3)],[(-1000,-330,8),(-850,-380,11),(-690,-350,8),(-520,-395,4)],[(-1060,130,8),(-1080,330,10),(-1010,520,4)],[(-420,300,8),(-330,420,5),(-250,520,2)]]
def ckp(c):
    c=np.array(c,float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(c[:,:2],axis=0).T))];q=np.arange(0,t[-1],2.); X=PC(t,c[:,0])(q);Y=PC(t,c[:,1])(q);W=PC(t,c[:,2])(q)
    X=X+6*n1(q,q*0,26,1)+2.5*n1(q,q*0,9,2);Y=Y+6*n1(q,q*0,26,3)+2.5*n1(q,q*0,9,4); return np.c_[X,Y],W*(1+.25*n1(q,q*0,14,5))
CKs=[ckp(c) for c in CK]
def crackd(x,y):  # signed distance to the crack's edge, <0 inside
    pts=np.c_[np.ravel(x),np.ravel(y)];d=np.full(len(pts),99.)
    for p,w in CKs:
        q,i=cKDTree(p).query(pts,distance_upper_bound=90); ok=np.isfinite(q); d[ok]=np.minimum(d[ok],q[ok]-w[i[ok]]/2)
    return d.reshape(np.shape(x))
SK=[]  # skid scars: x,y (rest), direction it came from (unit), length, half width, depth
trk4=np.array([(700,-235),(600,-308),(505,-375),(430,-412),(330,-432),(215,-437),(120,-430)],float)
tt=np.r_[0,np.cumsum(np.hypot(*np.diff(trk4,axis=0).T))]; _q=np.arange(0,tt[-1],3.); T4=np.c_[PC(tt,trk4[:,0])(_q),PC(tt,trk4[:,1])(_q)]; N4=np.gradient(T4,axis=0); N4/=np.hypot(*N4.T)[:,None]; N4=np.c_[N4[:,1],-N4[:,0]]; K4=cKDTree(T4); B4=gaussian_filter(z0(T4[:,0])+6*fbm(T4[:,0],T4[:,1],330,2,0),12)+5
HK=cKDTree(np.array([P(h,s,l) for h in HL for s in np.arange(-30,fr(h)[3]+30,12) for l in ((0,) if h!=9 else (-45,0,45))]))
def base(x,y):
    x=np.asarray(x,float);y=np.asarray(y,float)
    yc=120*np.sin(x/900); d=np.abs(y-yc)-(900+130*n1(x,y,520,1)); q=np.clip(d/1000,0,3)
    z=z0(np.clip(x,-1500,2400))+13*fbm(x,y,330,3,0)+3.6*fbm(x,y,95,3,3)
    side=S(q/1.1)*520+np.clip(q-1,0,2)*160; z=z+side*(.72+.5*ridg(x,y,620,6,2))+S(q*3)*26*fbm(x,y,130,4,1)
    qx=np.clip((x-1720)/1100,0,3); z=z+(S(qx)*430+np.clip(qx-1,0,2)*120)*(.75+.45*ridg(x,y,560,6,4))*(1-.72*np.exp(-((y-190)/150)**2)*S((x-1700)/500))
    shore=-1345-60*n1(x,y,260,2)-14*n1(x,y,60,3); z=z-S((shore-x)/150)*(np.maximum(z,0)*(1-S(q*1.3))+24*(1-S(q*1.3)))
    z=z+bump(x,y,1690,800,170,34)+bump(x,y,-460,510,240,19,3)+bump(x,y,-640,125,120,21)+bump(x,y,1212,568,95,10)+bump(x,y,-960,250,130,12)+bump(x,y,1230,590,120,14)
    # natural rock: old ledges stepping across the valley floor, kept off the lines of play
    sh_=np.shape(x); Dh=HK.query(np.c_[x.ravel(),y.ravel()],distance_upper_bound=110)[0]; Dh=np.where(np.isfinite(Dh),Dh,110).reshape(sh_); f=fbm(x,y,300,4,5)
    z=z+S((Dh-52)/45)*S((x+1330)/120)*(10*S((f-.13)/.05)+9*S((f+.22)/.05)-9+1.6*fbm(x,y,26,3,2)*S((.12-np.abs(f-.15))/.08))
    # the Long Ledge: a rock wall with a shelf at its foot
    dd,i=K4.query(np.c_[x.ravel(),y.ravel()],distance_upper_bound=230); ok=np.isfinite(dd); i=np.minimum(i,len(T4)-1); l=((np.c_[x.ravel(),y.ravel()]-T4[i])*N4[i]).sum(1); l=np.where(ok,l,999).reshape(sh_); s=_q[i].reshape(sh_); b=B4[i].reshape(sh_)
    w1=5.*n1(x,y,34,1)+1.8*n1(x,y,9,2)+.25*n1(x,y,3.4,3); ln=l+w1; e=S((s-120)/80)*(1-S((s-545)/70)); cl=42*e*(1+.16*n1(s,s*0,90,4)); up=cl*(.34*S((-ln-31)/4.)+.36*S((-ln-37.5)/4.)+.30*S((-ln-44)/4.5))+.9*n1(x,y,7,4)*S((-ln-30)/3)
    lf=1-S((-l-70)/130); rt=1-S((ln-37)/3.2); wt=np.where(l<0,lf,rt)*e; z=z*(1-wt)+(b+up)*wt; z=z-5*e*S((ln-36)/5)*(1-S((l-90)/70))
    for sx,sy,ux,uy,Ln,hw,de in SK:
        k_=(np.abs(x-sx)<Ln*1.3+hw)&(np.abs(y-sy)<Ln*1.3+hw)
        if not k_.any(): continue
        x_,y_=x[k_],y[k_]; X=(x_-sx)*ux+(y_-sy)*uy; Yy=np.abs((x_-sx)*-uy+(y_-sy)*ux)*(1+.15*n1(x_,y_,20,1)); k=S((X+hw*.6)/hw)*(1-S((X-Ln*.45)/(Ln*.55))); z[k_]+=(-de*k*(1-S((Yy/hw-.45)/.55))+de*.42*np.exp(-((Yy/hw-1.25)/.3)**2)*k+de*.75*np.exp(-((X+hw*1.35)/(hw*.45))**2-(Yy/hw/1.1)**2))*S((Dh[k_]-20)/30)
    # the Furrow
    dd,i=FT.query(np.c_[x.ravel(),y.ravel()],distance_upper_bound=330); i=np.minimum(i,len(FS)-1); dd=np.where(np.isfinite(dd),dd,999).reshape(x.shape); s=FS[i].reshape(x.shape)
    Q6=S((x+520)/110)*(1-S((x-10)/90)); pl=S((330-dd)/120)*Q6*.9; z=z*(1-pl)+(z0(x)-3+1.6*fbm(x,y,120,3,1))*pl
    w=(70+16*n1(s,s*0,240,2)+15*S((s-900)/500))*(1+.14*n1(x,y,70,4)+.06*n1(x,y,22,5)); D=S(s/270)*35*(1-.24*Q6)*(1-.62*S((s-1250)/650))
    fl=z0(x)-D+2.2*fbm(x,y,80,3,2); r=dd/w; m=1-S((r-.52)/.52); e=S(s/170)*(1-S((s-FL+120)/110))
    lev=(12+5*n1(x,y,60,1))*np.exp(-((r-1.32)/.34)**2)*e*(1-.85*Q6); z=z*(1-m*e)+(fl)*m*e+lev
    for cx,cy,rx,ry,ro,de,ri,wl in CR:
        R=max(rx,ry)*2.2; k=(np.abs(x-cx)<R)&(np.abs(y-cy)<R)
        if not k.any(): continue
        X,Y=x[k],y[k]; r=ell(X,Y,cx,cy,rx,ry,ro); b=z0(cx)+(z[k]-z0(cx))*.75; inn=1-S((r-.25)/.72)
        z[k]=z[k]*(1-S(1.25-r))+b*S(1.25-r)-de*inn+ri*np.exp(-((r-1.08)/.2)**2)*(1+.5*n1(X,Y,30,2))
    for l6,h6 in((88,14.),(-86,6.)): p6=P(6,294,l6); z=z+bump(x,y,p6[0],p6[1],56,h6,3)
    T9,d9,r9,_l=fr(9); X9=(x-T9[0])*d9[0]+(y-T9[1])*d9[1]; Y9=-((x-T9[0])*r9[0]+(y-T9[1])*r9[1]); k9=(np.abs(X9-55)<150)&(Y9>0)&(Y9<150)
    if k9.any():
        a,b=X9[k9],Y9[k9]+3.5*n1(x[k9],y[k9],22,2)+1.4*n1(x[k9],y[k9],8,3); e9=S((a+26)/26)*(1-S((a-88)/34)); h9=17*e9*(1+.22*n1(x[k9],y[k9],40,1)); z[k9]+=h9*(.40*S((b-14)/3.6)+.34*S((b-21)/3.6)+.26*S((b-29)/4.5))*(1-S((b-60)/60))+.7*n1(x[k9],y[k9],6,4)*S((b-14)/4)*e9
    c=crackd(x,y); z=z-15*S(-c/3.2+.35)+.7*np.exp(-(c/4)**2)
    return z
# ---------- the fallen moon. A shard is a piece of thick shell: centre c, outward normal n, long axis a, radius R, thickness t, half sizes ru (along a), rv
def unit(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
SH=[]
def shard(c,n,a,R,t,ru,rv,seed,hole=0,nv=9,jag=.2,name='',sq=2.6,res=1.,notch=None):
    n=unit(n);a=np.asarray(a,float);a=unit(a-n*(a@n));b=np.cross(n,a); g=np.random.default_rng(seed); th=np.arange(720)*np.pi/360
    va=np.sort((np.arange(nv)+g.uniform(-.32,.32,nv))*2*np.pi/nv); vr=1+jag*g.uniform(-1,.7,nv)
    se=lambda q:1/((np.abs(np.cos(q))/ru)**sq+(np.abs(np.sin(q))/rv)**sq)**(1/sq)
    p=np.c_[np.cos(va),np.sin(va)]*(vr*se(va))[:,None]; B=np.empty(720)
    for i,q in enumerate(th):
        u=np.array([np.cos(q),np.sin(q)]);best=0
        for k in range(nv):
            A,C=p[k],p[(k+1)%nv]; M=np.array([u,A-C]).T
            if abs(np.linalg.det(M))<1e-9: continue
            r,s=np.linalg.solve(M,A)
            if r>0 and -1e-9<=s<=1+1e-9: best=max(best,r)
        B[i]=best
    f=np.fft.rfftfreq(720,1/720); ns=np.fft.irfft(np.fft.rfft(g.normal(size=720))*(f>4)/np.maximum(f,1)**1.35,720); B*=1+.03*ns/ns.std()
    if notch: B*=1-notch[1]*np.exp(-((np.angle(np.exp(1j*(th-notch[0]))))/notch[2])**2)
    H=np.zeros(720)
    if hole: h=np.fft.irfft(np.fft.rfft(g.normal(size=720))*((f>1)&(f<40))/np.maximum(f,1)**1.2,720); H=hole*(1+.06*h/h.std())
    SH.append(dict(c=np.asarray(c,float),n=n,a=a,b=b,R=R,t=t,B=B,H=H,seed=seed,name=name,res=res)); return SH[-1]
gz=lambda x,y:float(base(np.array([x]),np.array([y]))[0])
def d3(h): d=fr(h)[1]; return np.array([*d,0])
def r3(h): r=fr(h)[2]; return np.array([*r,0])
UP=np.array([0,0,1.])
# the Great Shell: a breaking wave of crust over the 9th
O=np.array([-1080,-150,150.]); az=np.radians(186);el=np.radians(4); N=np.array([np.cos(az)*np.cos(el),np.sin(az)*np.cos(el),np.sin(el)])
shard(O+230*N,N,UP,230,17,286,226,3,nv=14,jag=.11,name='shell',sq=4.2,res=1)
# 1 the Blade
p=P(1,238,-20); a_=unit(UP*.80+r3(1)*.58-d3(1)*.16); shard(np.array([*p,gz(*p)])+a_*54,unit(d3(1)+.25*r3(1)-.1*UP),a_,190,8,86,19,21,name='blade',nv=8,sq=1.7)
# 2 the Cradle: a dish lying on its back, tipped to the tee
L2=fr(2)[3]; p=P(2,L2+10.6,0); DZ=gz(*P(2,L2-34,0))-8.6; dn=unit(-UP+.13*d3(2)); shard([*p,DZ],dn,-d3(2),82,6,57,51,8,name='dish',nv=11,jag=.13,notch=(0,.40,.62))
# 3 the Crust: a bridge of crust across the Furrow, outer face up
p=P(3,262,0); _g0,_g1=gz(*P(3,150,0)),gz(*P(3,372,0)); TL=.118; CZ=(_g0+_g1)/2+15.5; ax3=unit(d3(3)*np.cos(.15)-r3(3)*np.sin(.15)-UP*TL); n3_=unit(UP+TL*d3(3)+.055*r3(3)); shard([*p,CZ],n3_,ax3,1100,13,108,53,14,name='crust',nv=12,jag=.12,sq=4.)
# 5 the Eye
p=P(5,108,2); shard([*p,gz(*p)+27],d3(5)+.12*r3(5)-.05*UP,UP+.05*r3(5),260,10,84,60,33,hole=29,name='eye',nv=9,jag=.17)
# 6 the Keel: a shell hung across the trail, crust down
S6=286; p=P(6,S6,0); F6=gz(*p); ta6=np.radians(36); RV6=25.; CL6=13.6; n=unit(-UP*np.cos(ta6)-d3(6)*np.sin(ta6)+.02*r3(6)); shard([*p,F6+CL6+RV6*np.sin(ta6)-1.0],n,r3(6),390,7,104,RV6,41,name='keel',nv=12,jag=.09,sq=4.2)
g3=np.random.default_rng(77)
FLOW=np.array([-.985,-.17,0])  # the way everything was travelling
def flow(): t=g3.normal()*.38; c,s_=np.cos(t),np.sin(t); return np.array([FLOW[0]*c-FLOW[1]*s_,FLOW[0]*s_+FLOW[1]*c,0])
DEB=[]  # x,y,size,kind,flow
def deb(x,y,h,kind):
    q_,i_=K4.query([x,y]); l_=(np.array([x,y])-T4[i_])@N4[i_]
    if 0<l_<112 and 100<i_*3<400: x,y=np.array([x,y])+N4[i_]*(118-l_)
    f=flow(); DEB.append((x,y,h,kind,f))
    if kind in('ramp','slab','block') and h>16: SK.append((x,y,-f[0],-f[1],h*(3.2 if kind!='block' else 2.0),h*.42,min(h*.10,7)))
def land_debris():
    for i,(x,y,h,kind,f) in enumerate(DEB):
        z=max(gz(x,y),-6); sd=np.cross(UP,f); q=g3.uniform(-1,1,3); nm='wood' if h<60 else 'stray'
        if kind=='lean': # driven in nose first, tail pointing back where it came from
            t=np.radians(g3.uniform(28,66)); a=unit(-f*np.sin(t)+UP*np.cos(t)+sd*q[0]*.25); ro=g3.choice([0,1,2,3])*np.pi/2+q[1]*.5; n0=unit(np.cross(a,sd)); n=n0*np.cos(ro)+np.cross(a,n0)*np.sin(ro); shard(np.array([x,y,z])+a*h*.42,n,a,h*1.9,h*.085,h*.82,h*g3.uniform(.34,.55),300+i,name=nm,nv=8,sq=2.0,jag=.24)
        elif kind=='dome': n=unit(UP+.16*q); shard([x,y,z+h*.24],n,f,h*1.25,h*.10,h*.86,h*.70,300+i,name=nm,nv=9,sq=2.4,jag=.18)
        elif kind=='ramp': # slid, dug its front edge in, tail left in the air
            t=np.radians(g3.uniform(14,33)); a=unit(-f*np.cos(t)+UP*np.sin(t)+sd*q[0]*.12); n=unit(np.cross(sd,a)); n=n*np.sign(n@UP); shard(np.array([x,y,z])+a*h*.42+n*h*.02,n,a,h*1.8,h*.10,h*.86,h*g3.uniform(.42,.62),300+i,name=nm,nv=8,sq=2.5,jag=.2)
        elif kind=='slab': n=unit(UP*(1 if q[2]>-.4 else -1)+.22*q); shard([x,y,z+h*.05],n,f,h*2.4,h*.13,h*.75,h*.5,300+i,name=nm,nv=8,sq=2.6,jag=.22)
        elif kind=='block': n=unit(q+[0,0,.4]); shard(np.array([x,y,z+h*.12])+n*h*.22,n,unit(g3.normal(size=3)),h*1.1,h*.52,h*.46,h*.40,300+i,name=nm,nv=8,sq=2.2,jag=.2)
for x,y,h,k in[(-1520,120,95,'lean'),(-1640,-420,120,'ramp'),(-1790,240,70,'block'),(-1470,-640,80,'lean'),(-1560,430,60,'dome'),(1290,1150,120,'lean'),(700,1130,170,'ramp'),(60,1080,95,'block'),(-620,1120,150,'lean'),(980,-1090,150,'lean'),(330,-1160,120,'dome'),(-420,-1050,170,'ramp'),(-980,-1010,95,'lean'),(1500,-760,100,'ramp'),(1980,420,130,'lean'),
 (300,140,64,'ramp'),(110,190,34,'block'),(840,700,85,'lean'),(620,330,44,'dome'),(-200,110,40,'slab'),(1490,330,54,'dome'),(1220,-90,44,'lean'),(-820,-330,62,'ramp'),(-700,-240,24,'block'),(30,-205,26,'lean'),(930,-290,46,'ramp'),(1330,470,38,'slab'),(-210,640,52,'lean'),(-760,650,46,'dome'),(-1010,430,40,'lean'),(-300,270,20,'block'),
 (560,-190,42,'lean'),(455,-225,34,'ramp'),(380,-300,40,'dome'),(500,-265,15,'block'),(275,-300,46,'lean'),(150,-330,36,'ramp'),(205,-275,16,'block'),(90,-520,58,'lean'),(-20,-600,44,'ramp'),(640,-560,70,'lean'),(800,-420,56,'dome'),(420,-620,60,'ramp'),(700,-140,26,'slab'),(340,-215,14,'block'),(-300,-330,36,'dome'),(-420,-330,30,'lean'),(-560,-300,40,'slab'),
 (1450,560,30,'lean'),(1140,760,44,'ramp'),(1010,560,26,'block'),(1250,820,36,'dome'),(-330,560,26,'lean'),(-620,240,20,'block'),(-900,150,34,'lean'),(-1010,-420,48,'ramp'),(1350,560,16,'block'),(-820,520,24,'lean')]: deb(x,y,h,k)
for _ in range(60):
    x,y=g3.uniform(-1200,1700),g3.uniform(-850,850)
    if HK.query([x,y])[0]<85 or FT.query([x,y])[0]<120 or K4.query([x,y])[0]<100 or min(np.hypot(x-d_[0],y-d_[1]) for d_ in DEB)<45: continue
    deb(x,y,g3.uniform(6,24),g3.choice(['lean','dome','ramp','block','slab'],p=[.24,.16,.2,.28,.12]))
land_debris()
# 4 the Lean-To: a slab come to rest against the rock wall
k=int(338/3); mid=T4[k]; rr_=np.array([*N4[k],0]); fz=float(B4[k]); foot=np.array([*mid,fz-6])+rr_*45; top=np.array([*mid,fz+46])-rr_*49; a=unit(top-foot); fw_=unit(np.cross(a,UP)); n=unit(np.cross(fw_,a)); n=n*np.sign(n@UP); shard((foot+top)/2+n*15.5,n,a,118,8,np.linalg.norm(top-foot)/2+10,27,51,name='leanto',nv=9,jag=.14,sq=3.2)
# 8 the Turtleback
p=P(8,282,3); shard([*p,gz(*p)+11.5],unit(UP+.03*d3(8)),d3(8),92,7,50,47,61,name='turtle',nv=11,jag=.12,sq=2.5)
def sh_local(sh,p):  # p (...,3) -> r, u, v
    q=p-(sh['c']-sh['R']*sh['n']); r=np.linalg.norm(q,axis=-1); k=q@sh['n']; return r,sh['R']*np.arctan2(q@sh['a'],k),sh['R']*np.arctan2(q@sh['b'],k)
def sh_in(sh,u,v): i=(np.arctan2(v,u)%(2*np.pi))*360/np.pi; rr=np.hypot(u,v); return rr-np.interp(i,np.arange(721),np.r_[sh['B'],sh['B'][0]])
def topz(name,x,y):  # height of the lying shards' upper face, nan off them
    sh=[s for s in SH if s['name']==name][0]; O=sh['c']-sh['R']*sh['n']; r=np.hypot(x-O[0],y-O[1]); R=sh['R'] if name in('crust','turtle') else sh['R']-sh['t']; q=np.sqrt(np.maximum(R*R-r*r,0)); z=O[2]+q if name in('crust','turtle') else O[2]-q
    _,u,v=sh_local(sh,np.stack([x,y,z],-1)); return z,sh_in(sh,u,v)
# ---------- the golf
def H(tees,fw,green,sand,note=''): return dict(tees=tees,fw=fw,g=green,sand=sand)
# fairway tracks: (s,l,half width) in the hole's frame, or world if first item is 'w'. green: s,l,len,wid,turn(deg),bend,tilt%,tiltdir(deg from play; 0 = back to front),idea. sand: s,l,r1,r2,rot,depth
L={h:fr(h)[3] for h in HL}
HO={
1:H([0,26,58,96],[[(150,-24,9),(185,-42,17),(240,-54,20),(300,-42,18),(372,-8,15)],[(165,30,10),(205,46,19),(250,54,23),(300,48,15)]],(L[1],0,38,20,-22,3,2.6,10,'ridge'),[(262,-82,11,6,20,1.3),(L[1]-19,-17,9,5,-30,1.6),(L[1]+4,16,12,5,70,1.7),(338,4,8,6,10,1.2)]),
2:H([0,18,40,58],[[(L[2]-46,0,9),(L[2]-22,0,15)]],(L[2]+1,0,34,27,35,0,2.2,15,'dip'),[(L[2]-37,-19,8,5,20,1.5)]),
3:H([0,28,62,104],[[(150,0,17),(182,0,24),(212,-2,31),(262,-1,33),(312,1,28),(345,2,20),(366,3,13)]],(L[3]+5,2,22,37,16,0,2.6,-14,'tier'),[(256,8,24,16,14,2.6),(196,31,6,5,20,1.2),(322,-22,7,5.5,20,1.3),(L[3]+19,9,6,13,14,1.9),(L[3]-9,-21,7,5,30,1.5)]),
4:H([0,26,60,110],[['w']+[(*T4[int(q/3)],w) for q,w in((130,14),(180,20),(235,23),(290,22),(345,20),(400,17),(445,14),(470,12))],['w']+[(*(T4[int(q/3)]+N4[int(q/3)]*l),w) for q,l,w in((150,58,12),(185,64,20),(235,68,24),(285,68,22),(325,64,13))]],(L[4]-2,0,44,16,16,3,2.4,-20,'step'),[(425,-8,7,5,0,1.3),(L[4]-26,14,8,5,25,1.6),(L[4]-2,-15,13,4.5,14,1.7),(L[4]+11,12,6,5,0,1.4)]),
5:H([0,15,32,52],[[(128,-10,10),(155,-6,17),(172,-2,17)],[(98,-88,13),(130,-84,18),(158,-62,17),(176,-32,13)]],(L[5]+2,2,34,31,-30,4,2.4,20,'ridge'),[(L[5]-19,17,8,7,0,2.9),(L[5]+14,-19,12,5,-60,1.5)]),
6:H([0,26,56,96],[[(112,0,13),(150,1,20),(190,1,23),(218,0,19),(229,0,12)],[(148,96,11),(172,108,19),(205,114,23),(240,112,20),(268,106,12)],[(148,-96,11),(172,-107,19),(205,-112,23),(240,-109,20),(268,-103,12)],[(276,0,20),(296,0,21),(320,0,18),(346,0,13)]],(L[6]+3,0,42,21,8,3,2.4,15,'bowl'),[(L[6]-2,-19,10,5.5,12,1.9),(L[6]+4,20,9,5,-10,1.9),(196,146,10,6,0,1.4)]),
7:H([0,22,52,92],[[(84,-22,12),(108,-16,19),(130,-10,20),(148,-4,14)],[(168,-32,15),(196,-24,29),(236,-6,33),(284,14,26),(326,27,14)]],(L[7]-3,38,28,22,32,3,2.2,25,'front'),[(228,33,9,6,30,1.4),(L[7]-20,23,8,5.5,30,2.6),(L[7]+3,20,9,4.5,20,1.5)]),
8:H([0,16,38,64],[[(92,-4,12),(128,-4,25),(165,3,18),(202,10,24),(214,8,17)],[(184,-22,11),(216,-48,13),(258,-66,14),(300,-62,13),(334,-36,10)],[(268,58,7),(296,55,10),(322,42,11),(342,22,9)],[(330,0,8),(342,1,13)]],(L[8]+1,2,29,21,35,0,2.0,10,'dip'),[(L[8]+20,-8,10,5,95,1.5),(L[8]-9,-17,10,6,-30,1.7),(272,-87,9,6,0,1.4),(L[8]-1,20,8,5,10,1.4)]),
9:H([0,24,54,96],[[(140,24,12),(178,42,22),(218,50,26),(248,50,22),(262,48,14)],[(338,44,13),(366,42,20),(398,32,19),(430,16,14)],[(172,-38,10),(208,-50,17),(246,-57,19),(276,-56,13)]],(L[9]+1,0,44,22,-24,-4,2.2,30,'tier'),[(299,45,42,27,-8,2.4),(L[9]-18,21,9,5.5,30,1.7),(L[9]+12,-17,7,5.5,0,1.6),(L[9]+30,6,9,5,70,1.5)])}
NAME={1:'First Light',2:'The Cradle',3:'The Crust',4:'The Lean-To',5:'The Eye',6:'The Keel',7:'The Glowing Crack',8:'The Turtleback',9:'The Great Shell'}; PAR=[4,3,4,5,3,4,4,4,5]
WAT=[(c[0],c[1],max(c[2],c[3])*1.12,float(z0(c[0]))-c[7]) for c in CR if c[7]]
_p=P(9,384,-33); POND=(_p[0],_p[1],84,43,float(np.arctan2(fr(9)[1][1],fr(9)[1][0]))-.12)
WAT.append((POND[0],POND[1],85,2.6))
SL={7:(-541,264)};SZ={7:53}
def ras(poly,x0,y0,nx,ny,st):
    im=Image.new('L',(nx,ny)); a=(np.asarray(poly)-[x0,y0])/st; ImageDraw.Draw(im).polygon([tuple(p) for p in a],fill=1); return np.array(im,bool)
def sdf(m,st): return (edt(~m)-edt(m)+(m-.5))*st if m.any() else np.full(m.shape,99.)
def track(h,t):
    if t[0]=='w': a=np.array(t[1:],float); p=a[:,:2]; w=a[:,2]
    else: a=np.array(t,float); p=np.array([P(h,s,l) for s,l,_ in t]); w=a[:,2]
    k=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; q=np.linspace(0,k[-1],160); c=np.c_[PC(k,p[:,0])(q),PC(k,p[:,1])(q)]; W=PC(k,w)(q)
    ph=(q/k[-1]); W=W*np.sqrt(np.clip(np.minimum(ph,1-ph)*14,0.02,1)); W1=W*(1+.13*np.sin(q/23+h)+.07*np.sin(q/9+2*h)); W2=W*(1+.13*np.sin(q/19+2.1*h)+.07*np.sin(q/8+h))
    g=np.gradient(c,axis=0); g/=np.hypot(*g.T)[:,None]; nn=np.c_[g[:,1],-g[:,0]]; return np.r_[c+nn*W1[:,None],(c-nn*W2[:,None])[::-1]]
def blob(cx,cy,r1,r2,ang,seed,k=.13,bend=0):
    g=np.random.default_rng(seed); q=np.linspace(0,2*np.pi,120,endpoint=False); r=1+sum(k/(j-1)**.6*g.uniform(-1,1)*np.cos(j*q+g.uniform(0,6)) for j in range(2,6))
    X=r1*np.cos(q)*r;Y=r2*np.sin(q)*r+bend*((X/r1)**2-.4); c,s=np.cos(ang),np.sin(ang); return np.c_[cx+X*c-Y*s,cy+X*s+Y*c]
def patch(h,st=1.):
    T,d,r,LL=fr(h); pts=[P(h,-28,0),P(h,LL+42,0)]
    for t in HO[h]['fw']: pts+=list(track(h,t))
    pts=np.array(pts); x0,y0=np.floor((pts.min(0)-48)/5)*5; x1,y1=np.ceil((pts.max(0)+48)/5)*5; nx,ny=int((x1-x0)/st)+1,int((y1-y0)/st)+1
    X,Y=np.meshgrid(x0+np.arange(nx)*st,y0+np.arange(ny)*st); Z=base(X,Y); ov=np.zeros_like(Z,bool)
    if h in(2,3,8):
        z,b=topz({2:'dish',3:'crust',8:'turtle'}[h],X,Y); on=b<0
        if h==3:
            s=(X-T[0])*d[0]+(Y-T[1])*d[1];l=(X-T[0])*r[0]+(Y-T[1])*r[1]; ze=topz('crust',*[np.array(q) for q in P(3,166,0)])[0]
            m=S((s-108)/52)*(1-S((np.abs(l)-24)/26))*(1-S((s-168)/10)); Z=Z*(1-m)+np.maximum(Z,ze+.15)*m
            zw=float(topz('crust',*[np.array(q) for q in P(3,360,2)])[0]); m2=S((s-338)/18)*(1-S((s-366)/27))*(1-S((np.abs(l-2)-26)/24)); Z=np.maximum(Z,Z*(1-m2)+(zw-.2)*m2); on&=z>Z-.05; Z=np.where(on,z,Z)
        elif h==8: on&=z>Z-.02; z=z+.35*n1(X,Y,9,1)*S(-b/6)-1.3*(1-S((np.hypot(X-P(8,276,-15)[0],Y-P(8,276,-15)[1])/7-.3)/.7)); Z=np.where(on,z,Z)
        else:
            c=P(2,LL,0); rr=np.hypot(X-c[0],Y-c[1]); fill=np.nanmin(np.where(on,z,np.nan))+3.0; Z=np.where(on,np.maximum(z,fill),Z)
            s=(X-T[0])*d[0]+(Y-T[1])*d[1];l=(X-T[0])*r[0]+(Y-T[1])*r[1]; m=S((s-LL+62)/26)*(1-S((np.abs(l)-20)/22))*(1-S((s-LL+14)/10)); q2=[k for k in SH if k['name']=='dish'][0]; _,u_,v_=sh_local(q2,np.stack([X,Y,z],-1)); ta=np.arctan2(v_,u_); Br=np.interp(ta%(2*np.pi),np.arange(721)*np.pi/360,np.r_[q2['B'],q2['B'][0]])/q2['R']; dr=q2['n']+np.tan(Br*np.cos(ta))[...,None]*q2['a']+np.tan(Br*np.sin(ta))[...,None]*q2['b']; rz=(q2['c']-q2['R']*q2['n'])[2]+q2['R']*dr[...,2]/np.linalg.norm(dr,axis=-1); bk=np.minimum(rz-3.2,gz(*P(2,LL-34,0))+10.5+1.5*n1(X,Y,18,1)); w2=(1-S((b-1.5)/36))*(b>=0); Z=np.where(on,Z,np.maximum(Z,Z*(1-w2)+bk*w2)); Z=Z+np.where(on,0,1.6*np.exp(-((b-5)/6.)**2)*S((s-LL+22)/34)*(1+.5*n1(X,Y,14,2))); Z=Z*(1-m)+fill*m; on&=(m<.5)|(b<0)
        ov=on
    if h==9:
        pr=ell(X,Y,*POND,.13,1); Z=Z*(1-S((1.75-pr)/.6))+np.minimum(Z,5.2+1.2*n1(X,Y,40,2))*S((1.75-pr)/.6); Z=Z-7*S((1.12-pr)/.4)
    if h==6:
        pr=ell(X,Y,*P6,.14,2); Z=Z-5.0*S((1.15-pr)/.45); s=(X-T[0])*d[0]+(Y-T[1])*d[1]; l=(X-T[0])*r[0]+(Y-T[1])*r[1]; far=S((s-254)/10)*(1-S((s-312)/16))*(1-S((np.abs(l)-30)/14)); up=F6-1.9+4.6*np.clip((s-259)/52,0,1)**1.15; Z=np.where(s>257,Z*(1-far)+np.minimum(Z,up+.15*n1(X,Y,14,2))*far,Z)
    Z0=Z.copy(); fm=np.zeros_like(ov)
    for t in HO[h]['fw']: fm|=ras(track(h,t),x0,y0,nx,ny,st)
    if h==3: # turf on the crust, ragged, and nothing in the gap
        zc,b=topz('crust',X,Y); s=(X-T[0])*d[0]+(Y-T[1])*d[1]; fm&=(b<-4)|(s<172)|(s>362)
    if h==9: fm&=ell(X,Y,*POND,.13,1)>1.13
    ck=crackd(X,Y); fm&=ck>2.5
    fs=sdf(fm,st); sm=gaussian_filter(Z,9/st); k=(1-S(fs/14))*S((ck-1)/8)*(0 if h in(2,) else .75); 
    if h==3: k=k*(~ov)*S((np.abs((X-T[0])*d[0]+(Y-T[1])*d[1]-257)-112)/20)
    Z=Z*(1-k)+sm*k
    for bi in {6:(1,2),8:(1,2),4:(1,),9:(0,2)}.get(h,()):
        t=HO[h]['fw'][bi]; t=np.array(t[1:] if t[0]=='w' else [(*P(h,a_,b_),c_) for a_,b_,c_ in t],float);q=np.linspace(0,1,60);k=np.linspace(0,1,len(t));cx=PC(k,t[:,0])(q);cy=PC(k,t[:,1])(q);cw=PC(k,t[:,2])(q);cz=gaussian_filter(base(cx,cy),6)-1.0
        D_,i=cKDTree(np.c_[cx,cy]).query(np.c_[X.ravel(),Y.ravel()]);D_=D_.reshape(Z.shape);i=i.reshape(Z.shape);k=(1-S((D_-cw[i])/16))*(1 if h!=8 else (~ov));Z=Z*(1-k)+(cz[i]+.02*(Y-cy[i]))*k
    if h in SL:
        a=np.array(SL[h],float)-T;LA=np.hypot(*a);a/=LA;s=(X-T[0])*a[0]+(Y-T[1])*a[1];l=np.abs((X-T[0])*a[1]-(Y-T[1])*a[0]); ez=float(gaussian_filter(Z,4/st)[int((T[1]-y0)/st),int((T[0]-x0)/st)]); cap=ez-1.2+(SZ[h]-ez+1.2)*np.clip(s/LA,0,1); m=S((s-9)/25)*(1-S((l-20)/34))*S((LA-s)/40); Z=np.where(Z>cap,Z*(1-m)+cap*m,Z)
    G=HO[h]['g']; gc=P(h,G[0],G[1]); ga=np.arctan2(d[1],d[0])-np.radians(G[4]); gp=blob(*gc,G[2]/2,G[3]/2,ga,40+h,.10,G[5]); gm=ras(gp,x0,y0,nx,ny,st); gs=sdf(gm,st)
    ta=np.arctan2(d[1],d[0])-np.radians(G[7]); e=(X-gc[0])*np.cos(ta)+(Y-gc[1])*np.sin(ta); c,s_=np.cos(ga),np.sin(ga); u=(X-gc[0])*c+(Y-gc[1])*s_; v=-(X-gc[0])*s_+(Y-gc[1])*c
    lvl=float(np.median(Z[gm])) if gm.any() else 0; lvl+={1:1.0,3:2.4,4:1.1,5:.7,6:.3,7:5.0,9:.9}.get(h,0)
    if h==8: lvl=float(np.median(Z[gm]))-1.2
    tl=lvl+np.clip(e,-30,30)*G[6]/100; f=G[8]
    tl=tl+{'ridge':.42*np.exp(-((v+.35*u-1)/3.4)**2),'dip':.014*np.minimum(np.hypot(u,v),19)**1.35-.5,'tier':.75*S((u if h!=3 else v)/9+.5)-.35,'step':.8*S(u/8+.5)-.4,'bowl':.0016*(v**2)-.25*np.exp(-(u/7)**2),'front':-1.5*S((-e-5)/11)}[f]
    wd_=np.full_like(Z,7. if h==2 else 13.)
    if h==7: t_=((X-gc[0])*(d[0]*.75+r[0]*.66)+(Y-gc[1])*(d[1]*.75+r[1]*.66))/np.maximum(np.hypot(X-gc[0],Y-gc[1]),1); wd_=3.2+17*S((t_+.15)/.6)+1.6*n1(X,Y,8,2)
    kk=1-S((gs-(1.5 if h!=7 else 3.2))/wd_); Z=Z*(1-kk)+tl*kk
    bs=np.full_like(Z,99.)
    for i,(s,l,r1,r2,ro,de) in enumerate(HO[h]['sand']):
        c=P(h,s,l); m=ras(blob(*c,r1,r2,np.arctan2(d[1],d[0])-np.radians(ro),h*100+i,.2),x0,y0,nx,ny,st); m&=gs>1.6
        q=sdf(m,st); w=gaussian_filter(q,1/st); crater=(h==3 and s<340); Z=Z-de*S(-w/3.+.12)+(.55 if crater else .22)*np.exp(-((w-1.3)/1.5)**2); bs=np.minimum(bs,q)
    tb=np.full_like(Z,99.); tz=[]
    for i,s in enumerate(HO[h]['tees']):
        off=[0,3,-4,5][i]*(1 if h%2 else -1); c=P(h,s,off); u=np.abs((X-c[0])*d[0]+(Y-c[1])*d[1]);v=np.abs((X-c[0])*r[0]+(Y-c[1])*r[1]); q=np.maximum(u-5.5,v-4); near=(u<6)&(v<5); lv=float(np.percentile(Z[near],80))+.5; k=1-S((q-.6)/7); Z=Z*(1-k)+lv*k; tb=np.minimum(tb,q); tz.append([*c,lv])
    # hole position: flattest calm spot
    gy,gx=np.gradient(Z,st); sl=gaussian_filter(np.hypot(gx,gy),2/st); cand=np.where(gs<-4.2,np.abs(sl-.016)+.0006*np.hypot(X-gc[0],Y-gc[1]),9); j=np.unravel_index(cand.argmin(),cand.shape)
    return dict(h=h,x0=x0,y0=y0,st=st,nx=nx,ny=ny,Z=Z,X=X,Y=Y,fs=fs,gs=gs,bs=bs,tb=tb,ck=ck,ov=ov,tees=tz,pin=[float(X[j]),float(Y[j]),float(Z[j]),float(sl[j])],area=int(gm.sum()*st*st))
P6=(*P(6,252,0),17,40,float(np.arctan2(fr(6)[1][1],fr(6)[1][0])))
def water(x,y):
    w=np.full(np.shape(x),-99.); w=np.where(x<-1180,np.where(np.hypot(x+1080,y+150)<172,-99,0.),w)
    for c in CR:
        if c[7]: w=np.where(ell(x,y,*c[:5])<1.02,float(z0(c[0]))-c[7],w)
    w=np.where(ell(x,y,*POND,.13,1)<1.3,2.6,w); w=np.where(ell(x,y,*P6,.14,2)<1.25,F6-1.2,w)
    return w
