# The Sky Islands: the crumbs of the great tableland. It tore loose and rose; what broke off its edge on the way up hangs in
# its lee, each a piece of the same beds. Its river still pours off. Only what never comes near is here: the tableland, its
# bigger pieces, two that hang off to the sides. The islands you hop to are live (isle.py, props.py; hop-sky.js).
# python3 sky.py wide|screen name W H spp ; then pack.py sky eye name marches the cloud round it
from ih import *
import sys
view,out,W,H,spp=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6]);sc=reset();random.seed(5);np.random.seed(5);rg=np.random.default_rng(8)
SUN=(.80,.20,-.46);sun(SUN,6.8,(1.,.82,.58),.012);sky((.16,.33,.74),(.66,.74,.84),(.95,.88,.80),.9)
def stone(k=1.):
    n=N('stone%g'%k);p=n.pos();a=n.img(TEX+'rock_face_03_d.jpg',p,1/(9*k));b=n.img(TEX+'cliff_side_d.jpg',p,1/(23*k));c=n.mix(.5,a,b);c=hsv(n,c,.8,1.75);c=n.mix(.5,c,(.64,.54,.43))
    bed=n.noise(1,3,n.scale(p,(.02/k,.02/k,.42/k)));c=n.mix(n.ramp(bed,.40,.62),n.mix(1,c,(1.,.85,.66),'MULTIPLY'),n.mix(1,c,(.86,.92,1.),'MULTIPLY'));b2=n.noise(1,3,n.scale(p,(.03/k,.03/k,1.1/k)));c=n.mix(n.math('MULTIPLY',n.ramp(b2,.50,.70),.55),c,n.mix(1,c,(.66,.50,.40),'MULTIPLY'))
    st=n.noise(1,4,n.scale(p,(.55/k,.55/k,.035/k)));c=n.mix(n.math('MULTIPLY',n.ramp(st,.52,.72),.6),c,n.mix(1,c,(.38,.34,.30),'MULTIPLY'))
    g=n.n('NewGeometry');z=n.n('SeparateXYZ');n.l(g.outputs['Normal'],z.inputs[0]);up=n.ramp(n.math('ADD',z.outputs[2],n.math('MULTIPLY',n.math('SUBTRACT',n.noise(.8/k,4,p),.5),.55)),.36,.62)
    gr=n.mix(n.ramp(n.noise(.22/k,4,p),.38,.62),(.085,.17,.025),(.20,.24,.05));gr=n.mix(n.ramp(n.noise(3/k,4,p),.35,.7),gr,(.055,.11,.02));c=n.mix(up,c,gr)
    ao=n.n('AmbientOcclusion');ao.inputs['Distance'].default_value=3*k;ao.samples=4;c=n.mix(1,c,n.mix(n.ramp(ao.outputs[1],.25,.85),(.35,.30,.28),(1,1,1)),'MULTIPLY')
    w=n.n('RGBToBW');n.l(a,w.inputs[0]);h=n.math('ADD',w.outputs[0],n.math('MULTIPLY',n.noise(1.1/k,7,p,.62),1.));m=n.bsdf(c,.9,bump=h,bs=.9,bd=.55*k);m.pass_index=1;return m
M2,M4,M9=stone(2.),stone(4.),stone(9.);BIG=[]
def big(name,x,d,y,r,D,s,hh,m,v):
    def hl(X,Dn,f):return np.maximum(hh*(np.exp(-((X+.25*r)**2+(Dn-.1*r)**2)/(.34*r)**2)+.55*np.exp(-((X-.42*r)**2+(Dn-.3*r)**2)/(.26*r)**2))*(.62+.75*(1-np.abs(N1(X+s*99,Dn,r*.42,6)))+.12*N2(X,Dn,r*.1,4))+.03*r*N2(X,Dn,r*.3,4)-.05*r*ss(.9,1,f),-.1*r)
    BIG.append((rockisle(name,(x,d,y,r,s),D,m,v,bed=r*.085,blk=(6.5,2.8),taper=.10,wild=1.9,hill=(hh*1.9,hl)),r))
