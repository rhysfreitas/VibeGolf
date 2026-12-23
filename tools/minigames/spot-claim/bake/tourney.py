# The Tournament Grounds. The king's road comes over the hill to the river; the castle stands on the scarp the river cut,
# to hold the crossing; the town grew along the road; the tournament is on the flat meadow inside the bend.
from sc import *
from sc import _m
from paths import HERE
sc=reset();sc.view_settings.look='AgX - Medium High Contrast';LITE='lite' in sys.argv
world(TEX+'kloofendal_48d_partly_cloudy_puresky.exr',215,(1,.98,.95),.62);sun(-62,31,(1,.80,.56),4.6,.7)
R=np.random.default_rng(7)
# ---------- the land: meadow, the river's bend, the scarp it cut, the hills it came from
rivp=np.array([(-900,250),(-560,262),(-360,300),(-210,352),(-60,382),(90,384),(220,352),(330,300),(470,300),(700,360),(1100,420)],float)
from scipy.interpolate import CubicSpline
s_=np.r_[0,np.cumsum(np.hypot(*np.diff(rivp,axis=0).T))];CS=CubicSpline(s_,rivp);RV=CS(np.linspace(0,s_[-1],900))
from scipy.spatial import cKDTree
KT=cKDTree(RV);tn=np.gradient(RV,axis=0);tn/=np.linalg.norm(tn,axis=1,keepdims=True)
def rd(x,d): # signed distance from the river's middle, + beyond it
    sh=np.shape(x);q=np.c_[np.ravel(x),np.ravel(d)];r,i=KT.query(q);v=q-RV[i];s=np.sign(tn[i,0]*v[:,1]-tn[i,1]*v[:,0]);return (r*s).reshape(sh)
WL=BY-2.2;HWR=40;CX,CDp=-20.,560. # the castle
def land(x,d):
    x=np.asarray(x,float);d=np.asarray(d,float);r=rd(x,d);hw=HWR
    near=BY+.0+ss(-60,-240,r)*1.5*vnoise(x,d,120,3)+.12*vnoise(x,d,18,4);near=np.where(np.hypot(x,d-MID)<175,BY,near*1.) 
    flat=ss(215,150,np.maximum(np.abs(x),np.abs(d-MID)));near=BY*flat+near*(1-flat)
    away=r-hw;w=away+10*vnoise(x,d,60,8)
    base=BY+3+ss(0,30,w)*5+ss(10,240,w)*20+ss(180,900,w)*60+vnoise(x,d,260,5)*14*ss(40,300,w)
    ce=np.hypot((x-CX)/205,(d-CDp)/112)+.085*vnoise(x,d,70,11)+.035*vnoise(x,d,22,13);sc_=.40*ss(1.24,1.15,ce)+.34*ss(1.09,1.02,ce)+.26*ss(.97,.90,ce);rock=BY+58+vnoise(x,d,40,12)*2 # the rock it stands on
    f=base*(1-sc_)+np.maximum(rock,base)*sc_
    f=np.where(r>0,f,near);bank=ss(hw-3,hw+7,np.abs(r));return WL-3+(f-WL+3)*bank
