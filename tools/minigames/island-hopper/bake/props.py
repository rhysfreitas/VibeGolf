# What grows on the live islands, as pictures in the place's own light on one sheet (assets/plates/ih_grow.webp, 4 x 4 cells of
# 512): 0-3 trees that lean downwind, 4-7 tufts of long grass, 8-9 flowers in it, 10-11 fern and shrub, 12-15 creeper that hangs
# off the lip. The view never turns, so one side is all that shows. Colour is linear light, (c / 2) to the 1/2.2. And
# ih_turf.webp, close-cut grass seen from above (R, G how the blades lean, B how light; 1.4 m, repeats); ih_stone.webp.
from ih import *
from paths import GAME
import cv2
sc=reset();random.seed(3);rg=np.random.default_rng(6);sun((.80,.20,-.46),6.8,(1.,.82,.58),.012);sky((.16,.33,.74),(.66,.74,.84),(.95,.88,.80),.9)
def leafy(v,s=1.08,thru=.35,cut=False):
    """lighter, and lit from behind as leaves are; cut: the scan's own outline is lost in its jpg, so black is taken as nothing"""
    for m in bpy.data.materials:
        if not m.node_tree or m.get('done'):continue
        m['done']=1;t=m.node_tree;ou=[q for q in t.nodes if q.type=='OUTPUT_MATERIAL'][0]
        for b in [q for q in t.nodes if q.type=='BSDF_PRINCIPLED']:
            l=b.inputs['Base Color'].links
            if not l:continue
            src=l[0].from_socket;h=t.nodes.new('ShaderNodeHueSaturation');h.inputs['Value'].default_value=v;h.inputs['Saturation'].default_value=s;t.links.new(src,h.inputs['Color']);t.links.new(h.outputs[0],b.inputs['Base Color']);tr=t.nodes.new('ShaderNodeBsdfTranslucent');t.links.new(h.outputs[0],tr.inputs[0]);mx=t.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=thru;t.links.new(b.outputs[0],mx.inputs[1]);t.links.new(tr.outputs[0],mx.inputs[2]);last=mx.outputs[0]
            al=b.inputs['Alpha'].links[0].from_socket if b.inputs['Alpha'].links else None
            if cut:
                g=t.nodes.new('ShaderNodeRGBToBW');t.links.new(src,g.inputs[0]);r=t.nodes.new('ShaderNodeMapRange');r.inputs[1].default_value=.006;r.inputs[2].default_value=.02;t.links.new(g.outputs[0],r.inputs[0]);al=r.outputs[0];t.links.new(al,b.inputs['Alpha'])
            if al is not None:
                tp=t.nodes.new('ShaderNodeBsdfTransparent');m2=t.nodes.new('ShaderNodeMixShader');t.links.new(al,m2.inputs[0]);t.links.new(tp.outputs[0],m2.inputs[1]);t.links.new(last,m2.inputs[2]);b.inputs['Alpha'].links and t.links.remove(b.inputs['Alpha'].links[0]);b.inputs['Alpha'].default_value=1;last=m2.outputs[0]
            t.links.new(last,ou.inputs[0])
