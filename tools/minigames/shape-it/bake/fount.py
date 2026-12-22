from bl import *
import time
t0=time.time();sc=reset();random.seed(5);R=random.random
W,H,SPP=int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]);view=sys.argv[1]
L=np.load(OUT+'land_f.npz');top,xs,fs,sd=L['top'],L['xs'],L['fs'],L['s']
def hgt(x,f):
    i=int(round((x-xs[0])/1.5));j=int(round((f-fs[0])/1.5));return float(top[min(max(i,0),len(xs)-1),min(max(j,0),len(fs)-1)])+.7
def flatness(x,f,r=6):
    h=[hgt(x+a,f+b) for a in(-r,0,r) for b in(-r,0,r)];return max(h)-min(h)
AMB=(1,.56,.24);WARM=(1,.68,.38);ICE=(.62,.85,1)
# ---- rock
n=N('rock');p=n.pos();a=n.img(TEX+'rock_face_03_d.jpg',p,1/15);b=n.img(TEX+'rock_face_03_d.jpg',p,1/52)
c=n.mix(.45,a,b);hs=n.n('HueSaturation');hs.inputs['Saturation'].default_value=.62;hs.inputs['Value'].default_value=1.75;n.l(c,hs.inputs['Color']);c=n.mix(.45,hs.outputs[0],(.72,.60,.46))
sep=n.n('SeparateXYZ');n.l(p,sep.inputs[0]);bed=n.noise(1,3,n.scale(p,(.012,.012,.42)));c=n.mix(n.ramp(bed,.42,.62),c,n.mix(1,c,(.74,.55,.40),'MULTIPLY'))
wet=n.ramp(sep.outputs[2],1.5,-3.5);c=n.mix(wet,c,n.mix(1,c,(.42,.40,.36),'MULTIPLY'))
nz=n.n('SeparateXYZ');g=n.n('NewGeometry');n.l(g.outputs['Normal'],nz.inputs[0]);up=n.ramp(nz.outputs[2],.62,.86);gr=n.mix(n.ramp(n.noise(.11,4,p),.4,.6),(.035,.062,.022),(.20,.155,.09));gr=n.mix(n.ramp(n.noise(.9,4,p),.35,.7),gr,(.02,.04,.015));c=n.mix(up,c,gr)
bw=n.n('RGBToBW');n.l(a,bw.inputs[0]);h=n.math('ADD',bw.outputs[0],n.math('MULTIPLY',n.noise(.5,8,p,.65),1.2))
rock=n.bsdf(c,.88,bump=h,bs=1,bd=1.8)
r=np.load(OUT+'rock_f.npz');mesh('rock',r['v'],r['f'],rock,smooth=True)
# far ranges: three more depths of the same limestone
def far(f0,amp,seed,base):
    rg=np.random.default_rng(seed);X=np.linspace(-2600,2600,420);D=np.array([0,20,60,75,130,150,700]);HH=np.array([-20,.42,.46,.8,.83,1,1.0]);sk=np.zeros_like(X);
    for k in range(6):sk+=np.interp(X,np.linspace(-2600,2600,10*2**k),rg.standard_normal(10*2**k))/1.7**k
    q=np.round(sk*1.6)/1.6;sk=.35*sk+.65*np.interp(X,X,q);v=[];w=np.interp(X,np.linspace(-2600,2600,90),rg.standard_normal(90))*38
    for d,hh in zip(D,HH):
        y=np.where(hh<0,-20,(base+amp*(.55+.3*sk))*hh);v.append(np.stack([X,f0+w+d,y],1))
    m,nn=len(D),len(X);i=np.arange(m*nn).reshape(m,nn);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);mesh('far',np.concatenate(v),f,rock)
