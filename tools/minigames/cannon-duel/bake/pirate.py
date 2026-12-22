# The pirate bay, place first: a volcano's top fell in and the sea broke through one side. The islands are what is left
# of its rim, the bay is its crater, and the sun goes down in the breach. python3 pirate.py <view> out W H spp [exr]
from dl import *
import land,time
from mathutils import noise as mn
sc=reset();random.seed(7);t0=time.time();view=sys.argv[1];SEA=-9.;Y9=.9144
P={'bow':(-23,122,17,12,12,-7),'fore':(-13,131,13,24,8,3),'waist':(-2,139,19,10,12,-8),'main':(1,143,14,28,8,3),'mizzen':(13,154,12,22,8,6),'stern':(24,163,18,17,13,-7),'cannon':(1,144,16,11,10,-1)}
P={k:(x,y*Y9,w,h,d,g) for k,(x,y,w,h,d,g) in P.items()}
# ---- the broken rim: ridges with their steep faces to the bay
N1,N2,N3=land.N1,land.N2,land.N3;C1,C2=land.cells(4,16,3000),land.cells(5,7,3000)
RIM=[([(-740,300),(-520,430),(-420,560),(-400,690),(-470,870),(-660,1060)],112,150),([(250,560),(330,520),(470,470),(700,380)],135,150),([(330,900),(520,860),(760,800),(1200,650)],210,240),([(-250,2500),(150,2750),(700,2600),(1400,2200),(2200,1700)],330,520),([(-1250,2300),(-1900,1900),(-2600,1300)],380,520)]
STK=[(-232,352,52,15),(-212,366,30,9),(-262,372,26,12),(172,372,64,17),(196,384,38,11),(-120,640,22,20),(150,300,12,10)]
from scipy.spatial import cKDTree as cKDT
RT=[(cKDT(land.dense(np.array(L,float),9)),h,w) for L,h,w in RIM]
def rim(x,f):
    x,f=np.broadcast_arrays(np.asarray(x,float),np.asarray(f,float));wx=x+24*N3(x,f,150,3);wf=f+24*N3(x+500,f,150,3);y=np.full(x.shape,-40.)
    for D,h,w in RT:
        d,i=D.query(np.c_[wx.ravel(),wf.ravel()],workers=-1 if x.size>999 else 1);t=i/D.n;d=d.reshape(x.shape);t=t.reshape(x.shape);e=land.ss(0,.14,t)*land.ss(1,.86,t)
        g=np.clip(1-np.abs(N2(x+77,f,95,3))/.8,0,1)**2;q=d+w*.32*g+w*.10*N2(x,f,60,4)+7*C1(x,f)+3*C2(x,f);hh=h*(.55+.45*e)*(1+.38*N1(x,f,260,3));u=1-q/w;p=np.where(u>0,hh*(.42*np.clip(u,0,1)**1.1+.33*land.ss(.18,.30,u)+.25*land.ss(.52,.62,u))+SEA-1.5+9*np.clip(u,0,.05)/.05,-40);y=np.maximum(y,p)
    for cx,cf,h,r in STK:d=np.hypot(wx-cx-0,wf-cf);d=np.hypot(x-cx,f-cf)+.30*r*N2(x,f,r*1.3,3)+.16*r*C2(x*1.4,f*1.4);u=np.clip((r*1.25-d)/(r*.34),0,1);y=np.maximum(y,np.where(d<r*1.25,SEA-3+(h+3)*(u**.8)*(.82+.18*N1(x,f,r,2)),-40))
    return y
