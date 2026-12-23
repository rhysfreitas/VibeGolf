from gal import *
import gal
LITE='lite' in sys.argv
random.seed(7);R=np.random.default_rng(7);sc=reset();sc.cycles.max_bounces=4;J,Tg=data('carnival');TT=lambda k,nm,**q:at(Tg,k,nm,**q)
P0=lambda nm:(Tg[nm]['x'],Tg[nm]['d'],Tg[nm]['y'],Tg[nm]['y']-Tg[nm]['h']/2)
world(TEX+'qwantani_night_puresky.exr',120,(.55,.62,1.15),.35);sky(.42,(.50,.42,1.0))
RED,CREAM,NAVY,TEAL,GOLD=(.42,.022,.018),(.78,.66,.44),(.022,.035,.11),(.02,.13,.15),(.80,.50,.13)
red,cream,navy,teal=[paint(c,.32,0,wear=.62,k=.9,under=(.09,.05,.03)) for c in(RED,CREAM,NAVY,TEAL)];plum=paint((.13,.02,.07),.4,wear=.55)
brass=paint((.72,.42,.12),.22,1,wear=.35,under=(.10,.055,.025));iron=flat('ironp',(.05,.048,.05),.4,.9);gold=paint((.85,.52,.13),.28,.9,wear=.2);bk=flat('black',(.003,.003,.004),1);wd=wood('weathered_planks',.5,tint=(1.0,.78,.6));tin=paint((.60,.60,.60),.25,1,wear=.4)
yel=paint((.80,.42,.03),.3,wear=.35);blu=paint((.03,.12,.42),.3,wear=.4);grn=paint((.03,.24,.10),.3,wear=.4)
# ---------- bulbs, thousands, one mesh a colour; and the light they throw
BL={};LT=[]
def bulb(x,d,y,r=.17,c='w'):BL.setdefault((gal.CUR,c),[]).append((x,d,y,r))
def bline(a,b,step=1.1,r=.17,c='w'):
    a,b=np.array(a,float),np.array(b,float);n=max(1,int(np.linalg.norm(b-a)/step))
    for i in range(n+1):
        p=a+(b-a)*i/n
        if R.random()>.03:bulb(*p,r,c if len(c)==1 else c[i%len(c)])
def ring(x,d,y,r,n,br=.15,c='w'):[bulb(x+math.cos(a)*r,d,y+math.sin(a)*r,br,c if len(c)==1 else c[i%len(c)]) for i,a in enumerate(np.linspace(0,2*math.pi,n,endpoint=False))]
def flushb():
    import bmesh
    def ball(sub):
        bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1);v=np.array([v.co[:] for v in bm.verts],np.float32);f=np.array([[v.index for v in f.verts] for f in bm.faces]);bm.free();return v,f
    SH={3:ball(3),1:ball(1)} # round where you can see it: near ones, and the big ones on the towers
    for k,(c,e) in dict(w=((1,.60,.24),16),r=((1,.06,.03),14),b=((.12,.35,1),16),g=((.15,1,.25),10)).items():
        m=glow('b'+k,c,e);m.pass_index=8 # they run and twinkle in the game
        for (g,k2),q0 in BL.items():
            if k2!=k:continue
            q0=np.array(q0,np.float32);near=q0[:,3]/(np.hypot(q0[:,0],q0[:,1])+2)>.0035
            for sub,q in((3,q0[near]),(1,q0[~near])):
                if not len(q):continue
                bv,bf=SH[sub];v=(bv[None]*q[:,None,3:]+q[:,None,:3]).reshape(-1,3);f=(bf[None]+np.arange(len(q))[:,None,None]*len(bv)).reshape(-1,3);grp(g);mesh('bulbs',v,f,m);grp()
