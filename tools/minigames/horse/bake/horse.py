# horses: one soft body from joined shapes, posed by its joints; mane, tail and forelock as strands. about 1.6 m at the withers, facing +x
from hk import *
from skimage.measure import marching_cubes
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
class SDF:
    def __init__(s):s.P=[]
    def cap(s,a,b,ra,rb,k=.06,fl=1.):s.P.append(('c',np.array(a,float),np.array(b,float),ra,rb,k,fl));return s
    def ell(s,c,r,k=.08,rot=0):s.P.append(('e',np.array(c,float),np.array(r,float),rot,0,k,1));return s
    def mesh(s,lo,hi,h):
        ax=[np.arange(a,b,h,dtype=np.float32) for a,b in zip(lo,hi)];p=np.stack(np.meshgrid(*ax,indexing='ij'),-1);D=np.full(p.shape[:3],9.,np.float32)
        for t,a,b,c,d,k,fl in s.P:
            if t=='c':
                q=p*[1,1/fl,1];A=a*[1,1/fl,1];B_=b*[1,1/fl,1];ba=B_-A;u=np.clip(((q-A)@ba)/(ba@ba),0,1);e=(np.linalg.norm(q-A-u[...,None]*ba,axis=-1)-(c+(d-c)*u))*min(1,fl)
            else:
                q=p-a;cs,sn=math.cos(c),math.sin(c);q=np.stack([q[...,0]*cs+q[...,2]*sn,q[...,1],-q[...,0]*sn+q[...,2]*cs],-1);k0=np.linalg.norm(q/b,axis=-1);e=k0*(k0-1)/(np.linalg.norm(q/(b*b),axis=-1)+1e-6)
            D=smin(D,e,k).astype(np.float32)
        v,f,n,_=marching_cubes(D,0);return v*h+np.array(lo),f[:,::-1]
NECK=dict(up=((1.02,0,1.92),(1.50,0,1.80)),graze=((1.16,0,.80),(1.36,0,.32)),look=((1.08,0,1.80),(1.56,0,1.66)),run=((1.22,0,1.72),(1.74,0,1.52)))
LEG=dict( # hip/shoulder is fixed; knee, fetlock, hoof as offsets in x and heights: fore l,r then hind l,r
 stand=(((.52,.60),(.52,.18),(.56,.05)),((.60,.60),(.60,.18),(.64,.05)),((-.86,.62),(-.78,.20),(-.74,.05)),((-.76,.62),(-.66,.20),(-.62,.05))),
 step=(((.74,.62),(.78,.20),(.84,.05)),((.44,.60),(.32,.19),(.34,.06)),((-.68,.62),(-.52,.20),(-.48,.05)),((-.98,.62),(-1.02,.20),(-1.0,.06))),
 run=(((1.02,.86),(1.32,.66),(1.42,.56)),((.86,.70),(.70,.42),(.58,.36)),((-1.02,.66),(-1.36,.42),(-1.44,.32)),((-.78,.60),(-.98,.24),(-1.04,.12))))
