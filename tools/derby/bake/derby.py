# The Derby: a tin toy left out on a pub's back table on a late, wet night. The board's four slots are a printed racecourse;
# the rings (your own at the four sizes) and the galloping horses are pictures of their own.
from pf import *
random.seed(4);R=np.random.default_rng(4);sc=reset();t0=time.time();LO='lo' in sys.argv
PY,TY,RAMP,ZB=-8,-9,95,176;SL=.14;ANG=math.atan(SL);gy=lambda d:PY if d<RAMP else PY+SL*(d-RAMP);X0,X1=-66,110;CX=22
# ---- the pub: a table by the wall, late, lamps on
world(TEX+'pub.exr',95,(1,.86,.70),.75)
def tablewood():
    n=N('table');p=n.pos();a=n.img(TEX+'dark_wood_d.jpg',n.scale(p,(1,1,1)),.0052);b=n.img(TEX+'wood_table_worn_d.jpg',p,.006);c=n.mix(.45,a,b);c=n.mix(1,c,(.62,.40,.27),'MULTIPLY');sm=n.ramp(n.noise(.018,8,p,.62),.40,.68)
    rg=n.noise(.05,5,p);return n.bsdf(c,n.math('ADD',n.math('MULTIPLY',sm,.30),.13),bump=n.math('ADD',n.math('MULTIPLY',bw(n,c),.6),n.math('MULTIPLY',rg,.15)),bs=.35,bd=.5)
b=B()
for i in range(7):b.box(T(-640+i*205,560,TY-14),203.6,1500,14)
o=b.obj('table',tablewood());bevel(o,1.0,3)
# ---- the toy: pressed tin, printed and enamelled
RED=enamel('red',(.42,.022,.016),.22,.55);CREAM=enamel('cream',(.72,.60,.38),.28,.65,k=.8);DRED=enamel('dred',(.17,.010,.010),.25,.4);BR=brass();ST=brass('steel',(.62,.60,.57),.25,.4);GRN=enamel('grn',(.03,.16,.06),.3,.5)
def turf(c,w,h): # the lanes as printed: mown stripes, yard lines and figures. x -66..110, d 2..182
    X=lambda x:(x+66)/176*w;D=lambda d:h-(d-2)/180*h
    for i in range(4):
        for k in range(18):
            rgb(c,(0x4f8a55,0x5b9860)[(k+i)%2]);c.rectangle(X(LX[i]-22),D(2+(k+1)*10),X(-22)-X(-66),h/18+1);c.fill()
    r=random.Random(3)
    for _ in range(26000):rgb(c,r.choice((0x3f7747,0x6fae72,0x84bb7c)),.35);x,y=r.random()*w,r.random()*h;c.rectangle(x,y,1.6,5);c.fill()
    for yd in(50,75,100,125,150,175):d=yd*YD;rgb(c,0xf3ecd8);c.rectangle(0,D(d)-5,w,10);c.fill()
    c.select_font_face('DejaVu Serif',0,1)
    for yd in(50,100,150):
        for i in range(4):
            for s in(-1,1):s_=str(yd);c.set_font_size(74);e=c.text_extents(s_);rgb(c,0xf3ecd8);c.move_to(X(LX[i]+s*15.4)-e[2]/2,D(yd*YD-3.4)+30);c.show_text(s_)
tp=paint('turf',2816,2880,turf)
def lane(d0,d1,v0,v1):return quad('lane',[(X0,d0,gy(d0)),(X1,d0,gy(d0)),(X1,d1,gy(d1)),(X0,d1,gy(d1))],TM,((0,v0),(1,v0),(1,v1),(0,v1)))
TM=picmat('turf',tp,.30,0,.55,(.22,.20,.17),scale=.45);V=lambda d:(d-2)/180
lane(2,RAMP,V(2),V(RAMP));lane(RAMP,ZB+6,V(RAMP),V(182))
def prism(x0,x1,h,mat,d0=2,d1=ZB+4,r=.8,yo=0):
    b=B();q=[]
    for d in(d0,RAMP,d1):
        y=gy(d)+yo;w=(x1-x0)/2;m=(x0+x1)/2;pr=[(-w,-1)]+[(-w*math.cos(a),h-r+r*math.sin(a)) for a in np.linspace(0,math.pi,9)]+[(w,-1)];q.append([(m+a,d,y+z) for a,z in pr])
    k=len(q[0])
    for s in q:b.v+=s
    for j in(0,1):
        for i in range(k-1):b.f.append((j*k+i,j*k+i+1,(j+1)*k+i+1,(j+1)*k+i));b.c.append((1,1,1))
    b.f.append(tuple(range(k)));b.c.append((1,1,1));return smooth(b.obj('rail',mat),50)
