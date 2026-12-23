import bpy,sys,time,math,json
from land import *
import pickle
from mathutils import Vector
t0=time.time(); W_=pickle.load(open('world.pkl','rb')); PT=W_['PT']; CAMS=json.load(open('cams.json')); xs,ys,ZM=W_['xs'][::2],W_['ys'][::2],W_['Z'][::2,::2]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; D=bpy.data
sc.render.engine='CYCLES'; cy=sc.cycles; cy.device='CPU'; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.04; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.max_bounces=2; cy.diffuse_bounces=1; cy.glossy_bounces=2; cy.transmission_bounces=0; cy.sample_clamp_indirect=3; cy.use_light_tree=True; cy.caustics_reflective=False
sc.render.use_persistent_data=True
MOON=unit([-1,-.13,.315]); KEY=unit([-.72,.62,.55])
# ---- node helpers
class NT:
    def __init__(s,nt): s.t=nt; nt.nodes.clear()
    def n(s,ty,props={},**inp):
        q=s.t.nodes.new(ty)
        for k,v in props.items(): setattr(q,k,v)
        for k,v in inp.items(): s.set(q,k,v)
        return q
    def set(s,q,k,v):
        i=q.inputs[int(k[1:])] if k[0]=='i' and k[1:].isdigit() else q.inputs[k.replace('_',' ')]
        if hasattr(v,'bl_idname') and hasattr(v,'outputs'): v=v.outputs[0]
        if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,i)
        else: i.default_value=v if not isinstance(v,tuple) or len(v)!=3 or i.type!='RGBA' else (*v,1)
    def m(s,op,a,b=0.,c=None):
        q=s.n('ShaderNodeMath',{'operation':op},i0=a,i1=b)
        if c is not None: s.set(q,'i2',c)
        return q.outputs[0]
    def mix(s,f,a,b): q=s.n('ShaderNodeMix',{'data_type':'RGBA'},i0=f,i6=a,i7=b); return q.outputs[2]
    def noise(s,co,sc_,det=4,r=.55): return s.n('ShaderNodeTexNoise',Vector=co,Scale=sc_,Detail=float(det),Roughness=r).outputs['Fac' if 'Fac' in s.t.nodes[-1].outputs else 0]
    def ramp(s,v,a,b): q=s.n('ShaderNodeMapRange',{'interpolation_type':'SMOOTHSTEP'},i0=v,i1=a,i2=b); return q.outputs[0]
FOG=(.024,.040,.082)
def finish(T,sh,name=''):
    cd=T.n('ShaderNodeCameraData'); g=T.n('ShaderNodeNewGeometry'); z=T.n('ShaderNodeSeparateXYZ',Vector=g.outputs['Position']).outputs[2]
    low=T.m('EXPONENT',T.m('DIVIDE',T.m('MAXIMUM',z,0.),-70.)); k=T.m('ADD',T.m('MULTIPLY',low,1.5),.55)
    f=T.m('SUBTRACT',1.,T.m('EXPONENT',T.m('MULTIPLY',T.m('MULTIPLY',T.m('MAXIMUM',T.m('SUBTRACT',cd.outputs['View Distance'],120.),0.),-1/7500),k)))
    lp=T.n('ShaderNodeLightPath'); f=T.m('MULTIPLY',f,lp.outputs['Is Camera Ray']); em=T.n('ShaderNodeEmission',Color=FOG,Strength=1.); mx=T.n('ShaderNodeMixShader',i0=f,i1=sh,i2=em); T.n('ShaderNodeOutputMaterial',Surface=mx)
def mat(name): m=D.materials.new(name); m.use_nodes=True; m.cycles.emission_sampling='AUTO' if name=='shard' else 'NONE'; return m,NT(m.node_tree)
def ground():
    m,T=mat('ground'); P_=T.n('ShaderNodeNewGeometry').outputs['Position']
    A=[T.n('ShaderNodeSeparateColor',Color=T.n('ShaderNodeAttribute',{'attribute_name':a}).outputs['Color']) for a in('m1','m2','m3')]
    fair,green,sand=A[0].outputs[:3]; rock,snow,dust=A[1].outputs[:3]; glow,crust,tee=A[2].outputs[:3]
    big=T.noise(P_,.012,5); mid=T.noise(P_,.09,5); fine=T.noise(P_,.9,4); vf=T.noise(P_,5.,3)
    c=T.mix(T.ramp(T.m('ADD',T.m('MULTIPLY',big,.6),T.m('MULTIPLY',mid,.45)),.45,.62),(.040,.066,.036),(.062,.036,.062)); c=T.mix(T.ramp(fine,.42,.7),c,(.105,.118,.075))
    zz=T.n('ShaderNodeSeparateXYZ',Vector=P_).outputs[2]; bd=T.noise(T.n('ShaderNodeCombineXYZ',X=T.m('MULTIPLY',mid,1.2),Y=0.,Z=T.m('ADD',T.m('MULTIPLY',zz,.55),T.m('MULTIPLY',big,3.))),1.,3); rk=T.mix(T.ramp(bd,.35,.65),(.060,.056,.056),(.185,.168,.150)); vd=T.n('ShaderNodeCameraData').outputs['View Distance']; b2_=T.noise(T.n('ShaderNodeCombineXYZ',X=T.m('MULTIPLY',big,2.),Y=T.m('MULTIPLY',mid,.6),Z=T.m('ADD',T.m('MULTIPLY',zz,.035),T.m('MULTIPLY',big,5.))),1.,5); rk=T.mix(T.ramp(vd,180.,700.),rk,T.mix(T.ramp(b2_,.38,.62),(.075,.072,.074),(.155,.145,.135))); rk=T.mix(T.ramp(fine,.52,.72),rk,(.20,.20,.175)); c=T.mix(T.m('MULTIPLY',rock,T.ramp(T.m('ADD',mid,T.m('MULTIPLY',fine,.4)),.22,.55)),c,rk); c=T.mix(dust,c,(.30,.32,.36)); c=T.mix(snow,c,(.62,.68,.80))
    cc=T.mix(T.ramp(mid,.35,.7),(.30,.31,.335),(.46,.47,.50)); vo=T.n('ShaderNodeTexVoronoi',{'feature':'F1'},Vector=P_,Scale=.13).outputs[0]; cc=T.mix(T.ramp(vo,.16,.24),(.20,.21,.24),cc); c=T.mix(crust,c,cc)
    f1=T.mix(T.ramp(vf,.3,.7),(.060,.165,.060),(.092,.225,.080)); c=T.mix(fair,c,T.mix(T.ramp(mid,.3,.7),f1,(.072,.165,.080))); c=T.mix(tee,c,(.085,.23,.10)); c=T.mix(green,c,T.mix(T.ramp(vf,.3,.7),(.17,.38,.13),(.20,.43,.155))); c=T.mix(sand,c,T.mix(T.ramp(fine,.3,.7),(.60,.63,.70),(.74,.77,.84)))
    short=T.m('MAXIMUM',T.m('MAXIMUM',fair,green),T.m('MAXIMUM',sand,tee)); bs=T.m('ADD',T.m('MULTIPLY',T.m('SUBTRACT',1.,short),.9),.08)
    hgt=T.m('ADD',T.m('MULTIPLY',T.m('MULTIPLY',rock,bd),T.m('SUBTRACT',5.,T.m('MULTIPLY',T.ramp(vd,150.,600.),4.8))),T.m('ADD',T.m('ADD',T.m('MULTIPLY',mid,2.2),T.m('MULTIPLY',fine,.55)),T.m('MULTIPLY',vf,.10))); bp=T.n('ShaderNodeBump',Strength=bs,Distance=1.,Height=hgt)
    bs_=T.n('ShaderNodeBsdfPrincipled',Base_Color=c,Roughness=.86,Normal=bp); bs_.inputs['Specular IOR Level'].default_value=.25
    vn=T.n('ShaderNodeTexVoronoi',{'feature':'DISTANCE_TO_EDGE'},Vector=P_,Scale=.22).outputs[0]
    e=T.n('ShaderNodeEmission',Color=T.mix(T.ramp(vn,.0,.35),(.50,.88,1.),(.02,.20,.70)),Strength=T.m('MULTIPLY',T.m('SUBTRACT',1.25,T.ramp(vn,0.,.5)),1.35)); finish(T,T.n('ShaderNodeMixShader',i0=glow,i1=bs_,i2=e)); return m
