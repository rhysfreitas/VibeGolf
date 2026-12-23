# ---------- the bed: painted frame, a patchwork quilt, the space underneath
bx0,bx1,bd0,bd1=36.,65.,62.,121.;bxc=(bx0+bx1)/2;bdc=(bd0+bd1)/2;q=W(white)
for x in(bx0,bx1):
    for d,h in((bd0,24),(bd1,36)):q.box(x,d,FL,2.4,2.4,h)
[q.box(bxc,d,FL+z,bx1-bx0,1.3,h) for d,z,h in((bd0,8,2.6),(bd0,20,2.2),(bd1,8,2.6),(bd1,31,2.4),(bd1,19,1.8))];[q.box(bx0+1.2+k*(bx1-bx0-2.4)/8,d,FL+9,.9,.9,h) for k in range(1,8) for d,h in((bd0,12),(bd1,23))];[q.box(x,bdc,FL+7.6,1.4,bd1-bd0,3.4) for x in(bx0,bx1)];q.done(.22,3)
for x in(bx0,bx1):[lathe((x,d,FL+h),[(1.1,0),(.7,.3),(1.35,1.2),(1.0,2.2),(0,2.5)],white,24) for d,h in((bd0,24),(bd1,36))]
q=W(cloth('matt','rough_linen',.04,(1.1,1.05,.95)));q.box(bxc,bdc,FL+10.5,bx1-bx0-1,bd1-bd0-2,6);q.done(1.2,4)
def quilt(c,w,h):
    r=random.Random(21);P=[(.78,.30,.22),(.93,.86,.72),(.25,.42,.58),(.88,.66,.28),(.55,.66,.46),(.86,.80,.70),(.48,.24,.28),(.62,.74,.78)];n=10;s=w/n;c.set_source_rgb(.93,.88,.78);c.paint()
    for j in range(int(h/s)+1):
        for i in range(n):
            x,y=i*s,j*s;a,b=P[(i*3+j*5)%8],P[(i*5+j*2+3)%8];c.set_source_rgb(*a);c.rectangle(x,y,s,s);c.fill()
            if (i+j)%2:c.set_source_rgb(*b);c.move_to(x,y);c.line_to(x+s,y);c.line_to(x,y+s);c.fill()
            else:c.set_source_rgb(*b);c.move_to(x+s/2,y+s*.1);c.line_to(x+s*.9,y+s/2);c.line_to(x+s/2,y+s*.9);c.line_to(x+s*.1,y+s/2);c.fill()
            k=(i*7+j*11)%5
            if k==0:c.set_source_rgba(.96,.94,.88,.6);[c.arc(x+(u+.5)*s/6,y+(v+.5)*s/6,s*.02,0,7) or c.fill() for u in range(6) for v in range(6)]
            elif k==1:c.set_source_rgba(.3,.2,.2,.25);c.set_line_width(s*.03);[(c.move_to(x+u*s/6,y),c.line_to(x+u*s/6,y+s),c.stroke()) for u in range(6)]
            c.set_source_rgba(.25,.18,.14,.55);c.set_line_width(s*.012);c.rectangle(x,y,s,s);c.stroke();c.set_dash([s*.05,s*.04]);c.set_source_rgba(.98,.96,.90,.8);c.rectangle(x+s*.06,y+s*.06,s*.88,s*.88);c.stroke();c.set_dash([])