for x in(-22,22,66):prism(x-.95,x+.95,2.5,CREAM);[prism(x+s*.35-.12,x+s*.35+.12,2.62,DRED,r=.12) for s in(-1,1)]
for x,s in((-66,-1),(110,1)):prism(x-1.9,x+1.9,6.5,RED,r=1.8);prism(x+s*3.6-2.4,x+s*3.6+2.4,2.2,RED,r=2.2)
b=B() # little screws with slots, down the outer rails
for x in(-66,110):
    for d in range(12,176,16):M=T(x,d,gy(d)+6.45,R.uniform(0,3));b.lathe(M,[(1.0,-.2),(1.0,.05),(.75,.32),(.01,.36)],20);b.box(M@Matrix.Translation((0,0,.30)),1.5,.2,.1,(.1,.1,.1))
smooth(b.obj('screws',ST))
# ---- the rings, printed on the lane
def ring(c,w,h,i):
    m=w/2;h_=COLH[i]
    def disc(r,col,a=1):rgb(c,col,a);c.arc(m,m,m*r,0,7);c.fill()
    disc(1,0xf6efdc);disc(.985,h_);disc(.955,0xf6efdc);disc(.93,h_)
    for k in range(48):
        a=k*math.pi/24;rgb(c,0xf6efdc,.92)
        if k%6==0:c.move_to(m,m);c.arc(m,m,m*.90,a+.03,a+math.pi/24-.03);c.close_path();c.fill()
    disc(.745,0xf6efdc);disc(.66,0x2a2018);disc(.60,h_);disc(.29,0x2a2018);disc(.28,0xf6efdc);disc(.25,0xf0b52e);disc(.21,0xf9d266);disc(.18,0xf0b52e)
    c.select_font_face('DejaVu Serif',0,1)
    for k in range(4):
        for r,t,sz,col in((.80,'1',.12,0xf6efdc),(.43,'2',.17,0xf6efdc)):c.save();c.translate(m,m);c.rotate(k*math.pi/2);c.set_font_size(m*sz*1.5);e=c.text_extents(t);rgb(c,col);c.move_to(-e[2]/2-e[0],-m*r+e[3]/2);c.show_text(t);c.restore()
    c.save();c.set_font_size(m*.22);e=c.text_extents('3');rgb(c,0x6a2a12);c.move_to(m-e[2]/2-e[0],m+e[3]/2);c.show_text('3');c.restore()
TD=140*YD
def ringat(i,x,TR):
    pth=paint(f'ring{i}',1100,1100,lambda c,w,h:ring(c,w,h,i));m=picmat(f'ring{i}',pth,.24,0,.35,scale=.6);y=gy(TD)
    vs=[(x,TD,y+.14)]+[(x+TR*math.cos(a),TD+TR*math.sin(a)*math.cos(ANG),y+.14+TR*math.sin(a)*math.sin(ANG)) for a in np.arange(96)*math.pi/48];o=mesh('ring',vs,[(0,1+k,1+(k+1)%96) for k in range(96)],m);l=o.data.uv_layers.new(name='UVMap')
    for lp in o.data.loops:v=vs[lp.vertex_index];l.data[lp.index].uv=(.5+(v[0]-x)/TR/2,.5+(v[1]-TD)/TR/math.cos(ANG)/2)
    b=B();b.lathe(T(x,TD,y+.1)@Matrix.Rotation(ANG,4,'X'),[(TR+.05,0),(TR+.05,.22),(TR+.45,.22),(TR+.5,0)],96);smooth(b.obj('rim',BR));b=B();b.lathe(T(x,TD,y),[(.55,0),(.55,.5),(.22,.7),(.22,7.4),(.45,7.6),(.35,8.1),(.01,8.3)],20);smooth(b.obj('pin',BR))
    v=[];f=[];nn=12
    for j in range(nn+1):
        t=j/nn;[v.append((x+.2+t*4.2,TD+.35*math.sin(t*5+i)*t,y+7.3-q*2.6*(1-.0*t)-(.0 if q==0 else 0))) for q in(0,1)]
    o=mesh('flag',v,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(nn)],enamel(f'f{i}',COL[i],.35,.3),True);o.modifiers.new('s','SOLIDIFY').thickness=.08
for i,x in enumerate(LX): # yours at each level's size (derby-logic.js DIFFICULTIES)
    for t,k in((('b',22/16),('a',1),('p',11/16),('t',7.5/16)) if i==1 else (('a',1),)):
        with layer(f'r{i}_{t}'):ringat(i,x,16*YD*k)
