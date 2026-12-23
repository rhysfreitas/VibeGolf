# Golf Bowling: Starlite Lanes, on Main Street. True size: the pins are roadside giants 9 m tall. x right, d downrange, z up; the lane's top z=0
# The cause: the interstate passed the town by, so the town laid alley boards down its dead main street and lit the biggest lane in the desert to make cars stop. Dusk, just after rain.
from paths import HERE,OUT
from sc import *
import sc as _S,json;_m=_S._m
from cars import vehicle
sc=reset();sc.view_settings.look='AgX - Medium High Contrast';sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=4;sc.cycles.max_bounces=6
from paths import HERE,OUT
from stage import *
PH=9.;PS=PH*.8;PR=PH*.159;KX=1.5*PS+PR+1.1;RH=15.;hh=PS*math.sqrt(3)/2;DE=L+3*hh+5;GL=-.35
RZ=lambda a:Matrix.Rotation(math.radians(a),4,'Z');RX=lambda a:Matrix.Rotation(math.radians(a),4,'X');RY=lambda a:Matrix.Rotation(math.radians(a),4,'Y');TR=lambda x,d,z:Matrix.Translation((x,d,z))
def bsd(m):return [q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED'][0]
PINK,CYAN,AMB,RED,GRN,WHT,VIO=(1,.02,.22),(.01,.50,1),(1,.27,.012),(1,.018,.008),(.015,1,.16),(1,.72,.42),(.36,.08,1)
NM={}
def tubeglow(col,e=9.):
    k=(col,e)
    if k not in NM:
        n=N('neon');x=n.n('Emission');x.inputs[0].default_value=(*col,1);x.inputs[1].default_value=e*.42;n.l(x.outputs[0],n.out.inputs[0]);n.m.cycles.emission_sampling='NONE';NM[k]=n.m
    return NM[k]
def neon(M,pts,r,col,e=9.,cyc=False):return tubeo([tuple(M@Vector((p[0],0 if len(p)<3 else p[2],p[1]))) for p in pts],r,tubeglow(col,e),cyc,2) # pts in the sign's own plane (x, z)
arc=lambda cx,cy,rx,ry,a,b,n=14:[(cx+rx*math.cos(math.radians(t)),cy+ry*math.sin(math.radians(t))) for t in np.linspace(a,b,n)]
G=dict(A=(.62,[[(0,0),(.31,1),(.62,0)],[(.12,.36),(.50,.36)]]),B=(.58,[[(0,0),(0,1),(.3,1)]+arc(.3,.76,.24,.24,90,-90)+[(0,.52)],[(.3,.52)]+arc(.32,.26,.26,.26,90,-90)+[(0,0)]]),C=(.6,[arc(.32,.5,.32,.5,50,310,20)]),D=(.6,[[(0,0),(0,1),(.22,1)]+arc(.22,.5,.38,.5,90,-90)+[(0,0)]]),E=(.5,[[(.5,1),(0,1),(0,0),(.5,0)],[(0,.52),(.42,.52)]]),G=(.64,[arc(.33,.5,.33,.5,50,330,20)+[(.64,.42),(.38,.42)]]),I=(.0,[[(0,0),(0,1)]]),L=(.46,[[(0,1),(0,0),(.46,0)]]),M=(.74,[[(0,0),(0,1),(.37,.35),(.74,1),(.74,0)]]),N=(.6,[[(0,0),(0,1),(.6,0),(.6,1)]]),O=(.68,[arc(.34,.5,.34,.5,90,450,26)]),P=(.54,[[(0,0),(0,1),(.28,1)]+arc(.28,.74,.26,.26,90,-90)+[(0,.48)]]),R=(.56,[[(0,0),(0,1),(.28,1)]+arc(.28,.74,.26,.26,90,-90)+[(0,.48)],[(.26,.48),(.56,0)]]),S=(.54,[arc(.27,.75,.27,.25,35,270,14)+arc(.27,.25,.27,.25,90,-145,14)]),T=(.6,[[(0,1),(.6,1)],[(.3,1),(.3,0)]]),V=(.6,[[(0,1),(.3,0),(.6,1)]]),X=(.58,[[(0,0),(.58,1)],[(0,1),(.58,0)]]),Y=(.6,[[(0,1),(.3,.5),(.6,1)],[(.3,.5),(.3,0)]]),K=(.56,[[(0,0),(0,1)],[(.54,1),(0,.42)],[(.18,.60),(.56,0)]]))
def width(s,h,sp=.24):return sum((G[c][0] if c!=' ' else .4)*h+sp*h for c in s)-sp*h
def word(M,s,h,r,col,e=9.,sp=.24,y=-.25,double=0): # centred on M, facing -y
    x=-width(s,h,sp)/2
    for c in s:
        if c==' ':x+=(.4+sp)*h;continue
        w,st=G[c]
        for p in st:
            neon(M,[(x+a*h,b*h,y) for a,b in p],r,col,e)
            if double:cx=x+w*h/2;neon(M,[(cx+(x+a*h-cx)*(1-double),h/2+(b*h-h/2)*(1-double),y-.05) for a,b in p],r*.75,WHT,e*.6)
        x+=(w+sp)*h
def bulbs(P,r=.10,col=WHT,e=16.): # one mesh of little lamps
    a=[(math.sin(t)*math.cos(f),math.sin(t)*math.sin(f),math.cos(t)) for t in(.9,2.2) for f in(0,1.57,3.14,4.71)]+[(0,0,1),(0,0,-1)];F=[(8,0,1),(8,1,2),(8,2,3),(8,3,0),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0),(9,5,4),(9,6,5),(9,7,6),(9,4,7)];v=[];f=[]
    for p in P:k=len(v);v+=[(p[0]+q[0]*r,p[1]+q[1]*r,p[2]+q[2]*r) for q in a];f+=[tuple(k+i for i in g) for g in F]
    mesh('bulbs',v,f,tubeglow(col,e),True)
