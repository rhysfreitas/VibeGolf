# ---------- the runner: a flatweave, its pattern stepped stitch by stitch
ST=.06;nx=int(2*RH/ST);nd=int(208/ST);X,D=np.meshgrid((np.arange(nx)+.5)*ST-RH,(np.arange(nd)+.5)*ST-14.);ax=np.abs(X);r_=np.random.default_rng(3)
C=lambda *q:np.array(q,np.float32);navy,sky,cream,red,must,ink=C(.018,.050,.19),C(.050,.17,.42),C(.70,.60,.42),C(.42,.030,.022),C(.62,.33,.045),C(.010,.016,.05)
im=np.empty((nd,nx,3),np.float32);im[:]=navy
def put_(m,c):im[m]=c
P=30.;dm=(D+22)%P-P/2;s_=lambda a,k:np.floor(a/k)*k # medallions down the middle, stepped
R1=s_(ax,.36)*1.15+s_(np.abs(dm),.36)
for lim,c in((11.4,sky),(10.6,navy),(8.4,must),(7.9,red),(5.6,cream),(5.0,ink),(3.4,must),(2.2,red)):put_((R1<lim)&(ax<10.4),c)
R2=s_(np.abs(ax-7.4),.3)+s_(np.abs(((D+22+P/2)%P)-P/2),.3)*.9
for lim,c in((3.1,sky),(2.3,navy),(1.3,cream),(.6,red)):put_(R2<lim,c)
dd=s_(np.abs(((D+22)%6)-3),.3)+s_(np.abs(ax-3.2),.3);put_((dd<.5)&(R1>12.4),sky)
b=RH-ax # border: mustard line, red band with a cream stepped zigzag, dark selvage
put_(b<4.6,must);put_(b<4.1,ink);put_(b<3.9,red);zz=np.abs(((D+100)%3.6)-1.8);zg=s_(1.2+zz*.95,.18);put_((np.abs(b-.45-zg)<.34)&(b<3.8),cream);put_(b<.75,must);put_(b<.4,ink)
im*=(1+.10*np.repeat(gf(r_.standard_normal(nd),14)*4,nx).reshape(nd,nx)[...,None]);im*=(1+.13*r_.standard_normal((nd,nx,1)));im=np.clip(im,0,1) # each dye lot and each stitch its own shade
srgb=lambda v:np.where(v<.0031308,v*12.92,1.055*np.power(np.maximum(v,1e-6),1/2.4)-.055);cv2.imwrite(OUT+'rug.png',(srgb(im)[:,:,::-1]*255).astype(np.uint8))
n=N('rug');u=n.n('UVMap');t=n.n('TexImage',interpolation='Closest');t.image=bpy.data.images.load(OUT+'rug.png');n.l(u.outputs[0],t.inputs[0])
p=n.n('SeparateXYZ');n.l(n.pos(),p.inputs[0]);px,py=p.outputs[0],p.outputs[1];row=n.math('FLOOR',n.math('DIVIDE',py,ST));cx=n.math('ABSOLUTE',n.math('SINE',n.math('ADD',n.math('MULTIPLY',px,math.pi/ST),0)));cy=n.math('ABSOLUTE',n.math('SINE',n.math('MULTIPLY',py,math.pi/ST)))
hgt=n.math('MULTIPLY',n.math('POWER',cx,.45),n.math('POWER',cy,.6));fz=n.noise(90,3,n.scale(n.pos(),(1,.35,1)));H_=n.math('ADD',hgt,n.math('MULTIPLY',fz,.5));lay=n.noise(.10,4,n.pos()) # wool fuzz, and the rug doesn't lie quite flat
near=n.ramp(py,60,12);col=n.mix(1,t.outputs[0],n.mix(n.math('MULTIPLY',hgt,near),(.62,.62,.62),(1.22,1.22,1.22)),'MULTIPLY');col=n.mix(.6,col,n.mix(n.ramp(n.noise(.35,5,n.pos()),.25,.75),(.72,.70,.72),(1.2,1.2,1.16)),'MULTIPLY')
RM=n.bsdf(col,.95,bump=None);b0=bsd(RM);b0.inputs['Sheen Weight'].default_value=.06;b0.inputs['Specular IOR Level'].default_value=.12;b0.inputs['Sheen Roughness'].default_value=.5
u1=n.n('Bump');u1.inputs['Distance'].default_value=.028;n.l(near,u1.inputs['Strength']);n.l(H_,u1.inputs['Height']);u2=n.n('Bump');u2.inputs['Strength'].default_value=.5;u2.inputs['Distance'].default_value=.5;n.l(lay,u2.inputs['Height']);n.l(u2.outputs[0],u1.inputs['Normal']);n.l(u1.outputs[0],b0.inputs['Normal'])
o=mesh('rug',[(-RH,-14,0),(RH,-14,0),(RH,194,0),(-RH,194,0)],[(0,1,2,3)],RM);uv=o.data.uv_layers.new(name='UVMap');uv.data.foreach_set('uv',np.array([0,1,1,1,1,0,0,0],np.float32))
q=W(pm('selv',(.10,.02,.03),.95));[q.box(s*(RH-.1),90,FL,.24,208,.29) for s in(-1,1)];q.done(.08)
# loose wool: fine hairs standing off the weave near the tee
r=np.random.default_rng(5);m=90000;x=r.uniform(-7,7,m);d=r.uniform(-4.5,16,m);a=r.uniform(0,6.28,m);ln=r.uniform(.012,.05,m);hh=r.uniform(.004,.028,m);w_=.0016;ix=np.clip(((x+RH)/ST).astype(int),0,nx-1);iy=np.clip(((d+14)/ST).astype(int),0,nd-1)
v=np.stack([np.stack([x-w_*np.sin(a),d+w_*np.cos(a),0*x],1),np.stack([x+w_*np.sin(a),d-w_*np.cos(a),0*x],1),np.stack([x+ln*np.cos(a),d+ln*np.sin(a),hh],1)],1).reshape(-1,3);n=N('fuzz');at=n.n('Attribute');at.attribute_name='col';mesh('fuzz',v,np.arange(3*m).reshape(m,3),n.bsdf(at.outputs[0],.9),col=np.clip(im[iy,ix]*1.7+.01,0,1))
# ---------- the tee: a scrap of green felt cut with pinking shears, and a foul line of masking tape
nz_=lambda v:(np.arange(v))
E=[];Wt,Lt,pk=1.55,1.75,.09
for (xa,ya),(xb,yb) in zip(((-1,-1),(1,-1),(1,1),(-1,1)),((1,-1),(1,1),(-1,1),(-1,-1))):
    k=int((abs(xb-xa)*Wt/2+abs(yb-ya)*Lt/2)/pk)
    for i in range(k):t_=i/k;j=.045 if i%2 else 0;xx=(xa+(xb-xa)*t_)*(Wt/2);yy=(ya+(yb-ya)*t_)*(Lt/2);E.append((xx*(1-j/ (Wt/2)),yy*(1-j/(Lt/2))-.25))