# ---- the board: a racecourse printed behind four slots, and tin horses that run on them
EY=gy(ZB);BY0=EY+9;ROW=10;BH=55;TOP=BY0+40;BW0,BW1=X0-6,X1+6;BD=ZB+2
def board(c,w,h): # x BW0..BW1, y BY0-1..TOP+1: four tracks, each its own strip of the course, all in one afternoon's light
    W=lambda x:(x-BW0)/(BW1-BW0)*w;rr=random.Random(8);sh=h/4
    for i in range(4):
        y0=i*sh;g=cairo.LinearGradient(0,y0,0,y0+sh);cols=((0xa9cddb,0xf7ead0),(0xadd0da,0xf6e7ca),(0xb2d2d9,0xf5e4c4),(0xb6d4d8,0xf4e1be))[i]
        for t,q in((0,cols[0]),(.62,cols[1])):g.add_color_stop_rgb(t,((q>>16)&255)/255,((q>>8)&255)/255,(q&255)/255)
        c.set_source(g);c.rectangle(0,y0,w,sh);c.fill()
        for _ in range(9):
            x,y=rr.random()*w,y0+sh*(.12+rr.random()*.2)
            for k in range(5):rgb(c,0xfdf6e2);c.arc(x+k*26-50,y+rr.random()*8,14+rr.random()*13,0,7);c.fill()
        for q,col,amp in((.54,0xbccfb4,.10),(.61,0x93b78a,.06)):
            rgb(c,col);c.move_to(0,y0+sh)
            for x in range(0,w+20,20):c.line_to(x,y0+sh*(q-amp*math.sin(x*.0031+i*2+q*9)-amp*.5*math.sin(x*.011+i)))
            c.line_to(w,y0+sh);c.fill()
        for _ in range(60):
            x=rr.random()*w;s=9+rr.random()*13;y=y0+sh*.64;rgb(c,rr.choice((0x5f8a5c,0x6b9665,0x568254)));c.arc(x,y-s*1.1,s,0,7);c.fill();rgb(c,0x4a3522);c.rectangle(x-2,y-s*.4,4,s*.6);c.fill()
        if i in(1,3): # the stand, with its crowd
            x0=w*(.40 if i==1 else .12);rgb(c,0xe9d7a8);c.rectangle(x0,y0+sh*.34,560,sh*.32);c.fill();rgb(c,0xa62a1e);c.move_to(x0-24,y0+sh*.35);c.line_to(x0+584,y0+sh*.35);c.line_to(x0+540,y0+sh*.24);c.line_to(x0+20,y0+sh*.24);c.fill()
            for _ in range(700):rgb(c,rr.choice((0x2c3f63,0x9b2d22,0xf4e9cf,0x3b3028,0xd89b2e,0x54766b)));c.arc(x0+rr.random()*556,y0+sh*(.40+.24*rr.random()),3.6,0,7);c.fill()
            for k in range(8):rgb(c,0xfaf3df);c.rectangle(x0+k*79,y0+sh*.34,6,sh*.32);c.fill()
            for k in range(5):rgb(c,COLH[k%4]);c.move_to(x0+40+k*120,y0+sh*.24);c.line_to(x0+40+k*120,y0+sh*.10);c.line_to(x0+84+k*120,y0+sh*.14);c.line_to(x0+40+k*120,y0+sh*.18);c.fill()
        rgb(c,0x5d9a55);c.rectangle(0,y0+sh*.66,w,sh*.34);c.fill();rgb(c,0xf7f1e0)
        c.rectangle(0,y0+sh*.70,w,5);c.fill()
        for x in range(0,w,46):c.rectangle(x,y0+sh*.70,5,sh*.09);c.fill()
        rgb(c,0xc99a5b);c.rectangle(0,y0+sh*.80,w,sh*.20);c.fill()
        for _ in range(500):rgb(c,rr.choice((0xb5854a,0xdcb478)),.6);c.rectangle(rr.random()*w,y0+sh*(.80+.2*rr.random()),10,2);c.fill()
        rgb(c,0x2a1d14);c.rectangle(0,y0+sh-5,w,5);c.fill()
