# Wedge Ladder look test: what both scenes share. game (x right, d downrange, y up) -> blender (x,d,y)
import paths
import ts
from ts import *
from build import texmat,vcmat,rod,path,sph,wheel,smooth,bevel
import time
YD=.9144;RW=22*YD;RUNGS=[40,50,60,70,80,90,100,110,120];BAND=4*YD;t0=time.time();rg=np.random.default_rng(5);random.seed(5)
EYES={'wide':(2700,1080),'game':(1280,592),'screen':(2560,1498)} # wide, screen: the game's two pictures (wedge-stage.js EYES says the same); game: a quick look
_G={}
def vnoise(x,d,s,seed,oct=4,rough=.5): # ts.vnoise with its grids kept (thousands of single points here), straight lines for a single point
    from scipy.ndimage import map_coordinates
    o=0;a=1;t=0
    for k in range(oct):
        i=seed*31+k
        if i not in _G:_G[i]=np.random.default_rng(i).standard_normal((256,256)).astype(np.float32)
        q=s/2**k;o=o+a*map_coordinates(_G[i],[np.asarray(x)/q+17.3*k,np.asarray(d)/q+9.1*k],order=1 if (k>2 or np.size(x)<4) else 3,mode='grid-wrap');t+=a*a;a*=rough
    return o/np.sqrt(t)
def kind(m,i):m.pass_index=i;return m # what moves in the picture (plate.js, wedge-stage.js)
def clock(s):print(s,round(time.time()-t0,1),flush=True)
def wcam(e): # wedge-ladder.js: 8 back, 4.5 up, ball at .92, 36 degrees; or the projector's eye
    c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.clip_end=60000;c.clip_start=.1;o=link(bpy.data.objects.new('c',c));bpy.context.scene.camera=o
    if e=='screen':c.angle=2*math.atan(.585);c.shift_y=-.115/1.17;o.location=(0,0,4.5);o.rotation_euler=(math.pi/2,0,0);return o
    if e=='air':c.sensor_fit='AUTO';c.angle=math.radians(56);o.location=(-60,-62,62);o.rotation_euler=(Vector((6,82,-4))-o.location).to_track_quat('-Z','Y').to_euler();return o
    vf=36;c.angle=math.radians(vf);p=math.atan2(4.5,8)-math.atan((2*.92-1)*math.tan(math.radians(vf/2)));o.location=(0,-8,4.5);o.rotation_euler=Vector((0,100,-100*math.tan(p))).to_track_quat('-Z','Y').to_euler();return o
def at(n,name='col'):a=n.n('Attribute');a.attribute_name=name;return a.outputs[0]
def sep(n,v):s=n.n('SeparateXYZ');n.l(v,s.inputs[0]);return s.outputs
def ao(n,dist=1.,a=.35,b=.95):o=n.n('AmbientOcclusion');o.samples=6;o.inputs['Distance'].default_value=dist;return n.ramp(o.outputs['AO'],a,b)
def model(m,**k): # a Poly Haven scan as a list of single-object tuples
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=paths.HERE+f'models/{m}/{m}.gltf');new=[o for o in bpy.data.objects if o not in before];bpy.context.view_layer.update();out=[]
    for o in new:
        if o.type=='MESH':
            M=o.matrix_world.copy();o.parent=None;o.data=o.data.copy();o.data.transform(M);o.matrix_world=Matrix();v=np.array([q.co for q in o.data.vertices]);lo,hi=v.min(0),v.max(0);o.data.transform(Matrix.Translation((-(lo[0]+hi[0])/2,-(lo[1]+hi[1])/2,-lo[2])));o['h']=float(hi[2]-lo[2]);o['w']=float(max(hi[0]-lo[0],hi[1]-lo[1]));out.append((o,))
        else:bpy.data.objects.remove(o)
    hide(out);return out