# ---------- the ground: a wet boardwalk and the midway's old bricks
n=N('wet');p=n.pos();a=n.img(TX('dark_wooden_planks'),p,.12);pud=n.ramp(n.noise(.16,5,p,.55),.50,.60)
gm=n.bsdf(n.mix(pud,n.mix(1,a,(.75,.62,.55),'MULTIPLY'),(.006,.006,.008)),n.mix(pud,(.42,)*3,(.03,)*3),bump=n.mix(pud,a,(.5,)*3),bs=.5,bd=.06)
mesh('gr',[(-260,-6,-6),(260,-6,-6),(260,400,-6),(-260,400,-6)],[(0,1,2,3)],gm)
# ---------- the shelves
for b in[q for q in J['BOXES'] if q['id']=='shelf']:
    x0,x1=b['x']-b['hw'],b['x']+b['hw'];f=b['d']-b['hd'];top=b['y1'];h=top+6;k=b['row'];body=(navy,teal,plum)[k%3]
    q=W(body);q.box(b['x'],b['d'],-6,2*b['hw'],2*b['hd'],h-.32);q.done(.08);q=W(wd);nb=5;[q.box(b['x'],f-.35+.75+i*1.5,top-.3,2*b['hw']+.8,1.46,.3) for i in range(5)];q.done(.03)
    sc_ok=k in(0,2,4);m=int((x1-x0)/1.75);w=(x1-x0)/m;q1,q2=W(red),W(cream)
    for i in range(m):
        q=(q1,q2)[i%2];x=x0+(i+.5)*w;q.box(x,f-.18,top-.95,w*.985,.14,.62);b_=q.b;M=Matrix.Translation((x,f-.11,top-1.45))@FACE;c=len(b_.v);seg=12
        if not sc_ok:continue
        b_.v.append((x,f-.25,top-.95));[b_.v.append((x+math.cos(math.pi+math.pi*j/seg)*w*.49,f-.25,top-.95+math.sin(math.pi+math.pi*j/seg)*w*.42)) for j in range(seg+1)]
        for j in range(seg):b_.f.append((c,c+1+j,c+2+j));b_.c.append((1,1,1))
        if i%2:bulb(x,f-.42,top-.95-w*.42-.1,.10,'w')
    q1.done(.02);q2.done(.02);q=W(gold);q.box(b['x'],f-.34,top-.42,2*b['hw']+.7,.22,.34);q.box(b['x'],f-.3,top-1.02,2*b['hw']+.5,.2,.12);q.done(.03);bline((x0,f-.62,top-.22),(x1,f-.62,top-.22),1.15,.17)
    if h>3: # painted panels on the riser below the valance
        q=W(gold);np_=int((x1-x0)/8)
        for i in range(np_):
            xa,xb=x0+(i+.08)*(x1-x0)/np_,x0+(i+.92)*(x1-x0)/np_;za,zb=max(-5.6,top-7.5),top-(2.2 if sc_ok else 1.5)
            if zb-za>1.4:[q.beam(u,v,.14) for u,v in(((xa,f-.05,za),(xb,f-.05,za)),((xa,f-.05,zb),(xb,f-.05,zb)),((xa,f-.05,za),(xa,f-.05,zb)),((xb,f-.05,za),(xb,f-.05,zb)))]
        if q.b.v:q.done(.02)
        for i in range(np_): # a painted lozenge in every panel, a bulb at its heart
            xm=x0+(i+.5)*(x1-x0)/np_;za,zb=max(-5.6,top-7.5),top-(2.2 if sc_ok else 1.5);zm=(za+zb)/2;r1=min(2.6,(x1-x0)/np_*.36);r2=(zb-za)*.40
            if zb-za<1.4:continue
            for kk,(mm,s_) in enumerate(((gold,1),((red,cream,yel)[(i+k)%3],.86),((cream,red,navy)[(i+k)%3],.42))):mesh('loz',[(xm-r1*s_,f-.06-kk*.02,zm),(xm,f-.06-kk*.02,zm-r2*s_),(xm+r1*s_,f-.06-kk*.02,zm),(xm,f-.06-kk*.02,zm+r2*s_)],[(0,1,2,3)],mm)
            bulb(xm,f-.25,zm,.16,'w')
    for s,x in((-1,x0-.5),(1,x1+.5)):lathe((x,f-.2,-6),[(.62,0),(.62,.6),(.36,.9),(.36,h+1.2),(.6,h+1.5),(.36,h+1.8),(0,h+1.8)],brass,16);bulb(x,f-.2,top+2.35,.52)
    LT.append((b['x'],f-3.0,top+1.2,2*b['hw']))
# a wash of warm light along every row, from the bulbs' side
for x,d,y,w in LT:
    o=area((x,d,y-.2),(x,d+6,y+1.2),(1,.62,.30),w*52,w,.5);o.visible_camera=False;o.visible_glossy=False
