# python3 stones.py : adds a light version (about 70 faces) of each scanned stone to assets/canyon/boulders.json, for the
# small and far ones. Needs: pip install fast_simplification
import json,numpy as np,fast_simplification as fs
from scipy.spatial import cKDTree
F='../../../assets/canyon/boulders.json';B=json.load(open(F))
for k in('03','04','06'):
    b=B[k];p=np.array(b['p'],np.float32).reshape(-1,3);n=np.array(b['n']).reshape(-1,3);u=np.array(b['u']).reshape(-1,2);i=np.array(b['i']).reshape(-1,3)
    q,inv=np.unique(np.round(p,4),axis=0,return_inverse=True);inv=inv.ravel();t=inv[i];t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    v,f=fs.simplify(q.astype(np.float32),t.astype(np.int32),target_count=70);j=cKDTree(p).query(v)[1]
    nn=np.zeros_like(v);fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for a in range(3): np.add.at(nn,f[:,a],fn)
    nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
    if (nn*n[j]).sum()<0: nn=-nn
    B[k+'l']=dict(p=[round(float(a),4) for a in v.ravel()],n=[round(float(a),3) for a in nn.ravel()],u=[round(float(a),4) for a in u[j].ravel()],i=[int(a) for a in f.ravel()]);print(k,len(t),'->',len(f))
json.dump(B,open(F,'w'),separators=(',',':'))