def maple(seed,leaf,bark,n=24000,ls=.034,spread=.50,plates=26):
    """a Japanese maple 1 unit tall: forked low, long limbs, the crown in flat layered plates"""
    r=np.random.default_rng(seed);b=B();fork=r.uniform(.16,.26);tube(b,[(0,0,-.05),(.012,0,.08),(-.01,.012,fork)],.034,.024,9);P=[];Q=[];K=[];C=[]
    lim=[(a+r.uniform(-.4,.4),r.uniform(.55,1)) for a in np.arange(5)*1.257]
    for i in range(plates):
        a,l=lim[i%5];a+=r.uniform(-.55,.55);z=r.uniform(.34,.97);q=spread*math.sqrt(max(.04,1-((z-.42)/.60)**2))*r.uniform(.35,1.0);C.append((np.array([q*math.cos(a),q*math.sin(a),z]),r.uniform(.11,.20)));c=C[-1][0]
        if i<18:m=c*np.array([.5,.5,1])*np.array([1,1,.72])+np.array([0,0,.03]);tube(b,[(0,0,fork-.02),tuple(m*np.array([.6,.6,.85])),tuple(m),tuple(c-np.array([0,0,.02]))],.013,.002,5)
    w=np.array([q[1]**2 for q in C]);w/=w.sum()
    for (c,R_),k in zip(C,r.multinomial(n,w)):
        a=r.uniform(0,6.283,k);q=np.sqrt(r.random(k));x=q*np.cos(a);y=q*np.sin(a);edge=1+.22*np.sin(a*5+c[0]*30)+.12*np.sin(a*11);z=.30*(1-q*q)*r.uniform(-.2,1,k)-.10*q*q;P.append(c+np.stack([x*edge,y*edge,z],1)*R_*1.25);nn=np.stack([x*.5,y*.5,np.ones(k)],1)+r.standard_normal((k,3))*.55;Q.append(nn/np.linalg.norm(nn,axis=1,keepdims=True));K.append(np.clip(.78+.5*z/.3+.14*r.standard_normal(k),.45,1.3))
    v,f=cards(np.concatenate(P),np.concatenate(Q),ls*.5,r,.7);return b.obj('mt',bark,True),mesh('ml',v,f,leaf,col=np.concatenate(K)[:,None]*np.ones((1,3)))
