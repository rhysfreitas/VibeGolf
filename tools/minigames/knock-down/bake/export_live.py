# what stays live 3D in the game, taken from the same models: each material's colour and bump on 4 m of flat plane, and the
# three poses of the scene's creature with their own shade baked to the corners.   FUR=3000 python3 export_live.py <scene>
from kit import *
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
import cv2,OpenEXR
th=sys.argv[1];reset();N_=512
LAY=dict(mine=['wood','rot','dark','crate','frame','red','stone','iron','rope'],ice=['wood','rot','dark','stone','crate','frost','timber','iron','rope'],yard=['wood','rot','dark','stone','gas','skip','timber','iron','rope','rebar'])[th]
if 'tex' in sys.argv:
    K=Kit(th);sc=bpy.context.scene;c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=4;o=link(bpy.data.objects.new('c',c));o.location=(0,-5,0);o.rotation_euler=(math.pi/2,0,0);sc.camera=o;w=bpy.data.worlds.new('w');sc.world=w
    pl=mesh('p',[(-2,0,-2),(2,0,-2),(2,0,2),(-2,0,2)],[(0,1,2,3)],None);setattrs(pl,'col',np.ones((4,3)));a=pl.data.attributes.new('lp','FLOAT_VECTOR','POINT');sc.view_layers[0].use_pass_normal=True;C=[];B=[]
    for i,k in enumerate(LAY):
        a=pl.data.attributes['lp'];a.data.foreach_set('vector',(np.array([(-2,0,-2),(2,0,-2),(2,0,2),(-2,0,2)],np.float32)+[7.3*i,3.1,5.7*i]).astype(np.float32).ravel());m=K.m[k].copy();pl.data.materials.clear();pl.data.materials.append(m);t=m.node_tree;b=[q for q in t.nodes if q.type=='BSDF_PRINCIPLED'][0]
        def go(p):
            exr(p,N_,N_,12);ch={kk:v.pixels for q in OpenEXR.File(p+'.exr').parts for kk,v in q.channels.items()};return ch
        ch=go(OUT+'live/t');nr=[v for kk,v in ch.items() if 'Normal' in kk];nr=nr[0] if len(nr)==1 else np.dstack([[v for kk,v in ch.items() if 'Normal' in kk and kk.endswith(q)][0] for q in 'XYZ'])
        e=t.nodes.new('ShaderNodeEmission');s=b.inputs['Base Color']
        if s.is_linked:t.links.new(s.links[0].from_socket,e.inputs[0])
        else:e.inputs[0].default_value=s.default_value
        out=[q for q in t.nodes if q.type=='OUTPUT_MATERIAL'][0];t.links.new(e.outputs[0],out.inputs[0]);from post import layers;col=layers.__wrapped__(OUT+'live/t')[0] if hasattr(layers,'__wrapped__') else (go(OUT+'live/t'),layers(OUT+'live/t')[0])[1]
        mx=max(1.,float(np.percentile(col,99.5)));C.append((np.clip(col/mx,0,1)**(1/2.2)*255)[...,::-1]);n=np.dstack([nr[...,0],nr[...,2],-nr[...,1]]);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-6;B.append(((n*.5+.5)*255)[...,::-1]);print(k,mx,col.mean((0,1)),flush=True)
    cv2.imwrite(OUT+f'live/{th}_col.png',np.vstack(C).astype(np.uint8));cv2.imwrite(OUT+f'live/{th}_nrm.png',np.vstack(B).astype(np.uint8))