from scipy.spatial import cKDTree as cKDT
a=np.radians(np.linspace(-50,50,1500));r=np.concatenate([np.geomspace(230,1300,900)[:-1],np.geomspace(1300,3600,330)]);A,Rr=np.meshgrid(a,r,indexing='ij');X,F_=Rr*np.sin(A),Rr*np.cos(A);Y=rim(X,F_);Y=np.where(Y>SEA+4,land.beds(Y,X,F_,land.ss(SEA+3,SEA+12,Y)*.8),Y)
i=np.arange(X.size).reshape(X.shape);fc=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)[:,::-1];fc=fc[(Y.ravel()[fc]>SEA-3).any(1)]
n=N('rimrock');p=n.pos();g=n.n('NewGeometry');sp=n.n('SeparateXYZ');n.l(g.outputs['True Normal'],sp.inputs[0]);sz=n.n('SeparateXYZ');n.l(p,sz.inputs[0])
rk=n.mix(.5,hsv(n,n.img(TEX+'cliff_side_d.jpg',p,1/22.,blend=.3),.75,1.0),hsv(n,n.img(TEX+'rock_face_03_d.jpg',p,1/60.),.6,1.1));bed=n.noise(1,4,n.scale(p,(.01,.01,.22)));rk=n.mix(n.ramp(bed,.42,.6),rk,n.mix(1,rk,(.42,.34,.33),'MULTIPLY'));rk=n.mix(.3,rk,(.36,.19,.12))
wet=n.ramp(sz.outputs[2],SEA+4,SEA+.5);rk=n.mix(wet,rk,n.mix(1,rk,(.3,.28,.28),'MULTIPLY'));up=n.math('ADD',sp.outputs[2],n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.22,7,p,.72),.5),.75));jg=n.mix(n.ramp(n.noise(.25,6,p,.7),.35,.7),(.022,.045,.014),(.085,.12,.03));c=n.mix(n.ramp(up,.50,.66),rk,jg)
sd=n.math('MULTIPLY',n.ramp(sz.outputs[2],SEA+4.5,SEA+2.2),n.ramp(sp.outputs[2],.80,.93));c=n.mix(sd,c,(.62,.47,.31));b=n.n('RGBToBW');n.l(n.img(TEX+'cliff_side_d.jpg',p,1/22.,blend=.3),b.inputs[0]);RM=n.bsdf(c,.9,bump=n.math('ADD',b.outputs[0],n.math('MULTIPLY',n.noise(.25,8,p,.68),1.6)),bs=1,bd=2.4)
mesh('rim',np.stack([X.ravel(),F_.ravel(),Y.ravel()],1),fc,RM,True);H=lambda x,f:float(rim(np.array([x]),np.array([f]))[0]);print('rim',time.time()-t0)
# ---- jungle
with bpy.data.libraries.load(OUT+'trees.blend') as (a_,b_):b_.objects=[o for o in a_.objects if 'fir' not in o]
TR=[link(o) for o in b_.objects]
for o in TR:
    o.location=(0,-3000,-900)
    for m in o.data.materials:
        if 'leaves' in m.name:
            bs=[q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'][0];N_=N.__new__(N);N_.m=m;N_.t=m.node_tree;s=bs.inputs['Base Color'].links[0].from_socket;oi=N_.n('ObjectInfo');N_.l(N_.mix(1,s,N_.mix(oi.outputs['Random'],(1.0,1.5,.7),(2.0,2.1,.9)),'MULTIPLY'),bs.inputs['Base Color'])
LEAF=flat('palmleaf',(.09,.16,.03),.5);TRK=flat('palmtrunk',(.22,.15,.09),.9)
def palm(seed):
    rg=random.Random(seed);b=FB();hh=rg.uniform(9,13);lean=rg.uniform(-2.2,2.2);pts=[(lean*(t/9)**2,0,hh*t/9,.30-.12*t/9+(.12 if t==0 else 0)) for t in range(10)]
    for (x,y,z,r) in pts:
        for i in range(7):a=i*6.283/7;b.v.append((x+r*math.cos(a),y+r*math.sin(a),z))
    for j in range(9):
        for i in range(7):b.f.append((j*7+i,j*7+(i+1)%7,j*7+7+(i+1)%7,j*7+7+i));b.c.append((1,1,1))
    tr=b.obj('ptr',TRK,True);c=Vector((lean,0,hh));l=FB()
    for q in range(24):
        a=q*2.399;el=1.25-1.85*(q/24);ln=rg.uniform(3.6,4.8);d=Vector((math.cos(a),math.sin(a),0));P_=c.copy();v=d*math.cos(el)+Vector((0,0,math.sin(el)));pr=[P_.copy()]
        for t in range(11):v=(v+Vector((0,0,-.15))).normalized();P_=P_+v*ln/11;pr.append(P_.copy())
        sd_=Vector((-d.y,d.x,0))
        for t in range(1,11):
            w=1.2*math.sin(math.pi*min(1,(t+1.2)/12.5))**.7
            for s in(-1,1):
                for e in(0,.5):A_=pr[t].lerp(pr[t+1],e);Bp=pr[t].lerp(pr[t+1],e+.4);tip=A_+sd_*s*w+(pr[t+1]-pr[t]).normalized()*.55+Vector((0,0,-.5*w));nn=len(l.v);l.v+=[tuple(A_),tuple(Bp),tuple(tip)];l.f.append((nn,nn+1,nn+2));l.c.append((1,1,1))
    fr=l.obj('pfr',LEAF);tr.location=fr.location=(0,-3000,-900);return tr,fr
PALM=[palm(i) for i in range(5)]
g_=np.random.default_rng(3);nt=60000;an=np.radians(g_.uniform(-46,46,nt));ra=np.sqrt(g_.uniform(260**2,1500**2,nt)*g_.uniform(.25,1,nt));tx,tf=ra*np.sin(an),ra*np.cos(an);ty=rim(tx,tf);ts=np.hypot(rim(tx+2,tf)-ty,rim(tx,tf+2)-ty)/2;cnt=0
TOWN=(-335,540)
for k in range(nt):
    if ty[k]<SEA+1.6 or ts[k]>1.5 or cnt>13000:continue
    x,f,y=tx[k],tf[k],ty[k]
    if math.hypot(x-TOWN[0],f-TOWN[1])<75 and R()<.8:continue
    cnt+=1
    if y<SEA+7 and R()<.8 or R()<.06:
        s=.8+.5*R();a_=R()*6.28
        for o in PALM[int(R()*5)]:instance(o,(x,f,y-.2),a_,s)
    else:o=TR[int(R()*len(TR))];h=6+8*R();s=h/(4.5 if 'small' in o.name else 3.3);d=instance(o,(x,f,y-h*.22),R()*6.28,(s*1.7,s*1.7,s*1.0))
print('jungle',cnt,time.time()-t0)
# ---- the port in the lee of the rim, its fort on the headland
def stone_uv(name,tint,k=4.,tex='medieval_blocks_05',sat=.5,val=1.2):
    n=N(name);uv=uvn(n);c=n.mix(1,n.mix(.4,hsv(n,uimg(n,TEX+tex+'_d.jpg',uv,k),sat,val),(.62,.52,.42)),tint,'MULTIPLY');m=n.bsdf(vcol(n,c),.9);nrm(n,TEX+tex+'_n.jpg',uv,k,None,1.2);return m
ST_=stone_uv('st',(1,.95,.9));PL=[plaster('pl0',(.80,.72,.60),False),plaster('pl1',(.72,.52,.34),False),plaster('pl2',(.62,.36,.26),False),ST_];W_,Rf_,Dk_=U(),U(),U();placed=[];Lt=FB()
random.seed(4)
for k in range(6000):
    if len(placed)>=64:break
    x,f=TOWN[0]+random.gauss(0,.5)*70,TOWN[1]+random.gauss(0,.5)*46
    if any((x-a)**2+(f-b)**2<11.5**2 for a,b in placed):continue
    y=rim(np.array([x,x+5,x,x-5,x]),np.array([f,f,f+5,f,f-5]))
    if y[0]<SEA+1.2 or np.ptp(y)>5.5 or any((x-a)**2+(f-b)**2<11.5**2 for a,b in placed):continue
    placed.append((x,f));w,d,h=7+R()*6,6.5+R()*2.5,6+R()*5;an_=math.atan2(-(x),(f))*1+random.gauss(0,.2);house(H,W_,Rf_,Dk_,x,f,w,d,h,an_,int(R()*3),float(y.min()));M=T(x,f,float(y.min()),an_)
    for q in range(4):
        if R()<.5:Lt.box(M@Matrix.Translation(((R()-.5)*w*.8,-d/2-.12,1.2+2.7*int(R()*2.4))),.8,.06,1.1,(1,1,1))
print('houses',len(placed))
hx,hf=max(((x,f) for x in range(-460,-300,8) for f in range(480,720,8)),key=lambda q:H(*q)-abs(math.degrees(math.atan2(q[0],q[1]))+31)*7);hy=H(hx,hf)-7;S=U();print('fort at',hx,hf,hy)
S.box(T(hx,hf,hy-6,.6),58,34,17,m=3);S.lathe(T(hx+22,hf-17,hy-8),[(11,0),(9,14),(9,26),(10,26.5),(10,29)],24,m=3);S.lathe(T(hx-26,hf-6,hy-8),[(9,0),(8,14),(8,21),(9,21.5),(9,24)],24,m=3);S.box(T(hx-2,hf+4,hy+8,.6),22,14,12,m=3)
for i in range(16):S.box(T(hx,hf,hy+11,.6)@Matrix.Translation((-28+i*3.7,-16.6,0)),2,1.2,1.8,m=3)
for cx,cf,r,z in((hx+22,hf-17,9.4,hy+21),(hx-26,hf-6,8.4,hy+16)):[S.box(T(cx,cf,z)@Matrix.Rotation(a*6.283/12,4,'Z')@Matrix.Translation((0,-r,0)),2.2,1.2,1.8,m=3) for a in range(12)]
[Lt.box(T(hx,hf,hy+2,.6)@Matrix.Translation((-22+i*9,-17.1,0)),1.2,.1,2,(1,1,1)) for i in range(6)]
W_.v,W_.f=W_.v,W_.f;W_.obj('houses',PL);S.obj('hfort',PL);n=N('tiles');uv=uvn(n);c=n.mix(1,hsv(n,uimg(n,TEX+'clay_roof_tiles_02_d.jpg',uv,3.),.9,1.1),(1,.75,.6),'MULTIPLY');Rf_.obj('roofs',n.bsdf(vcol(n,c),.8));Dk_.obj('win',flat('win',(.03,.03,.04),.2));gl=glow('lit',(1,.55,.18),7);Lt.obj('lit',gl)
OAKM=[];n=N('oakd');uv=uvn(n);c=n.mix(1,hsv(n,uimg(n,TEX+'wood_floor_deck_d.jpg',n.scale(uv,(1,1,1)),1.9),.62,1.5),(.86,.80,.74),'MULTIPLY');c=vcol(n,c);dk=n.ramp(n.noise(.8,5,n.pos()),.48,.7);c=n.mix(n.math('MULTIPLY',dk,.5),c,n.mix(1,c,(.45,.42,.40),'MULTIPLY'));DECK=n.bsdf(c,n.ramp(dk,.9,.42));nrm(n,TEX+'wood_floor_deck_n.jpg',uv,1.9,None,1.)
def wood(name,t,v=1.):n=N(name);uv=uvn(n);c=n.mix(1,hsv(n,uimg(n,TEX+'oak_d.jpg',uv,1.6),.85,v),t,'MULTIPLY');return n.bsdf(vcol(n,c),.55,bump=n.noise(14,5,n.pos()),bs=.15,bd=.01)
OAK=wood('oak',(.62,.42,.27),1.1);DOAK=wood('doak',(.26,.17,.11));GOLD=flat('gold',(.85,.55,.17),.25,1);IRON=flat('iron',(.045,.045,.05),.45,.8);n=N('rope');wv=n.n('TexWave',bands_direction='DIAGONAL');wv.inputs['Scale'].default_value=11;n.l(n.pos(),wv.inputs[0]);ROPE=n.bsdf(n.mix(wv.outputs[1],(.16,.10,.055),(.52,.40,.25)),.95,bump=wv.outputs[1],bs=.7,bd=.02);TAR=flat('tar',(.030,.022,.016),.8)
# a jetty and two boats lying off the town
J=U();[J.box(T(-292,505-i*3.4,SEA+1.6),3.6,3.3,.3) for i in range(16)];[J.box(T(-292+s*1.6,505-i*6.8,SEA-3),.4,.4,5.6) for i in range(8) for s in(-1,1)];J.obj('jetty',OAK)
# ---- the sea: long swell, wind chop, the light of the sky in it
a=np.radians(np.linspace(-56,56,900));r=np.geomspace(24,1500,900);A,Rr=np.meshgrid(a,r,indexing='ij');X,F2=Rr*np.sin(A),Rr*np.cos(A)-BACK;Z=np.zeros_like(X);g_=np.random.default_rng(8)
for k in range(46):
    l=2.6*1.105**k;am=.0105*l**.88*(.6+.6*g_.random());th=2.1+g_.normal(0,.5);ph=g_.random()*6.28;fade=1/(1+(Rr*.0013*9/l)**4);Z+=am*fade*np.sin((X*np.cos(th)+F2*np.sin(th))*6.283/l+ph+.7*N3(X,F2,l*4,1))*.55
i=np.arange(X.size).reshape(X.shape);n=N('sea');p=n.pos();wn=n.math('ADD',n.math('MULTIPLY',n.noise(.55,7,n.scale(p,(1,.62,1)),.62),1),n.math('MULTIPLY',n.noise(.07,4,n.scale(p,(1,.5,1)),.6),3.));SEAM=n.bsdf((.006,.040,.052),.09,bump=wn,bs=.42,bd=.55);SEAM.pass_index=2
mesh('sea',np.stack([X.ravel(),F2.ravel(),(Z+SEA).ravel()],1),np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)[:,::-1],SEAM,True);mesh('sea2',[(-30000,1380,SEA-.35),(30000,1380,SEA-.35),(30000,40000,SEA-.35),(-30000,40000,SEA-.35)],[(0,1,2,3)],SEAM);mesh('sea3',[(-300,-60,SEA-.6),(300,-60,SEA-.6),(300,26,SEA-.6),(-300,26,SEA-.6)],[(0,1,2,3)],SEAM)
# surf at the foot of the stacks
n=N('foam');uv=uvn(n);sp=n.n('SeparateXYZ');n.l(uv,sp.inputs[0]);FOAM=n.bsdf((.9,.86,.82),.7,alpha=n.math('MULTIPLY',n.ramp(n.noise(.45,7,n.pos(),.7),.44,.62),n.ramp(sp.outputs[1],0,1)));fo=U()
for cx,cf,h,r_ in STK:
    for i_ in range(40):
        q=lambda t,r:(cx+r*math.cos(t),cf+r*math.sin(t),SEA+.35);t0_,t1_=i_*6.283/40,(i_+1)*6.283/40;fo.q((q(t0_,r_*1.7),q(t1_,r_*1.7),q(t1_,r_*.9),q(t0_,r_*.9)),[(0,0),(1,0),(1,1),(0,1)])