# ---------- the back wall: the works. A mainspring in the middle, and the train of wheels it drives
wz=117;q=W(navy);[q.box(-57.6+(i+.5)*7.2,119,-6,7.1,4,42) for i in range(16)];q.done(.1);q=W(plum);[q.box(-57.6+i*7.2,wz-.15,-6,1.1,.8,42) for i in range(17)];q.box(0,119,36,118,5.4,1.6);q.done(.1);q=W(gold);[q.box(0,wz-.5,y,117,.5,h) for y,h in((35.2,.5),(37.4,.6))];q.done(.05);bline((-57,wz-1.0,37.1),(57,wz-1.0,37.1),1.6,.24)
def gear(x,y,r,teeth,z=wz-1.2,th=.8,mat=brass,sp=6,rot=0):
    v=[];n_=teeth*4;ri=r*.80;ro=r
    for zz in(z,z+th):
        for i in range(n_):a=rot+i/n_*2*math.pi;rr=ro if i%4 in(1,2) else ro*.885;v.append((x+math.cos(a)*rr,zz,y+math.sin(a)*rr))
        for i in range(n_):a=rot+i/n_*2*math.pi;v.append((x+math.cos(a)*ri*.93,zz,y+math.sin(a)*ri*.93))
    f=[]
    for i in range(n_):
        j=(i+1)%n_;f.append((i,n_+i,n_+j,j));f.append((i,j,2*n_+j,2*n_+i));f.append((n_+i,3*n_+i,3*n_+j,n_+j))
    o=mesh('gear',v,f,mat);m=o.modifiers.new('b','BEVEL');m.width=.05;m.limit_method='ANGLE';q=W(mat)
    for i in range(sp):a=rot+i/sp*2*math.pi;q.beam((x,z+th/2,y),(x+math.cos(a)*ri*.95,z+th/2,y+math.sin(a)*ri*.95),r*.10,th*.6)
    q.done(.04);lathe((x,z-.25,y),[(0,-.2),(r*.10,-.2),(r*.17,.1),(r*.17,th+.2)],mat,24,FACE)
gx,gy_=16.5,29.6
gear(-11,29,7.4,36,sp=8,rot=.05);gear(3.4,31.6,6.0,28,z=wz-1.6,sp=6,mat=paint((.52,.20,.09),.25,1,wear=.4));gear(14.4,26.8,5.0,24,sp=5,rot=.1);gear(-22.6,31.6,4.6,22,sp=5,z=wz-1.7,mat=paint((.52,.20,.09),.25,1,wear=.4));gear(23.4,31.4,4.2,20,sp=5,rot=.1);gear(-52,29.5,5.0,24,sp=6);gear(52,27,6.0,28,sp=6)
sp_=[(-11+math.cos(a)*(.9+a*.205),wz-1.75,29+math.sin(a)*(.9+a*.205)) for a in np.linspace(0,23,420)];tube(sp_,.17,paint((.12,.20,.34),.2,1,wear=.2)) # the mainspring, blued steel
for x,y,e,c in((-11,26,5200,(1,.62,.30)),(12,26,5200,(1,.62,.30)),(-40,27,3600,(.7,.5,1)),(44,27,3600,(.7,.5,1))):o=spot((x,103,47),(x,117,27),c,e*14,95,1);o.visible_glossy=False
# the marquee over it
q=W(red);q.box(0,wz-.2,39.4,60,1.2,12.6);q.done(.1);q=W(gold);[q.box(0,wz-.7,y,61,.9,.7) for y in(39.1,51.7)];[q.box(s*30.2,wz-.7,39.1,.7,.9,13.2) for s in(-1,1)];q.done(.06);sg=glow('sign',(1,.70,.34),4.2);text('MECHANICAL',(0,wz-1.0,48.3),5.2,sg,ext=.2);text('CARNIVAL',(0,wz-1.0,43.0),6.0,sg,ext=.2)
for a,b_ in(((-29.5,39.9),(29.5,39.9)),((-29.5,51.5),(29.5,51.5)),((-29.5,39.9),(-29.5,51.5)),((29.5,39.9),(29.5,51.5))):bline((a[0],wz-1.3,a[1]),(b_[0],wz-1.3,b_[1]),1.4,.26,'wr')
# ---------- the towers
for b in[q for q in J['BOXES'] if q['id']=='tower']:
    x,d,y=b['x'],b['d'],b['y1'];q=W(plum);q.box(x,d,-6,10,10,y+6);q.done(.15);q=W(gold);[q.box(x,d,z,11,11,.6) for z in(-1,10,21,y)];q.done(.08);z=2
    while z<y-6:
        mesh('tw',[(x-1.6,d-5.06,z),(x+1.6,d-5.06,z),(x+1.6,d-5.06,z+4.2),(x-1.6,d-5.06,z+4.2)],[(0,1,2,3)],glow('tw',(1,.55,.2),2.2));q=W(cream);[q.beam((x+a,d-5.15,z),(x+b_,d-5.15,z+c_),.24) for a,b_,c_ in((-1.6,-1.6,4.2),(1.6,1.6,4.2),(0,0,4.2))];[q.beam((x-1.7,d-5.15,z+c_),(x+1.7,d-5.15,z+c_),.24) for c_ in(0,2.1,4.2)];q.done(.02);z+=11
    pr=[(4.6,0),(5.6,1.6),(5.9,3.2),(5.2,5.4),(3.6,7.6),(1.8,9.4),(.7,11.4),(.25,13.6),(0,15.6)];ns_=16
    for i in range(ns_):
        v=[];f=[]
        for r_,z_ in pr:
            for j in range(4):a=(i+j/3)/ns_*2*math.pi;bul=1+.05*math.sin(j/3*math.pi);v.append((x+math.cos(a)*r_*bul,d+math.sin(a)*r_*bul,y+.6+z_))
        for k in range(len(pr)-1):
            for j in range(3):f.append((k*4+j,k*4+j+1,k*4+j+5,k*4+j+4))
        mesh('dome',v,f,(red,cream)[i%2],True)
    [bline((x+s*5.1,d-5.2,-5),(x+s*5.1,d-5.2,y),1.3,.2,'wb') for s in(-1,1)];ring(x,d-5.4,y+.3,.01,1);spot((x*.8,d-22,-3),(x,d,y),(1,.55,.45),16000,60,1)
