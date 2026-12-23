vn1=lambda x,d,s,k:float(vnoise(np.array([x]),np.array([d]),s,k)[0])
# ---------- the nine spots: a woven carpet and a pavilion, in the colours of whoever holds it
def rug(col,al):
    def f(c,w,h):
        a=[q**.4545 for q in col];c.set_source_rgb(*a);c.paint();r=random.Random(2);e=w*.055;c.set_source_rgb(.93,.80,.48);c.rectangle(e,e,w-2*e,h-2*e);c.rectangle(e*1.45,e*1.45,w-2.9*e,h-2.9*e);c.set_fill_rule(1);c.fill();c.set_fill_rule(0)
        for k in range(16):
            for x,y in((e*2.6+k*(w-5.2*e)/15,e*2.4),(e*2.6+k*(w-5.2*e)/15,h-e*2.4),(e*2.4,e*2.6+k*(h-5.2*e)/15),(w-e*2.4,e*2.6+k*(h-5.2*e)/15)):c.move_to(x,y-e*.5);c.line_to(x+e*.36,y);c.line_to(x,y+e*.5);c.line_to(x-e*.36,y);c.close_path();c.set_source_rgb(.93,.80,.48);c.fill()
        c.set_line_width(e*.25);c.rectangle(e*3.4,e*3.4,w-6.8*e,h-6.8*e);c.stroke()
        for _ in range(5000):v=r.uniform(0,.10);c.set_source_rgba(0,0,0,v);c.rectangle(r.random()*w,r.random()*h,r.uniform(3,16),1.5);c.fill()
    return f
def sand(c,w,h):
    c.set_source_rgb(.84,.74,.56);c.paint();r=random.Random(4)
    for _ in range(16000):v=r.uniform(-.16,.16);c.set_source_rgba(.62+v,.50+v,.34+v,.28);c.arc(r.random()*w,r.random()*h,r.uniform(1,5),0,7);c.fill()
CN=('blue','gold','red','green');RUG=[imgmat('rug'+CN[k],paint(700,700,rug(CL[k],0)),.95) for k in range(4)];SAND=imgmat('sandp',paint(900,900,sand),1)
canv=(.62,.55,.42);rope=pm('rope',(.45,.36,.22),.9);pole=pm('pole',(.40,.25,.13),.6)
def pav(x,d,z,s,m,ends=None,flagm=None,ph=13.2,seed=0,open_=-90,long_=False):
    r,h,n_=3.15*s,3.0*s,96;A=np.linspace(0,2*math.pi,n_+1);rr_=random.Random(seed);tw_=rr_.uniform(0,1)
    fl=1+.018*np.sin(A*32);w=np.stack([np.stack([x+np.cos(A)*r*fl*k,d+np.sin(A)*r*fl*k,0*A+z+zz],-1) for k,zz in((1.05,0),(1.0,h*.5),(.98,h))],1);keep=[]
    oa=math.radians(open_);ok=np.abs((A-oa+math.pi)%(2*math.pi)-math.pi)>.30;P=w
    i=np.arange((n_+1)*3).reshape(n_+1,3);f=np.array([[i[a,b],i[a+1,b],i[a+1,b+1],i[a,b+1]] for a in range(n_) if ok[a] and ok[a+1] for b in range(2)]);o=mesh('pw',P.reshape(-1,3),f,m,True);U=np.stack(np.meshgrid(np.linspace(0,1,n_+1),np.linspace(0,1,3),indexing='ij'),-1).reshape(-1,2);l=o.data.uv_layers.new(name='UVMap');l.data.foreach_set('uv',U[f.ravel()].ravel().astype(np.float32))
    prof=[(1.22,h-.28*s),(1.02,h+.35*s),(.66,h+1.35*s),(.34,h+2.55*s),(.10,h+3.9*s),(.02,h+4.5*s)];sheet(np.stack([np.stack([x+np.cos(A)*r*k*(1+.02*np.cos(A*16)*(k>.2)),d+np.sin(A)*r*k*(1+.02*np.cos(A*16)*(k>.2)),0*A+z+zz],-1) for k,zz in prof],1),m)
    sheet(np.stack([np.stack([x+np.cos(A)*r*1.225,d+np.sin(A)*r*1.225,z+h-.26*s+0*A],-1),np.stack([x+np.cos(A)*r*1.25,d+np.sin(A)*r*1.25,z+h-.26*s-(.42+.34*np.abs(np.sin(A*8)))*s],-1)],1),ends or m)
    mesh('dk',[(x+math.cos(a)*r*.86,d+math.sin(a)*r*.86,z+zz) for zz in(0.02,h) for a in np.linspace(0,6.283,17)[:-1]],[(k,(k+1)%16,16+(k+1)%16,16+k) for k in range(16)],pm('dkcloth',(.05,.035,.025),1))
    lathe((x,d,z),[(.10*s,0),(.09*s,ph-.2),(0,ph-.2)],pole,10);lathe((x,d,z+ph-.2),[(0,0),(.26,.18),(.0,.6)],gold,12);lathe((x,d,z+h+4.4*s),[(0,0),(.2*s,.1),(.24*s,.3*s),(0,.55*s)],gold,12)
    if flagm:banner((x+.1,d,z+ph-.35),3.9 if not long_ else 2.2,2.3 if not long_ else 5.4,flagm,8,1.1,seed,long_)
    for k in range(12):a=k/12*6.283+.13;tubeo([(x+math.cos(a)*r*1.2,d+math.sin(a)*r*1.2,z+h-.3*s),(x+math.cos(a)*r*1.75,d+math.sin(a)*r*1.75,z)],.025*s,rope,res=1)