fo.obj('foam',FOAM)
print('sea',time.time()-t0)
# ---- her: a scanned pinnace's hull, twice the size, regilt; masts and sails her own
AX=Vector((62,48,0)).normalized();ang=-math.atan2(AX.x,AX.y);SK=2.0;SM=T(0,130,SEA-1.35,ang)@Matrix.Diagonal((SK*.98,SK,SK*.93,1));to=lambda u,v,z:SM@Vector((v,u,z)) # u aft, v to the side we see, z up, in the model's metres
hull=model('ship_pinnace',lambda n:'sail' not in n and 'rigging' not in n)
for m in bpy.data.materials:
    if m.name.startswith('ship_pinnace'):
        bs=[q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'][0];N_=N.__new__(N);N_.m=m;N_.t=m.node_tree;s=bs.inputs['Base Color'].links[0].from_socket;w=N_.n('NewGeometry')
        c=hsv(N_,s,.9,3.4);tn=(1.25,.66,.42) if 'hull' in m.name else (1.45,.95,.55);N_.l(N_.mix(1,c,tn,'MULTIPLY'),bs.inputs['Base Color'])
import bmesh
def jag(z,a,b):return .55*mn.noise(Vector((z*.9+a,b,0)))+.35*mn.noise(Vector((z*2.7+a,b,5)))
parts={k:[] for k in('hull','bow','stern','waist')}
for o in hull: # cut her into what can be shot away and what stays
    o.matrix_world=o.matrix_world.copy();m=o.data;MW=o.matrix_world.copy();bm=bmesh.new();bm.from_mesh(m);bm.transform(MW)
    if 'hull' in o.name:
        for _ in range(2):bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.55],cuts=1,use_grid_fill=True)
    tag={}
    for f in bm.faces:
        c=f.calc_center_median();x,y,z=c
        if y<-8.6+1.2*jag(z,1,x) and z>2.6+.9*jag(y*1.5,7,x*.7):k='bow'
        elif y>9.8+1.2*jag(z,3,x) and z>3.0+.9*jag(y*1.5,9,x*.7):k='stern'
        elif x>2.2 and abs(y-.0)<4.7+1.3*jag(z,5,1) and 1.55+.7*jag(y*1.6,11,2)<z<5.9:k='waist'
        else:k='hull'
        tag.setdefault(k,[]).append(f.index)
    for k,ix in tag.items():
        b2=bm.copy();b2.faces.ensure_lookup_table();s=set(ix);bmesh.ops.delete(b2,geom=[f for f in b2.faces if f.index not in s],context='FACES');me=bpy.data.meshes.new(o.name+k);b2.to_mesh(me);b2.free();[me.materials.append(q) for q in m.materials];d=link(bpy.data.objects.new(o.name+'_'+k,me));d.matrix_world=SM;parts[k].append(d)
    bm.free();bpy.data.objects.remove(o)