def meadow_mat():
    n=N('meadow');p=n.pos();a=n.img(TX('leafy_grass'),p,.18);b=n.img(TX('grass_path_2'),p,.09);far=n.img(TX('aerial_grass_rock'),p,.018);g=n.mix(n.ramp(n.noise(.05,6,p),.35,.65),n.mix(1,a,(1.0,1.18,.58),'MULTIPLY'),n.mix(1,b,(.82,1.12,.46),'MULTIPLY'))
    sp=n.n('SeparateXYZ');n.l(p,sp.inputs[0]);dist=n.ramp(sp.outputs[1],230,420);g=n.mix(dist,g,n.mix(n.ramp(n.noise(.02,7,p,.65),.35,.65),(.085,.175,.030),(.18,.27,.050)))
    # hay fields and hedged strips up the far hills
    v=n.n('TexVoronoi');v.inputs['Scale'].default_value=.011;n.l(p,v.inputs['Vector']);fld=n.mix(n.ramp(bw(n,v.outputs['Color']),.2,.8),(.34,.29,.085),(.10,.19,.035));n2=nz(n);g=n.mix(n.math('MULTIPLY',n.ramp(sp.outputs[1],620,760),.62),g,fld)
    # mown stripes on the field of play
    st=n.math('GREATER_THAN',n.math('SINE',n.math('MULTIPLY',sp.outputs[0],math.pi/7)),0);inb=n.math('MULTIPLY',n.math('LESS_THAN',n.math('ABSOLUTE',sp.outputs[0]),70),n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',sp.outputs[1],MID)),70))
    lawn=n.mix(1,n.mix(st,(.105,.215,.034),(.150,.285,.050)),n.mix(.6,(1,1,1),n.mix(1,a,(2.1,2.1,2.1),'MULTIPLY')),'MULTIPLY');g=n.mix(inb,g,lawn)
    wear=n.math('MULTIPLY',n.math('MULTIPLY',n.ramp(n.noise(.07,6,p),.52,.72),.62),n.math('SUBTRACT',1,inb));g=n.mix(n.math('MULTIPLY',n.math('MULTIPLY',wear,n.ramp(sp.outputs[1],250,200)),n.math('ADD',.25,n.math('MULTIPLY',n.ramp(sp.outputs[1],30,95),.75))),g,(.27,.20,.105))
    rk=n.img(TX('cliff_side'),p,.035);rk=n.mix(.55,rk,(.46,.42,.34));bd2=n.noise(1,6,n.scale(p,(.010,.010,.34)),.7);jt=n.noise(1,5,n.scale(p,(.16,.16,.020)),.65);rk=n.mix(n.ramp(jt,.56,.70),rk,n.mix(1,rk,(.42,.38,.34),'MULTIPLY'));rk=n.mix(n.ramp(bd2,.60,.68),rk,n.mix(1,rk,(.50,.45,.40),'MULTIPLY'));rk=n.mix(1,rk,n.mix(n.ramp(n.noise(1,4,n.scale(p,(.015,.015,.22)),.6),.35,.65),(.72,.66,.56),(1.38,1.32,1.18)),'MULTIPLY');g=n.mix(n.ramp(n.math('ADD',n2,n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.09,6,p),.5),.35)),.62,.78),rk,g)
    return n.bsdf(g,.95,bump=n.math('ADD',n.math('ADD',n.noise(.9,6,p),n.math('MULTIPLY',a,.4)),n.math('MULTIPLY',n.math('MULTIPLY',n.math('ADD',bd2,n.noise(.11,7,p,.7)),12),n.ramp(n2,.80,.62))),bs=.55,bd=.4)
MM=meadow_mat()
class L_: h=staticmethod(land)
polar('land',L_,MM,20,1500,560 if not LITE else 300,760 if not LITE else 420,half=60)
n=N('hills');p=n.pos();n.bsdf(n.mix(n.ramp(n.noise(.006,8,p,.68),.38,.62),(.055,.115,.030),(.16,.23,.06)),1,bump=n.noise(.03,7,p,.7),bs=1,bd=18)
grid('hills',np.linspace(-3600,3600,260),np.linspace(1380,3300,100),lambda x,d:40+(d-1380)*.16+vnoise(x,d,900,21)*70*ss(1380,1700,d),n.m)
n=N('mount');p=n.pos();zz=nz(n);s3=n.n('SeparateXYZ');n.l(p,s3.inputs[0]);rk=n.mix(n.ramp(n.noise(.004,8,p,.7),.35,.65),(.14,.145,.15),(.30,.29,.28));sn=n.math('MULTIPLY',n.ramp(n.math('ADD',s3.outputs[2],n.math('MULTIPLY',n.noise(.003,6,p),500)),1150,1450),n.ramp(zz,.50,.66));n.bsdf(n.mix(sn,rk,(.80,.83,.88)),1,bump=n.noise(.012,8,p,.7),bs=1,bd=60)
def ridge(x,d):
    a=0
    for k,(s,w) in enumerate(((2600,1),(1300,.55),(640,.30),(310,.16),(150,.09),(75,.05))):q=np.clip(1-np.abs(vnoise(x*.9+d*.2,d,s,31+k,1))*.85,0,1);a=a+w*(q if k<2 else q-.45)
    e=np.clip(a/1.62,0,1.15);return 40+e**1.7*1180*ss(4250,6300,d)*(1-.30*np.exp(-(x/1500)**2))+vnoise(x,d,900,55,5)*70*ss(4400,5200,d)