# ---------- cans and bottles
for i,nm in enumerate(('Tin can 1','Tin can 2','Tin can 3')):
    x,d,y,f=P0(nm);grp(nm);pc=[(0,0),(.60,0),(.64,.05),(.60,.10)]+[(.60+.018*(j%2),.10+j*.075) for j in range(17)]+[(.60,1.38),(.64,1.43),(.64,1.48),(.57,1.48),(.57,1.42),(0,1.42)]
    for j,(dx,dz) in enumerate(((-1.34,0),(0,0),(1.34,0),(-.67,1.49),(.67,1.49))):lathe((x+dx,d+.8,f+dz-.1),pc,tin,28);lathe((x+dx,d+.8,f+dz+.2),[(.626,0),(.626,.86)],(red,blu,yel,grn,red)[(j+i)%5],28);lathe((x+dx,d+.8,f+dz+.5),[(.632,0),(.632,.26)],cream,28)
for nm in('Milk bottles 1','Milk bottles 2'):
    x,d,y,f=P0(nm);grp(nm);mw=paint((.80,.77,.70),.18,wear=.12);pb=[(.0,0),(.40,0),(.44,.08),(.44,.75),(.36,1.0),(.19,1.25),(.18,1.45),(.24,1.5),(.24,1.6),(0,1.6)]
    for r_,(z_,xs_) in enumerate(((0,(-1,0,1)),(1.6,(-.5,.5)))):
        for u in xs_:lathe((x+u*.98,d+.8,f+z_),pb,mw,24);lathe((x+u*.98,d+.8,f+z_+.36),[(.452,0),(.452,.26)],red,24)
grp()
# ---------- spinners
def star(x,d,y,r,mat,k=.45,n=5,th=.35,rot=0):
    v=[(x,d-th,y)];[v.append((x+math.sin(rot+i*math.pi/n)*r*(1 if i%2==0 else k),d,y+math.cos(rot+i*math.pi/n)*r*(1 if i%2==0 else k))) for i in range(2*n)];v.append((x,d+th,y));m=2*n
    return mesh('star',v,[(0,1+(i+1)%m,1+i) for i in range(m)]+[(m+1,1+i,1+(i+1)%m) for i in range(m)],mat)
for nm,m1,m2,rt in(('Star spinner 1',yel,red,.2),('Star spinner 2',red,yel,-.3)):
    x,d,y,f=P0(nm);grp(nm);lathe((x,d+.7,y),[(0,-.02),(1.86,0),(1.86,.14)],(teal if m1 is yel else cream),40,FACE);star(x,d+.45,y,1.8,m1,rot=rt);star(x,d+.3,y,.9,m2,rot=rt+.6);ring(x,d+.35,y,1.72,16,.09,'w');lathe((x,d+1.2,f-.2),[(.16,0),(.16,1.9),(0,1.9)],brass)
x,d,y,f=P0('Pinwheel');grp('Pinwheel')
for i in range(8):
    a=i/8*2*math.pi;c,s=math.cos(a),math.sin(a);c2,s2=math.cos(a+.62),math.sin(a+.62);o=mesh('pw',[(x,d+.3,y),(x+c*1.7,d+.45,y+s*1.7),(x+c2*1.45,d-.05,y+s2*1.45),(x+c2*.5,d+.0,y+s2*.5)],[(0,1,2,3)],(red,yel,blu,cream)[i%4]);m=o.modifiers.new('s','SOLIDIFY');m.thickness=.05
