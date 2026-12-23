# The Game Table, about x250 (1 m here = 4 mm on the table). A rainy afternoon; the cat has walked across the games.
from sc import *
from paths import HERE
sc=reset();sc.view_settings.look='AgX - Base Contrast';K=250.;TY=BY-1.2;FL=TY-190;CEIL=FL+680;CD=MID;WALL=1080.
A=lambda n:np.arange(n)
# ---------- the room
wp=N('wallpaper');c=wp.pos();i=wp.img(TX('quatrefoil_jacquard_fabric'),c,.0085);wpm=wp.bsdf(wp.mix(wp.ramp(bw(wp,i),.12,.55),(.045,.095,.075),(.13,.215,.165)),.8,bump=i,bs=.2,bd=.6)
oak=tmat('dark_wood',.0045,(1.9,1.35,.98),.42,.25,.4,obj=False,axis=(0,90,0),vs=.004,coat=.25);oakh=tmat('dark_wood',.0045,(1.9,1.35,.98),.42,.25,.4,obj=False,vs=.004,coat=.25);cream=pm('cream',(.70,.64,.52),.45,var=.1)
mesh('wall',[(-1500,WALL,FL),(1500,WALL,FL),(1500,WALL,CEIL),(-1500,WALL,CEIL)],[(0,1,2,3)],wpm);[mesh('ws',[(s*1250,-900,FL),(s*1250,WALL,FL),(s*1250,WALL,CEIL),(s*1250,-900,CEIL)],[(0,1,2,3)],wpm) for s in(-1,1)]
mesh('wb',[(-1500,-900,FL),(1500,-900,FL),(1500,-900,CEIL),(-1500,-900,CEIL)],[(0,1,2,3)],wpm)
fl=tmat('herringbone_parquet',.004,(.75,.55,.40),.35,.2,.3,obj=False,vs=.003,coat=.2);mesh('floor',[(-1500,-900,FL),(1500,-900,FL),(1500,WALL,FL),(-1500,WALL,FL)],[(0,1,2,3)],fl)
mesh('ceil',[(-1500,-900,CEIL),(1500,-900,CEIL),(1500,WALL,CEIL),(-1500,WALL,CEIL)],[(0,1,2,3)],pm('plaster',(.62,.56,.47),.9,var=.12))
q=W(oakh);[q.box(0,d,CEIL-52,3000,44,54) for d in(420,760,1055)];q.done(3);q=W(oak);[q.box(x,90,CEIL-40,38,2300,42) for x in(-620,0,620)];q.done(3)
q=W(oak);wt=FL+262 # wainscot, panelled
q.box(0,WALL-6,FL,3000,12,250)
for k in range(-12,13):q.box(k*112,WALL-14,FL+20,14,10,226)
q.done(1.5);q=W(oakh);[q.box(0,WALL-15,FL+z,3000,w,h) for z,w,h in((0,26,30),(236,16,14),(250,30,9),(120,12,10))];q.box(0,WALL-14,CEIL-78,3000,26,26);q.done(1.5)
# ---------- the windows: rain on the glass, a wet garden, and the grey light they let in
def garden(c,w,h):
    import cairocffi as C
    g=C.LinearGradient(0,0,0,h);[g.add_color_stop_rgb(*s) for s in((0,.50,.57,.63),(.45,.66,.71,.73),(.62,.50,.58,.54),(.63,.24,.33,.24),(1,.13,.20,.12))];c.set_source(g);c.paint();r=random.Random(4)
    for lay,(a,col) in enumerate(((.55,(.45,.54,.53)),(.62,(.28,.38,.33)),(.72,(.12,.20,.14)))):
        for k in range(26-lay*6):
            x=r.uniform(-.05,1.05)*w;s=r.uniform(.05,.11)*w*(1+lay*.5);c.set_source_rgb(*[q*r.uniform(.85,1.15) for q in col])
            for _ in range(9):c.arc(x+r.gauss(0,s*.6),a*h-s*r.uniform(-.1,1.7),s*r.uniform(.3,.6),0,7);c.fill()
            c.rectangle(x-s*.06,a*h-s,s*.12,s*1.4);c.fill()