cv2.imwrite(OUT+'quilt.png',paint(1400,1960,quilt)[:,:,::-1])
nu,nv=150,150;U,V=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv));W_=bx1-bx0+3.6;dr=13.;tot=W_+2*dr;sx=(U-.5)*tot;dd=bd0+4+V*(bd1-bd0-20);ov=np.maximum(np.abs(sx)-W_/2+1.6,0);top=np.minimum(np.abs(sx),W_/2-1.6);ang=np.clip(ov/2.6,0,math.pi/2);r=np.random.default_rng(6);wr=gf(r.standard_normal((nv,nu)),(5,7))*9;fd=np.sin(dd*.62+gf(r.standard_normal((nv,nu)),(9,9))*22)*np.clip((ov-2)/dr,0,1)
X=np.sign(sx)*(top+2.6*np.sin(ang)*.62+fd*.95+np.clip(ov-4,0,99)*.05);Z=FL+17.6+wr*.35*(ov<2)-np.where(ov<2.6*math.pi/2,2.6*(1-np.cos(ang)),2.6+ov-2.6*math.pi/2)+.35*np.sin(U*math.pi*20)*np.sin(V*math.pi*28)*.35;v=np.stack([bxc+X,dd,Z],-1).reshape(-1,3);i=np.arange(nu*nv).reshape(nv,nu);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
n=N('quiltm');t=n.n('TexImage');t.image=bpy.data.images.load(OUT+'quilt.png');u=n.n('UVMap');n.l(u.outputs[0],t.inputs[0]);cb_=n.img(TX('rough_linen'),n.pos(),.09);qm=n.bsdf(n.mix(.55,t.outputs[0],n.mix(1,cb_,(1.5,1.45,1.35),'MULTIPLY'),'MULTIPLY'),.92,bump=cb_,bs=.4,bd=.06);bsd(qm).inputs['Sheen Weight'].default_value=.35;o=mesh('quilt',v,f,qm,True);uv=o.data.uv_layers.new(name='UVMap');uv.data.foreach_set('uv',np.stack([U,V],-1).reshape(-1,2)[f.ravel()].ravel().astype(np.float32));m_=o.modifiers.new('s','SOLIDIFY');m_.thickness=.5
sh=cloth('sheet','terry_cloth',.05,(1.4,1.35,1.25),.9,.2,uv=True);pillow(TR(bxc,bd1-9,FL+21)@RX(24),25,15,6.5,sh,31);q=W(cloth('fold_','rough_linen',.05,(1.5,1.45,1.35)));q.box(bxc,bd1-18,FL+17.2,bx1-bx0+3.4,6,.9);q.done(.4,3)
bear(TR(bxc-7,bd1-14,FL+18.4)@RZ(face(bxc-7,bd1-14,0,20)),.86,(.10,.055,.03),(.26,.15,.08),5,(.25,.65,.95))
stand('vintage_suitcase',(48,88,FL),w=15,rot=96);stand('wicker_basket_02',(43,72,FL),w=9,rot=20)
# slippers by the bed, one on its side; a sock
# ---------- left: a low shelf under the near window, full of bins and books
sx0=-X1+5.6;q=W(white);w_,h_=60,19.5;yc=63.
for z in(0,9.3,h_-1.1):q.box(sx0,yc,FL+z,10,w_,1.1)
for k in range(6):q.box(sx0,yc-w_/2+k*w_/5,FL,10,1.1,h_)
q.done(.15);r=random.Random(7)
def tbin(d,z,col):
    M=TR(sx0+.8,d,FL+z);m=pm('bin'+col,WC[col],.35,coat=.2);w,h,l=8.4,6.6,9.6;b=B();a,c_=.86,1.
    for (x0,y0),(x1,y1) in zip(((-1,-1),(1,-1),(1,1),(-1,1)),((1,-1),(1,1),(-1,1),(-1,-1))):b.quad((x0*w/2*a,y0*l/2*a,0),(x1*w/2*a,y1*l/2*a,0),(x1*w/2,y1*l/2,h),(x0*w/2,y0*l/2,h))
    b.quad(*[(x*w/2*a,y*l/2*a,.1) for x,y in((-1,-1),(1,-1),(1,1),(-1,1))]);o=b.obj('bin',m);o.matrix_world=M;s=o.modifiers.new('s','SOLIDIFY');s.thickness=.22;q=W(m);[q.mbox(M@TR(0,s_*l/2,h-.3),w+.8,.7,.5) for s_ in(-1,1)];[q.mbox(M@TR(s_*w/2,0,h-.3),.7,l+.8,.5) for s_ in(-1,1)];q.done(.12)
    for _ in range(9):
        p=M@TR(r.uniform(-2.6,2.6),r.uniform(-3.4,3.4),h-1.2+r.uniform(0,1.))@Matrix.Rotation(r.uniform(0,6),4,Vector((r.random(),r.random(),r.random())).normalized());c2=r.choice(list(WC));q=W(WM[c2]);q.mbox(p,r.uniform(1.2,2.6),r.uniform(1.2,3.6),r.uniform(1.1,1.8));q.done(.12)