def build(name,neck='up',legs='stand',coat=(.16,.060,.022),point=(.010,.008,.007),mane=(.012,.009,.008),blaze=False,sock=(),foal=False,seed=0,dapple=0):
    r=np.random.default_rng(seed);S=SDF();poll,muz=[np.array(q,float) for q in NECK[neck]]
    S.ell((-.02,0,1.18),(.74,.285,.325),.1).ell((.46,0,1.17),(.36,.255,.36),.12).ell((-.62,0,1.24),(.40,.285,.35),.12).ell((.34,0,1.44),(.30,.10,.13),.12).ell((-.02,0,1.02),(.55,.27,.24),.12)
    sh=np.array([.55,0,1.30]);m=(sh+poll)/2+np.array([.02,0,.06 if neck!='graze' else .10]);S.cap(sh,m,.27,.185,.14,.62).cap(m,poll+[-.05,0,-.05],.185,.125,.08,.66)
    d=(muz-poll);L=np.linalg.norm(d);d/=L;u=np.array([-d[2],0,d[0]]);u=u if u[2]>0 or neck=='graze' else -u;u=u if neck!='graze' else np.array([abs(u[0]),0,u[2]])
    S.cap(poll-u*.02,poll+d*L*.45,.120,.105,.05,.78).cap(poll+d*L*.40,muz,.098,.062,.05,.80).ell(poll+d*.14-u*.075,(.125,.085,.125),.05).cap(muz-d*.03,muz+d*.015,.070,.060,.03,.92)
    for s_ in(-1,1):S.cap(poll+[0,s_*.055,0]+u*.05,poll+[0,s_*.075,0]+u*.21-d*.03,.036,.010,.025)
    yo=.155
    for i,((kx,kz),(fx,fz),(hx,hz)) in enumerate(LEG[legs]):
        s_=(-1,1)[i%2];y=s_*yo
        if i<2:S.cap((.50,s_*.14,1.12),(kx-.01,y,kz+.06),.135,.062,.08).cap((kx,y,kz+.07),(kx,y,kz-.05),.062,.054,.03).cap((kx,y,kz-.03),(fx,y,fz+.05),.044,.036,.03)
        else:S.cap((-.66,s_*.13,1.16),(-.60 if legs!='run' else -.72,s_*.15,.90),.21,.135,.10).cap((-.62 if legs!='run' else -.76,s_*.15,.92),(kx,y,kz),.13,.058,.06).cap((kx-.03,y,kz+.05),(kx+.01,y,kz-.06),.058,.052,.03).cap((kx,y,kz-.03),(fx,y,fz+.05),.046,.038,.03)
        S.cap((fx,y,fz+.06),(fx+(hx-fx)*.3,y,fz),.046,.044,.03).cap((fx+(hx-fx)*.2,y,fz),(hx,y,hz+.03),.042,.050,.03).cap((hx,y,hz+.03),(hx+.012,y,hz-.005),.056,.066,.02)
    v,f=S.mesh((-1.65,-.42,-.03),(1.95,.42,2.25),.020);z=v[:,2];c=np.ones((len(v),3))*np.array(coat);n0=np.sin(v[:,0]*9)*np.sin(v[:,2]*8+2)*np.sin(v[:,1]*7+1);c*=(1+.10*n0)[:,None]*(.80+.25*ss(.75,1.3,z))[:,None]
    if dapple:q=vn(v[:,0]*1,v[:,2]*1+v[:,1],.11,5,2);c*=(1+dapple*np.clip(q,-1,1))[:,None]
    leg=(np.abs(v[:,1])>.06)&(z<.78);lk=(1-ss(.42,.78,z))*leg;c=c*(1-lk[:,None])+np.array(point)*lk[:,None]
    for i in sock:(kx,_),(fx,fz),(hx,hz)=LEG[legs][i];q=(np.hypot(v[:,0]-fx,v[:,1]-(-1,1)[i%2]*yo)<.16)&(z<fz+.20);c[q]=(.72,.70,.66)
    for i in range(4):(_,_),(_,_),(hx,hz)=LEG[legs][i];q=(np.hypot(v[:,0]-hx,v[:,1]-(-1,1)[i%2]*yo)<.10)&(z<hz+.035);c[q]=(.05,.042,.036)
    q=v-poll;t=q@d;w=ss(L*.72,L*1.0,t)*(np.linalg.norm(q-t[:,None]*d,axis=1)<.16)*(t>0)*(t<L+.12);c=c*(1-.75*w[:,None])+np.array((.03,.024,.022))*.75*w[:,None]
    if blaze:q2=(t>.05)&(t<L*.92)&(np.abs(v[:,1])<.032+.012*np.sin(t*14))&(((v-poll)@u)>.03);c[q2]=(.74,.72,.68)
    obs=[pat(mesh(name,v,f.astype(np.int32),HM['coat'],True),'col',np.clip(c,0,1))]
    fa=v[f];
    if (np.cross(fa[:,1]-fa[:,0],fa[:,2]-fa[:,0])*(fa.mean(1)-[0,0,1.1])).sum()<0:obs[0].data.flip_normals()
    e=K()
    for s_ in(-1,1):p=poll+d*.17+u*.022+[0,s_*.082,0];e.sph(Tr(*p),.026,(.006,.004,.003),10,7);p=muz+d*.02+u*.018+[0,s_*.042,0];e.sph(Tr(*p),.017,(.008,.006,.006),8,6)
    obs.append(e.done('eye',HM['eye'],0,60))
    V=[];Q=[] # strands: ribbons
    def st(p,dirs,ln,w0,k):
        n=5;p=np.array(p,float);pts=[p]
        for i in range(n):p=p+np.array(dirs(i/n))*ln/n;pts.append(p)
        b=np.array([r.normal()*.6,1,0]) if k else np.array([1,r.normal()*.5,0]);b=b/np.linalg.norm(b)
        for i in range(n):wa,wb=w0*(1-i/n*.6),w0*(1-(i+1)/n*.75);V.extend([pts[i]-b*wa,pts[i]+b*wa,pts[i+1]+b*wb,pts[i+1]-b*wb])
        Q.extend([r.uniform(.6,1.5)]*n)
    back=-.9 if legs=='run' else -.10
    for i in range(900): # the mane falls to one side off the crest
        t=r.random();a=m if t<.5 else None;p=(sh+[-.12,0,.24])*(1-t)**2+2*t*(1-t)*(m+[-.10 if neck!='graze' else .02,0,.24 if neck!='graze' else .17])+t*t*(poll+[-.06,0,.10]);s_=1 if r.random()<.85 else -1;st(p+[0,r.normal()*.015,0],lambda q:(back*(1-.3*q)+r.normal()*.08,s_*(.62-.45*q),-.35-.8*q if legs!='run' else .1-.5*q),r.uniform(.24,.42),.011,False)
    for i in range(60):st(poll+[.02,r.normal()*.03,.09],lambda q:tuple(d*.9+u*(.22-.3*q)+[0,r.normal()*.08,0]),r.uniform(.12,.24),.008,True)
    for i in range(420):st((-1.0+r.normal()*.02,r.normal()*.028,1.36+r.normal()*.03),(lambda q:(-1.0+.2*q+r.normal()*.10,r.normal()*.10,.12-.75*q)) if legs=='run' else (lambda q:(-.55*(1-q)**2-.03+r.normal()*.04,r.normal()*.05,-.25-.95*q)),r.uniform(.62,1.05),.009,True)
    o=mesh(name+'h',np.array(V),np.arange(len(V)).reshape(-1,4),HM['hair']);pat(o,'col',np.clip(np.repeat(Q,4)[:,None]*np.array(mane),0,1));obs.append(o)
    for q in obs:
        for vv in(q.data,):n_=len(vv.vertices);a=np.zeros(n_*3,np.float32);vv.vertices.foreach_get('co',a);a=a.reshape(-1,3)*[.90,1.02,1.03];vv.vertices.foreach_set('co',a.astype(np.float32).ravel());vv.update()
    return obs