import cv2
im=cv2.GaussianBlur(paint(900,1100,garden),(0,0),9);r_=np.random.default_rng(2);dr=np.zeros((1100,900),np.float32)
for _ in range(1500):x,y=r_.integers(0,900),r_.integers(0,1080);cv2.circle(dr,(int(x),int(y)),int(r_.integers(1,4)),float(r_.uniform(.3,1)),-1)
for _ in range(80):
    x,y=r_.uniform(0,900),r_.uniform(0,700);L_=r_.uniform(80,380);P=[(int(x+3*math.sin(t*.09+x)),int(y+t)) for t in range(0,int(L_),6)];cv2.polylines(dr,[np.array(P,np.int32)],False,.5,2);cv2.circle(dr,P[-1],5,1.,-1)
dr=cv2.GaussianBlur(dr,(0,0),1.0);im=np.clip(im*(1-.35*dr[...,None])+np.roll(dr,-3,0)[...,None]*np.array([95,102,108]),0,255).astype(np.uint8)
n=N('glass');cv2.imwrite(OUT+'garden.png',im[:,:,::-1]);t=n.n('TexImage');t.image=bpy.data.images.load(OUT+'garden.png');u=n.n('UVMap');n.l(u.outputs[0],t.inputs[0]);e=n.n('Emission');n.l(t.outputs[0],e.inputs[0]);e.inputs[1].default_value=2.6;gl=n.n('BsdfGlossy');gl.inputs['Roughness'].default_value=.05;mx=n.n('MixShader');mx.inputs[0].default_value=.06;n.l(e.outputs[0],mx.inputs[1]);n.l(gl.outputs[0],mx.inputs[2]);n.l(mx.outputs[0],n.out.inputs[0]);gm=n.m;gm.pass_index=12
def fold(x0,x1,d,z0,z1,mat,nf=9,amp=12,pinch=0,tie=None): # a hanging curtain
    nx,nz=nf*14,46;U,V=np.meshgrid(np.linspace(0,1,nx),np.linspace(0,1,nz));w=(x1-x0);kk=np.ones_like(V);cx=(x0+x1)/2
    if tie:ty,side=tie;k=np.exp(-((V-ty)/.12)**2);below=np.clip((ty-V)/ty,0,1);kk=1-.62*k-.25*np.where(V<ty,1-below*.6,0);X=(x0 if side<0 else x1)+(U-(0 if side<0 else 1))*w*kk
    else:X=x0+U*w
    D=d-amp*(.6+.4*kk)*np.sin(U*nf*6.283+.5*np.sin(V*3))-amp*.35*np.sin(U*nf*2.7*6.283+V*2);Z=z0+V*(z1-z0);i=np.arange(nx*nz).reshape(nz,nx);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);return mesh('cur',np.stack([X,D,Z],-1).reshape(-1,3),f,mat,True)
