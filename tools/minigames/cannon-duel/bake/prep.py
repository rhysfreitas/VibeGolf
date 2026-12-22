# the scanned trees thinned to what a picture at 100 m and more needs: fewer leaves, each larger. writes out/trees.blend
from bl import *
from paths import MD
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
bpy.ops.wm.read_factory_settings(use_empty=True)
def load(s,keep,grow,leafmats,wood=.12):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{MD}{s}/{s}.gltf');out=[]
    for o in [q for q in bpy.data.objects if q not in before]:
        if o.type!='MESH':bpy.data.objects.remove(o);continue
        if len(o.data.polygons)<1000 or 'LOD1' in o.name:bpy.data.objects.remove(o);continue
        m=o.data;n=len(m.vertices);co=np.zeros(n*3,np.float32);m.vertices.foreach_get('co',co);co=co.reshape(-1,3);L=np.zeros(len(m.loops),np.int32);m.loops.foreach_get('vertex_index',L);F=L.reshape(-1,3);uv=np.zeros(len(L)*2,np.float32);m.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,3,2);mi=np.zeros(len(F),np.int32);m.polygons.foreach_get('material_index',mi)
        e=np.r_[F[:,:2],F[:,1:]];k,lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),False);fl=lab[F[:,0]];leaf=np.isin(mi,[i for i,q in enumerate(m.materials) if any(w in q.name for w in leafmats)])
        r=np.random.default_rng(2).random(k);kf=np.where(leaf,r[fl]<keep,True)
        cen=np.stack([np.bincount(lab,co[:,i],k)/np.bincount(lab,minlength=k) for i in range(3)],1);sz=np.zeros(k);np.maximum.at(sz,lab,np.linalg.norm(co-cen[lab],axis=1));kf&=leaf|(sz[fl]>wood)
        isl=np.zeros(n,bool);isl[F[leaf].ravel()]=True;co=np.where(isl[:,None],cen[lab]+(co-cen[lab])*grow,co)
        F2=F[kf];us,inv=np.unique(F2,return_inverse=True);M=bpy.data.meshes.new(o.name);v=co[us];f=inv.reshape(-1,3)
        M.vertices.add(len(v));M.vertices.foreach_set('co',v.ravel());M.loops.add(f.size);M.loops.foreach_set('vertex_index',f.ravel().astype(np.int32));M.polygons.add(len(f));M.polygons.foreach_set('loop_start',np.arange(0,f.size,3,dtype=np.int32));M.update(calc_edges=True)
        M.uv_layers.new().data.foreach_set('uv',uv[kf].ravel());[M.materials.append(q) for q in m.materials];M.polygons.foreach_set('material_index',mi[kf]);M.polygons.foreach_set('use_smooth',np.ones(len(f),bool));M.update()
        MW=np.array(o.matrix_world);c=v.mean(0);z=v[:,2] if 0 else None
        o2=link(bpy.data.objects.new(s+str(len(out)),M));o2.matrix_world=o.matrix_world;bpy.data.objects.remove(o);bpy.ops.object.select_all(action='DESELECT');o2.select_set(True);bpy.context.view_layer.objects.active=o2;bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
        co=np.zeros(len(M.vertices)*3,np.float32);M.vertices.foreach_get('co',co);co=co.reshape(-1,3);b=co[co[:,2]<np.percentile(co[:,2],1)].mean(0);co-=[b[0],b[1],co[:,2].min()+.05];M.vertices.foreach_set('co',co.ravel());M.update();print(o2.name,len(F),'->',len(f),co.max(0),co.min(0));out.append(o2)
    return out
t=load('tree_small_02',.16,2.3,['leaves']);t+=load('island_tree_02',.16,2.3,['leaves']);t+=load('fir_sapling_medium',.22,2.0,['twigs'],.3)
bpy.data.libraries.write(OUT+'trees.blend',set(t),fake_user=True)