bp=paint('board',4096,900,board);quad('board',[(BW0+4,BD-.55,BY0-.5),(BW1-4,BD-.55,BY0-.5),(BW1-4,BD-.55,TOP+.8),(BW0+4,BD-.55,TOP+.8)],picmat('board',bp,.30,0,.12,scale=.5))
b=B();b.box(T(CX,BD+4,TY),BW1-BW0,8,BY0+BH-6-TY);bevel(b.obj('case',RED),1.2,4)
b=B();[b.box(T(x,BD-1.2,BY0-2.5),4.6,3.4,TOP+4-BY0) for x in(BW0+2.3,BW1-2.3)];b.box(T(CX,BD-1.2,BY0-3),BW1-BW0,3.6,2.8);b.box(T(CX,BD-1.2,TOP+.4),BW1-BW0,3.6,2.2);bevel(b.obj('frame',CREAM),.7,4)
b=B() # the apron: a quarter-round of tin from the ramp up to the board
pr=[(ZB-1+7*math.sin(a),EY+7*(1-math.cos(a))+.0) for a in np.linspace(0,math.pi/2,14)]+[(ZB+6,BY0-2)]
for q,z in pr:b.v+=[(X0-2,q-5,z),(X1+2,q-5,z)]
for i in range(len(pr)-1):b.f.append((2*i,2*i+1,2*i+3,2*i+2));b.c.append((1,1,1))
smooth(b.obj('apron',RED),60)
TX0,TX1=X0+16,X1-14;SP=(TX1-TX0)/12;b=B();c_=B()
for i in range(4):
    y=BY0+(3-i)*ROW;c_.box(T((TX0+TX1)/2-1,BD-1.0,y+.35),TX1-TX0+8,.8,.55);c_.box(T((TX0+TX1)/2-1,BD-1.0,y+1.25),TX1-TX0+8,.8,.35);b.box(T((TX0+TX1)/2-1,BD-.75,y+.85),TX1-TX0+8,.5,.45)
    for k in range(13):M=T(TX0+k*SP,BD-1.5,y+.1)@Matrix.Rotation(math.pi/2,4,'X');c_.lathe(M,[(.62 if k%3 else .9,-.3),(.62 if k%3 else .9,.1),(.3,.35),(.01,.4)],18)
smooth(c_.obj('slots',BR));b.obj('gap',flat('gap',(.01,.008,.006)))
for i in range(4): # the lanes' number discs
    y=BY0+(3-i)*ROW+5.0;x=X0+5.5;b=B();M=T(x,BD-.8,y)@Matrix.Rotation(math.pi/2,4,'X');b.lathe(M,[(4.1,-.2),(4.1,.5),(3.7,.75),(3.4,.6),(.01,.6)],48);smooth(b.obj('disc',enamel(f'n{i}',COL[i],.25,.35)));b=B();b.lathe(M,[(4.1,.3),(4.45,.45),(4.3,.75),(3.95,.7)],48);smooth(b.obj('dr',BR));text(str(i+1),(x-.1,BD-1.65,y-.15),6.6,CREAM,'rye',.12,bev=.05)
MEM={}
def mem(f,name,*a,**k):
    if name not in MEM:MEM[name]=f(name,*a,**k)
    return MEM[name]
CO=((.30,.11,.045),(.055,.030,.020),(.50,.42,.34),(.20,.075,.035));NF=8;H0=None;back=None
def horse(i,p,H,dz,dx,up):
    y=BY0+(3-i)*ROW+1.0;x=TX0-3+p*SP;k=7.4/H['s'][2];o=stand(H,x+dx,BD-3.4,y+.35+up,h=7.9*H['s'][2]/H0);o.data=o.data.copy();[o.data.materials.__setitem__(k_,mem(enamel,f'hc{i}',CO[i],.22,.12,coat=.8,k=.9) if k_ in HB else mem(enamel,f'sd{i}',COL[i],.25,.1)) for k_ in range(len(o.data.materials))];L=H['s'][0]*6.6/H['s'][2];b=B();s=B();w=B()
    # the jockey: crouched, in the lane's silks; a brass rod to the slot
    P=lambda u,z,q=0:(x+u-.3,BD-3.4+q,y+.35+z+1.15+dz);sph(s,P(.15,5.9),(1.15,.62,.72),(1,1,1),20,12,None);sph(s,P(1.0,6.35),(.78,.60,.62),(1,1,1),20,12);sph(w,P(1.95,7.15),(.50,.44,.52),(.78,.50,.33),18,10);sph(s,P(1.93,7.42),(.60,.50,.40),(1,1,1),18,10);sph(s,P(2.45,7.32),(.36,.36,.08),(1,1,1),14,6)
    for q in(-1,1):path(s,[P(1.2,6.3,q*.55),P(1.75,5.75,q*.62),P(2.45,5.75,q*.3)],.20,(1,1,1),8);path(w,[P(-.45,5.6,q*.55),P(.75,5.35,q*.85),P(.05,4.4,q*.90)],.27,(.86,.82,.72),8);path(w,[P(.05,4.5,q*.9),P(-.1,4.0,q*.9),P(.45,3.85,q*.9)],.20,(.03,.025,.02),8)
    sph(w,P(0,5.35),(1.2,.75,.25),(.86,.82,.72),18,8);rod(b,(x+.2,BD-2.6,y+4.6),(x+.2,BD-1.1,y+.35),.22,n=10);b.box(T(x+.2,BD-1.5,y+.15),2.4,1.0,.7)
    smooth(s.obj('silk',mem(enamel,f's{i}',COL[i],.2,.1,coat=.8)));smooth(w.obj('jk',mem(vcmat,'jk',.3)));smooth(b.obj('rod',BR));return o