for k,(c_,z) in enumerate((('red',1.1),('yel',1.1),('blue',1.1),('grn',1.1),('teal',10.4),('org',10.4),('red',10.4))):tbin(yc-w_/2+w_/10+(k%4 if k<4 else k-4+(k-4)*0+0)*w_/5,z,c_)
def upbooks(M,n_,rr): # standing, spines toward -y of M, along x
    x=0
    for i in range(n_):
        t=rr.uniform(.9,1.9);h=rr.uniform(6.2,8.2);book(M@TR(x+t/2,0,h/2)@RY(-90)@TR(0,0,-t/2),h,5.6,t,BC[rr.randrange(8)],TT[rr.randrange(10)] if t>1.3 else None);x+=t+.05
upbooks(TR(sx0-.4,yc+w_*.30+5.4,FL+10.4)@RZ(90)@TR(-10.6,0,0),7,random.Random(3));upbooks(TR(sx0,yc+w_/2-1,FL+h_)@RZ(90)@TR(-22,0,0),12,random.Random(5))
# on top: a globe, a plant
stand('potted_plant_04',(sx0,yc-20,FL+h_),h=12);gl=N('globe');c=gl.n('TexCoord').outputs['Object'];lnd=gl.ramp(gl.noise(.22,7,c,.6),.50,.52);GM=gl.bsdf(gl.mix(lnd,(.06,.22,.36),gl.mix(gl.ramp(gl.noise(.5,4,c),.35,.65),(.50,.42,.18),(.22,.36,.14))),.3);bsd(GM).inputs['Coat Weight'].default_value=.5
gz=FL+h_+8.2;Mg=TR(sx0+.4,yc-6,gz)@RY(23);lathe((0,0,0),[(5*math.sin(t),-5*math.cos(t)) for t in np.linspace(0,math.pi,40)],GM,56,Mg);tubeo([tuple(Mg@Vector((5.7*math.cos(t),0,5.7*math.sin(t)))) for t in np.linspace(-1.571,1.571,30)],.22,rod);lathe((sx0+.4,yc-6,FL+h_),[(0,0),(3.2,0),(3.2,.4),(1.0,.9),(.5,1.6),(.45,2.9),(0,3)],rod,32)
# ---------- far left: the dresser with a lamp, its top drawer left open
dz=FL+36
def dresser(M,w,d,h):
    dp=wood('dresser',(.70,.50,.20),.10,.35,.3);fr=wood('dfront',(.76,.58,.27),.08,.32,.35);q=W(dp);q.mbox(M@TR(0,0,2.2),w,d,h-3.4);[q.mbox(M@TR(sx_*(w/2-1.4),sy_*(d/2-1.4),0),2.2,2.2,2.4) for sx_ in(-1,1) for sy_ in(-1,1)];q.mbox(M@TR(0,-.4,h-1.2),w+1.6,d+1.4,1.2);q.done(.25,3)
    q=W(fr);kb=[];rows=4;rh=(h-5.4)/rows
    for r_ in range(rows):
        for c_ in(-1,1):
            out=3.4 if (r_,c_)==(3,1) else 0;q.mbox(M@TR(c_*w/4,-d/2-.5-out,3.0+r_*rh),w/2-1.3,1.1,rh-.7);kb.append(M@TR(c_*w/4,-d/2-1.1-out,3.0+r_*rh+rh/2-.3))
            if out:q.mbox(M@TR(c_*w/4,-d/2-out/2,3.0+r_*rh),w/2-3,out,rh-2)
    q.done(.22,3);[lathe((0,0,0),[(0,1.5),(.7,1.4),(1.0,.95),(.8,.5),(.42,.3),(.42,0)],white,24,K_@RX(90)) for K_ in kb]
