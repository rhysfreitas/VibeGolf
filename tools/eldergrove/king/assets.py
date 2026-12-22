# assets/king/: land.bin (heights, shade, the trunk's top, the river, the wood), plants.bin, mask.webp (distances to fairway,
# green or tee, and sand), tex/ (Poly Haven, CC0, made smaller). TEX=folder of the full-size pictures to redo tex/.
class Blob:
    def __init__(s): s.p=[];s.n=0
    def add(s,a): b=np.ascontiguousarray(a).tobytes();o=s.n;s.p.append(b+b'\0'*(-len(b)%4));s.n+=len(s.p[-1]);return o
def write(name,head,B):
    j=json.dumps(head,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(AS+name,'wb').write(gzip.compress(struct.pack('<I',len(j))+j+b''.join(B.p),9,mtime=0));say(name,os.path.getsize(AS+name)//1000,'kB')
B=Blob();q=np.round((HM[::2,::2]+40)*50).astype(np.int32);hd=dict(x0=X0,y0=Y0,cell=2,nx=q.shape[1],ny=q.shape[0],h=B.add(np.diff(q,axis=1,prepend=0).astype(np.int16)),ao=B.add(np.fromfile('data/ao.u8',np.uint8)))
far=json.load(open('data/far.json'));hd['far']=dict(n=far['n'],o=B.add(np.round(np.array(far['z'])*10).astype(np.int16)))
S_,O_=np.meshgrid(np.arange(-14,501.),np.arange(-50,51.));hd['kt']=dict(o=B.add(np.round(ktop(S_,O_)*100).astype(np.int16)),nx=S_.shape[1],ny=S_.shape[0],s0=-14,o0=-50)
hd['king']=dict(A=KA.tolist(),U=KU.tolist(),N=KN.tolist(),L=KL,bot=KBOT,tees=[[a,b] for a,b,_,_ in KT],plate=[*PC,PZ])
hd['riv']=[[round(float(p[0]),1),round(float(level(np.array([p[0]]),np.array([p[1]]))[0]) if p[1]>-30 else float(WZ(samp(sV,[p[0]],[p[1]])[0])),2),round(float(-p[1]),1)] for p in RIV[::2]]
hd['wood']=WOOD;hd['decks']=DECKS;hd['stilt']=[*STILT,round(SZ,2)];hd['snag']=PROPS['snag'];hd['stump']=list(STUMP)
hd['greens']=[[h['green'][0][0],round(ZM(*h['green'][0][:2]),2),-h['green'][0][1]] for h in H]
write('land.bin',hd,B)
B=Blob();hd={}
for k,sc in(('giant',20),('fir',20),('far',10),('fern',20),('tuft',20),('reed',20),('rock',20)):
    A=np.array(PROPS[k]);nx=A.shape[1];c=[np.round(A[:,i]*(sc if i<3 else 100 if i<nx-2 or k=='giant' and i<4 else 1000)).astype(np.int32) for i in range(nx)]
    if k=='giant': c[4]=np.round(A[:,4]*20).astype(int)
    if k=='far': c[3]=np.round(A[:,3]*20).astype(int)
    if k=='fir': c[3]=np.round(A[:,3]*20).astype(int)
    c[-1]=A[:,-1].astype(int);assert max(abs(v).max() for v in c)<32767,k
    hd[k]=dict(o=B.add(np.stack(c).astype(np.int16)),n=len(A),c=nx,k=[1/sc]*3+([.01,.05] if k=='giant' else [.05] if k in('far','fir') else [.01])+[.001,1])
write('plants.bin',hd,B)
enc=lambda d:np.round(np.clip(.5-d/16,0,1)*255).astype(np.uint8)
from PIL import Image
im=np.dstack([enc(dF),enc(np.minimum(dG,dT)),enc(dB)]);Image.fromarray(im).save(AS+'mask.webp',lossless=True,quality=100,method=6);say('mask',os.path.getsize(AS+'mask.webp')//1000,'kB')
TX=os.environ.get('TEX')
if TX:
    os.makedirs(AS+'tex',exist_ok=True)
    for f,q,w in(('bark_d.jpg',82,1024),('bark_n.jpg',82,1024),('bark2_d.jpg',80,1024),('rock_d.jpg',80,1024),('rock_n.jpg',80,1024),('grav_d.jpg',78,1024),('sand_d.jpg',74,512),('moss_d.jpg',78,512),('duff_d.jpg',78,1024),('sky.jpg',84,2048),('crown.png',84,1536),('sap.png',84,1536),('fern.png',86,1024),('tuft.webp',86,1024),('turf_d.webp',86,1024)):
        i=Image.open(TX+'/'+f);i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) if i.width!=w else i;i.save(AS+'tex/'+f.split('.')[0]+'.webp',quality=q,method=6,exact=True)
    import shutil;shutil.copy('data/boulders.json' if os.path.exists('data/boulders.json') else TX+'/../data/boulders.json',AS+'boulders.json');say('tex',sum(os.path.getsize(AS+'tex/'+f) for f in os.listdir(AS+'tex'))//1000,'kB')