def moonrock():
    m,T=mat('shard'); P_=T.n('ShaderNodeTexCoord').outputs['Object']; a=T.n('ShaderNodeSeparateColor',Color=T.n('ShaderNodeAttribute',{'attribute_name':'m'}).outputs['Color']); inn,dep,siz=a.outputs[:3]
    sc_=T.n('ShaderNodeVectorMath',{'operation':'SCALE'},Vector=P_); T.set(sc_,'i3' if len(sc_.inputs)>3 else 'Scale',siz); Q_=sc_.outputs[0]
    n=T.noise(Q_,5.,8,.62); n2=T.noise(Q_,22.,6,.6); v=T.n('ShaderNodeTexVoronoi',{'feature':'F1'},Vector=Q_,Scale=9.).outputs[0]; v2=T.n('ShaderNodeTexVoronoi',{'feature':'F1'},Vector=Q_,Scale=26.).outputs[0]
    pit=T.m('ADD',T.ramp(v,.10,.26),T.m('MULTIPLY',T.ramp(v2,.12,.3),.45)); col=T.mix(T.ramp(n,.35,.68),(.25,.26,.29),(.56,.57,.61)); col=T.mix(T.ramp(pit,.2,1.3),T.mix(.5,col,(.12,.125,.15)),col)
    bp=T.n('ShaderNodeBump',Strength=.75,Distance=3.,Height=T.m('ADD',T.m('MULTIPLY',pit,.8),T.m('ADD',T.m('MULTIPLY',n,1.3),T.m('MULTIPLY',n2,.5)))); o=T.n('ShaderNodeBsdfPrincipled',Base_Color=col,Roughness=.9,Normal=bp)
    # crystal: long broken facets, deep blue in the body, white where it is thin
    wn=T.n('ShaderNodeTexNoise',Vector=Q_,Scale=2.2,Detail=4.); wq=T.n('ShaderNodeVectorMath',{'operation':'MULTIPLY_ADD'},i0=wn.outputs['Color'],i1=(.30,.16,.16),i2=Q_)
    def facet(scl,k):
        mp=T.n('ShaderNodeMapping',Vector=wq); mp.inputs['Scale'].default_value=scl; mp.inputs['Rotation'].default_value=(0,0,.22*k); vc=T.n('ShaderNodeTexVoronoi',{'feature':'F1'},Vector=mp,Scale=1.); c3=T.n('ShaderNodeVectorMath',{'operation':'SUBTRACT'},i0=vc.outputs['Color'],i1=(.5,.5,.5)); h=T.n('ShaderNodeVectorMath',{'operation':'DOT_PRODUCT'},i0=c3,i1=T.n('ShaderNodeVectorMath',{'operation':'SUBTRACT'},i0=mp,i1=vc.outputs['Position'])).outputs[1]; return h,T.n('ShaderNodeSeparateColor',Color=vc.outputs['Color']).outputs[0]
    h1,c1=facet((2.6,8.,8.),1); h2,c2_=facet((7.,21.,21.),-1); cl=T.noise(Q_,1.7,5); vein=T.m('ABSOLUTE',T.m('SUBTRACT',T.noise(wq,3.1,7,.6),.5)); vein=T.m('POWER',T.m('SUBTRACT',1.,T.ramp(vein,0.,.016)),2.)
    st=T.m('ADD',T.m('MULTIPLY',T.m('POWER',c1,2.2),.42),T.m('MULTIPLY',T.m('POWER',c2_,2.),.26)); st=T.m('ADD',T.m('MULTIPLY',st,T.m('ADD',.35,T.m('MULTIPLY',T.ramp(cl,.38,.66),1.1))),T.m('MULTIPLY',vein,.22)); st=T.m('MULTIPLY',T.m('ADD',st,.05),T.m('ADD',.25,T.m('MULTIPLY',T.m('POWER',dep,1.6),1.9)))
    ec=T.mix(T.ramp(st,.02,.85),(.02,.17,.62),(.62,.92,1.)); b2=T.n('ShaderNodeBump',Strength=1.,Distance=6.,Height=T.m('ADD',T.m('MULTIPLY',h1,1.6),T.m('MULTIPLY',h2,.7))); i_=T.n('ShaderNodeBsdfPrincipled',Base_Color=(.22,.38,.56),Roughness=.24,Normal=b2,Emission_Color=ec,Emission_Strength=T.m('MULTIPLY',st,1.75))
    finish(T,T.n('ShaderNodeMixShader',i0=T.ramp(T.m('ADD',inn,T.m('MULTIPLY',T.m('SUBTRACT',n2,.5),.35)),.4,.6),i1=o,i2=i_)); return m
def simple(name,col,rough=.8,spec=.3,em=None,es=0,bump=None):
    m,T=mat(name); P_=T.n('ShaderNodeNewGeometry').outputs['Position']; b=T.n('ShaderNodeBsdfPrincipled',Base_Color=col,Roughness=rough); b.inputs['Specular IOR Level'].default_value=spec
    if em: T.set(b,'Emission Color',em); T.set(b,'Emission Strength',es)
    if bump: h=T.m('ADD',T.noise(P_,bump[0],3),T.m('MULTIPLY',T.noise(P_,bump[0]*.2,2),2.)); T.set(b,'Normal',T.n('ShaderNodeBump',Strength=bump[1],Distance=bump[2],Height=h))
    finish(T,b); return m
def mesh(name,V,F,mt,attrs={},smooth=True):
    V=np.asarray(V,'f4');F=np.asarray(F,'i4'); me=D.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); k=F.shape[1]; me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,k,dtype='i4'))
    me.polygons.foreach_set('use_smooth',np.full(len(F),smooth))
    for a,c in attrs.items():
        c=np.asarray(c,'f4'); c=np.c_[c,np.ones(len(c),'f4')] if c.shape[1]==3 else c; at=me.color_attributes.new(a,'BYTE_COLOR','POINT'); at.data.foreach_set('color',np.clip(c,0,1).astype('f4').ravel())
    me.update(); me.materials.append(mt); o=D.objects.new(name,me); sc.collection.objects.link(o); return o
def gridf(ny,nx,keep=None):
    i=np.arange(ny*nx).reshape(ny,nx); F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1); F=F.reshape(-1,4) if keep is None else F[keep]; return F
