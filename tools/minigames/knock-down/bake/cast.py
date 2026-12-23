# the three creatures: soft bodies from smooth-joined shapes, hard parts added. about 2.5 tall, feet at z=-1.3, facing -y (the tee)
from tt import *
from skimage.measure import marching_cubes
def _q(p,c,r,rot): # to a shape's own frame, scaled
    q=p-np.array(c,np.float32)
    if rot is not None:q=q@np.array(Matrix.Rotation(rot[1],3,rot[0]) if isinstance(rot[0],str) else rot[0],np.float32)
    return q
class Body:
    def __init__(s):s.P=[]
    def ell(s,c,r,col,k=.10,rot=None):s.P.append(('e',c,np.array(r if isinstance(r,tuple) else (r,)*3,np.float32),col,k,rot));return s
    def cap(s,a,b,ra,rb,col,k=.08):s.P.append(('c',np.array(a,np.float32),np.array(b,np.float32),(ra,rb),col,k));return s
    def cut(s,c,r,col,k=.03,rot=None):s.P.append(('x',c,np.array(r if isinstance(r,tuple) else (r,)*3,np.float32),col,k,rot));return s
    def mesh(s,name,mat,lo=(-1.7,-1.3,-1.4),hi=(1.7,1.1,1.7),h=.026,nz=0):
        ax=[np.arange(a,b,h,dtype=np.float32) for a,b in zip(lo,hi)];p=np.stack(np.meshgrid(*ax,indexing='ij'),-1);D=None;W=0;C=0
        for q in s.P:
            if q[0]=='c':
                _,a,b,(ra,rb),col,k=q;ba=b-a;t=np.clip(((p-a)@ba)/(ba@ba),0,1);d=np.linalg.norm(p-a-t[...,None]*ba,axis=-1)-(ra+(rb-ra)*t)
            else:
                _,c,r,col,k,rot=q;u=_q(p,c,r,rot);k0=np.linalg.norm(u/r,axis=-1);d=k0*(k0-1)/(np.linalg.norm(u/(r*r),axis=-1)+1e-6)
            if q[0]=='x':
                hh=np.clip(.5-.5*(D+d)/k,0,1);D=D*(1-hh)-d*hh+k*hh*(1-hh);w=np.exp(-np.maximum(d-.012,0)*90)*3
            else:
                if D is None:D=d
                else:hh=np.clip(.5+.5*(D-d)/k,0,1);D=D*(1-hh)+d*hh-k*hh*(1-hh)
                w=np.exp(-np.maximum(d,-.02)*55)
            W=W+w;C=C+w[...,None]*np.array(col,np.float32)
        v,f,_,_=marching_cubes(D,0);C=C/(W[...,None]+1e-9);c=np.stack([map_coordinates(C[...,i],v.T,order=1) for i in range(3)],-1);v=v*h+np.array(lo)
        o=mesh(name,v,f[:,::-1].astype(np.int32),mat,True);setattrs(o,'col',c);a=o.data.attributes.new('lp','FLOAT_VECTOR','POINT');a.data.foreach_set('vector',v.astype(np.float32).ravel());o.data.update()
        # make sure the faces look outward
        t=v[f[:,::-1]];
        if (np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])*t.mean(1)).sum()<0:o.data.flip_normals()
        return o,v,c
def skin(name,rough=.45,sss=.12,sc=14,bs=.25,mott=.35):
    n=N(name);p=atv(n);c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(4,4,p),.42,.68),mott),at(n),n.mix(1,at(n),(.50,.46,.38),'MULTIPLY'));n.bsdf(c,rough,bump=n.noise(sc,4,p),bs=bs,bd=.03);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(.25,.12,.06);b.inputs['Subsurface Scale'].default_value=.3;return n.m
