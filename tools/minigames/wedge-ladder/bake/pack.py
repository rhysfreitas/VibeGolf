# The renders finished (haze by distance, mist, film tone) and packed for the game: assets/plates/wl_<scene>_<eye>.webp
# (the picture) and _z.png (R, G: log2 of the depth in metres, 16 bits; B: what moves: 3 running water, 7 a balloon
# whose burner is lit).   python3 pack.py <air|temple> <wide|screen>     python3 pack.py look <air|temple> <wide|game|screen>
import paths,OpenEXR,numpy as np,cv2,sys,os,importlib.util
S=importlib.util.spec_from_file_location('tpack',paths.REPO+'tools/trouble/bake/pack.py');P=importlib.util.module_from_spec(S);S.loader.exec_module(P)
layers,aces,grade=P.layers,P.aces,P.grade;NAME={'air':'airfield','temple':'temple'}
# haze: how far it takes to thicken (m), its colour (linear), how high it reaches, its most, where it begins; the sky's own distance; exposure, colour, contrast, glow. wedge-stage.js `LOOK` hazes the live parts the same way
LOOK={'temple':dict(L=1500,col=(.93,.76,.58),top=160,k=.86,st=60,far=2600,ex=.95,sat=1.10,con=1.07,gl=.09),'air':dict(L=1500,col=(.98,.68,.46),top=45,k=.80,st=70,far=2600,ex=.72,sat=1.16,con=1.14,gl=.10,mist=(.95,.74,.60))}
def finish(s,c,z,eye):
    L=LOOK[s];H,W=z.shape;v=1-(np.arange(H)+.5)/H;t=np.tan(np.radians(18))
    if eye=='screen':y=-.7+1.17*v
    else:p=np.arctan2(4.5,8)-np.arctan(.84*t);y=(2*v-1)*t*np.cos(p)-np.sin(p)
    y=np.repeat(y[:,None],W,1).astype(np.float32);zz=np.where(z>1.8e4,L['far'],z);Y=4.5+y*zz;dy=np.where(np.abs(Y-4.5)<.5,.5,Y-4.5);top=L['top'];dens=np.clip(np.exp(-4.5/top)*(1-np.exp(-dy/top))*top/dy,0,3);a=((1-np.exp(-np.maximum(zz-L['st'],0)/L['L']*dens))*L['k'])[...,None];c=c*(1-a)+np.array(L['col'],np.float32)*a
    if 'mist' in L: # the old channel's mist: low, off the runway, in drifts
        from ts import vnoise
        t=.585 if eye=='screen' else t;u=(2*(np.arange(W)+.5)/W-1)*t*W/H;X=u[None,:]*zz;D=np.minimum(zz-(0 if eye=='screen' else 8),2600);m=np.clip(.55+.42*vnoise(X,D*.55,46,61,3),0,1);off=np.clip((np.abs(X)-26)/30,0,1)*.75+.25*np.clip((D-200)/80,0,1);a=(.95*m*off*np.clip((D-70)/120,0,1)*np.exp(-np.maximum(Y,0)/4.5)*(z<1.8e4)).astype(np.float32);a=cv2.GaussianBlur(a,(0,0),H/260)[...,None];c=c*(1-a)+np.array(L['mist'],np.float32)*a
    b=cv2.GaussianBlur(np.minimum(c,8).astype(np.float32),(0,0),H/45);return (grade(aces((c*(1-L['gl'])+b*L['gl'])*L['ex']),L['sat'],L['con'])[...,::-1]*255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='look':s,e=sys.argv[2:4];c,z,i=layers(paths.OUT+f'{s}_{e}');cv2.imwrite(paths.OUT+f'{s}_{e}.jpg',finish(s,c,z,e),[1,94]);sys.exit()
    s,e=sys.argv[1:3];c,z,i=layers(paths.OUT+f'{s}_{e}');H,W=z.shape;A=paths.REPO+'assets/plates/';n=f'wl_{NAME[s]}_{e}';d=(np.clip(np.log2(np.clip(z,.5,16000)*2)/15,0,1)*65535).astype(np.uint32);t=np.where(z<60,1,4);d=np.minimum((d+t//2)//t*t,65535)
    cv2.imwrite(A+n+'_z.png',np.dstack([i,d&255,d>>8]).astype(np.uint8),[cv2.IMWRITE_PNG_COMPRESSION,9]);cv2.imwrite(A+n+'.webp',finish(s,c,z,e),[cv2.IMWRITE_WEBP_QUALITY,90]);print(n,W,H,os.path.getsize(A+n+'.webp')//1024,'KB +',os.path.getsize(A+n+'_z.png')//1024,'KB')