n=N('velvet');c=n.pos();vm=n.bsdf(n.mix(n.noise(.02,4,c),(.20,.030,.024),(.36,.060,.040)),.85,bump=n.noise(.8,3,c),bs=.15,bd=.5);b_=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b_.inputs['Sheen Weight'].default_value=.8;b_.inputs['Sheen Tint'].default_value=(1,.55,.45,1)
brass=pm('brass',(.78,.52,.20),.25,1,var=.2);brassd=pm('brassd',(.45,.30,.13),.38,1,var=.3)
for xw in(-640,640):
    w,h,z=330,360,wt+8;M=Matrix.Translation((xw,WALL-6,z+h/2))@Matrix.Rotation(math.pi/2,4,'X');quad(M,w,h,gm)
    q=W(cream);[q.box(xw+s*(w/2+13),WALL-22,z-10,26,34,h+20) for s in(-1,1)];q.box(xw,WALL-22,z+h,w+60,38,30);q.box(xw,WALL-36,z-22,w+90,66,16);[q.box(xw+k*w/4,WALL-16,z,6 if k else 12,14,h) for k in(-1,0,1)];[q.box(xw,WALL-16,z+h*k,w,14,6 if k!=.5 else 13) for k in(.25,.5,.75)];q.done(1.5)
    fold(xw-w/2-120,xw-w/2+62,WALL-66,FL,z+h+44,vm,8,13,tie=(.42,-1));fold(xw+w/2-62,xw+w/2+120,WALL-66,FL,z+h+44,vm,8,13,tie=(.42,1));tubeo([(xw-w/2-150,WALL-64,z+h+50),(xw+w/2+150,WALL-64,z+h+50)],5,brass);[lathe((xw+s*(w/2+150),WALL-64,z+h+50),[(0,-11),(9,-6),(11,0),(9,6),(0,11)],brass,20) for s in(-1,1)]
    a=area((xw,WALL-80,z+h*.55),(xw*.3,CD,TY),(.72,.86,1),9.5e6,w*.9,h*.9);a.visible_camera=False;a.visible_glossy=False
# ---------- what stands along the wall
stand('vintage_grandfather_clock_01',(-335,WALL-62,FL),h=2.15*K,rot=0);stand('wooden_bookshelf_worn',(1010,WALL-70,FL),h=1.95*K,rot=0)
stand('GothicCommode_01',(0,WALL-85,FL),h=1.02*K);cz=FL+1.02*K
stand('fancy_picture_frame_01',(0,WALL-12,cz+92),w=290);stand('desk_lamp_arm_01',(-108,WALL-90,cz),h=118,rot=200);stand('mantel_clock_01',(6,WALL-90,cz),w=78);stand('potted_plant_04',(104,WALL-90,cz),h=64)
stand('potted_plant_01',(330,WALL-95,FL),h=1.35*K);stand('potted_plant_02',(-985,WALL-120,FL),h=1.1*K);stand('ArmChair_01',(-860,WALL-210,FL),h=1.05*K,rot=30)
for nm,x,z,w in(('fancy_picture_frame_02',-430+14,0,0),):pass
stand('fancy_picture_frame_02',(395,WALL-14,FL+390),h=120);stand('ornate_mirror_01',(-1090,WALL-12,FL+340),h=190)
lampw=(1,.62,.30)
for x,d,z,e in((-108,WALL-150,cz+88,1.6e6),):point((x,d,z),lampw,e,14)
q=pm('shade',(.9,.75,.5),.8);lathe((-505,WALL-110,FL),[(34,0),(34,6),(5,10),(4,310)],brassd,24);n=N('shadeg');e=n.n('Emission');e.inputs[0].default_value=(1,.66,.34,1);e.inputs[1].default_value=2.4;n.l(e.outputs[0],n.out.inputs[0]);lathe((-505,WALL-110,FL+300),[(66,0),(40,78)],n.m,36);point((-505,WALL-110,FL+400),lampw,2.2e6,20);point((-505,WALL-110,FL+280),lampw,1.6e6,20)
p_=area((0,300,CEIL-90),(0,900,FL+200),(1,.80,.60),4.2e6,1600,300);p_.visible_camera=False;p_.visible_glossy=False
# ---------- the cat, done with the lot of them, on the sill
_b=set(bpy.data.objects);mb=bpy.data.metaballs.new('cat');mb.resolution=2.2;mb.render_resolution=1.6;mb.threshold=.55;co=link(bpy.data.objects.new('cat',mb));cx,cy,cz_=728,WALL-50,wt-6
for x,y,z,r,sx,sz in((0,0,26,25,1,1.0),(2,0,46,22,.9,1.1),(5,0,66,17,.85,1.1),(8,-2,84,14.5,1,.95),(15,-3,82,9,1,.8),(-14,0,16,19,1.1,.8),(8,-4,12,9,1,1),(12,-4,24,8,.8,1.6)):
    e=mb.elements.new();e.type='ELLIPSOID';e.co=(x,y,z);e.radius=r*1.26;e.size_x=.8*sx;e.size_y=.8;e.size_z=.8*sz
