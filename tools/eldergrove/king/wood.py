# the wood the ball can hit and the game draws: roots, ribs, stilts, limbs and decks as chains of [x, y, z, radius]
import math
hsh=lambda n:(lambda v:v-math.floor(v))(math.sin(n*127.1)*43758.5453)
WOOD=[]          # q points, s seed, g sides, st step, m moss, rg ridge, ro rough, k kind
def tube(k,Q,seed=1,seg=14,step=2.2,moss=.45,ridge=0.,rough=.16): WOOD.append(dict(k=k,q=[[round(float(v),2) for v in p] for p in Q],s=round(float(seed),2),g=seg,st=step,m=round(float(moss),2),rg=ridge,ro=rough))
mix=lambda a,b,t:a+(b-a)*t
ZM=lambda x,y:float(samp(HM,[x],[y])[0])
kp=lambda s,o:[float(v) for v in kxy(np.float64(s),np.float64(o))]
kA=lambda s:float(ka(np.float64(s)))
for s,sg,l,r in[(95,1,26,4.2),(212,-1,17,3.6),(338,1,30,3.4),(392,-1,24,3),(440,1,20,2.6)]:
    p=kp(s,sg*kA(s)*.80);q=kp(s+3,sg*(kA(s)+l*.25));e=kp(s+7,sg*(kA(s)+l*.5));tube('stub',[[*p,KBOT+23,r*1.5],[*q,KBOT+26,r*1.1],[*e,KBOT+30,r*.85]],s,rough=.24)
# the root wall: its roots
PC=[float(KA[0]-KU[0]*3),float(KA[1]-KU[1]*3)];PZ=66.
def pat(r,a,d): return [PC[0]+KN[0]*math.cos(a)*r-KU[0]*d,PC[1]+KN[1]*math.cos(a)*r-KU[1]*d,PZ+math.sin(a)*r]
for k in range(118):
    a=k/118*math.pi*2+(hsh(k)-.5)*.1;big=k%5==0;r0=6+22*hsh(k+50);r1=mix(38,60,hsh(k+9))*(1.14 if big else 1);w=(4.4 if big else 2.1)*(.7+.6*hsh(k+3));b=(hsh(k+77)-.5)*.5;Q=[]
    for j in range(7):
        f=j/6;r=mix(r0,r1,f);aa=a+b*f*f+.12*math.sin(f*5+k);d=5+5*math.sin(f*2.6+hsh(k)*3)+((hsh(k+20)-.25)*22*(f-.7)/.3 if f>.7 else 0);q=pat(r,aa,d)
        if q[2]<ZM(q[0],q[1])-3 and f>.5: break
        Q.append([*q,w*(1-f*.86)])
    if len(Q)>3: tube('plate',Q,k,9,2.6,.16+.3*max(0,math.sin(a)),rough=.22)
# the ribs over the 3rd
a_=np.array(H[2]['line'][0]);b_=np.array(H[2]['line'][1]);l_=float(np.hypot(*(b_-a_)));u_=(b_-a_)/l_;n_=np.array([-u_[1],u_[0]]);W3=lambda s,o:[float(v) for v in a_+u_*s+n_*o]
for s,sg,h1,r in[(46,1,45,4.6),(48,-1,47,4.8),(84,1,46,4.4),(86,-1,44,4.3),(124,-1,45,4.2),(160,1,42,4.0),(162,-1,43,3.8),(196,1,38,3.4),(199,-1,37,3.3)]:
    Q=[];lean=(hsh(s)-.5)*16
    for j in range(8): f=j/7;o=sg*(37-3+7*math.sin(f*2.2)-46*f**2.6*.92);p=W3(s+lean*f*f,o);Q.append([*p,ZM(*W3(s,sg*36))-4+(h1+4)*math.sin(f*math.pi/2*.97)**.92,r*(1-f*.80)])
    tube('rib',Q,s+(1 if sg>0 else 0),16,1.6,.24)
    for f0,L2 in((3,5),(5,4.5)):
        q=Q[f0];n=n_*sg;tube('twig',[[q[0],q[1],q[2],r*.42],[q[0]+n[0]*L2*.5+u_[0]*3*hsh(f0+s),q[1]+n[1]*L2*.5+u_[1]*3,q[2]+L2*.5,r*.26],[q[0]+n[0]*L2*.8,q[1]+n[1]*L2*.8,q[2]+L2*1.25,r*.08]],s*f0,8,1.6)