def compact(V,F,att):
    u,inv=np.unique(F,return_inverse=True); return V[u],inv.reshape(F.shape),{k:v[u] for k,v in att.items()}
MG,MS=ground(),moonrock(); MR=MS.copy(); MR.cycles.emission_sampling='NONE'; MS.cycles.emission_sampling='FRONT'; MW=simple('water',(.004,.010,.020),.035,.5,bump=(.35,.10,.10))
def attrs(X,Y,Z,st,p=None):
    gy,gx=np.gradient(Z,st); sl=np.hypot(gx,gy); nz=fbm(X,Y,60,4,2); rock=S((sl-.42+.18*nz)/.3); snow=S((Z-330+70*fbm(X,Y,180,4,1))/90)*(1-S((sl-.75)/.4)); snow=np.maximum(snow,S((Z-250+60*nz)/60)*S((-gx*0+fbm(X,Y,45,3,4)-.35)/.2)*.8)
    dust=np.zeros_like(Z)
    if p is None or 1:
        dd,_=FT.query(np.c_[X.ravel(),Y.ravel()],distance_upper_bound=260); dd=np.where(np.isfinite(dd),dd,400).reshape(Z.shape); dust=.55*S((nz-.05)/.3)*S((sl-.25)/.3)*S((210-dd)/90)*(X>-1250)
    ck=crackd(X,Y); glow=S((-ck-.1)/3.2); z=np.zeros_like(Z)
    f=lambda d,w=1.: S(.5-d/w)
    if p is not None:
        gr=f(p['gs']); sa=f(p['bs'],1.2); te=f(p['tb'],.6); col=f(p['gs']-2.2)*(1-gr); fa=np.maximum(f(p['fs']),col)*(1-gr)*(1-sa); cr=p['ov'].astype(float)*(1-np.maximum(np.maximum(fa,gr),sa)); 
        if p['h'] in(3,8): cr=gaussian_filter(cr,.6)
        k=1-np.maximum.reduce([fa,gr,sa,te]); m1=(fa,gr*(1-sa),sa); m3=(glow,cr if p['h'] in(3,8) else z,te); rock=rock*k*(1-cr);dust=dust*k*(1-cr)
    else: m1=(z,z,z); m3=(glow,z,z)
    return {n:np.stack([q.ravel() for q in a],1) for n,a in(('m1',m1),('m2',(rock,snow*(1-m1[0]),dust)),('m3',m3))}
# main land
X,Y=np.meshgrid(xs,ys); keep=np.ones((len(ys)-1,len(xs)-1),bool); cxm=(xs[:-1]+xs[1:])/2; cym=(ys[:-1]+ys[1:])/2
for p in PT.values(): keep&=~((cxm>p['x0']+3)&(cxm<p['x0']+p['nx']-5))[None]|~((cym>p['y0']+3)&(cym<p['y0']+p['ny']-5))[:,None]
A=attrs(X,Y,ZM.astype(float),5.); V=np.c_[X.ravel(),Y.ravel(),ZM.ravel()]; mesh('land',*(lambda q:(q[0],q[1],MG,q[2]))(compact(V,gridf(len(ys),len(xs),keep),A)))
# far country
fx=np.arange(-14000,14001,70.); FX,FY=np.meshgrid(fx,fx); FZ=base(FX,FY); FZ=np.where(FX<-1500,np.minimum(FZ,900)-S((-1500-FX)/500)*30*(np.abs(FY)<1500),FZ)
d=np.hypot(FX+9500,FY)
FZ=FZ+S((-7500-FX)/3500)*(260+330*ridg(FX,FY,1500,5,3)); FZ=FZ*1.0; ck=(fx[:-1]+35); inn=((ck>-2100+75)&(ck<2300-75))[None]&((ck>-1700+75)&(ck<1700-75))[:,None]
FZ=FZ-np.where((FX>-2100)&(FX<2300)&(np.abs(FY)<1700),4,0); A=attrs(FX,FY,FZ,70.); mesh('far',*(lambda q:(q[0],q[1],MG,q[2]))(compact(np.c_[FX.ravel(),FY.ravel(),FZ.ravel()],gridf(len(fx),len(fx),~inn),A)))
print('land',time.time()-t0,flush=True)
for p in PT.values(): p['mn']=np.where(p['ov'],-5,np.minimum.reduce([p['fs'],p['gs'],p['bs'],p['tb'],p['ck']+4])).astype('f4')
def own(h,p):
    k=np.ones(p['Z'].shape,bool)
    for o,q in PT.items():
        if o==h: continue
        i=(p['x0']-q['x0'])+np.arange(p['nx']); j=(p['y0']-q['y0'])+np.arange(p['ny']); I=(i>=2)&(i<q['nx']-3); J=(j>=2)&(j<q['ny']-3)
        if I.any() and J.any(): a=p['mn'][np.ix_(J,I)]; b=q['mn'][np.ix_(j[J].astype(int),i[I].astype(int))]; k[np.ix_(J,I)]&=(a<b)|((a==b)&(h<o))
    return k
for h,p in PT.items():
    Z=p['Z'];V=np.c_[p['X'].ravel(),p['Y'].ravel(),Z.ravel()]; A=attrs(p['X'],p['Y'],Z,p['st'],p); ov=p['ov']; q4=lambda a:(a[:-1,:-1],a[:-1,1:],a[1:,1:],a[1:,:-1]); z4=np.stack(q4(Z)); o4=np.stack(q4(ov.astype(int))).sum(0); jump=z4.max(0)-z4.min(0)
    kw=np.stack(q4(own(h,p).astype(int))).sum(0)>0
    if not ov.any(): mesh(f'h{h}',*(lambda q:(q[0],q[1],MG,q[2]))(compact(V,gridf(p['ny'],p['nx'],kw),A))); continue
    k0=kw&((o4==0)|((o4<4)&(jump<1.3))); mesh(f'h{h}a',*(lambda q:(q[0],q[1],MG,q[2]))(compact(V,gridf(p['ny'],p['nx'],k0),A)))
    if h==2: tz_=topz('dish',p['X'],p['Y'])[0]; k1=(o4==4)&(np.stack(q4(Z-tz_)).max(0)>.06)
    else: k1=o4==4
    mesh(f'h{h}b',*(lambda q:(q[0],q[1],MG,q[2]))(compact(V,gridf(p['ny'],p['nx'],k1),A)))
    if h in(3,8): # the sheet's own edge, 4 m down to the slab
        e=k1; i=np.arange(Z.size).reshape(Z.shape); E=[]
        pad=np.pad(e,1); 
        for dy,dx,a,b in((-1,0,(0,0),(0,1)),(1,0,(1,1),(1,0)),(0,-1,(1,0),(0,0)),(0,1,(0,1),(1,1))):
            m=e&~pad[1+dy:pad.shape[0]-1+dy,1+dx:pad.shape[1]-1+dx]; jj,ii=np.nonzero(m); E.append(np.c_[i[jj+a[0],ii+a[1]],i[jj+b[0],ii+b[1]]])
        E=np.concatenate(E); T_=V[E.ravel()]; B_=T_-[0,0,4.5]; n=len(T_); VV=np.r_[T_,B_]; F=np.c_[np.arange(0,n,2),np.arange(1,n,2),np.arange(1,n,2)+n,np.arange(0,n,2)+n]; Q_=np.tile([0,1.,0],(2*n,1)); O_=np.zeros((2*n,3)); mesh('crustedge',VV,F,MG,{'m1':O_,'m2':O_,'m3':Q_})
    U=base(p['X'],p['Y']); kk=np.stack(q4((__import__('scipy.ndimage').ndimage.binary_dilation(ov,iterations=5)).astype(int))).sum(0)==4; q=compact(np.c_[p['X'].ravel(),p['Y'].ravel(),U.ravel()-.25],gridf(p['ny'],p['nx'],kk),attrs(p['X'],p['Y'],U,1.)); mesh(f'h{h}u',q[0],q[1],MG,q[2])