t1=proto(model('island_tree_02'),'t1');t2=proto(model('tree_small_02'),'t2');leafy(1.75,1.05,.25)
gr=each('grass_medium_01',7);leafy(2.5,1.0,.45,True);gr+=each('grass_medium_02',3);leafy(1.6,1.,.4);fl=[each('celandine_01',4),each('flower_heliophila',3)];leafy(1.4);fe=each('fern_02',3);leafy(1.8,1.05,.35)
ALL=[t1,t2]+gr+fl[0]+fl[1]+fe
for i,o in enumerate(ALL):o.location=(0,3000+i*50,-3000)
CELL=512;S=np.zeros((2048,2048,4),np.float32)
def cell(i,w,h,items,y0=0.):
    """w x h metres, its foot at y0, seen level from the front and a little above"""
    q=[]
    for o,p,r,s in items:c=instance(o,p,r,s);q.append(c)
    for c in [x for x in bpy.data.objects if x.type=='CAMERA']:bpy.data.objects.remove(c)
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(w,h);o=link(bpy.data.objects.new('c',c));el=math.radians(9);z=y0+h/2;o.location=(0,-60*math.cos(el),z+60*math.sin(el));o.rotation_euler=(math.pi/2-el,0,0);sc.camera=o
    r=sc.render;r.pixel_aspect_x=1;shoot(OUT+'cell',CELL if w>=h else int(CELL*w/h),CELL if h>=w else int(CELL*h/w),72);a=np.load(OUT+'cell.npz')['c'];a=cv2.resize(a,(CELL,CELL),interpolation=cv2.INTER_AREA);S[i//4*CELL:(i//4+1)*CELL,i%4*CELL:(i%4+1)*CELL]=a
    for x in q:bpy.data.objects.remove(x)
for i,(o,r,t) in enumerate(((t1,.4,.10),(t1,2.3,.16),(t2,1.0,.10),(t1,4.3,.05))):
    o2=o.copy();link(o2);k=9./o['h'];o2.rotation_mode='XYZ';o2.rotation_euler=(0,t,r);o2.location=(0,0,-.1);o2.scale=(k,)*3
    cell(i,13.,13.,[],-.4);bpy.data.objects.remove(o2)
H_=lambda o:o['h']
def tuft(n,w,h,P,sd):g=np.random.default_rng(sd);return [(P[g.integers(len(P))],(g.normal(0,w),g.normal(0,.25),-.03),g.uniform(0,6.28),h*g.uniform(.6,1.15)/H_(P[0])*1.) for _ in range(n)]
for i in range(4):cell(4+i,2.4,1.2,tuft(34,.36,.42,gr[:7] if i<3 else gr[7:],i+1),-.06)
for i in range(2):cell(8+i,2.4,1.2,tuft(26,.38,.36,gr[:7],i+11)+tuft(16,.36,.55,fl[i],i+21),-.06)
cell(10,2.4,1.2,tuft(4,.30,.42,fe,31)+tuft(12,.5,.3,gr[:7],32),-.06);cell(11,2.6,1.3,[(t2,(-.1,.1,-.05),2.,1.05/t2['h']),(t2,(.55,.3,-.05),4.,.8/t2['h']),(t2,(-.7,.3,-.05),1.,.75/t2['h'])]+tuft(16,.6,.34,gr[:7],42),-.06)
ivy=N('ivy');v_=vcol(ivy,(1,1,1));ivy.bsdf(v_,.55)
for i in range(4): # creeper: a few stems, leaves thick at the lip and thinning
    g=np.random.default_rng(50+i);V=[];F=[];C=[];st=[]
    for k in range(5+i%2):
        x=g.normal(0,.38);L=g.uniform(1.6,5.2);ph=g.uniform(0,6);p=[(x+.18*math.sin(1.7*u*L+ph)+.05*L*u*(g.random()-.5),.1*math.cos(2*u*L+ph),-L*u) for u in np.linspace(0,1,24)];st.append(p)
        for u in np.arange(0,1,.06/L*1.):
            j=u*23;a=np.array(p[int(j)]);b=np.array(p[min(23,int(j)+1)]);c=a+(b-a)*(j%1)+g.normal(0,[.13*(1.2-u),.12,.03]);s=g.uniform(.07,.14)*(1.15-.5*u);an=g.normal(0,.7);t=g.uniform(.2,1.1);co=(math.cos(an),math.sin(an));n0=len(V)
            for lx,ly in((0,0),(.8,-.35),(.62,-1.05),(0,-1.7),(-.62,-1.05),(-.8,-.35)):V.append((c[0]+s*(lx*co[0]+ly*-co[1]*.4),c[1]-s*(abs(ly)*math.sin(t)),c[2]+s*(ly*co[0]*math.cos(t)+lx*co[1]*.5)))
            F.append(tuple(range(n0,n0+6)));w=g.uniform(.7,1.35);C+=[(.075*w*g.uniform(.8,1.5),.15*w,.025*w)]
    o=mesh('ivy%d'%i,V,F,ivy.m,False,col=np.array(C,np.float32));t=tubes(st,.012,flat('stem',(.13,.09,.05)));cell(12+i,2.8,5.6,[],-5.55);bpy.data.objects.remove(o);bpy.data.objects.remove(t)
al=np.clip(S[...,3],0,1);c=S[...,:3]/np.maximum(al,1e-3)[...,None];k=(al>.25).astype(np.float32);num=c*k[...,None];fill=c.copy();todo=k<.5
for s_ in(1,2,4,8,16,32,64):
    d=cv2.blur(k,(2*s_+1,)*2);nn=cv2.blur(num,(2*s_+1,)*2);g_=todo&(d>1e-3);fill[g_]=nn[g_]/d[g_][:,None];todo&=~g_
im=(255*np.clip(fill/2,0,1)**(1/2.2)+.5).astype(np.uint8);cv2.imwrite(GAME+'assets/plates/ih_grow.webp',np.dstack([im[...,::-1],(al*255).astype(np.uint8)]),[cv2.IMWRITE_WEBP_QUALITY,88])
# close-cut turf from above
n=512;p=64;hgt=np.zeros((n+2*p,)*2,np.float32);lx,ly=hgt.copy(),hgt.copy();br=hgt+.35
for i in range(30000):
    x,y=rg.uniform(0,n,2);a=rg.normal(-1.57,.9);L=rg.uniform(8,24);w=1 if rg.random()<.6 else 2;h=float(i/30000);b=float(rg.uniform(.3,1.)*(.55+.45*h));dx,dy=math.cos(a),math.sin(a)
    for ox in(-n,0,n):
        for oy in(-n,0,n):
            X,Y=x+ox+p,y+oy+p
            if -30<X<n+2*p+30 and -30<Y<n+2*p+30:
                q=((int(X*8),int(Y*8)),(int((X+dx*L)*8),int((Y+dy*L)*8)))
                cv2.line(lx,*q,dx*.8,w,cv2.LINE_AA,3);cv2.line(ly,*q,dy*.8,w,cv2.LINE_AA,3);cv2.line(br,*q,b,w,cv2.LINE_AA,3)
crop=lambda a:cv2.GaussianBlur(a,(0,0),.7)[p:-p,p:-p];tex=np.dstack([crop(br)*255,crop(ly)*127+128,crop(lx)*127+128]).clip(0,255).astype(np.uint8);cv2.imwrite(GAME+'assets/plates/ih_turf.webp',tex,[cv2.IMWRITE_WEBP_QUALITY,82])
a=cv2.imread(TEX+'rock_face_03_d.jpg');cv2.imwrite(GAME+'assets/plates/ih_stone.webp',cv2.resize(a,(1024,1024),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,80])
for f in('grow','turf','stone'):print(f,os.path.getsize(GAME+f'assets/plates/ih_{f}.webp')//1024,'KB')