for k,v in parts.items():LAY.setdefault(k,[]).extend(v)
print('hull',{k:len(v) for k,v in parts.items()},time.time()-t0)
def plank(b,M,l,w=.34,t=.10,c=None):k=.5+.8*R();b.box(M,w,t,l,c or (k,k*.95,k*.9))
def wreck(u0,u1,z0,z1,n,side=1,deep=True): # broken boards round a hole, black within
    b=U()
    for _ in range(n):
        u=u0+(u1-u0)*R();e=R();z=z0 if e<.5 else z1;v=(4.35 if deep else 3.5*(R()*2-1))*side;p=to(u,v,z+.4*(R()-.5));M=Matrix.Translation(p)@Matrix.Rotation(ang,4,'Z')@Matrix.Rotation((R()-.5)*1.6,4,'X')@Matrix.Rotation((R()-.5)*1.3+(math.pi if e>=.5 else 0),4,'Y');plank(b,M,1.2+2.6*R())
    b.obj('splint',OAK)
gun0=model('cannon_01',lambda n:'ball' not in n)
for o in gun0:o.hide_render=True
def gun(M,s=1.):
    for o in gun0:d=o.copy();link(d);d.matrix_world=M@Matrix.Rotation(math.pi,4,'Z')@Matrix.Scale(s,4)@o.matrix_world;d.hide_render=False