print('holes',time.time()-t0,flush=True)
# water
F0=np.array([[0,1,2,3]]); mesh('lake',[(-14000,-14000,0),(-1175,-14000,0),(-1175,14000,0),(-14000,14000,0)],F0,MW)
def wat(cx,cy,R,lvl,fn):
    a=np.arange(-R,R+1,3.);WX,WY=np.meshgrid(cx+a,cy+a);k=fn(WX,WY);kk=k[:-1,:-1]&k[1:,1:]; q=compact(np.c_[WX.ravel(),WY.ravel(),np.full(WX.size,lvl)],gridf(len(a),len(a),kk),{}); mesh('w',q[0],q[1],MW)
for c in CR:
    if c[7]: wat(c[0],c[1],max(c[2],c[3])*1.25,float(z0(c[0]))-c[7],lambda x,y:ell(x,y,*c[:5])<1.04)
wat(P6[0],P6[1],60,F6-1.2,lambda x,y:ell(x,y,*P6,.14,2)<1.23)
wat(POND[0],POND[1],125,2.6,lambda x,y:ell(x,y,*POND,.13,1)<1.28)
# the shards
def shmesh(sh,i):
    size=sh['B'].max(); big=size>45; named=sh['name'] in('leanto','turtle','shell','crust','dish','eye','keel','keel','keel','keel','keel','gate','blade'); nt=720 if named else 360 if big else 180; nr=int(np.clip(size*(1.1 if named else .5),14,150)); st=720//nt; th=np.arange(nt)*2*np.pi/nt; B=sh['B'][::st]; Hh=sh['H'][::st]; g=np.random.default_rng(900+i); u_=np.linspace(0,1,nr)
    if sh['H'].max()==0: u_[0]=.002
    r=Hh+(B-Hh)*u_[:,None]; U=r*np.cos(th); Vv=r*np.sin(th); q=(sh['seed']*13.7,sh['seed']*5.1); sz=size
    out=np.full(U.shape,sh['R'])+sz*.012*fbm(U+1000+q[0]*50,Vv+1000,sz*.5,5,1); 
    for _ in range(70 if big else 14):
        rr=sz*.035*g.pareto(1.6)+sz*.018; rr=min(rr,sz*.26); a,b=g.uniform(-sz,sz,2); d=np.hypot(U-a,Vv-b)/rr; out+=rr*np.where(d<1,.20*(d*d-1),0)+rr*.09*np.exp(-((d-1.02)/.17)**2)
    f=fbm(U*1.+3000,Vv*3+3000,sz*.35,5,3); inn_=np.full(U.shape,sh['R']-sh['t'])+sz*.02*f
    out=np.maximum(out,sh['R']-sh['t']*.5)
    if sh['name']=='dish': inn_=np.full(U.shape,sh['R']-sh['t'])-.05+.0*f; out=np.minimum(out,sh['R']+1)
    if sh['name'] in('crust','turtle'): out=out*0+sh['R']-(3.2 if sh['name']=='crust' else 2.2)
    nw=9 if big else 5; k=np.linspace(0,1,nw+2)[1:-1,None]
    wall=lambda E,sg:(out[-1 if sg>0 else 0]*(1-k)+inn_[-1 if sg>0 else 0]*k, E+sg*sh['t']*(.30*np.interp(k,[0,.35,.7,1],[.05,.35,.1,0])*1+.22*n1(np.cos(th)[None]*size/11+k*5+q[1],np.sin(th)[None]*size/11+k*3+q[0],1.,i)))
    RR=[out]; RA=[r]; IN=[np.zeros(U.shape)]; DP=[np.zeros(U.shape)]
    wr,wa=wall(B,1); RR+=[wr,inn_[::-1]]; RA+=[wa,r[::-1]]; IN+=[np.interp(k,[0,.12,.2,1],[0,.3,1,1])*np.ones((1,nt)),np.ones(U.shape)]; DP+=[.9+0*wr,(.34+.62*S((u_[::-1,None]-.45)/.55)+.18*fbm(U[::-1]+500,Vv[::-1],sz*.6,3,2))*np.ones(U.shape)]
    if sh['H'].max()>0: hr,ha=wall(Hh,-1); RR.append(hr[::-1]);RA.append(ha[::-1]);IN.append(np.ones(hr.shape));DP.append(1.1+0*hr)
    RR=np.concatenate(RR);RA=np.concatenate(RA);IN=np.concatenate(IN);DP=np.concatenate(DP); u=RA*np.cos(th)/sh['R'];v=RA*np.sin(th)/sh['R']; dr=sh['n']+np.tan(u)[...,None]*sh['a']+np.tan(v)[...,None]*sh['b']; dr/=np.linalg.norm(dr,axis=-1)[...,None]; Pp=sh['c']-sh['R']*sh['n']+RR[...,None]*dr
    m=len(RR); idx=np.arange(m*nt).reshape(m,nt); nx=np.roll(idx,-1,1); rows=np.arange(m-1); F=np.stack([idx[rows],idx[rows+1],nx[rows+1],nx[rows]],-1).reshape(-1,4)
    if sh['H'].max()>0: F=np.r_[F,np.stack([idx[-1],idx[0],nx[0],nx[-1]],-1)]
    if sh['name']=='dish': DP=DP*.75
    L_=Pp-sh['c']; loc=np.stack([L_@sh['a'],L_@sh['b'],L_@sh['n']],-1).reshape(-1,3); o=mesh('sh_'+sh['name'],loc,F,MS,{'m':np.stack([IN.ravel(),DP.ravel(),np.full(IN.size,1/size)],1)}); M=np.eye(4); M[:3,0]=sh['a'];M[:3,1]=sh['b'];M[:3,2]=sh['n'];M[:3,3]=sh['c']; o.matrix_world=__import__('mathutils').Matrix(M.tolist()); return o
for i,s in enumerate(SH): shmesh(s,i)
print('shards',time.time()-t0,flush=True)
# rubble: small pieces round the big ones
g=np.random.default_rng(4); rub=[]
for k in range(4):
    v=g.normal(size=(60,3)); v/=np.linalg.norm(v,axis=1)[:,None]; v*=[1,.55,.4]; from scipy.spatial import ConvexHull as CH; hh=CH(v[:22]); f=hh.simplices; vv=v[:22]; me=D.meshes.new('rub'); me.from_pydata(vv.tolist(),[],f.tolist()); at=me.color_attributes.new('m','FLOAT_COLOR','POINT'); at.data.foreach_set('color',np.c_[(vv[:,0]>.25).astype('f4'),np.full(22,.8),np.full(22,.8),np.ones(22)].astype('f4').ravel()); me.materials.append(MR); rub.append(me)