for k in range(26):
    s=20+230*hsh(k+4);sg=1 if hsh(k+9)>.5 else -1;p=W3(s,sg*(46+34*hsh(k)));an=hsh(k+31)*6.28;L3=8+20*hsh(k+17);r=.6+1.6*hsh(k+2);e=[p[0]+math.cos(an)*L3,p[1]+math.sin(an)*L3];m=[(p[0]+e[0])/2,(p[1]+e[1])/2]
    if min(np.hypot(t[0]-c[0],t[1]-c[1]) for t in H[2]['tees'] for c in(p,e,m))>14: tube('log',[[*p,ZM(*p)+r*.6,r],[*m,ZM(*m)+r*1.1,r*.8],[*e,ZM(*e)+r*.3,r*.3]],k,8,2.2,.7)
# the tree on stilts
STILT=[-207.5,-168.5];SZ=ZM(*STILT);b=H[6]['bold'];SAN=math.atan2(b[1][1]-b[0][1],b[1][0]-b[0][0])
for d,r in[(37,5.0),(66,3.8),(92,4.6),(119,3.7),(145,5.0),(-37,4.8),(-64,4.0),(-91,4.4),(-120,3.8),(-144,4.9)]:
    a=SAN+math.radians(d);Q=[]
    for f,zz,k in[(2.5,40,1.05),(6,33,1.1),(13,27.5,1.),(20.5,20,.92),(25.5,11,.86),(28.5,4,.95),(33,-1,1.0),(42,-2.2,.55)]:
        j=.05*math.sin(d+zz*.2);px=STILT[0]+math.cos(a+j)*f;py=STILT[1]+math.sin(a+j)*f;Q.append([px,py,ZM(px,py)+zz+1 if zz<5 else SZ+zz,r*k])
    tube('stilt',Q,d+200,16,1.5,.26,.10,.2)
for k in range(16):
    a=SAN+k/16*6.28+.2;r=9+10*hsh(k)
    if abs(math.sin(a-SAN))<.55: continue
    px=STILT[0]+math.cos(a)*r;py=STILT[1]+math.sin(a)*r;tube('thread',[[px,py,SZ+30-r*.35,.8],[px+1,py+1,SZ+14,.55],[px+2.4*math.cos(a),py+2.4*math.sin(a),ZM(px,py)-.5,.7]],k,7,moss=.6)
# the heart tree: roots, the root across the 9th's safe side, and the limbs the 8th plays from
HT=[98,-278]
for k in range(13):
    a=k/13*6.28318+.22;L0=[62,48,70,55,44,64,58][k%7];Q=[]
    for j in range(9): f=j/8;r=24+f*L0;aa=a+.18*math.sin(f*4+k);px=HT[0]+math.cos(aa)*r;py=HT[1]+math.sin(aa)*r;rr=8.2*(1-f)**1.1+1.1;Q.append([px,py,max(ZM(px,py)+rr*.35,-20)+(1-f)**3*13,rr])
    tube('root',Q,k+60,18,1.6,.50)