grid('mount',np.linspace(-8200,8200,620),np.linspace(4200,8600,240),ridge,n.m)
# the river
n=N('river');p=n.pos();wm=n.bsdf((.055,.135,.150),.10,bump=n.math('ADD',n.noise(.35,4,p),n.math('MULTIPLY',n.noise(1.3,3,p),.4)),bs=.22,bd=.25);wb=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];wb.inputs['Emission Color'].default_value=(.10,.27,.36,1);wb.inputs['Emission Strength'].default_value=.42;n.m.pass_index=15;mesh('river',[(-1400,160,WL),(1400,160,WL),(1400,560,WL),(-1400,560,WL)],[(0,1,2,3)],wm)
# ---------- stone and tile
ash=tmat('castle_brick_02_white',.115,(1.75,1.55,1.24),.9,.5,.12,obj=False,vs=.03,vary=.6);ashd=tmat('castle_wall_slates',.12,(1.7,1.52,1.24),.95,.6,.15,obj=False,vs=.04,vary=.6);tile=tmat('clay_roof_tiles_02',.16,(1.02,.56,.44),.85,.7,.2,vary=.5,vs=.05);slate=tmat('roof_slates_02',.16,(.78,.86,1.05),.7,.6,.15,vary=.5);dk=pm('void',(.012,.010,.010),1);wd=tmat('weathered_brown_planks',.35,(1.25,1.0,.76),.8,.35,.05,vary=.4,vs=.3);wdk=tmat('dark_wooden_planks',.35,(1.5,1.15,.85),.8,.35,.05);gold=pm('gold',(.86,.56,.14),.25,1)
CL=[(.035,.13,.46),(.80,.45,.035),(.52,.030,.022),(.035,.25,.085)];iv=(.80,.74,.60)
def cloth(nm,a,b=None,nst=0): # striped or plain cloth, light through it
    k='cl'+nm
    if k in _m:return _m[k]
    n=N(k);u=n.n('UVMap').outputs[0];x=n.n('SeparateXYZ');n.l(u,x.inputs[0]);c=a if b is None else n.mix(n.math('GREATER_THAN',n.math('FRACT',n.math('MULTIPLY',x.outputs[0],nst)),.5),a,b)
    d=n.n('BsdfPrincipled');d.inputs['Roughness'].default_value=.85;t=n.n('BsdfTranslucent');m=n.n('MixShader');m.inputs[0].default_value=.32
    for q in(d.inputs['Base Color'],t.inputs[0]):
        if hasattr(c,'is_linked'):n.l(c,q)
        else:q.default_value=(*c,1)
    n.l(d.outputs[0],m.inputs[1]);n.l(t.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);_m[k]=n.m;return n.m
def sheet(P,mat,uv=None): # a grid of points nx x ny x 3
    a,b=P.shape[:2];i=np.arange(a*b).reshape(a,b);f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);o=mesh('s',P.reshape(-1,3),f,mat,True);U=np.stack(np.meshgrid(np.linspace(0,1,a),np.linspace(0,1,b),indexing='ij'),-1).reshape(-1,2) if uv is None else uv;l=o.data.uv_layers.new(name='UVMap');l.data.foreach_set('uv',U[f.ravel()].ravel().astype(np.float32));return o
_fly={}
def banner(p,w,h,mat,ang=20,wave=1.,seed=0,long_=False): # flies from a pole at p, its top left
    mat=_fly.setdefault(mat.name,None) or _fly.__setitem__(mat.name,tag(mat,11)) or _fly[mat.name]
    r=random.Random(seed);X,Z=np.meshgrid(np.linspace(0,1,26),np.linspace(0,1,12 if not long_ else 24),indexing='ij');ph=r.uniform(0,6);A=.16*w*wave
    D=A*np.sin(X*6.5+ph+Z*1.2)*X**.7;c,s=math.cos(math.radians(ang)),math.sin(math.radians(ang));cut=.12*h*np.abs(2*Z-1)*0;x=X*w*(.95-.05*np.sin(ph))
    return sheet(np.stack([p[0]+x*c-D*s,p[1]+x*s+D*c,p[2]-Z*h-.10*w*X**1.5+.05*h*np.sin(X*5+ph)*X],-1),mat)
def flat_quad_cloth(P0,P1,P2,P3,mat,sag=0,n=18): # corners round, sagging
    U,V=np.meshgrid(np.linspace(0,1,n*3),np.linspace(0,1,n),indexing='ij');q=[np.array(p,float) for p in(P0,P1,P2,P3)];P=(1-U)[...,None]*((1-V)[...,None]*q[0]+V[...,None]*q[3])+U[...,None]*((1-V)[...,None]*q[1]+V[...,None]*q[2]);P[...,2]-=sag*4*V*(1-V)*(.7+.3*np.cos(U*3*6.283*2));return sheet(P,mat)
exec(open(HERE+'tourney_castle.py').read());exec(open(HERE+'tourney_field.py').read())
go('tourney',5,(0,1,2,3,4),None,(0,))