def saddle(H):v=co(H);m=(np.abs(v[:,0])<.06*H['s'][0])&(np.abs(v[:,1])<.2*H['s'][1]);return float(v[m,2].max())
for f in range(NF): # frame 10 is the one it stands in; the rest follow it round the 25
    fr=(10+f*25/NF)%25;H=model(GLB+'b08743c2c4734fb98a4e0a2f5767c318.glb',yaw=180,frame=int(round(fr)),keep=lambda o:'Object_9' not in o.name);import collections;cn=collections.Counter(p.material_index for p in H.data.polygons);HB=[k for k,_ in cn.most_common(1)]
    if H0 is None:H0=H['s'][2];back=saddle(H);C0=list(H['c'])
    k=7.9/H0;dx,up=(H['c'][0]-C0[0])*k,(H['c'][2]-C0[2])*k;dz=(saddle(H)-back)*k+up;print('frame',fr,'up',round(up,2),'back',round(dz,2),'dx',round(dx,2)) # the feet leave the ground as they do in the clip, and the rider goes with the saddle
    with layer(f'h_{f}'):[horse(i,(CX+3-TX0)/SP,H,dz,dx,up) for i in range(4)]
def chk(c,w,h):
    for j in range(20):
        for k in range(2):rgb(c,0x17130f if (j+k)%2 else 0xf6efdc);c.rectangle(k*w/2,j*h/20,w/2,h/20);c.fill()
quad('post',[(TX1-1.0,BD-1.75,BY0-.3),(TX1+1.0,BD-1.75,BY0-.3),(TX1+1.0,BD-1.75,TOP),(TX1-1.0,BD-1.75,TOP)],picmat('chk',paint('chk',64,640,chk),.3))
b=B();M=T(TX1,BD-2.4,TOP+2.6)@Matrix.Rotation(math.pi/2,4,'X');b.lathe(M,[(3.3,-1),(3.3,.2),(2.9,.5),(.01,.5)],40);smooth(b.obj('fd',RED));b=B();b.lathe(M,[(3.3,.1),(3.7,.2),(3.6,.55),(3.1,.55)],40);smooth(b.obj('fr',BR));text('1st',(TX1,BD-3.0,TOP+2.5),2.6,CREAM,'rye',.1,bev=.04)
# ---- the crown: a scalloped sign with the name, lamps round it
SG=B();w2=62;pts=[]
for t in np.linspace(-1,1,81):z=TOP+3+13.5+6.5*math.cos(t*math.pi/2)**.7-2.0*(abs(math.sin(t*math.pi*3.0))**.6);pts.append((CX+t*w2,z))
v=[(x,BD-.8,TOP+2.4) for x,_ in pts]+[(x,BD-.8,z) for x,z in pts];n_=len(pts);o=mesh('crown',v,[(i,i+1,n_+i+1,n_+i) for i in range(n_-1)],RED);m=o.modifiers.new('s','SOLIDIFY');m.thickness=2.4;m.offset=0;m=o.modifiers.new('b','BEVEL');m.width=.5;m.segments=3;m.limit_method='ANGLE'
b=B();path(b,[(CX-w2,BD-2.2,TOP+2.6)]+[(x,BD-2.2,z) for x,z in pts]+[(CX+w2,BD-2.2,TOP+2.6)],.55,n=10);smooth(b.obj('edge',BR))
text('DERBY',(CX,BD-2.7,TOP+10.6),13,enamel('gold',(.86,.52,.10),.2,.2,metal=.6,coat=1),'rye',.8,bev=.25,w=66)
bl=Bulbs();acc=0;last=pts[0]
for x,z in pts[1:]:
    acc+=math.hypot(x-last[0],z-last[1]);last=(x,z)
    if acc>4.4:bl.add(x,BD-2.6,z-2.0,.80);acc=0
bl.line((BW0+2.3,BD-3.2,BY0),(BW0+2.3,BD-3.2,TOP+2),4.3,.75);bl.line((BW1-2.3,BD-3.2,BY0),(BW1-2.3,BD-3.2,TOP+2),4.3,.75)
for s,x in((-1,BW0+4),(1,BW1-4)): # a little striped pavilion at each end, with a flag
    b=B();n=16
    for k in range(n):
        a0,a1=2*math.pi*k/n,2*math.pi*(k+1)/n;pr=[(7.2,0),(5.2,4.5),(2.0,8.5),(.3,12)];q=len(b.v)
        for r,z in pr:b.v+=[(x+r*math.cos(a0),BD+1+r*math.sin(a0),TOP+8+z),(x+r*math.cos(a1),BD+1+r*math.sin(a1),TOP+8+z)]
        for j in range(3):b.f.append((q+2*j,q+2*j+1,q+2*j+3,q+2*j+2));b.c.append((.78,.66,.44) if k%2 else (.42,.022,.016))
    n=N('pav') if 'pav' not in bpy.data.materials else None
    b.obj('pav',vcmat('pavm',.25,0,.4));b=B();b.lathe(T(x,BD+1,TOP+1),[(5.6,0),(5.6,6.4),(7.4,7.0),(7.4,7.6)],32);smooth(b.obj('drum',CREAM));b=B();rod(b,(x,BD+1,TOP+19),(x,BD+1,TOP+31),.25);sph(b,(x,BD+1,TOP+31),.7,(1,1,1));smooth(b.obj('fp',BR))
    v=[]
    for j in range(11):t=j/10;[v.append((x+.3+t*8,BD+1+.6*math.sin(t*6)*t,TOP+30.5-q*(4.6-3.0*t)-(1.0 if q==0 else -1.4)*0)) for q in(0,1)]
    mesh('fl',v,[(2*j,2*j+1,2*j+3,2*j+2) for j in range(10)],enamel('fl',COL[1] if s<0 else COL[2],.4,.2),True)