k=len(E);v=[(x,y,.012) for x,y in E]+[(x,y,.034) for x,y in E];n=N('felt');c=n.pos();fz=n.noise(60,5,c,.7);fl=n.noise(18,3,n.scale(c,(1,3,1)));FM=n.bsdf(n.mix(n.ramp(fz,.3,.7),(.022,.13,.030),(.055,.25,.062)),.95,bump=n.math('ADD',fz,fl),bs=.7,bd=.012);bsd(FM).inputs['Sheen Weight'].default_value=.6
o=mesh('felt',v,[tuple(range(k,2*k))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)],FM)
m=60000;x=r.uniform(-Wt/2+.05,Wt/2-.05,m);d=r.uniform(-Lt/2+.05,Lt/2-.05,m)-.25;a=r.uniform(0,6.28,m);ln=r.uniform(.006,.03,m);hh=r.uniform(.001,.012,m);w_=.0011;v=np.stack([np.stack([x-w_*np.sin(a),d+w_*np.cos(a),0*x+.034],1),np.stack([x+w_*np.sin(a),d-w_*np.cos(a),0*x+.034],1),np.stack([x+ln*np.cos(a),d+ln*np.sin(a),.034+hh],1)],1).reshape(-1,3);mesh('ffz',v,np.arange(3*m).reshape(m,3),N('ffz').bsdf((.08,.32,.085),.9))
bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=.0427,location=(0,0,.036+.0427));bo=bpy.context.object;bpy.ops.object.shade_smooth();n=N('gball');c=n.n('TexCoord').outputs['Object'];vo=n.n('TexVoronoi');vo.inputs['Scale'].default_value=165;n.l(c,vo.inputs['Vector']);bo.data.materials.append(n.bsdf((.86,.86,.84),.22,bump=n.ramp(vo.outputs[0],0,.55),bs=.5,bd=.003));BALL=bo
def strip(x0,d0,x1,d1,w,z,mat,seg=40,sd=1): # a strip of tape or felt laid over the weave
    a=Vector((x0,d0,0));b=Vector((x1,d1,0));L_=(b-a).length;M=Matrix.Translation((a+b)/2+Vector((0,0,z)))@Matrix.Rotation(math.atan2(d1-d0,x1-x0),4,'Z');rr=np.random.default_rng(sd);j=gf(rr.standard_normal((seg+1,seg+1)),2.5)*.05;return quad(M,L_,w,mat,seg,lambda X,Y:j[:X.shape[0],:X.shape[1]])