big('mother',-400,980,40,235,300,2.2,62,M9,3.6);big('b1',300,560,30,58,120,5.1,14,M4,1.2);big('b2',150,860,62,66,150,7.7,20,M4,1.4);big('b3',-150,620,-28,46,95,3.9,8,M4,1.);big('b4',560,980,70,110,210,1.1,46,M9,2.4);big('b5',-215,330,8,30,70,9.2,5,M2,.8);big('b6',30,1500,84,120,240,4.4,60,M9,3.)
big('s1',-168,186,2,22,58,6.3,3,M2,.6);big('s2',212,240,-16,27,66,2.9,4,M2,.7);big('b7',420,640,-40,40,90,8.1,8,M4,1.)
# ---- a wood on every top: the same leaning trees as on the ones you hop to
t1=proto(model('island_tree_02'),'tree');t2=proto(model('tree_small_02'),'tree2')
for m in bpy.data.materials:
    if m.node_tree and any(w in m.name.lower() for w in('leaf','leaves','tree','branch','twig')):
        for b in [q for q in m.node_tree.nodes if q.type=='BSDF_PRINCIPLED']:
            l=b.inputs['Base Color'].links;t=m.node_tree
            if not l:continue
            h=t.nodes.new('ShaderNodeHueSaturation');h.inputs['Value'].default_value=1.5;h.inputs['Saturation'].default_value=1.1;t.links.new(l[0].from_socket,h.inputs['Color']);t.links.new(h.outputs[0],b.inputs['Base Color'])
P=[];S=[]
for o,r in BIG:
    v,n=norms(o);u=np.nonzero((n[:,2]>.72)&(v[:,2]>np.quantile(v[:,2],.45)))[0];w=N3(v[u,0],v[u,1],r*.35,3);u=u[(w>.1)];m=int(min(len(u),26 if r<40 else 110 if r<80 else 420));k=rg.choice(u,m,replace=False);P.append(v[k]-[0,0,.3]);S.append(rg.uniform(.7,1.35,m)*(5.5 if r<40 else 8.5))
P=np.concatenate(P);h0=(t1['h']+t2['h'])/2;scatter('wood',[t1,t2],P,np.c_[rg.normal(0,.06,len(P)),rg.normal(.1,.06,len(P)),rg.uniform(0,6.28,len(P))],np.concatenate(S)/h0)
# ---- its river, off the edge into the air: strands that spread and thin, over a paler veil
def fallmat(name,fx,lo,hi,es):
    n=N(name);uv=n.n('UVMap').outputs[0];sp=n.n('SeparateXYZ');n.l(uv,sp.inputs[0]);a=n.noise(1,6,n.scale(uv,(fx,1.6,1)),.68);b=n.noise(1,4,n.scale(uv,(fx*2.7,5,1)),.6);nz=n.math('ADD',n.math('MULTIPLY',a,.7),n.math('MULTIPLY',b,.3));ed=n.math('MULTIPLY',n.ramp(sp.outputs[0],0,.3),n.ramp(sp.outputs[0],1,.7));thin=n.ramp(sp.outputs[1],1.,.25)
    al=n.math('MULTIPLY',n.math('MULTIPLY',n.ramp(nz,lo,hi),ed),thin);m=n.bsdf(n.mix(n.ramp(b,.35,.65),(.62,.74,.88),(.98,.99,1.)),.7,emit=(.8,.9,1.),es=es,alpha=al);m.pass_index=9;return m
F1,F2=fallmat('strands',9,.40,.60,.22),fallmat('veil',4,.30,.75,.12)
def fall(x,d,z,w,h,lean=(6,0)):
    for mat,kw,of in((F2,1.5,1.5),(F1,1.,0)):
        v=[];n=34;c=9
        for j in range(n+1):
            u=j/n;ww=w*kw*(1+1.5*u*u)
            for i in range(c+1):q=i/c-.5;v.append((x+q*ww+lean[0]*u*u,d+of-10*math.sin(min(1,u*3)*1.57)-lean[1]*u-3*math.cos(q*3),z-h*u))
        f=[(j*(c+1)+i,j*(c+1)+i+1,(j+1)*(c+1)+i+1,(j+1)*(c+1)+i) for j in range(n) for i in range(c)];o=mesh('fall',v,f,mat,True);uv=o.data.uv_layers.new(name='UVMap');uv.data.foreach_set('uv',np.array([((l%(c+1))/c,(l//(c+1))/n) for q in f for l in q],np.float32).ravel())
fall(-330,752,36,17,330,(16,0));fall(-462,790,38,9,280,(12,0));fall(-262,805,32,6,260,(9,0));fall(318,503,29,4,120,(5,0));fall(-205,302,7,2.2,62,(3,0))
eye(view);shoot(OUT+out,W,H,spp)