def lmat(name,cols,tr=.45): # leaves whose hue goes by the tree
    n=N(name);o=n.n('ObjectInfo');r=n.n('ValToRGB');e=r.color_ramp.elements;e[0].position=0;e[0].color=(*cols[0],1);e[1].position=1;e[1].color=(*cols[-1],1)
    for i,c in enumerate(cols[1:-1]):q=e.new((i+1)/(len(cols)-1));q.color=(*c,1)
    n.l(o.outputs['Random'],r.inputs[0]);c=n.mix(1,r.outputs[0],at(n),'MULTIPLY');c=n.mix(n.math('MULTIPLY',n.noise(.9,3,n.pos()),.45),c,hsv(n,c,.525,1,1.35));p=n.n('BsdfPrincipled');n.l(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.5;t=n.n('BsdfTranslucent');n.l(n.mix(1,c,(1.5,1.25,.8),'MULTIPLY'),t.inputs[0]);m=n.n('MixShader');m.inputs[0].default_value=tr;n.l(p.outputs[0],m.inputs[1]);n.l(t.outputs[0],m.inputs[2]);n.l(m.outputs[0],n.out.inputs[0]);return n.m
class Roofs: # curved tile roofs: rib = metres along the eave, so the tiles run down every slope
    def __init__(s,mat,edge):s.m=mat;s.e=edge;s.k=0
    def roof(s,M,w,d,h,lift=.5,ridge=None,n=44,curve=1.42,thick=.28,gable=0):
        X=np.sin(np.linspace(-math.pi/2,math.pi/2,n))*w/2;Y=np.sin(np.linspace(-math.pi/2,math.pi/2,n))*d/2;YY,XX=np.meshgrid(Y,X,indexing='ij');ex=(w/2-np.abs(XX)) *(1 if not gable else gable);ey=d/2-np.abs(YY);e=np.minimum(ex,ey);H_=min(w*(1 if not gable else gable),d)/2;t=np.clip(e/H_,0,1);Z=h*(t**curve*.72+t*.28);cr=(np.abs(XX)/(w/2))**5*(np.abs(YY)/(d/2))**5;al=np.maximum((np.abs(XX)/(w/2))**7*(1-t),(np.abs(YY)/(d/2))**7*(1-t));Z=Z+lift*cr+lift*.10*al
        side=(ex<ey);rib=np.where(side,YY,XX);i=np.arange(n*n).reshape(n,n);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
        V=np.stack([XX,YY,Z],-1).reshape(-1,3);A=np.array(M);W=V@A[:3,:3].T+A[:3,3];o=mesh('roof%d'%s.k,W,f,s.m,True);s.k+=1;c=np.ones((len(V),4),np.float32);c[:,0]=rib.ravel();c[:,1]=e.ravel();c[:,2]=0;a=o.data.attributes.new('w','FLOAT_COLOR','POINT');a.data.foreach_set('color',c.ravel())
        # eave: the round tile ends' line, a dark soffit under it
        E=[(X[j],Y[0],Z[0,j]) for j in range(n)]+[(X[-1],Y[j],Z[j,-1]) for j in range(1,n)]+[(X[j],Y[-1],Z[-1,j]) for j in range(n-2,-1,-1)]+[(X[0],Y[j],Z[j,0]) for j in range(n-2,0,-1)];m=len(E);k=len(s.e.v)
        for x,y,z in E:s.e.v+=[tuple(M@Vector((x,y,z+.03))),tuple(M@Vector((x*.985,y*.985,z-thick))),tuple(M@Vector((x*.74,y*.74,z*.0-thick+h*.10)))]
        for j in range(m):q=(j+1)%m;s.e.f+=[(k+3*j,k+3*j+1,k+3*q+1,k+3*q),(k+3*j+1,k+3*j+2,k+3*q+2,k+3*q+1)];s.e.c+=[(.10,.09,.085),(.20,.10,.05)]
        rl=(w-H_*2/(1 if not gable else gable))/2
        if rl>.3: # ridge, ending in upturned tiles
            zt=h+.02;[s.e.box(M@T(0,0,zt+u*.16),2*rl+.5-u*.1,.62-.13*u,.18,(.11,.115,.12)) for u in range(3)]
            for q in(-1,1):s.e.box(M@T(q*(rl+.25),0,zt-.1),.30,.75,1.0,(.12,.125,.13));path(s.e,[tuple(M@Vector(v)) for v in((q*(rl+.2),0,zt+.7),(q*(rl+.45),0,zt+1.0),(q*(rl+.35),0,zt+1.4))],.12,(.12,.125,.13),6)
        for a in(-1,1):
            for b in(-1,1): # hips
                u=np.linspace(1,(rl if rl>0 else 0)/(w/2),9);P=[]
                for q in range(9):tt=q/8;x=a*((w/2)*(1-tt)+max(rl,0)*tt);y=b*(d/2)*(1-tt);ee=min(w/2-abs(x),d/2-abs(y))/H_;ee=min(max(ee,0),1);P.append(tuple(M@Vector((x,y,h*(ee**curve*.72+ee*.28)+lift*(abs(x)/(w/2))**5*(abs(y)/(d/2))**5+.12))))
                path(s.e,P,.16*min(1,w/14)+.04,(.115,.12,.125),6)
def tilemat(name,a,b_,pitch=.34,rough=.42):
    n=N(name);w=n.n('SeparateColor');q=n.n('Attribute');q.attribute_name='w';n.l(q.outputs[0],w.inputs[0]);p=n.pos();rb=n.math('PINGPONG',w.outputs[0],pitch/2);rb=n.ramp(rb,0,pitch/2);sh=n.math('PINGPONG',w.outputs[1],.30);sh=n.ramp(sh,0,.05);c=n.mix(n.noise(.8,5,p),a,b_);c=n.mix(n.math('MULTIPLY',n.ramp(n.noise(.35,6,p,.65),.50,.70),.55),c,(.10,.105,.035));c=n.mix(n.ramp(rb,.0,.45),n.mix(1,c,(.28,.28,.30),'MULTIPLY'),c);return n.bsdf(c,rough,bump=n.math('ADD',n.math('MULTIPLY',rb,1.),n.math('MULTIPLY',sh,.25)),bs=.9,bd=.12)
def numeral(txt,x,d,y,h,mat,face=True,ext=.03,sx=1): # an upright (or flat) number
    c=bpy.data.curves.new('t','FONT');c.body=str(txt);c.align_x='CENTER';c.align_y='BOTTOM';c.size=h*1.38;c.extrude=ext;c.materials.append(mat);o=link(bpy.data.objects.new('t',c));o.location=(x,d,y);o.rotation_euler=(math.pi/2 if face else 0,0,0);o.scale=(sx,1,1);return o
def finish_args():
    e=sys.argv[1];q=float(sys.argv[3]) if len(sys.argv)>3 else 1;W,H=EYES.get(e,EYES['game']);return e,sys.argv[2],int(W*q),int(H*q),int(sys.argv[4]) if len(sys.argv)>4 else 32