lathe((x,d-.1,y),[(0,-.12),(.2,-.05),(.24,.12)],gold,20,FACE);lathe((x,d+.6,f-1.0),[(.12,0),(.12,2.2),(0,2.2)],brass)
grp();TT('cat','Tin cat',yaw=0,m=1.2);x,d,y,f=P0('Tin cat')
x,d,y,f=P0('The shy one');q=W(plum);[q.box(x+s*2.4,d+1,f-.4,.4,2.6,3.6) for s in(-1,1)];q.box(x,d+1,f+3.0,5.4,3,.4);q.box(x,d+2.4,f-.4,5,.2,3.6);q.done(.05);mesh('bk',[(x-2.2,d+.6,f-.4),(x+2.2,d+.6,f-.4),(x+2.2,d+.6,f+3),(x-2.2,d+.6,f+3)],[(0,1,2,3)],bk);grp('The shy one');[lathe((x+s*.5,d+.4,y+.1),[(0,0),(.2,0)],glow('eyes',(1,.72,.18),5),16,FACE) for s in(-1,1)];grp()
# ---------- the duck row: a painted river, a chain, tin ducks
x,d,y,f=P0('Duck 1');MV={'Duck 1':(0,f,d)};grp('Duck 1');put('ph:rubber_duck_toy',0,d+.25,f,w=Tg['Duck 1']['w']*1.12,h=3.8,yaw=58);lathe((0,d+1.2,f-.35),[(1.2,0),(1.2,.35),(0,.35)],brass,24);grp() # one picture for all four
recolor([o for o in bpy.data.objects if o.get('tg')=='Duck 1' and 'duck' in o.name][0],.53,1.35,.95)
b=[q for q in J['BOXES'] if q['id']=='shelf'][2];q=[W(blu),W(teal)]
for j,(dz,amp) in enumerate(((65.0,.34),(68.8,.40))):
    X=np.linspace(-38,38,381);v=[];f=[]
    for i,x in enumerate(X):v+=[(x,dz,b['y1']-.1),(x,dz,b['y1']+.42+amp*abs(math.sin(x*.62+j*.9))+(1.0 if j else 0))]
    for i in range(380):f.append((2*i,2*i+2,2*i+3,2*i+1))
    o=mesh('wave',v,f,(blu,teal)[j]);m=o.modifiers.new('s','SOLIDIFY');m.thickness=.16
for c in[q for q in J['BOXES'] if q['id']=='cabinet']:
    x,d=c['x'],c['d'];q=W(red);q.box(x,d,c['y0'],7.2,5.2,6);q.done(.12);q=W(gold);[q.box(x,d,c['y0']+z,7.8,5.8,.4) for z in(0,5.9)];q.done(.05);lathe((x,d,c['y1']+.3),[(3.9,0),(3.2,1.0),(1.4,2.2),(.3,3.2),(0,3.8)],cream,8);ring(x,d-2.75,c['y0']+3,2.0,20,.14,'wr');text('QUACK',(x,d-2.7,c['y0']+3),1.35,gold,ext=.06)
# ---------- the carousel
cx=(Tg['Carousel horse 1']['x']+Tg['Carousel horse 3']['x'])/2;cd=84.5;rx=11.6;y0=8.1
for i in range(28):
    a0,a1=[k/28*2*math.pi for k in(i,i+1)];E=lambda a,r,z,k=.42:(cx+math.cos(a)*r,cd+math.sin(a)*r*k,z);mt=(red,cream)[i%2]
    mesh('can',[E(a0,rx,14.6),E(a1,rx,14.6),E(a1,rx*.45,16.7),E(a0,rx*.45,16.7),(cx,cd,17.9)],[(0,1,2,3),(3,2,4)],mt)
    if math.sin((a0+a1)/2)<.15:mesh('val',[E(a0,rx+.05,13.4),E((a0+a1)/2,rx+.05,12.9),E(a1,rx+.05,13.4),E(a1,rx+.05,14.7),E(a0,rx+.05,14.7)],[(0,1,2,3,4)],(gold,teal)[i%2]);bulb(*E(a0,rx+.35,14.75),.17,'w');bulb(*E(a0,rx+.2,13.3),.12,'w')
lathe((cx,cd+2,y0),[(2.4,0),(2.4,6.5)],cream,20);[bulb(cx+math.cos(a)*2.55,cd+2+math.sin(a)*2.55,y0+.6+k*1.3,.12,'w') for a in np.linspace(math.pi,2*math.pi,9) for k in range(5)]
for i,cl in enumerate(((1,1,1),(.9,.6,.4),(1,1,1))):
    nm='Carousel horse %d'%(i+1);x,d,y,f=P0(nm);grp(nm);o=TT('ph:horse_statue_01',nm,yaw=0,m=1.12);
    for k in range(len(o.data.materials)):pass
    if i==0:o.data=o.data.copy();o.data.materials.clear();o.data.materials.append(cream)
    if i==1:o.data=o.data.copy();o.data.materials.clear();o.data.materials.append(paint((.035,.03,.035),.22,wear=.15))
    if i==2:o.data=o.data.copy();o.data.materials.clear();o.data.materials.append(gold)
    lathe((x,d+1.5,f-.2),[(.13,0),(.13,6.6)],brass,12);q=W(red);q.box(x,d+1.35,y+.55,1.5,1.5,.3);q.done(.08);grp()
