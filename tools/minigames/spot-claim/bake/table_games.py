# ---------- the other games. Each was somebody's turn; the cat came over from the back left corner to the front right
on=TY+.02
# four in a row: a rack mid-game
def rack(M,own):
    cs,r,th=10.4,4.15,3.4;nx,nz=7,6;b=B();seg=32
    for side,y in((0,-th/2),(1,th/2)):
        for i in range(nx):
            for j in range(nz):
                cx,cz=(i-3)*cs,9+(j+.5)*cs;k=len(b.v)
                for a in range(seg):
                    t=a/seg*2*math.pi;c,s=math.cos(t),math.sin(t);b.v.append((cx+c*r,y,cz+s*r));m_=max(abs(c),abs(s));b.v.append((cx+c/m_*cs/2,y,cz+s/m_*cs/2))
                for a in range(seg):p,q_=k+2*a,k+2*((a+1)%seg);b.f.append((p,q_,q_+1,p+1));b.c.append((1,1,1))
    for i in range(nx):
        for j in range(nz):
            cx,cz=(i-3)*cs,9+(j+.5)*cs;k=len(b.v)
            for y in(-th/2,-th/2+.7,th/2-.7,th/2):
                for a in range(seg):t=a/seg*2*math.pi;b.v.append((cx+math.cos(t)*r,y,cz+math.sin(t)*r))
            for g in(0,2):
                for a in range(seg):b.f.append((k+g*seg+a,k+g*seg+(a+1)%seg,k+(g+1)*seg+(a+1)%seg,k+(g+1)*seg+a));b.c.append((1,1,1))
    bp=pm('rackblue',(.012,.075,.40),.25,coat=.6);o=b.obj('rack',bp,False);o.matrix_world=M
    q=W(bp);W2=nx*cs/2
    for s in(-1,1):q.mbox(M@Matrix.Translation((s*(W2+1.6),0,1.5)),3.2,5.5,9+nz*cs+4);q.mbox(M@Matrix.Translation((s*(W2+1.6),0,0)),5,26,2.6)
    q.mbox(M@Matrix.Translation((0,0,6.6)),2*W2,th,2.4);[q.mbox(M@Matrix.Translation((i*cs-W2,0,9+nz*cs)),.9,th,1.2) for i in range(nx+1)];q.done(.5)
    FC=Matrix.Rotation(math.pi/2,4,'X');col=[pm('dred',(.52,.018,.015),.3,coat=.5),pm('dyel',(.80,.42,.02),.3,coat=.5)]
    for (i,j),w in own.items():lathe((0,0,0),[(0,-.85),(2.6,-.85),(2.7,-.6),(3.6,-.6),(3.7,-.85),(4.35,-.85),(4.5,-.6),(4.5,.6),(4.35,.85),(0,.85)],col[w],40,M@Matrix.Translation(((i-3)*cs,0,9+(j+.5)*cs-.1))@FC)
    return col
G={};cols=['011010','10','0110','101','1','01','0'] ;cols=['01','010','0110','10101','011','10','1']
for i,s in enumerate(cols):
    for j,ch in enumerate(s):G[(i,j)]=int(ch)