FACE=0.0
SW,SH_=(1,1,1),0
def sailmat(name,stripe):
    n=N(name);uv=uvn(n);sp=n.n('SeparateXYZ');n.l(uv,sp.inputs[0]);c=n.mix(n.ramp(n.noise(.6,6,n.pos(),.65),.35,.7),(.86,.76,.58),(.60,.48,.33));s=n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',n.math('FRACT',n.math('DIVIDE',sp.outputs[0],3.7)),.5)),.20);c=n.mix(n.math('MULTIPLY',s,.92),c,stripe)
    seam=n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',n.math('FRACT',n.math('DIVIDE',sp.outputs[0],.92)),.5)),.03);c=n.mix(n.math('MULTIPLY',seam,.35),c,(.2,.13,.08));cl=n.noise(26,2,n.scale(uv,(1,1,1)));at=n.n('Attribute');at.attribute_name='hole'
    d=n.n('BsdfDiffuse');n.l(c,d.inputs[0]);t=n.n('BsdfTranslucent');n.l(n.mix(1,c,(1,.86,.68),'MULTIPLY'),t.inputs[0]);mx=n.n('MixShader');mx.inputs[0].default_value=.55;n.l(d.outputs[0],mx.inputs[1]);n.l(t.outputs[0],mx.inputs[2]);bu=n.n('Bump');bu.inputs['Strength'].default_value=.25;n.l(n.noise(1.6,4,n.pos()),bu.inputs['Height']);n.l(bu.outputs[0],d.inputs['Normal']);n.l(mx.outputs[0],n.out.inputs[0]);return n.m
SAIL=sailmat('sail',(.52,.035,.025));RED=flat('redcloth',(.50,.03,.02),.85);BLK=flat('blackcloth',(.012,.012,.016),.85)
def sail(x,f,y0,w,h,belly=.12,taper=.93): # hung from its yard at the top, its foot drawn in and lifted at the middle
    u=U();nx,ny=18,14;g=lambda i,j:Vector((x+(i/nx-.5)*w*(1+(taper-1)*(1-j/ny)*0+.04*(1-j/ny)),f-w*belly*(1-(2*i/nx-1)**2)*math.sin(math.pi*(.12+.80*(1-j/ny)))-.4,y0+h*j/ny+.09*h*(1-(2*i/nx-1)**2)*(1-j/ny)**3))
    for i in range(nx):
        for j in range(ny):u.q((g(i,j),g(i+1,j),g(i+1,j+1),g(i,j+1)),[(i/nx*w,j/ny*h),((i+1)/nx*w,j/ny*h),((i+1)/nx*w,(j+1)/ny*h),(i/nx*w,(j+1)/ny*h)])
    u.obj('sail',SAIL,True,180);return g
def spar(a,b,r0,r1,mat=None):
    k=U();d=Vector(b)-Vector(a);k.lathe(Matrix.Translation(a)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),[(r0*.6,0),(r0,.05*d.length),((r0+r1)/2,.5*d.length),(r1,.97*d.length),(r1*.4,d.length)],14);k.obj('spar',mat or DOAK,True)
def flagat(x,f,y,h,w,hh,mat,s=1):
    u=U();n_=12;g=lambda i,j:Vector((x+s*(i/n_*w*.97),f+.4*math.sin(i*.95)*(i/n_)**.6,y+h-hh*(1-j)-.15*math.sin(i*.8)*i/n_-.3*(i/n_)**2))
    for i in range(n_):u.q((g(i,0),g(i+1,0),g(i+1,1),g(i,1)),[(0,0)]*4)
    flagrec(u.obj('flag',mat,True,180),x,f,y+h,w,hh,s);tube([(x,f,y),(x,f,y+h+.2)],.07,DOAK)
DZ={'fore':-1.4,'main':-1.6,'mizzen':1.6}
def mast(k):
    x,f,w,h,d,g=P[k];top=g+h+4.2;dz=DZ[k];spar((x,f,dz-3),(x,f,top),.62,.26);T_=U()
    tiers=[(.96,g+.9,h*.43),(.78,g+h*.50,h*.29),(.52,g+h*.825,h*.145)]
    for (ws,y,hh) in tiers:
        sail(x,f,y,w*ws,hh);yy=y+hh+.25;spar((x-w*ws*.56,f-.75,yy),(x+w*ws*.56,f-.75,yy),.24,.12);tubes([[(x+s*w*ws*.54,f-.7,yy),(x,f,yy+hh*.35+.8)] for s in(-1,1)]+[[(x+s*w*ws*.49,f-.8,y+.2),(x+s*w*ws*.30,f+1.2,dz+1.5)] for s in(-1,1)],.035,TAR)
    for y in(g+h*.46,g+h*.80):T_.lathe(T(x,f,y),[(.5,-.7),(1.15,0),(1.2,.12),(1.2,.85),(1.1,.85),(1.1,.1)] if y<g+h*.6 else [(.3,-.4),(.65,0),(.65,.15),(.05,.15)],18)
    T_.obj('top',OAK);S2=Vector((AX.y,-AX.x,0));L=[]
    for s in(-1,1): # shrouds and their ratlines
        c=Vector((x,f,g+h*.46));ft=[Vector((x,f,0))+AX*q+S2*s*7.4+Vector((0,0,dz+1.8)) for q in(-1.2,.2,1.6,3.0,4.4)];L+=[[tuple(a),tuple(c)] for a in ft]
        for q in range(1,20):
            t=q/22;L.append([tuple(ft[0].lerp(c,t)),tuple(ft[-1].lerp(c,t))])
        c2=Vector((x,f,g+h*.80));L+=[[tuple(c+S2*s*1.0+AX*q),tuple(c2)] for q in(-.6,0,.6)]
    tubes(L,.032,TAR);flagat(x,f,top-2.2,2.2,4.4,2.3,BLK if k=='main' else RED)
def stay(a,b):
    pa=P[a];q=Vector((pa[0],pa[1],pa[5]+pa[3]*.80));tubes([[tuple(q),tuple(b)]],.04,TAR)