def along(P,step):
    out=[];P=[Vector(p) for p in P]
    for a,b in zip(P,P[1:]):n=max(1,int((b-a).length/step));out+=[tuple(a.lerp(b,i/n)) for i in range(n)]
    return out
def paintm(name,col,rough=.35,rust=.25,metal=0,wet=.25): # old enamel, a little rust at the runs
    if name in _m:return _m[name]
    n=N(name);c=n.pos();g=n.noise(.6,6,n.scale(c,(3,3,.5)),.65);k=n.ramp(g,.62-.12*rust,.70-.10*rust);q=n.mix(n.ramp(n.noise(.5,5,c),.3,.7),tuple(v*.75 for v in col),tuple(min(1,v*1.15) for v in col));m=n.bsdf(n.mix(n.math('MULTIPLY',k,rust*2.,True),q,(.13,.045,.018)),n.math('ADD',n.math('MULTIPLY',k,.4),rough),metal,bump=k,bs=.15,bd=.02);bsd(m).inputs['Coat Weight'].default_value=wet;bsd(m).inputs['Coat Roughness'].default_value=.08;_m[name]=m;return m
steel=paintm('steel',(.42,.43,.45),.28,.12,.9);chrome=pm('chrome',(.72,.73,.75),.10,1);dark=paintm('dark',(.035,.038,.045),.35,.3);teal=paintm('teal',(.015,.17,.19),.32,.25);cream=paintm('cream',(.62,.55,.42),.45,.2);maroon=paintm('maroon',(.24,.018,.025),.32,.3);navyp=paintm('navyp',(.012,.022,.075),.3,.2)
# ---------- the ground: wet asphalt, puddles, then sand to the mesas
def wetroad(name,tex,k,tint,pud=.5):
    n=N(name);c=n.pos();i=n.img(TX(tex),c,k);p=n.ramp(n.noise(.075,4,c,.55),pud,pud+.07);col=n.mix(p,n.mix(1,i,tint,'MULTIPLY'),n.mix(1,i,tuple(t*.45 for t in tint),'MULTIPLY'));ro=n.math('ADD',n.math('MULTIPLY',n.math('SUBTRACT',1,p),n.math('ADD',.20,n.math('MULTIPLY',bw(n,i),.5))),.02);b=n.math('MULTIPLY',i,n.math('SUBTRACT',1,p));m=n.bsdf(col,ro,bump=b,bs=.5,bd=.02);return m
