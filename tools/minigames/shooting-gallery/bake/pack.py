# The renders put together for the game: python3 pack.py [backwoods oldwest carnival] [--eye=wide|screen]
#   assets/plates/gallery_<scene>_<eye>.webp, _z.png  the place with no targets in it, and its depth and what moves
#   assets/plates/gallery_<scene>_<eye>_t.webp         every target cut out of the same view, and what each does to the
#                                                      place behind it (its shadow, its reflection), in one sheet
#   src/minigames/gallery/sheet-<scene>.js             where each is on the sheet and in the world
import cv2,numpy as np,OpenEXR,json,math,sys,os
from paths import OUT,PLATES
from scipy.ndimage import distance_transform_edt as edt
HZ={'backwoods':((.60,.50,.545),430,.62,60,.55),'oldwest':((.90,.80,.66),1500,.72,90,.25),'carnival':((.10,.07,.16),900,.5,80,.55)}
T23=math.tan(math.radians(23));PITCH=math.atan2(1.6,4.5)-math.atan(.9*T23)
EYE={'wide':dict(z=4.5,pitch=PITCH,span=(-2.5*T23,2.5*T23,-T23,T23)),'screen':dict(z=0,pitch=0,span=(-1,1,-.42,1460/1280-.42))}
def stitch(a,b,W): # two halves that overlap by 48
    o=a.shape[1]+b.shape[1]-W;m=o//2;k=np.linspace(0,1,o)[None,:,None]
    if a.ndim==3:a=a.astype(np.float32);b=b.astype(np.float32);return np.hstack([a[:,:-o],a[:,-o:]*(1-k)+b[:,:o]*k,b[:,o:]]).astype(np.uint8)
    return np.hstack([a[:,:a.shape[1]-o+m],b[:,m:]])
def pic(n,W):return stitch(cv2.imread(n+'_0.png',-1),cv2.imread(n+'_1.png',-1),W) if os.path.exists(n+'_1.png') else cv2.imread(n+'.png',-1)
def layers(n):
    R=lambda f:{k:np.asarray(v.pixels) for p in OpenEXR.File(f).parts for k,v in p.channels.items()}
    if os.path.exists(n+'_1.exr'):A,B=R(n+'_0.exr'),R(n+'_1.exr');ch={k:stitch(A[k],B[k],I['w']) for k in A if A[k].ndim==2 and ('Index' in k or 'Depth' in k)}
    else:ch=R(n+'.exr')
    g=lambda *q:[v for k,v in ch.items() if any(x in k for x in q)][0]
    z=np.asarray([v for k,v in ch.items() if 'Depth' in k][0]);return z,np.round(g('Object Index','IndexOB')).astype(int),np.round(g('Material Index','IndexMA')).astype(int)
def bleed(c,a): # colour carried out past the edge, so nothing dark shows round a cut-out
    c=c.astype(np.float32);n=c*(a>.35)[...,None];w=(a>.35).astype(np.float32);o=c.copy();done=a>.35
    for s in(1.2,4,16):
        bw=cv2.GaussianBlur(w,(0,0),s);f=cv2.GaussianBlur(n,(0,0),s)/np.maximum(bw,1e-4)[...,None];m=~done&(bw>1e-3);o[m]=f[m];done|=m
    return o
def pack(rs,W=4096):
    rs=sorted(rs,key=lambda r:-r['im'].shape[0]);x=y=h=0
    for r in rs:
        rh,rw=r['im'].shape[:2]
        if x+rw+4>W:x=0;y+=h+4;h=0
        r['at']=(x+2,y+2);x+=rw+4;h=max(h,rh)
    H=(y+h+4+15)//16*16;S=np.zeros((H,W,4),np.uint8)
    for r in rs:X,Y=r['at'];q=r['im'];S[Y:Y+q.shape[0],X:X+q.shape[1]]=q
    return S