far(980,150,3,70);far(1700,240,8,140);far(3000,380,12,220)
# ---- water: a holdout for the game's own live lake; a mirror for the views from the air
wn=N('water')
if view=='tee':x=wn.n('Holdout');wn.l(x.outputs[0],wn.out.inputs[0]);wm=wn.m
else:wm=wn.bsdf((.004,.016,.026),.04,bump=wn.noise(.25,4,wn.pos()),bs=.12,bd=.6)
mesh('lake',[(-400,4.6,-4),(400,4.6,-4),(400,800,-4),(-400,800,-4)],[(0,1,2,3)],wm)
# ---- architecture
def stone(name,tint,k=1/3.2,tex='rock_face_03',val=1.9):
    n=N(name);p=n.pos();a=n.img(TEX+f'{tex}_d.jpg',p,k);hs=n.n('HueSaturation');hs.inputs['Saturation'].default_value=.3;hs.inputs['Value'].default_value=val;n.l(a,hs.inputs['Color']);c=n.mix(.72,hs.outputs[0],tint)
    at=n.n('Attribute');at.attribute_name='col';c=n.mix(1,c,at.outputs[0],'MULTIPLY');bw=n.n('RGBToBW');n.l(a,bw.inputs[0]);return n.bsdf(c,.7,bump=bw.outputs[0],bs=.25,bd=.06)
STONE=stone('stone',(.80,.70,.56));ROOF=stone('roof',(.34,.13,.07),val=1.0)
n=N('win');at=n.n('Attribute');at.attribute_name='col';WIN=n.bsdf((.012,.016,.024),.12,emit=at.outputs[0],es=5.5);WIN.cycles.emission_sampling='NONE'
n=N('winb');at=n.n('Attribute');at.attribute_name='col';WARMWALL=n.bsdf((.5,.35,.2),.6,emit=at.outputs[0],es=3.2)
S,Wn,Wb=B(),B(),B()
def lit(p=.27):
    if R()>p:return(0,0,0)
    k=.12+.75*R()**2;t=R();return(k,k*(.46+.16*t),k*(.13+.18*t))
def facade(pts,y0,nfl,fh=3.7,bay=5.0,p=.24,crown=True,arch0=True):
    # pts: base line, front on the right-hand side of travel. recessed windows, slab bands, pilasters, cornices, a lit crown
    pts=[Vector((*q,0)) for q in pts]
    for a,b in zip(pts,pts[1:]):
        d=(b-a);ln=d.length;d/=ln;nr=Vector((d.y,-d.x,0));nb=max(1,round(ln/bay));bw=ln/nb
        P=lambda u,o,y:tuple(a+d*u+nr*o+Vector((0,0,y)))
        for i in range(nb):
            u0=i*bw;u1=u0+bw
            for k in range(nfl):
                y=y0+k*fh;big=(k<2 and arch0) or k==nfl-1;mw=.2 if big else .29;wu0,wu1=u0+bw*mw,u1-bw*mw;wy0,wy1=y+(.25 if big else .75),y+fh-(.3 if big else .55);D=-.55
                S.quad(P(u0,0,y),P(u1,0,y),P(u1,0,wy0),P(u0,0,wy0));S.quad(P(u0,0,wy1),P(u1,0,wy1),P(u1,0,y+fh),P(u0,0,y+fh));S.quad(P(u0,0,wy0),P(wu0,0,wy0),P(wu0,0,wy1),P(u0,0,wy1));S.quad(P(wu1,0,wy0),P(u1,0,wy0),P(u1,0,wy1),P(wu1,0,wy1))
                S.quad(P(wu0,0,wy0),P(wu1,0,wy0),P(wu1,D,wy0),P(wu0,D,wy0));S.quad(P(wu0,D,wy1),P(wu1,D,wy1),P(wu1,0,wy1),P(wu0,0,wy1));S.quad(P(wu0,0,wy0),P(wu0,D,wy0),P(wu0,D,wy1),P(wu0,0,wy1));S.quad(P(wu1,D,wy0),P(wu1,0,wy0),P(wu1,0,wy1),P(wu1,D,wy1))
                c=lit(.7 if big else p);um=(wu0+wu1)/2;Wn.quad(P(wu0,D,wy0),P(um-.06,D,wy0),P(um-.06,D,wy1),P(wu0,D,wy1),c);Wn.quad(P(um+.06,D,wy0),P(wu1,D,wy0),P(wu1,D,wy1),P(um+.06,D,wy1),c)
        ang=math.atan2(d.y,d.x);tot=nfl*fh;mid=a+d*ln/2
        def band(y,o,hh,col=(1,1,1)):S.box(T(*(mid+nr*(o/2-.1)).to_2d(),y,ang),ln+o*1.2,o+.2,hh,col)
        for k in range(1,nfl):
            if k%1==0:band(y0+k*fh-.16,.32,.3)
        for i in range(0,nb+1,3):
            q=a+d*(i*bw)+nr*.3;S.box(T(q.x,q.y,y0,ang),1.0,.75,tot)
        band(y0+2*fh-.2,.95,.7);band(y0+(nfl-2)*fh-.2,.8,.6);band(y0+tot,1.5,1.1);band(y0+tot+1.1,.5,1.6)
        back=a-nr*18;S.quad(P(0,0,y0+tot),P(ln,0,y0+tot),P(ln,-18,y0+tot),P(0,-18,y0+tot))
        if crown: # a lit band behind the crown
            o=area(tuple(mid+nr*3.2+Vector((0,0,y0+tot-8.5))),tuple(mid+Vector((0,0,y0+tot+3))),AMB,900*ln/30,ln*.95,.6)
    for q,(d1) in((pts[0],pts[1]-pts[0]),(pts[-1],pts[-1]-pts[-2])):
        d=d1.normalized();nr=Vector((d.y,-d.x,0));e=[q,q-nr*18];tot=nfl*fh+2.6;S.quad(tuple(e[0]+Vector((0,0,y0))),tuple(e[1]+Vector((0,0,y0))),tuple(e[1]+Vector((0,0,y0+tot))),tuple(e[0]+Vector((0,0,y0+tot))))