road=wetroad('road','asphalt_04',1/5.,(.55,.55,.62),.47)
o=mesh('road',[(-60,-20,GL),(60,-20,GL),(60,175,GL),(-60,175,GL)],[(0,1,2,3)],road)
n=N('sand');c=n.pos();i=n.img(TX('gravelly_sand'),c,1/9.);sm=n.bsdf(n.mix(1,i,(.85,.52,.38),'MULTIPLY'),.85,bump=i,bs=.4,bd=.08)
r=np.random.default_rng(4);xs=np.concatenate([np.linspace(-1500,-62,60),np.linspace(-58,58,30),np.linspace(62,1500,60)]);ds=np.concatenate([np.linspace(-20,300,60),np.geomspace(310,1800,40)]);grid('sand',xs,ds,lambda X,D:GL-.12+np.where((np.abs(X)>58)|(D>174),vnoise(X,D,60,3)*.5+.25,0),sm)
# ---------- the lane: old alley maple, varnished, still wet
n=N('lane');c=n.pos();p=n.n('SeparateXYZ');n.l(c,p.inputs[0]);px,py=p.outputs[0],p.outputs[1];bw_=.36;ix=n.math('FLOOR',n.math('DIVIDE',px,bw_));fx=n.math('FRACT',n.math('DIVIDE',px,bw_))
wn=lambda *v:(lambda o:o.outputs[0])((lambda o:(n.l((lambda q:(n.l(v[0],q.inputs[0]),n.l(v[1],q.inputs[1]) if len(v)>1 else None,q.outputs[0])[2])(n.n('CombineXYZ')),o.inputs[0]),o)[1])(n.n('TexWhiteNoise',noise_dimensions='2D')))
LB=5.2;sh=n.math('MULTIPLY',wn(ix),LB);yy=n.math('DIVIDE',n.math('ADD',py,sh),LB);iy=n.math('FLOOR',yy);fy=n.math('FRACT',yy);tone=wn(ix,iy)
gr=n.noise(1.5,6,n.scale(c,(9,.35,1)),.6);col=n.mix(tone,(.36,.185,.075),(.60,.36,.165));col=n.mix(n.ramp(gr,.25,.75),n.mix(1,col,(.62,.58,.54),'MULTIPLY'),n.mix(1,col,(1.15,1.12,1.05),'MULTIPLY'))
seam=n.math('MAXIMUM',n.math('GREATER_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',fx,.5)),.478),n.math('GREATER_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',fy,.5)),.4985));col=n.mix(n.math('MULTIPLY',seam,.8),col,(.035,.018,.01))
wetn=n.ramp(n.noise(.16,5,n.scale(c,(1,.45,1)),.6),.40,.62);worn=n.ramp(n.noise(.5,5,c,.6),.45,.75);drop=n.n('TexVoronoi');drop.inputs['Scale'].default_value=9;n.l(c,drop.inputs['Vector']);dr=n.math('MULTIPLY',n.ramp(drop.outputs[0],.26,.16),n.ramp(py,34,8))
ro=n.math('ADD',n.math('ADD',.045,n.math('MULTIPLY',n.math('SUBTRACT',1,wetn),.13)),n.math('MULTIPLY',worn,.05));hb=n.math('ADD',n.math('MULTIPLY',seam,-1),n.math('ADD',n.math('MULTIPLY',tone,.35),n.math('MULTIPLY',dr,.5)));LM_=n.bsdf(col,ro,bump=hb,bs=.35,bd=.012);bsd(LM_).inputs['Coat Weight'].default_value=.7;bsd(LM_).inputs['Coat Roughness'].default_value=.05
q=W(LM_);q.box(0,90,GL,2*RH,220,-GL);q.done(0)
import cairocffi as CC
def decal(name,mask,col,rough=.3,e=0):
    a=(np.clip(mask,0,1)*255).astype(np.uint8);h,w=a.shape;rgba=np.empty((h,w,4),np.uint8);rgba[...,:3]=np.array([int(255*min(1,q)**.4545) for q in col[::-1]]);rgba[...,3]=a;p=OUT+name+'.png';cv2.imwrite(p,rgba);n=N(name);t=n.n('TexImage');t.image=bpy.data.images.load(p,check_existing=False);u=n.n('UVMap');n.l(u.outputs[0],t.inputs[0]);m=n.bsdf(t.outputs[0],rough,alpha=t.outputs[1]);bsd(m).inputs['Coat Weight'].default_value=.6;bsd(m).inputs['Coat Roughness'].default_value=.06;return m