else:
    tgt={'gob':5200,'ybody':2600,'yface':3600,'grem':5200};rg=np.random.default_rng(1);P=[];NN=[];CC=[];MM=[];IX=[];PO=[];nv=ni=0
    mats_={'skin':0,'cloth':1,'gloss':2,'hard':3,'hat':3,'steel':4,'cwood':5,'lamp':6,'fur':7}
    for pose in range(3):
        obs=[o for o in CAST[th](pose) if o];v0=nv;i0=ni;Vall=[];Fall=[];parts=[]
        for o in obs:
            nm=o.name.split('.')[0]
            sv=np.array([v.co for v in o.data.vertices]);ca=o.data.attributes['col'];col=np.zeros(len(ca.data)*4,np.float32)
            try:ca.data.foreach_get('color',col);col=col.reshape(-1,4)[:,:3]
            except Exception:col=np.zeros(len(ca.data)*3,np.float32);ca.data.foreach_get('vector',col);col=col.reshape(-1,3)
            if ca.domain=='CORNER':
                li=np.zeros(len(o.data.loops),np.int32);o.data.loops.foreach_get('vertex_index',li);q=np.zeros((len(sv),3),np.float32);q[li]=col;col=q
            if nm in tgt:
                kd=KDTree(len(sv));[kd.insert(c,i) for i,c in enumerate(sv)];kd.balance();m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,tgt[nm]/max(1,sum(len(f.vertices)-2 for f in o.data.polygons)))
            dg=bpy.context.evaluated_depsgraph_get();me=o.evaluated_get(dg).to_mesh();me.calc_loop_triangles();ev=np.array([v.co for v in me.vertices])
            if nm in tgt:ec=np.array([col[kd.find(c)[1]] for c in ev])
            elif len(ev)==len(col):ec=col
            else:
                kd=KDTree(len(sv));[kd.insert(c,i) for i,c in enumerate(sv)];kd.balance();ec=np.array([col[kd.find(c)[1]] for c in ev])
            cn=np.array([tuple(q.vector) for q in me.corner_normals]);T=np.array([t.loops for t in me.loop_triangles]);lv=np.zeros(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',lv)
            if nm=='yfur':cn=np.repeat(cn[::4],4,0);c0=ev.reshape(-1,4,3).mean(1);up=ev[::4]-np.array([0,.02,-.1])*0;up=up*[1,1,.35];up/=np.linalg.norm(up,axis=1,keepdims=True)+1e-6;cn=np.repeat(up,4,0)[lv]
            key={};vi=np.zeros(len(lv),np.int32);pp=[];nn=[];cc=[]
            for i,(a,n_) in enumerate(zip(lv,cn)):
                k=(a,round(n_[0],2),round(n_[1],2),round(n_[2],2)) if nm not in tgt else (a,)
                if k not in key:key[k]=len(pp);pp.append(ev[a]);nn.append(n_);cc.append(ec[a])
                vi[i]=key[k]
            F=vi[T]
            if nm=='yfur':F=np.vstack([F,F[:,::-1]])
            mt=o.data.materials[0].name.split('.')[0];parts.append((np.array(pp),np.array(nn),np.array(cc),F,mats_[mt]));
            if nm!='yfur':Fall+=[list(np.array(t)+len(Vall)) for t in np.array([[lv[a] for a in t] for t in T])];Vall+=list(ev)
        bv=BVHTree.FromPolygons([Vector(v) for v in Vall],Fall)
        for pp,nn,cc,F,mt in parts:
            ao_=np.zeros(len(pp))
            for i,(p,n_) in enumerate(zip(pp,nn)):
                if mt==6:ao_[i]=1;continue
                p=Vector(p);n_=Vector(n_);h=0;R=16
                for _ in range(R):
                    d=Vector(rg.standard_normal(3)).normalized()+n_
                    if d.length<1e-3:continue
                    r=bv.ray_cast(p+n_*.03,d.normalized(),1.2)
                    if r[0]:h+=1-r[3]/1.2*.6
                    elif d.z<0:h+=.35*(-d.normalized().z)
                ao_[i]=1-h/R
            P.append(pp);NN.append(nn);CC.append(cc);MM.append(np.stack([np.full(len(pp),mt),ao_*255],1));IX.append(F-0+nv);nv+=len(pp);ni+=F.size
        PO.append([i0,ni-i0,float(min(p[:,2].min() for p,_,_,_,m in parts if m!=7))]);print(pose,nv-v0,(ni-i0)//3,flush=True)
        for o in obs:bpy.data.objects.remove(o)
    P=np.vstack(P);NN=np.vstack(NN);CC=np.vstack(CC);MM=np.vstack(MM);IX=np.vstack(IX).ravel();t=lambda a:np.stack([a[:,0],a[:,2],a[:,1]],1) # blender (x, d, y) -> the pad's (u, h, w)
    h=json.dumps(dict(v=nv,i=int(len(IX)),k=8000,poses=PO)).encode();h+=b' '*(-(len(h)+4)%4);np_=np.clip(np.round(t(P)*8000),-32767,32767).astype('<i2');np_=np.hstack([np_,np.zeros((nv,1),'<i2')])
    b=np.uint32(len(h)).tobytes()+h+np_.tobytes()+np.hstack([np.round(np.clip(t(NN),-1,1)*127).astype(np.int8),np.zeros((nv,1),np.int8)]).tobytes()+np.hstack([np.round(np.sqrt(np.clip(CC,0,1))*255),MM[:,1:]]).astype(np.uint8).tobytes()+MM[:,:1].astype(np.uint8).tobytes()+b'\0'*(-nv%4)+IX.astype('<u4').tobytes()
    open(OUT+f'live/{th}_creature.bin','wb').write(b);print(len(b))