def okxy(x,y,m):
    for p in PT.values():
        if p['x0']<x<p['x0']+p['nx']-1 and p['y0']<y<p['y0']+p['ny']-1:
            j,i=int(y-p['y0']),int(x-p['x0']); v=min(p['fs'][j,i],p['gs'][j,i],p['bs'][j,i],p['tb'][j,i]); 
            if v<m or p['ov'][j,i]: return None
            return p['Z'][j,i]
    return gz(x,y)
for s in SH:
    n=int(np.clip(s['B'].max()*.5,6,60))
    for _ in range(n):
        a=g.uniform(0,6.28); d=s['B'].max()*g.uniform(.3,1.5); x,y=s['c'][0]+np.cos(a)*d,s['c'][1]+np.sin(a)*d; z=okxy(x,y,7)
        if z is None or z<.3: continue
        o=D.objects.new('r',rub[g.integers(4)]); r=min(.5*g.pareto(1.7)+.5,s['B'].max()*.09); o.location=(x,y,z+r*.15); o.scale=(r,r,r); o.rotation_euler=g.uniform(0,6.28,3); sc.collection.objects.link(o)
GR,T=mat('granite'); P_=T.n('ShaderNodeNewGeometry').outputs['Position']; a_=T.noise(P_,.35,6); b_=T.noise(P_,2.2,5); c_=T.mix(T.ramp(a_,.35,.65),(.075,.070,.068),(.20,.185,.165)); c_=T.mix(T.ramp(b_,.55,.7),c_,(.25,.26,.21)); q_=T.n('ShaderNodeBsdfPrincipled',Base_Color=c_,Roughness=.92,Normal=T.n('ShaderNodeBump',Strength=.8,Distance=1.,Height=T.m('ADD',T.m('MULTIPLY',a_,1.5),T.m('MULTIPLY',b_,.5)))); finish(T,q_)
bld=[]
for k in range(6):
    v=g.normal(size=(46,3)); v/=np.linalg.norm(v,axis=1)[:,None]; v=np.sign(v)*np.abs(v)**.72; v*=[1,g.uniform(.6,.9),g.uniform(.45,.75)]; hh=CH(v); me=D.meshes.new('bld'); me.from_pydata(v.tolist(),[],hh.simplices.tolist()); me.materials.append(GR); bld.append(me)
def boulder(x,y,r,up=.1):
    z=okxy(x,y,r+3)
    if z is None or z<-2: return
    if min(np.hypot(x-a,y-b) for a,b in CAMS)<r+9: return
    for h in HL:
        T_,d,q,LL=fr(h); s_=(x-T_[0])*d[0]+(y-T_[1])*d[1]; l=(x-T_[0])*q[0]+(y-T_[1])*q[1]
        if -25<s_<LL and abs(l)<r+16: return
    o=D.objects.new('b',bld[g.integers(6)]); o.location=(x,y,z+r*up); o.scale=(r,r*g.uniform(.8,1.1),r*g.uniform(.8,1.2)); o.rotation_euler=(g.normal()*.25,g.normal()*.25,g.uniform(0,6.28)); sc.collection.objects.link(o)
for _ in range(130): # outcrops: a few big stones and what fell off them
    cx,cy_=g.uniform(-1250,1850),g.uniform(-900,950); R0=g.uniform(3,13)
    for k in range(int(g.uniform(4,15))): boulder(cx+g.normal()*R0*1.5,cy_+g.normal()*R0*1.3,R0*g.uniform(.12,1)**1.3)
for q in range(150,540,7): # rockfall at the foot of the Long Ledge and under its lip
    i_=int(q/3); 
    for l,rr0 in((-27.5,2.2),(47,4.5),(54,3.)):
        if l<0 and g.random()<.35: continue
        p_=T4[i_]+N4[i_]*(l+g.normal()*2.2); boulder(p_[0],p_[1],rr0*g.uniform(.25,1))
for cx,cy_,R0 in((-352,455,9),(-360,400,7),(-430,475,6),(1690,740,11),(1610,850,10),(1560,700,8),(-880,470,10),(-890,360,8),(-560,560,7),(-1010,300,8),(-900,230,9),(-70,-500,9),(-10,-370,8),(980,300,9),(840,290,8),(1140,480,9),(1010,500,8),(1130,390,10)):
    for k in range(13): boulder(cx+g.normal()*R0*1.5,cy_+g.normal()*R0*1.3,R0*g.uniform(.15,1)**1.2)
# pines, leaning from the blast
def pine(seed,snap=False):
    g=np.random.default_rng(seed); V=[];F=[]; 
    def tube(p,q,r1,r2,n=6):
        b=len(V); p=np.array(p,float);q=np.array(q,float)
        for c,r in((p,r1),(q,r2)):
            for k in range(n): a=6.283*k/n; V.append(c+[r*np.cos(a),r*np.sin(a),0])
        for k in range(n): F.append((b+k,b+(k+1)%n,b+n+(k+1)%n,b+n+k))
    hh=.45 if snap else 1; tube((0,0,-.05),(0,0,hh),.018,.004 if not snap else .012)
    if not snap:
        z=.14
        while z<.985:
            R=.20*(1-z)**.75*g.uniform(.75,1.15)+.012; n=int(20+22*(1-z)); a0=g.uniform(0,6)
            for k in range(n):
                if g.random()<.2: continue
                a=a0+6.283*k/n+g.uniform(-.2,.2); r=R*g.uniform(.45,1.2); dz=-r*g.uniform(.25,.55); w=r*.13+.002; c,s=np.cos(a),np.sin(a); b=len(V)
                V.extend([np.array([0,0,z+.012]),np.array([c*r*.55-s*w,s*r*.55+c*w,z+dz*.5-.012]),np.array([c*r,s*r,z+dz]),np.array([c*r*.55+s*w,s*r*.55-c*w,z+dz*.5-.012]),np.array([c*r*.6,s*r*.6,z+dz*.35+.022])]); F.extend([(b,b+1,b+4,b),(b+1,b+2,b+4,b+1),(b+2,b+3,b+4,b+2),(b+3,b,b+4,b+3)])
            z+=.017+.008*(1-z)
    me=D.meshes.new('pine'); me.from_pydata([tuple(v) for v in V],[],[tuple(dict.fromkeys(f)) for f in F]); return me
