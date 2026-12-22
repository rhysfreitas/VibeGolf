# What moves in the three scenes, each a mesh with its scene's own light baked to its corners (bl.py `bakemesh`, read by
# scene-bits.js `cornerMesh`), and the marks that come and go, as pictures with alpha.   python3 parts.py [gk|wf|dm]
#   gk: gopher, mound, clod (the dug trail), mallet     wf: tanker, sock, balloon, scorch.webp     dm: cement, leaks.webp, breach.webp
from wf_parts import *
import pack
A=paths.REPO+'assets/trouble/';os.makedirs(A,exist_ok=True)
SUN={'gk':((42,40,(1,.93,.80),3.4,.7),'kloofendal_48d_partly_cloudy_puresky',.85),'wf':((302,24,(1,.72,.42),4.6,1.2),None,.85),'dm':((36,40,(1,.94,.84),3.7,.6),'qwantani_afternoon_puresky',.62)}
def start(s,ground):
    sc=reset();su,h,k=SUN[s]
    if h:world(TEX+h+'.exr',150 if s=='dm' else 0,(1,1,1),k)
    else:
        w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(.66,.58,.48,1);b.inputs[1].default_value=k
    sun(*su);mesh('g',[(-90,-90,-.02),(90,-90,-.02),(90,90,-.02),(-90,90,-.02)],[(0,1,2,3)],flat('g',ground,.9));sc.view_settings.view_transform='Standard';sc.view_settings.look='None';sc.view_settings.exposure=-1.5;return sc
def bake(s,name,o,M=None,spp=64):
    f=A+name+'.mesh';bakemesh([[o]],[M or Matrix()],f,spp);b=bytearray(open(f,'rb').read());n=np.frombuffer(b,np.uint32,1)[0];c=np.frombuffer(bytes(b[8+n*6:]),np.uint8).reshape(-1,3)/255.;l=np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)*2**1.5
    b[8+n*6:]=np.round(pack.tone(s,l)*255).astype(np.uint8).tobytes();open(f,'wb').write(b);o.hide_render=True;o.location=(0,0,-500);print(name,n//3,'triangles',len(b)//1024,'KB')
def noisy(o,k,f,seed=0,z=1):
    from mathutils import noise as mn
    for v in o.data.vertices:p=v.co.copy();d=k*mn.noise(p*f+Vector((seed,0,0)))+k*.5*mn.noise(p*f*2.7+Vector((0,seed,0)));v.co+=p.normalized()*d
def gk():
    start('gk',(.14,.27,.055));fur=N('fur');at=fur.n('Attribute');at.attribute_name='col';pp=fur.pos();F=fur.bsdf(fur.mix(fur.ramp(fur.noise(9,5,pp),.3,.7),fur.mix(1,at.outputs[0],(.62,.55,.5),'MULTIPLY'),at.outputs[0]),.75)
    b=B();BR=(.36,.19,.085);LT=(.60,.40,.23);S=lambda c,r,col=BR,n=14,m=9:sph(b,c,r,col,n,m)
    S((0,0,.62),(.37,.34,.62),BR,20,14);S((0,-.10,.55),(.29,.29,.48),LT,18,12);S((0,-.03,1.20),(.33,.34,.33),BR,20,14);S((0,-.22,1.20),(.17,.19,.15));S((0,-.02,1.50),(.10,.12,.06),(.24,.12,.05));S((-.17,-.22,1.10),(.19,.17,.16),LT);S((.17,-.22,1.10),(.19,.17,.16),LT);S((0,-.415,1.24),(.065,.045,.05),(.06,.03,.025),10,7)
    for s in(-1,1):
        S((s*.29,.05,1.44),(.065,.04,.07));S((s*.29,.015,1.44),(.038,.025,.042),(.50,.24,.18),8,6);S((s*.15,-.30,1.31),(.062,.04,.075),(.004,.004,.005),10,7);S((s*.137,-.336,1.335),(.018,.012,.018),(1,1,1),6,4);S((s*.34,-.24,.66),(.10,.18,.10));[S((s*(.28+.05*j),-.42,.62),(.022,.05,.022),(.75,.66,.5),6,4) for j in range(3)];S((s*.15,-.31,1.41),(.09,.03,.022),(.16,.07,.03),8,5)
        b.box(T(s*.045,-.385,.89),.080,.03,.21,(.92,.90,.80))
    bake('gk','gopher',smooth(b.obj('gopher',F),40))
    D=texmat('dirt','brown_mud_leaves_01',1/2,.55,1.0,(.13,.075,.04),.6,.95,.6,.15);m=B();m.lathe(Matrix(),[(1.5,-.14),(1.2,.08),(.86,.26),(.62,.34),(.5,.28),(.40,.0),(.01,-.1)],26);o=m.obj('mound',D,True);noisy(o,.09,3.1)
    ob=[o]
    for i in range(26):
        a=random.random()*6.283;r=random.uniform(.9,2.1);bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=random.uniform(.06,.17),location=(r*math.cos(a),r*math.sin(a),.03));q=bpy.context.object;q.data.materials.append(D);ob.append(q)
    bpy.ops.object.select_all(action='DESELECT');[q.select_set(True) for q in ob];bpy.context.view_layer.objects.active=o;bpy.ops.object.join();bake('gk','mound',bpy.context.object)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1);o=bpy.context.object;noisy(o,.32,1.6,3);o.data.materials.append(D);bake('gk','clod',o)
    q=B();q.lathe(Matrix(),[(.001,-.7),(.12,-.7),(.12,-.45),(.10,-.4),(.09,1.75),(.12,1.8),(.10,1.95),(.001,1.97)],14,(.42,.26,.12));H=Matrix.Translation((0,0,-.8))@Matrix.Rotation(math.pi/2,4,'Y');q.lathe(H,[(.001,-.92),(.52,-.90),(.60,-.82),(.60,-.62)],26,(.85,.80,.70));q.lathe(H,[(.60,-.62),(.57,-.55),(.57,.55),(.60,.62)],26,(.62,.035,.018));q.lathe(H,[(.60,.62),(.60,.82),(.52,.90),(.001,.92)],26,(.85,.80,.70));bake('gk','mallet',smooth(q.obj('mallet',vcmat('p',.35,0,.15)),35))