STR=[cloth('st%d'%k,CL[k],iv,16) for k in range(4)];PL_=[cloth('pl%d'%k,CL[k]) for k in range(4)];CNV=cloth('cnv',canv,(.70,.64,.52),16);CN2=cloth('cnv2',(.50,.42,.30))
for q_ in range(5):
    o_=q_-1
    for sd,S in SIDES.items():
        with layer(f'f{q_}_{sd}'):
            pg=W(pm('peg',(.45,.30,.17),.8))
            for i,(x,d) in enumerate(SPOT):
                quad(T(x,d,BY+.10),S,S,SAND if o_<0 else RUG[o_],24,lambda X,Y,s=i:.05*np.sin(X*17+s)*np.sin(Y*13+s*2)*(o_>=0));q=S/2+.35;C4=[(x-q,d-q),(x+q,d-q),(x+q,d+q),(x-q,d+q)];[pg.box(a,b,BY,.22,.22,1.15) for a,b in C4]
                for a,b in zip(C4,C4[1:]+C4[:1]):tubeo([(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,BY+1.05-.45*4*t*(1-t)) for t in np.linspace(0,1,8)],.045,pm('ropec%d'%q_,CL[o_] if o_>=0 else (.62,.55,.42),.8),res=1)
            pg.done(.02,1)
    for i,(x,d) in enumerate(SPOT):
        with layer(f'p{q_}_r{i//3}'):pav(x,d,BY+.1,1,CNV if o_<0 else STR[o_],CN2 if o_<0 else PL_[o_],None,13.4,i,-90,True) # its pennant is live
        for o in LAY[f'p{q_}_r{i//3}']:
            if 'foot' not in o:o['foot']=(x,d,BY+.1)
# ---------- the rail round the field
wt=W(pm('white',(.70,.67,.60),.7,var=.1));h_=62
for a,b in(((-h_,MID-h_),(h_,MID-h_)),((h_,MID-h_),(h_,MID+h_)),((h_,MID+h_),(-h_,MID+h_)),((-h_,MID+h_),(-h_,MID-h_))):
    n_=40;[wt.beam((a[0]+(b[0]-a[0])*k/n_,a[1]+(b[1]-a[1])*k/n_,BY),(a[0]+(b[0]-a[0])*k/n_,a[1]+(b[1]-a[1])*k/n_,BY+1.35),.18) for k in range(n_)];[wt.beam((*a,BY+z),(*b,BY+z),.10,.17) for z in(.65,1.2)]