def worn_(m,seed,k=.9):g=gf(np.random.default_rng(seed).standard_normal(m.shape),(3,3));g/=g.std();g2=gf(np.random.default_rng(seed+1).standard_normal(m.shape),(1,8));g2/=g2.std();return m*np.clip((g*.6+g2*.6+2.1)*1.6,0,1)*k
S_=22;Lw,Lh=int(30*S_),int(62*S_);sf=CC.ImageSurface(CC.FORMAT_ARGB32,Lw,Lh);c=CC.Context(sf);c.scale(S_,S_);c.set_source_rgba(1,1,1,1);Y0=L-3-62+62 # the last 62 m before the deck, far edge up
for i in range(-3,4):
    x=15+i*3.2;y=(L-3)-(L-24-abs(i)*2.5);c.move_to(x-1.7,y+3);c.line_to(x,y+1.6);c.line_to(x+1.7,y+3);c.line_to(x,y-3.4);c.close_path();c.fill();y=(L-3)-(L-7);c.save();c.translate(x,y);c.scale(.95,1.7);c.arc(0,0,1,0,7);c.restore();c.fill()
al=np.frombuffer(sf.get_data(),np.uint8).reshape(Lh,Lw,4)[...,3].astype(np.float32)/255;quad(TR(0,L-3-31,.006),30,62,decal('arrows',worn_(al,3),(.03,.42,.46),.4))
def flat_txt(s,w,h,fs):
    f=CC.ImageSurface(CC.FORMAT_ARGB32,w,h);c=CC.Context(f);c.set_source_rgba(1,1,1,1);c.select_font_face('DejaVu Sans',0,1);c.set_font_size(fs);e=c.text_extents(s);c.move_to(w/2-e[2]/2-e[0],h/2-e[1]/2-e[3]*0+(-e[3]-e[1])/2*0);c.show_text(s);return np.frombuffer(f.get_data(),np.uint8).reshape(h,w,4)[...,3].astype(np.float32)/255
quad(TR(0,8.5,.007),29.8,1.9,decal('foulb',worn_(np.ones((60,900),np.float32),8,.97),(.74,.62,.42),.45));quad(TR(-2.9,8.5,.012),5.4,1.6,decal('fowl',worn_(flat_txt('FOUL LINE',1000,220,165),9),(.52,.02,.02),.45))
rg_=CC.ImageSurface(CC.FORMAT_ARGB32,1200,1200);c=CC.Context(rg_);dl=DE-(L-3);c.scale(1200/(2*KX),1200/dl);c.set_source_rgba(1,1,1,1)
for ro_ in range(4):
    for k in range(ro_+1):c.new_path();c.arc((k-ro_*.5)*PS+KX,dl-(3+ro_*hh),PR*1.18,0,7);c.set_line_width(.26);c.stroke()
al=np.frombuffer(rg_.get_data(),np.uint8).reshape(1200,1200,4)[...,3].astype(np.float32)/255;quad(TR(0,L-3+dl/2,.007),2*KX,dl,decal('rings',worn_(al,5),(.50,.02,.02)))
# gutters: rolled steel troughs with a neon line down each lip
for s in(-1,1):
    a=np.linspace(math.pi,2*math.pi,12);X=[RH+.72+.70*math.cos(t) for t in a];Z=[.02+.36*math.sin(t) for t in a];dg=np.array([-20.,20,60,100,140,175]);v=[(s*x,d,z) for d in dg for x,z in zip(X,Z)];i=np.arange(len(v)).reshape(len(dg),12);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);mesh('gut',v,f,steel,True);q=W(steel);q.box(s*(RH+1.58),78,GL,.30,196,.52);q.done(.03)
    neon(Matrix.Identity(4),[(s*(RH+1.58),.27,d) for d in np.arange(-6,DE,2.)],.075,CYAN if s<0 else PINK,10.);neon(Matrix.Identity(4),[(s*(RH+.03),.06,d) for d in np.arange(-6,L-4,2.)],.035,AMB,6.)
    for d in range(4,120,14):l=area((s*(RH+1.4),d+3,.5),(s*3,d+3,0),CYAN if s<0 else PINK,34,.4,13);l.visible_camera=False;l.visible_glossy=False