MP=simple('pine',(.034,.070,.044),.9,.15); MB=simple('bark',(.09,.085,.085),.9,.1); PM=[pine(i) for i in range(6)]; [m.materials.append(MP) for m in PM]; SN=[pine(20+i,True) for i in range(2)]; [m.materials.append(MB) for m in SN]
cl=[(g.uniform(-1250,1900),g.choice([-1,1])*g.uniform(560,1250)) for _ in range(95)]+[(1500,850),(1390,770),(1330,590),(1180,650),(1010,420),(985,170),(690,250),(860,-250),(640,-160),(330,-300),(20,-520),(-60,-370),(-170,-540),(-260,-260),(-640,-190),(-660,30),(-700,180),(-560,150),(-330,480),(-560,610),(-760,540),(-880,330),(-940,60),(-900,-40),(-960,-240),(-1060,-330),(-860,440),(1450,560),(1560,640),(940,560)]
npn=0; sp=np.array([[s['c'][0],s['c'][1],s['B'].max()*.5] for s in SH])
for cx,cy_ in cl:
    for _ in range(int(g.uniform(10,46))):
        x,y=cx+g.normal()*38,cy_+g.normal()*30; z=okxy(x,y,11)
        if z is None or z<2 or z>260 or crackd(np.array([x]),np.array([y]))[0]<5 or water(np.array([x]),np.array([y]))[0]>z-1 or (np.hypot(sp[:,0]-x,sp[:,1]-y)<sp[:,2]*.5).any(): continue
        if min(np.hypot(x-t[0],y-t[1]) for p in PT.values() for t in p['tees'])<14: continue
        bad=any(np.hypot(x-a,y-b)<45 for a,b in CAMS)
        for h in HL:
            T,d,r,LL=fr(h); s=(x-T[0])*d[0]+(y-T[1])*d[1]; l=(x-T[0])*r[0]+(y-T[1])*r[1]
            if -40<s<LL+10 and abs(l)<(24 if s<130 else 34): bad=True
        if bad: continue
        q,i=FT.query([x,y]); aw=np.array([x,y])-FC[i]; aw/=np.hypot(*aw)+1e-6; ln=g.uniform(.03,.13)*np.exp(-q/700)+g.uniform(0,.03); snap=g.random()<.16*np.exp(-q/500)+.03; hgt=g.uniform(13,27); o=D.objects.new('p',(SN if snap else PM)[g.integers(2 if snap else 6)]); o.scale=(hgt*1.05,hgt*1.05,hgt); o.location=(x,y,z-.3); o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector((aw[0]*ln,aw[1]*ln,1)).to_track_quat('Z','Y')@__import__('mathutils').Quaternion((0,0,1),g.uniform(0,6)); sc.collection.objects.link(o); npn+=1