bl.obj('bulbs',(1,.60,.24),7,8)
# ---- your end: the tin deck and its pad, a lamp post each side
b=B();b.box(T(CX,-4,TY),186,12,-TY-.12);bevel(b.obj('deckbox',RED),.5,3);b=B();b.box(T(CX,-3.4,-.14),184,10.4,.12);b.obj('deck',CREAM)
b=B();b.box(T(CX,1.7,-.6),186,.7,1.0);bevel(b.obj('lip',RED),.25,3)
n=N('pad');p=n.pos();a=n.img(TEX+'rough_linen_d.jpg',p,1.6);b=B();b.box(T(0,-.2,-.03),3,3.4,.06);bevel(b.obj('pad',n.bsdf(n.mix(1,a,(.05,.30,.09),'MULTIPLY'),.95,bump=bw(n,a),bs=.6,bd=.01)),.02);b=B();[b.box(T(s*1.58,-.2,-.03),.13,3.55,.085) for s in(-1,1)];[b.box(T(0,-.2+s*1.72,-.03),3.28,.13,.085) for s in(-1,1)];bevel(b.obj('padrim',BR),.02)
b=B();sph(b,(0,0,.0427),.0427,(1,1,1));smooth(b.obj('ball',flat('ball',(.85,.85,.85),.2)))
b=B();M=T(X1+9,58,PY+3)@Matrix.Rotation(math.pi/2,4,'Y');b.lathe(M,[(1.3,-6),(1.3,9),(.01,9)],20);[path(b,[(X1+17+r*math.cos(a)*0,58+s*(6+5.2*math.cos(a)),PY+3+6*math.sin(a)) for a in np.linspace(0,2*math.pi,25)],1.5,n=10) for s in(-1,1) for r in(0,)];smooth(b.obj('key',BR))
# ---- what's on the table
def chips(x,d,n,c):
    b=B();e=B()
    for i in range(n):
        M=T(x+R.normal(0,.35),d+R.normal(0,.35),TY+i*1.12,R.uniform(0,6));b.lathe(M,[(.01,0),(6.0,0),(6.3,.2),(6.3,.85),(6.0,1.05),(4.4,1.05),(4.3,1.0),(.01,1.0)],36,c)
        for k in range(8):a=k*math.pi/4;e.box(M@Matrix.Rotation(a,4,'Z')@Matrix.Translation((5.75,0,.02)),1.25,2.1,1.07,(.80,.76,.66))
    b.obj('chips',CH);e.obj('chipe',CH)
CH=vcmat('chip',.35,0,.4);RC,BC,GC,KC=(.42,.03,.025),(.03,.10,.33),(.03,.22,.09),(.03,.03,.035)
for x,d,n,c in((-96,66,16,RC),(-110,76,10,BC),(-92,84,24,KC),(-124,60,6,GC),(146,120,18,BC),(161,108,11,RC),(136,138,26,GC),(-168,300,26,RC),(-186,286,16,KC),(176,130,4,KC)):chips(x,d,n,c)
def pint(x,d,k=1,full=.8):
    r0,r1,h=10*k,13.5*k,52*k;n=N('gl') if 'gl' not in bpy.data.materials else None
    if n:n.bsdf((1,1,1),.02);q=n.t.nodes['Principled BSDF'];q.inputs['Transmission Weight'].default_value=1;q.inputs['IOR'].default_value=1.45
    if n:m=N('ale');m.bsdf((.62,.22,.03),.05);q=m.t.nodes['Principled BSDF'];q.inputs['Transmission Weight'].default_value=.75;q.inputs['IOR'].default_value=1.1;m=N('foam');m.bsdf((.86,.78,.62),.9,bump=m.noise(1.2,5,m.pos()),bs=.6,bd=.4)
    M=T(x,d,TY);b=B();b.lathe(M,[(.01,0),(r0,0),(r0+.2,1),(r1-1,h*.72),(r1+1.2,h*.80),(r1,h*.88),(r1+.2,h),(r1-.7,h),(r1-.8,h*.88),(r1+.3,h*.80),(r1-2,h*.7),(r0-1,3),(.01,3)],48);smooth(b.obj('pint',bpy.data.materials['gl']),60)
    rr=lambda z:r0-1.05+(r1-r0)*z*.95;b=B();b.lathe(M,[(.01,3.1),(rr(.05),3.1),(rr(full),h*full*.9),(.01,h*full*.9)],40);smooth(b.obj('ale',bpy.data.materials['ale']),60);b=B();b.lathe(M,[(.01,h*full*.9),(rr(full)+.1,h*full*.9),(rr(full)+.1,h*full*.9+3.4),(rr(full)-2,h*full*.9+4.6),(.01,h*full*.9+4.2)],40);smooth(b.obj('foam',bpy.data.materials['foam']),60)