n=N('mask');c=n.pos();cr=n.noise(3,5,n.scale(c,(9,1,1)));n.bsdf(n.mix(n.ramp(cr,.35,.65),(.60,.47,.25),(.76,.64,.40)),.65,bump=cr,bs=.35,bd=.03);MT=n.m
strip(-13.9,8.4,14.1,8.6,2.0,.03,MT,60)
def wax(txt_,w,h,col,fs): # words in crayon
    im=paint(w,h,lambda c,a,b:(c.set_source_rgb(0,0,0),c.paint(),txt(c,txt_,a/2,b*.62,fs,(1,1,1),'DejaVu Sans')));m=im[...,0].astype(np.float32)/255;g=gf(np.random.default_rng(1).standard_normal((h,w)),(1.2,2.4));g/=g.std();return m*(g>-1.25)
def decal(name,mask,col,rough=.6):
    a=(np.clip(mask,0,1)*255).astype(np.uint8);h,w=a.shape;rgba=np.empty((h,w,4),np.uint8);rgba[...,:3]=np.array([int(255*q**.4545) for q in col[::-1]]);rgba[...,3]=a;p=OUT+name+'.png';cv2.imwrite(p,rgba);n=N(name);t=n.n('TexImage');t.image=bpy.data.images.load(p,check_existing=False);u=n.n('UVMap');n.l(u.outputs[0],t.inputs[0]);m=n.bsdf(t.outputs[0],rough,alpha=t.outputs[1]);return m
quad(TR(-2.9,8.52,.13),5.2,1.75,decal('foul',wax('FOUL LINE',900,200,None,150),(.50,.03,.02)))
# arrows and dots cut from cream felt, stitched down
n=N('cfelt');c=n.pos();fz=n.noise(14,5,c,.7);CF=n.bsdf(n.mix(n.ramp(fz,.3,.7),(.56,.46,.30),(.80,.70,.50)),.95,bump=fz,bs=.5,bd=.05);thr=pm('thread',(.45,.03,.02),.8)
def cut(pts,z=.13):
    k=len(pts);o=mesh('cut',[(x,y,.02) for x,y in pts]+[(x,y,z) for x,y in pts],[tuple(range(k,2*k))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)],CF);cx=sum(p[0] for p in pts)/k;cy=sum(p[1] for p in pts)/k;b=B()
    per=[(cx+(x-cx)*.80,cy+(y-cy)*.84) for x,y in pts];acc=0
    for (xa,ya),(xb,yb) in zip(per,per[1:]+per[:1]):
        l=math.hypot(xb-xa,yb-ya);s=max(1,int(l/.55))
        for i in range(s):
            if (acc:=acc+1)%2:t0,t1=(i+.15)/s,(i+.95)/s;tube(b,[(xa+(xb-xa)*t0,ya+(yb-ya)*t0,z+.02),(xa+(xb-xa)*t1,ya+(yb-ya)*t1,z+.02)],.035,.035,5)
    b.obj('st',thr,True)
for i in range(-3,4):
    x=i*3.2;y=L-24-abs(i)*2.5;rr=random.Random(i);j=lambda:rr.uniform(-.08,.08);cut([(x-1.65+j(),y-3+j()),(x+j(),y-1.7+j()),(x+1.65+j(),y-3+j()),(x+j(),y+3.2+j())]);cut([(x+math.cos(t)*(.92+j()*.5),L-7+math.sin(t)*(1.6+j()*.5)) for t in np.linspace(0,6.283,22)[:-1]])
# ---------- the deck: a sheet of plywood off the easel, rings painted by hand; building planks for rails
def deckart(c,w,h):
    import cairocffi as C
    c.set_operator(C.OPERATOR_SOURCE);c.set_source_rgba(0,0,0,0);c.paint();c.set_operator(C.OPERATOR_OVER);s=w/(2*KX);r=random.Random(5);hh=PS*math.sqrt(3)/2
    for ro in range(4):
        for k_ in range(ro+1):
            x=((k_-ro*.5)*PS+KX)*s;y=h-(3+ro*hh)*s;R_=PR*1.18*s
            for q in range(3):
                c.set_source_rgba(.62,.05,.035,.8);c.set_line_width(s*r.uniform(.22,.36));c.new_path()
                a0=r.uniform(0,6.28)
                for t in np.linspace(0,6.6,70):c.line_to(x+math.cos(a0+t)*(R_+s*.05*math.sin(t*2+q)+s*(q-1)*.06),y+math.sin(a0+t)*(R_+s*.05*math.cos(t*3+q)+s*(q-1)*.06))
                c.stroke()
            c.set_source_rgba(.62,.05,.035,.55);c.select_font_face('DejaVu Sans',0,1)