tube('root',[[px,py,ZM(px,py)+r*.45,r] for px,py,r in[(72,-262,9),(52,-252,8.4),(36,-245,7.6),(26,-240,7),(19,-236,6.4),(13,-233,5.4),(7,-231,4.2),(1,-230,2.6)]],91,20,1.2,.52)
g8=H[7]['line'][1];DECKS=[]
for i,(t,r) in enumerate(zip(H[7]['tees'],[4.2,4.6,4.8,4.8,3.6])):
    dx,dy,tz,k_=t[:4];ang=math.atan2(g8[1]-dy,g8[0]-dx);fw_=2.6 if i in(0,4) else 4.7;dx-=fw_*math.cos(ang);dy-=fw_*math.sin(ang);a=math.atan2(dy-HT[1],dx-HT[0]);R1=math.hypot(dx-HT[0],dy-HT[1]);sd=1 if i%2==0 else -1;Q=[];tail=.36 if i==0 else .5
    for f,dz,k in[(20/R1,-9,1.7),(.55,-7,1.35),(.8,-5.2,1.1),(1.,-4.4,1.0),(1+.14*tail,-4.6,.86),(1+.28*tail,-5.6,.66),(1+.42*tail,-6.4,.46),(1+.58*tail,-6.6,.26),(1+.74*tail,-6.2,.05)]:
        q=a+(f-1)*.12*sd*(3 if f>1 else 1);Q.append([HT[0]+math.cos(q)*R1*f,HT[1]+math.sin(q)*R1*f,tz+dz-.7-1.35*(r-4.2)*(f>.7),r*k])
    tube('limb',Q,(i+1)*17,18,1.3,.42);DECKS.append(dict(x=dx,y=dy,z=tz,a=round(ang,4),hw=5.4,hl=6.6,k=k_))
def deckd(x,y,d):
    c,s=math.cos(d['a']),math.sin(d['a']);u=(x-d['x'])*c+(y-d['y'])*s;v=-(x-d['x'])*s+(y-d['y'])*c;return (np.abs(u/d['hl'])**5+np.abs(v/d['hw'])**5)**.2     # under 1 on the deck
# ---------- the same wood as rock for the ball: tapering prisms ----------
SOLID=[]     # from [x, y, z], to, w, h, soak, what
def prism(A,B,w,h,soak=.45): SOLID.append(dict(f=[float(v) for v in A[:3]],t=[float(v) for v in B[:3]],w=[round(float(v),2) for v in w],h=[round(float(v),2) for v in h],soak=soak))
for T_ in WOOD:
    if T_['k'] in('twig','thread','plate'): continue
    for A,B in zip(T_['q'],T_['q'][1:]):
        if max(A[3],B[3])>.55 and np.hypot(np.hypot(B[0]-A[0],B[1]-A[1]),B[2]-A[2])>.5: prism(A,B,[A[3]*1.75,B[3]*1.75],[A[3]*1.75,B[3]*1.75])
KING=[]
E_=np.arange(-6,KL+1,42.);E_[-1]=KL-1
for a,b in zip(E_[:-1],E_[1:]):
    ha=float(kb(a));hb_=float(kb(b))
    for z0,z1,w in((-1,-.72,.95),(-.72,-.30,1.5),(-.30,.40,1.9),(.40,.86,1.55)):
        m=(z0+z1)/2;pa=kp(a,0);pb=kp(b,0);KING.append(dict(f=[*pa,KBOT+ha*(1+m)],t=[*pb,KBOT+hb_*(1+m)],w=[round(kA(a)*w,1),round(kA(b)*w,1)],h=[round(ha*(z1-z0)+.3,1),round(hb_*(z1-z0)+.3,1)],soak=.45))
for z in(-42,-28,-14,0,14,28,42): w=2*math.sqrt(52**2-(abs(z)+5)**2);p=[PC[0]-KU[0]*9,PC[1]-KU[1]*9,PZ+z];q=[PC[0]+KU[0]*10,PC[1]+KU[1]*10,PZ+z];KING.append(dict(f=[float(v) for v in p],t=[float(v) for v in q],w=[round(w,1)]*2,h=[14.2]*2,soak=.6))
prism([*STILT,SZ+30],[*STILT,SZ+170],[12.5,6],[12.5,6])