def eyes(b,x,y,z,r,iris,slit=False,pr=.42,look=(0,0)):
    for s in(-1,1):
        b.sph(Tr(s*x,y,z),r,(.93,.90,.78),22,14);q=Tr(s*x,y,z)@Rz(-s*.10+look[0])@Rx(look[1]);b.sph(q@Tr(0,-r*.46,0),(r*.66,r*.60,r*.66),iris,20,12);b.sph(q@Tr(0,-r*.66,0),(r*(.16 if slit else pr*.8),r*.42,r*(.46 if slit else pr*.8)),(.004,.004,.005),16,10);b.sph(q@Tr(-r*.22,-r*.94,r*.30),r*.13,(1.6,1.6,1.6),10,7)
M_={}
def mats():
    if M_:return M_
    M_['skin']=skin('skin');M_['gloss']=vcmat('gloss',.12,0,0,0);M_['hard']=vcmat('hard',.55,0,.35);M_['steel']=vcmat('steel',.32,.9,.4);M_['cloth']=skin('cloth',.85,0,30,.4,.45);M_['wood']=vcmat('cwood',.7,0,.4);M_['lamp']=glow('lamp',(1,.62,.22),14);M_['fur']=furmat();return M_
def furmat():
    n=N('fur');p=n.n('BsdfPrincipled');n.l(at(n),p.inputs['Base Color']);p.inputs['Roughness'].default_value=.6;t=n.n('BsdfTranslucent');n.l(at(n),t.inputs[0]);m=n.n('MixShader');m.inputs[0].default_value=.35;n.l(p.outputs[0],m.inputs[1]);n.l(t.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);return n.m