wt.done(.02,1)
for k in range(17): # banner poles down both sides and across the far end
    for s in(-1,1):
        if k<9:x,d=s*(h_+5),MID-h_+k*h_/4
        elif k<14:x,d=s*(k-8.4)*h_/6+0,MID+h_+5
        else:continue
        if abs(d-MID)<30 or abs(x)<30 and k>=9:continue
        c=(k+(s>0))%4;lathe((x,d,BY),[(.13,0),(.09,11),(0,11)],pole,8);lathe((x,d,BY+11),[(0,0),(.25,.2),(0,.6)],gold,10);banner((x,d,BY+10.6),2.4,6.6,PL_[c] if k%2 else STR[c],14,.9,k*2+s,True)
# ---------- people
pal=[(.45,.06,.04),(.06,.14,.36),(.55,.36,.08),(.09,.25,.11),(.50,.42,.30),(.24,.12,.07),(.30,.09,.22),(.62,.56,.46),(.10,.11,.13),(.42,.20,.07)]
n=N('folk');o=n.n('ObjectInfo');cr=n.n('ValToRGB');n.l(o.outputs['Random'],cr.inputs[0]);cr.color_ramp.interpolation='CONSTANT';e=cr.color_ramp.elements;e[0].color=(*pal[0],1);e[1].position=.1;e[1].color=(*pal[1],1)
for k in range(2,10):q=e.new(k/10);q.color=(*pal[k],1)
fm=n.bsdf(cr.outputs[0],.9);skin=pm('skin',(.50,.29,.18),.7);hairm=pm('hair',(.09,.05,.03),.9);fm.pass_index=skin.pass_index=hairm.pass_index=13
def person(arms,skirt,hat):
    b=B();b.lathe(Matrix.Identity(4),[(.30 if skirt else .20,0),(.22,.55),(.20,.95),(.25,1.25),(.22,1.44),(.09,1.52),(0,1.52)],12)
    for s,a in zip((-1,1),arms):p0=Vector((s*.24,0,1.40));p1=p0+Vector((s*math.sin(a)*.32,-.12,-math.cos(a)*.32));p2=p1+Vector((s*math.sin(a+.4)*.30,-.14,-math.cos(a+.4)*.30));tube(b,[p0,p1,p2],.075,.05,6)
    A=b.obj('pb',fm,True);b=B();b.lathe(Matrix.Translation((0,-.02,1.52)),[(.05,-.06),(.06,.04),(.115,.10),(.125,.20),(.10,.29),(0,.34)],12);H=b.obj('ph',skin,True);b=B()
    if hat:b.lathe(Matrix.Translation((0,0,1.70)),[(.19,0),(.14,.03),(.12,.14),(0,.18)],12)
    else:b.lathe(Matrix.Translation((0,.025,1.60)),[(.12,-.02),(.14,.08),(.13,.20),(0,.29)],12)
    return A,H,b.obj('hh',fm if hat else hairm,True)
FK=[person(a,s,h) for a,s,h in(((.25,.3),1,0),((2.6,2.7),0,0),((.3,2.7),0,1),((.9,1.0),1,1),((2.5,.4),1,0),((.2,.2),0,1),((1.2,2.4),0,0))];hide(FK)
def folk(x,d,z,rot,s=1.0,k=None):
    for o in FK[rnd.randrange(7) if k is None else k]:instance(o,(x,d,z),math.radians(rot),(s*1.05,s*1.05,s*rnd.uniform(.95,1.1)))