[point((cx+u,cd-5.5,12.6),(1,.68,.38),1500,.5) for u in(-7.5,0,7.5)]
# ---------- the bullseyes
for i in range(1,4):
    x,d,y,f=P0('Bullseye board %d'%i);grp('Bullseye board %d'%i)
    for k,(r_,m) in enumerate(((2.15,cream),(1.72,red),(1.28,cream),(.84,red),(.42,yel))):lathe((x,d+.6-k*.05,y),[(0,0),(r_,0),(r_,.12)],m,48,FACE)
    lathe((x,d+.62,y),[(2.15,-.1),(2.36,-.1),(2.36,.3)],brass,48,FACE);ring(x,d+.4,y,2.26,24,.10,'w');q=W(wd);[q.beam((x+s*1.4,d+1.6,f-.4),(x+s*.5,d+.9,y+1.5),.3) for s in(-1,1)];q.done();grp()
# ---------- the high striker
x,d,y,f=P0('High striker');grp('High striker');q=W(red);q.box(x,d+1.4,f-.3,4.6,2.6,1.3);q.done(.12);lathe((x,d+1.2,f+1.0),[(1.1,0),(1.1,.3),(.8,.5),(0,.5)],gold,28);q=W(wd);q.beam((x+1.3,d+.2,f+.9),(x-1.4,d+.6,f+4.6),.2);q.done();lathe((x-1.75,d+.6,f+3.9),[(0,0),(.55,0),(.62,.1),(.62,1.5),(.55,1.6),(0,1.6)],wood('bark_brown_02',.8,tint=(1.6,1.2,.9)),24,Matrix.Rotation(1.0,4,'Y'));ring(x,d+.05,f+.35,.01,1);grp()
bx,bd,by,bf=P0('Striker bell');q=W(cream);q.box(bx,bd+1.4,8,3.0,.8,bf-8+4.6);q.done(.08);q=W(red);[q.box(bx+s*1.65,bd+1.3,8,.4,1.1,bf-8+4.8) for s in(-1,1)];q.done(.05);[bline((bx+s*1.65,bd+.65,8.6),(bx+s*1.65,bd+.65,bf+4.4),.9,.16,'wr') for s in(-1,1)];q=W(blu);[q.box(bx,bd+.95,9+i*1.6,2.0,.12,.16) for i in range(7)];q.done(.01);TT('bigbell','Striker bell',m=1.05)
x,d,y,f=P0('Big bell');TT('bigbell','Big bell',m=1.0);grp('Big bell');q=W(red);[q.beam((x+s*2.7,d+1.5,f-.4),(x+s*2.3,d+1.5,f+5),.45) for s in(-1,1)];q.box(x,d+1.5,f+4.7,5.8,.7,.5);q.done(.05);ring(x,d+1.9,y,2.75,14,.10,'w');grp()
x,d,y,f=P0('Jackpot star');grp('Jackpot star');star(x,d+.6,y,2.9,gold,th=.7);star(x,d+.0,y,1.5,red,th=.5,rot=.63)
for i in range(10):
    a0,a1=i*math.pi/5,(i+1)*math.pi/5;r0,r1=(2.75,1.24) if i%2==0 else(1.24,2.75);bline((x+math.sin(a0)*r0,d+.05,y+math.cos(a0)*r0),(x+math.sin(a1)*r1,d+.05,y+math.cos(a1)*r1),.8,.085,'w')
lathe((x,d+1.4,f-.5),[(.22,0),(.22,2.2),(0,2.2)],brass);grp();spot((x,d-26,-2),(x,d,y),(1,.75,.4),30000,16,.6)
# ---------- the calliope: a rank of brass pipes on a painted chest
x,d,y,f=P0('Calliope');grp('Calliope');q=W(red);q.box(x,d+1.7,f-.2,9,2.6,1.8);q.done(.1);q=W(gold);[q.box(x,d+1.7,f+z,9.4,2.9,.22) for z in(-.2,1.5)];q.done(.03)
for i in range(15):
    u=(i-7)/7;h=1.7+2.0*(1-abs(u))**.7+.5*(abs(u)>.75);lathe((x+u*4.0,d+1.1,f+1.7),[(.10,0),(.23,.35),(.23,h-.1),(.27,h),(.2,h)],brass,16);q=W(bk);q.box(x+u*4.0,d+.86,f+2.05,.24,.04,.16);q.done(.005)