for k in('fore','main','mizzen'):
    with layer(k):mast(k)
    with layer(k+'_x'):
        x,f,w,h,d,g=P[k];dz=DZ[k];spar((x,f,dz-3),(x+.15,f,dz+4.2+R()),.62,.55);b=U();[plank(b,T(x+.4*(R()-.5),f+.4*(R()-.5),dz+3.6+R())@Matrix.Rotation((R()-.5)*.5,4,'X')@Matrix.Rotation((R()-.5)*.5,4,'Y'),1.0+R(),.18,.12) for _ in range(12)];b.obj('sp',OAK)
        S2=Vector((AX.y,-AX.x,0));p0=Vector((x,f,dz+2.3));spar(tuple(p0-AX*2-S2*2+Vector((0,0,1.2))),tuple(p0+AX*3+S2*10.5+Vector((0,0,-.9))),.5,.3);yq=p0+S2*4.0+Vector((0,0,.4));spar(tuple(yq-AX*5.5),tuple(yq+AX*5.5+Vector((0,0,.6))),.24,.14)
        u=U();n_=16 # its sail over the side, in folds
        gg=lambda i,j:yq+AX*((i/n_-.5)*9.5)+S2*(1.5+2.9*math.sin(min(1,j/5)*1.5)+.35*math.sin(i*1.9+j*.4))+Vector((0,0,.7-.06*j*j-(.55*j if j>3 else 0)+.12*math.sin(i*2.3)))
        for i in range(n_):
            for j in range(9):u.q([gg(*q) for q in((i,j),(i+1,j),(i+1,j+1),(i,j+1))],[(i*.6,j*.7),(i*.6+.6,j*.7),(i*.6+.6,j*.7+.7),(i*.6,j*.7+.7)])
        u.obj('drape',SAIL,True,180);tubes([[tuple(p0+Vector((0,0,1.5))),tuple(p0+AX*q+S2*7.6+Vector((0,0,-1)))] for q in(-3,1,4)],.04,TAR)
a=to(-14.6,0,6.4);b=to(-24.2,0,10.6);fm=P['fore']
SPRIT=[[a.x,a.z,-a.y],[b.x,b.z,-b.y]]
with layer('bow'):spar(tuple(a),tuple(b),.55,.28);tubes([[tuple(a.lerp(b,.55)),tuple(to(-16.2,0,3))]],.045,TAR) # the bowsprit
# the stays between her masts are drawn live: they must follow what stands, at any size
# lanterns, stern windows, guns run out
def ports(us,z,k):
    b=FB();r_=U()
    for u in us:
        v=4.52-.012*(u-2)**2*(.35 if u>0 else .9);p=to(u,v-.1,z);M=Matrix.Translation(p)@Matrix.Rotation(ang+math.pi/2,4,'Z');b.box(M@Matrix.Translation((0,.05,-.75)),1.55,.3,1.45,(.01,.01,.01));r_.box(M@Matrix.Translation((0,-.55,.72))@Matrix.Rotation(.5,4,'X'),1.75,1.3,.13,(1,.25,.2));kk=U();kk.lathe(M@Matrix.Translation((0,.4,-.1))@Matrix.Rotation(math.pi/2,4,'X'),[(.30,0),(.24,1.5),(.33,1.6),(.33,1.85),(.16,1.86),(.15,1.2)],14);kk.obj('bar',IRON,True)
    b.obj('port',flat('blk',(.008,.007,.007),.9));r_.obj('lid',OAK)
with layer('waist'):ports((-4,-1.9,.2,2.3,4.4),3.35,0)
with layer('bow'):ports((-10.2,),3.7,0)
with layer('hull'):ports((-6.6,6.8,9.0),3.45,0)
with layer('stern'):
    ports((11.6,),3.9,0);b=FB()
    for z in(5.6,):
        for u in np.arange(12.2,17.4,1.1):p=to(u,4.2-.10*(u-12)*.5,z+(u-12)*.12);b.box(Matrix.Translation(p)@Matrix.Rotation(ang+math.pi/2,4,'Z')@Matrix.Translation((0,-.1,0)),.95,.16,1.15,(1,1,1))
    b.obj('sw',glow('sternwin',(1,.42,.10),3.2));k=FB()
    for v in(-2.4,2.4):p=to(17.6,v,10.9);k.lathe(Matrix.Translation(p),[(.01,-.5),(.42,-.35),(.5,.25),(.25,.6),(.01,.7)],10);point(tuple(p),(1,.55,.2),600,.4)
    k.obj('lan',glow('lan',(1,.48,.14),5),True);p=to(17.9,0,10.0);flagat(p.x,p.y,p.z,7.5,7.6,4.6,RED)
with layer('bow_x'):wreck(-13.5,-8.6,2.7,4.6,60);wreck(-14,-9,2.4,3.6,40,-1,False)
with layer('stern_x'):wreck(9.8,17,3.0,5.2,80);wreck(10,17,2.6,4.2,50,1,False)
with layer('waist_x'):
    wreck(-4.9,4.9,1.7,5.0,70);b=FB();M=Matrix.Translation(to(0,1.2,1.3))@Matrix.Rotation(ang+math.pi/2,4,'Z');b.box(M,20,.2,7,(1,1,1));b.obj('within',flat('blk2',(.010,.007,.005),1))
with layer('cannon'):
    x,f,w,h,d,g=P['cannon'];b=U();b.box(T(x,f,g-.9),w*.62,d*.7,1.3,(.7,.5,.4));b.obj('bed',OAK);gun(T(x,f+.8,g+.4,math.pi),h/1.02);[flagat(x+s*w*.46,f+2,g,h*.95,4.4,2.8,RED,s) for s in(-1,1)]
print('ship',time.time()-t0)
# ---- your own gun deck
RZ=3.75;D_=U();x=-15.
while x<15:
    f=-14-R()*3
    while f<RZ+.3:l=4+R()*3;e=min(f+l,RZ+.3);k=.75+.45*R();D_.q(((x,f,0),(x+.27,f,0),(x+.27,e,0),(x,e,0)),[(f+x*7,x),(f+x*7,x+.27),(e+x*7,x+.27),(e+x*7,x)],(k,k*.98,k*.95));f=e+.012
    x+=.28