# ---------- the stands
def stand_(x,d,rot,ln,c,rows=7):
    z=G0(x,d);M=T(x,d,z,math.radians(rot));q=W(wd);k_=W(wdk);rise,go_=.95,1.35 # front toward local -y
    for r in range(rows):q.mbox(M@Matrix.Translation((0,r*go_,2.2+r*rise)),ln,go_+.08,.16);q.mbox(M@Matrix.Translation((0,r*go_+.45,2.2+r*rise+.42)),ln,.36,.09);q.mbox(M@Matrix.Translation((0,r*go_-go_/2,2.2+r*rise-rise)),ln,.08,rise)
    H=2.2+rows*rise+3.6;dp=rows*go_;nb=int(ln/7)
    for i in range(nb+1):
        u=-ln/2+i*ln/nb
        for v,h in((-1.0,H-1.4),(dp,H+1.2)):k_.beam(M@Vector((u,v,-.3)),M@Vector((u,v,h)),.34)
        k_.beam(M@Vector((u,-1.0,2.0)),M@Vector((u,dp,2.0+rows*rise)),.26);k_.beam(M@Vector((u,dp,.2)),M@Vector((u,1.2,2.6)),.22);k_.beam(M@Vector((u,-1.0,H-1.4)),M@Vector((u,dp,H+1.2)),.26)
        if i<nb:k_.beam(M@Vector((u,dp+.1,.3)),M@Vector((u+ln/nb,dp+.1,2+rows*rise)),.16)
    [k_.beam(M@Vector((-ln/2,v,h)),M@Vector((ln/2,v,h)),.28) for v,h in((-1.0,H-1.4),(dp,H+1.2),(-1.0,3.1),(-1.0,2.1))]
    # the painted front, a shield a bay; the striped awning
    for i in range(nb):
        u=-ln/2+(i+.5)*ln/nb;P=np.array([[tuple(M@Vector((u+a*ln/nb*.5,-1.22-.10*math.sin(b*3)*math.cos(a*9),3.05-b*(1.75+.25*(1-a*a))))) for b in np.linspace(0,1,7)] for a in np.linspace(-1,1,13)]);sheet(P,PL_[(c+(i%2)*1)%4 if i%2 else c])
        s_=stand('kite_shield',tuple(M@Vector((u,-1.42,1.35))),h=1.65,rot=rot)
    for i in range(nb):
        u0,u1=-ln/2+i*ln/nb-.02,-ln/2+(i+1)*ln/nb+.02;P=np.array([[tuple(M@Vector((u0+(u1-u0)*a,-2.0+(dp+2.6)*b,H-1.6+3.0*b-.42*math.sin(a*math.pi)-.5*math.sin(b*math.pi)))) for b in np.linspace(0,1,10)] for a in np.linspace(0,1,13)]);sheet(P,cloth('aw%d'%c,CL[c],iv,4));P=np.array([[tuple(M@Vector((u0+(u1-u0)*a,-2.02,H-1.6-.42*math.sin(a*math.pi)-b*(.55+.45*abs(math.sin(a*math.pi*4)))))) for b in(0,1)] for a in np.linspace(0,1,33)]);sheet(P,PL_[c])
        p_=M@Vector((u0,-2.0,H-1.5));lathe(tuple(p_),[(.07,0),(.05,4.2),(0,4.3)],pole,8);banner((p_.x,p_.y,p_.z+4.1),2.6,1.3,PL_[(c+i)%4],12,1,i)
    q.done(0);k_.done(0)
    for r in range(rows):
        for i in range(int(ln/.78)):
            if rnd.random()<.90:p_=M@Vector((-ln/2+.5+i*.78+rnd.uniform(-.12,.12),r*go_+.05+rnd.uniform(-.15,.15),2.36+r*rise));folk(*p_,rot+rnd.uniform(-25,25),1.0)