dc=rack(T(-132,238,on,math.radians(24)),G)
for k in range(15):a=rnd.uniform(0,6.28);r=rnd.uniform(14,42);p=(-118+math.cos(a)*r*1.3,196+math.sin(a)*r*.6,on+.85);lathe(p,[(0,-.85),(4.35,-.85),(4.5,-.6),(4.5,.6),(4.35,.85),(3.7,.85),(3.6,.6),(2.7,.6),(2.6,.85),(0,.85)],dc[k%2],36)
for k in range(5):lathe((-66,250,on+.85+k*1.72),[(0,-.85),(4.35,-.85),(4.5,-.6),(4.5,.6),(4.35,.85),(3.7,.85),(3.6,.6),(2.7,.6),(2.6,.85),(0,.85)],dc[(k*3)%2],36,Matrix.Rotation(rnd.uniform(-.03,.03),4,'X'))
# the block tower, half eaten
bw=[tmat('oak_wood_planks',.018,tuple(t*q for q in(1.55,1.22,.86)),.6,.25,.12,vs=.08) for t in(.85,1.,1.12)]
def tower(x,d,r0,gone,lean):
    L_,w_,h_=18.9,6.2,3.75;qs=[W(m) for m in bw];z=on
    for lv in range(18):
        for j in range(3):
            if (lv,j) in gone:continue
            M=T(x+lean[0]*lv**1.4,d+lean[1]*lv**1.4,z,math.radians(r0+(90 if lv%2 else 0)+rnd.uniform(-2.2,2.2)))@Matrix.Translation(((j-1)*6.3+rnd.uniform(-.12,.12),rnd.uniform(-.5,.5)+(5.5 if (lv,j)==(11,1) else 0),0));qs[rnd.randrange(3)].mbox(M,w_,L_,h_-.05)
        z+=h_
    [qs[k%3].mbox(T(x-8+k*9,d+1,z+.02,math.radians(r0+88+k*3)),w_,L_,h_-.05) for k in(0,)]
    for px,pd,pr in((x-30,d-26,30),(x-40,d-14,72),(x+20,d-34,-20),(x-24,d-40,100)):qs[rnd.randrange(3)].mbox(T(px,pd,on,math.radians(pr)),w_,L_,h_-.05)
    qs[1].mbox(T(x-34,d-21,on+3.75,math.radians(50)),w_,L_,h_-.05);[q.done(.28,3) for q in qs]
tower(113,240,14,{(3,1),(5,0),(6,1),(8,2),(9,1),(10,0),(12,1),(13,2),(14,1),(15,0),(16,2),(17,0),(17,1)},(.022,-.012))
# dominoes: a long line in an S, the first half down where the cat brushed it
dom=pm('bone',(.74,.68,.54),.28,coat=.4,var=.05);pip=pm('pip',(.015,.012,.012),.5)
P=[Vector((-92+t*150,176+34*math.sin(t*5.2+.2)+30*t,0)) for t in np.linspace(0,1,46)] if False else [Vector((92-8*t+34*math.sin(t*5.0),92+t*150,0)) for t in np.linspace(0,1,40)]
qd=W(dom);ql=W(pip);N_=len(P)
for i in range(N_):
    t=(P[min(i+1,N_-1)]-P[max(i-1,0)]).normalized();a=math.atan2(-t.x,t.y);f=0 if i>22 else min(1,(23-i)/3);ang=-f*math.radians(68 if i>1 else 88);M=Matrix.Translation(P[i]+Vector((0,0,on)))@Matrix.Rotation(a,4,'Z')@Matrix.Translation((0,1.0,0))@Matrix.Rotation(ang,4,'X')@Matrix.Translation((0,-1.0,0));qd.mbox(M,6,1.9,12);ql.mbox(M@Matrix.Translation((0,-.98,5.85)),4.8,.06,.28)
    for half,n_ in((0,i*7%6+1),(1,i*5%6+1)):
        for u,v in {1:[(0,0)],2:[(-1,-1),(1,1)],3:[(-1,-1),(0,0),(1,1)],4:[(-1,-1),(1,1),(-1,1),(1,-1)],5:[(-1,-1),(1,1),(-1,1),(1,-1),(0,0)],6:[(-1,-1),(1,1),(-1,1),(1,-1),(-1,0),(1,0)]}[n_]:ql.mbox(M@Matrix.Translation((u*1.5,-.98,3+half*6+v*1.5-.4)),.85,.06,.85)