D_.obj('mydeck',DECK);b=U();b.box(T(0,-5,-.3),31,18,.28,(.1,.1,.1));b.box(T(0,RZ+.42,-3),31,.4,3.02,(.8,.8,.8));b.box(T(0,RZ+.42,.02),31,.62,.14);b.obj('edge',OAK);k=U();k.box(T(0,RZ+.66,-.42),31,.06,.10);k.obj('gilt',GOLD)
BAL=[(.05,0),(.085,.04),(.085,.10),(.05,.15),(.075,.30),(.095,.42),(.07,.58),(.045,.68),(.075,.74),(.075,.80)]
def rail(s):
    b=U();x=4.0
    while x<13:b.lathe(T(s*x,RZ+.2,.16),BAL,12);x+=.42
    b.box(T(s*8.5,RZ+.2,.95),9.6,.34,.15,(.8,.8,.8));b.box(T(s*8.5,RZ+.2,1.10),9.7,.22,.05);b.box(T(s*8.5,RZ+.2,.14),9.6,.30,.06,(.8,.8,.8))
    for x in(3.7,8.3,13.1):b.box(T(s*x,RZ+.2,.1),.34,.34,1.16,(.75,.75,.75));b.box(T(s*x,RZ+.2,1.26),.46,.46,.10)
    b.obj('rail',OAK,True)
    k=FB();[k.lathe(T(s*x,RZ+.2,1.36),[(.01,0),(.10,.02),(.13,.12),(.09,.22),(.01,.26)],14) for x in(3.7,8.3,13.1)];k.obj('ball',GOLD,True)
def shroud(s):
    top=Vector((s*9.2,-4.6,24));ft=[Vector((s*q,RZ+.3,1.0)) for q in(6.9,7.7,8.5,9.3,10.1)];tubes([[tuple(q),tuple(top)] for q in ft],.038,TAR,res=2);tubes([[tuple(ft[0].lerp(top,q/30)),tuple((ft[0].lerp(top,q/30)+ft[4].lerp(top,q/30))/2-Vector((0,0,.03))),tuple(ft[4].lerp(top,q/30))] for q in range(1,22)],.018,ROPE)
    b=FB();[b.lathe(Matrix.Translation(q+Vector((0,0,z)))@Matrix.Rotation(math.pi/2,4,'X'),[(.01,-.06),(.11,-.05),(.13,0),(.11,.05),(.01,.06)],12) for q in ft for z in(.05,.42)];b.obj('deye',DOAK,True)
def railx(s):
    b=U()
    for q in range(26):plank(b,T(s*(4.2+R()*8),RZ-.2-R()*1.6,.08+.25*R(),R()*3)@Matrix.Rotation(1.35+.4*(R()-.5),4,'X'),.5+R()*1.4,.13,.06)
    for x in(3.7,8.3,13.1):b.box(T(s*x,RZ+.2,.1),.34,.34,.35+.4*R(),(.75,.75,.75))
    b.obj('railx',OAK)
def shroudx(s):tubes([[(s*(6.9+.8*i),RZ+.3,1.0),(s*(7+.7*i),RZ-.4,.35+.2*R()),(s*(6.4+1.1*i+R()),RZ-1.2-R(),.05),(s*(6+R()*5),RZ-2.4-R(),.04)] for i in range(5)],.036,TAR,res=2)
for i,(a,b_) in enumerate(((lambda:rail(-1),lambda:railx(-1)),(lambda:shroud(-1),lambda:shroudx(-1)),(lambda:rail(1),lambda:railx(1)),(lambda:shroud(1),lambda:shroudx(1)))):
    with layer(f'm{i}'):a()
    with layer(f'm{i}_x'):b_()
gun(T(-4.75,1.35,0,.05),1.75);gun(T(4.95,1.5,0,-.07),1.75);bk=FB()
def pile(x,f,r=.115,n=3):
    for l in range(n):
        for i in range(n-l):
            for j in range(n-l):bk.lathe(T(x+(i-(n-l-1)/2)*2*r,f+(j-(n-l-1)/2)*2*r,r+l*r*1.42),[(r*math.cos(t),r*math.sin(t)) for t in np.linspace(-1.57,1.57,12)],22)
pile(-6.5,2.35);pile(6.7,2.5);bk.obj('shot',IRON,True);bar=model('wine_barrel_01',M=T(-7.9,1.1,0)@Matrix.Scale(1.3,4));copies(bar,T(-.3,-1.2,0));copies(bar,T(15.6,.1,0));model('wooden_bucket_02',M=T(-2.95,2.3,0)@Matrix.Scale(.85,4))
th=np.linspace(0,2*math.pi*7,240);tube([(2.95+(.44-.012*t/6.28)*math.cos(t),2.5+(.44-.012*t/6.28)*math.sin(t),.03+.036*(t/6.28)) for t in th],.025,ROPE);tube([(2.95+(.37-.05*t/6.28)*math.cos(t),2.5+(.37-.05*t/6.28)*math.sin(t),.30) for t in np.linspace(0,30,160)],.025,ROPE)
with layer('lanterns'):
    q=lambda t:Vector((-7.9+15.8*t,RZ+.1,6.1-3.6*t*(1-t)));tube([tuple(q(i/40)) for i in range(41)],.022,TAR);lan=model('wooden_lantern_01');[(m.node_tree.nodes.clear(),(lambda N_:N_.l(N_.n('Emission',i_Color=(1,.52,.16,1),i_Strength=7).outputs[0],N_.n('OutputMaterial').inputs[0]))((lambda q:(setattr(q,'m',m),setattr(q,'t',m.node_tree),q)[2])(N.__new__(N)))) for m in bpy.data.materials if 'lantern_01_glass' in m.name];n_=16;b=FB();cs=[(.80,.70,.52),(.05,.16,.48)]
    for i in range(1,n_):
        p=q(i/n_)
        if i%3==0:
            for o in copies(lan,Matrix.Translation(p-Vector((0,0,.60)))@Matrix.Scale(1.15,4)):pass
            point(tuple(p-Vector((0,.0,.38))),(1,.55,.2),26,.05);kk=FB();kk.lathe(Matrix.Translation(p-Vector((0,0,.45))),[(.001,0),(.035,.03),(.03,.1),(.001,.2)],8);kk.obj('fl',glow('flm',(1,.6,.22),60),True)
        else:
            for k in range(3):z0,z1=k/3,(k+1)/3;g=lambda z,sd:p+Vector((sd*.27*(1-z),.12*z*math.sin(i*2),-.62*z));b.quad(tuple(g(z0,-1)),tuple(g(z0,1)),tuple(g(z1,1)),tuple(g(z1,-1)),cs[i%2])
    [bpy.data.objects.remove(o) for o in lan];LAY.get('lanterns')
    n=N('pen');at=n.n('Attribute');at.attribute_name='col';d=n.n('BsdfDiffuse');n.l(at.outputs[0],d.inputs[0]);t=n.n('BsdfTranslucent');n.l(at.outputs[0],t.inputs[0]);mx=n.n('MixShader');n.l(d.outputs[0],mx.inputs[1]);n.l(t.outputs[0],mx.inputs[2]);n.l(mx.outputs[0],n.out.inputs[0]);b.obj('pen',n.m)