dl=DE-(L-3);wd_,hd_=1600,int(1600*dl/(2*KX));import cairocffi as CC
sf=CC.ImageSurface(CC.FORMAT_ARGB32,wd_,hd_);deckart(CC.Context(sf),wd_,hd_);al=np.frombuffer(sf.get_data(),np.uint8).reshape(hd_,wd_,4)[...,3].astype(np.float32)/255;al*=.8+.2*np.clip(gf(np.random.default_rng(2).standard_normal((hd_,wd_)),(1,5))*3+.6,0,1)
ply=tmat('oak_wood_planks',.028,(1.25,1.10,.86),.42,.12,.1,obj=False,coat=.3,vs=.02);q=W(ply);q.box(0,L-3+dl/2,.0,2*KX,dl,.10);q.done(.04);quad(TR(0,L-3+dl/2,.112),2*KX,dl,decal('rings',al,(.50,.03,.02),.4))
for s in(-1,1): # two planks a side, taped where they meet
    q=W(WM['red']);a=0
    for ln in(dl*.52,dl*.48):q.box(s*(KX+.55),L-3+a+ln/2,0,1.1,ln-.12,2.6,rnd.uniform(-.3,.3));a+=ln
    q.done(.16,3);q=W(MT);y=L-3+dl*.52;q.box(s*(KX+.55),y,.02,1.16,1.5,2.63);q.done(.05)
# ---------- the pins: turned wood, painted, chipped at the foot
prof=[(0,0),(.066,0),(.092,.03),(.128,.13),(.159,.29),(.146,.38),(.12,.46),(.082,.56),(.06,.62),(.064,.68),(.078,.76),(.084,.84),(.076,.91),(.056,.96),(.03,.99),(0,1)]
from scipy.interpolate import PchipInterpolator as PI
ys=[p[1]*PH for p in prof[1:]];ys[0]=.0;pc=PI(np.array(ys),np.array([p[0]*PH for p in prof[1:]]));yy=np.concatenate([np.linspace(0,.93,60),.93+.07*np.sin(np.linspace(0,math.pi/2,20))[1:]])*PH;PF=[(0,0)]+[(float(max(0,pc(y))) if y<PH*.99 else float(.03*PH*math.sqrt(max(0,(PH-y)/(PH*.01)))),float(y)) for y in yy]
n=N('pin');tc=n.n('TexCoord').outputs['Object'];z=n.n('SeparateXYZ');n.l(tc,z.inputs[0]);z=z.outputs[2];band=lambda a,b_:n.math('MULTIPLY',n.math('GREATER_THAN',n.math('ADD',z,n.math('MULTIPLY',n.noise(2.,2,tc),.10)),a*PH+.05),n.math('LESS_THAN',n.math('ADD',z,n.math('MULTIPLY',n.noise(2.,2,tc),.10)),b_*PH+.05))
col=n.mix(n.ramp(n.noise(.5,4,tc),.3,.7),(.76,.72,.62),(.86,.83,.75));col=n.mix(n.math('ADD',band(.598,.64),band(.662,.704),True),col,(.50,.022,.018));chip=n.math('MULTIPLY',n.ramp(n.noise(1.6,6,tc,.65),.60,.625),n.ramp(z,PH*.5,0));col=n.mix(chip,col,(.42,.26,.13));PM=n.bsdf(col,n.math('ADD',n.math('MULTIPLY',n.noise(1.2,5,tc),.18),.12),bump=n.math('MULTIPLY',chip,-1),bs=.5,bd=.05);bsd(PM).inputs['Coat Weight'].default_value=.6;bsd(PM).inputs['Coat Roughness'].default_value=.08
# Beginner's bumpers: foam noodles from the bath, end to end up both sides
if LANE==85:
    for s_ in(-1,1):
        for i in range(3):
            n=N('noodle%d%d'%(s_,i));c_=((.95,.16,.38),(.24,.68,.10),(.05,.36,.90),(.98,.42,.04))[(i+(1 if s_>0 else 0))%4];fz=n.noise(5,4,n.pos());m=n.bsdf(n.mix(n.ramp(fz,.3,.7),tuple(q*.8 for q in c_),c_),.8,bump=fz,bs=.25,bd=.05);ln=15-.3
            lathe((s_*(KX+.55),L-45+15*i+.15,.85),[(.28,0),(.80,0),(.85,.06),(.85,ln-.06),(.80,ln),(.28,ln),(.28,ln-1)],m,36,RX(-90))
