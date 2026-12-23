# A horse galloping, for the ones that run in the farm's paddock: eight moments of the stride (across) seen on twelve headings
# (down; 0 runs to the right, then turning toward the wood), in the farm's own light. A grey, which the game tints. -> assets/plates/gh_gallop.webp
#   python3 gallop.py [look]
from horse import *
import horse as HR,cv2
from pack import tone,layers,LOOK
sc=reset();NF,NH,CW,CH_=8,12,112,84
def pose(t):
    """a transverse gallop: hind, hind, fore, fore, then all four off the ground"""
    out=[]
    for i,(ph,hx,hip) in enumerate(((.42,.50,1.12),(.55,.50,1.12),(.0,-.76,.92),(.12,-.76,.92))):
        u=(t-ph)%1.;fore=i<2;duty=.24;reach=.62 if fore else .66;c=.12 if fore else .16
        if u<duty:q=u/duty;x=c+reach*(1-2*q);z=.05;fold=0
        else:q=(u-duty)/(1-duty);e=q*q*(3-2*q);x=c+reach*(2*e-1);z=.05+(.42 if fore else .34)*math.sin(math.pi*min(1,q*1.12))**1.3*(1-.35*q);fold=math.sin(math.pi*q)
        H=np.array([hx+x,z]);F=H+np.array([-.05-.10*fold,.14+.03*fold]);S_=np.array([hx,hip]);d=F-S_;L=min(np.linalg.norm(d),.98*(1.0 if fore else .86));d=d/np.linalg.norm(d);F=S_+d*L;a,b=(.52,.48) if fore else (.40,.46);k=np.clip((a*a+L*L-b*b)/(2*a*L),-1,1);n=np.array([-d[1],d[0]]) # the knee bends forward, the hock back
        n=n if (n[0]>0)==fore else -n;K_=S_+d*a*k+n*a*math.sqrt(max(0,1-k*k));H=F+(H-F)*min(1,.17/np.linalg.norm(H-F));out.append(((K_[0],K_[1]),(F[0],F[1]),(H[0],H[1])))
    return tuple(out)
def coat():
    n=N('coat');p=n.pos();c=n.mix(n.ramp(n.noise(3,4,p),.35,.7),at(n),n.mix(1,at(n),(.70,.66,.62),'MULTIPLY'));HM['coat']=n.bsdf(c,.62,bump=n.noise(60,2,p),bs=.05,bd=.01);HM['hair']=vc('hair',.45,0,0,0);HM['eye']=vc('eye',.06,0,0,0,1.)
coat();Fr=[]
for f in range(NF):
    LEG['run']=pose(f/NF);NECK['run']=((1.20+.05*math.cos(6.283*f/NF),0,1.74+.05*math.sin(6.283*f/NF)),(1.70+.06*math.cos(6.283*f/NF),0,1.50+.07*math.sin(6.283*f/NF)));Fr.append(build('r%d'%f,'run','run',coat=(.44,.44,.435),point=(.30,.30,.30),mane=(.16,.16,.16),seed=9))
clock('horses');sunl((-.84,-.40,.36),(1,.74,.44),5.2,.8);world(TEX+'kloppenheim_06_puresky_4k.hdr',118,(1,.97,.95),.62);g=mesh('g',[(-60,-60,0),(60,-60,0),(60,60,0),(-60,60,0)],[(0,1,2,3)],flat('g',(.16,.20,.06)));g.visible_camera=False
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=5.0;o=link(bpy.data.objects.new('c',c));o.location=(.15,-60,60*math.tan(math.radians(7.8))+1.25);o.rotation_euler=(math.pi/2-math.radians(7.8),0,0);sc.camera=o
r=sc.render;r.film_transparent=True;r.resolution_x=CW*2;r.resolution_y=CH_*2;sc.cycles.samples=24;sc.view_layers[0].use_pass_z=sc.view_layers[0].use_pass_material_index=True;r.use_persistent_data=True;s=r.image_settings
S=np.zeros((NH*CH_,NF*CW,4),np.uint8);look='look' in sys.argv
for f in range(NF):
    for q in Fr:
        for ob in q:ob.hide_render=q is not Fr[f]
    for h in range(0,NH,3 if look else 1):
        a=h/NH*2*math.pi
        for ob in Fr[f]:ob.rotation_euler=(0,0,a)
        bpy.ops.render.render();im=bpy.data.images['Render Result']
        try:s.media_type='MULTI_LAYER_IMAGE'
        except Exception:pass
        s.file_format='OPEN_EXR_MULTILAYER';s.color_depth='32';im.save_render(OUT+'g.exr');e,_,_=layers(OUT+'g.exr');k=e[...,3];col=tone(e[...,:3]/np.maximum(k,1e-3)[...,None],**LOOK['farm'])
        w=(k>.5).astype(np.float32);bl=np.dstack([cv2.GaussianBlur(col[...,i]*w,(0,0),3)/np.maximum(cv2.GaussianBlur(w,(0,0),3),1e-3) for i in range(3)]);col=np.where((k>.5)[...,None],col,bl)
        S[h*CH_:(h+1)*CH_,f*CW:(f+1)*CW]=(cv2.resize(np.dstack([col[...,::-1],k]).astype(np.float32),(CW,CH_),interpolation=cv2.INTER_AREA).clip(0,1)*255).astype(np.uint8)
    clock(f'frame {f}')
bg=np.full(S.shape[:2]+(3,),(70,140,130),np.uint8);A=S[...,3:]/255.;cv2.imwrite(OUT+'gallop.jpg',(bg*(1-A)+S[...,:3]*A).astype(np.uint8))
if not look:cv2.imwrite(REPO+'assets/plates/gh_gallop.webp',S,[cv2.IMWRITE_WEBP_QUALITY,92])