hitmat();print('deck',time.time()-t0)
# ---- the sky: tall cloud over the breach, lit from under
def skyw(path,rot,strength,lo,hi):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;t=w.node_tree;t.nodes.clear();nn=lambda k:t.nodes.new('ShaderNode'+k);L=t.links.new;e=nn('TexEnvironment');e.image=bpy.data.images.load(path);c=nn('TexCoord');m=nn('Mapping');m.inputs['Rotation'].default_value[2]=math.radians(rot);s=nn('SeparateXYZ');r=nn('MapRange');r.inputs[1].default_value=.0;r.inputs[2].default_value=.42;tn=nn('MixRGB');tn.inputs[1].default_value=(*lo,1);tn.inputs[2].default_value=(*hi,1);x=nn('MixRGB');x.blend_type='MULTIPLY';x.inputs[0].default_value=1;b=nn('Background');b.inputs[1].default_value=strength;o=nn('OutputWorld')
    L(c.outputs['Generated'],m.inputs[0]);L(m.outputs[0],e.inputs[0]);L(c.outputs['Generated'],s.inputs[0]);L(s.outputs[2],r.inputs[0]);L(r.outputs[0],tn.inputs[0]);L(e.outputs[0],x.inputs[1]);L(tn.outputs[0],x.inputs[2]);L(x.outputs[0],b.inputs[0]);L(b.outputs[0],o.inputs[0])
arg=lambda k,d:float(next((a[len(k)+1:] for a in sys.argv if a.startswith(k+'=')),d))
skyw(TEX+'table_mountain_2_puresky_8k.hdr',arg('rot','-162.7'),arg('sky','.5'),(1.65,.76,.36),(1.05,.60,.66))
sun((.45,.8,-.42),arg('fill','1.1'),(1,.70,.52),.5) # the sky behind you, still bright: what lights the side you see
if view in EYES:duelcam(view)
elif view=='tee':duelcam('wide')
elif view=='air':viewcam((160,-60,110),(-20,260,0),60)
elif view=='ship':viewcam((-6,40,8),(0,130,8),42)
S1={'hull','bow','stern','waist','fore','main','mizzen','m0','m1','m2','m3','lanterns'}
if 'mid' in sys.argv:S1={'hull','bow','stern','waist_x','fore_x','main','mizzen','m0_x','m1_x','m2','m3','lanterns'}
if 'late' in sys.argv:S1={'hull','bow_x','stern_x','waist_x','fore_x','main_x','mizzen_x','cannon','m2','m3','lanterns'}
for k,v in LAY.items():
    for o in v:
        try:o.hide_render=k not in S1
        except ReferenceError:pass
for o in gun0:o.hide_render=True
W,Hh,SPP=int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]);print('built',time.time()-t0,len(bpy.data.objects))
if 'bake' in sys.argv:
    six=['bow','fore','waist','main','mizzen','stern'];crew=[];bpy.context.view_layer.update()
    def deck(u,v): # the highest deck she has there
        o=to(u,v,14);z=None
        for k in('hull','bow','stern','waist'):
            for q in LAY[k]:
                if q.type!='MESH' or 'pinnace_deck' not in q.name:continue
                i=q.matrix_world.inverted();ok,l,n_,_=q.ray_cast(i@o,(i.to_3x3()@Vector((0,0,-1))).normalized())
                if ok:l=q.matrix_world@l;z=max(z,l.z) if z is not None else l.z
        return o.x,o.y,z
    for u,v,k in((-12.2,1.6,'bow'),(-10.2,.4,'bow'),(-5,2.2,'waist'),(-2.4,1.2,'waist'),(.8,2.4,'waist'),(3.4,1.0,'waist'),(12.4,1.8,'stern'),(14.6,.6,'stern'),(16,1.9,'stern')):
        x,f,z=deck(u,v)
        if z is not None:crew.append(dict(l=k,p=[x,z,-f]))
    for k in('fore','main','mizzen'):x,f,w,h,d,g=P[k];crew.append(dict(l=k,p=[x,g+h*.46+.2,-f+.5]))
    print('crew',len(crew));bake('pirate',OUT,['hull','lanterns','m0','m1','m2','m3']+six,('hull','cannon')+tuple(six)+tuple(k+'_x' for k in six),('m0','m0_x','m1','m1_x','m2','m2_x','m3','m3_x','lanterns'),{**{k+'_x':(k,) for k in six+['m0','m1','m2','m3']},'cannon':six},ghosts=['hull','bow','stern','waist'],lift=True,exp=.75,extra=dict(crew=crew,sprit=SPRIT));sys.exit()
if __name__=='__main__' and 'nolook' not in sys.argv:render(sys.argv[2],W,Hh,SPP,passes='exr' in sys.argv,exposure=arg('exp','0'));print('done',time.time()-t0)