dresser(T(-52,166,FL,math.radians(56)),36,16,36)
stand('alarm_clock_01',(-49.5,170,dz),h=6.4,rot=40);stand('desk_lamp_arm_01',(-57,177,dz),h=17,rot=60);stand('cheiridopsis_succulent',(-51,177,dz),h=5,rot=0)
point((-52,170,dz+13),(1,.68,.36),1500,1.2)
stand('wooden_display_shelves_01',(56,176,FL),h=46,rot=-52);stand('painted_wooden_nightstand',(59,136,FL),h=19,rot=-90)
stand('treasure_chest',(-38,139,FL),w=17,rot=48);stand('cardboard_box_01',(-41,158,FL),h=11,rot=30)
# ---------- the scoreboard: a chalkboard by the pins
Mcb=T(34,152,FL,math.radians(face(34,152,2,20)));o,s=proto('standing_chalkboard_01');kk=33/s[2];o=stand('standing_chalkboard_01',(0,0,0),h=33);o.rotation_mode='QUATERNION';o.matrix_world=Mcb@Matrix.Scale(kk,4)
def chalk(c,w,h):
    import cairocffi as C
    c.set_operator(C.OPERATOR_SOURCE);c.set_source_rgba(0,0,0,0);c.paint();c.set_operator(C.OPERATOR_OVER);r=random.Random(3)
    def ln(p,wd=9,k=3):
        for q in range(k):c.set_source_rgba(1,1,1,.45);c.set_line_width(wd*r.uniform(.4,.8));c.new_path();[c.line_to(x+r.gauss(0,1.8),y+r.gauss(0,1.8)) for x,y in p];c.stroke()
    def t_(s,x,y,z):c.set_source_rgba(1,1,1,.9);c.select_font_face('DejaVu Sans',0,1);c.set_font_size(z);e=c.text_extents(s);c.move_to(x-e[2]/2,y);c.show_text(s)
    t_('SATURDAY',w/2,h*.17,h*.12);t_('LEAGUE',w/2,h*.31,h*.12);ln([(w*.12,h*.36),(w*.88,h*.355)])
    for i in range(4):
        for j in range(i+1):
            x=w*(.5+(j-i/2)*.15);y=h*(.92-(3-i)*0-(i)*.125);ln([(x-w*.02,y),(x-w*.04,y-h*.05),(x-w*.012,y-h*.085),(x-w*.018,y-h*.115),(x+w*.018,y-h*.115),(x+w*.012,y-h*.085),(x+w*.04,y-h*.05),(x+w*.02,y),(x-w*.02,y)],6)
    [ln([(w*a+math.cos(k*.785)*h*.05*q,h*.62+math.sin(k*.785)*h*.05*q) for q in(.3,1)],7) for a in(.13,.87) for k in range(8)]