def goblin(pose=0):
    m=mats();G=(.20,.36,.055);G2=(.30,.46,.10);LE=(.16,.075,.032);SH=(.42,.36,.25);BT=(.045,.026,.016);TR=(.11,.085,.065);b=Body();ar=[(-.35,.55),(.6,-.3),(.1,.9)][pose%3]
    # legs, boots, a pot belly in a shirt, long arms
    for s in(-1,1):b.cap((s*.25,.02,-.62),(s*.30,-.02,-1.02),.20,.15,TR,.08);b.ell((s*.32,-.10,-1.16),(.20,.33,.15),BT,.06);b.ell((s*.32,-.30,-1.17),(.19,.17,.13),BT,.05)
    b.ell((0,.02,-.45),(.46,.40,.42),SH,.12);b.ell((0,.05,-.12),(.40,.32,.30),SH,.12)
    for s in(-1,1):
        a=ar[(s+1)//2];e=(s*.66,-.10-.2*abs(a),-.30+.2*a);h_=(s*(.80+.12*a),-.42,-.42+.75*max(a,-.2));b.cap((s*.36,.03,-.05),e,.14,.10,SH if True else G,.07);b.cap(e,h_,.095,.085,G,.05);b.ell(h_,.13,G,.05)
        for j in range(3):q=np.array(h_)+[s*.03+(j-1)*.07,-.10,-.05];b.cap(h_,q,.05,.035,G2,.03)
    # head: broad cheeks, long nose, heavy brow, ears like blades
    b.ell((0,-.04,.42),(.50,.44,.42),G,.10);b.ell((0,-.20,.22),(.40,.32,.24),G,.12);b.ell((0,-.36,.16),(.27,.14,.13),G2,.08);b.cap((0,-.44,.46),(0,-.86,.24),.105,.095,G2,.07);b.ell((0,-.90,.22),(.115,.12,.105),(.36,.40,.12),.05)
    for s in(-1,1):
        b.ell((s*.26,-.36,.26),(.16,.14,.13),G2,.08);b.cap((s*.08,-.46,.60),(s*.34,-.36,.66),.055,.06,G,.05);b.cap((s*.42,.02,.46),(s*1.02,.10,.70),.15,.03,G,.08);b.cap((s*.44,.0,.36),(s*.80,.08,.46),.10,.03,G,.08);b.cut((s*.66,-.06,.55),(.26,.06,.085),(.38,.20,.10),.03,('Y',-s*.38))
    b.cut((0,-.50,.10),(.27,.16,.050),(.10,.02,.015),.03);b.cut((0,-.40,.505),(.40,.16,.10),(.12,.20,.04),.05)
    G0=b.mesh('gob',m['skin'])[0];g=BX();h=BX();w=BX();st=BX();L=BX();c=BX()
    eyes(g,.175,-.40,.49,.125,(.85,.52,.02),False,.40,(0,.05))
    for x,l in((-.18,.10),(-.06,.06),(.07,.07),(.19,.11)):g.lathe(Tr(x,-.485-.02*(abs(x)<.1),.065)@Rx(-.15),[(.030,0),(.026,l*.5),(.001,l)],8,(.85,.78,.55))
    # leather apron and straps, helmet with a lamp
    for s in(-1,1):c.path([(s*.24,-.30,-.24),(s*.26,-.27,.02),(s*.24,-.05,.20),(s*.22,.22,.08),(s*.2,.36,-.2)],.045,LE,6)
    V=[];F=[];nn=14
    for j in range(9):
        z=-.22-.085*j
        for i in range(nn+1):a=(i/nn-.5)*(1.5+.05*j);rx,ry=.49+.012*j,.45+.012*j;V.append((rx*math.sin(a),.02-ry*math.cos(a),z+.02*math.sin(i*1.3)*(j==8)))
    F=[[j*(nn+1)+i,j*(nn+1)+i+1,(j+1)*(nn+1)+i+1,(j+1)*(nn+1)+i] for j in range(8) for i in range(nn)];c.raw(V,F,LE);c.path([(.49*math.sin(a),.02-.46*math.cos(a),-.44) for a in np.linspace(0,6.283,26)],.045,(.06,.03,.015),6)
    HM=Tr(0,-.01,.63)@Rx(.06);h.lathe(HM,[(.60,-.02),(.62,.01),(.50,.05),(.49,.18),(.43,.34),(.28,.46),(.001,.50)],30,(.20,.105,.05));h.lathe(HM,[(.505,.06),(.515,.07),(.515,.13),(.50,.14)],30,(.07,.05,.04));[h.path([tuple(HM@Vector((.50*math.cos(a)*math.cos(t),.50*math.sin(a)*math.cos(t),.05+.46*math.sin(t)))) for t in np.linspace(.1,1.5,8)],.022,(.10,.07,.05),5) for a in np.arange(4)*1.571+.785]
    st.lathe(HM@Tr(0,-.52,.20)@Rx(math.pi/2),[(.001,-.04),(.13,-.03),(.15,.02),(.15,.10),(.12,.10),(.11,.03)],20,(.55,.40,.16));L.lathe(HM@Tr(0,-.52,.20)@Rx(math.pi/2),[(.001,.07),(.11,.07)],16)
    # the pick
    PM=Tr(.80+.12*ar[1],-.46,-.42+.75*max(ar[1],-.2))@Ry(.25)@Rx(.1);w.path([tuple(PM@Vector((0,0,z))) for z in(-.75,0,1.25)],.045,(.36,.22,.11),8);st.path([tuple(PM@Vector((x,0,1.16-.32*x*x))) for x in np.linspace(-.62,.62,13)],.055,(.40,.41,.43),6);st.box(PM@Tr(0,0,1.06),.16,.14,.18,(.35,.36,.38),.03)
    return [q for q in(g.obj('gg',m['gloss'],40),h.obj('gh',m['hard'],35),w.obj('gw',m['wood'],40),st.obj('gs',m['steel'],35),L.obj('gl',m['lamp']),c.obj('gc',m['cloth'],50)) if q]+[G0]
def yeti(pose=0):
    m=mats();W=(.86,.90,.95);F_=(.13,.34,.58);F2=(.22,.46,.70);b=Body();ar=[(.1,.9),(.95,.95),(-.2,-.1)][pose%3]
    for s in(-1,1):b.cap((s*.28,.02,-.66),(s*.32,0,-1.0),.24,.20,W,.10)
    b.ell((0,.05,-.42),(.62,.52,.62),W,.15);b.ell((0,.03,.10),(.56,.46,.45),W,.18);b.ell((0,-.05,.55),(.52,.46,.46),W,.14)
    for s in(-1,1):a=ar[(s+1)//2];e=(s*.92,-.08,-.18+.35*a);h_=(s*(1.02+.12*a),-.28,-.62+1.25*max(a,-.1));b.cap((s*.45,.03,.10),e,.20,.17,W,.10);b.cap(e,h_,.17,.15,W,.08)
    o,v,c=b.mesh('ybody',m['cloth'],(-1.7,-1.0,-1.35),(1.7,1.0,1.7),.034)
    # fur: tufts lying down and out over the body
    rg=np.random.default_rng(3+pose);n=int(os.environ.get("FUR","42000"));fa=np.zeros(len(o.data.loops),np.int32);o.data.loops.foreach_get('vertex_index',fa);fa=fa.reshape(-1,3);T3=v[fa];cr=np.cross(T3[:,1]-T3[:,0],T3[:,2]-T3[:,0]);ar_=np.linalg.norm(cr,axis=1);fi=rg.choice(len(fa),n,p=ar_/ar_.sum());u,w=rg.random((2,n));fl=u+w>1;u[fl]=1-u[fl];w[fl]=1-w[fl];P=T3[fi,0]*(1-u-w)[:,None]+T3[fi,1]*u[:,None]+T3[fi,2]*w[:,None];Nn=cr[fi]/ar_[fi][:,None]
    face=((P[:,0]/.40)**2+((P[:,2]-.50)/.34)**2<1)&(P[:,1]<-.15);P,Nn=P[~face],Nn[~face];n=len(P);g=Nn*.55+np.array([0,0,-1.])+rg.standard_normal((n,3))*.28;g-=Nn*np.minimum(0,(g*Nn).sum(1,keepdims=True));g/=np.linalg.norm(g,axis=1,keepdims=True);sd=np.cross(g,Nn);sd/=np.linalg.norm(sd,axis=1,keepdims=True)+1e-6;ln=rg.uniform(.12,.27,n)[:,None]*(1+.3*(P[:,2:3]<-.6));wd=.018*(42000/int(os.environ.get("FUR","42000")))**.5*.62 if "FUR" in os.environ else .018;A=P-Nn*.01
    V=np.stack([A-sd*wd,A+sd*wd,A+g*ln*.6+Nn*.035+sd*wd*.7,A+g*ln],1).reshape(-1,3);k=rg.uniform(.72,1.08,n);tip=np.array([.86,.94,1.]);rt=np.array([.46,.62,.84]);C=np.stack([rt*k[:,None],rt*k[:,None],tip*k[:,None],tip*k[:,None]],1).reshape(-1,3);fo=mesh('yfur',V,np.arange(4*n).reshape(n,4),m['fur']);setattrs(fo,'col',C)
    q=Body();q.ell((0,-.36,.50),(.37,.20,.31),F_,.05);q.cap((-.30,-.50,.66),(-.06,-.545,.62),.055,.06,F2,.05);q.cap((.30,-.50,.66),(.06,-.545,.62),.055,.06,F2,.05);q.ell((0,-.56,.50),(.10,.06,.065),(.05,.12,.22),.03);q.ell((0,-.50,.30),(.28,.12,.13),F2,.06);q.cut((0,-.60,.335),(.21,.10,.055),(.03,.05,.10),.025)
    for s in(-1,1):
        a=ar[(s+1)//2];h_=np.array((s*(1.02+.12*a),-.30,-.66+1.27*max(a,-.1)));up=1 if a>.3 else -1;q.ell(tuple(h_+[0,0,.05*up]),(.17,.13,.17),F_,.05)
        for j in range(4):q.cap(tuple(h_+[0,0,.08*up]),tuple(h_+[(j-1.5)*.10,-.06,.25*up]),.065,.055,F_,.03)
        q.ell((s*.34,-.16,-1.18),(.26,.40,.13),F_,.06)
        for j in range(3):q.ell((s*.34+(j-1)*.16,-.52,-1.19),(.095,.13,.10),F2,.03)
    Y0=q.mesh('yface',m['skin'],(-1.7,-1.0,-1.35),(1.7,.4,1.7),.028)[0];g=BX();hn=BX();eyes(g,.155,-.50,.565,.088,(.06,.20,.35),False,.55)
    for x,l,up in((-.12,.09,1),(.12,.09,1),(-.04,.05,-1),(.04,.05,-1)):g.lathe(Tr(x,-.60,.29 if up>0 else .385)@Rx(0 if up>0 else math.pi),[(.028,0),(.024,l*.5),(.001,l)],8,(.92,.90,.82))
    for s in(-1,1):hn.path([(s*.30,-.05,.90),(s*.47,-.06,1.02),(s*.55,-.09,1.18),(s*.50,-.12,1.32)],.095,(.36,.28,.19),10,.012);[hn.lathe(Tr(s*(.30+.135*t),-.05-.02*t,.90+.12*t)@Ry(s*.9),[(.098-.02*t,-.012),(.108-.02*t,0),(.098-.02*t,.012)],12,(.24,.18,.12)) for t in(.25,.7,1.1)]
    sc=BX();sc.path([(.50*math.sin(a),-.02-.44*math.cos(a),.12+.03*math.sin(a*3)) for a in np.linspace(0,6.283,30)],.095,(.50,.035,.03),8);sc.path([(.16,-.46,.12),(.21,-.56,-.10),(.20,-.58,-.38)],.09,(.50,.035,.03),7);sc.path([(.205,-.575,-.22),(.20,-.585,-.30)],.094,(.85,.82,.72),7)
    return [o,fo,Y0,g.obj('yg',m['gloss'],40),hn.obj('yh',m['hard'],50),sc.obj('ys',m['cloth'],50)]
def gremlin(pose=0):
    m=mats();G=(.115,.20,.085);G2=(.20,.29,.12);PK=(.48,.20,.17);OR=(.85,.20,.012);BT=(.035,.030,.028);TR=(.055,.075,.12);b=Body();ar=[(.0,.55),(.9,.1),(-.2,.8)][pose%3]
    for s in(-1,1):b.cap((s*.20,.04,-.66),(s*.27,-.02,-1.02),.16,.12,TR,.07);b.ell((s*.29,-.10,-1.16),(.17,.32,.14),BT,.06);b.ell((s*.29,-.30,-1.15),(.17,.15,.14),(.30,.19,.05),.05)
    b.ell((0,.05,-.50),(.36,.31,.36),OR,.10);b.ell((0,.05,-.16),(.38,.29,.28),OR,.10)
    for s in(-1,1):
        a=ar[(s+1)//2];e=(s*.62,-.10,-.42+.25*a);h_=(s*(.74+.10*a),-.44,-.50+.80*max(a,-.1));b.cap((s*.35,.03,-.08),e,.105,.075,G,.06);b.cap(e,h_,.075,.065,G,.05);b.ell(h_,.105,(.30,.24,.10),.05)
        for j in range(3):q=np.array(h_)+[(j-1)*.075,-.10,-.06];b.cap(h_,q,.045,.03,(.30,.24,.10),.03)
    b.ell((0,-.02,.36),(.48,.42,.36),G,.10);b.ell((0,-.22,.16),(.38,.30,.20),G2,.12);b.ell((0,-.50,.30),(.10,.10,.075),(.14,.13,.07),.05)
    for s in(-1,1):
        b.ell((s*.22,-.33,.52),(.20,.10,.055),G,.05,('Y',s*.30));b.cap((s*.38,.05,.38),(s*1.18,.14,.86),.18,.02,G,.10);b.cap((s*.40,.06,.28),(s*1.10,.16,.42),.13,.02,G,.12);b.ell((s*.76,.12,.52),(.34,.045,.20),G,.10,('Y',-s*.42));b.cut((s*.76,-.02,.51),(.34,.085,.155),PK,.05,('Y',-s*.42))
    b.cut((0,-.52,.10),(.33,.20,.072),(.12,.015,.015),.03);b.cut((-.20,-.40,.42),(.17,.10,.13),(.07,.10,.04),.04);b.cut((.20,-.40,.42),(.17,.10,.13),(.07,.10,.04),.04)
    M0=b.mesh('grem',m['skin'],(-1.7,-1.2,-1.4),(1.7,1.0,1.4))[0];g=BX();h=BX();st=BX();c=BX();rf=BX();eyes(g,.195,-.33,.42,.155,(1.0,.68,.02),True,.4,(0,.03))
    for x in np.linspace(-.24,.24,8):g.lathe(Tr(x,-.495+.30*x*x*2,.155)@Rx(math.pi),[(.030,0),(.022,.045),(.001,.095)],7,(.90,.86,.70))
    for x in np.linspace(-.20,.20,6):g.lathe(Tr(x,-.485+.3*x*x*2,.045),[(.026,0),(.02,.035),(.001,.07)],7,(.90,.86,.70))
    for z in(-.62,-.38):rf.path([(.372*math.sin(a)*(1 if z>-.5 else .96),.05-.305*math.cos(a),z) for a in np.linspace(0,6.283,30)],.036,(.80,.84,.80),5)
    for s in(-1,1):rf.path([(s*.20,-.245,-.62),(s*.21,-.285,-.36),(s*.23,-.235,-.06),(s*.24,-.02,.10),(s*.22,.20,.02),(s*.2,.33,-.3)],.036,(.80,.84,.80),5)
    HM=Tr(0,0,.62)@Rx(.10);YL=(.84,.50,.012);h.lathe(HM,[(.52,-.02),(.545,0),(.50,.03),(.49,.16),(.42,.32),(.27,.43),(.001,.47)],32,YL);h.sph(HM@Tr(0,-.42,.0),(.40,.28,.028),YL,24,8);[h.path([tuple(HM@Vector((x*(1-.25*t*t),.47*math.cos(t*3.14),.05+.44*math.sin(t*3.14)*(1-.12*abs(x))))) for t in np.linspace(.08,.92,14)],.032,YL,6) for x in(-.16,0,.16)]
    PM=Tr(.74+.10*ar[1],-.50,-.50+.80*max(ar[1],-.1))@Ry(.22)@Rx(.12);SC=(.42,.43,.45);st.box(PM@Tr(0,0,-.35),.11,.06,1.30,SC,.025);st.path([tuple(PM@Vector((.17*math.sin(a),0,1.10-.17*math.cos(a)))) for a in np.linspace(-2.2,2.2,16)],.065,SC,7);st.path([tuple(PM@Vector((.13*math.cos(a),0,-.45+.13*math.sin(a)))) for a in np.linspace(0,6.283,16)],.045,SC,7)
    return [M0,g.obj('mg',m['gloss'],40),h.obj('mh',vcmat('hat',.28,0,.35),40),st.obj('mst',m['steel'],35),rf.obj('mr',m['gloss'],50)]
CAST={'mine':goblin,'ice':yeti,'yard':gremlin}
if __name__=='__main__':
    sc=reset();which=sys.argv[1];CAST[which](0);v=Vector((-.5,-.8,.75));sun(v,(1,.93,.82),3.6,3);gradsky([(0,(.55,.62,.70)),(.5,(.42,.58,.85)),(1,(.2,.4,.8))],.8);mesh('fl',[(-9,-9,-1.3),(9,-9,-1.3),(9,9,-1.3),(-9,9,-1.3)],[(0,1,2,3)],flat('f',(.35,.33,.30)));viewcam((-1.5,-6.2,.7),(0,0,.0),32);t=time.time();exr(OUT+'c_'+which,700,560,24);print(time.time()-t)
    from post import *
    c,z=layers(OUT+'c_'+which);cv2.imwrite(OUT+'c_'+which+'.jpg',finish(c,.9))