print('pines',npn,time.time()-t0,flush=True)
import resource; RS=lambda n:print(n,resource.getrusage(resource.RUSAGE_SELF).ru_maxrss//1024,'MB',flush=True); RS('pines')
# the observatory: a broken stone drum and half a dome
ST=simple('stone',(.20,.20,.21),.9,.2,bump=(1.2,.6,.3)); BZ=simple('bronze',(.10,.12,.11),.45,.5); ob=(-452,532); oz=gz(*ob)-.5; V=[];F=[]
def ring(cx,cy,R,t,hf,n=72,z=0):
    b=len(V)
    for k in range(n):
        a=6.2832*k/n; h=hf(a)
        for r,zz in((R,-3),(R,h),(R-t,h),(R-t,-3)): V.append((cx+r*np.cos(a),cy+r*np.sin(a),oz+z+zz))
    for k in range(n):
        for j in range(4): p,q=b+4*k,b+4*((k+1)%n); F.append((p+j,q+j,q+(j+1)%4,p+(j+1)%4))
ring(*ob,11,1.2,lambda a:9.5-(4.5*S((np.cos(a+2.2)-.2)/.5))+.5*np.sin(9*a)); ring(ob[0]-21,ob[1]-7,5,.8,lambda a:4+2.5*np.sin(3*a+1)); mesh('obs',V,F,ST,smooth=False); V=[];F=[]
na,ne=40,14
for r_ in(10.8,10.2):
    for j in range(ne+1):
        for i in range(na+1): a=-2.6+3.7*i/na; e=1.5708*j/ne; V.append((ob[0]+r_*np.cos(a)*np.cos(e),ob[1]+r_*np.sin(a)*np.cos(e),oz+9+r_*np.sin(e)))
for s in range(2):
    for j in range(ne):
        for i in range(na):
            if (i>30 and j>6) or(i<5 and j>9): continue
            b=s*(ne+1)*(na+1)+j*(na+1)+i; F.append((b,b+1,b+na+2,b+na+1))
mesh('dome',V,F,BZ); 
def cyl(p,q,r,mt,n=14):
    p,q=np.array(p,float),np.array(q,float); a=unit(q-p); b=unit(np.cross(a,[.3,.2,.9])); c=np.cross(a,b); V=[tuple(o+r*(np.cos(t)*b+np.sin(t)*c)) for o in(p,q) for t in np.arange(n)*2*np.pi/n]; mesh('cyl',V,[(k,(k+1)%n,n+(k+1)%n,n+k) for k in range(n)],mt)
cyl((ob[0]+2,ob[1],oz+7),(ob[0]-13,ob[1]-2,oz+16),1.3,BZ)
RS('obs')
# flags
MF=simple('flag',(.9,.12,.05),.6,.2,(1.,.16,.05),1.1); MPn=simple('pole',(.8,.8,.8),.5,.3,(1,1,1),.25)
for h,p in PT.items():
    x,y,z=p['pin'][:3]; cyl((x,y,z),(x,y,z+3.4),.045,MPn,6); mesh('fl',[(x,y,z+3.4),(x,y,z+2.5),(x+.25,y+1.35,z+2.95)],[(0,1,2)],MF)
# heather and grass near the cameras is added per picture (tufts)
import gc; del A,V,X,Y,FX,FY,FZ,ZM; W_['Z']=None; [p.pop(k,None) for p in PT.values() for k in('X','Y')]; gc.collect()
# ---- moon, stars, sky
f=-MOON; rt=unit(np.cross(f,UP))*-1; up=np.cross(rt,f); up=up*np.sign(up[2]); ff=f
if (rt@np.array([0,1.,0]))<0: rt=-rt
CM=MOON*12000; RM=12000*math.tan(math.radians(8.6))
fr3=lambda r,u,k:r*rt+u*up+k*f
def chunk(q,cuts,seed,nu=560,nv=280,rough=.05,sph=None):
    # a piece of the ball: seen from the inside point q (moon radii), the skin of the ball or the nearest broken face
    g=np.random.default_rng(seed); a=np.linspace(0,2*np.pi,nu,endpoint=False); b=np.linspace(.0005,np.pi-.0005,nv); A_,B_=np.meshgrid(a,b); d=np.stack([np.cos(A_)*np.sin(B_),np.sin(A_)*np.sin(B_),np.cos(B_)],-1)
    n3=lambda p,s_,k:n1(p[...,0]*s_+31+p[...,2]*s_*.7,p[...,1]*s_+17-p[...,2]*s_*.6,1.,k); dq=d@q; rs=-dq+np.sqrt(np.maximum(dq*dq+1-q@q,0)); sk=q+d*rs[...,None]; bump_=.0*rs; alb=.66-.26*S((n3(sk,1.7,4)+.5*n3(sk,4.,5)-.05)/.35)
    g0=np.random.default_rng(3)
    for _ in range(420):
        c=unit(g0.normal(size=3)); r=min(.012*(g0.pareto(1.5)+1),.16)
        if np.linalg.norm(c-q)>1.6: continue
        t=np.linalg.norm(sk-c,axis=-1)/r; bump_+=r*np.where(t<1,.16*(t*t-1),0)+r*.07*np.exp(-((t-1.03)/.16)**2); alb=alb+(.12*np.exp(-(t/1.6)**2) if r>.05 else .05*np.exp(-(t/1.2)**2))
    rs=rs+bump_; rc=np.full(rs.shape,9.); dp=np.zeros(rs.shape)
    for n,h in cuts:
        n=unit(n); c_=d@n; t=np.where(c_>1e-3,(h-q@n)/np.maximum(c_,1e-3),9.); p_=q+d*np.minimum(t,2.)[...,None]; w=rough*(2.0*n3(p_,2.2,1)+1.0*n3(p_,5.,2)+.30*n3(p_,11.,3)); t=t*(1+w/np.maximum(h-q@n,.12)*1.0); rc=np.minimum(rc,np.maximum(t,.03))
    cut=S((rs-rc)/.012); rr=np.minimum(rs,rc); pt=q+d*rr[...,None]; deep=np.clip(1-np.linalg.norm(pt,axis=-1),0,1); vein=np.abs(n3(pt,3.6,2)+.5*n3(pt,9.,4)); glow=cut*(S((deep-.10)/.5)*.55*S((n3(pt,2.2,5)+.15)/.4)+.8*S(1-vein/.05)*S((deep-.05)/.3)); shade=np.where(cut>.5,.34+.16*n3(pt,8.,1)+.10*n3(pt,22.,3),alb)
    idx=np.arange(nu*nv).reshape(nv,nu); nx=np.roll(idx,-1,1); F=np.stack([idx[:-1],idx[1:],nx[1:],nx[:-1]],-1).reshape(-1,4); return pt.reshape(-1,3),F,np.stack([shade.ravel(),glow.ravel(),cut.ravel()],1)
def rotm(ax,t): ax=unit(ax); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
BELT=unit(fr3(.90,.40,0)); BN=unit(fr3(-.40,.90,0)); c1=fr3(.80,.42,.42); c2=fr3(.25,-.85,.46); c3=fr3(-.45,.75,.48)
PCS=[ # inside point, cuts, where it has drifted to, spin
 (fr3(-.22,-.10,0),[(c1,.30),(c2,.66),(c3,.80),(fr3(.55,.1,.83),.60)],fr3(0,0,0),(UP,0.)),
 (unit(c1)*.66,[(-c1,-.36),(fr3(.2,-.95,.1),.42),(fr3(-.5,.8,.2),.50)],fr3(.92,.50,.1),(f,.38)),
 (unit(c2)*.84,[(-c2,-.70),(fr3(.9,.1,.2),.30)],fr3(.62,-.42,.25),(f,-.6)),
 (unit(c3)*.88,[(-c3,-.80),(fr3(-.9,-.2,.1),.52)],fr3(-1.10,-.95,.2),(f,.8)),
 (unit(c1)*.80,[(-c1,-.62),(fr3(.1,.95,.1),.30),(fr3(.3,-.9,0),.06)],fr3(2.02,1.02,.1),(f,-.35)),
 (unit(c2)*.90,[(-c2,-.80),(fr3(-.95,.0,.1),.02)],fr3(-1.72,-.10,.0),(f,1.5))]
m,T=mat('moon'); a=T.n('ShaderNodeSeparateColor',Color=T.n('ShaderNodeAttribute',{'attribute_name':'m'}).outputs['Color']); g_=T.n('ShaderNodeNewGeometry'); sd=unit(-.70*rt+.52*up+.50*ff); dt=T.n('ShaderNodeVectorMath',{'operation':'DOT_PRODUCT'},i0=g_.outputs['Normal'],i1=tuple(sd)).outputs[1]; dt=T.m('ADD',T.m('MULTIPLY',T.m('MAXIMUM',dt,0.),1.),.02); nn=T.noise(g_.outputs['Position'],.004,8,.65); lum=T.m('MULTIPLY',T.m('MULTIPLY',dt,a.outputs[0]),T.m('ADD',.65,T.m('MULTIPLY',nn,.7))); 
e1=T.n('ShaderNodeEmission',Color=(.90,.94,1.),Strength=T.m('MULTIPLY',lum,1.55)); vv=T.n('ShaderNodeTexVoronoi',{'feature':'DISTANCE_TO_EDGE'},Vector=g_.outputs['Position'],Scale=.006).outputs[0]; e2=T.n('ShaderNodeEmission',Color=(.42,.78,1.),Strength=T.m('MULTIPLY',a.outputs[1],T.m('SUBTRACT',2.2,T.m('MULTIPLY',T.ramp(vv,0.,.3),1.5)))); T.n('ShaderNodeOutputMaterial',Surface=T.n('ShaderNodeAddShader',i0=e1,i1=e2)); MM=m
objs=[]
for k,(q,cu,off,(ax,an)) in enumerate(PCS):
    V,F,C_=chunk(np.asarray(q,float),cu,20+k,*((900,450) if k==0 else (420,210)),rough=.055 if k==0 else .045); M_=rotm(ax,an); q=np.asarray(q,float); V=(V-q)@M_.T+q+off; objs.append(mesh('moon%d'%k,CM+V*RM,F,MM,{'m':C_}))
g=np.random.default_rng(12); V=[];F=[];C_=[]; cen=[(np.asarray(q,float)+o_,r_) for (q,_,o_,_),r_ in zip(PCS,(.9,.75,.4,.35,.42,.3))]
for k in range(2100): # the belt
    if k<1450: t=g.uniform(-3.4,4.6); w=g.normal()*(.16+.10*abs(t-.4)**.7); p=BELT*(t+.1)+BN*w+f*g.normal()*.35; r=.007*(g.pareto(1.35)+1)
    else: c_,r_=cen[g.integers(6)]; p=c_+g.normal(size=3)*r_*.62+BELT*g.normal()*.25; r=.008*(g.pareto(1.25)+1)
    r=min(r,.085)
    if np.linalg.norm(p)<1.02 and p@f<.2: continue
    v=g.normal(size=(20,3)); v/=np.linalg.norm(v,axis=1)[:,None]; v=v*[1,g.uniform(.5,.9),g.uniform(.4,.8)]; v=v@rotm(g.normal(size=3),g.uniform(0,3)).T; hh=CH(v); b=len(V); V.extend(CM+(p+v*r)*RM); fs=hh.simplices.copy(); nrm=hh.equations[:,:3]; fl=np.einsum('ij,ij->i',np.cross(v[fs[:,1]]-v[fs[:,0]],v[fs[:,2]]-v[fs[:,0]]),nrm)<0; fs[fl]=fs[fl][:,::-1]; F.extend(fs+b); lit=g.random()<.12; C_.extend([(.56,.35 if lit and v[i][0]>.4 else 0,0) for i in range(20)])
objs.append(mesh('bits',V,F,MM,{'m':C_},smooth=False))
for o in objs: o.visible_diffuse=False; o.visible_shadow=False; o.visible_glossy=True
RS('bits');sun=D.lights.new('key','SUN'); sun.energy=2.1; sun.color=(.74,.85,1.); sun.angle=math.radians(1.6); so=D.objects.new('key',sun); so.rotation_mode='QUATERNION'; so.rotation_quaternion=Vector(KEY).to_track_quat('Z','Y'); sc.collection.objects.link(so)
wd=D.worlds.new('w'); sc.world=wd; wd.use_nodes=True; T=NT(wd.node_tree); d=T.n('ShaderNodeTexCoord').outputs['Generated']; z=T.n('ShaderNodeSeparateXYZ',Vector=d).outputs[2]; c=T.mix(T.ramp(z,-.02,.55),FOG,(.0022,.0050,.0165)); mdv=T.n('ShaderNodeVectorMath',{'operation':'DOT_PRODUCT'},i0=d,i1=tuple(MOON)).outputs[1]; halo=T.m('ADD',T.m('MULTIPLY',T.m('POWER',T.m('MAXIMUM',mdv,0.),70.),.13),T.m('MULTIPLY',T.m('POWER',T.m('MAXIMUM',mdv,0.),7.),.028)); c2=T.n('ShaderNodeMix',{'data_type':'RGBA','blend_type':'ADD'},i0=1.,i6=c,i7=T.mix(halo,(0,0,0),(.62,.80,1.))).outputs[2]
ct=T.n('ShaderNodeVectorMath',{'operation':'SUBTRACT'},i0=T.n('ShaderNodeVectorMath',{'operation':'NORMALIZE'},i0=d),i1=tuple(MOON)); al=T.n('ShaderNodeVectorMath',{'operation':'DOT_PRODUCT'},i0=ct,i1=tuple(BELT)).outputs[1]; ac=T.n('ShaderNodeVectorMath',{'operation':'DOT_PRODUCT'},i0=ct,i1=tuple(BN)).outputs[1]
wdt=T.m('ADD',.030,T.m('MULTIPLY',T.m('ABSOLUTE',al),.055)); gs_=T.m('EXPONENT',T.m('MULTIPLY',T.m('POWER',T.m('DIVIDE',ac,wdt),2.),-1.)); st_=T.noise(T.n('ShaderNodeCombineXYZ',X=T.m('MULTIPLY',al,7.),Y=T.m('MULTIPLY',ac,60.),Z=0.),1.,6,.62); fd=T.m('EXPONENT',T.m('MULTIPLY',T.m('ABSOLUTE',al),-2.6)); du=T.m('MULTIPLY',T.m('MULTIPLY',gs_,fd),T.m('MULTIPLY',T.ramp(st_,.28,.75),T.ramp(mdv,.2,.6))); c2=T.n('ShaderNodeMix',{'data_type':'RGBA','blend_type':'ADD'},i0=1.,i6=c2,i7=T.mix(T.m('MULTIPLY',du,.55),(0,0,0),(.60,.74,1.))).outputs[2]
v=T.n('ShaderNodeTexVoronoi',{'feature':'F1'},Vector=d,Scale=210.); sel=T.n('ShaderNodeSeparateColor',Color=v.outputs['Color']); s_=T.m('MULTIPLY',T.m('SUBTRACT',1.,T.ramp(v.outputs[0],.03,.11)),T.m('POWER',sel.outputs[0],9.)); band=T.ramp(T.noise(d,2.4,6),.45,.75); s_=T.m('MULTIPLY',s_,T.m('ADD',1.6,T.m('MULTIPLY',band,3.))); s_=T.m('MULTIPLY',s_,T.ramp(z,.03,.3)); c3=T.n('ShaderNodeMix',{'data_type':'RGBA','blend_type':'ADD'},i0=1.,i6=c2,i7=T.mix(s_,(0,0,0),(.85,.92,1.))).outputs[2]
lp=T.n('ShaderNodeLightPath'); cam=T.n('ShaderNodeBackground',Color=c3,Strength=1.); amb=T.n('ShaderNodeBackground',Color=(.085,.125,.22),Strength=1.35); T.n('ShaderNodeOutputWorld',Surface=T.n('ShaderNodeMixShader',i0=T.m('MAXIMUM',lp.outputs['Is Camera Ray'],lp.outputs['Is Glossy Ray']),i1=amb,i2=cam))
sc.view_settings.view_transform='AgX'; sc.view_settings.exposure=1.15
try: sc.view_settings.look='AgX - Medium High Contrast'
except Exception as e: print(e)
cam=D.cameras.new('c'); co=D.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.clip_end=40000; cam.clip_start=.3
MT=[simple('tuftg',(.075,.095,.05),.9,.1),simple('tufth',(.085,.045,.085),.9,.1)]
def zat(x,y):
    for p in PT.values():
        if p['x0']<x<p['x0']+p['nx']-1 and p['y0']<y<p['y0']+p['ny']-1: return float(p['Z'][int(round(y-p['y0'])),int(round(x-p['x0']))])
    return gz(x,y)
def tufts(cx,cy,dr,R=130,n=26000):
    g=np.random.default_rng(1); r=4+R*g.random(n)**.8; a=np.arctan2(dr[1],dr[0])+g.uniform(-.75,.75,n); x,y=cx+r*np.cos(a),cy+r*np.sin(a); z=np.full(n,np.nan)
    for p in PT.values():
        i=(x-p['x0']);j=(y-p['y0']); k=(i>1)&(j>1)&(i<p['nx']-2)&(j<p['ny']-2)&np.isnan(z); i,j=i[k],j[k]; zz=map_coordinates(p['Z'],[j,i],order=1); ii,jj=np.rint(i).astype(int),np.rint(j).astype(int); mn=np.minimum.reduce([p['fs'][jj,ii]-1.2,p['gs'][jj,ii]-3.6,p['bs'][jj,ii]-.9,p['tb'][jj,ii]-.8,p['ck'][jj,ii]-1]); zz[(mn<0)|p['ov'][jj,ii]]=-999; z[k]=zz
    k=np.isnan(z); z[k]=base(x[k],y[k]); ok=(z>.5)&(z>water(x,y)+.3); x,y,z=x[ok],y[ok],z[ok]; n=len(x); kind=(n1(x,y,35,2)+.5*n1(x,y,9,3)+g.normal(size=n)*.15)>.05
    for q in(0,1):
        s=kind==q; m=s.sum(); B=7; X=np.repeat(x[s],B);Y=np.repeat(y[s],B);Zq=np.repeat(z[s],B); a=g.uniform(0,6.28,m*B); h=(g.uniform(.22,.62,m*B) if q==0 else g.uniform(.15,.36,m*B)); sp_=g.uniform(.05,.35,m*B); w=.028 if q==0 else .05; o=np.stack([np.cos(a),np.sin(a)],1); X=X+o[:,0]*g.uniform(0,.3,m*B);Y=Y+o[:,1]*g.uniform(0,.3,m*B); P1=np.c_[X-o[:,1]*w,Y+o[:,0]*w,Zq-.05];P2=np.c_[X+o[:,1]*w,Y-o[:,0]*w,Zq-.05];P3=np.c_[X+o[:,0]*sp_,Y+o[:,1]*sp_,Zq+h]; VV=np.stack([P1,P2,P3],1).reshape(-1,3); yield mesh('tuft',VV,np.arange(len(VV)).reshape(-1,3),MT[q],smooth=False)
def shoot(name,pos,look,fov=62,w=1280,h=720,spp=96,tuft=True,exp=1.15):
    t=time.time(); z=pos[2] if len(pos)>3 else zat(pos[0],pos[1])+pos[2]; co.location=(pos[0],pos[1],z); dr=np.array(look[:3])-[pos[0],pos[1],z]; co.rotation_mode='QUATERNION'; co.rotation_quaternion=Vector(dr).to_track_quat('-Z','Y'); cam.angle=math.radians(fov); T_=list(tufts(pos[0],pos[1],dr)) if tuft else []
    sc.render.resolution_x=w; sc.render.resolution_y=h; cy.samples=spp; sc.view_settings.exposure=exp; sc.render.filepath=f'/home/claude/mf/out/{name}.png'; bpy.ops.render.render(write_still=True)
    for o in T_: m=o.data; D.objects.remove(o); D.meshes.remove(m)
    print(name,round(time.time()-t),'s z',round(z),flush=True)
def tee(h,back=5,up_=2.6,t=0): T,d,r,L_=fr(h); s=HO[h]['tees'][t]; p=P(h,s-back,.8); return (p[0],p[1],up_)
print('ready',time.time()-t0,flush=True)