# sidewalks and kerbs
sw=wetroad('walk','concrete_pavement_02',1/6.,(.62,.60,.62),.55);q=W(sw);[q.box(s*20.2,80,GL,6.0,190,.24) for s in(-1,1)];q.done(.04)
# ---------- the tee: the motel's doormat
r=np.random.default_rng(2);m=330000;Wt,Lt=1.60,1.80;x=r.uniform(-Wt/2,Wt/2,m);d=r.uniform(-Lt/2,Lt/2,m)-.25;tm=flat_txt('WELCOME',600,200,92);iu=np.clip(((x+Wt/2)/Wt*600).astype(int),0,599);iv=((.42-(d+.25))/.42*200).astype(int)-90;tx=np.where((iv>=0)&(iv<200),tm[np.clip(iv,0,199),iu],0)>.5;ed=(np.abs(x)>Wt/2-.085)&(np.abs(x)<Wt/2-.045)|(np.abs(d+.25)>Lt/2-.085)&(np.abs(d+.25)<Lt/2-.045)
a=r.uniform(0,6.28,m);h=r.uniform(.022,.034,m);w=.0018;lx,ly=r.normal(0,.006,(2,m));v=np.stack([np.stack([x-w*np.cos(a),d-w*np.sin(a),0*x+.006],1),np.stack([x+w*np.cos(a),d+w*np.sin(a),0*x+.006],1),np.stack([x+lx,d+ly,h],1)],1).reshape(-1,3);n=N('coir');at=n.n('Attribute');at.attribute_name='col';mesh('coir',v,np.arange(3*m).reshape(m,3),n.bsdf(at.outputs[0],.7),col=np.where((tx|ed)[:,None],[[.022,.018,.016]],[[.50,.31,.15]])*r.uniform(.6,1.3,m)[:,None]);q=W(pm('rubm',(.02,.02,.02),.6));q.box(0,-.25,0,Wt+.03,Lt+.03,.012);q.done(.004)
bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=.0427,location=(0,0,.034+.0427));BALL=bpy.context.object;bpy.ops.object.shade_smooth();n=N('gball');c=n.n('TexCoord').outputs['Object'];vo=n.n('TexVoronoi');vo.inputs['Scale'].default_value=165;n.l(c,vo.inputs['Vector']);BALL.data.materials.append(n.bsdf((.88,.88,.86),.2,bump=n.ramp(vo.outputs[0],0,.55),bs=.5,bd=.003))
# ---------- the pins: fibreglass giants, a neon collar in place of each stripe
prof=[(0,0),(.066,0),(.092,.03),(.128,.13),(.159,.29),(.146,.38),(.12,.46),(.082,.56),(.06,.62),(.064,.68),(.078,.76),(.084,.84),(.076,.91),(.056,.96),(.03,.99),(0,1)]
from scipy.interpolate import PchipInterpolator as PI
ys=[p[1]*PH for p in prof[1:]];pc=PI(np.array(ys),np.array([p[0]*PH for p in prof[1:]]));yy=np.concatenate([np.linspace(0,.93,60),.93+.07*np.sin(np.linspace(0,math.pi/2,20))[1:]])*PH;PF=[(0,0)]+[(float(max(0,pc(y))) if y<PH*.99 else float(.03*PH*math.sqrt(max(0,(PH-y)/(PH*.01)))),float(y)) for y in yy]
n=N('gel');tc=n.n('TexCoord').outputs['Object'];z=n.n('SeparateXYZ');n.l(tc,z.inputs[0]);z=z.outputs[2];g=n.noise(.8,6,n.scale(tc,(3,3,.35)),.65);col=n.mix(n.ramp(g,.45,.75),(.80,.77,.70),(.52,.44,.34));chip=n.math('MULTIPLY',n.ramp(n.noise(1.3,6,tc,.65),.62,.64),n.ramp(z,PH*.35,0));col=n.mix(chip,col,(.10,.06,.045));sm_=n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',z,PH*.44)),.02);col=n.mix(n.math('MULTIPLY',sm_,.7),col,(.2,.17,.14));PM=n.bsdf(col,n.math('ADD',.12,n.math('MULTIPLY',g,.2)),bump=n.math('ADD',chip,sm_),bs=-.3,bd=.03);bsd(PM).inputs['Coat Weight'].default_value=.6;bsd(PM).inputs['Coat Roughness'].default_value=.07
exec(open(HERE+'street.py').read())
# Beginner's bumpers: oil drums from the filling station, end to end up both sides
if LANE==85:
    dm=[paintm('drum%d'%i,c_,.35,.35) for i,c_ in enumerate(((.42,.03,.02),(.02,.20,.24),(.60,.50,.34),(.55,.24,.02)))];dl_=1.76;nd=int(45/dl_)
    for s_ in(-1,1):
        for i in range(nd):h=1.70;lathe((s_*(KX+.55),L-45+dl_*i+.02,.86),[(0,.05),(.78,.05),(.80,0),(.86,0),(.86,.06),(.82,.09),(.82,h*.33),(.86,h*.345),(.86,h*.355),(.82,h*.37),(.82,h*.63),(.86,h*.645),(.86,h*.655),(.82,h*.67),(.82,h-.09),(.86,h-.06),(.86,h),(.80,h),(.78,h-.05),(0,h-.05)],dm[(i*5+(1 if s_>0 else 0)+i//3)%4],32,RX(-90)@RZ(i*77))
# ---------- light: the last of the day down the street, floods on the pins
world(TEX+'qwantani_dusk_2_puresky.exr',WROT:=float(os.environ.get('WROT',-126)),(1,.95,1.0),float(os.environ.get('WS',.155)))
for s in(-1,1):spot((s*17.5,L-19,1.0),(s*2,L+9,5),(1,.80,.60),70000,62,.5);q=W(dark);q.box(s*17.5,L-19,GL,1.2,.8,1.2,s*20);q.done(.06);lathe((s*17.4,L-18.6,1.0),[(0,.22),(.5,.12),(.55,0)],tubeglow(WHT,30.),20,RZ(s*22)@RX(-78))
spot((0,L-26,15.5),(0,L+6,0),(1,.84,.68),44000,47,.8)
l=area((0,-7,4.5),(0,.5,0),(1,.70,.42),420,5,2);l.visible_camera=False;l.visible_glossy=False
wt=sc.world.node_tree;bg=[n for n in wt.nodes if n.type=='BACKGROUND'][0];src=bg.inputs[0].links[0].from_socket;tc=[n for n in wt.nodes if n.type=='TEX_COORD'][0]
sx=wt.nodes.new('ShaderNodeSeparateXYZ');wt.links.new(tc.outputs['Generated'],sx.inputs[0]);cr=wt.nodes.new('ShaderNodeValToRGB');wt.links.new(sx.outputs[2],cr.inputs[0]);cr.color_ramp.elements[0].position=0.;cr.color_ramp.elements[0].color=(2.6,.62,.16,1);cr.color_ramp.elements[1].position=.62;cr.color_ramp.elements[1].color=(.03,.05,.22,1)
for p_,c_ in((.045,(2.0,.50,.26,1)),(.11,(.85,.30,.42,1)),(.20,(.24,.17,.48,1)),(.34,(.07,.09,.34,1))):e_=cr.color_ramp.elements.new(p_);e_.color=c_
mx=wt.nodes.new('ShaderNodeMixRGB');mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1;wt.links.new(src,mx.inputs[1]);wt.links.new(cr.outputs[0],mx.inputs[2]);wt.links.new(mx.outputs[0],bg.inputs[0])
BALL.hide_render=True
for k_,i_ in(((WHT,18.),7),((WHT,20.),9),((GRN,10.),8),((RED,40.),4)):NM[k_].pass_index=i_ # what the game's shader stirs: lamps that chase, strings that twinkle, a tube that flickers, a warning light
if sys.argv[1]=='live':exec(open(HERE+'export.py').read())
else:go('neon')