def wf():
    start('wf',(.36,.27,.13));t=tanker(Matrix());t.location=(0,0,2.8);bake('wf','tanker',t,Matrix.Translation((0,0,2.8)))
    s=B();k=20
    for j in range(13):
        t=j/12;r=.20-.10*t
        for i in range(k):a=i*2*math.pi/k;s.v.append((.06+1.25*t,.06*math.sin(t*6)+r*math.cos(a),6-.36*t*t+r*math.sin(a)*(1-.15*t)))
    for j in range(12):
        for i in range(k):s.f.append((j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i));s.c.append((.88,.20,.02) if j//3%2==0 else (.88,.86,.82))
    n=N('cloth');at=n.n('Attribute');at.attribute_name='col';a=n.n('BsdfTranslucent');d=n.n('BsdfDiffuse');n.l(at.outputs[0],a.inputs[0]);n.l(at.outputs[0],d.inputs[0]);m=n.n('MixShader');m.inputs[0].default_value=.4;n.l(d.outputs[0],m.inputs[1]);n.l(a.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);bake('wf','sock',s.obj('sock',n.m,True),Matrix.Translation((0,0,6)))
    q=B();q.lathe(Matrix(),[(.001,-1.12)]+[(math.sin(t)*(1-.10*math.cos(t)),-1.12*math.cos(t)) for t in np.linspace(.15,2.86,22)]+[(.12,1.22),(.10,1.30),(.20,1.42),(.001,1.40)],36,(.02,.22,.75));o=q.obj('balloon',flat('rub',(.02,.20,.72),.12),True);o.location=(0,0,3);bake('wf','balloon',o,Matrix.Translation((0,0,3)))
    y,x=np.mgrid[0:256,0:256]/127.5-1;r=np.hypot(x,y);e=r+.16*vnoise(x*9,y*9,4,3,4)+.05*vnoise(x*9,y*9,.8,4,3);al=(1-ss(.74,.92,e))*.96;k=np.clip(.5+.5*vnoise(x*9,y*9,1.1,5,5),0,1)[...,None];c=pack.tone('wf',np.array([.008,.007,.006])*(1-k)+np.array([.075,.06,.048])*k);ed=np.clip(1-np.abs(e-.80)/.10,0,1)[...,None]*.5;c=c*(1-ed)+pack.tone('wf',np.array([.12,.05,.018]))*ed;save('scorch',c,al)
def save(n,c,a):cv2.imwrite(A+n+'.webp',(np.dstack([c[...,::-1],a])*255).clip(0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,90])
def dm():
    start('dm',(.40,.39,.36));bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=1);o=bpy.context.object;noisy(o,.42,1.5,2);o.data.materials.append(flat('cem',(.30,.295,.28),.38));smooth(o,60);o.location=(0,0,3);bake('dm','cement',o,Matrix.Translation((0,0,3)))
    out=[]
    for st in(1,2,3): # 14 m along the dam by 26 m down its face, the leak 4 m from the top: wet concrete, the hole, star cracks
        W,H=224,416;al,dw=np.meshgrid((np.arange(W)+.5)/W*14-7,(np.arange(H)+.5)/H*26-4);wd=(.7+.75*st)+dw*(.05+.03*st);n5=vnoise(al*0,dw,5,60,2);wet=np.where(dw>-1.5-.6*st,1,0)*(1-ss(.72,1.15,np.abs(al+.5*n5)/np.maximum(wd,.3)+.22*vnoise(al,dw*.2,1.2,61,3)))*(1-ss(17,22,dw));dk=np.zeros_like(al)
        hd=np.hypot(al,dw);an=np.arctan2(dw,al);ho=1-ss(.80,1.,hd/((.45+.38*st)*(1+.25*np.sin(an*5+st)+.15*np.sin(an*9))))
        for k in range(4+3*st):
            aa=k*6.283/(4+3*st)+.4*st;ln=1.6+1.5*st;tt=al*math.cos(aa)+dw*math.sin(aa);ct=-al*math.sin(aa)+dw*math.cos(aa)+.35*np.sin(tt*2.7+k);w=.15*(1-tt/ln)+.03;dk=np.maximum(dk,((tt>0)&(tt<ln))*(1-ss(.6,1.3,np.abs(ct)/np.maximum(w,.01))))
        d=np.maximum(ho,dk*.92);a=np.maximum(wet*.60,d);out.append(np.dstack([np.ones_like(a)*.075*(1-d)+.012]*3+[a]))
    im=np.hstack(out);save('leaks',im[...,:3],im[...,3])
    y,x=np.mgrid[0:384,0:384]/191.5-1;r=np.hypot(x,y);an=np.arctan2(y,x);e=r/(.60+.09*np.sin(an*3+1)+.07*np.sin(an*7)+.05*np.sin(an*13+2));e+=.10*vnoise(x*8,y*8,1.2,7,4);h=1-ss(.94,1.0,e);rim_=np.clip(1-np.abs(e-1.06)/.10,0,1);dk=np.zeros_like(r)
    for k in range(13):aa=k*.483+.2*math.sin(k*5);tt=x*math.cos(aa)+y*math.sin(aa);ct=-x*math.sin(aa)+y*math.cos(aa)+.03*np.sin(tt*21+k*3)+.018*np.sin(tt*47);ln=.85+.14*math.sin(k*7);dk=np.maximum(dk,(tt>.3)*(tt<ln)*(1-ss(.5,1.2,np.abs(ct)/np.maximum(.030*(1-tt/ln)+.004,.002))))
    c=np.ones(r.shape+(3,))*.012;g=vnoise(x*8,y*8,.5,9,4)[...,None]*.1+.52;m=(rim_*(1-h)*(1-dk))[...,None];c=c*(1-m)+g*np.array([1,.97,.90])*m;save('breach',c,np.maximum(np.maximum(h,dk*.95),rim_*.9))
if __name__=='__main__':
    for s in sys.argv[1:] or('gk','wf','dm'):random.seed(4);globals()[s]()