ar=[a for a in sys.argv[1:] if a[0]!='-'] or list(HZ);eyes=[a[6:] for a in sys.argv if a.startswith('--eye=')] or list(EYE)
for s in ar:
    J=json.load(open(OUT+s+'.json'));TT={t['name']:t for t in J['T']};col,L,M,D0,BL=HZ[s];hc=np.array(col[::-1],np.float32);res={}
    for e in eyes:
        n=OUT+f'{s}_{e}_'
        if not (os.path.exists(n+'T.png') or os.path.exists(n+'T_1.png')):continue
        I=json.load(open(OUT+f'{s}_{e}.json'));W,H=I['w'],I['h'];rd=lambda k:(lambda i:i.astype(np.float32)/np.iinfo(i.dtype).max)(pic(n+k,W))
        def haze(c,z):
            a=(1-np.exp(-np.clip(z-D0,0,1e5)/L))*M;a[z>9000]=0;return c*(1-a[...,None])+hc*a[...,None]
        A,B,T=rd('A')[...,:3],rd('B')[...,:3],rd('T');zA,_,_=layers(n+'A');zB,_,mB=layers(n+'B');zT,oT,_=layers(n+'T')
        al=T[...,3];A,B=haze(A,zA),haze(B,zB);zt=cv2.erode(np.where(zT>9000,1e4,zT).astype(np.float32),np.ones((3,3)));Tc=haze(bleed(T[...,:3],al),np.where(zt>9000,zA,zt))
        def glare(x):b=np.clip(x-.80,0,1);return cv2.resize(sum(cv2.GaussianBlur(cv2.resize(b,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),q*H/2880) for q in(5,14,38)),(W,H))*BL
        g=glare(A);cv=lambda q,g=g:(lambda x:x*x*(3-2*x)*.25+x*.75)(np.clip(q+g,0,1));A,B,Tc=cv(A),cv(B,glare(B)),cv(Tc) # a target's own glow goes with it
        d=(np.clip(np.log2(np.clip(zB,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);st=np.where(zB<12,1,64 if s=='backwoods' else 16);d=np.minimum((d+st//2)//st*st,65535);k=np.where(mB==9,0,mB)
        P=PLATES+f'gallery_{s}_{e}';cv2.imwrite(P+'_z.png',np.dstack([k,d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9]);cv2.imwrite(P+'.webp',(B*255+.5).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,88])
        # ---- the cut-outs, and what each does to the place behind it
        E=EYE[e];u0,u1,v0,v1=E['span'];cp,sp=math.cos(E['pitch']),math.sin(E['pitch'])
        lab=np.where((oT>0)&(al>.02),oT,0);dist,ix=edt(lab==0,return_indices=True);near=lab[ix[0],ix[1]]
        big=cv2.dilate((al>.02).astype(np.uint8),np.ones((3,3)))>0;D=A-B;w=(~big).astype(np.float32);Df=np.where(big[...,None],0,D);out=Df.copy();done=~big
        for q in(2,6,20,60):
            bw=cv2.GaussianBlur(w,(0,0),q);f=cv2.GaussianBlur(Df,(0,0),q)/np.maximum(bw,1e-4)[...,None];m=~done&(bw>.02);out[m]=f[m];done|=m
        mag=cv2.GaussianBlur(np.abs(out).max(2),(0,0),max(1,H/700));pm=np.clip((mag-.02)/.03,0,1);n_,cc,ss,_=cv2.connectedComponentsWithStats((pm>.02).astype(np.uint8));pm=np.where(ss[cc,4]>(H/1080)**2*160,pm,0);pat=np.clip(B+out,0,1);rs=[];items={}
        for q in I['T']:
            t=TT[q['name']];i=q['i']
            if q['moving']:continue
            a=np.where((near==i+1)&(dist<4),al,0);ys,xs=np.nonzero(a>.02)
            if len(ys)<12:print(s,e,'nothing to see of',q['name']);continue
            x0,x1,y0,y1=max(xs.min()-2,0),min(xs.max()+3,W),max(ys.min()-2,0),min(ys.max()+3,H);im=np.dstack([Tc[y0:y1,x0:x1]*255,a[y0:y1,x0:x1]*255]).astype(np.uint8);r=dict(im=im);rs.append(r)
            F=q['front']+E['z'] # where its front stands from the eye
            it=dict(c=r,box=(x0,x1,y0,y1),F=F);items[i]=it;size=max(x1-x0,y1-y0)
            pa=pm*((near==i+1)&(dist<size*1.6));pa=pa*np.clip((size*1.6-dist)/(size*.4),0,1);py,px=np.nonzero(pa>.04)
            if len(py)>40:
                X0,X1,Y0,Y1=px.min(),px.max()+1,py.min(),py.max()+1;r=dict(im=np.dstack([pat[Y0:Y1,X0:X1]*255,pa[Y0:Y1,X0:X1]*255]).astype(np.uint8));rs.append(r);it.update(p=r,pbox=(X0,X1,Y0,Y1))
        if os.path.exists(n+'M.png'):
            Mv=rd('M');zM,oM,_=layers(n+'M');aM=Mv[...,3];Mc=cv(bleed(Mv[...,:3],aM),0)
            for q in I['T']:
                if not q['moving'] or not q['pose']:continue
                lm=np.where((oM>0)&(aM>.02),oM,0);dd,ix2=edt(lm==0,return_indices=True);a=np.where((lm[ix2[0],ix2[1]]==q['i']+1)&(dd<4),aM,0);ys,xs=np.nonzero(a>.02);x0,x1,y0,y1=max(xs.min()-2,0),min(xs.max()+3,W),max(ys.min()-2,0),min(ys.max()+3,H)
                r=dict(im=np.dstack([Mc[y0:y1,x0:x1]*255,a[y0:y1,x0:x1]*255]).astype(np.uint8));rs.append(r);items[q['i']]=dict(c=r,box=(x0,x1,y0,y1),F=q['front']+E['z'],pose=q['pose'])
        S=pack(rs);cv2.imwrite(P+'_t.webp',S,[cv2.IMWRITE_WEBP_QUALITY,88]);SH,SW=S.shape[:2]
        tan=lambda x,y:(u0+(u1-u0)*x/W,v1-(v1-v0)*y/H) # tangents from the picture's own axis
        rec={}
        for i,it in items.items():
            f=lambda r:[round(r['at'][0]/SW,6),round(1-(r['at'][1]+r['im'].shape[0])/SH,6),round(r['im'].shape[1]/SW,6),round(r['im'].shape[0]/SH,6)]
            x0,x1,y0,y1=it['box'];a,b=tan(x0,y1),tan(x1,y0);o=dict(uv=f(it['c']),r=[round(v,5) for v in(*a,*b)],F=round(it['F'],2))
            if 'pose' in it:o['pose']=it['pose']
            if 'p' in it:X0,X1,Y0,Y1=it['pbox'];a,b=tan(X0,Y1),tan(X1,Y0);o.update(puv=f(it['p']),pr=[round(v,5) for v in(*a,*b)])
            rec[i]=o
        res[e]=rec;print(s,e,'%d KB picture, %d KB depth, %d KB targets %dx%d'%(*[os.path.getsize(P+x)//1024 for x in('.webp','_z.png','_t.webp')],SW,SH),len(rec),'targets')
    f=f'../../../../src/minigames/gallery/sheet-{s}.js';old=json.loads(open(f).read().split('SHEET = ')[1].rstrip(';\n')) if os.path.exists(f) else {}
    old.update({e:{str(k):v for k,v in r.items()} for e,r in res.items()});open(f,'w').write("// Where each target's cut-out is: uv on the sheet (assets/plates/gallery_%s_<eye>_t.webp), r its edges as tangents\n// from the picture's axis, F how far its front stands from the eye; puv, pr the same for what it does to the place\n// behind it. Generated by tools/minigames/shooting-gallery/bake/pack.py: don't hand-edit.\nexport const SHEET = "%s+json.dumps(old,separators=(',',':'))+';\n')