stand_(-116,248,43,78,2);stand_(116,248,-43,78,1)
for s,c in((-1,0),(1,3)):stand_(s*96,186,-s*82,34,c,5)
# ---------- the four towers: yours, and three across the field
def deckpl(M,w,dp,z,q):n_=int(w/.42);[q.mbox(M@Matrix.Translation(((i+.5)*w/n_-w/2,-dp/2+.5,z-.14)),w/n_-.02,dp,.14) for i in range(n_)]
def ttower(x,d,rot,c):
    M=T(x,d,0,math.radians(rot));q=W(wdk);h=-BY;w=5.2;p=lambda u,v,z:M@Vector((u*(w+(-z)/h*1.7),v*(w+(-z)/h*1.7)-w+.3,z))
    for u in(-1,1):
        for v in(-1,1):q.beam(p(u,v,-h-.4),p(u,v,4.6),.52)
    for a in range(4):
        z0,z1=-h+a*h/4,-h+(a+1)*h/4
        for s in(-1,1):q.beam(p(-1,s,z0),p(1,s,z1-.5),.24);q.beam(p(1,s,z0),p(-1,s,z1-.5),.24);q.beam(p(s,-1,z0),p(s,1,z1-.5),.24);q.beam(p(s,1,z0),p(s,-1,z1-.5),.24);q.beam(p(-1,s,z1-.4),p(1,s,z1-.4),.34);q.beam(p(s,-1,z1-.4),p(s,1,z1-.4),.34)
    [q.beam(p(s,-1,1.15),p(s,1,1.15),.18) for s in(-1,1)];q.beam(p(-1,-1,1.15),p(1,-1,1.15),.18);q.done(.03,1);q=W(wd);deckpl(M,11.6,11,0,q);q.done(.01,1)
    # drapes in the holder's colour, and a canopy
    for s,rr2 in((1,0),(-1,0)):sheet(np.array([[tuple(p(a,s*1.02,-.3)-Vector((0,0,b*(5.2+1.3*(1-abs(a))+.0)))+M.to_3x3()@Vector((0,s*.12*math.sin(a*14)*b,0))) for b in np.linspace(0,1,8)] for a in np.linspace(-1,1,40)]),STR[c]);sheet(np.array([[tuple(p(s*1.02,a,-.3)-Vector((0,0,b*(5.2+1.3*(1-abs(a)))))+M.to_3x3()@Vector((s*.12*math.sin(a*14)*b,0,0))) for b in np.linspace(0,1,8)] for a in np.linspace(-1,1,40)]),STR[c])
    c0=M@Vector((0,-w+.3,7.6))
    for a in range(4):
        u=[(-1,-1),(1,-1),(1,1),(-1,1)];p0,p1=p(*u[a],4.5),p(*u[(a+1)%4],4.5);sheet(np.array([[tuple((p0.lerp(p1,s)).lerp(c0,t)-Vector((0,0,.55*math.sin(t*math.pi)))) for t in np.linspace(0,.97,9)] for s in np.linspace(0,1,13)]),STR[c]);sheet(np.array([[tuple(p0.lerp(p1,s)-Vector((0,0,t*(.7+.35*abs(math.sin(s*math.pi*6)))))) for t in(0,1)] for s in np.linspace(0,1,49)]),PL_[c])
    lathe(tuple(c0),[(.1,-1),(.08,4),(0,4.1)],pole,8);banner((c0.x,c0.y,c0.z+3.9),4.6,2.4,PL_[c],14,1.1,c)
    f=M@Vector((1.6,-3,0));folk(*f,rot+10,1.05,5)
ttower(0,2*MID,180,1);ttower(-MID,MID,-90,2);ttower(MID,MID,90,3)
# yours
q=W(wd)
for i in range(-26,27):
    x=i*.42;y=-6.8-rnd.uniform(0,2)
    q.box(x,-3.4+rnd.uniform(-.0,.0),-.16+rnd.uniform(-.006,.006),.408,7.6,.15,rnd.uniform(-.06,.06))
q.done(.014,2);q=W(wdk);q.box(0,.42,-.50,22,.20,.46);q.box(0,.30,-.02,22,.26,.10);[q.box(s*3.72,.18,-.4,.30,.30,3.1) for s in(-1,1)]
for s in(-1,1):q.box(s*6.2,.18,.98,5.0,.17,.15);q.box(s*6.2,.18,.42,5.0,.11,.13);[q.box(s*(4.3+k*.62),.18,0,.10,.10,1.0) for k in range(8)]
q.done(.025,3);n_=W(pm('nail',(.05,.045,.04),.5,.8));[n_.box(i*.42+a,.30-.52,-.012,.026,.026,.016) for i in range(-20,21) for a in(-.11,.11)];n_.done(0)
for s in(-1,1):
    lathe((s*3.72,.18,2.7),[(.21,0),(.21,.10),(.10,.16),(.17,.30),(.10,.46),(0,.5)],gold,24);sheet(np.array([[(s*3.72+(a*.40),.0-.05*math.sin(b*4+a*5)-.02,2.45-b*(1.45+.22*(1-abs(a)*2 if False else 0))-(.20*(1-abs(a)) if b==1 else 0)*0) for b in np.linspace(0,1,14)] for a in np.linspace(-1,1,16)]),STR[0])
    stand('kite_shield',(s*4.35,-.18,.0),h=1.30,rot=s*8,tilt=(-9,0))