bline((x-4.4,d+.2,f+1.75),(x+4.4,d+.2,f+1.75),.6,.12,'wr');grp()
# ---------- the swing ride
s1,s3=Tg['Swing chair 1'],Tg['Swing chair 2'];cx=(s1['x']+s3['x'])/2;cd=112;hy=32.0
lathe((cx,cd,21.5),[(2.4,0),(2.4,1),(1.3,2),(1.1,hy-22)],teal,20);
for i in range(24):
    a0,a1=[k/24*2*math.pi for k in(i,i+1)];E=lambda a,r,z,k=.45:(cx+math.cos(a)*r,cd+math.sin(a)*r*k,z);mesh('sr',[E(a0,8.6,hy),E(a1,8.6,hy),(cx,cd,hy+3.6)],[(0,1,2)],(blu,cream)[i%2]);mesh('sv',[E(a0,8.6,hy-1.2),E(a1,8.6,hy-1.2),E(a1,8.6,hy),E(a0,8.6,hy)],[(0,1,2,3)],(gold,red)[i%2]);
    if math.sin(a0)<.1:bulb(*E(a0,8.8,hy+.05),.19,'w');bulb(*E(a0,8.8,hy-1.2),.14,'b')
def chair(x,d,y,s=1,ax=None):
    q=W(red);q.box(x,d+.8,y-1.0*s,2.3*s,1.5*s,.28);q.box(x,d+1.5,y-1.0*s,2.3*s,.25,2.1*s);q.done(.08);q=W(gold);[q.box(x+u*1.15*s,d+.8,y-1.0*s,.18,1.5*s,1.0*s) for u in(-1,1)];q.done(.04);tx=cx+(x-cx)*.86;[tube([(x+u*1.05*s,d+.8,y+.9*s),(tx+u*.5,d+2.2,hy-1)],.045,iron) for u in(-1,1)]
for t in(s1,s3):grp(t['name']);chair(t['x'],t['d'],t['y'],1.25);grp()
for u in(-.45,.12,.5):chair(cx+u*9,115,24.6,1.0)
# ---------- the big wheel
w_=J['WHEEL'];x,d,y,f=P0('Wheel hub');r=w_['r']
for zz in(-1.5,1.5):
    for r_,k in((r,.17),(r*.86,.11),(r*.35,.11)):tube([(x+math.cos(a)*r_,d+1.8+zz,y+math.sin(a)*r_) for a in np.linspace(0,2*math.pi,73)[:-1]],k,(red if r_==r else cream),True)
    for i in range(18):a=i/18*2*math.pi+math.radians(2.5);tube([(x+math.cos(a)*.6,d+1.8+zz,y+math.sin(a)*.6),(x+math.cos(a)*r,d+1.8+zz,y+math.sin(a)*r)],.075,cream)
ring(x,d+.05,y,r,60,.18,'wrwb')
for i in range(18):a=i/18*2*math.pi+math.radians(2.5);bline((x+math.cos(a)*2.4,d+.1,y+math.sin(a)*2.4),(x+math.cos(a)*r*.93,d+.1,y+math.sin(a)*r*.93),1.25,.10,'w')
[tube([(x+s*7.5,d+1.8+zz*2,7.9),(x,d+1.8+zz,y)],.34,teal) for s in(-1,1) for zz in(-1.6,1.6)];grp('Wheel hub');lathe((x,d+.2,y),[(0,-.4),(1.3,-.3),(2.2,.2),(2.2,1.4)],gold,40,FACE);star(x,d-.3,y,1.9,red,th=.3);ring(x,d-.1,y,2.0,16,.11,'w');grp()
for i in range(10):
    a=math.radians(20+i*35);
    if i>=11:break
    a=math.radians(20+i*36) if i>4 else math.radians((20,55,90,125,160)[i])
    gx,gz=x+math.cos(a)*r,y+math.sin(a)*r;o=put('gondola',gx,d+.4,gz-1.3,w=4.2,h=3.3,yaw=-25);
    if i<4:o['tg']='Gondola %d'%(i+1)
    recolor(o,(.5,.03,.62,.86,.5)[i%5],1.6,1.25)
# ---------- the coaster
C=[Vector((a,b,c)) for a,c,b in J['COASTER']];nr=[]
for i,p in enumerate(C):e=(C[min(i+1,len(C)-1)]-C[max(i-1,0)]).normalized();nr.append(Vector((0,1,0)).cross(e).normalized())
for s in(-.85,.85):tube([p+Vector((0,s+1.6,0)) for p in C],.13,red)
tube([p+Vector((0,1.6,0))-n_*-.0-Vector((0,0,.5)) for p,n_ in zip(C,nr)],.2,cream);q=W(cream)
for p in C:q.beam(p+Vector((0,.7,-.05)),p+Vector((0,2.5,-.05)),.12);q.beam(p+Vector((0,1.6,-.5)),p+Vector((0,.75,0)),.1)
q.done(.02);sup=W(cream)
for i in range(4,len(C),7):
    p=C[i];lp=42<i<78
    if lp and p.z>10:continue
    g=-6
    for b in[q for q in J['BOXES'] if q['id']=='shelf']:
        if abs(p.y+1.6-b['d'])<b['hd']+.2 and abs(p.x-b['x'])<b['hw']:g=b['y1']
    if p.z-g>1.2:sup.beam(p+Vector((-.1,1.6,-.6)),(p.x-.1,p.y+1.6,g),.26);