co.location=(cx,cy,cz_);co.data.materials.append(pm('fur',(.030,.024,.022),.75,bump=.3,bk=1.5))
for a in(2,14):lathe((cx+a,cy-1,cz_+93),[(5,0),(2.6,8),(0,13)],pm('fur',(.03,.024,.022),.75),8)
tubeo([(cx-20,cy-4,cz_+12),(cx-36,cy-14,cz_+6),(cx-44,cy-22,cz_-10),(cx-42,cy-26,cz_-30),(cx-34,cy-27,cz_-44)],4.4,tag(pm('fur',(.03,.024,.022),.75),14))
for o in [q for q in bpy.data.objects if q not in _b]:bpy.context.view_layer.update();o.matrix_world=Matrix.Translation((cx,cy,cz_))@Matrix.Scale(1.3,4)@Matrix.Translation((-cx,-cy,-cz_))@o.matrix_world
# ---------- the chairs
for x,d,r,k in((14,CD+300,3,1),(-330,CD+250,38,1),(352,CD+215,-52,1)):stand('dining_chair_02',(x,d,FL),h=.99*K,rot=r+180 if False else r)
# ---------- the table, and the lamp over it
tw=N('table');c=tw.n('TexCoord').outputs['Object'];i=tw.img(TX('wood_table_001'),c,.0032);col=tw.mix(1,i,(2.3,1.55,1.05),'MULTIPLY');col=tw.mix(.45,col,tw.mix(tw.ramp(tw.noise(.012,5,c),.3,.7),(.6,.55,.5),(1.25,1.2,1.15)),'MULTIPLY');rg=tw.math('ADD',tw.math('MULTIPLY',tw.noise(.03,6,c),.22),.17);tm=tw.bsdf(col,rg,bump=i,bs=.12,bd=.25);b_=[q for q in tw.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b_.inputs['Coat Weight'].default_value=.35;b_.inputs['Coat Roughness'].default_value=.16
HW,HD=262,300
q=W(tm);[q.box((k-2)*2*HW/5,CD,TY-10,2*HW/5-.35,2*HD,10) for k in range(5)];q.done(.5);q=W(oakh);q.box(0,CD,TY-34,2*HW-40,2*HD-40,24);q.done(2)
lz=TY+330;n=N('ls');e=n.n('Emission');e.inputs[0].default_value=(1,.72,.40,1);e.inputs[1].default_value=6;n.l(e.outputs[0],n.out.inputs[0]) # its rim just shows at the top
s_=spot((0,CD-10,lz),(0,CD,TY),(1,.74,.46),4.6e6,130,22,.8)
a=area((0,-500,150),(0,CD,TY),(.80,.88,1),2.9e6,900,420);a.visible_glossy=False
# ---------- the Spot Claim board
PC=[(.020,.105,.42),(.66,.36,.035),(.48,.022,.018),(.028,.20,.075)];PN=['blue','gold','red','green'];lac=[pm('lac'+PN[k],PC[k],.22,coat=1,var=.08) for k in range(4)]
BWD=3*PITCH+10
def boardart(c,w,h):
    s=w/BWD;c.set_source_rgb(.845,.775,.625);c.paint();r=random.Random(3)
    for _ in range(9000):v=r.uniform(-.03,.03);c.set_source_rgba(.5+v*6,.42+v*5,.28,.05);c.rectangle(r.random()*w,r.random()*h,r.uniform(2,14),1);c.fill()
    c.set_source_rgb(.46,.045,.035);b=3.0*s;c.rectangle(0,0,w,h);c.rectangle(b,b,w-2*b,h-2*b);c.set_fill_rule(1);c.fill();c.set_fill_rule(0)
    c.set_line_width(.42*s);c.set_source_rgb(.72,.50,.16);c.rectangle(b*.62,b*.62,w-b*1.24,h-b*1.24);c.stroke();c.set_line_width(.22*s);c.rectangle(b*1.35,b*1.35,w-b*2.7,h-b*2.7);c.stroke()
    m=5*s;p=PITCH*s;c.set_source_rgb(.33,.24,.15);c.set_line_width(.45*s)
    for k in(1,2):
        c.move_to(m+k*p,m*.95);c.line_to(m+k*p,h-m*.95);c.stroke();c.move_to(m*.95,m+k*p);c.line_to(w-m*.95,m+k*p);c.stroke()
    for i in range(4): # a compass rose where the lines cross
        x,y=m+(1+i%2)*p,m+(1+i//2)*p
        for j in range(8):
            a=j*math.pi/4;R_=(4.2 if j%2==0 else 2.5)*s;c.move_to(x+math.cos(a)*R_,y+math.sin(a)*R_);c.line_to(x+math.cos(a+.5)*.9*s,y+math.sin(a+.5)*.9*s);c.line_to(x,y);c.line_to(x+math.cos(a-.5)*.9*s,y+math.sin(a-.5)*.9*s);c.close_path();c.set_source_rgb(*((.46,.045,.035) if j%2==0 else (.72,.50,.16)));c.fill()
    for i in range(9): # laurel corners round every spot
        x,y=m+(i%3+.5)*p,m+(i//3+.5)*p;R_=8.6*s;c.set_source_rgb(.55,.40,.22);c.set_line_width(.28*s);c.rectangle(x-R_,y-R_,2*R_,2*R_);c.stroke()
        for sx in(-1,1):
            for sy in(-1,1):c.arc(x+sx*R_,y+sy*R_,1.3*s,0,7);c.set_source_rgb(.845,.775,.625);c.fill_preserve();c.set_source_rgb(.46,.045,.035);c.stroke();c.arc(x+sx*R_,y+sy*R_,.45*s,0,7);c.fill()
q=W(pm('bedge',(.40,.035,.028),.6));q.box(0,CD,TY,BWD+1.2,BWD+1.2,1.05);q.done(.25);quad(T(0,CD,BY-.12),BWD,BWD,imgmat('board',paint(3000,3000,boardart),.42,.15))
socket=tmat('oak_wood_planks',.02,(1.0,.82,.62),.5,.2,.1);rim=pm('rim',(.22,.13,.07),.45)
pegp=[(0,0),(3.9,0),(4.15,.35),(4.1,.9),(3.5,1.5),(2.7,2.3),(2.05,3.8),(1.7,5.8),(1.6,7.8),(1.75,8.7),(2.6,9.1),(2.7,9.5),(2.0,9.95),(2.2,10.3)]+[(2.95*math.sin(t),12.9-2.95*math.cos(t)) for t in np.linspace(.85,math.pi,16)]
PEGK=lambda s:min(1,s/(11.4*.9144)) # a peg never overhangs its own spot
for q_ in range(5):
    for sd,S in SIDES.items():
        with layer(f'f{q_}_{sd}'):
            for x,d in SPOT:
                h=S/2;q=W(rim);[q.box(x+s*(h+.35),d,BY-.2,.7,S+1.4,.75) for s in(-1,1)];[q.box(x,d+s*(h+.35),BY-.2,S,.7,.75) for s in(-1,1)];q.done(.12)
                if not q_:q=W(socket);q.box(x,d,BY-.15,S,S,.35);q.done(.05);lathe((x,d,BY+.21),[(0,0),(2.3,0)],pm('hole',(.03,.018,.01),.9),32);lathe((x,d,BY+.2),[(2.3,.02),(2.4,.12),(2.8,.12),(2.9,0)],rim,32)
                else:q=W(lac[q_-1]);q.box(x,d,BY-.15,S,S,.5);q.done(.14)
    if q_:
        for i,(x,d) in enumerate(SPOT):
            with layer(f'p{q_}_r{i//3}'):o=lathe((x,d,BY+.33),[(a*1.12,b*1.12) for a,b in pegp],lac[q_-1],56);o['foot']=(x,d,BY+.33)
# ---------- the tees: stacks of game boxes, yours under your feet
def lid(col,nm):
    n=N('lid'+nm);c=n.n('TexCoord').outputs['Object'];z=n.n('SeparateXYZ');n.l(c,z.inputs[0]);wv=n.math('ADD',n.noise(1,2,n.scale(c,(3,42,1))),n.noise(1,2,n.scale(c,(42,3,1))));m=n.bsdf(n.mix(n.ramp(n.noise(.9,6,c),.35,.7),tuple(x*.86 for x in col),tuple(min(1,x*1.1) for x in col)),.42,bump=wv,bs=.35,bd=.03);b=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b.inputs['Coat Weight'].default_value=.3;b.inputs['Coat Roughness'].default_value=.3;return m
LM=[lid(PC[k],PN[k]) for k in range(4)];ivory=pm('ivory',(.72,.66,.52),.5,var=.08);oth=[pm('bx%d'%i,c,.45,coat=.2,var=.1) for i,c in enumerate(((.05,.12,.16),(.035,.13,.07),(.30,.12,.05),(.17,.05,.17)))]
def lidart(col,title,sub):
    def f(c,w,h):
        c.set_source_rgb(*[q**.4545 for q in col]);c.paint();c.set_source_rgb(.86,.68,.32);c.set_line_width(h*.012);c.rectangle(h*.04,h*.04,w-h*.08,h*.92);c.stroke();c.set_line_width(h*.004);c.rectangle(h*.065,h*.065,w-h*.13,h*.87);c.stroke();s=h*.09
        for i in range(9):
            x,y=w/2+(i%3-1)*s*1.2,h*.34+(i//3-1)*s*1.2;c.rectangle(x-s/2,y-s/2,s,s);c.set_source_rgb(*((.93,.86,.70) if i%2==0 else (.86,.68,.32)));c.fill()
        txt(c,title,w/2,h*.74,h*.17,(.95,.88,.72));txt(c,sub,w/2,h*.88,h*.055,(.86,.68,.32))
    return f
bh=(0-TY)/3
SE=[(0,0,0,0),(MID,MID,90,3),(0,2*MID,180,1),(-MID,MID,-90,2)] # x, d, turn, colour (blue here, gold across, red left, green right)
for k,(x,d,ro,pc) in enumerate(SE):
    M=T(x,d,0,math.radians(ro))
    def bx(w,dp,z,m,off=0,tw=0,top=.25):
        q=W(m);q.mbox(M@T(off,-dp/2+.55,z,math.radians(tw)),w,dp,bh-top);q.done(.25);q=W(ivory);q.mbox(M@T(off,-dp/2+.5,z+bh*.30,math.radians(tw)),w+.12,dp+.12,bh*.22);q.done(.1)
    bx(92,58,TY,oth[k],rnd.uniform(-2,2),0 if k==0 else rnd.uniform(-4,4));bx(84,53,TY+bh,oth[(k+1)%4],rnd.uniform(-2,2),0 if k==0 else rnd.uniform(-5,5));bx(75,49,TY+2*bh,LM[pc],top=0)
    if k:quad(M@T(0,-24,.03),73.5,47.5,imgmat('lid%d'%k,paint(1500,970,lidart(PC[pc],'SPOT CLAIM','A GAME FOR FOUR')),.4,.3))
q=W(brass);q.box(0,.12,-.012,75,.07,.02);q.done(0);q=W(brassd);q.box(0,-.05,-.012,75,.025,.018);q.done(0) # gold foil lines at the lid's edge
m_=area((0,-1.2,3.2),(0,-.2,0),(1,.93,.82),46,2.4,1.6);m_.visible_camera=False;m_.visible_glossy=False
exec(open(HERE+'table_games.py').read())
go('table',5,(1,2,3,4),PEGK)