# ---------- the tilt, and two knights at it
q=W(pm('tilt',(.62,.58,.48),.8));q2=W(pm('tilt2',CL[2],.8));td=214
[(q if k%2 else q2).box(-40+k*2.5,td,BY,2.46,.16,1.7) for k in range(33)];q.done(.02,1);q2.done(.02,1);tan=pm('dirt',(.33,.24,.13),1,bump=.5);sheet(np.array([[(-52+a*104,td-7+b*14+1.2*math.sin(a*13),BY+.06) for b in np.linspace(0,1,4)] for a in np.linspace(0,1,60)]),tan)
steel=pm('steel',(.55,.56,.58),.28,1)
def knight(x,d,rot,c,hc):
    M=T(x,d,BY+.05,math.radians(rot));stand('horse_statue_01',(x,d,BY-.2),h=3.1,rot=rot,mat=pm('horse%d'%c,hc,.6,var=.2))
    b=B();b.lathe(M@Matrix.Translation((0,0,2.2)),[(.42,0),(.36,.4),(.42,.85),(.18,1.1),(.2,1.2),(.25,1.4),(.2,1.65),(0,1.75)],16);b.obj('kn',steel,True);tubeo([tuple(M@Vector(p)) for p in((-1.0,.5,2.7),(4.6,.2,3.0))],.075,pm('lance%d'%c,CL[c],.5));lathe(tuple(M@Vector((0,0,3.9))),[(0,0),(.2,.2),(.05,.7),(0,.72)],pm('pl_%d'%c,CL[c],.8),10)
knight(-21,td-2.2,0,0,(.55,.50,.44));knight(20,td+2.2,180,2,(.10,.055,.03))
# ---------- the camp: tents of everyone who came, and the crowd between them
sp_=[];tr=random.Random(31)
for i in range(400):
    x=tr.uniform(-235,235);d=tr.uniform(205,338)
    if float(rd(np.array([x]),np.array([d]))[0])>-55 or abs(x)<17 and d<300 or any(math.hypot(x-a,d-b)<11 for a,b in sp_):continue
    if any(math.hypot(x-s*116,d-248)<47 for s in(-1,1)) or abs(abs(x)-168)<9 or (abs(x)<56 and d<226):continue
    if len(sp_)>34:break
    sp_.append((x,d));c=tr.randrange(4);s=tr.uniform(1.1,1.9);pav(x,d,G0(x,d),s,tr.choice((STR[c],PL_[c],CNV,STR[c],cloth('wh%d'%c,(.74,.70,.60),CL[c],8))),PL_[c],PL_[c],8.2*s,i,tr.uniform(-150,-30))
for i in range(520):
    x=tr.uniform(-175,175);d=tr.uniform(200,330)
    if float(rd(np.array([x]),np.array([d]))[0])>-46 or any(math.hypot(x-a,d-b)<6 for a,b in sp_) or any(math.hypot(x-s*116,d-248)<40 for s in(-1,1)) or abs(x)<45 and abs(d-td)<8:continue
    if vn1(x,d,26,77)<-.1 and tr.random()<.8:continue
    folk(x,d,G0(x,d),tr.uniform(0,360),1.05)
for i in range(150): # two deep along the rail
    s=tr.choice((-1,1));x,d=(s*(h_+tr.uniform(1,3)),tr.uniform(MID+30,MID+h_)) if tr.random()<.6 else (s*tr.uniform(20,h_),MID+h_+tr.uniform(1,3));folk(x,d,BY,90 if abs(x)>h_ and x>0 else -90 if abs(x)>h_ else 0,1.05)
for k in range(6):stand('wooden_barrels_01',(tr.uniform(-80,80),tr.uniform(232,262),BY),h=1.8,rot=tr.uniform(0,360))
# boats on the river, come for the day
for k,(x,d,r) in enumerate(((-74,376,12),(58,392,-20),(120,378,30),(-128,362,8),(-210,336,25))):
    b=B();P_=[]
    for i in range(13):
        t=i/12*2-1;w_=1.6*(1-abs(t)**2.4)+.05;h_2=.5+.7*t*t;P_.append([(t*6,-w_,h_2),(t*6,-w_*.7,-.4),(t*6,0,-.7),(t*6,w_*.7,-.4),(t*6,w_,h_2)])
    M=T(x,d,WL+.5,math.radians(r));P_=np.array([[tuple(M@Vector(p)) for p in a] for a in P_]);sheet(P_,wdk);lathe((x,d,WL),[(.13,0),(.08,10),(0,10)],pole,8);sheet(np.array([[tuple(M@Vector((-2.6+a*5.2*(1-.15*b),-.9*math.sin(a*math.pi)*(1-b*.5),9.2-b*6.6))) for b in np.linspace(0,1,10)] for a in np.linspace(0,1,16)]),(STR[k%4],CNV,PL_[2],STR[3],STR[1])[k]);folk(x+2,d,WL+.4,90)