sup.done(.03)
for i,p in enumerate(C):
    if i%2==0:bulb(p.x,p.y+.45,p.z-.28,.12,'wr'[i//2%2])
for i in range(4): # the train: a tub car with a rolled rim, a stripe, a lamp and two riders' bars; each one's picture taken level
    nm='Coaster car %d'%(i+1);x,y,d=-15+i*10,6.0,56;MV[nm]=(x,y,d);grp(nm);c=(red,yel,blu,grn)[i];s=1.12
    pf=[(-2.35,.55),(-2.1,.15),(1.7,.15),(2.5,.7),(2.65,1.35),(2.2,1.75),(1.5,1.6),(.9,1.55),(.55,2.0),(.2,1.55),(-.9,1.5),(-1.25,2.15),(-1.6,2.25),(-2.45,2.2),(-2.6,1.4)]
    v=[(x+a*s,d+z,y+.3+b*s) for z in(0,2.3) for a,b in pf];n=len(pf);o=mesh('car',v,[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]+[(k,n+k,n+(k+1)%n,(k+1)%n) for k in range(n)],c);m=o.modifiers.new('b','BEVEL');m.width=.12;m.segments=3;m.limit_method='ANGLE'
    tube([(x+a*s,d-.03,y+.3+b*s) for a,b in pf],.07,gold,True);q=W(cream);q.beam((x-2.35*s,d-.05,y+.3+.95*s),(x+2.45*s,d-.05,y+.3+1.05*s),.30,.10);q.done(.03)
    star(x+1.45*s,d-.08,y+.3+1.0*s,.42,gold,th=.12)
    for a in(-1.5,1.35):lathe((x+a*s,d-.12,y+.42),[(0,-.12),(.30,-.12),(.46,-.04),(.46,.12),(0,.12)],iron,24,FACE);lathe((x+a*s,d-.26,y+.42),[(0,-.03),(.14,-.03),(.14,.05)],gold,16,FACE)
    for a in(-.45,1.05):tube([(x+a*s,d+.5,y+.3+1.4*s),(x+(a+.1)*s,d+.5,y+.3+2.25*s),(x+(a+.1)*s,d+1.8,y+.3+2.25*s),(x+a*s,d+1.8,y+.3+1.4*s)],.07,brass)
    bulb(x+2.72*s,d+.4,y+.3+1.2*s,.24,'w');[bulb(x+a*s,d-.14,y+.3+1.55*s,.10,'w') for a in(-2.3,-1.7,-.6,-.1,2.0)];grp()
# ---------- the fair beyond, and strings of lights over the boardwalk
put('circus',-92,150,-6,h=34,yaw=20);put('circus',98,158,-6,h=36,yaw=-20);put('popcorn',-21.6,27,-6,h=5.2,yaw=25);point((-20.5,24,-2.4),(1,.7,.4),420,.3);point((-92,128,10),(1,.6,.35),30000,3);point((96,134,10),(1,.6,.35),30000,3)
[put('ph:wooden_barrels_01',a,b,-6,h=2.6) for a,b in((17.5,30),(-26,33))];put('ph:wooden_crate_02',20.4,31,-6,h=2.2,rot=20)
for x in(-25,25):
    for d in(14,36):lathe((x,d,-6),[(.32,0),(.32,.6),(.16,1),(.13,9.4),(.3,9.6),(0,9.8)],iron,12);bulb(x,d,4.2,.42);point((x*.97,d,3.9),(1,.62,.3),900,.4)
def swag(a,b,sag,n,c='wrwbwg'):
    a,b=Vector(a),Vector(b);P=[a.lerp(b,t)-Vector((0,0,sag*4*t*(1-t))) for t in np.linspace(0,1,n)];tube(P,.02,iron);[bulb(p.x,p.y,p.z-.16,.13,c[i%len(c)]) for i,p in enumerate(P)]
for a,b in(((-25,14,4),(-25,36,4)),((25,14,4),(25,36,4)),((-25,36,4),(-34,56,6)),((25,36,4),(34,56,6)),((-25,14,4),(-4.4,1.5,4.0)),((25,14,4),(4.4,1.5,4.0))):swag(a,b,1.6,26)
# soft fill so nothing is lost, and three follow spots from the booth's roof
for x,to in((-3,(-24,80,9)),(0,(0,80,8)),(3,(26,84,10))):o=spot((x,-2,7.5),to,(1,.80,.62),52000,38,.6,1);o.visible_glossy=False
if sys.argv[1]=='wide':booth(lamp=(1,.62,.30),dark=(1.1,.9,.82));point((0,-2.5,4.4),(1,.72,.48),110,.8)
flushb();finish('carnival',.2,J['T'],MV)