pint(-128,150,1,.78);pint(212,262,1,.35);pint(-215,470,1,.8)
def mat_(x,d,rot,hx):b=B();b.lathe(T(x,d,TY),[(.01,0),(17,0),(17,.7),(.01,.7)],48);b.obj('bm',texmat(f'bm{x}','rough_linen',.1,.8,1.0,hexc(hx),.6,.9))
mat_(-128,150,0,0xd9c79c);mat_(212,262,0,0xb5452f);mat_(-150,232,0,0xd9c79c)
WB=ph('wine_bottles_01');print('bottles',list(WB['s']))
def bottle(x,d,col,h=74,lab='ALE'):
    n=N('btl'+lab);n.bsdf(col,.05);q=n.t.nodes['Principled BSDF'];q.inputs['Transmission Weight'].default_value=.85;q.inputs['IOR'].default_value=1.35;M=T(x,d,TY);r=10.5;b=B();b.lathe(M,[(.01,.5),(r-1,0),(r,1.2),(r,h*.55),(r*.9,h*.62),(r*.42,h*.74),(r*.34,h*.80),(r*.34,h*.94),(r*.42,h*.945),(r*.42,h*.985),(r*.3,h)],48);smooth(b.obj('btl',n.m),60);b=B();b.lathe(M,[(r*.30,h*.99),(r*.44,h*.985),(r*.46,h*1.015),(r*.4,h*1.035),(.01,h*1.04)],24);smooth(b.obj('cap',BR))
    def lb(c,w,hh):rgb(c,0xefe2bd);c.paint();rgb(c,0x7a1d14);c.set_line_width(14);c.rectangle(18,18,w-36,hh-36);c.stroke();c.select_font_face('DejaVu Serif',0,1);c.set_font_size(150);e=c.text_extents(lab);c.move_to(w/2-e[2]/2,hh/2+50);c.show_text(lab)
    L=paint('lab'+lab,700,420,lb);v=[];f=[];u=[];a0=-math.pi/2-1.05
    for i in range(25):a=a0+2.1*i/24;[v.append(tuple(M@Vector(((r+.12)*math.cos(a),(r+.12)*math.sin(a),z)))) for z in(h*.14,h*.44)]
    o=mesh('lab',v,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(24)],picmat('lab'+lab,L,.7,wear=.1,scale=.1),True);l=o.data.uv_layers.new(name='UVMap')
    for lp in o.data.loops:i,k=divmod(lp.vertex_index,2);l.data[lp.index].uv=(i/24,k)
bottle(-150,232,(.05,.16,.05),82,'ALE');bottle(262,420,(.22,.07,.015),76,'RUM')
def card(c,w,h,s,v,red):rgb(c,0xfaf6ea);c.paint();rgb(c,0xb02018 if red else 0x15120f);c.select_font_face('DejaVu Sans',0,1);c.set_font_size(74);c.move_to(20,80);c.show_text(v);c.set_font_size(66);c.move_to(20,150);c.show_text(s);c.set_font_size(230);e=c.text_extents(s);c.move_to(w/2-e[2]/2-e[0],h/2+80);c.show_text(s)
def cback(c,w,h):
    rgb(c,0xfaf6ea);c.paint();rgb(c,0x8e1d18);c.rectangle(22,22,w-44,h-44);c.fill();rgb(c,0xf4e3c2);c.set_line_width(3)
    for k in range(-20,40):c.move_to(k*22,22);c.line_to(k*22+h,h-22);c.stroke();c.move_to(k*22,h-22);c.line_to(k*22+h,22);c.stroke()
    rgb(c,0xfaf6ea);[(c.rectangle(*q),c.fill()) for q in((0,0,22,h),(w-22,0,22,h),(0,0,w,22),(0,h-22,w,22))]