qd.done(.3,3);ql.done(0)
# playing cards: a house, one wing of it down
def back(c,w,h):
    c.set_source_rgb(.93,.90,.83);c.paint();c.set_source_rgb(.55,.05,.05);c.rectangle(w*.07,w*.07,w*.86,h-w*.14);c.fill();c.set_source_rgb(.93,.86,.78);c.set_line_width(w*.008)
    for k in range(-20,40):c.move_to(w*.07+k*w*.08,w*.07);c.line_to(w*.07+k*w*.08+h,h);c.move_to(w*.93-k*w*.08,w*.07);c.line_to(w*.93-k*w*.08-h,h)
    c.save();c.rectangle(w*.11,w*.11,w*.78,h-w*.22);c.clip_preserve();c.restore();c.stroke();c.set_source_rgb(.93,.90,.83);c.rectangle(0,0,w,h);c.rectangle(w*.07,w*.07,w*.86,h-w*.14);c.set_fill_rule(1);c.fill();c.set_fill_rule(0);c.arc(w/2,h/2,w*.2,0,7);c.fill();c.set_source_rgb(.55,.05,.05);c.arc(w/2,h/2,w*.16,0,7);c.fill()
def pipc(c,k,x,y,s):
    c.set_source_rgb(*((.70,.03,.03) if k<2 else (.05,.05,.06)));c.save();c.translate(x,y);c.scale(s,s)
    if k==0:c.move_to(0,.9);c.curve_to(-1.3,-.1,-.7,-1,0,-.35);c.curve_to(.7,-1,1.3,-.1,0,.9)
    elif k==1:c.move_to(0,-1);c.line_to(.7,0);c.line_to(0,1);c.line_to(-.7,0)
    elif k==2:c.move_to(0,-1);c.curve_to(1.4,.1,.7,.9,.08,.4);c.line_to(.3,1);c.line_to(-.3,1);c.line_to(-.08,.4);c.curve_to(-.7,.9,-1.4,.1,0,-1)
    else:[c.arc(a,b,.42,0,7) or c.close_path() for a,b in((0,-.5),(-.45,.15),(.45,.15))];c.move_to(-.3,1);c.line_to(.3,1);c.line_to(0,0)
    c.close_path();c.fill();c.restore()
def face(num,k):
    def f(c,w,h):
        c.set_source_rgb(.94,.92,.86);c.paint();col=(.70,.03,.03) if k<2 else (.05,.05,.06);txt(c,num,w*.13,w*.15,w*.2,col);pipc(c,k,w*.13,w*.34,w*.06);txt(c,num,w*.87,h-w*.15,w*.2,col,ang=math.pi);pipc(c,k,w*.87,h-w*.34,w*.06)
        n_=int(num) if num.isdigit() else 1
        if n_==1:pipc(c,k,w/2,h/2,w*.24 if num=='A' else w*.2)
        else:
            pos=[(-1,-1),(1,-1),(-1,1),(1,1),(-1,0),(1,0),(0,-.5),(0,.5),(-1,-.34),(1,-.34)][:n_] if n_>3 else [(0,-1),(0,1),(0,0)][:n_];[pipc(c,k,w/2+a*w*.21,h/2+b*h*.32,w*.085) for a,b in pos]
    return f
bk=imgmat('cback',paint(420,590,back),.35,.2);fc=[imgmat('cf%d'%i,paint(420,590,face(n_,k)),.35,.2) for i,(n_,k) in enumerate((('A',2),('7',0),('4',3),('9',1),('K',0),('Q',2),('10',1),('6',2)))]
cw,ch=15.8,22.;ci=0
def card(M,up=None,bend=0):
    global ci;ci+=1;fn=(lambda X,Y:bend*(X*2)**2+bend*.5*(Y*2)**2) if bend else None;quad(M@Matrix.Translation((0,0,.05)),cw,ch,bk if up is None else fc[up%8],8 if bend else 1,fn);quad(M@Matrix.Translation((0,0,-.05))@Matrix.Rotation(math.pi,4,'Y'),cw,ch,fc[ci%8] if up is None else bk,8 if bend else 1,(lambda X,Y:-fn(X,Y)) if bend else None)
