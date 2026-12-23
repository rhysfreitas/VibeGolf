# what stays live in the game, from the scene's own models: a pin's paint (its outline is in the game: PROF), and in the
# room the four cars of the train, each its own colours with its own shade worked into the corners.
# -> assets/plates/bowling/<scene>_pin.webp, room_train.bin (gzip: per car, count, then x y z nx ny nz r g b gloss as floats)
from mathutils.bvhtree import BVHTree
import gzip,struct
from paths import REPO
A_=REPO+'assets/plates/bowling/';os.makedirs(A_,exist_ok=True);S_='room' if 'WM' in globals() else 'neon'
PC_=lambda y:float(np.interp(y*PH,[q[1] for q in PF[1:]],[q[0] for q in PF[1:]]))/PH
def paintpin(W_=512,H_=768):
    n,m=56,80;v=[];uv=[]
    for j in range(m+1):
        y=j/m
        for i in range(n+1):a=i/n*6.2831853;r=PC_(y)*PH;v.append((r*math.sin(a),-r*math.cos(a),y*PH));uv.append((i/n,y))
    f=np.array([(j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i) for j in range(m) for i in range(n)]);o=mesh('pinbake',v,f,PM,True);u=o.data.uv_layers.new(name='UVMap');u.data.foreach_set('uv',np.array(uv,np.float32)[f.ravel()].ravel())
    for q in bpy.data.objects:q.hide_render=q is not o
    im=bpy.data.images.new('bk',W_,H_,float_buffer=True);im.colorspace_settings.name='Linear Rec.709';t=PM.node_tree;x=t.nodes.new('ShaderNodeTexImage');x.image=im;t.nodes.active=x;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;sc.cycles.samples=8;sc.render.bake.margin=0
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'});p=np.empty(W_*H_*4,np.float32);im.pixels.foreach_get(p);p=p.reshape(H_,W_,4)[::-1,:,:3];print('pin paint',p.mean((0,1)));cv2.imwrite(A_+S_+'_pin.webp',(np.clip(p,0,1)**(1/2.2)*255+.5).astype(np.uint8)[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,92])
paintpin()
if S_=='room':
    COL={}
    for k,v in WC.items():COL['w'+k]=(v,.6)
    COL.update(beech=((.62,.40,.205),.35),ballw=((.84,.83,.79),.7),blackp=((.02,.02,.022),.7),brassb=((.75,.50,.18),.9),magnet=((.35,.35,.36),.9),tyre=((.022,.021,.02),.4))
    _l=lathe
    def lathe(p,prof,mat,n=32,rot=None,smooth=True):return _l(p,prof,mat,max(10,n//2),rot,smooth)
    tk=lambda u:Vector((0,-u,0));out=b'';rg=np.random.default_rng(2)
    for i,c_ in enumerate(('blue','yel','red','grn')):
        b0=set(bpy.data.objects);car(0,4.4 if i==0 else 3.6,c_,loco if i==0 else hop);bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();V=[];F=[];Nn=[];C=[]
        for o in [o for o in bpy.data.objects if o not in b0]:
            me=o.evaluated_get(dg).to_mesh();me.calc_loop_triangles();mw=o.matrix_world;nm=mw.to_3x3();col,gl=COL.get(o.data.materials[0].name.split('.')[0]) or ((.5,.5,.5),.4);cn=me.corner_normals
            for t in me.loop_triangles:
                k=len(V)
                for vi,li in zip(t.vertices,t.loops):V.append(mw@me.vertices[vi].co);Nn.append((nm@cn[li].vector).normalized());C.append((*col,gl))
                F.append((k,k+1,k+2))
        bv=BVHTree.FromPolygons(V,F);R=[];memo={}
        for p,n_,c in zip(V,Nn,C):
            key=tuple(round(q,3) for q in(*p,*n_))
            if key not in memo:
                h=0
                for _ in range(32):d=(Vector(rg.standard_normal(3)).normalized()+n_).normalized();h+=bv.ray_cast(p+n_*.02,d,4)[0] is None and not(d.z<0 and (p.z-FL)/-d.z<3)
                memo[key]=.25+.75*h/32
            ao=memo[key];R.append((p.x,p.z-FL,-p.y,n_.x,n_.z,-n_.y,c[0]*ao,c[1]*ao,c[2]*ao,c[3]))
        out+=struct.pack('<I',len(R))+np.array(R,'<f4').tobytes();print('car',i,len(R)//3,'triangles')
        for o in [o for o in bpy.data.objects if o not in b0]:bpy.data.objects.remove(o)
    open(A_+'room_train.bin','wb').write(gzip.compress(out,9))