sf=CC.ImageSurface(CC.FORMAT_ARGB32,900,1100);chalk(CC.Context(sf),900,1100);al=np.frombuffer(sf.get_data(),np.uint8).reshape(1100,900,4)[...,3].astype(np.float32)/255;al*=np.clip(gf(np.random.default_rng(4).standard_normal((1100,900)),1.1)*4+.75,.15,1);al=np.maximum(al,np.clip(gf(np.random.default_rng(5).standard_normal((1100,900)),(18,60))*6,0,.10));quad(Mcb@Matrix.Scale(kk,4)@TR(0,-(.379-.2125*1.03)-.002,1.03)@RX(78),.70,.80,decal('chalk',al,(.80,.80,.74),.9))
# ---------- far wall: drawings, a height chart, a string of flags across the room
def crayonart(kind):
    def f(c,w,h):
        r=random.Random(kind);c.set_source_rgb(.96,.94,.88);c.paint()
        def ln(p,col,wd=7):
            for q in range(3):c.set_source_rgba(*col,.55);c.set_line_width(wd*r.uniform(.5,.9));c.new_path();[c.line_to(x+r.gauss(0,2),y+r.gauss(0,2)) for x,y in p];c.stroke()
        def scr(x0,y0,x1,y1,col):
            y=y0;p=[]
            while y<y1:p+=[(x0+r.uniform(0,8),y),(x1-r.uniform(0,8),y+5)];y+=8
            ln(p,col,6)
        g,rd,bl,yl,bk=(.20,.58,.24),(.86,.24,.16),(.18,.38,.78),(.96,.74,.12),(.15,.13,.14)
        scr(0,h*.82,w,h,g)
        if kind=='house':
            scr(w*.2,h*.5,w*.55,h*.84,rd);ln([(w*.16,h*.51),(w*.375,h*.24),(w*.6,h*.51),(w*.16,h*.51)],bk,9);scr(w*.33,h*.64,w*.42,h*.84,bl);ln([(w*.83+math.cos(t)*w*.07,h*.2+math.sin(t)*w*.07) for t in np.linspace(0,12.6,40)],yl,16);[ln([(w*.83+math.cos(t)*w*.1,h*.2+math.sin(t)*w*.1),(w*.83+math.cos(t)*w*.15,h*.2+math.sin(t)*w*.15)],yl,7) for t in np.arange(0,6.28,.7)]
        elif kind=='golfer':
            ln([(w*.3+math.cos(t)*w*.05,h*.3+math.sin(t)*w*.05) for t in np.linspace(0,6.4,20)],bk);ln([(w*.3,h*.37),(w*.3,h*.62),(w*.23,h*.83)],bk);ln([(w*.3,h*.62),(w*.37,h*.83)],bk);ln([(w*.3,h*.44),(w*.40,h*.50),(w*.48,h*.36)],bk);ln([(w*.48,h*.36),(w*.60,h*.16)],(.5,.3,.14),8);ln([(w*.82,h*.84),(w*.82,h*.40)],bk);scr(w*.82,h*.40,w*.95,h*.52,rd);txt(c,'ME!',w*.2,h*.17,h*.12,bl,'DejaVu Sans')
        else:
            for i in range(4):
                for j in range(i+1):x=w*(.5+(j-i/2)*.15);y=h*(.80-i*.14);ln([(x-w*.03,y),(x-w*.045,y-h*.10),(x-w*.015,y-h*.17),(x-w*.022,y-h*.24),(x+w*.022,y-h*.24),(x+w*.015,y-h*.17),(x+w*.045,y-h*.10),(x+w*.03,y),(x-w*.03,y)],bk,5);ln([(x-w*.018,y-h*.18),(x+w*.018,y-h*.18)],rd,8)
            ln([(w*.12+math.cos(t)*w*.05,h*.72+math.sin(t)*w*.05) for t in np.linspace(0,12.6,40)],bl,14);txt(c,'STRIKE',w*.5,h*.14,h*.12,rd,'DejaVu Sans')
    return f
tape_=decal('tapeq',np.full((40,120),.6),(.80,.74,.50),.5)
for kind,x,z,r_,w in(('house',-41,44,-3,20),('golfer',40,47,4,20),('pins',33,31,-2,18),('house2',-32,31.5,3,15)):
    M=TR(x,WL-.35,z)@RX(90)@RZ(r_);quad(M,w,w*.75,imgmat('art'+kind,paint(800,600,crayonart(kind.rstrip('2') if kind!='house2' else 'house')),.8),12,lambda X,Y:.35*(np.abs(X*2)**3)*(Y<0));[quad(M@TR(s*w*.44,w*.345,.12)@RZ(-40*s),3.4,1.2,tape_) for s in(-1,1)]
def flags(a,b,sag,n_,s=4.6):
    a,b=Vector(a),Vector(b);P=[a.lerp(b,t)-Vector((0,0,sag*4*t*(1-t))) for t in np.linspace(0,1,80)];tubeo([tuple(p) for p in P],.10,pm('string',(.7,.65,.55),.9));CL=[cloth('fl'+k,'rough_linen',.12,tuple(min(2,q*2.4+.05) for q in v),.9,.3) for k,v in WC.items()]
    for i in range(n_):
        t=(i+.5)/n_;p=a.lerp(b,t)-Vector((0,0,sag*4*t*(1-t)));u=(b-a).normalized();w=rnd.uniform(-.5,.5);y_=u.cross(Vector((0,0,1)));mesh('fg',[tuple(p-u*s*.42),tuple(p+u*s*.42),tuple(p+Vector((0,0,-s*.55))+u*(s*.22)+y_*w*.4),tuple(p+Vector((0,0,-s*1.1))+y_*w),tuple(p+Vector((0,0,-s*.55))-u*(s*.22)+y_*w*.4)],[(0,1,2,3,4)],CL[i%7])
flags((-65.5,150,58),(65.5,150,58),11,26);flags((-65.5,96,66),(65.5,128,62),12,24)