hx,hd_,hr=62,316,math.radians(52);H=T(hx,hd_,on,hr);la=math.radians(17)
def pair(u,z): # two cards leaning together
    for s in(-1,1):card(H@Matrix.Translation((u+s*ch/2*math.sin(la),0,z+ch/2*math.cos(la)))@Matrix.Rotation(-s*la,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Rotation(math.pi/2,4,'X')@Matrix.Rotation(0,4,'Z'))
bs_=2*ch*math.sin(la)+.6;zz=ch*math.cos(la)
for lv,us in enumerate(((-1.5,-.5,.5),(-1,0),(-.5,))):
    for u in us:pair(u*bs_,lv*(zz+.25))
    for u in us[:-1]:card(H@Matrix.Translation(((u+.5)*bs_,0,(lv+1)*(zz+.12)))@Matrix.Rotation(math.pi/2,4,'Z'))
for k,(a,b,r,z,u) in enumerate(((104,318,40,.1,0),(112,306,-25,.25,None),(120,322,75,.1,4),(98,300,10,.1,None),(90,292,-50,.3,3),(126,300,-70,.2,1),(82,286,20,.1,6))):card(T(a,b,on+z,math.radians(r)),u,.35)
# the trading board: half the houses built, somebody's money left out
def trade(c,w,h):
    c.set_source_rgb(.70,.80,.72);c.paint();s=w/13;c.set_line_width(w*.0022);C_=[(.42,.20,.12),(.45,.70,.85),(.75,.20,.45),(.90,.50,.10),(.78,.08,.07),(.95,.82,.12),(.10,.50,.25),(.08,.14,.45)]
    for side in range(4):
        c.save();c.translate(w/2,w/2);c.rotate(side*math.pi/2);c.translate(-w/2,-w/2)
        for k in range(9):
            x=2*s+k*s;c.rectangle(x,w-2*s,s,2*s);c.set_source_rgb(.86,.88,.78);c.fill_preserve();c.set_source_rgb(.08,.08,.08);c.stroke()
            if k not in(2,4,6):c.rectangle(x,w-2*s,s,.42*s);c.set_source_rgb(*C_[side*2+(k>4)]);c.fill_preserve();c.set_source_rgb(.08,.08,.08);c.stroke()
            else:c.arc(x+s/2,w-s,s*.26,0,7);c.set_source_rgb(*((.75,.30,.12) if k==2 else (.15,.15,.17) if k==4 else (.12,.35,.55)));c.fill()
            c.set_source_rgba(.1,.1,.1,.8);[c.rectangle(x+s*.2,w-2*s+j*s*.15+.62*s,s*.6,s*.045) or c.fill() for j in(0,1)];c.rectangle(x+s*.3,w-.35*s,s*.4,s*.06);c.fill()
        c.rectangle(w-2*s,w-2*s,2*s,2*s);c.set_source_rgb(.86,.88,.78);c.fill_preserve();c.set_source_rgb(.08,.08,.08);c.stroke();txt(c,('GO!','JAIL','PARK','TAX')[side],w-s,w-s,s*.62,(.70,.10,.08),ang=-math.pi/4);c.restore()
    c.save();c.translate(w/2,w/2);c.rotate(-math.pi/4);c.rectangle(-4*s,-s*.62,8*s,1.24*s);c.set_source_rgb(.62,.07,.06);c.fill();txt(c,'HIGH STREET',0,0,s*.98,(.95,.92,.82));c.restore()
    for a,b,q in((4.3,4.3,(.90,.60,.15)),(8.7,8.7,(.55,.72,.80))):c.save();c.translate(a*s,b*s);c.rotate(-math.pi/4);c.rectangle(-1.2*s,-.75*s,2.4*s,1.5*s);c.set_source_rgb(*q);c.fill_preserve();c.set_source_rgb(.1,.1,.1);c.stroke();c.restore()
tx,td,tr_=-150,120,math.radians(-13);tb=82.;Mt=T(tx,td,on,tr_)
# it lies left of the board, in front of the red player's boxes
Mt=T(-93,104,on,math.radians(5));q=W(pm('tedge',(.05,.05,.05),.7));q.mbox(Mt,tb+.5,tb+.5,.9);q.done(.1);quad(Mt@Matrix.Translation((0,0,.93)),tb,tb,imgmat('trade',paint(2200,2200,trade),.4,.15))
gr,re=pm('hgreen',(.015,.22,.06),.3,coat=.4),pm('hred',(.50,.02,.015),.3,coat=.4)
def house(M,m,w,d,h):
    v=[(-w/2,-d/2,0),(w/2,-d/2,0),(w/2,d/2,0),(-w/2,d/2,0),(-w/2,-d/2,h),(w/2,-d/2,h),(w/2,d/2,h),(-w/2,d/2,h),(-w/2-.2,0,h*1.55),(w/2+.2,0,h*1.55)];o=mesh('hs',v,[(0,1,5,4),(2,3,7,6),(1,2,6,9,5),(3,0,4,8,7),(4,5,9,8),(6,7,8,9)],m);o.matrix_world=M;b=o.modifiers.new('b','BEVEL');b.width=.15;b.segments=2
cs_=tb/13
for side,k,n_,ho in((0,0,3,0),(0,1,3,0),(0,3,4,0),(0,7,0,1),(0,8,2,0),(3,1,4,0),(3,3,0,1),(3,5,2,0),(3,7,3,0),(1,1,2,0),(1,3,0,1),(1,7,4,0),(2,1,3,0),(2,7,1,0)):
    R_=Matrix.Rotation(-side*math.pi/2,4,'Z');x=-tb/2+(2+k+.5)*cs_;y=-tb/2+1.79*cs_
    if ho:house(Mt@R_@Matrix.Translation((x,y,.95)),re,3.9,2.5,2.3)
    for j in range(n_):house(Mt@R_@Matrix.Translation((x+(j-(n_-1)/2)*1.5,y+rnd.uniform(-.1,.1),.95))@Matrix.Rotation(rnd.uniform(-.3,.3),4,'Z'),gr,1.32,1.7,1.35)
o,s=proto('dutch_ship_medium');n=o.copy();n.hide_render=False;link(n);n.matrix_world=Mt@Matrix.Translation((tb*.42,-tb*.18,.95))@Matrix.Rotation(1.2,4,'Z')@Matrix.Scale(9/s[2],4);n.data=n.data.copy();n.data.materials.clear();n.data.materials.append(pm('pewter',(.45,.44,.43),.3,1))
def note(v,col):
    def f(c,w,h):
        c.set_source_rgb(*col);c.paint();c.set_source_rgba(.1,.12,.1,.7);c.set_line_width(h*.02);c.rectangle(h*.07,h*.07,w-h*.14,h*.86);c.stroke();c.arc(w/2,h/2,h*.27,0,7);c.stroke();txt(c,v,w/2,h/2,h*.3,(.1,.12,.1));[txt(c,v,x,y,h*.15,(.1,.12,.1)) for x in(h*.25,w-h*.25) for y in(h*.22,h*.78)]
    return f
nt=[imgmat('note'+v,paint(560,300,note(v,c)),.8) for v,c in(('500',(.88,.68,.30)),('100',(.85,.80,.66)),('20',(.55,.76,.55)),('5',(.84,.60,.66)))]
for a,b,r,m,n_ in((-62,52,-24,0,6),(-84,48,12,1,7),(-104,46,-6,2,5),(-40,66,40,3,4)):
    for k in range(n_):quad(T(a+rnd.uniform(-1.5,1.5),b+rnd.uniform(-1,1),on+.12+k*.14,math.radians(r+rnd.uniform(-7,7))),25,13.4,nt[m],6,lambda X,Y,s=rnd.uniform(-.5,.5):.25*np.abs(s)*(X*2)**2)
# dice
def die(p,s,rot,m,pm_):
    bpy.ops.mesh.primitive_cube_add(size=s,location=p);o=bpy.context.object;o.rotation_euler=rot;o.data.materials.append(m);b=o.modifiers.new('b','BEVEL');b.width=s*.13;b.segments=5;bpy.context.view_layer.update();M=o.matrix_world.copy()
    F={1:(0,0,1),6:(0,0,-1),2:(1,0,0),5:(-1,0,0),3:(0,1,0),4:(0,-1,0)};L_={1:[(0,0)],2:[(-1,-1),(1,1)],3:[(-1,-1),(0,0),(1,1)],4:[(-1,-1),(1,1),(-1,1),(1,-1)],5:[(-1,-1),(1,1),(-1,1),(1,-1),(0,0)],6:[(-1,-1),(1,1),(-1,1),(1,-1),(-1,0),(1,0)]}
    for k,n_ in F.items():
        n_=Vector(n_);R_=n_.to_track_quat('Z','Y').to_matrix().to_4x4()
        for u,v in L_[k]:lathe((0,0,0),[(0,.012*s),(s*.085,.012*s),(s*.09,0)],pm_,18,M@Matrix.Translation(n_*s/2)@R_@Matrix.Translation((u*s*.25,v*s*.25,0)))
wd=pm('dwhite',(.78,.74,.64),.2,coat=.7);rd_=pm('dred2',(.50,.015,.012),.2,coat=.7);wp_=pm('wpip',(.85,.82,.75),.4)
die((56,79,on+2.3),4.6,(0,0,.5),wd,pip);die((63.5,86,on+2.3),4.6,(math.pi/2,0,1.1),rd_,wp_);die((-58,206,on+2.3),4.6,(0,math.pi/2,.3),wd,pip);die((-51,200,on+2.3),4.6,(0,0,1.9),wd,pip)
# chess, abandoned early; one king down
bd=T(168,330,on,math.radians(22));Kc=250*.9
for o in imp('chess_set'):
    if o.type!='MESH':continue
    o.hide_render=True
    M0=o.matrix_world.copy();n_=link(bpy.data.objects.new(o.name,o.data));n_.matrix_world=bd@Matrix.Scale(Kc,4)@M0
    if 'king_white' in o.name:n_.matrix_world=bd@Matrix.Translation((-20,-34,3.0+3.2))@Matrix.Rotation(.6,4,'Z')@Matrix.Rotation(math.pi/2,4,'X')@Matrix.Scale(Kc,4)@Matrix.Translation(-M0.translation)@M0
    if 'pawn_white_04' in o.name or 'pawn_black_05' in o.name:n_.matrix_world=bd@Matrix.Translation((0,(1 if 'white' in o.name else -1)*Kc*.125*0,0))@Matrix.Scale(Kc,4)@M0
# tea, something to eat, a pad with the score
stand('tea_set_01',(-196,318,on),w=.44*K,rot=-20);stand('wooden_bowl_02',(206,196,on),w=.27*K);[stand('food_apple_01',(206+a,196+b,on+z),w=.082*K,rot=r,tilt=(t,0)) for a,b,z,r,t in((-10,-6,11,0,10),(11,-3,11,90,-15),(1,12,11,200,20),(1,-1,24,50,-10))]
stand('croissant',(-64,300,on+1),w=.17*K,rot=25)
plate=pm('china',(.74,.74,.70),.12,coat=.6);lathe((-64,300,on),[(0,.6),(14,.6),(20,1.6),(27,3.2),(27.4,3.4),(20,1.0),(14,0),(0,0)],plate,64)
def pad(c,w,h):
    c.set_source_rgb(.93,.90,.80);c.paint();c.set_line_width(w*.003);c.set_source_rgba(.35,.5,.7,.6);[c.move_to(0,h*(.12+k*.05)) or c.line_to(w,h*(.12+k*.05)) or c.stroke() for k in range(18)];c.set_source_rgba(.7,.2,.2,.7);[c.move_to(w*x,0) or c.line_to(w*x,h) or c.stroke() for x in(.25,.5,.75)]
    for x,s in zip((.125,.375,.625,.875),('MUM','BO','SAM','ME')):txt(c,s,w*x,h*.07,h*.045,(.15,.15,.2),'DejaVu Sans',True)
    r=random.Random(8);[txt(c,str(r.randint(3,60)),w*(x+r.uniform(-.02,.02)),h*(.16+k*.05),h*.042,(.2,.2,.28),'DejaVu Sans',False,r.uniform(-.1,.1)) for x in(.125,.375,.625,.875) for k in range(r.randint(8,11))]
for k in range(6):quad(T(-14+k*.15,330,on+.2+k*.35,math.radians(12+k*.4)),38,54,imgmat('pad',paint(700,1000,pad),.85) if k==5 else ivory)
q=W(pm('pencil',(.80,.38,.03),.35,coat=.4));tubeo([(8,318,on+4),(30,352,on+3)],1.0,q.m,res=2);lathe((8,318,on+4),[(1,0),(0,3.4)],bw[2],8,Matrix.Rotation(math.radians(147),4,'Z')@Matrix.Rotation(math.radians(-91),4,'X'))
# the hourglass, its sand nearly through
gx,gd=60,262;[lathe((gx,gd,on+z),[(0,0),(9,0),(9.4,.6),(9.4,1.6),(9,2.2),(0,2.2)],oakh,40) for z in(0,30)];[lathe((gx+7.6*math.cos(a),gd+7.6*math.sin(a),on+2),[(.8,0),(.55,4),(.9,14),(.55,24),(.8,28)],brass,14) for a in(.4,2.5,4.6)]
n=N('gl2');b_=n.n('BsdfGlass');b_.inputs['Roughness'].default_value=.0;b_.inputs['IOR'].default_value=1.12;n.l(b_.outputs[0],n.out.inputs[0]);prof=[(5.8*abs(math.sin(t))**.75+.45,2.3+27.4*u) for u in np.linspace(.02,.98,40) for t in(u*2*math.pi,)];lathe((gx,gd,on),prof,n.m,40);sand=pm('sand',(.72,.50,.25),1,bump=.5,bk=3);lathe((gx,gd,on+2.4),[(4.6,0),(5.6,3),(5.7,5),(3.6,7.4),(0,9.6)],sand,32);lathe((gx,gd,on+18),[(.4,0),(2.4,2.2),(3.0,3),(0,2.6)],sand,32)
# marbles and strays
mc=[(.02,.25,.35),(.45,.08,.05),(.10,.35,.12),(.50,.35,.06),(.18,.08,.35)]
for k,(a,b) in enumerate(((-60,176),(-66,168),(70,196),(24,216),(-26,212),(-78,186),(88,184),(40,66),(-20,226))):
    n=N('mb%d'%k);c=n.n('TexCoord').outputs['Object'];m=n.bsdf(n.mix(n.ramp(n.noise(.6,2,c),.45,.55),mc[k%5],(.75,.78,.75)),.03);b_=[q for q in n.t.nodes if q.type=='BSDF_PRINCIPLED'][0];b_.inputs['Transmission Weight'].default_value=.55;b_.inputs['Coat Weight'].default_value=1;r=rnd.choice((2.0,2.0,3.0));bpy.ops.mesh.primitive_uv_sphere_add(segments=36,ring_count=20,radius=r,location=(a,b,on+r));o=bpy.context.object;bpy.ops.object.shade_smooth();o.data.materials.append(m)
for k,(a,b,r) in enumerate(((66,150,40),(70,140,170),(-70,140,250),(62,176,100))): # spare pegs, rolled off
    lathe((a,b,on+4.4),[(x*1.05,z*1.05) for x,z in pegp],lac[k],44,Matrix.Rotation(math.radians(r),4,'Z')@Matrix.Rotation(math.pi/2+.10,4,'X'))
stand('book_encyclopedia_set_01',(-222,214,on),w=.30*K,rot=70);stand('round_spectacles',(26,300,on),w=.13*K,rot=170)