HM={}
def horses():
    n=N('coat');p=n.pos();c=n.mix(n.ramp(n.noise(3,4,p),.35,.7),at(n),n.mix(1,at(n),(.70,.66,.62),'MULTIPLY'));m=n.bsdf(c,.62,bump=n.noise(60,2,p),bs=.05,bd=.01);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Sheen Weight'].default_value=.25;b.inputs['Coat Weight'].default_value=.04;b.inputs['Coat Roughness'].default_value=.4;HM['coat']=m;HM['hair']=vc('hair',.45,0,0,0);HM['eye']=vc('eye',.06,0,0,0,1.)
    BAY=dict(coat=(.095,.034,.013));CH=dict(coat=(.19,.062,.018),point=(.15,.05,.016),mane=(.25,.10,.04));GR=dict(coat=(.40,.40,.395),point=(.13,.13,.135),mane=(.55,.54,.52),dapple=.22);PA=dict(coat=(.40,.235,.085),point=(.36,.22,.09),mane=(.78,.70,.55));BL=dict(coat=(.020,.016,.015))
    return dict(bay=build('bay','up','stand',**BAY,sock=(2,),blaze=True,seed=1),chg=build('chg','graze','step',**CH,sock=(0,2,3),blaze=True,seed=2),gry=build('gry','look','stand',**GR,seed=3),pal=build('pal','graze','stand',**PA,seed=4,sock=(3,)),blk=build('blk','up','step',**BL,seed=5),bayg=build('bayg','graze','step',**BAY,seed=6),run1=build('run1','run','run',**CH,seed=7,blaze=True,sock=(1,2)),run2=build('run2','run','run',**BAY,seed=8),run3=build('run3','run','run',**GR,seed=9))
if __name__=='__main__':
    sc=reset();H=horses()
    for i,(k,q) in enumerate(H.items()):
        for o in q:o.location=((i%5)*3.4,(i//5)*4.0,0)
    mesh('g',[(-90,-90,0),(120,-90,0),(120,190,0),(-90,190,0)],[(0,1,2,3)],flat('g',(.10,.14,.05)));sunl((-.6,-.5,.45),(1,.85,.65),4);world(TEX+'qwantani_sunset_puresky_4k.hdr',0,(1,1,1),.6);shoot('horse',{'t':((6.6,-13.5,3.2),(6.6,1.,1.0),62)})
