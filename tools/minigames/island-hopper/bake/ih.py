# Island Hopper look test: the game's own first hop (Beginner), its two eyes, and what the places share. x right, d downrange, y up; Blender (x,d,y)
from dl import *
from rl import scatter
from land import N1,N2,N3,ss
clip=np.clip
ISL=dict(own=(0,-8.1,0,18.,1.3),short=(25.15,79.2,-3.63,18.4,8.44),mid=(-36.6,138.1,-9.0,20.,6.23),long=(-8.86,179.3,-4.15,22.4,3.47))
COL=dict(short=(.12,1.,.42),mid=(.05,.72,1.),long=(1.,.55,.06))
def wob(th,s):return 1+.07*np.sin(3*th+s)+.045*np.sin(5*th+2.1*s)+.025*np.sin(9*th+3.3*s)
def top(x,d,I):
    cx,cd,cy,r,s=I;z=-d;th=np.arctan2(-(d-cd),x-cx);f=np.hypot(x-cx,d-cd)/(r*wob(th,s));h=cy+.35*np.sin(x*.13+s)*np.cos(z*.11+s*1.7);return h-np.where(f>.88,((f-.88)/.12)**2*.9,0),f
def eye(view):
    for o in [q for q in bpy.data.objects if q.type=='CAMERA']:bpy.data.objects.remove(o)
    c=bpy.data.cameras.new('c');c.clip_start=.05;c.clip_end=60000;o=link(bpy.data.objects.new('c',c))
    if view=='wide':c.sensor_fit='VERTICAL';c.angle=math.radians(50);o.location=(0,-6,4.25135);o.rotation_euler=(math.pi/2-math.radians(16.43),0,0) # W/H 2.5
    elif view=='screen':c.sensor_fit='VERTICAL';c.angle=2*math.atan(.585);c.shift_y=-.115/1.17;o.location=(0,0,4.25135);o.rotation_euler=(math.pi/2,0,0) # W/H 2560/1498
    elif view=='tee':c.sensor_fit='VERTICAL';c.angle=math.radians(50);o.location=(0,-6,4.25);o.rotation_euler=(math.pi/2-math.radians(16.43),0,0)
    elif view=='proj':c.sensor_fit='HORIZONTAL';c.angle=2*math.atan(1.8288/2.7432);c.shift_y=-.1*9/16;o.location=(0,0,4.25);o.rotation_euler=(math.pi/2,0,0)
    else:p,t,f=view;c.angle=math.radians(f);o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.camera=o;return o
def sky(up,hor,down,k=1.):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;t=w.node_tree;t.nodes.clear();L=t.links.new;c=t.nodes.new('ShaderNodeTexCoord');s=t.nodes.new('ShaderNodeSeparateXYZ');r=t.nodes.new('ShaderNodeValToRGB');m=t.nodes.new('ShaderNodeMapRange');m.inputs[1].default_value=-1;b=t.nodes.new('ShaderNodeBackground');b.inputs[1].default_value=k;o=t.nodes.new('ShaderNodeOutputWorld')
    e=r.color_ramp.elements;e[0].position=.40;e[0].color=(*down,1);e[1].position=.95;e[1].color=(*up,1);q=e.new(.53);q.color=(*hor,1);L(c.outputs['Generated'],s.inputs[0]);L(s.outputs[2],m.inputs[0]);L(m.outputs[0],r.inputs[0]);L(r.outputs[0],b.inputs[0]);L(b.outputs[0],o.inputs[0])
def shoot(path,W,H,spp):
    """linear light, depth and what it is, to path.npz"""
    import time,OpenEXR;t=time.time();sc=bpy.context.scene;r=sc.render;r.resolution_x=W;r.resolution_y=H;r.resolution_percentage=100;sc.cycles.samples=spp;r.film_transparent=True;v=sc.view_layers[0];v.use_pass_z=True;v.use_pass_material_index=True;bpy.ops.render.render(write_still=False);im=bpy.data.images['Render Result'];s=r.image_settings
    try:s.media_type='MULTI_LAYER_IMAGE'
    except Exception:pass
    s.file_format='OPEN_EXR_MULTILAYER';s.color_depth='32';im.save_render(path+'.exr');ch={k:v.pixels for p in OpenEXR.File(path+'.exr').parts for k,v in p.channels.items()}
    g=lambda n:[v for k,v in ch.items() if n in k][0];c=g('Combined');np.savez(path+'.npz',c=c.astype(np.float32),z=g('Depth').astype(np.float32),m=np.round(g('Index')).astype(np.uint8));os.remove(path+'.exr');print('SHOT',path,round(time.time()-t),'s',flush=True)