def arcade(a,b,y0,h,bay=6.5,dep=4.5,lite=1):
    a=Vector((*a,0));b=Vector((*b,0));d=b-a;ln=d.length;d/=ln;nr=Vector((d.y,-d.x,0));nb=round(ln/bay);bw=ln/nb;P=lambda u,o,y:tuple(a+d*u+nr*o+Vector((0,0,y)));r=bw*.36;sp=y0+h-r-1.6
    for i in range(nb):
        u0=i*bw;c=u0+bw/2
        for x0,x1 in((u0,c-r),(c+r,u0+bw)):S.quad(P(x0,0,y0),P(x1,0,y0),P(x1,0,y0+h),P(x0,0,y0+h))
        for x in(c-r,c+r):S.quad(P(x,0,y0),P(x,-1.1,y0),P(x,-1.1,sp),P(x,0,sp))
        for k in range(10):
            t0,t1=math.pi*(1-k/10),math.pi*(1-(k+1)/10);A=(c+r*math.cos(t0),sp+r*math.sin(t0));C=(c+r*math.cos(t1),sp+r*math.sin(t1))
            S.quad(P(A[0],0,A[1]),P(C[0],0,C[1]),P(C[0],0,y0+h),P(A[0],0,y0+h));S.quad(P(A[0],-1.1,A[1]),P(C[0],-1.1,C[1]),P(C[0],0,C[1]),P(A[0],0,A[1]))
        k=(.75+.4*R())*lite;Wb.quad(P(u0,-dep,y0),P(u0+bw,-dep,y0),P(u0+bw,-dep,y0+h),P(u0,-dep,y0+h),(k,k*.6,k*.27))
        S.box(T(*(a+d*u0+nr*.25).to_2d(),y0,math.atan2(d.y,d.x)),.9,.6,h)
    m=a+d*ln/2;an=math.atan2(d.y,d.x)
    for y,o,hh in((y0+h,1.1,.7),(y0+h+.7,.3,1.0),(y0-6,.7,6.2)):S.box(T(*(m+nr*(o/2-.2)).to_2d(),y,an),ln+.6,o+.6,hh)
    S.quad(P(0,0,y0+h+.3),P(ln,0,y0+h+.3),P(ln,-26,y0+h+.3),P(0,-26,y0+h+.3))