# ---------- trees: willows and oaks by the water, orchards, woods on the hills
lf=[leafmat('lf0',(.17,.31,.045),(.34,.47,.085),.3),leafmat('lf1',(.28,.37,.055),(.48,.52,.11),.3),leafmat('lf2',(.09,.20,.055),(.19,.31,.08),.25)];bark=tmat('bark_brown_02',2.,(1.1,1.,.9),.95,.6,.02)
nn_=9000 if LITE else 17000;TR=[broad(k+3,lf[k%3],bark,nn_,.036 if not LITE else .046,.85) for k in range(5)];FI=[fir(k,lf[2],bark,26,.16) for k in range(2)];BU=[bush(k,lf[k%2],2600,.13) for k in range(2)];hide(TR+FI+BU);cnt=0
def okt(x,d,m=0):
    r=float(rd(np.array([x]),np.array([d]))[0]);
    if abs(r)<45+m or math.hypot((x-CX)/198,(d-CDp)/104)<1.0:return False
    if any(math.hypot(x-a,d-b)<10 for a,b in hs) or any(math.hypot(x-a,d-b)<9 for a,b in sp_):return False
    if any(math.hypot(x-s*116,d-248)<50 for s in(-1,1)):return False
    return not(abs(x)<176 and 0<d<226)
for i in range(330):
    u=tr.uniform(-700,760);k=int(np.argmin(np.abs(RV[:,0]-u)));s=tr.choice((-1,1,1));o_=tr.uniform(46,66);x,d=RV[k,0]-s*tn[k,1]*-1*0+(-tn[k,1])*s*o_,RV[k,1]+tn[k,0]*s*o_
    if okt(x,d) and tr.random()<(.62 if s*1>0 else .22) and abs(x-BRx-14)>22 and not(abs(x+13)<34 and d<470):put(tr.choice(TR),x,d,G0(x,d)-.3,tr.uniform(8,16));cnt+=1
for i in range(5200 if not LITE else 1800):
    d=240+(1400-240)*tr.random()**.85;x=tr.uniform(-.95,.95)*d*1.05
    if vn1(x,d,150,44)<(.10 if d>420 else .55) and tr.random()<.93 or not okt(x,d):continue
    if x>210 and x<500 and 420<d<590 and tr.random()<.8:continue
    put(tr.choice(TR if tr.random()<.8 else FI),x,d,G0(x,d)-.4,tr.uniform(10,19));cnt+=1
for i in range(620): # brush and trees clinging to the scarp
    a=tr.uniform(math.pi*1.02,math.pi*1.98);k=tr.uniform(.90,1.22);x=CX+math.cos(a)*205*k;d=CDp+math.sin(a)*112*k
    if abs(x+13)<20 and d<470:continue
    z=G0(x,d);
    if tr.random()<.25:put(tr.choice(TR+FI),x,d,z-.6,tr.uniform(6,12))
    else:put(tr.choice(BU),x,d,z-.4,tr.uniform(3.2,7.5))
for i in range(700):
    x=tr.uniform(-300,300);d=tr.uniform(180,360)
    if abs(float(rd(np.array([x]),np.array([d]))[0]))<50 and abs(float(rd(np.array([x]),np.array([d]))[0]))>41:put(tr.choice(BU),x,d,G0(x,d)-.3,tr.uniform(1,3))
# the meadow's own grass, near enough to see
print('trees',cnt,'houses',len(hs),'tents',len(sp_))
for i in range(40):x,d=tr.uniform(-420,420),tr.uniform(560,820);z=G0(x,d);[put([(bpy.data.objects['sheep'],)] [0],x+tr.gauss(0,9),d+tr.gauss(0,7),z,1.2) for _ in range(0)]