import os
def pad(I,col,k=.22,e=6.,lift=.12,flag=True):
    """the perfect spot: a lit ring round a close-cut circle, and a pin"""
    x,d,y,r,s=I;R=r*k;n=96;a=np.linspace(0,2*math.pi,n,endpoint=False);v=[]
    for q,h in((R*1.0,.05),(R*1.0,lift+.12),(R*1.07,lift+.12),(R*1.07,.05)):X=x+q*np.cos(a);D=d+q*np.sin(a);v.append(np.c_[X,D,top(X,D,I)[0]+h])
    i=np.arange(n);j=(i+1)%n;f=np.concatenate([np.c_[i+k*n,j+k*n,j+(k+1)*n,i+(k+1)*n] for k in range(3)]);mesh('ring',np.concatenate(v),f,glow('ring',col,e))
    if flag:
        h=float(top(np.array(x),np.array(d),I)[0]);b=B();b.lathe(T(x,d,h),[(.07,0),(.05,7.)],10,(.9,.9,.86));b.obj('pole',flat('pole',(.85,.85,.8),.4));m=flat('pen',tuple(c*.8 for c in col),.6,emit=col,es=.6);w=[(x+u*2.6,d+.35*math.sin(u*5)*u,h+6.95-.9*(1-s_)*0-(1.7*s_+(.85-1.7*s_)*u)) for u in np.linspace(0,1,9) for s_ in(0,1)];mesh('pen',w,[(2*i,2*i+2,2*i+3,2*i+1) for i in range(8)],m)
from scipy.spatial import cKDTree as cKD
def norms(o):
    m=o.data;v=np.zeros(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);n=np.zeros_like(v);m.vertices.foreach_get('normal',n);return v.reshape(-1,3),n.reshape(-1,3)
def proto(objs,name):
    """a scan stood at its own origin, base at 0, as one object"""
    o=join(objs,name);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);m=o.data;v=np.zeros(len(m.vertices)*3,np.float32);m.vertices.foreach_get('co',v);v=v.reshape(-1,3);v-=[(v[:,0].min()+v[:,0].max())/2,(v[:,1].min()+v[:,1].max())/2,v[:,2].min()];m.vertices.foreach_set('co',v.ravel());m.update();o.location=(0,0,0);o['h']=float(v[:,2].max());return o
def each(s,n=99):
    r=[]
    for i,o in enumerate(model(s)):
        if i<n:r.append(proto([o],s+str(i)))
        else:bpy.data.objects.remove(o)
    return r
def rockisle(name,I,D,mat,vox=.4,bed=2.6,blk=(8.,3.6),taper=.18,lean=(0,0),hill=None,hang=1.,wild=1.):
    """a piece of a broken tableland: beds that stand proud or cut back, blocks that came off along the joints, a ragged root"""
    from skimage.measure import marching_cubes
    x,d,y,r,s=I;g=np.random.default_rng(int(s*1000));R=r*1.22;up=3. if hill is None else hill[0];ax=np.arange(-R,R,vox,dtype=np.float32);az=np.arange(-D*1.12,up+vox,vox,dtype=np.float32)
    X,Dn=np.meshgrid(ax,ax,indexing='ij');th=np.arctan2(-Dn,X);rho=np.hypot(X,Dn);Re=r*wob(th,s)
    def cel(sz,seed):
        q=np.random.default_rng(seed);m=int((2*R/sz)**2*1.3)+4;P=q.uniform(-R,R,(m,2));T_=cKD(P);o=q.uniform(-1,1,m);k=T_.query(np.c_[(X+1.2*N2(X+s*90,Dn,14,2)).ravel(),(Dn+1.2*N3(X+s*90,Dn,14,2)).ravel()])[1].reshape(X.shape);return o[k].astype(np.float32)
    c1,c2=cel(blk[0]*r/20,int(s*77)),cel(blk[1]*r/20,int(s*131));t2=np.maximum(top(X+x,Dn+d,I)[0]-y,-3.) if hill is None else hill[1](X,Dn,rho/Re)
    n1=N1(X+s*70,Dn,26*r/20,3);e=Re-rho;fr=clip(e/Re,0,1);Bt=D*(.10+.95*fr**.62)*(1-.20*wild+.30*wild*c1+.12*wild*c2*hang)+D*.05*n1;F=np.empty((len(ax),len(ax),len(az)),np.float32);bh=np.random.default_rng(int(s*999)).uniform(0,1,400);tilt=.05*X+.03*Dn
    for k,z in enumerate(az):
        h=-z;hh=max(h,0);bi=(h+tilt+.8*N3(X+z*.7,Dn,22,2))/bed;ib=np.floor(bi).astype(int)%400;u=bi-np.floor(bi);b=bh[ib]*(1-ss(.8,1,u))+bh[(ib+1)%400]*ss(.8,1,u)
        w=ss(.6,3.5,h);ins=w*(taper*hh**.92+1.9*b+.95*(1+c2)*.9+.8*(1+c1))-(.35*np.sin(th*31+s)+.5)*ss(2.2,.7,h)*ss(-.6,.6,h)
        sx=X-lean[0]*hh;f=e-ins+(np.hypot(X,Dn)-np.hypot(sx,Dn-lean[1]*hh))+.55*N2(X+1.7*z+s*50,Dn-1.1*z,5.5,3)*w;F[:,:,k]=np.minimum(np.minimum(f,(Bt-h)*.55),(t2-z))
    F[0]=F[-1]=-1;F[:,0]=F[:,-1]=-1;F[:,:,0]=F[:,:,-1]=-1;v,f,_,_=marching_cubes(F,0,spacing=(vox,)*3);v=v+[-R+x,-R+d,az[0]+y];o=mesh(name,v.astype(np.float32),f[:,::-1].astype(np.int32),mat,True);return o
def tone(x,ex=1.):
    x=np.maximum(x*ex,0);a,b,c,d,e=2.0,.03,1.9,.59,.12;y=np.clip((x*(a*x+b))/(x*(c*x+d)+e),0,1);return np.where(y<.0031,12.92*y,1.055*y**(1/2.4)-.055)