def arc(cx,cf,r,a0,a1,n):return[(cx+r*math.sin(math.radians(a0+(a1-a0)*i/n)),cf-r*math.cos(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
# the hotel climbs the head of the lake: arcade on the water, garden steps, the tower, wings on the next bench up
arcade((-118,474),(-15,467),-1.5,10.5);arcade((15,467),(118,474),-1.5,10.5)
facade(arc(0,300,-0,0,0,1) if 0 else [(-86,520),(-58,511),(-29,506),(0,504),(29,506),(58,511),(86,520)],14,23)
facade([(-27,500),(-9,498.5),(9,498.5),(27,500)],14,27,p=.33)
facade([(-128,508),(-108,515),(-88,519)],14,14);facade([(88,519),(108,515),(128,508)],14,14)
facade([(-156,470),(-146,486),(-130,502)],10,9);facade([(130,502),(146,486),(156,470)],10,9)
S.box(T(0,512,14+27*3.7+2),40,16,7);Dm=B();Dm.lathe(T(0,509,14+27*3.7+9),[(9.5,0),(9.5,3),(9,3.2),(8.4,6),(6.6,9),(3.8,11.2),(1.4,12.2),(1.2,15),(.2,19)],28);Dm.obj('dome',flat('copper',(.16,.34,.30),.45,.3),True)
for s in(-1,1):area((s*14,494,14+26*3.7),(s*6,508,14+27*3.7+14),AMB,2600,16,1)
# floods up the tower
for x in range(-120,121,15):
    f=498 if abs(x)<30 else 503+abs(x)*.12-8;spot((x,f-9,15),(x,f+14,75),AMB,270000,56)
# garden steps with water coming down the middle
for k in range(5):S.box(T(0,470+k*6.5,-3+k*3.3),26-k*1.2,8,3.4)
FALL=N('fall');p=FALL.pos();st=FALL.noise(1,6,FALL.scale(p,(1.5,1.5,.06)),.7);em=FALL.mix(FALL.ramp(st,.35,.68),(.10,.22,.30),(.85,.97,1));AL=FALL.ramp(st,.40,.62);FALLm=FALL.bsdf((.8,.9,.95),.4,emit=em,es=.55,alpha=AL);FALLm.cycles.emission_sampling='NONE'
F=B()
for k in range(5):
    y=.4+k*3.3;f=465.9+k*6.5
    for i in range(3):F.quad((-8+i*5.6,f,y-3.3),(-3.2+i*5.6,f,y-3.3),(-3.2+i*5.6,f,y+.05),(-8+i*5.6,f,y+.05))
# falls off the rim: march down the land's own profile
def falls(x,f,dx,df,w,y1=None):
    q=[];h0=None
    for k in range(400):
        px,pf=x+dx*k*.7,f+df*k*.7;h=hgt(px,pf)
        if h0 is not None and h<h0-4:
            for y in np.linspace(h0,h,max(2,int((h0-h)/2))):q.append((px+dx*1.2,pf+df*1.2,y))
        elif h0 is None or h<=h0:q.append((px,pf,h+.25))
        if h0 is None or h<h0:h0=h
        if h<-6:q.append((px+dx*2,pf+df*2,-4));break
    nx,nf=-df,dx
    for a,b in zip(q,q[1:]):
        if a[2]-b[2]<.6:continue
        for i in range(5):
            u0,u1=(i/5-.5)*w,((i+1)/5-.5)*w;j=lambda u:.5*math.sin(u*2.1+x)
            F.quad((a[0]+nx*u0+dx*j(u0),a[1]+nf*u0+df*j(u0),a[2]),(a[0]+nx*u1+dx*j(u1),a[1]+nf*u1+df*j(u1),a[2]),(b[0]+nx*u1+dx*j(u1),b[1]+nf*u1+df*j(u1),b[2]),(b[0]+nx*u0+dx*j(u0),b[1]+nf*u0+df*j(u0),b[2]))
    e=q[-1];spot((e[0]+dx*12,e[1]+df*12,-1),(x+dx*10,f+df*10,40),ICE,160000,60)
falls(196,262,-1,0,11);falls(-230,372,1,-.12,15);falls(214,384,-1,0,12);falls(-190,232,1,0,7)
F.obj('falls',FALLm);FALLm.pass_index=1
# the bell tower on the left headland
bx,bf=-82,150;by=min(hgt(bx+a,bf+b) for a in(-5,5) for b in(-5,5))-1;print('bell',bx,bf,by)
S.box(T(bx,bf,by),11,11,4);S.box(T(bx,bf,by+4),7.6,7.6,27)
for k in range(4):S.box(T(bx,bf,by+4+k*6.6),8.3,8.3,.5)
for sx in(-1,1):
    for sy in(-1,1):S.box(T(bx+sx*3.1,bf+sy*3.1,by+31),1.5,1.5,6)
S.box(T(bx,bf,by+37),9,9,1);S.box(T(bx,bf,by+31),8.6,8.6,.6);RB=B();RB.lathe(T(bx,bf,by+38,math.pi/4),[(6,0),(.1,10)],4)
point((bx,bf,by+34),AMB,9000,.5)
for a in((-9,-10),(9,-10)):spot((bx+a[0],bf+a[1],by+1),(bx,bf,by+24),AMB,60000,55)
# villas on the benches
spots=[]
random.seed(11)
for _ in range(9000):
    x=random.uniform(-250,250);f=random.uniform(70,450);h=hgt(x,f)
    if h<8 or h>105 or flatness(x,f,7)>2.2 or abs(x+68)<24 and abs(f-132)<24:continue
    if all((x-a)**2+(f-b)**2>34**2 for a,b,_ in spots):spots.append((x,f,h))
vil=spots[:34]
for x,f,h in vil:
    an=math.atan2(-x,-(f*.55)) ; an=(math.pi/2 if x<0 else -math.pi/2)+random.uniform(-.4,.4);w=random.uniform(9,15);M=T(x,f,h-1.2,an);d=Vector((math.cos(an),math.sin(an)))
    nf=random.choice((2,2,3));c=Vector((x,f));nr=Vector((d.y,-d.x));a=c-d*w/2+nr*4;b=c+d*w/2+nr*4
    facade([tuple(a),tuple(b)],h-1,nf,3.4,3.4,.75,crown=False);S.box(T(*(c-nr*.8),h-1,an),w-.3,8.2,nf*3.4)
    RB.v+=[tuple(Matrix.Translation((*c,h-1+nf*3.4+1))@Matrix.Rotation(an,4,'Z')@Vector(q)) for q in((-w/2-1,-5.5,0),(w/2+1,-5.5,0),(w/2+1,5.5,0),(-w/2-1,5.5,0),(-w/2+4,0,3),(w/2-4,0,3))];k=len(RB.v)-6;RB.f+=[(k,k+1,k+5,k+4),(k+1,k+2,k+5),(k+2,k+3,k+4,k+5),(k+3,k,k+4)];RB.c+=[(1,1,1)]*4
    q=c+nr*9;spot((q.x,q.y,h+.5),(c.x,c.y,h+5),AMB,9000,80)
RB.obj('roofs',ROOF)
# lamps along the promenade and the benches; uplights on the cliffs
G=B();
def bulb(x,f,y,r=.28):G.lathe(T(x,f,y),[(0.01,-r),(r,0),(.01,r)],6)
gx,gf_=np.gradient(sd);last=[]
idx=np.argwhere((sd>3.0)&(sd<4.6));random.shuffle(il:=list(map(tuple,idx)))
for i,j in il:
    x,f=float(xs[i]),float(fs[j])
    if f<12 or f>462 or hgt(x,f)>5.5 or hgt(x,f)<0:continue
    if all((x-a)**2+(f-b)**2>9**2 for a,b in last):
        last.append((x,f));y=hgt(x,f);bulb(x,f,y+3.4);S.box(T(x,f,y),.16,.16,3.3)
ups=[]
for x,f in last:
    if all((x-a)**2+(f-b)**2>25**2 for a,b in ups):
        ups.append((x,f));i=int((x-xs[0])/1.5);j=int((f-fs[0])/1.5);v=Vector((gx[i,j],gf_[i,j]));v=v.normalized() if v.length>0 else Vector((1,0));spot((x,f,hgt(x,f)+.6),(x+v.x*9,f+v.y*9,24),AMB if R()<.86 else (1,.42,.2),95000*(.6+.8*R()),100)
for x,f,h in spots[34:80]+spots[:0]:
    i=int((x-xs[0])/1.5);j=int((f-fs[0])/1.5);v=Vector((gx[i,j],gf_[i,j]));v=v.normalized() if v.length>0 else Vector((1,0));spot((x,f,h+.8),(x+v.x*18,f+v.y*18,h+26),AMB,110000,95)
# floods in the water, grazing up the walls
fl=[];cand=np.argwhere((sd<-7)&(sd>-9));random.shuffle(cc:=list(map(tuple,cand)))
for i,j in cc:
    x,f=float(xs[i]),float(fs[j])
    if f<16 or f>455 or any((x-a)**2+(f-b)**2<24**2 for a,b in fl):continue
    fl.append((x,f));v=Vector((gx[i,j],gf_[i,j]));v=v.normalized() if v.length>0 else Vector((1,0));spot((x,f,-3.6),(x+v.x*17,f+v.y*17,26),(1,.60,.30),(150000 if f>90 else 60000)*(.6+.8*R()),105,.8)
# ---- plants
LEAF=N('leaf');at=LEAF.n('ObjectInfo');lf=LEAF.mix(at.outputs['Random'],(.035,.075,.02),(.085,.12,.035));LEAF=LEAF.bsdf(lf,.6);TR=flat('trunk',(.20,.14,.09),.9)
def palm(seed):
    rg=random.Random(seed);b=B();hh=rg.uniform(9,13);lean=rg.uniform(-.9,.9);k=0;pts=[(lean*(t/9)**2,0,hh*t/9,.30-.12*t/9+(.12 if t==0 else 0)) for t in range(10)]
    for (x,y,z,r) in pts:
        for i in range(8):a=i*math.pi/4;b.v.append((x+r*math.cos(a),y+r*math.sin(a),z))
    for j in range(9):
        for i in range(8):b.f.append((j*8+i,j*8+(i+1)%8,j*8+8+(i+1)%8,j*8+8+i));b.c.append((1,1,1))
    tr=b.obj('ptr',TR,True);c=Vector((lean,0,hh));l=B()
    for q in range(26):
        a=q*2.399;el=1.25-1.75*(q/26);ln=rg.uniform(3.4,4.3);d=Vector((math.cos(a),math.sin(a),0));P=c.copy();v=d*math.cos(el)+Vector((0,0,math.sin(el)));pr=[P.copy()]
        for t in range(11):v=(v+Vector((0,0,-.13))).normalized();P=P+v*ln/11;pr.append(P.copy())
        sd_=Vector((-d.y,d.x,0))
        for t in range(1,11):
            w=1.15*math.sin(math.pi*min(1,(t+1.2)/12.5))**.7
            for s in(-1,1):
                for e in(0,.5):
                    A=pr[t].lerp(pr[t+1],e) if t<11 else pr[t];Bp=pr[t].lerp(pr[t+1],e+.32);tip=A+sd_*s*w+(pr[t+1]-pr[t]).normalized()*.55+Vector((0,0,-.45*w));nn=len(l.v);l.v+=[tuple(A),tuple(Bp),tuple(tip)];l.f.append((nn,nn+1,nn+2));l.c.append((1,1,1))
    fr=l.obj('pfr',LEAF);return tr,fr
def blob(seed,sx,sz,sub=4,amp=.25,fr=2.5):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1);o=bpy.context.object;from mathutils import noise as mn
    for v in o.data.vertices:
        p=v.co.copy();k=1+amp*mn.noise(p*fr+Vector((seed,0,0)))+amp*.8*mn.noise(p*fr*3+Vector((seed,5,0)))+amp*.5*mn.noise(p*fr*8);v.co=Vector((p.x*k*sx*(1-.55*max(0,p.z) if sz>2 else 1),p.y*k*sx*(1-.55*max(0,p.z) if sz>2 else 1),(p.z*k+ .95)*sz))
    o.data.materials.append(LEAF);return o
palms=[palm(i) for i in range(4)];cyp=[blob(i,1.0,4.6,5,.22,3) for i in range(3)];shr=[blob(20+i,1.5,1.0,4,.4,2.2) for i in range(4)]
for o in [q for p in palms for q in p]+cyp+shr:o.location=(0,-400,0)
def pl(kind,x,f,y,s=1):
    a=R()*6.28
    if kind=='palm':
        for o in palms[int(R()*4)]:
            instance(o,(x,f,y-.2),a,s)
    else:instance((cyp if kind=='cyp' else shr)[int(R()*3)],(x,f,y-.3),a,(s,s,s*(.8+.5*R())))
np_=0
for x,f in last:
    if R()<.62:
        i=int((x-xs[0])/1.5);j=int((f-fs[0])/1.5);v=Vector((gx[i,j],gf_[i,j]));v=v.normalized() if v.length>0 else Vector((1,0));px,pf=x+v.x*1.6,f+v.y*1.6
        if hgt(px,pf)<6:pl('palm',px,pf,hgt(px,pf),.75+.4*R());np_+=1
for x in range(-110,111,9):
    if abs(x)>18:pl('palm',x,480+R()*4,9,.9+.3*R());pl('cyp',x+4.5,494+R()*3,13.8,1.2+.5*R());spot((x,476,9.6),(x,482,20),AMB,1500,80)
random.seed(21);cnt=0
for _ in range(60000):
    x=random.uniform(-262,262);f=random.uniform(8,640);h=hgt(x,f)
    if h<4 or flatness(x,f,3)>2.4 or cnt>1500:continue
    if any((x-a)**2+(f-b)**2<100 for a,b,_ in vil):
        if R()<.35:pl('cyp',x,f,h,.8+.5*R());cnt+=1
        continue
    if R()<.8:pl('shr',x,f,h,.6+1.2*R()**2)
    elif R()<.6:pl('cyp',x,f,h,.7+.7*R())
    else:pl('palm',x,f,h,.7+.3*R())
    cnt+=1
print('plants',cnt,np_,'villas',len(vil),'spots',len(ups))
# ---- the terrace you hit from: cut into the rock, two rills running to the edge, fire bowls at the gap
n=N('pave');p=n.pos();a=n.img(TEX+'pave_d.jpg',p,1/3.0);hs=n.n('HueSaturation');hs.inputs['Saturation'].default_value=.4;hs.inputs['Value'].default_value=1.45;n.l(a,hs.inputs['Color']);bw=n.n('RGBToBW');n.l(a,bw.inputs[0]);PAVE=n.bsdf(n.mix(.4,hs.outputs[0],(.56,.50,.38)),n.ramp(bw.outputs[0],1.1,-.1),bump=bw.outputs[0],bs=.35,bd=.03)
def slab(x0,x1,f0,f1,y,m):mesh('sl',[(x0,f0,y),(x1,f0,y),(x1,f1,y),(x0,f1,y)],[(0,1,2,3)],m)
RX,RW=3.7,.55
In=B()
for r0,r1 in((2.3,2.42),(2.52,2.56)):
    for i in range(96):
        a,b_=i*math.pi/48,(i+1)*math.pi/48;In.quad(*[(r*math.cos(q),r*math.sin(q),.004) for r,q in((r0,a),(r1,a),(r1,b_),(r0,b_))])
In.obj('inlay',flat('brass',(.45,.28,.10),.3,.9))
for x0,x1 in((-31,-RX-RW),(-RX,RX),(RX+RW,31)):slab(x0,x1,-24,4.4,0,PAVE)
T_=B()
for s in(-1,1):
    for q in(-.09,RW+.09):T_.box(T(s*(RX+q),-9.8,-.02),.18,28.4,.07)
    T_.box(T(s*(RX+RW/2),-9.8,-.5),RW,28.4,.1,(.3,.35,.35))
T_.box(T(0,4.32,-5),62,.5,5.02);T_.box(T(0,4.36,-.02),2*RX-.1,.62,.07)
wat=N('rill');wat=wat.bsdf((.01,.05,.06),.03,bump=wat.noise(4,3,wat.pos()),bs=.12,bd=.05,emit=(.05,.42,.5),es=.22);wat.pass_index=3
for s in(-1,1):slab(min(s*RX,s*(RX+RW)),max(s*RX,s*(RX+RW)),-24,4.6,-.10,wat);[point((s*(RX+RW/2),f,-.18),(.3,.9,1),1.6,.05) for f in(-1.5,.8,3)]
def flame(x,f,y):
    n=N('flame');tc=n.n('TexCoord');sp=n.n('SeparateXYZ');n.l(tc.outputs['UV'],sp.inputs[0]);u,v=sp.outputs[0],sp.outputs[1]
    w=n.noise(3.1,4,n.scale(n.pos(),(2.4,1,1.5)));uu=n.math('ADD',n.math('SUBTRACT',u,.5),n.math('MULTIPLY',n.math('SUBTRACT',w,.5),n.math('MULTIPLY',v,.75)))
    wd=n.math('MULTIPLY',n.math('SUBTRACT',1,v),n.math('ADD',.13,n.math('MULTIPLY',v,.55)));k=n.math('SUBTRACT',1,n.math('DIVIDE',n.math('ABSOLUTE',uu),wd),True);k=n.math('MULTIPLY',k,n.ramp(v,0,.10));k=n.math('POWER',k,.8)
    col=n.mix(n.ramp(k,.1,.75),(1,.16,.015),(1,.62,.2));e=n.n('Emission');n.l(col,e.inputs[0]);n.l(n.math('MULTIPLY',k,9),e.inputs[1]);t=n.n('BsdfTransparent');ad=n.n('AddShader');n.l(e.outputs[0],ad.inputs[0]);n.l(t.outputs[0],ad.inputs[1]);n.l(ad.outputs[0],n.out.inputs[0]);n.m.cycles.emission_sampling='NONE'
    d=Vector((f+3.2,-x)).normalized();W2=.75;m=bpy.data.meshes.new('fl');m.from_pydata([(x-d.x*W2,f-d.y*W2,y),(x+d.x*W2,f+d.y*W2,y),(x+d.x*W2,f+d.y*W2,y+1.55),(x-d.x*W2,f-d.y*W2,y+1.55)],[],[(0,1,2,3)]);m.uv_layers.new();[setattr(m.uv_layers[0].data[i],'uv',q) for i,q in enumerate(((0,0),(1,0),(1,1),(0,1)))];m.materials.append(n.m);link(bpy.data.objects.new('fl',m))
prof=[(.10,.0),(.10,.06),(.065,.1),(.06,.16),(.105,.30),(.10,.38),(.055,.56),(.05,.62),(.075,.66),(.10,.7),(.10,.76)]
for s in(-1,1):
    T_.box(T(s*18.2,4.15,0),25.0,.5,.12);T_.box(T(s*18.2,4.15,.88),25.0,.46,.17);T_.box(T(s*18.2,4.15,1.05),25.2,.34,.05)
    x=6.1
    while x<30.5:T_.lathe(T(s*x,4.15,.12),prof,14);x+=.34
    for x in(5.5,11.6,17.7,23.8,29.9):T_.box(T(s*x,4.15,0),.72,.72,1.14);T_.box(T(s*x,4.15,1.14),.86,.86,.1)
    # fire bowl
    Bw_=B();Bw_.lathe(T(s*5.5,4.15,1.24),[(.12,0),(.16,.05),(.12,.12),(.34,.26),(.52,.42),(.56,.47),(.50,.45),(.3,.36),(.01,.33)],28);Bw_.obj('bowl',flat('bronze',(.10,.06,.035),.38,.85),True)
    point((s*5.5,4.15,2.05),(1,.45,.15),900,.22);'baked' in sys.argv and flame(s*5.5,4.15,1.52)
    # planters with palms, a lamp, clipped box
    for x,f,k in((9.2,1.6,.62),(14.5,.6,.8),(20.5,1.8,.7),(26,.4,.85)):
        T_.box(T(s*x,f,0),1.7,1.7,.12);T_.box(T(s*x,f,.12),1.5,1.5,.78);T_.box(T(s*x,f,.9),1.66,1.66,.1);pl('palm',s*x,f,.9,k*.62);instance(shr[1],(s*x,f,.75),1,(.45,.45,.5));spot((s*x+.0,f-1.6,.25),(s*x,f,3.6),AMB,420,75)
    for x in(11.6,23.8):T_.box(T(s*x,4.15,1.24),.09,.09,2.5);G.lathe(T(s*x,4.15,3.9),[(.01,-.2),(.2,0),(.01,.2)],14);point((s*x,4.15,3.9),WARM,420,.2)
T_.obj('terrace',STONE,False);G.obj('bulbs',glow('bulb',(1,.66,.34),30))
S.obj('stonework',STONE);Wn.obj('windows',WIN);Wb.obj('arcadelight',WARMWALL)
world(TEX+'qwantani_dusk_2_puresky.exr',float(sys.argv[6]) if len(sys.argv)>6 else 0,(.42,.60,1.0),float(sys.argv[7]) if len(sys.argv)>7 else .5)
if view in EYES:platecam(view)
elif view=='tee':gamecam(W,H)
elif view=='air':viewcam((-120,-70,118),(6,300,8),56)
elif view=='low':viewcam((40,150,8),(-40,520,40),60)
hitmat()
print('built',time.time()-t0)
render(sys.argv[5],W,H,SPP,passes='exr' in sys.argv,exposure=0)
print('done',time.time()-t0)