CB=picmat('cback',paint('cback',420,590,cback),.45,wear=.15,scale=.1);cm=[picmat(f'cd{i}',paint(f'cd{i}',420,590,lambda c,w,h:card(c,w,h,s,v,r)),.45,wear=.15,scale=.1) for i,(s,v,r) in enumerate((('♥','A',1),('♠','K',0),('♦','Q',1),('♣','J',0),('♥','10',1)))]
def pcard(P,mat):o=quad('card',P,mat);return o
for i in range(5):
    a=-.6+i*.24;M=T(150+i*4.5,196+i*1.5,TY+.25+i*.25,a);pcard([tuple(M@Vector(q)) for q in((-8,-11,0),(8,-11,0),(8,11,0),(-8,11,0))],cm[i])
for i,(x,d,a) in enumerate(((-86,28,.5),(-100,40,-.3),(-82,116,1.1))):M=T(x,d,TY+.2,a);pcard([tuple(M@Vector(q)) for q in((-8,-11,0),(8,-11,0),(8,11,0),(-8,11,0))],cm[(i*2)%5] if i else CB)
hx,hy=-262,520 # a house of cards, further down the table
for l in range(4):
    for i in range(4-l):
        x=hx+i*18.6+l*9.3;z=TY+l*20.6
        for s in(-1,1):pcard([(x+s*9.2,hy-11,z),(x+s*9.2,hy+11,z),(x+s*.3,hy+11,z+20.2),(x+s*.3,hy-11,z+20.2)],CB)
        if i<3-l:pcard([(x-1.4,hy-11,z+20.4),(x+20,hy-11,z+20.4),(x+20,hy+11,z+20.4),(x-1.4,hy+11,z+20.4)],CB)
def die(x,d,r,c=(.80,.74,.60)):
    b=B();b.box(T(x,d,TY,r),9,9,9);bevel(b.obj('die',vcmat('die',.25) if 0 else flat('die',c,.25)),1.4,4);b=B();M=T(x,d,TY,r)
    for F,pp in((Matrix.Translation((0,-4.5,4.5))@Matrix.Rotation(math.pi/2,4,'X'),((-2.3,-2.3),(2.3,2.3),(0,0),(-2.3,2.3),(2.3,-2.3))),(Matrix.Translation((0,0,9)),((-2.2,-2.2),(2.2,2.2),(0,0))),(Matrix.Translation((4.5,0,4.5))@Matrix.Rotation(math.pi/2,4,'Y'),((-2.2,2.2),(2.2,-2.2))),(Matrix.Translation((-4.5,0,4.5))@Matrix.Rotation(-math.pi/2,4,'Y'),((-2.2,2.2),(2.2,-2.2)))):
        for u,v in pp:b.lathe(M@F@Matrix.Translation((u,v,.03)),[(.95,0),(.01,.01)],16)
    b.obj('pip',flat('pip',(.02,.015,.012),.4))
die(-88,48,.5);die(-79,58,1.1);die(140,66,.9)
OL=ph('vintage_oil_lamp');print('lamp',list(OL['s']));stand(OL,-235,330,TY,h=120,rot=.6);point((-235,318,TY+74),(1,.50,.16),90000,5)
WBW=ph('wooden_bowl_01');stand(WBW,262,318,TY,w=66);b=B()
for _ in range(150):a,r=R.uniform(0,6.28),25*math.sqrt(R.random());sph(b,(262+r*math.cos(a),318+r*math.sin(a),TY+17+(1-(r/26)**2)*8+R.uniform(-1,1)),(3.4,2.2,2.2),(.52,.30,.13),10,6,None)
b.obj('nuts',vcmat('nut',.7))
GB=ph('brass_goblets');stand(GB,330,560,TY,w=110,rot=.5)
CS=ph('chess_set');stand(CS,-420,640,TY,w=260,rot=.5)
# ---- light: the lamp over the table, warm and close; a cooler window behind your left shoulder
area((CX-30,60,250),(CX,130,0),(1,.72,.42),900000*.55,120,120).visible_glossy=False
area((-260,-120,190),(CX,120,10),(.62,.74,1),260000,120,160).visible_glossy=False
o=spot((CX,-20,150),(CX,178,45),(1,.80,.55),700000*.45,62,12);o.visible_glossy=False
print('built',round(time.time()-t0),flush=True)
from bpy_extras.object_utils import world_to_camera_view as w2
eye('derby');bpy.context.scene.render.resolution_x,bpy.context.scene.render.resolution_y=EYES['wide'];bpy.context.view_layer.update();q=[w2(sc,sc.camera,Vector((CX+dx,BD-3.4,z))) for dx in(-9,9) for z in(BY0-1,BY0+41)];HBX=[min(p.x for p in q),max(p.x for p in q),min(p.y for p in q),max(p.y for p in q)] # one box for every frame: 18 m wide, 42 high at the horses' depth
bake('derby',(),2,.1,size={f'h_{f}':(2.5,HBX) for f in range(NF)})
